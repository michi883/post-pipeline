import ImagePreview from "./ImagePreview.jsx";

export default function ImageComposition({ result }) {
  return (
    <div className="space-y-3">
      <ImagePreview image={result} alt="Composited Instagram post" />
      <div className="rounded-lg bg-neutral-950 p-4">
        <p className="text-xs uppercase text-neutral-500">Overlay Text</p>
        <p className="mt-1 text-lg font-black text-white">
          {result.overlayText}
        </p>
        <p className="mt-2 text-xs text-neutral-500">
          Layout: {result.layoutHint}
        </p>
      </div>
      {result.svg && (
        <details className="rounded-lg border border-neutral-800 bg-neutral-950 p-3">
          <summary className="cursor-pointer text-xs font-semibold uppercase text-neutral-400">
            Generated SVG
          </summary>
          <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap text-[10px] leading-relaxed text-neutral-500">
            {result.svg}
          </pre>
        </details>
      )}
    </div>
  );
}
