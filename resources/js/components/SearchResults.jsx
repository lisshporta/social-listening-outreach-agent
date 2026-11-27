import { useState } from 'react';
import PostResultCard from './PostResultCard';

const resultGroups = [
    {
        key: 'eligible',
        title: 'Relevant · no sensitive context flagged',
        matches: (result) => result.analysis_status === 'completed'
            && result.is_relevant
            && result.safety_outcome === 'eligible',
    },
    {
        key: 'sensitive',
        title: 'Relevant · sensitive situation',
        matches: (result) => result.analysis_status === 'completed'
            && result.is_relevant
            && result.safety_outcome === 'sensitive_event',
    },
    {
        key: 'context',
        title: 'Relevant · needs more context',
        matches: (result) => result.analysis_status === 'completed'
            && result.is_relevant
            && result.safety_outcome === 'insufficient_context',
    },
    {
        key: 'other-relevant',
        title: 'Relevant · review',
        matches: (result) => result.analysis_status === 'completed'
            && result.is_relevant
            && !['eligible', 'sensitive_event', 'insufficient_context'].includes(result.safety_outcome),
    },
    {
        key: 'not-relevant',
        title: 'Not relevant',
        matches: (result) => result.analysis_status === 'completed' && !result.is_relevant,
    },
    {
        key: 'in-progress',
        title: 'Waiting for Claude',
        matches: (result) => ['pending', 'analyzing'].includes(result.analysis_status),
    },
    {
        key: 'failed',
        title: 'Analysis failed',
        matches: (result) => result.analysis_status === 'failed',
    },
];

export default function SearchResults({
    search,
    results,
    isLoading,
    skippedPosts,
    isLoadingMore,
    canLoadMore,
    onLoadMore,
}) {
    const [relevantFirst, setRelevantFirst] = useState(true);

    if (isLoading) {
        return (
            <section className="rounded-2xl border border-stone-200 bg-white p-6 text-sm text-stone-600" role="status">
                Loading this search and its posts…
            </section>
        );
    }

    if (!search) {
        return (
            <section className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-stone-600">
                Choose a past search or enter a keyword to see posts and Claude’s assessment.
            </section>
        );
    }

    const groupOrder = relevantFirst
        ? ['eligible', 'sensitive', 'context', 'other-relevant', 'not-relevant', 'in-progress', 'failed']
        : ['not-relevant', 'other-relevant', 'context', 'sensitive', 'eligible', 'in-progress', 'failed'];
    const groups = resultGroups
        .map((group) => ({ ...group, results: results.filter(group.matches) }))
        .filter((group) => group.results.length > 0)
        .sort((first, second) => groupOrder.indexOf(first.key) - groupOrder.indexOf(second.key));

    return (
        <section className="flex h-full min-h-0 flex-col" aria-live="polite">
            <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-stone-500">Search #{search.id}</p>
                    <h2 className="text-xl font-semibold">“{search.query}”</h2>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-stone-600">
                        {results.length} {results.length === 1 ? 'post' : 'posts'}
                        {' · '}{results.filter((result) => result.is_relevant === true).length} relevant
                    </p>
                    <button
                        className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-emerald-800 hover:text-emerald-900"
                        type="button"
                        aria-pressed={relevantFirst}
                        onClick={() => setRelevantFirst((current) => !current)}
                    >
                        {relevantFirst ? 'Relevant first' : 'Not relevant first'}
                    </button>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2 pb-5">
                {skippedPosts > 0 && (
                    <p className="mb-4 text-sm text-stone-500">
                        Skipped {skippedPosts} post{skippedPosts === 1 ? '' : 's'} with incomplete data.
                    </p>
                )}

                {results.length === 0 ? (
                    <div className="rounded-2xl border border-stone-200 bg-white p-6 text-stone-600">
                        No usable posts were returned for this search.
                    </div>
                ) : (
                    <div className="space-y-7">
                        {groups.map((group) => (
                            <section key={group.key} aria-labelledby={`group-${group.key}`}>
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <h3 id={`group-${group.key}`} className="font-semibold text-stone-800">{group.title}</h3>
                                    <span className="text-sm text-stone-500">{group.results.length}</span>
                                </div>
                                <div className="space-y-4">
                                    {group.results.map((result) => (
                                        <PostResultCard key={result.id} searchId={search.id} result={result} />
                                    ))}
                                </div>
                            </section>
                        ))}
                    </div>
                )}

                {canLoadMore && (
                    <button
                        className="mt-6 rounded-xl border border-stone-300 bg-white px-5 py-3 font-medium text-stone-800 transition hover:border-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={isLoadingMore}
                        onClick={onLoadMore}
                        type="button"
                    >
                        {isLoadingMore ? 'Loading 5 posts…' : 'Load 5 more posts'}
                    </button>
                )}
            </div>
        </section>
    );
}
