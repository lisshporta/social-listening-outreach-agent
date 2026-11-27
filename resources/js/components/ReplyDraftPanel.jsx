import { useEffect, useState } from 'react';

async function readResponse(response, fallbackMessage) {
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(payload.message ?? fallbackMessage);
    }

    return payload;
}

export default function ReplyDraftPanel({ searchId, result }) {
    const [draft, setDraft] = useState(result.draft);
    const [savedMessage, setSavedMessage] = useState(result.draft?.current_message ?? '');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        setDraft(result.draft);
        setSavedMessage(result.draft?.current_message ?? '');
    }, [result.draft?.id, result.draft?.current_message, result.draft?.status]);

    const canGenerate = result.analysis_status === 'completed'
        && result.is_relevant === true
        && result.safety_outcome === 'eligible';

    if (!canGenerate) {
        return null;
    }

    async function generateDraft() {
        setError('');
        setNotice('');
        setIsGenerating(true);

        try {
            const response = await fetch(`/api/v1/searches/${searchId}/results/${result.id}/draft`, {
                method: 'POST',
                headers: { Accept: 'application/json' },
            });
            const payload = await readResponse(response, 'Unable to generate a reply.');

            setDraft(payload.draft);
            setSavedMessage(payload.draft.current_message);
            setNotice('Draft saved. Review it before copying it into Bluesky.');
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setIsGenerating(false);
        }
    }

    async function saveDraft() {
        setError('');
        setNotice('');
        setIsSaving(true);

        try {
            const response = await fetch(`/api/v1/searches/${searchId}/results/${result.id}/draft`, {
                method: 'PATCH',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ current_message: draft.current_message }),
            });
            const payload = await readResponse(response, 'Unable to save the reply.');

            setDraft(payload.draft);
            setSavedMessage(payload.draft.current_message);
            setNotice('Your changes are saved.');
            return payload.draft;
        } catch (requestError) {
            setError(requestError.message);
            return null;
        } finally {
            setIsSaving(false);
        }
    }

    async function copyDraft() {
        const savedDraft = draft.current_message === savedMessage
            ? draft
            : await saveDraft();

        if (! savedDraft) {
            return;
        }

        try {
            await navigator.clipboard.writeText(savedDraft.current_message);
            setError('');
            setNotice('Copied. Open the original post and send the reply manually.');
        } catch {
            setError('Could not access the clipboard. Select and copy the reply text instead.');
        }
    }

    const isDirty = Boolean(draft) && draft.current_message !== savedMessage;

    return (
        <section className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4" aria-label="Suggested reply">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h4 className="font-semibold text-stone-900">Suggested reply</h4>
                    <p className="mt-1 text-xs text-stone-600">Nothing is sent from this tool.</p>
                </div>
                {!draft && (
                    <button
                        className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60"
                        disabled={isGenerating}
                        onClick={generateDraft}
                        type="button"
                    >
                        {isGenerating ? 'Generating…' : 'Generate reply'}
                    </button>
                )}
            </div>

            {draft && (
                <>
                    <label className="mt-4 block text-sm font-medium text-stone-700" htmlFor={`reply-draft-${result.id}`}>
                        Review and edit before copying
                    </label>
                    <textarea
                        id={`reply-draft-${result.id}`}
                        className="mt-2 min-h-28 w-full resize-y rounded-xl border border-stone-300 bg-white p-3 text-sm leading-6 text-stone-800 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                        maxLength={280}
                        value={draft.current_message}
                        onChange={(event) => {
                            setDraft((current) => ({ ...current, current_message: event.target.value }));
                            setNotice('');
                        }}
                    />
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <span className="text-xs text-stone-500">{draft.current_message.length}/280 characters</span>
                        <div className="flex flex-wrap gap-2">
                            <button
                                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:border-stone-500 disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={isSaving || !isDirty}
                                onClick={saveDraft}
                                type="button"
                            >
                                {isSaving ? 'Saving…' : 'Save edits'}
                            </button>
                            <button
                                className="rounded-lg bg-emerald-800 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60"
                                disabled={isSaving || !draft.current_message.trim()}
                                onClick={copyDraft}
                                type="button"
                            >
                                Copy reply
                            </button>
                        </div>
                    </div>
                    {draft.current_message !== draft.original_message && (
                        <details className="mt-3 text-xs text-stone-600">
                            <summary className="cursor-pointer font-medium">Show Claude’s original draft</summary>
                            <p className="mt-2 whitespace-pre-wrap">{draft.original_message}</p>
                        </details>
                    )}
                </>
            )}

            {error && <p className="mt-3 break-words text-sm text-red-700" role="alert">{error}</p>}
            {notice && <p className="mt-3 text-sm text-emerald-900" role="status">{notice}</p>}
        </section>
    );
}
