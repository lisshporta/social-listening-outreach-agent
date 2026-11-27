function formatDate(value) {
    if (! value) {
        return 'Date unavailable';
    }

    return new Date(value).toLocaleString();
}

export default function SearchHistory({ searches, selectedSearchId, isLoading, error, onSelect }) {
    return (
        <aside className="h-full min-h-0 overflow-y-auto overscroll-contain rounded-2xl border border-stone-200 bg-white p-5 shadow-sm" aria-labelledby="search-history-title">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="search-history-title" className="text-lg font-semibold">Search history</h2>
                <span className="text-xs text-stone-500">Latest 50</span>
            </div>

            {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
            {isLoading && searches.length === 0 && (
                <p className="mt-4 text-sm text-stone-500" role="status">Loading previous searches…</p>
            )}
            {!isLoading && searches.length === 0 && !error && (
                <p className="mt-4 text-sm leading-6 text-stone-500">
                    Searches will appear here after you run one.
                </p>
            )}

            {searches.length > 0 && (
                <ul className="mt-4 space-y-2">
                    {searches.map((search) => (
                        <li key={search.id}>
                            <button
                                className={`w-full rounded-xl border p-3 text-left transition disabled:cursor-wait disabled:opacity-70 ${
                                    selectedSearchId === search.id
                                        ? 'border-emerald-800 bg-emerald-50'
                                        : 'border-stone-200 hover:border-stone-400 hover:bg-stone-50'
                                }`}
                                type="button"
                                disabled={isLoading}
                                aria-current={selectedSearchId === search.id ? 'page' : undefined}
                                onClick={() => onSelect(search)}
                            >
                                <span className="block truncate font-medium text-stone-900">{search.query}</span>
                                <span className="mt-1 block text-xs text-stone-500">{formatDate(search.created_at)}</span>
                                <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
                                    <span>{search.results_count} posts</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{search.relevant_results_count} relevant</span>
                                    <span className="capitalize">· {search.status.replaceAll('_', ' ')}</span>
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </aside>
    );
}
