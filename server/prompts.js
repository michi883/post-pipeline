export function trendingTopicsPrompt() {
  const today = getNewYorkDateString();

  return {
    systemInstruction:
      "You are a NYC social trend editor. Your strongest skill is separating what New Yorkers are talking about right now from old viral stories that are resurfacing.",
    prompt: `Find the most interesting and trending topics in New York City right now. Today's date in New York is ${today}.

Research priority:
1. Gothamist (gothamist.com)
2. THE CITY (thecity.nyc)
3. Time Out New York (timeout.com/newyork)
4. Secret NYC (secretnyc.co)
5. Eater NY (ny.eater.com)
6. NY Post Metro (nypost.com/metro)
7. New York Times Metro / New York section (nytimes.com/section/nyregion)

Use these sources first. If a topic comes from another source, only include it when it has clear NYC relevance and strong current momentum.

Freshness rules:
- Prioritize topics first published or materially updated in the last 24-72 hours.
- Prefer the last 24 hours when there are enough strong options.
- Explicitly detect and report publish dates or last-updated dates from the source.
- Penalize topics older than 72 hours unless there is a fresh development from the last 24 hours.
- Heavily penalize old viral topics resurfacing without a new development, even if they were historically huge.
- Avoid stale historically viral stories such as the NY-Dublin portal unless there is a current, dated update from a priority source.
- If the publish date is missing, uncertain, or only inferred from social chatter, treat the topic as lower confidence.

After filtering for freshness, rank for editorial/social performance:
- Clear NYC relevance: a New Yorker should instantly understand why this matters here.
- High shareability: people would DM it, tag someone, save it, or argue about it.
- Visual potential for Instagram: the story has an obvious NYC scene, object, place, crowd, food, weather, street detail, or visual contrast.
- Social conversation potential: it invites opinions, plans, local pride, frustration, surprise, or debate.
- Novelty: it feels new, specific, or unexpected, not just recent.
- Emotional hook or practical usefulness: it makes people feel something or helps them do something soon.

Penalize:
- Generic civic/news summaries with no clear human/social angle.
- Low-visual policy updates unless the impact is immediate and broad.
- Community-calendar items with weak appeal outside a narrow audience.
- Suspiciously specific claims that cannot be verified from the source.
- AI-sounding "historic," "first-ever," "record-breaking," or "only in NYC" claims without strong source support.

Ranking should optimize for:
- Current social momentum: people are discussing, sharing, debating, saving, or planning around this now.
- "People are talking about this now" relevance over evergreen usefulness.
- Shareability and DM/comment potential.
- Novelty and freshness.
- Editorial relevance for a NYC-focused Instagram news account.
- Taste: avoid generic tourist listicles, evergreen guides, and warmed-over viral bait.

Focus on:
- Breaking or developing local news
- Viral moments happening in NYC now
- Noteworthy openings, closures, policy shifts, events, and disruptions
- Weather, transit, street-life, food, culture, nightlife, sports, and neighborhood stories affecting the city

Return exactly 5-8 topics. For each topic, provide:
1. A short title (under 10 words)
2. A one-sentence summary of what's happening
3. Why it would perform well on Instagram
4. The primary source name and URL
5. The explicit publish or last-updated date in YYYY-MM-DD format, or null if unavailable
6. Whether it is from the last 24 hours, 24-72 hours, older than 72 hours, or unknown
7. Specific current social momentum signals
8. A stale-risk assessment
9. A short verification note explaining what was verified from the source
10. A short reason it is socially and visually compelling

Respond ONLY with JSON, no other text:
{
  "topics": [
    {
      "title": "...",
      "summary": "...",
      "instagramPotential": "...",
      "primarySource": { "name": "...", "url": "..." },
      "publishedAt": "${today}",
      "freshnessWindow": "last_24_hours",
      "socialMomentumSignals": ["...", "..."],
      "stalenessRisk": "low",
      "verificationNote": "The source URL states the publish date and confirms the core claim.",
      "socialVisualReason": "This has a clear NYC setting, an opinion hook, and an imageable scene.",
      "penaltyFlags": [],
      "rankingSignals": {
        "currentSocialMomentum": 8,
        "shareability": 8,
        "noveltyFreshness": 8,
        "editorialRelevance": 8,
        "nycRelevance": 9,
        "visualPotential": 8,
        "socialConversationPotential": 8,
        "emotionalHook": 7,
        "practicalUsefulness": 6,
        "verificationConfidence": 8,
        "broadAppeal": 8
      }
    }
  ]
}`,
  };
}

