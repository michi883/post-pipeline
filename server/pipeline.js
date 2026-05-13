import { generateTextJSON, generateImage } from "./gemini.js";
import {
  trendingTopicsPrompt,
  topicSelectionPrompt,
  postConceptPrompt,
  imagePromptPrompt,
  captionPrompt,
} from "./prompts.js";
import {
  getFixtureOutputsBeforeStep,
  parseDebugStep,
} from "../shared/pipelineFixtures.js";
import { composeCaptionOverlay } from "./imageOverlay.js";

function requirePriorResult(results, name, startStep) {
  if (!results[name]) {
    throw new Error(`Missing fixture output for ${name} before step ${startStep}`);
  }
  return results[name];
}

export async function runPipeline(sendEvent, options = {}) {
  const startStep = parseDebugStep(options.startStep) ?? 1;
  const endStep = parseDebugStep(options.endStep);
  const priorResults =
    startStep > 1
      ? { ...getFixtureOutputsBeforeStep(startStep), ...options.priorResults }
      : {};

  let topicsData;
  let selectedTopic;
  let conceptData;
  let promptData;
  let imageResult;
  let composedImageResult;
  let captionData;

  if (startStep <= 1) {
    // Step 1: Research trending topics
    sendEvent("step", { step: 1, name: "trending_topics", status: "running" });
    const step1 = trendingTopicsPrompt();
    const { data, groundingMetadata } = await generateTextJSON({
      prompt: step1.prompt,
      systemInstruction: step1.systemInstruction,
      useGrounding: true,
    });
    topicsData = { topics: data.topics, groundingMetadata };
    sendEvent("step", {
      step: 1,
      name: "trending_topics",
      status: "complete",
      result: topicsData,
    });
  } else {
    topicsData = requirePriorResult(priorResults, "trending_topics", startStep);
  }

  if (startStep <= 2) {
    // Step 2: Pick the most engaging topic
    sendEvent("step", { step: 2, name: "topic_selection", status: "running" });
    const step2 = topicSelectionPrompt(topicsData.topics);
    const { data: selectionData } = await generateTextJSON({
      prompt: step2.prompt,
      systemInstruction: step2.systemInstruction,
    });
    selectedTopic = selectionData.selectedTopic;
    sendEvent("step", {
      step: 2,
      name: "topic_selection",
      status: "complete",
      result: { selectedTopic },
    });
  } else {
    selectedTopic = requirePriorResult(
      priorResults,
      "topic_selection",
      startStep,
    ).selectedTopic;
  }

  if (startStep <= 3) {
    // Step 3: Generate post concept
    sendEvent("step", { step: 3, name: "post_concept", status: "running" });
    const step3 = postConceptPrompt(selectedTopic);
    const { data } = await generateTextJSON({
      prompt: step3.prompt,
      systemInstruction: step3.systemInstruction,
    });
    conceptData = data;
    sendEvent("step", {
      step: 3,
      name: "post_concept",
      status: "complete",
      result: conceptData,
    });
  } else {
    conceptData = requirePriorResult(priorResults, "post_concept", startStep);
  }

  if (startStep <= 4) {
    // Step 4: Generate image prompt
    sendEvent("step", { step: 4, name: "image_prompt", status: "running" });
    const step4 = imagePromptPrompt(conceptData);
    const { data } = await generateTextJSON({
      prompt: step4.prompt,
      systemInstruction: step4.systemInstruction,
    });
    promptData = { imagePrompt: data.imagePrompt };
    sendEvent("step", {
      step: 4,
      name: "image_prompt",
      status: "complete",
      result: promptData,
    });
  } else {
    promptData = requirePriorResult(priorResults, "image_prompt", startStep);
  }

  if (startStep <= 5) {
    // Step 5: Generate a text-free base image.
    sendEvent("step", { step: 5, name: "image_generation", status: "running" });
    imageResult = await generateImage(promptData.imagePrompt);
    sendEvent("step", {
      step: 5,
      name: "image_generation",
      status: "complete",
      result: imageResult,
    });
  } else {
    imageResult = requirePriorResult(priorResults, "image_generation", startStep);
  }

  if (startStep <= 6) {
    // Step 6: Render edgy overlay copy locally after image generation.
    sendEvent("step", { step: 6, name: "image_composition", status: "running" });
    composedImageResult = await composeCaptionOverlay(imageResult, {
      overlayText: conceptData.overlayText ?? conceptData.headline,
      layoutHint: conceptData.layoutHint ?? conceptData.textPlacement,
    });
    sendEvent("step", {
      step: 6,
      name: "image_composition",
      status: "complete",
      result: composedImageResult,
    });
  } else {
    composedImageResult = requirePriorResult(
      priorResults,
      "image_composition",
      startStep,
    );
  }

  if (endStep === 6) return;

  if (startStep <= 7) {
    // Step 7: Generate the Instagram caption text.
    sendEvent("step", { step: 7, name: "caption", status: "running" });
    const step7 = captionPrompt(selectedTopic, conceptData);
    const { data } = await generateTextJSON({
      prompt: step7.prompt,
      systemInstruction: step7.systemInstruction,
    });
    captionData = data;
    sendEvent("step", {
      step: 7,
      name: "caption",
      status: "complete",
      result: captionData,
    });
  } else {
    captionData = requirePriorResult(priorResults, "caption", startStep);
  }

  if (endStep === 7) return;

  // Step 8: Signal complete
  sendEvent("step", {
    step: 8,
    name: "final_preview",
    status: "complete",
    result: { complete: true },
  });
}
