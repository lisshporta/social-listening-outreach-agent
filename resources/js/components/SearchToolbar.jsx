export default function SearchToolbar({ search, results, relevantFirst, onToggleRelevantFirst }) {
    if (!search) {
        return null;
    }

    const relevantCount = results.filter((result) => result.is_relevant === true).length;

    return (
        <div className="mt-4 mb-3 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-baseline gap-2">
                <span className="shrink-0 text-xs text-stone-500">Search #{search.id}</span>
                <h2 className="truncate text-base font-semibold text-stone-950">
                    “{search.query}”
                </h2>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
                <p className="text-xs text-stone-600 sm:text-sm">
                    {results.length} {results.length === 1 ? 'post' : 'posts'}
                    {' · '}{relevantCount} relevant
                </p>
                <button
                    className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-emerald-800 hover:text-emerald-900 sm:text-sm"
                    type="button"
                    aria-pressed={relevantFirst}
                    onClick={onToggleRelevantFirst}
                >
                    {relevantFirst ? 'Relevant first' : 'Not relevant first'}
                </button>
            </div>
        </div>
    );
}
