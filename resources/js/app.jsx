import { useState } from 'react';

const exampleQueries = ['new baby', 'first home', '#newbusiness'];

export default function App() {
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState(null);
    const [results, setResults] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [skippedPosts, setSkippedPosts] = useState(0);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [error, setError] = useState('');

    async function submitSearch(event) {
        event.preventDefault();

        setSearch(null);
        setResults([]);
        setNextCursor(null);
        setSkippedPosts(0);
        setError('');
        setIsSearching(true);

        try {
            const payload = await sendSearchRequest('/api/v1/searches', { query });

            setSearch(payload.search);
            setResults(payload.results ?? []);
            setNextCursor(payload.next_cursor ?? null);
            setSkippedPosts(payload.skipped_posts ?? 0);
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsSearching(false);
        }
    }

    async function loadNextPage() {
        if (!search || !nextCursor) {
            return;
        }

        setError('');
        setIsLoadingMore(true);

        try {
            const payload = await sendSearchRequest(
                `/api/v1/searches/${search.id}/pages`,
                { cursor: nextCursor },
            );

            setSearch(payload.search);
            setResults((currentResults) => {
                const resultsById = new Map(currentResults.map((result) => [result.id, result]));

                for (const result of payload.results ?? []) {
                    resultsById.set(result.id, result);
                }

                return Array.from(resultsById.values());
            });
            setNextCursor(payload.next_cursor ?? null);
            setSkippedPosts((count) => count + (payload.skipped_posts ?? 0));
        } catch (requestError) {
            setError(requestError.message);
            if (requestError.search) {
                setSearch(requestError.search);
            }
        } finally {
            setIsLoadingMore(false);
        }
    }

    async function sendSearchRequest(url, body) {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
            const requestError = new Error(payload.message ?? 'The search request failed.');
            requestError.search = payload.search ?? null;

            throw requestError;
        }

        return payload;
    }

    return (
        <main className="min-h-screen bg-stone-50 px-5 py-10 text-stone-950 sm:px-8">
            <div className="mx-auto max-w-5xl">
                <header className="mb-10">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-800">
                        Amanet
                    </p>
                    <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                        Social listening
                    </h1>
                    <p className="mt-2 text-stone-600">
                        Search public Bluesky posts and confirm they are saved to MySQL.
                    </p>
                </header>

                <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
                    <form className="flex flex-col gap-3 sm:flex-row" onSubmit={submitSearch}>
                        <label className="sr-only" htmlFor="search-query">Search keywords</label>
                        <input
                            id="search-query"
                            className="min-h-12 flex-1 rounded-xl border border-stone-300 px-4 text-base outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                            type="search"
                            maxLength={255}
                            placeholder="Try “new baby” or “first home”"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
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
                                onClick={() => setQuery(example)}
                                type="button"
                            >
                                {example}
                            </button>
                        ))}
                    </div>
                </section>

                {error && (
                    <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                        {error}
                    </div>
                )}

                {isSearching && (
                    <p className="mt-8 text-sm text-stone-600" role="status">
                        Fetching public posts from Bluesky and saving them…
                    </p>
                )}

                {search && (
                    <section className="mt-8" aria-live="polite">
                        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="text-sm text-stone-500">Search #{search.id}</p>
                                <h2 className="text-xl font-semibold">“{search.query}”</h2>
                            </div>
                            <p className="text-sm text-stone-600">
                                Status: <span className="font-medium capitalize">{search.status.replaceAll('_', ' ')}</span>
                                {' · '}{results.length} saved {results.length === 1 ? 'result' : 'results'}
                            </p>
                        </div>

                        {skippedPosts > 0 && (
                            <p className="mb-4 text-sm text-stone-500">
                                Skipped {skippedPosts} post{skippedPosts === 1 ? '' : 's'} with incomplete data.
                            </p>
                        )}

                        {results.length === 0 && !isSearching ? (
                            <div className="rounded-2xl border border-stone-200 bg-white p-6 text-stone-600">
                                No usable posts were returned for this search.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {results.map((result) => (
                                    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm" key={result.id}>
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h3 className="font-semibold">
                                                    {result.post.author_name || result.post.author_handle}
                                                </h3>
                                                <p className="text-sm text-stone-500">@{result.post.author_handle}</p>
                                            </div>
                                            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900">
                                                Stored result #{result.id}
                                            </span>
                                        </div>

                                        <p className="mt-4 whitespace-pre-wrap leading-7 text-stone-800">
                                            {result.post.content}
                                        </p>

                                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-sm">
                                            <time className="text-stone-500" dateTime={result.post.published_at}>
                                                {new Date(result.post.published_at).toLocaleString()}
                                            </time>
                                            <a
                                                className="font-medium text-emerald-800 underline underline-offset-4 hover:text-emerald-950"
                                                href={result.post.original_url}
                                                rel="noreferrer"
                                                target="_blank"
                                            >
                                                Open original post
                                            </a>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}

                        {nextCursor && (
                            <button
                                className="mt-6 rounded-xl border border-stone-300 bg-white px-5 py-3 font-medium text-stone-800 transition hover:border-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                                disabled={isLoadingMore}
                                onClick={loadNextPage}
                                type="button"
                            >
                                {isLoadingMore ? 'Loading…' : 'Load more posts'}
                            </button>
                        )}
                    </section>
                )}
            </div>
        </main>
    );
}
