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

const SOURCE_PRIORITY_MATCHERS = [
  { label: "Gothamist", weight: 18, patterns: ["gothamist.com", "gothamist"] },
  { label: "THE CITY", weight: 18, patterns: ["thecity.nyc", "the city"] },
  { label: "Time Out NY", weight: 16, patterns: ["timeout.com/newyork", "time out"] },
  { label: "Secret NYC", weight: 16, patterns: ["secretnyc.co", "secret nyc"] },
  { label: "Eater NY", weight: 15, patterns: ["ny.eater.com", "eater ny"] },
  { label: "NY Post Metro", weight: 14, patterns: ["nypost.com", "ny post"] },
  { label: "NY Times Metro", weight: 14, patterns: ["nytimes.com", "new york times", "ny times"] },
];

const PENALTY_FLAG_MATCHERS = [
  {
    weight: -38,
    patterns: ["generic civic", "generic news", "civic summary"],
  },
  {
    weight: -32,
    patterns: ["low visual", "low-visual", "policy update", "policy summary"],
  },
  {
    weight: -28,
    patterns: ["community calendar", "calendar item", "narrow audience"],
  },
  {
    weight: -52,
    patterns: ["unverified", "cannot be verified", "suspiciously specific"],
  },
  {
    weight: -45,
    patterns: ["ai-sounding", "historic claim", "first-ever", "record-breaking"],
  },
];

function requirePriorResult(results, name, startStep) {
  if (!results[name]) {
    throw new Error(`Missing fixture output for ${name} before step ${startStep}`);
  }
  return results[name];
}

function normalizeText(value) {
  return String(value ?? "").toLowerCase();
}

function clampScore(value, fallback = 0) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(0, Math.min(10, number));
}

function getNewYorkDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

function parseDateOnly(value) {
  const match = String(value ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const [, year, month, day] = match;
  return Date.UTC(Number(year), Number(month) - 1, Number(day), 12);
}

function getTodayDateOnly() {
  const parts = getNewYorkDateParts();
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), 12);
}

function getDateFreshnessScore(publishedAt) {
  const publishedDate = parseDateOnly(publishedAt);
  if (!publishedDate) return null;

  const ageHours = (getTodayDateOnly() - publishedDate) / (1000 * 60 * 60);
  if (ageHours < -1) return -60;
  if (ageHours <= 24) return 100;
  if (ageHours <= 72) return 72;
  if (ageHours <= 168) return -20;
  return -85;
}

function getWindowFreshnessScore(freshnessWindow) {
  switch (normalizeText(freshnessWindow)) {
    case "last_24_hours":
    case "last 24 hours":
      return 95;
    case "24_to_72_hours":
    case "24-72 hours":
    case "24 to 72 hours":
      return 70;
    case "older_than_72_hours":
    case "older than 72 hours":
      return -65;
    default:
      return -25;
  }
}

function getSourcePriority(topic) {
  const sourceText = normalizeText([
    topic.primarySource?.name,
    topic.primarySource?.url,
    topic.sourceName,
    topic.sourceUrl,
  ].join(" "));

  return (
    SOURCE_PRIORITY_MATCHERS.find(({ patterns }) =>
      patterns.some((pattern) => sourceText.includes(pattern)),
    )?.weight ?? 0
  );
}

function getPrimarySourceUrl(topic) {
  return topic.primarySource?.url ?? topic.sourceUrl ?? "";
}

function hasValidSourceUrl(topic) {
  return /^https?:\/\//i.test(getPrimarySourceUrl(topic));
}

function getStalenessPenalty(topic) {
  switch (normalizeText(topic.stalenessRisk)) {
    case "high":
      return -90;
    case "medium":
      return -35;
    case "low":
      return 8;
    default:
      return -10;
  }
}

function getPenaltyFlagScore(topic) {
  const flagText = normalizeText([
    ...(Array.isArray(topic.penaltyFlags) ? topic.penaltyFlags : []),
    topic.verificationNote,
    topic.socialVisualReason,
  ].join(" "));

  return PENALTY_FLAG_MATCHERS.reduce((score, { weight, patterns }) => {
    return patterns.some((pattern) => flagText.includes(pattern))
      ? score + weight
      : score;
  }, 0);
}

function getVerificationPenalty(topic) {
  const sourceUrl = getPrimarySourceUrl(topic);
  const verificationNote = normalizeText(topic.verificationNote);
  const signals = topic.rankingSignals ?? {};
  let penalty = 0;

  if (!sourceUrl) penalty -= 45;
  else if (!hasValidSourceUrl(topic)) penalty -= 35;
  if (!topic.publishedAt) penalty -= 35;
  if (!verificationNote) penalty -= 30;
  if (clampScore(signals.verificationConfidence, 5) < 5) penalty -= 35;

  return penalty;
}

function getSuspiciousClaimPenalty(topic) {
  const claimText = normalizeText([
    topic.title,
    topic.summary,
    topic.instagramPotential,
    topic.verificationNote,
  ].join(" "));
  const signals = topic.rankingSignals ?? {};
  const hasSuspiciousSuperlative =
    /\b(first-ever|first ever|historic|record-breaking|record breaking|only in nyc|never before)\b/.test(
      claimText,
    );

  if (!hasSuspiciousSuperlative) return 0;

  return clampScore(signals.verificationConfidence, 5) >= 8 ? -8 : -45;
}

