export default function ImagePrompt({ prompt }) {
  return (
    <pre className="whitespace-pre-wrap rounded-lg bg-neutral-950 p-4 text-xs leading-relaxed text-neutral-300 font-mono">
      {prompt}
    </pre>
  );
}
