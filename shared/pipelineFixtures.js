export const RUNNABLE_STEPS = [
  { step: 1, name: "trending_topics" },
  { step: 2, name: "topic_selection" },
  { step: 3, name: "post_concept" },
  { step: 4, name: "image_prompt" },
  { step: 5, name: "image_generation" },
  { step: 6, name: "image_composition" },
  { step: 7, name: "caption" },
];

export const STEP_NAMES = [
  ...RUNNABLE_STEPS.map(({ name }) => name),
  "final_preview",
];

const MOCK_COMPOSITION_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="360" height="450" viewBox="0 0 360 450">
  <rect x="13" y="157" width="334" height="136" rx="10" fill="#000000" opacity="0.32"/>
  <g font-family="Arial Black, Impact, DejaVu Sans, sans-serif" font-size="50" font-weight="900" letter-spacing="0">
    <g fill="none" stroke="#000000" stroke-width="5" stroke-linejoin="round">
      <text x="180" y="224" text-anchor="middle">WINTER IS</text>
      <text x="180" y="275" text-anchor="middle">SO BACK</text>
    </g>
    <g fill="#ffffff">
      <text x="180" y="224" text-anchor="middle">WINTER IS</text>
      <text x="180" y="275" text-anchor="middle">SO BACK</text>
    </g>
  </g>
