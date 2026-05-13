import "dotenv/config";
import express from "express";
import cors from "cors";
import { runPipeline } from "./pipeline.js";
import { IMAGE_OVERLAY_ENGINE_VERSION } from "./imageOverlay.js";
import {
  getFixtureOutputsBeforeStep,
  parseDebugStep,
} from "../shared/pipelineFixtures.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    overlayEngineVersion: IMAGE_OVERLAY_ENGINE_VERSION,
    cloudRunRevision: process.env.K_REVISION ?? null,
    service: process.env.K_SERVICE ?? null,
  });
});

app.get("/api/generate", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.flushHeaders();

  const sendEvent = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  let aborted = false;
  req.on("close", () => {
    aborted = true;
  });

  const startStep = parseDebugStep(req.query.startStep) ?? 1;
  const endStep = parseDebugStep(req.query.endStep);
  const priorResults =
    req.query.fixture === "1" && startStep > 1
      ? getFixtureOutputsBeforeStep(startStep)
      : {};

  runPipeline(sendEvent, { startStep, endStep, priorResults })
    .then(() => {
      if (!aborted) sendEvent("done", { success: true });
    })
    .catch((err) => {
      console.error("Pipeline error:", err);
      if (!aborted) sendEvent("error", { message: err.message });
    })
    .finally(() => {
      if (!aborted) res.end();
    });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
