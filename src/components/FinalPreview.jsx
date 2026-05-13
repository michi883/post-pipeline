export default function FinalPreview({ image, caption, hashtags }) {
  const imageSrc =
    image.finalCompositedJpegUrl ||
    image.url ||
    `data:${image.mimeType};base64,${image.base64}`;

  return (
    <div className="mx-auto max-w-sm overflow-hidden rounded-2xl border border-neutral-800 bg-black">
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-500 to-pink-500" />
        <span className="text-xs font-semibold text-white">postpipeline</span>
      </div>
      <img
        src={imageSrc}
        alt="Final preview"
        className="w-full"
      />
      <div className="p-3">
        <p className="text-xs leading-relaxed text-neutral-300">
          <span className="font-semibold text-white">postpipeline </span>
          {caption}
        </p>
        <p className="mt-1 text-[10px] text-violet-400">{hashtags.join(" ")}</p>
      </div>
    </div>
  );
}
