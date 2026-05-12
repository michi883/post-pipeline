import { usePipeline } from "./hooks/usePipeline.js";
import GenerateButton from "./components/GenerateButton.jsx";
import StepCard from "./components/StepCard.jsx";
import TrendingTopics from "./components/TrendingTopics.jsx";
import PostConcept from "./components/PostConcept.jsx";
import ImagePrompt from "./components/ImagePrompt.jsx";
import ImagePreview from "./components/ImagePreview.jsx";
import Caption from "./components/Caption.jsx";
import FinalPreview from "./components/FinalPreview.jsx";

export default function App() {
  const { state, generate, reset } = usePipeline();
  const { steps } = state;

  const selectedTopic = steps.topic_selection.result?.selectedTopic;
  const image = steps.image_generation.result;
  const captionData = steps.caption.result;

  // Determine current step index
  const stepEntries = Object.entries(steps);
  const currentStepIndex = stepEntries.findIndex(([, s]) => s.status === "running") + 1;
  const totalSteps = stepEntries.length - 1; // excluding final_preview

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-black tracking-tight">Post Pipeline</h1>
          <p className="mt-2 text-sm text-neutral-500">
            AI-powered NYC Instagram content generator
          </p>
        </header>

        <div className="mb-8 text-center">
          <GenerateButton
            status={state.status}
            currentStep={currentStepIndex}
            totalSteps={totalSteps}
            onClick={state.status === "complete" ? () => { reset(); setTimeout(generate, 0); } : generate}
          />
        </div>

        {state.error && (
          <div className="mb-6 rounded-xl border border-red-800 bg-red-950/50 p-4 text-center text-sm text-red-300">
            {state.error}
          </div>
        )}

        <div className="space-y-4">
          {steps.trending_topics.status !== "pending" && (
            <StepCard
              step={1}
              title="Trending Topics"
              status={steps.trending_topics.status}
            >
              <TrendingTopics
                topics={steps.trending_topics.result?.topics ?? []}
                selectedTopic={selectedTopic}
              />
            </StepCard>
          )}

          {steps.topic_selection.status !== "pending" && (
            <StepCard
              step={2}
              title="Topic Selection"
              status={steps.topic_selection.status}
            >
              {selectedTopic && (
                <div className="space-y-1">
                  <p className="font-semibold text-white">
                    {selectedTopic.title}
                  </p>
                  <p className="text-sm text-neutral-400">
                    {selectedTopic.reason}
                  </p>
                  <p className="text-xs text-violet-400">
                    Emotion: {selectedTopic.targetEmotion}
                  </p>
                </div>
              )}
            </StepCard>
          )}

          {steps.post_concept.status !== "pending" && (
            <StepCard
              step={3}
              title="Post Concept"
              status={steps.post_concept.status}
            >
              {steps.post_concept.result && (
                <PostConcept concept={steps.post_concept.result} />
              )}
            </StepCard>
          )}

          {steps.image_prompt.status !== "pending" && (
            <StepCard
              step={4}
              title="Image Prompt"
              status={steps.image_prompt.status}
            >
              {steps.image_prompt.result && (
                <ImagePrompt prompt={steps.image_prompt.result.imagePrompt} />
              )}
            </StepCard>
          )}

          {steps.image_generation.status !== "pending" && (
            <StepCard
              step={5}
              title="Image Generation"
              status={steps.image_generation.status}
            >
              {image && (
                <ImagePreview base64={image.base64} mimeType={image.mimeType} />
              )}
            </StepCard>
          )}

          {steps.caption.status !== "pending" && (
            <StepCard
              step={6}
              title="Caption"
              status={steps.caption.status}
            >
              {captionData && (
                <Caption
                  caption={captionData.caption}
                  hashtags={captionData.hashtags}
                />
              )}
            </StepCard>
          )}

          {steps.final_preview.status === "complete" && image && captionData && (
            <div className="animate-fade-in mt-8">
              <h2 className="mb-4 text-center text-lg font-bold text-neutral-300">
                Final Preview
              </h2>
              <FinalPreview
                image={image}
                caption={captionData.caption}
                hashtags={captionData.hashtags}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