</svg>`;

const MOCK_COMPOSITED_JPEG_BASE64 =
  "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";

export const PIPELINE_FIXTURE_OUTPUTS = {
  trending_topics: {
    topics: [
      {
        title: "Late-Night Subway Service Changes",
        summary:
          "Several major subway lines are running overnight reroutes while crews finish signal upgrades.",
        instagramPotential:
          "Transit changes are highly shareable because New Yorkers tag friends and save updates before commuting.",
      },
      {
        title: "Bryant Park Winter Market Returns",
        summary:
          "Holiday kiosks, food stalls, and the seasonal rink are drawing heavy Midtown crowds again.",
        instagramPotential:
          "The market has strong visual appeal and taps into seasonal NYC nostalgia.",
      },
      {
        title: "Queens Night Market Extension",
        summary:
          "The popular food market added extra dates after a surge in weekend attendance.",
        instagramPotential:
          "Food posts invite comments, recommendations, and DMs between local friends.",
      },
      {
        title: "Brooklyn Bridge Lane Debate",
        summary:
          "City officials are weighing new changes to reduce crowding between cyclists and pedestrians.",
        instagramPotential:
          "The bridge is iconic, and transportation debates reliably trigger local opinions.",
      },
      {
        title: "Record Rooftop Dining Demand",
        summary:
          "Restaurants across Manhattan are reporting packed rooftop reservations after a warm-weather stretch.",
        instagramPotential:
          "Aspirational dining visuals pair well with practical where-to-go engagement.",
      },
    ],
    groundingMetadata: null,
  },
  topic_selection: {
    selectedTopic: {
      title: "Bryant Park Winter Market Returns",
      reason:
        "It combines strong seasonal emotion with recognizable Midtown visuals and immediate weekend relevance.",
      emotionalAngle: "New Yorkers are eager for a familiar holiday ritual to begin again.",
      targetEmotion: "nostalgia",
    },
  },
  post_concept: {
    headline: "WINTER IS BACK",
    subheadline: "Bryant Park's market season has returned",
    overlayText: "WINTER IS SO BACK",
    layoutHint: "center",
    visualDirection:
      "A crowded Bryant Park evening scene with glowing kiosks, skaters, steam from food stalls, and Midtown towers in the background.",
    textPlacement: "top",
    emotionalHook:
      "The image should make people feel the first unmistakable rush of NYC holiday season energy.",
  },
  image_prompt: {
    imagePrompt:
      "Photorealistic editorial image of Bryant Park in Manhattan at blue hour during the winter market season, glowing vendor kiosks surrounding the ice rink, bundled non-identifiable New Yorkers walking through warm lights with no recognizable faces, steam rising from food stalls, Midtown skyscrapers visible above the trees, wet pavement reflecting amber light, shot from a slightly elevated wide angle with natural depth of field, dramatic but inviting NYC news photography mood, 4:5 Instagram portrait composition, no text, no words, no signs, no letters, no celebrities, no politicians, no public figures, no real person likenesses.",
  },
  image_generation: {
    base64:
      "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDgwIDEzNTAiPjxkZWZzPjxsaW5lYXJHcmFkaWVudCBpZD0icyIgeDE9IjAiIHgyPSIwIiB5MT0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzEwMTgyNyIvPjxzdG9wIG9mZnNldD0iMC41NSIgc3RvcC1jb2xvcj0iIzIwMzQ0YSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzExMTgyNyIvPjwvbGluZWFyR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJnIiBjeD0iNTAlIiBjeT0iNDUlIiByPSI1NSUiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2Y4ZDM4YSIgc3RvcC1vcGFjaXR5PSIwLjkiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmOGQzOGEiIHN0b3Atb3BhY2l0eT0iMCIvPjwvcmFkaWFsR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDgwIiBoZWlnaHQ9IjEzNTAiIGZpbGw9InVybCgjcykiLz48cmVjdCB3aWR0aD0iMTA4MCIgaGVpZ2h0PSIxMzUwIiBmaWxsPSJ1cmwoI2cpIi8+PGcgZmlsbD0iIzBiMTIyMCI+PHJlY3QgeD0iOTAiIHk9IjI1NSIgd2lkdGg9Ijk1IiBoZWlnaHQ9IjUzMCIvPjxyZWN0IHg9IjIxMCIgeT0iMTg1IiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjYxMCIvPjxyZWN0IHg9Ijc2MCIgeT0iMjEwIiB3aWR0aD0iMTIwIiBoZWlnaHQ9IjU5NSIvPjxyZWN0IHg9IjkwMCIgeT0iMzAwIiB3aWR0aD0iODAiIGhlaWdodD0iNTA1Ii8+PC9nPjxnIGZpbGw9IiNmN2M2NmQiIG9wYWNpdHk9IjAuODUiPjxjaXJjbGUgY3g9IjIyMCIgY3k9Ijc1MCIgcj0iOCIvPjxjaXJjbGUgY3g9IjM5MCIgY3k9IjczMCIgcj0iOCIvPjxjaXJjbGUgY3g9IjU2MCIgY3k9IjcyMCIgcj0iOCIvPjxjaXJjbGUgY3g9IjcyMCIgY3k9Ijc0MiIgcj0iOCIvPjxjaXJjbGUgY3g9Ijg1MCIgY3k9Ijc2MCIgcj0iOCIvPjwvZz48Zz48cmVjdCB4PSI5MCIgeT0iNzcwIiB3aWR0aD0iOTAwIiBoZWlnaHQ9IjMwMCIgcng9IjM2IiBmaWxsPSIjZjJiODViIiBvcGFjaXR5PSIwLjgyIi8+PHJlY3QgeD0iMTIwIiB5PSI4MzUiIHdpZHRoPSI4NDAiIGhlaWdodD0iMTkwIiByeD0iMjIiIGZpbGw9IiMyNDE1MjUiIG9wYWNpdHk9IjAuNyIvPjxwYXRoIGQ9Ik0xMjAgODM1aDg0MGwtOTAtMTEwSDIxMHoiIGZpbGw9IiM4ZTI0MzgiLz48cGF0aCBkPSJNMjEwIDcyNWg2NjAiIHN0cm9rZT0iI2ZmZDU4YSIgc3Ryb2tlLXdpZHRoPSIxOCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBvcGFjaXR5PSIwLjgiLz48L2c+PGVsbGlwc2UgY3g9IjU0MCIgY3k9IjExMTAiIHJ4PSIzOTUiIHJ5PSI3NSIgZmlsbD0iI2Q2ZWRmNSIgb3BhY2l0eT0iMC41Ii8+PGcgZmlsbD0iIzExMTgyNyIgb3BhY2l0eT0iMC45Ij48Y2lyY2xlIGN4PSI0MTAiIGN5PSIxMDEwIiByPSIyNCIvPjxyZWN0IHg9IjM5NCIgeT0iMTAzNSIgd2lkdGg9IjMyIiBoZWlnaHQ9IjcwIiByeD0iMTYiLz48Y2lyY2xlIGN4PSI2MjAiIGN5PSIxMDAwIiByPSIyNCIvPjxyZWN0IHg9IjYwNCIgeT0iMTAyNSIgd2lkdGg9IjMyIiBoZWlnaHQ9Ijc0IiByeD0iMTYiLz48L2c+PC9zdmc+",
    mimeType: "image/svg+xml",
    width: 1080,
    height: 1350,
  },
  image_composition: {
    base64: MOCK_COMPOSITED_JPEG_BASE64,
    mimeType: "image/jpeg",
    width: 180,
    height: 225,
    overlayText: "WINTER IS SO BACK",
    layoutHint: "center",
    svg: MOCK_COMPOSITION_SVG,
    finalCompositedJpegUrl: `data:image/jpeg;base64,${MOCK_COMPOSITED_JPEG_BASE64}`,
  },
  caption: {
    caption:
      "NYC's holiday season just got its unofficial starting signal. Bryant Park's winter market energy is back in Midtown, and the city already feels a little more cinematic. Are you going for the food stalls, the rink, or just the lights? Tag the friend who needs a market night.",
    hashtags: [
      "#nyc",
      "#newyork",
      "#bryantpark",
      "#midtown",
      "#wintermarket",
      "#nycfood",
      "#thingstodoinnyc",
      "#nycseason",
    ],
  },
};

export function parseDebugStep(value) {
  if (value === null || value === undefined || value === "") return null;
  const step = Number(value);
  if (!Number.isInteger(step)) return null;
  return RUNNABLE_STEPS.some((entry) => entry.step === step) ? step : null;
}

export function getStepName(step) {
  return RUNNABLE_STEPS.find((entry) => entry.step === step)?.name ?? null;
}

export function getFixtureOutputsBeforeStep(step) {
  return Object.fromEntries(
    RUNNABLE_STEPS.filter((entry) => entry.step < step).map((entry) => [
      entry.name,
      PIPELINE_FIXTURE_OUTPUTS[entry.name],
    ]),
  );
}
