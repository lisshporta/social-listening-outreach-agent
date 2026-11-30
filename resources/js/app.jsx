import { useCallback, useEffect, useRef, useState } from 'react';
import SearchForm from './components/SearchForm';
import SearchHistory from './components/SearchHistory';
import SearchResults from './components/SearchResults';
import SearchToolbar from './components/SearchToolbar';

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

function hasPendingWork(results) {
    return results.some((result) => ['pending', 'analyzing'].includes(result.analysis_status)
        || ['queued', 'generating'].includes(result.draft_status));
}

export default function App() {
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState(null);
    const [relevantFirst, setRelevantFirst] = useState(true);
    const [selectedSearchId, setSelectedSearchId] = useState(null);
    const [results, setResults] = useState([]);
    const [history, setHistory] = useState([]);
    const [skippedPosts, setSkippedPosts] = useState(0);
    const [isSearching, setIsSearching] = useState(false);
    const [isLoadingHistory, setIsLoadingHistory] = useState(false);
    const [isLoadingSearch, setIsLoadingSearch] = useState(false);
    const [error, setError] = useState('');
    const [historyError, setHistoryError] = useState('');
    const activeSearchId = useRef(null);
    const pollingSearchId = useRef(null);

    const analyzingCount = results.filter((result) =>
        ['pending', 'analyzing'].includes(result.analysis_status),
    ).length;
    const draftingCount = results.filter((result) =>
        ['queued', 'generating'].includes(result.draft_status),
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

    async function submitSearchRequest(body) {
        const response = await fetch('/api/v1/searches', {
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
        setSkippedPosts(0);
        setError('');
        setIsSearching(true);

        try {
            const payload = await submitSearchRequest({ query });
            const newSearch = payload.search;
            const searchResults = payload.results ?? [];

            activeSearchId.current = newSearch.id;
            setSelectedSearchId(newSearch.id);
            setSearch(newSearch);
            setResults(searchResults);
            setSkippedPosts(payload.skipped_posts ?? 0);
            updateHistory(newSearch, searchResults);

            if (hasPendingWork(searchResults)) {
                void pollForPendingWork(newSearch.id);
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
        setSkippedPosts(0);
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
            updateHistory(payload.search, searchResults);

            if (hasPendingWork(searchResults)) {
                void pollForPendingWork(payload.search.id);
            }
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsLoadingSearch(false);
        }
    }

    async function pollForPendingWork(searchId) {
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

                if (!hasPendingWork(searchResults)) {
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
                    <header className="mb-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
                        <div className="flex items-center gap-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800">Amanet</p>
                            <span className="h-5 w-px bg-stone-300" aria-hidden="true" />
                            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Social Listening Outreach Agent</h1>
                        </div>
                        <p className="text-sm leading-5 text-stone-600">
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

                    {draftingCount > 0 && (
                        <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950" role="status">
                            Claude is generating replies for {draftingCount} relevant {draftingCount === 1 ? 'post' : 'posts'}.
                            Results update as each reply is ready.
                        </p>
                    )}
                </div>

                <SearchToolbar
                    search={search}
                    results={results}
                    relevantFirst={relevantFirst}
                    onToggleRelevantFirst={() => setRelevantFirst((current) => !current)}
                />

                <div className={`${search ? '' : 'mt-5 lg:mt-6'} grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,0.38fr)_minmax(0,0.62fr)] gap-4 lg:grid-cols-[minmax(16.25rem,0.8fr)_minmax(0,1.7fr)] lg:grid-rows-1 lg:gap-6`}>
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
                            relevantFirst={relevantFirst}
                            isLoading={isLoadingSearch}
                            skippedPosts={skippedPosts}
                        />
                    </div>
                </div>
            </div>
        </main>
    );
}
