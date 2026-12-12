# Post Pipeline

Post Pipeline is an AI-powered generator of New York City Instagram posts. You click **Generate Post**, and the app researches what is trending in NYC, picks one story, designs a post around it, generates a photo, adds a headline to the photo, and writes a caption with hashtags. Each step appears in the browser as it finishes.

It does **not** publish to Instagram. The result is an on-screen preview with a button to copy the caption. Nothing is stored, so a page reload loses the post.

## The pipeline

| # | Step | What happens | Done by |
|---|------|--------------|---------|
| 1 | Trending topics | Finds 5-8 current NYC stories with sources, dates and ranking signals, then re-ranks them in code | Gemini text model with Google Search grounding |
| 2 | Topic selection | Picks one story and an emotional angle | Gemini text model |
| 3 | Post concept | Headline, overlay text (3-8 words), visual direction, text placement | Gemini text model |
| 4 | Image prompt | Writes a detailed prompt for a photorealistic, text-free 4:5 image | Gemini text model |
| 5 | Image generation | Generates the photo and crops it to a 1080×1350 JPEG | Gemini image model + `sharp` |
| 6 | Caption overlay | Draws the headline onto the photo | Server code (SVG + `sharp`) |
| 7 | Caption | Writes a caption (under 150 words) and 5-10 hashtags | Gemini text model |
| 8 | Final preview | Shows an Instagram-style mockup of the post | Browser |

The models are `gemini-3-flash-preview` for text and `gemini-3.1-flash-image-preview` for images.

### Topic ranking

The model's order is not used as is. `server/pipeline.js` scores each topic again:

- **Freshness:** stories from the last day or three score high; older or possibly stale ones are penalized.
- **Editorial signals:** a weighted sum of shareability, NYC relevance, visual potential, conversation potential and similar ratings.
- **Source priority:** a bonus for Gothamist, THE CITY, Time Out NY, Secret NYC, Eater NY, NY Post and NY Times.
- **Penalties:** missing source or date, low verification confidence, unsupported "first-ever" or "historic" claims, and weak social value.

The ratings and verification notes come from the model itself. The code does not open the source URLs to check them. Step 2 receives the ranked list and can pick any topic on it.

### Image rules

- The image model is told to render no text, logos or signs. All lettering is added in step 6, so spelling and layout are controlled by code.
- It is also told not to depict real or recognizable people.
- If no image comes back, the server retries once with a safer prompt.
- Overlay text is reduced to upper-case ASCII, at most 8 words and 54 characters, then sized, wrapped and positioned to avoid covering the main subject.

## Architecture

```
React + Vite + Tailwind  ──  GET /api/generate (Server-Sent Events)  ──  Express  ──  Gemini API
   Firebase Hosting                                                     Cloud Run
```

| Path | Contents |
|------|----------|
| `src/` | React UI. `hooks/usePipeline.js` consumes the event stream |
| `server/index.js` | Express server and endpoints |
| `server/pipeline.js` | Step orchestration and topic ranking |
| `server/prompts.js` | All model prompts |
| `server/gemini.js` | Gemini calls and image resizing |
| `server/imageOverlay.js` | Headline layout and compositing |
| `shared/pipelineFixtures.js` | Step names and mock outputs for debugging |

### API

- `GET /api/health`: status, overlay engine version and Cloud Run revision.
- `GET /api/generate`: runs the pipeline and streams `step`, `done` and `error` events. Optional query parameters:
  - `startStep` (1-7): start at this step.
  - `fixture=1`: use mock outputs for the earlier steps.
  - `endStep` (6 or 7): stop after this step.

## Run locally

You need Node.js 22 (the version used in the Dockerfile) and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
npm install
echo "GEMINI_API_KEY=your-key" > .env
npm run dev
```

Open the URL Vite prints (normally http://localhost:5173). The API runs on port 3001, and Vite proxies `/api` to it.

### Debug mode

Add `?debug=N` (1-7) to the page URL to skip to step N with mock data for the steps before it. For example, `?debug=6` runs only the overlay step, with no Gemini calls. `?debug=7` calls Gemini only for the caption.

## Deploy

The backend goes to Cloud Run and the frontend to Firebase Hosting, both in the `post-pipeline` project. You need authenticated `gcloud` and `firebase` CLIs and `GEMINI_API_KEY` in `.env`.

```bash
npm run deploy          # both
npm run deploy:backend
npm run deploy:frontend
```

The production frontend calls the Cloud Run URL directly, to avoid Firebase Hosting's 60-second timeout. That URL is hard-coded in `src/hooks/usePipeline.js`; change it if you deploy your own copy.

The Dockerfile installs fonts so the headline renders on Cloud Run.

## Limitations

- **Open endpoint:** the backend is deployed with `--allow-unauthenticated`, allows any origin and has no rate limit. Anyone with the URL can spend your Gemini quota.
- **Fact accuracy:** the concept and caption steps receive the topic title and emotional angle, not the story summary or source. Check the facts before posting.
- **Stopping a run:** closing the page does not stop a pipeline already running on the server.
- **Tests:** there is no automated test suite.
