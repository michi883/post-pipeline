import { useReducer, useCallback, useRef } from "react";
import {
  getFixtureOutputsBeforeStep,
  getStepName,
  STEP_NAMES,
} from "../../shared/pipelineFixtures.js";

function createBaseSteps() {
  const steps = {};
  for (const name of STEP_NAMES) {
    steps[name] = { status: "pending", result: null };
  }
  return steps;
}

function createInitialState(debugStep = null) {
  const steps = createBaseSteps();

  if (debugStep) {
    const fixtures = getFixtureOutputsBeforeStep(debugStep);
    for (const [name, result] of Object.entries(fixtures)) {
      steps[name] = { status: "complete", result };
    }

    const stepName = getStepName(debugStep);
    if (stepName) {
      steps[stepName] = { status: "ready", result: null };
    }

    return { status: "debug-ready", error: null, debugStep, steps };
  }

  return { status: "idle", error: null, debugStep: null, steps };
}

function createRunningState(startStep = 1) {
  const steps = createBaseSteps();
  const fixtures = startStep > 1 ? getFixtureOutputsBeforeStep(startStep) : {};

  for (const [name, result] of Object.entries(fixtures)) {
    steps[name] = { status: "complete", result };
  }

  const stepName = getStepName(startStep);
  if (stepName) {
    steps[stepName] = { status: "running", result: null };
  }

  return { status: "running", error: null, debugStep: startStep > 1 ? startStep : null, steps };
}

function reducer(state, action) {
  switch (action.type) {
    case "START":
      return createRunningState(action.startStep ?? 1);
    case "STEP_UPDATE": {
      const { name, status, result } = action.payload;
      return {
        ...state,
        steps: {
          ...state.steps,
          [name]: { status, result: result ?? state.steps[name]?.result },
        },
      };
    }
    case "DONE":
      return { ...state, status: "complete" };
    case "ERROR":
      return { ...state, status: "error", error: action.payload };
    case "RESET":
      return createInitialState(action.debugStep ?? null);
    default:
      return state;
  }
}

export function usePipeline(debugStep = null) {
  const [state, dispatch] = useReducer(
    reducer,
    debugStep,
    createInitialState,
  );
  const eventSourceRef = useRef(null);

  const startPipeline = useCallback((startStep = 1) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    dispatch({ type: "START", startStep });

    // Use direct Cloud Run URL in production to bypass Firebase Hosting 60s timeout limit.
    // In local development, use relative path to utilize Vite proxy.
    const API_BASE = import.meta.env.PROD 
      ? "https://backend-jitcs6fnqa-uc.a.run.app" 
      : "";

    const params = new URLSearchParams();
    if (startStep > 1) {
      params.set("startStep", String(startStep));
      params.set("fixture", "1");
    }
    if (debugStep === 6 && startStep === 6) {
      params.set("endStep", "6");
    }

    const query = params.size ? `?${params.toString()}` : "";
    const es = new EventSource(`${API_BASE}/api/generate${query}`);
    eventSourceRef.current = es;

    es.addEventListener("step", (e) => {
      const data = JSON.parse(e.data);
      dispatch({
        type: "STEP_UPDATE",
        payload: { name: data.name, status: data.status, result: data.result },
      });
    });

    es.addEventListener("done", () => {
      dispatch({ type: "DONE" });
      es.close();
      eventSourceRef.current = null;
    });

    es.addEventListener("error", (e) => {
      if (e.data) {
        const data = JSON.parse(e.data);
        dispatch({ type: "ERROR", payload: data.message });
      } else {
        dispatch({ type: "ERROR", payload: "Connection lost" });
      }
      es.close();
      eventSourceRef.current = null;
    });
  }, [debugStep]);

  const generate = useCallback(() => {
    startPipeline(1);
  }, [startPipeline]);

  const resume = useCallback(() => {
    if (debugStep) {
      startPipeline(debugStep);
    }
  }, [debugStep, startPipeline]);

  const reset = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    dispatch({ type: "RESET", debugStep });
  }, [debugStep]);

  return { state, generate, resume, reset, isDebugResume: Boolean(debugStep) };
}
