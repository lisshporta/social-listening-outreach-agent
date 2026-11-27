const safetyOutcomeLabels = {
    eligible: 'No sensitive context flagged',
    not_relevant: 'Not relevant to the search',
    sensitive_event: 'Sensitive situation — do not suggest outreach',
    insufficient_context: 'Not enough context — do not suggest outreach',
};

export default function AnalysisPanel({ result }) {
    if (result.analysis_status !== 'completed') {
        const statusMessages = {
            pending: 'Waiting for analysis',
            analyzing: 'Claude is analyzing this post…',
            failed: 'Analysis failed. The post is still saved.',
            skipped: 'Analysis was skipped',
        };

        return (
            <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 p-4" aria-live="polite">
                <p className="text-sm font-semibold text-stone-800">Claude’s assessment</p>
                <p className="mt-1 text-sm text-stone-600">
                    {statusMessages[result.analysis_status] ?? 'Analysis is not available yet.'}
                </p>
                {result.analysis_status === 'failed' && result.failure_reason && (
                    <p className="mt-2 break-words text-xs text-stone-500">
                        Details: {result.failure_reason}
                    </p>
                )}
            </div>
        );
    }

    return (
        <section className="mt-5 rounded-xl border border-stone-200 bg-stone-50 p-4" aria-label="Claude’s assessment">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-stone-900">Claude’s assessment</h4>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    result.is_relevant
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-stone-200 text-stone-700'
                }`}>
                    {result.is_relevant ? 'Relevant' : 'Not relevant'}
                </span>
            </div>

            <p className="mt-3 text-sm leading-6 text-stone-700">{result.relevance_reason}</p>

            <p className={`mt-3 border-t border-stone-200 pt-3 text-sm ${
                result.safety_outcome === 'sensitive_event'
                    ? 'font-medium text-amber-900'
                    : result.safety_outcome === 'insufficient_context'
                        ? 'font-medium text-stone-700'
                        : 'text-stone-600'
            }`}>
                {safetyOutcomeLabels[result.safety_outcome] ?? 'Outreach suitability was not classified.'}
            </p>
        </section>
    );
}
