export default function StepCard({ step, title, status, children }) {
  const isPending = status === "pending";
  const isRunning = status === "running";
  const isComplete = status === "complete";
  const isReady = status === "ready";

  return (
    <div
      className={`rounded-xl border p-5 transition-all duration-500 ${
        isPending
          ? "border-neutral-900 bg-neutral-950/50 opacity-40"
          : isRunning
          ? "border-violet-500/50 bg-neutral-900 shadow-[0_0_15px_rgba(139,92,246,0.1)]"
          : isReady
          ? "border-violet-500/40 bg-neutral-900"
          : "border-neutral-800 bg-neutral-900"
      }`}
    >
      <div className="mb-3 flex items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
            isPending
              ? "bg-neutral-800 text-neutral-500"
              : isRunning
              ? "bg-violet-600 text-white animate-pulse"
              : isReady
              ? "bg-violet-900 text-violet-200"
              : "bg-emerald-600 text-white"
          }`}
        >
          {isComplete ? "✓" : step}
        </span>
        <h3
          className={`text-sm font-semibold tracking-wide uppercase transition-colors ${
            isPending ? "text-neutral-600" : isRunning || isReady ? "text-violet-300" : "text-neutral-300"
          }`}
        >
          {title}
        </h3>
        {isRunning && (
          <span className="ml-auto text-xs text-violet-400 animate-pulse">
            Thinking...
          </span>
        )}
        {isReady && (
          <span className="ml-auto text-xs text-violet-400">
            Ready
          </span>
        )}
      </div>
      
      <div
        className={`transition-all duration-500 overflow-hidden ${
          isPending ? "max-h-0 opacity-0" : "max-h-[2000px] opacity-100"
        }`}
      >
        {isRunning && !children && (
          <div className="mt-4 space-y-3">
            <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-800"></div>
            <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-800"></div>
            <div className="h-4 w-5/6 animate-pulse rounded bg-neutral-800"></div>
          </div>
        )}
        {(isComplete || (isReady && children) || (isRunning && children)) && (
          <div className="mt-4">{children}</div>
        )}
      </div>
    </div>
  );
}