function getLowSocialValuePenalty(topic) {
  const signals = topic.rankingSignals ?? {};
  let penalty = 0;

  if (clampScore(signals.nycRelevance, 5) < 6) penalty -= 35;
  if (clampScore(signals.visualPotential, 5) < 5) penalty -= 28;
  if (clampScore(signals.socialConversationPotential, 5) < 5) penalty -= 28;
  if (clampScore(signals.shareability, 5) < 5) penalty -= 24;
  if (clampScore(signals.broadAppeal, 5) < 5) penalty -= 20;

  return penalty;
}

function getEditorialSignalScore(topic) {
  const signals = topic.rankingSignals ?? {};
  return (
    clampScore(signals.currentSocialMomentum, 5) * 1.6 +
    clampScore(signals.shareability, 5) * 2.2 +
    clampScore(signals.visualPotential, 5) * 1.9 +
    clampScore(signals.nycRelevance, 5) * 2 +
    clampScore(signals.socialConversationPotential, 5) * 1.8 +
    clampScore(signals.noveltyFreshness, 5) * 1.4 +
    clampScore(signals.emotionalHook, 5) * 1.1 +
    clampScore(signals.practicalUsefulness, 5) * 1.1 +
    clampScore(signals.editorialRelevance, 5) * 1.4 +
    clampScore(signals.verificationConfidence, 5) * 1.5 +
    clampScore(signals.broadAppeal, 5) * 1.2
  );
}

function getTopicFreshnessScore(topic) {
  const dateScore = getDateFreshnessScore(topic.publishedAt);
  const freshnessScore = dateScore ?? getWindowFreshnessScore(topic.freshnessWindow);

  return freshnessScore + getStalenessPenalty(topic);
}

function getTopicEditorialScore(topic) {
  return (
    getEditorialSignalScore(topic) +
    getSourcePriority(topic) +
    getPenaltyFlagScore(topic) +
    getVerificationPenalty(topic) +
    getSuspiciousClaimPenalty(topic) +
    getLowSocialValuePenalty(topic)
  );
}

function getTopicTotalScore(topic) {
  return getTopicFreshnessScore(topic) + getTopicEditorialScore(topic);
}

function rankTopicsForFreshness(topics = []) {
  return [...topics]
    .map((topic, index) => ({
      ...topic,
      pipelineFreshnessScore: Math.round(getTopicFreshnessScore(topic)),
      pipelineEditorialScore: Math.round(getTopicEditorialScore(topic)),
      pipelineTotalScore: Math.round(getTopicTotalScore(topic)),
      pipelineOriginalRank: index + 1,
    }))
    .sort((a, b) => {
      if (b.pipelineTotalScore !== a.pipelineTotalScore) {
        return b.pipelineTotalScore - a.pipelineTotalScore;
      }
      if (b.pipelineEditorialScore !== a.pipelineEditorialScore) {
        return b.pipelineEditorialScore - a.pipelineEditorialScore;
      }
      if (b.pipelineFreshnessScore !== a.pipelineFreshnessScore) {
        return b.pipelineFreshnessScore - a.pipelineFreshnessScore;
      }
      return a.pipelineOriginalRank - b.pipelineOriginalRank;
    });
}

function mergeSelectedTopicMetadata(selectedTopic, topics = []) {
  const selectedTitle = normalizeText(selectedTopic?.title);
  const sourceTopic = topics.find((topic) => normalizeText(topic.title) === selectedTitle);
  if (!sourceTopic) return selectedTopic;

  return {
    ...sourceTopic,
    ...selectedTopic,
    primarySource: selectedTopic.primarySource ?? sourceTopic.primarySource,
    publishedAt: selectedTopic.publishedAt ?? sourceTopic.publishedAt,
    freshnessWindow: selectedTopic.freshnessWindow ?? sourceTopic.freshnessWindow,
    verificationNote: selectedTopic.verificationNote ?? sourceTopic.verificationNote,
    socialVisualReason: selectedTopic.socialVisualReason ?? sourceTopic.socialVisualReason,
    socialMomentumSignals:
      selectedTopic.socialMomentumSignals ?? sourceTopic.socialMomentumSignals,
    rankingSignals: {
      ...(sourceTopic.rankingSignals ?? {}),
      ...(selectedTopic.rankingSignals ?? {}),
    },
  };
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
    topicsData = { topics: rankTopicsForFreshness(data.topics), groundingMetadata };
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
    selectedTopic = mergeSelectedTopicMetadata(
      selectionData.selectedTopic,
      topicsData.topics,
    );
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
      overlayText: conceptData.overlayText,
      fallbackText: conceptData.headline ?? conceptData.subheadline,
      layoutHint: conceptData.layoutHint ?? conceptData.textPlacement,
      subjectPlacement: conceptData.subjectPlacement,
      avoidSubjectWithText: conceptData.avoidSubjectWithText,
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