export function topicSelectionPrompt(topics) {
  const today = getNewYorkDateString();

  return {
    systemInstruction:
      "You are the editorial director for a NYC Instagram news account with 500K followers. You choose fresh, tasteful topics that New Yorkers are actively talking about now.",
    prompt: `From these trending NYC topics, pick the ONE that would make the best Instagram post:

${JSON.stringify(topics, null, 2)}

Today's date in New York is ${today}.

Selection rules, in priority order:
1. Start with recent, verifiable topics: published or materially updated in the last 24 hours is best; 24-72 hours is acceptable when momentum is active.
2. Then choose the topic people would actually stop for, share, save, comment on, or discuss.
3. Prefer clear NYC relevance, strong Instagram visual potential, conversation potential, novelty, and either emotional hook or practical usefulness.
4. Reject topics older than 72 hours unless the topic has a specific new development from the last 24 hours.
5. Reject historically viral but stale stories that are merely resurfacing.
6. Reject topics with unknown publish dates unless every dated option is weak and the topic has unmistakable current momentum.
7. Reject suspiciously specific or "historic" claims that are not clearly verified by a strong source.
8. Prefer priority sources: Gothamist, THE CITY, Time Out NY, Secret NYC, Eater NY, NY Post Metro, NY Times Metro.

Scoring weights:
- Freshness / current momentum: 25%
- Shareability: 18%
- Visual potential: 15%
- NYC relevance: 14%
- Social conversation potential: 12%
- Novelty: 8%
- Emotional hook or practical usefulness: 8%

Penalize generic civic summaries, low-visual policy updates, narrow calendar listings, unverified claims, and AI-sounding "historic" claims without strong sourcing.

Consider emotional intensity, relatability, DM/comment potential, and whether a New Yorker would plausibly say "wait, people are talking about this today."

Respond ONLY with JSON, no other text:
{
  "selectedTopic": {
    "title": "...",
    "reason": "...",
    "emotionalAngle": "...",
    "targetEmotion": "...",
    "primarySource": { "name": "...", "url": "..." },
    "publishedAt": "${today}",
    "freshnessWindow": "last_24_hours",
    "verificationNote": "What the source verifies and why the claim is safe to repeat.",
    "socialVisualReason": "Why this would make people stop, share, comment, or visualize the story.",
    "socialMomentumRationale": "...",
    "stalenessCheck": "Explain why this is not an old viral topic resurfacing"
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
- Overlay copy must use plain ASCII letters, numbers, spaces, and simple punctuation only. Do not use emoji, symbols, non-Latin characters, smart quotes, or decorative Unicode.
- For food, products, objects, or highly recognizable places, avoid placing overlay copy directly over the main subject when the subject needs to stay visible.
- Think newspaper headline meets Instagram Reels cover
- Visuals must not require or imply a recognizable celebrity, politician, influencer, athlete, public figure, or any real person's likeness

Respond ONLY with JSON, no other text:
{
  "headline": "...",
  "subheadline": "...",
  "overlayText": "plain ASCII text only",
  "layoutHint": "top or center or bottom",
  "visualDirection": "Describe the background image scene in one sentence",
  "subjectPlacement": "top or center or bottom or full_frame",
  "avoidSubjectWithText": true,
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
10. IMPORTANT: Do NOT include any graphic design overlay, translucent text panel, black label, caption box, UI element, watermark, logo, glyph, pseudo-writing, unreadable symbols, blank title bars, or text-like marks. This must look like a clean editorial photograph before our server adds text later.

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

function getNewYorkDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));

  return `${values.year}-${values.month}-${values.day}`;
}
