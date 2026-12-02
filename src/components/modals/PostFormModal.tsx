import { Plus, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { usePlanner } from '../../context/PlannerContext';
import { ContentPost, PostStatus, PostType } from '../../types/planner';
import { TODAY_ISO } from '../../utils/dateUtils';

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
  const { campuses, topics, addPost, updatePost, addTopic, addCampus } = usePlanner();

  const [topicId, setTopicId] = useState('');
  const [campusId, setCampusId] = useState('');
  const [postType, setPostType] = useState<PostType>(PostType.Carousel);
  const [plannedDate, setPlannedDate] = useState(TODAY_ISO);
  const [status, setStatus] = useState<PostStatus>(PostStatus.Planned);
  const [actualPostingDate, setActualPostingDate] = useState('');
  const [captionNotes, setCaptionNotes] = useState('');
  const [error, setError] = useState('');

  // Quick inline creation for Topic & Campus
  const [addingTopic, setAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [addingCampus, setAddingCampus] = useState(false);
  const [newCampusName, setNewCampusName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setAddingTopic(false);
    setNewTopicName('');
    setAddingCampus(false);
    setNewCampusName('');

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
      setPlannedDate(defaultDate || TODAY_ISO);
      setStatus(PostStatus.Planned);
      setActualPostingDate('');
      setCaptionNotes('');
    }
  }, [isOpen, editingPost, defaultDate, topics, campuses]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleQuickCreateTopic = () => {
    const trimmed = newTopicName.trim();
    if (!trimmed) return;
    const created = addTopic({ name: trimmed, category: 'General' });
    setTopicId(created.id);
    setNewTopicName('');
    setAddingTopic(false);
  };

  const handleQuickCreateCampus = () => {
    const trimmed = newCampusName.trim();
    if (!trimmed) return;
    const code = trimmed
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 4);
    const created = addCampus({
      name: trimmed,
      code: `${code || 'AC'}-01`,
      location: 'Academy Wing',
    });
    setCampusId(created.id);
    setNewCampusName('');
    setAddingCampus(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicId) {
      setError('Please select or create a post topic.');
      return;
    }
    if (!campusId) {
      setError('Please select or create a campus.');
      return;
    }
    if (!plannedDate) {
      setError('Please choose a planned posting date.');
      return;
    }

    if (editingPost) {
      updatePost(editingPost.id, {
        topicId,
        campusId,
        postType,
        plannedDate,
        status,
        actualPostingDate,
        captionNotes: captionNotes.trim(),
      });
    } else {
      addPost({
        topicId,
        campusId,
        postType,
        plannedDate,
        status,
        actualPostingDate,
        captionNotes: captionNotes.trim(),
      });
    }

    onSaved?.(plannedDate);
    onClose();
  };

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
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{addingTopic ? 'Cancel' : 'New Topic'}</span>
              </button>
            </div>

            {addingTopic ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  placeholder="Enter new topic title..."
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 min-h-[40px]"
                />
                <button
                  type="button"
                  onClick={handleQuickCreateTopic}
                  className="px-3 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg min-h-[40px]"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                id="post-topic-input"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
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
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:text-emerald-950"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{addingCampus ? 'Cancel' : 'New Campus'}</span>
                </button>
              </div>

              {addingCampus ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCampusName}
                    onChange={(e) => setNewCampusName(e.target.value)}
                    placeholder="Campus name..."
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 min-h-[40px]"
                  />
                  <button
                    type="button"
                    onClick={handleQuickCreateCampus}
                    className="px-3 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg min-h-[40px]"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <select
                  id="post-campus-input"
                  value={campusId}
                  onChange={(e) => setCampusId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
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
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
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
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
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
                    setActualPostingDate(plannedDate || TODAY_ISO);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
              >
                <option value={PostStatus.Planned}>Planned</option>
                <option value={PostStatus.PostDone}>Post Done</option>
                <option value={PostStatus.NotProper}>Not Proper</option>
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
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
              />
            </div>
          </div>

          {/* Caption / Notes */}
          <div>
            <label
              htmlFor="post-caption-input"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Caption & Notes
            </label>
            <textarea
              id="post-caption-input"
              rows={4}
              value={captionNotes}
              onChange={(e) => setCaptionNotes(e.target.value)}
              placeholder="Write post caption draft, creative brief, hashtags, or review feedback..."
              className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 resize-y"
            />
          </div>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors min-h-[40px]"
            >
              {editingPost ? 'Save Changes' : 'Create Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
