export default function TrendingTopics({ topics, selectedTopic }) {
  return (
    <div className="space-y-2">
      {topics.map((topic, i) => {
        const isSelected = selectedTopic?.title === topic.title;
        return (
          <div
            key={i}
            className={`rounded-lg border p-3 transition-all ${
              isSelected
                ? "border-violet-500 bg-violet-950/40"
                : "border-neutral-800 bg-neutral-950/50"
            }`}
          >
            <div className="flex items-start gap-2">
              <p className="text-sm font-semibold text-white">{topic.title}</p>
              {isSelected && (
                <span className="ml-auto shrink-0 rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  Selected
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-neutral-400">{topic.summary}</p>
          </div>
        );
      })}
    </div>
  );
}
