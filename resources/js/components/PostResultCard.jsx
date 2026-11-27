import AnalysisPanel from './AnalysisPanel';
import ReplyDraftPanel from './ReplyDraftPanel';

export default function PostResultCard({ searchId, result }) {
    return (
        <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h3 className="font-semibold">
                        {result.post.author_name || result.post.author_handle}
                    </h3>
                    <p className="text-sm text-stone-500">@{result.post.author_handle}</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900">
                    Saved post #{result.id}
                </span>
            </div>

            <p className="mt-4 whitespace-pre-wrap leading-7 text-stone-800">{result.post.content}</p>

            <AnalysisPanel result={result} />
            <ReplyDraftPanel searchId={searchId} result={result} />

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
    );
}
