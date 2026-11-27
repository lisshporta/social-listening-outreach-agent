import { useCallback, useEffect, useRef, useState } from 'react';
import SearchForm from './components/SearchForm';
import SearchHistory from './components/SearchHistory';
import SearchResults from './components/SearchResults';

async function responseJson(response, fallbackMessage) {
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(payload.message ?? fallbackMessage);
        error.search = payload.search ?? null;
        throw error;
    }

    return payload;
}

function summarizeSearch(search, results) {
    return {
        id: search.id,
        query: search.query,
        status: search.status,
        results_count: results.length,
        relevant_results_count: results.filter((result) => result.is_relevant === true).length,
        created_at: search.created_at,
    };
}

function hasAnalysisInProgress(results) {
    return results.some((result) => ['pending', 'analyzing'].includes(result.analysis_status));
}

export default function App() {
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState(null);
    const [selectedSearchId, setSelectedSearchId] = useState(null);
    const [results, setResults] = useState([]);
    const [history, setHistory] = useState([]);
    const [nextCursor, setNextCursor] = useState(null);
    const [skippedPosts, setSkippedPosts] = useState(0);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [isLoadingSearch, setIsLoadingSearch] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [loadMoreUsed, setLoadMoreUsed] = useState(false);
    const [error, setError] = useState('');
    const [historyError, setHistoryError] = useState('');
    const activeSearchId = useRef(null);
    const pollingSearchId = useRef(null);

    const analyzingCount = results.filter((result) =>
        ['pending', 'analyzing'].includes(result.analysis_status),
    ).length;

    const loadHistory = useCallback(async () => {
        setIsLoadingHistory(true);
        setHistoryError('');

        try {
            const response = await fetch('/api/v1/searches', {
                headers: { Accept: 'application/json' },
            });
            const payload = await responseJson(response, 'Unable to load search history.');
            setHistory(payload.searches ?? []);
        } catch (requestError) {
            setHistoryError(requestError.message);
        } finally {
            setIsLoadingHistory(false);
        }
    }, []);

    useEffect(() => {
        void loadHistory();
    }, [loadHistory]);

    function updateHistory(searchToUpdate, searchResults) {
        const summary = summarizeSearch(searchToUpdate, searchResults);

        setHistory((currentHistory) => [
            summary,
            ...currentHistory.filter((item) => item.id !== summary.id),
        ]
            .sort((first, second) => new Date(second.created_at) - new Date(first.created_at))
            .slice(0, 50));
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

        return responseJson(response, 'The search request failed.');
    }

    async function submitSearch(event) {
        event.preventDefault();
        activeSearchId.current = null;
        setSelectedSearchId(null);
        setSearch(null);
        setResults([]);
        setNextCursor(null);
        setSkippedPosts(0);
        setLoadMoreUsed(false);
        setError('');
        setIsSearching(true);

        try {
            const payload = await sendSearchRequest('/api/v1/searches', { query, limit: 10 });
            const newSearch = payload.search;
            const searchResults = payload.results ?? [];

            activeSearchId.current = newSearch.id;
            setSelectedSearchId(newSearch.id);
            setSearch(newSearch);
            setResults(searchResults);
            setNextCursor(payload.next_cursor ?? null);
            setSkippedPosts(payload.skipped_posts ?? 0);
            setLoadMoreUsed(Boolean(newSearch.load_more_used_at));
            updateHistory(newSearch, searchResults);

            if (hasAnalysisInProgress(searchResults)) {
                void pollForAnalysis(newSearch.id);
            }
        } catch (requestError) {
            setError(requestError.message);
            if (requestError.search) {
                setSearch(requestError.search);
            }
        } finally {
            setIsSearching(false);
        }
    }

    async function selectSearch(historyItem) {
        activeSearchId.current = null;
        setSelectedSearchId(historyItem.id);
        setSearch(historyItem);
        setResults([]);
        setNextCursor(null);
        setSkippedPosts(0);
        setLoadMoreUsed(true);
        setError('');
        setIsLoadingSearch(true);

        try {
            const response = await fetch(`/api/v1/searches/${historyItem.id}/results`, {
                headers: { Accept: 'application/json' },
            });
            const payload = await responseJson(response, 'Unable to load this search.');
            const searchResults = payload.results ?? [];

            activeSearchId.current = payload.search.id;
            setSearch(payload.search);
            setResults(searchResults);
            setNextCursor(payload.search.next_cursor ?? null);
            setLoadMoreUsed(Boolean(payload.search.load_more_used_at));
            updateHistory(payload.search, searchResults);

            if (hasAnalysisInProgress(searchResults)) {
                void pollForAnalysis(payload.search.id);
            }
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsLoadingSearch(false);
        }
    }

    async function loadMorePosts() {
        if (!search || !nextCursor || loadMoreUsed) {
            return;
        }

        setError('');
        setIsLoadingMore(true);

        try {
            const payload = await sendSearchRequest(
                `/api/v1/searches/${search.id}/pages`,
                { cursor: nextCursor },
            );
            const combinedResults = new Map(results.map((result) => [result.id, result]));

            for (const result of payload.results ?? []) {
                combinedResults.set(result.id, result);
            }

            const allResults = Array.from(combinedResults.values());

            setSearch(payload.search);
            setResults(allResults);
            setNextCursor(null);
            setLoadMoreUsed(true);
            setSkippedPosts((count) => count + (payload.skipped_posts ?? 0));
            updateHistory(payload.search, allResults);

            if (hasAnalysisInProgress(payload.results ?? [])) {
                void pollForAnalysis(search.id);
            }
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsLoadingMore(false);
        }
    }

    async function pollForAnalysis(searchId) {
        if (pollingSearchId.current === searchId) {
            return;
        }

        pollingSearchId.current = searchId;

        try {
            while (activeSearchId.current === searchId) {
                await new Promise((resolve) => window.setTimeout(resolve, 1500));

                if (activeSearchId.current !== searchId) {
                    return;
                }

                const response = await fetch(`/api/v1/searches/${searchId}/results`, {
                    headers: { Accept: 'application/json' },
                });
                const payload = await responseJson(response, 'Unable to refresh post analysis.');

                if (activeSearchId.current !== searchId) {
                    return;
                }

                const searchResults = payload.results ?? [];

                setSearch(payload.search);
                setResults(searchResults);
                updateHistory(payload.search, searchResults);

                if (!hasAnalysisInProgress(searchResults)) {
                    return;
                }
            }
        } catch (requestError) {
            if (activeSearchId.current === searchId) {
                setError(requestError.message);
            }
        } finally {
            if (pollingSearchId.current === searchId) {
                pollingSearchId.current = null;
            }
        }
    }

    return (
        <main className="h-screen h-dvh overflow-hidden bg-stone-50 px-5 py-5 text-stone-950 sm:px-8">
            <div className="mx-auto flex h-full max-w-7xl flex-col">
                <div className="shrink-0">
                    <header className="mb-5">
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-800">Amanet</p>
                        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Social listening</h1>
                        <p className="mt-2 text-stone-600">
                            Search public Bluesky posts, then review them from most to least relevant.
                        </p>
                    </header>

                    <SearchForm
                        query={query}
                        onQueryChange={setQuery}
                        onSubmit={submitSearch}
                        isSearching={isSearching}
                    />

                    {error && (
                        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                            {error}
                        </div>
                    )}

                    {isSearching && (
                        <p className="mt-4 text-sm text-stone-600" role="status">
                            Fetching up to 10 posts from Bluesky and saving them…
                        </p>
                    )}

                    {analyzingCount > 0 && (
                        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
                            Claude is analyzing {analyzingCount} {analyzingCount === 1 ? 'post' : 'posts'}.
                            Results update as each analysis is ready.
                        </p>
                    )}
                </div>

                <div className="mt-5 grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,0.38fr)_minmax(0,0.62fr)] gap-4 lg:mt-6 lg:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.7fr)] lg:grid-rows-1 lg:gap-6">
                    <div className="min-h-0 overflow-hidden">
                        <SearchHistory
                            searches={history}
                            selectedSearchId={selectedSearchId}
                            isLoading={isLoadingHistory}
                            error={historyError}
                            onSelect={selectSearch}
                        />
                    </div>

                    <div className="min-h-0 overflow-hidden">
                        <SearchResults
                            search={search}
                            results={results}
                            isLoading={isLoadingSearch}
                            skippedPosts={skippedPosts}
                            isLoadingMore={isLoadingMore}
                            canLoadMore={Boolean(nextCursor) && !loadMoreUsed}
                            onLoadMore={loadMorePosts}
                        />
                    </div>
                </div>
            </div>
        </main>
    );
}
