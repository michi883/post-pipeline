import { generateTextJSON, generateImage } from "./gemini.js";
import {
  trendingTopicsPrompt,
  topicSelectionPrompt,
  postConceptPrompt,
  imagePromptPrompt,
  captionPrompt,
} from "./prompts.js";

export async function runPipeline(sendEvent) {
  // Step 1: Research trending topics
  sendEvent("step", { step: 1, name: "trending_topics", status: "running" });
  const step1 = trendingTopicsPrompt();
  const { data: topicsData, groundingMetadata } = await generateTextJSON({
    prompt: step1.prompt,
    systemInstruction: step1.systemInstruction,
    useGrounding: true,
  });
  sendEvent("step", {
    step: 1,
    name: "trending_topics",
    status: "complete",
    result: { topics: topicsData.topics, groundingMetadata },
  });

  // Step 2: Pick the most engaging topic
  sendEvent("step", { step: 2, name: "topic_selection", status: "running" });
  const step2 = topicSelectionPrompt(topicsData.topics);
  const { data: selectionData } = await generateTextJSON({
    prompt: step2.prompt,
    systemInstruction: step2.systemInstruction,
  });
  const selectedTopic = selectionData.selectedTopic;
  sendEvent("step", {
    step: 2,
    name: "topic_selection",
    status: "complete",
    result: { selectedTopic },
  });

  // Step 3: Generate post concept
  sendEvent("step", { step: 3, name: "post_concept", status: "running" });
  const step3 = postConceptPrompt(selectedTopic);
  const { data: conceptData } = await generateTextJSON({
    prompt: step3.prompt,
    systemInstruction: step3.systemInstruction,
  });
  sendEvent("step", {
    step: 3,
    name: "post_concept",
    status: "complete",
    result: conceptData,
  });

  // Step 4: Generate image prompt
  sendEvent("step", { step: 4, name: "image_prompt", status: "running" });
  const step4 = imagePromptPrompt(conceptData);
  const { data: promptData } = await generateTextJSON({
    prompt: step4.prompt,
    systemInstruction: step4.systemInstruction,
  });
  sendEvent("step", {
    step: 4,
    name: "image_prompt",
    status: "complete",
    result: { imagePrompt: promptData.imagePrompt },
  });

  // Step 5: Generate image
  sendEvent("step", { step: 5, name: "image_generation", status: "running" });
  const imageResult = await generateImage(promptData.imagePrompt);
  sendEvent("step", {
    step: 5,
    name: "image_generation",
    status: "complete",
    result: imageResult,
  });

  // Step 6: Generate caption
  sendEvent("step", { step: 6, name: "caption", status: "running" });
  const step6 = captionPrompt(selectedTopic, conceptData);
  const { data: captionData } = await generateTextJSON({
    prompt: step6.prompt,
    systemInstruction: step6.systemInstruction,
  });
  sendEvent("step", {
    step: 6,
    name: "caption",
    status: "complete",
    result: captionData,
  });

  // Step 7: Signal complete
  sendEvent("step", {
    step: 7,
    name: "final_preview",
    status: "complete",
    result: { complete: true },
  });
}
