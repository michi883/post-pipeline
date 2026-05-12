export default function PostConcept({ concept }) {
  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-neutral-950 p-4">
        <p className="text-2xl font-black text-white">{concept.headline}</p>
        {concept.subheadline && (
          <p className="mt-1 text-sm text-neutral-400">{concept.subheadline}</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-xs text-neutral-500 uppercase">Visual Direction</p>
          <p className="mt-1 text-neutral-300">{concept.visualDirection}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500 uppercase">Emotional Hook</p>
          <p className="mt-1 text-neutral-300">{concept.emotionalHook}</p>
        </div>
      </div>
    </div>
  );
}
