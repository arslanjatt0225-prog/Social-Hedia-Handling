import { Award, Check, Copy, ExternalLink, Image as ImageIcon, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePlanner } from '../../context/PlannerContext';
import { ContentPost, PostStatus } from '../../types/planner';
import { formatLongDate, formatReadableDate } from '../../utils/dateUtils';
import { THEME_PALETTES } from '../../utils/themePalettes';
import { StatusDropdown } from '../StatusControl';

interface PostDetailModalProps {
  post: ContentPost | null;
  onClose: () => void;
  onEdit: (post: ContentPost) => void;
  onDelete: (post: ContentPost) => void;
}

export function PostDetailModal({
  post,
  onClose,
  onEdit,
  onDelete,
}: PostDetailModalProps) {
  const { campusMap, topicMap, settings, updatePost } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!post) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [post, onClose]);

  if (!post) return null;

  const topic = topicMap.get(post.topicId);
  const campus = campusMap.get(post.campusId);

  const handleCopyCaption = async () => {
    if (!post.captionNotes) return;
    try {
      await navigator.clipboard.writeText(post.captionNotes);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be restricted
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-detail-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className={`text-xs font-semibold ${palette.accentText}`}>
              {topic?.category ?? 'Content Plan'}
            </p>
            <h3
              id="post-detail-title"
              className="font-display text-lg font-bold text-slate-900 mt-0.5 truncate"
            >
              {topic?.name ?? 'General Topic'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post details"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <span className="text-xs font-medium text-slate-500 block mb-1">
                Current Status
              </span>
              <StatusDropdown
                value={post.status}
                onChange={(nextStatus: PostStatus) =>
                  void updatePost(post.id, { status: nextStatus })
                }
              />
            </div>

            <div className="text-left sm:text-right">
              <span className="text-xs font-medium text-slate-500 block">Post Format</span>
              <span className="text-sm font-semibold text-slate-900 mt-1 block">
                {post.postType}
              </span>
            </div>
          </div>

          {post.status === PostStatus.PostDone && post.pointsAwarded > 0 && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                <Award className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                <span>
                  +{post.pointsAwarded} pts awarded
                  {post.onTimeBonusAwarded ? ' (includes on-time bonus)' : ''}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs font-medium text-slate-500 block">Campus</span>
              <span className="font-semibold text-slate-900 mt-0.5 block">
                {campus?.name ?? 'Unassigned Campus'}
              </span>
              {campus?.location && (
                <span className="text-xs text-slate-500">
                  {campus.code} · {campus.location}
                </span>
              )}
            </div>

            <div>
              <span className="text-xs font-medium text-slate-500 block">Planned Date</span>
              <span className="font-mono text-sm font-medium text-slate-900 tabular-nums mt-0.5 block">
                {formatLongDate(post.plannedDate)}
              </span>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-500 block">
                Actual Posting Date
              </span>
              <span className="font-mono text-sm font-medium text-slate-900 tabular-nums mt-0.5 block">
                {post.actualPostingDate
                  ? formatReadableDate(post.actualPostingDate)
                  : 'Not posted yet'}
              </span>
            </div>

            <div>
              <span className="text-xs font-medium text-slate-500 block">Topic Category</span>
              <span className="font-medium text-slate-800 mt-0.5 block">
                {topic?.category ?? '—'}
              </span>
            </div>
          </div>

          {post.attachmentUrl && (
            <div className="pt-1">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Creative Attachment</span>
                </span>
                <a
                  href={post.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${palette.accentText} hover:underline`}
                >
                  <span>Open Full Image</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-2">
                <img
                  src={post.attachmentUrl}
                  alt={post.attachmentName || 'Post creative'}
                  className="max-h-64 w-full object-contain rounded-lg bg-white"
                />
                {post.attachmentName && (
                  <p className="text-[11px] text-slate-500 mt-1.5 px-1 truncate">
                    {post.attachmentName}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="pt-2">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-medium text-slate-500">
                Caption &amp; Production Notes
              </span>
              {post.captionNotes && (
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed min-h-[84px]">
              {post.captionNotes || 'No caption or notes recorded for this post.'}
            </div>
          </div>
        </div>

        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(post)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors min-h-[40px]"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Delete</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onEdit(post)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-all min-h-[40px] ${palette.primaryBtn}`}
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>Edit Post</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
