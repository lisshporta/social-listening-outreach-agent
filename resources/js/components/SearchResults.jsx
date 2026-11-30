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
    relevantFirst,
    isLoading,
    skippedPosts,
}) {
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
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-5">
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
                    <div className="space-y-4">
                        {groups.map((group) => (
                            <section key={group.key} className="space-y-4" aria-label={`${group.title}, ${group.results.length} posts`}>
                                {group.results.map((result) => (
                                    <PostResultCard key={result.id} searchId={search.id} result={result} />
                                ))}
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
