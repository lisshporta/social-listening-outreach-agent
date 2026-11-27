const exampleQueries = ['new baby', 'first home', '#newbusiness'];

export default function SearchForm({ query, onQueryChange, onSubmit, isSearching }) {
    return (
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
            <form className="flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
                <label className="sr-only" htmlFor="search-query">Search keywords</label>
                <input
                    id="search-query"
                    className="min-h-12 flex-1 rounded-xl border border-stone-300 px-4 text-base outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                    type="search"
                    maxLength={255}
                    placeholder="Try “new baby” or “first home”"
                    value={query}
                    onChange={(event) => onQueryChange(event.target.value)}
                    required
                />
                <button
                    className="min-h-12 rounded-xl bg-emerald-800 px-6 font-medium text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60"
                    type="submit"
                    disabled={isSearching || !query.trim()}
                >
                    {isSearching ? 'Searching…' : 'Search Bluesky'}
                </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="mr-1 text-stone-500">Examples</span>
                {exampleQueries.map((example) => (
                    <button
                        className="rounded-full border border-stone-200 px-3 py-1.5 text-stone-700 transition hover:border-emerald-700 hover:text-emerald-900"
                        key={example}
                        onClick={() => onQueryChange(example)}
                        type="button"
                    >
                        {example}
                    </button>
                ))}
            </div>
        </section>
    );
}
