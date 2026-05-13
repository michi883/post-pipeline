export function trendingTopicsPrompt() {
  return {
    systemInstruction:
      "You are a social media researcher for a NYC-focused Instagram news account similar to Secret NYC, Time Out NYC, and ABC7NY.",
    prompt: `Find the most interesting and trending topics in New York City from the last 8 hours. Focus on:
- Breaking or developing local news
- Viral moments happening in NYC
- Noteworthy events, openings, closures
- Weather events or transit disruptions affecting the city
- Cultural moments (food, art, nightlife, sports)

Return exactly 5-8 topics. For each topic, provide:
1. A short title (under 10 words)
2. A one-sentence summary of what's happening
3. Why it would perform well on Instagram

Respond ONLY with JSON, no other text:
{
  "topics": [
    { "title": "...", "summary": "...", "instagramPotential": "..." }
  ]
}`,
  };
}

export function topicSelectionPrompt(topics) {
  return {
    systemInstruction:
      "You are the editorial director for a NYC Instagram news account with 500K followers. Your job is to pick the single topic that will get the most engagement.",
    prompt: `From these trending NYC topics, pick the ONE that would make the best Instagram post:

${JSON.stringify(topics, null, 2)}

Consider:
- Emotional intensity (outrage, delight, surprise, fear, nostalgia)
- Visual potential (can we create a compelling image?)
- Relatability to everyday New Yorkers
- Shareability (would someone DM this to a friend?)
- Timeliness

Respond ONLY with JSON, no other text:
{
  "selectedTopic": {
    "title": "...",
    "reason": "...",
    "emotionalAngle": "...",
    "targetEmotion": "..."
  }
}`,
  };
}

export function postConceptPrompt(selectedTopic) {
  return {
    systemInstruction:
      "You are a creative director for a top-performing NYC Instagram account. You specialize in posts that stop the scroll.",
    prompt: `Create an Instagram post concept for this topic:

Topic: ${selectedTopic.title}
Emotional angle: ${selectedTopic.emotionalAngle}
Target emotion: ${selectedTopic.targetEmotion}

The post should follow the style of Secret NYC / Time Out NYC / ABC7NY:
- Bold, large overlay copy rendered later by our server, not by image generation
- The overlay copy should be 3-8 words, punchy, emotional, and can be edgy/catchy
- Think newspaper headline meets Instagram Reels cover
- Visuals must not require or imply a recognizable celebrity, politician, influencer, athlete, public figure, or any real person's likeness

Respond ONLY with JSON, no other text:
{
  "headline": "...",
  "subheadline": "...",
  "overlayText": "...",
  "layoutHint": "top or center or bottom",
  "visualDirection": "Describe the background image scene in one sentence",
  "textPlacement": "top or center or bottom",
  "emotionalHook": "What makes someone stop scrolling"
}`,
  };
}

export function imagePromptPrompt(concept) {
  return {
    systemInstruction:
      "You are an expert at writing prompts for AI image generation. You specialize in creating photorealistic, Instagram-native social media graphics.",
    prompt: `Write a detailed image generation prompt for this Instagram post:

Visual direction: ${concept.visualDirection}

Requirements for the prompt you write:
1. IMPORTANT: The image must be PURELY VISUAL. Do NOT ask the image generator to render any text, words, letters, headlines, or signs.
2. The image should serve as a powerful, dramatic, photorealistic background that conveys the emotion of the topic WITHOUT relying on text.
3. Background should be photorealistic NYC imagery, not illustrated or AI-looking.
4. Aspect ratio is 4:5 (Instagram portrait).
5. The overall feel should be urgent, newsworthy, scroll-stopping.
6. Lighting should feel natural and editorial.
7. Include specific details: time of day, weather, camera angle, depth of field.
8. IMPORTANT: Do NOT depict violence, confrontation, protests, injury, weapons, or any unsafe/controversial imagery. Focus on iconic NYC scenery, architecture, streets, and atmosphere. Keep the visual tone dramatic but safe.
9. IMPORTANT: Do NOT depict or imitate any recognizable celebrity, politician, influencer, athlete, public figure, or real person's likeness. If people are present, describe them only as generic non-identifiable passersby, silhouettes, turned-away figures, distant crowds, or out-of-focus background pedestrians with no recognizable faces.

Write ONLY the image generation prompt as one detailed paragraph.

Respond ONLY with JSON, no other text:
{
  "imagePrompt": "..."
}`,
  };
}

export function captionPrompt(selectedTopic, concept) {
  return {
    systemInstruction:
      "You are a social media copywriter for a NYC Instagram account with 500K followers. You write captions that drive engagement.",
    prompt: `Write an Instagram caption for this post:

Topic: ${selectedTopic.title}
Overlay text on image: ${concept.overlayText ?? concept.headline}
Emotional angle: ${selectedTopic.emotionalAngle}

Caption guidelines:
- First line must hook the reader (question, bold statement, or hot take)
- Keep it under 150 words
- Include a call to action (tag a friend, save this, what do you think?)
- End with 5-10 relevant hashtags mixing broad NYC and niche topic hashtags
- Tone: conversational, local, slightly urgent
- Do NOT repeat the headline verbatim

Respond ONLY with JSON, no other text:
{
  "caption": "...",
  "hashtags": ["#nyc", "#newyork", ...]
}`,
  };
}
