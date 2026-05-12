import { useState } from "react";

export default function Caption({ caption, hashtags }) {
  const [copied, setCopied] = useState(false);

  const fullText = `${caption}\n\n${hashtags.join(" ")}`;

  function handleCopy() {
    navigator.clipboard.writeText(fullText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="space-y-3">
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-neutral-300">
        {caption}
      </p>
      <p className="text-xs text-violet-400">{hashtags.join(" ")}</p>
      <button
        onClick={handleCopy}
        className="rounded-lg border border-neutral-700 px-3 py-1.5 text-xs text-neutral-400 transition-colors hover:border-neutral-500 hover:text-white"
      >
        {copied ? "Copied!" : "Copy Caption"}
      </button>
    </div>
  );
}
