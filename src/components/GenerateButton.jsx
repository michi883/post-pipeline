export default function GenerateButton({
  status,
  currentStep,
  totalSteps,
  onClick,
  completeLabel = "Generate Again",
  idleLabel = "Generate Post",
}) {
  const isRunning = status === "running";

  const label = isRunning && currentStep > 0
    ? `Generating (Step ${currentStep}/${totalSteps})...`
    : isRunning
    ? "Generating..."
    : status === "complete" || status === "debug-ready"
    ? completeLabel
    : idleLabel;

  const progressPercentage = isRunning && currentStep > 0 
    ? ((currentStep - 1) / totalSteps) * 100 
    : 0;

  return (
    <div className="relative inline-block w-full max-w-md">
      <button
        onClick={onClick}
        disabled={isRunning}
        className="relative w-full overflow-hidden rounded-xl bg-violet-600 px-8 py-4 text-lg font-bold text-white transition-all hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-90"
      >
        {/* Progress bar background */}
        {isRunning && (
          <div 
            className="absolute left-0 top-0 h-full bg-violet-800 transition-all duration-500 ease-in-out"
            style={{ width: `${progressPercentage}%` }}
          />
        )}
        
        {/* Button content */}
        <div className="relative z-10 flex items-center justify-center gap-3">
          {isRunning && (
            <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
          <span>{label}</span>
        </div>
      </button>
    </div>
  );
}
