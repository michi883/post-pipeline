import { useReducer, useCallback, useRef } from "react";

const STEP_NAMES = [
  "trending_topics",
  "topic_selection",
  "post_concept",
  "image_prompt",
  "image_generation",
  "caption",
  "final_preview",
];

function createInitialState() {
  const steps = {};
  for (const name of STEP_NAMES) {
    steps[name] = { status: "pending", result: null };
  }
  return { status: "idle", error: null, steps };
}

function reducer(state, action) {
  switch (action.type) {
    case "START":
      return { ...createInitialState(), status: "running" };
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
      return createInitialState();
    default:
      return state;
  }
}

export function usePipeline() {
  const [state, dispatch] = useReducer(reducer, null, createInitialState);
  const eventSourceRef = useRef(null);

  const generate = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    dispatch({ type: "START" });

    // Use direct Cloud Run URL in production to bypass Firebase Hosting 60s timeout limit.
    // In local development, use relative path to utilize Vite proxy.
    const API_BASE = import.meta.env.PROD 
      ? "https://backend-jitcs6fnqa-uc.a.run.app" 
      : "";
      
    const es = new EventSource(`${API_BASE}/api/generate`);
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
  }, []);

  const reset = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    dispatch({ type: "RESET" });
  }, []);

  return { state, generate, reset };
}
