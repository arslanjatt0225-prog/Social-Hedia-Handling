import { ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { usePlanner } from '../../context/PlannerContext';
import { ContentPost, PostStatus, PostType } from '../../types/planner';
import { getTodayISO } from '../../utils/dateUtils';
import { THEME_PALETTES } from '../../utils/themePalettes';

interface PostFormModalProps {
  isOpen: boolean;
  editingPost: ContentPost | null;
  defaultDate?: string;
  onClose: () => void;
  onSaved?: (savedDate: string) => void;
}

export function PostFormModal({
  isOpen,
  editingPost,
  defaultDate,
  onClose,
  onSaved,
}: PostFormModalProps) {
  const {
    posts,
    campuses,
    topics,
    settings,
    addPost,
    updatePost,
    addTopic,
    addCampus,
    uploadPostAttachment,
    removeStorageFile,
  } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();

  const [topicId, setTopicId] = useState('');
  const [campusId, setCampusId] = useState('');
  const [postType, setPostType] = useState<PostType>(PostType.Carousel);
  const [plannedDate, setPlannedDate] = useState(todayISO);
  const [status, setStatus] = useState<PostStatus>(PostStatus.Planned);
  const [actualPostingDate, setActualPostingDate] = useState('');
  const [captionNotes, setCaptionNotes] = useState('');

  // Optional creative/image attachment state
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState('');
  const [removeExistingAttachment, setRemoveExistingAttachment] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [addingTopic, setAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [addingCampus, setAddingCampus] = useState(false);
  const [newCampusName, setNewCampusName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSubmitting(false);
    setAddingTopic(false);
    setNewTopicName('');
    setAddingCampus(false);
    setNewCampusName('');
    setPendingFile(null);
    setRemoveExistingAttachment(false);
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      setPreviewObjectUrl('');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (editingPost) {
      setTopicId(editingPost.topicId);
      setCampusId(editingPost.campusId);
      setPostType(editingPost.postType);
      setPlannedDate(editingPost.plannedDate);
      setStatus(editingPost.status);
      setActualPostingDate(editingPost.actualPostingDate);
      setCaptionNotes(editingPost.captionNotes);
    } else {
      setTopicId(topics[0]?.id ?? '');
      setCampusId(campuses[0]?.id ?? '');
      setPostType(PostType.Carousel);
      setPlannedDate(defaultDate || todayISO);
      setStatus(PostStatus.Planned);
      setActualPostingDate('');
      setCaptionNotes('');
    }
  }, [isOpen, editingPost, defaultDate, topics, campuses, todayISO]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const handleSelectAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a PNG, JPG, WebP, or GIF image for the creative attachment.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Creative attachment must be smaller than 5 MB.');
      return;
    }

    setError('');
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl(URL.createObjectURL(file));
    setPendingFile(file);
    setRemoveExistingAttachment(false);
  };

  const handleClearAttachment = () => {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl('');
    setPendingFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (editingPost?.attachmentUrl) {
      setRemoveExistingAttachment(true);
    }
  };

  const handleQuickCreateTopic = async () => {
    const trimmed = newTopicName.trim();
    if (!trimmed) return;
    const created = await addTopic({
      name: trimmed,
      category: 'General',
      color: 'emerald',
    });
    setTopicId(created.id);
    setNewTopicName('');
    setAddingTopic(false);
  };

  const handleQuickCreateCampus = async () => {
    const trimmed = newCampusName.trim();
    if (!trimmed) return;
    const code = trimmed
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 4);
    const created = await addCampus({
      name: trimmed,
      code: `${code || 'AC'}-01`,
      location: 'Academy Wing',
      color: 'sky',
    });
    setCampusId(created.id);
    setNewCampusName('');
    setAddingCampus(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!topicId) {
      setError('Please select or create a post topic.');
      return;
    }
    if (!campusId) {
      setError('Please select or create a campus.');
      return;
    }
    if (!plannedDate || !/^\d{4}-\d{2}-\d{2}$/.test(plannedDate)) {
      setError('Please choose a valid planned posting date.');
      return;
    }

    // Prevent accidental duplicate entries on the same date, campus, topic, and format
    const duplicate = posts.find(
      (p) =>
        p.id !== editingPost?.id &&
        p.topicId === topicId &&
        p.campusId === campusId &&
        p.postType === postType &&
        p.plannedDate === plannedDate
    );
    if (duplicate) {
      setError(
        'A post with this exact topic, campus, format, and planned date already exists. Edit the existing post or change one of the fields.'
      );
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      let nextAttachmentUrl = removeExistingAttachment ? '' : editingPost?.attachmentUrl ?? '';
      let nextAttachmentStoragePath = removeExistingAttachment
        ? ''
        : editingPost?.attachmentStoragePath ?? '';
      let nextAttachmentName = removeExistingAttachment ? '' : editingPost?.attachmentName ?? '';

      if (pendingFile) {
        const uploaded = await uploadPostAttachment(pendingFile);
        if (editingPost?.attachmentStoragePath) {
          await removeStorageFile(editingPost.attachmentStoragePath);
        }
        nextAttachmentUrl = uploaded.attachmentUrl;
        nextAttachmentStoragePath = uploaded.attachmentStoragePath;
        nextAttachmentName = uploaded.attachmentName;
      } else if (removeExistingAttachment && editingPost?.attachmentStoragePath) {
        await removeStorageFile(editingPost.attachmentStoragePath);
      }

      if (editingPost) {
        await updatePost(editingPost.id, {
          topicId,
          campusId,
          postType,
          plannedDate,
          status,
          actualPostingDate,
          captionNotes: captionNotes.trim(),
          attachmentUrl: nextAttachmentUrl,
          attachmentStoragePath: nextAttachmentStoragePath,
          attachmentName: nextAttachmentName,
        });
      } else {
        await addPost({
          topicId,
          campusId,
          postType,
          plannedDate,
          status,
          actualPostingDate,
          captionNotes: captionNotes.trim(),
          attachmentUrl: nextAttachmentUrl,
          attachmentStoragePath: nextAttachmentStoragePath,
          attachmentName: nextAttachmentName,
        });
      }
      onSaved?.(plannedDate);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activePreviewUrl =
    previewObjectUrl || (!removeExistingAttachment ? editingPost?.attachmentUrl ?? '' : '');
  const activeAttachmentName =
    pendingFile?.name || (!removeExistingAttachment ? editingPost?.attachmentName ?? '' : '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-form-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl shadow-lg max-w-xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h3 id="post-form-title" className="font-display text-lg font-bold text-slate-900">
            {editingPost ? 'Edit Content Post' : 'Plan New Content Post'}
          </h3>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close form"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700 font-medium">
              {error}
            </div>
          )}

          {/* Post Topic */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="post-topic-input" className="text-xs font-semibold text-slate-700">
                Post Topic
              </label>
              <button
                type="button"
                onClick={() => setAddingTopic((v) => !v)}
                className={`inline-flex items-center gap-1 text-xs font-semibold ${palette.accentText}`}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{addingTopic ? 'Cancel' : 'New Topic'}</span>
              </button>
            </div>

            {addingTopic ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  placeholder="Enter new topic title..."
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[40px]"
                />
                <button
                  type="button"
                  onClick={() => void handleQuickCreateTopic()}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${palette.primaryBtn}`}
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                id="post-topic-input"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                {topics.length === 0 && <option value="">No topics available</option>}
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.category})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Campus & Post Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="post-campus-input" className="text-xs font-semibold text-slate-700">
                  Campus
                </label>
                <button
                  type="button"
                  onClick={() => setAddingCampus((v) => !v)}
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${palette.accentText}`}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{addingCampus ? 'Cancel' : 'New Campus'}</span>
                </button>
              </div>

              {addingCampus ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={80}
                    value={newCampusName}
                    onChange={(e) => setNewCampusName(e.target.value)}
                    placeholder="Campus name..."
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[40px]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleQuickCreateCampus()}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg min-h-[40px] ${palette.primaryBtn}`}
                  >
                    Add
                  </button>
                </div>
              ) : (
                <select
                  id="post-campus-input"
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                >
                  {campuses.length === 0 && <option value="">No campuses available</option>}
                  {campuses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label
                htmlFor="post-type-input"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Post Type
              </label>
              <select
                id="post-type-input"
                value={postType}
                onChange={(e) => setPostType(e.target.value as PostType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                {Object.values(PostType).map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Planned Date, Status, Actual Posting Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="post-planned-date-input"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Planned Date
              </label>
              <input
                id="post-planned-date-input"
                type="date"
                required
                value={plannedDate}
                onChange={(e) => setPlannedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="post-status-input"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Status
              </label>
              <select
                id="post-status-input"
                value={status}
                onChange={(e) => {
                  const next = e.target.value as PostStatus;
                  setStatus(next);
                  if (next === PostStatus.PostDone && !actualPostingDate) {
                    setActualPostingDate(plannedDate || todayISO);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              >
                <option value={PostStatus.Planned}>{settings.statusLabels.Planned}</option>
                <option value={PostStatus.PostDone}>{settings.statusLabels.PostDone}</option>
                <option value={PostStatus.NotProper}>{settings.statusLabels.NotProper}</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="post-actual-date-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  Actual Date
                </label>
                {actualPostingDate && (
                  <button
                    type="button"
                    onClick={() => setActualPostingDate('')}
                    className="text-[11px] text-slate-500 hover:text-slate-800"
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                id="post-actual-date-input"
                type="date"
                value={actualPostingDate}
                onChange={(e) => setActualPostingDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>
          </div>

          {/* Caption / Notes */}
          <div>
            <label
              htmlFor="post-caption-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Caption &amp; Notes
            </label>
            <textarea
              id="post-caption-input"
              rows={3}
              maxLength={2000}
              value={captionNotes}
              onChange={(e) => setCaptionNotes(e.target.value)}
              placeholder="Write post caption draft, creative brief, hashtags, or review feedback..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 resize-y"
            />
          </div>

          {/* Optional Creative / Image Attachment */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Creative Attachment (Optional · stored in Firebase Storage)
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleSelectAttachment}
              className="hidden"
              aria-label="Upload post creative image"
            />

            {activePreviewUrl ? (
              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                <img
                  src={activePreviewUrl}
                  alt={activeAttachmentName || 'Post attachment preview'}
                  className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-800 truncate">
                    {activeAttachmentName || 'Attached Creative'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {pendingFile ? 'Ready to upload on save' : 'Stored in Firebase Storage'}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] font-semibold text-slate-700 hover:text-slate-900 underline"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAttachment}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 hover:text-rose-800"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 bg-slate-50/60 hover:bg-slate-50 text-xs font-medium text-slate-600 flex items-center justify-center gap-2 transition-colors"
              >
                <ImagePlus className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>Attach post image / design mockup (PNG, JPG, WebP up to 5 MB)</span>
              </button>
            )}
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-all min-h-[40px] disabled:opacity-60 ${palette.primaryBtn}`}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>
                {submitting
                  ? 'Saving...'
                  : editingPost
                  ? 'Save Changes'
                  : 'Create Post'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
