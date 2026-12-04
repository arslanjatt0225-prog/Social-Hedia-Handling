import {
  Check,
  Copy,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Pencil,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePlanner } from '../../context/PlannerContext';
import { ContentPost, WorkflowStatus } from '../../types/planner';
import { formatLongDate, formatReadableDate } from '../../utils/dateUtils';
import { formatTime12h } from '../../utils/reminderEngine';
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
  const {
    campusMap,
    topicMap,
    settings,
    canEditPosts,
    canDeletePosts,
    updatePost,
  } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const [copiedTarget, setCopiedTarget] = useState<'post' | 'story' | null>(null);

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

  const handleCopy = async (text: string, target: 'post' | 'story') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => setCopiedTarget(null), 1600);
    } catch {
      // Clipboard restricted
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-detail-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-xl shadow-2xl max-w-2xl w-full max-h-[92dvh] flex flex-col overflow-hidden">
        <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mt-2.5 sm:hidden shrink-0" aria-hidden="true" />
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-[11px] font-semibold ${palette.accentText}`}>
              {campus?.name ?? 'Campus'} · {topic?.name ?? 'Topic'} · {post.postType}
            </p>
            <h3
              id="post-detail-title"
              className="font-display text-base sm:text-lg font-bold text-slate-900 mt-0.5 truncate"
            >
              {post.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post details"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Side-by-side Main Post & Related Story Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Main Post Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  Main Post
                </span>
                <StatusDropdown
                  compact
                  disabled={!canEditPosts}
                  value={post.postStatus}
                  ariaLabel="Change post status"
                  onChange={(nextStatus: WorkflowStatus) =>
                    void updatePost(post.id, { postStatus: nextStatus })
                  }
                />
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  <span className="text-slate-400">Planned: </span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatLongDate(post.plannedDate)} at {formatTime12h(post.plannedTime)}
                  </span>
                </div>
                {post.actualPostingDate && (
                  <div>
                    <span className="text-slate-400">Actual: </span>
                    <span className="font-mono font-semibold text-emerald-700">
                      {formatReadableDate(post.actualPostingDate)}
                    </span>
                  </div>
                )}
                {post.rescheduleCount > 0 && (
                  <div className="text-[11px] text-violet-700 font-medium">
                    Rescheduled {post.rescheduleCount} {post.rescheduleCount === 1 ? 'time' : 'times'}
                  </div>
                )}
              </div>

              {post.postCreativeUrl ? (
                <div className="rounded-lg border border-slate-200 bg-white p-2 space-y-1.5">
                  {post.postCreativeType === 'video' ? (
                    <video
                      src={post.postCreativeUrl}
                      controls
                      className="w-full max-h-44 rounded bg-black"
                    />
                  ) : (
                    <img
                      src={post.postCreativeUrl}
                      alt={post.postCreativeName || post.title}
                      className="w-full max-h-44 object-contain rounded"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      {post.postCreativeType === 'video' ? (
                        <Film className="w-3 h-3 shrink-0" />
                      ) : (
                        <ImageIcon className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate">{post.postCreativeName || 'Creative'}</span>
                    </span>
                    <a
                      href={post.postCreativeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-0.5 font-semibold shrink-0 ${palette.accentText}`}
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 bg-white py-4 text-center text-[11px] text-slate-400">
                  No main post creative uploaded yet
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500">Post Caption</span>
                  {post.captionNotes && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(post.captionNotes, 'post')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                    >
                      {copiedTarget === 'post' ? (
                        <Check className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedTarget === 'post' ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5 whitespace-pre-wrap min-h-[60px]">
                  {post.captionNotes || 'No caption or notes recorded.'}
                </p>
              </div>
            </div>

            {/* Related Story Card */}
            <div className="rounded-xl border border-violet-200/80 bg-violet-50/40 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-violet-900 uppercase tracking-wide inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                  <span>Related Story</span>
                </span>
                <StatusDropdown
                  compact
                  disabled={!canEditPosts}
                  value={post.storyStatus}
                  ariaLabel="Change story status"
                  onChange={(nextStatus: WorkflowStatus) =>
                    void updatePost(post.id, { storyStatus: nextStatus })
                  }
                />
              </div>

              <div className="text-xs text-slate-700 space-y-1">
                <div className="font-semibold text-slate-900 truncate">
                  {post.storyTitle || `${post.title} — Story`}
                </div>
                <div>
                  <span className="text-slate-500">Story Time: </span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatReadableDate(post.storyPlannedDate || post.plannedDate)} at{' '}
                    {formatTime12h(post.storyPlannedTime || post.plannedTime)}
                  </span>
                </div>
              </div>

              {post.storyCreativeUrl ? (
                <div className="rounded-lg border border-violet-200 bg-white p-2 space-y-1.5">
                  {post.storyCreativeType === 'video' ? (
                    <video
                      src={post.storyCreativeUrl}
                      controls
                      className="w-full max-h-44 rounded bg-black"
                    />
                  ) : (
                    <img
                      src={post.storyCreativeUrl}
                      alt={post.storyCreativeName || 'Story creative'}
                      className="w-full max-h-44 object-contain rounded"
                    />
                  )}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 truncate">
                      {post.storyCreativeType === 'video' ? (
                        <Film className="w-3 h-3 shrink-0" />
                      ) : (
                        <ImageIcon className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate">{post.storyCreativeName || 'Story Media'}</span>
                    </span>
                    <a
                      href={post.storyCreativeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-violet-700 shrink-0"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-violet-300 bg-white py-4 text-center text-[11px] text-violet-600">
                  Story creative not uploaded yet
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500">Story Notes</span>
                  {post.storyCaptionNotes && (
                    <button
                      type="button"
                      onClick={() => void handleCopy(post.storyCaptionNotes, 'story')}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                    >
                      {copiedTarget === 'story' ? (
                        <Check className="w-3 h-3 text-emerald-700" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedTarget === 'story' ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-700 bg-white border border-violet-200/80 rounded-lg p-2.5 whitespace-pre-wrap min-h-[60px]">
                  {post.storyCaptionNotes || 'No Story caption or sticker notes recorded.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-200 pb-safe shrink-0">
          <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            {canDeletePosts && (
              <button
                type="button"
                onClick={() => onDelete(post)}
                className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs sm:text-sm font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-xl sm:rounded-lg h-10 sm:h-9"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl sm:rounded-lg h-10 sm:h-9"
            >
              Close
            </button>
            {canEditPosts && (
              <button
                type="button"
                onClick={() => onEdit(post)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 sm:py-1.5 text-xs sm:text-sm font-semibold rounded-xl sm:rounded-lg h-10 sm:h-9 ${palette.primaryBtn}`}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit / Reschedule</span>
              </button>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
