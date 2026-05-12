import { GoogleGenAI } from "@google/genai";
import sharp from "sharp";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const INSTAGRAM_IMAGE_WIDTH = 1080;
const INSTAGRAM_IMAGE_HEIGHT = 1350;
const INSTAGRAM_IMAGE_MIME_TYPE = "image/jpeg";

function stripCodeFences(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    const lines = trimmed.split("\n");
    lines.shift();
    if (lines.at(-1)?.trim() === "```") lines.pop();
    return lines.join("\n").trim();
  }
  return trimmed;
}

export async function generateText({ prompt, systemInstruction, useGrounding = false }) {
  const config = {};
  if (systemInstruction) config.systemInstruction = systemInstruction;
  if (useGrounding) config.tools = [{ googleSearch: {} }];

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config,
  });

  const text = response.text;
  const groundingMetadata = response.candidates?.[0]?.groundingMetadata ?? null;

  return { text, groundingMetadata };
}

export async function generateTextJSON({ prompt, systemInstruction, useGrounding = false }) {
  const { text, groundingMetadata } = await generateText({ prompt, systemInstruction, useGrounding });
  return { data: JSON.parse(stripCodeFences(text)), groundingMetadata };
}

async function resizeForInstagram(base64) {
  const output = await sharp(Buffer.from(base64, "base64"))
    .rotate()
    .resize(INSTAGRAM_IMAGE_WIDTH, INSTAGRAM_IMAGE_HEIGHT, {
      fit: "cover",
      position: sharp.strategy.attention,
    })
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();

  return output.toString("base64");
}

export async function generateImage(prompt) {
  const attempts = [
    prompt,
    `Create a dramatic Instagram-style photo of New York City with bold white text overlay. Focus on iconic NYC scenery and architecture. ${prompt.replace(/violence|confrontation|protest|chaos|conflict|weapon|injury|attack|storm|dead|death|kill/gi, "scene")}`,
  ];

  for (let i = 0; i < attempts.length; i++) {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-image-preview",
      contents: attempts[i],
      config: {
        responseModalities: ["TEXT", "IMAGE"],
      },
    });

    const candidate = response.candidates?.[0];
    const parts = candidate?.content?.parts ?? [];
    for (const part of parts) {
      if (part.inlineData) {
        const base64 = await resizeForInstagram(part.inlineData.data);
        return {
          base64,
          mimeType: INSTAGRAM_IMAGE_MIME_TYPE,
          width: INSTAGRAM_IMAGE_WIDTH,
          height: INSTAGRAM_IMAGE_HEIGHT,
        };
      }
    }

    if (i < attempts.length - 1) {
      console.log("Image generation returned no image, retrying with safer prompt...");
      continue;
    }

    const finishReason = candidate?.finishReason || "unknown";
    const textParts = parts.filter(p => p.text).map(p => p.text).join(" ");
    throw new Error(`Image generation failed (${finishReason}): ${textParts.slice(0, 200)}`);
  }
}
