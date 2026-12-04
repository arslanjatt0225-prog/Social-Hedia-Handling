import {
  Film,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { usePlanner } from '../../context/PlannerContext';
import {
  ContentPost,
  CreativeMediaType,
  PostType,
  WORKFLOW_STATUS_ORDER,
  WorkflowStatus,
} from '../../types/planner';
import { getTodayISO } from '../../utils/dateUtils';
import { isPublishedStatus, WORKFLOW_STATUS_STYLES } from '../../utils/statusStyles';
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
    campuses,
    topics,
    settings,
    canManageSettings,
    addPost,
    updatePost,
    addTopic,
    addCampus,
    uploadCreativeMedia,
  } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();

  const [activeTab, setActiveTab] = useState<'post' | 'story'>('post');

  // Main Post fields
  const [title, setTitle] = useState('');
  const [topicId, setTopicId] = useState('');
  const [campusId, setCampusId] = useState('');
  const [postType, setPostType] = useState<PostType>(PostType.Carousel);
  const [plannedDate, setPlannedDate] = useState(todayISO);
  const [plannedTime, setPlannedTime] = useState('10:00');
  const [postStatus, setPostStatus] = useState<WorkflowStatus>(WorkflowStatus.Idea);
  const [actualPostingDate, setActualPostingDate] = useState('');
  const [captionNotes, setCaptionNotes] = useState('');

  // Main Post creative
  const [postFile, setPostFile] = useState<File | null>(null);
  const [postPreviewUrl, setPostPreviewUrl] = useState('');
  const [postPreviewType, setPostPreviewType] = useState<CreativeMediaType>('');
  const [removePostMedia, setRemovePostMedia] = useState(false);
  const postFileInputRef = useRef<HTMLInputElement | null>(null);

  // Separate Related Story fields
  const [storyTitle, setStoryTitle] = useState('');
  const [storyStatus, setStoryStatus] = useState<WorkflowStatus>(WorkflowStatus.Idea);
  const [storyPlannedDate, setStoryPlannedDate] = useState(todayISO);
  const [storyPlannedTime, setStoryPlannedTime] = useState('11:00');
  const [storyCaptionNotes, setStoryCaptionNotes] = useState('');

  // Separate Story creative
  const [storyFile, setStoryFile] = useState<File | null>(null);
  const [storyPreviewUrl, setStoryPreviewUrl] = useState('');
  const [storyPreviewType, setStoryPreviewType] = useState<CreativeMediaType>('');
  const [removeStoryMedia, setRemoveStoryMedia] = useState(false);
  const storyFileInputRef = useRef<HTMLInputElement | null>(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [addingTopic, setAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [addingCampus, setAddingCampus] = useState(false);
  const [newCampusName, setNewCampusName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('post');
    setError('');
    setSubmitting(false);
    setAddingTopic(false);
    setNewTopicName('');
    setAddingCampus(false);
    setNewCampusName('');

    setPostFile(null);
    setRemovePostMedia(false);
    if (postPreviewUrl) URL.revokeObjectURL(postPreviewUrl);
    setPostPreviewUrl('');
    setPostPreviewType('');
    if (postFileInputRef.current) postFileInputRef.current.value = '';

    setStoryFile(null);
    setRemoveStoryMedia(false);
    if (storyPreviewUrl) URL.revokeObjectURL(storyPreviewUrl);
    setStoryPreviewUrl('');
    setStoryPreviewType('');
    if (storyFileInputRef.current) storyFileInputRef.current.value = '';

    if (editingPost) {
      setTitle(editingPost.title);
      setTopicId(editingPost.topicId);
      setCampusId(editingPost.campusId);
      setPostType(editingPost.postType);
      setPlannedDate(editingPost.plannedDate);
      setPlannedTime(editingPost.plannedTime || '10:00');
      setPostStatus(editingPost.postStatus);
      setActualPostingDate(editingPost.actualPostingDate);
      setCaptionNotes(editingPost.captionNotes);

      setStoryTitle(editingPost.storyTitle);
      setStoryStatus(editingPost.storyStatus);
      setStoryPlannedDate(editingPost.storyPlannedDate || editingPost.plannedDate);
      setStoryPlannedTime(editingPost.storyPlannedTime || editingPost.plannedTime || '11:00');
      setStoryCaptionNotes(editingPost.storyCaptionNotes);
    } else {
      const baseDate = defaultDate || todayISO;
      setTitle('');
      setTopicId(topics[0]?.id ?? '');
      setCampusId(campuses[0]?.id ?? '');
      setPostType(PostType.Carousel);
      setPlannedDate(baseDate);
      setPlannedTime('10:00');
      setPostStatus(WorkflowStatus.Idea);
      setActualPostingDate('');
      setCaptionNotes('');

      setStoryTitle('');
      setStoryStatus(WorkflowStatus.Idea);
      setStoryPlannedDate(baseDate);
      setStoryPlannedTime('11:00');
      setStoryCaptionNotes('');
    }
  }, [isOpen, editingPost, defaultDate, topics, campuses, todayISO]);

  useEffect(() => {
    return () => {
      if (postPreviewUrl) URL.revokeObjectURL(postPreviewUrl);
      if (storyPreviewUrl) URL.revokeObjectURL(storyPreviewUrl);
    };
  }, [postPreviewUrl, storyPreviewUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const validateAndSetMedia = (file: File, target: 'post' | 'story') => {
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      setError('Creative file must be an image (PNG, JPG, WebP) or video (MP4, MOV, WebM).');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setError('Creative file must be smaller than 25 MB.');
      return;
    }
    setError('');
    const objectUrl = URL.createObjectURL(file);
    const mediaType: CreativeMediaType = isVideo ? 'video' : 'image';

    if (target === 'post') {
      if (postPreviewUrl) URL.revokeObjectURL(postPreviewUrl);
      setPostPreviewUrl(objectUrl);
      setPostPreviewType(mediaType);
      setPostFile(file);
      setRemovePostMedia(false);
    } else {
      if (storyPreviewUrl) URL.revokeObjectURL(storyPreviewUrl);
      setStoryPreviewUrl(objectUrl);
      setStoryPreviewType(mediaType);
      setStoryFile(file);
      setRemoveStoryMedia(false);
    }
  };

  const clearMedia = (target: 'post' | 'story') => {
    if (target === 'post') {
      if (postPreviewUrl) URL.revokeObjectURL(postPreviewUrl);
      setPostPreviewUrl('');
      setPostPreviewType('');
      setPostFile(null);
      if (postFileInputRef.current) postFileInputRef.current.value = '';
      if (editingPost?.postCreativeUrl) setRemovePostMedia(true);
    } else {
      if (storyPreviewUrl) URL.revokeObjectURL(storyPreviewUrl);
      setStoryPreviewUrl('');
      setStoryPreviewType('');
      setStoryFile(null);
      if (storyFileInputRef.current) storyFileInputRef.current.value = '';
      if (editingPost?.storyCreativeUrl) setRemoveStoryMedia(true);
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

    if (!title.trim()) {
      setActiveTab('post');
      setError('Please enter a Post Title.');
      return;
    }
    if (!topicId) {
      setActiveTab('post');
      setError('Please select a post topic.');
      return;
    }
    if (!campusId) {
      setActiveTab('post');
      setError('Please select a campus.');
      return;
    }
    if (!plannedDate || !/^\d{4}-\d{2}-\d{2}$/.test(plannedDate)) {
      setActiveTab('post');
      setError('Please choose a valid planned posting date.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      let nextPostUrl = removePostMedia ? '' : editingPost?.postCreativeUrl ?? '';
      let nextPostPath = removePostMedia ? '' : editingPost?.postCreativeStoragePath ?? '';
      let nextPostName = removePostMedia ? '' : editingPost?.postCreativeName ?? '';
      let nextPostType: CreativeMediaType = removePostMedia
        ? ''
        : editingPost?.postCreativeType ?? '';

      if (postFile) {
        const up = await uploadCreativeMedia(postFile, 'post');
        nextPostUrl = up.url;
        nextPostPath = up.storagePath;
        nextPostName = up.fileName;
        nextPostType = up.mediaType;
      }

      let nextStoryUrl = removeStoryMedia ? '' : editingPost?.storyCreativeUrl ?? '';
      let nextStoryPath = removeStoryMedia ? '' : editingPost?.storyCreativeStoragePath ?? '';
      let nextStoryName = removeStoryMedia ? '' : editingPost?.storyCreativeName ?? '';
      let nextStoryType: CreativeMediaType = removeStoryMedia
        ? ''
        : editingPost?.storyCreativeType ?? '';

      if (storyFile) {
        const up = await uploadCreativeMedia(storyFile, 'story');
        nextStoryUrl = up.url;
        nextStoryPath = up.storagePath;
        nextStoryName = up.fileName;
        nextStoryType = up.mediaType;
      }

      const payload = {
        title: title.trim(),
        topicId,
        campusId,
        postType,
        plannedDate,
        plannedTime: plannedTime || '10:00',
        postStatus,
        actualPostingDate,
        captionNotes: captionNotes.trim(),
        postCreativeUrl: nextPostUrl,
        postCreativeStoragePath: nextPostPath,
        postCreativeName: nextPostName,
        postCreativeType: nextPostType,
        storyTitle: storyTitle.trim() || `${title.trim()} — Story`,
        storyStatus,
        storyPlannedDate: storyPlannedDate || plannedDate,
        storyPlannedTime: storyPlannedTime || plannedTime || '11:00',
        storyCaptionNotes: storyCaptionNotes.trim(),
        storyCreativeUrl: nextStoryUrl,
        storyCreativeStoragePath: nextStoryPath,
        storyCreativeName: nextStoryName,
        storyCreativeType: nextStoryType,
      };

      if (editingPost) {
        await updatePost(editingPost.id, payload);
      } else {
        await addPost(payload);
      }

      onSaved?.(plannedDate);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save post. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const activePostUrl =
    postPreviewUrl || (!removePostMedia ? editingPost?.postCreativeUrl ?? '' : '');
  const activePostType: CreativeMediaType =
    postPreviewType || (!removePostMedia ? editingPost?.postCreativeType ?? '' : '');
  const activePostName =
    postFile?.name || (!removePostMedia ? editingPost?.postCreativeName ?? '' : '');

  const activeStoryUrl =
    storyPreviewUrl || (!removeStoryMedia ? editingPost?.storyCreativeUrl ?? '' : '');
  const activeStoryType: CreativeMediaType =
    storyPreviewType || (!removeStoryMedia ? editingPost?.storyCreativeType ?? '' : '');
  const activeStoryName =
    storyFile?.name || (!removeStoryMedia ? editingPost?.storyCreativeName ?? '' : '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-form-title"
    >
      <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-xl shadow-2xl max-w-2xl w-full max-h-[94dvh] flex flex-col overflow-hidden">
        <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mt-2.5 sm:hidden shrink-0" aria-hidden="true" />
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 id="post-form-title" className="font-display text-base sm:text-lg font-bold text-slate-900">
              {editingPost ? 'Edit Scheduled Post & Story' : 'Schedule Monthly Post & Story'}
            </h3>
            <p className="text-[11px] text-slate-500">
              Main post and related Story each have independent creatives, schedules &amp; statuses.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close form"
            className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar: Main Post vs Related Story */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2 bg-slate-50 border-b border-slate-200 grid grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('post')}
            className={`py-2.5 sm:py-2 px-3 rounded-xl sm:rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all min-h-[42px] sm:min-h-0 ${
              activeTab === 'post'
                ? 'bg-white border-slate-300 text-slate-900 shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span className="truncate">1. Main Post</span>
            <span
              className={`ml-0.5 px-1.5 py-0.5 rounded text-[10px] shrink-0 ${
                activePostUrl ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {activePostUrl ? 'Media OK' : 'No media'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('story')}
            className={`py-2.5 sm:py-2 px-3 rounded-xl sm:rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all min-h-[42px] sm:min-h-0 ${
              activeTab === 'story'
                ? 'bg-white border-slate-300 text-slate-900 shadow-xs'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-violet-700 shrink-0" aria-hidden="true" />
            <span className="truncate">2. Related Story</span>
            <span
              className={`ml-0.5 px-1.5 py-0.5 rounded text-[10px] shrink-0 ${
                activeStoryUrl ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {activeStoryUrl ? 'Media OK' : 'Pending'}
            </span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
          {error && (
            <div className="px-3 py-2 rounded-xl sm:rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          {activeTab === 'post' ? (
            <>
              <div className="min-w-0">
                <label htmlFor="pf-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Post Title / Hook
                </label>
                <input
                  id="pf-title"
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Spring Admissions Campus Walkthrough"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 h-11 sm:h-10"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Topic */}
                <div className="min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="pf-topic" className="text-xs font-semibold text-slate-700">
                      Topic
                    </label>
                    {canManageSettings && (
                      <button
                        type="button"
                        onClick={() => setAddingTopic((v) => !v)}
                        className={`text-xs font-semibold inline-flex items-center gap-0.5 py-0.5 ${palette.accentText}`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{addingTopic ? 'Cancel' : 'New'}</span>
                      </button>
                    )}
                  </div>
                  {addingTopic ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        placeholder="Topic name"
                        className="flex-1 min-w-0 px-3 py-1.5 text-sm sm:text-xs border border-slate-300 rounded-xl sm:rounded-lg h-11 sm:h-9"
                      />
                      <button
                        type="button"
                        onClick={() => void handleQuickCreateTopic()}
                        className={`px-3.5 sm:px-2.5 text-xs font-semibold rounded-xl sm:rounded-lg h-11 sm:h-9 shrink-0 ${palette.primaryBtn}`}
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select
                      id="pf-topic"
                      value={topicId}
                      onChange={(e) => setTopicId(e.target.value)}
                      className="w-full px-3 sm:px-2.5 py-1.5 text-sm sm:text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                    >
                      {topics.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Campus */}
                <div className="min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="pf-campus" className="text-xs font-semibold text-slate-700">
                      Campus
                    </label>
                    {canManageSettings && (
                      <button
                        type="button"
                        onClick={() => setAddingCampus((v) => !v)}
                        className={`text-xs font-semibold inline-flex items-center gap-0.5 py-0.5 ${palette.accentText}`}
                      >
                        <Plus className="w-3 h-3" />
                        <span>{addingCampus ? 'Cancel' : 'New'}</span>
                      </button>
                    )}
                  </div>
                  {addingCampus ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newCampusName}
                        onChange={(e) => setNewCampusName(e.target.value)}
                        placeholder="Campus name"
                        className="flex-1 min-w-0 px-3 py-1.5 text-sm sm:text-xs border border-slate-300 rounded-xl sm:rounded-lg h-11 sm:h-9"
                      />
                      <button
                        type="button"
                        onClick={() => void handleQuickCreateCampus()}
                        className={`px-3.5 sm:px-2.5 text-xs font-semibold rounded-xl sm:rounded-lg h-11 sm:h-9 shrink-0 ${palette.primaryBtn}`}
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <select
                      id="pf-campus"
                      value={campusId}
                      onChange={(e) => setCampusId(e.target.value)}
                      className="w-full px-3 sm:px-2.5 py-1.5 text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                    >
                      {campuses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Format */}
                <div className="min-w-0">
                  <label htmlFor="pf-type" className="block text-xs font-semibold text-slate-700 mb-1">
                    Post Format
                  </label>
                  <select
                    id="pf-type"
                    value={postType}
                    onChange={(e) => setPostType(e.target.value as PostType)}
                    className="w-full px-3 sm:px-2.5 py-1.5 text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  >
                    {Object.values(PostType).map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="pf-date"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Planned Date
                  </label>
                  <input
                    id="pf-date"
                    type="date"
                    required
                    value={plannedDate}
                    onChange={(e) => {
                      setPlannedDate(e.target.value);
                      if (!editingPost) setStoryPlannedDate(e.target.value);
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="pf-time"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Planned Time
                  </label>
                  <input
                    id="pf-time"
                    type="time"
                    required
                    value={plannedTime}
                    onChange={(e) => setPlannedTime(e.target.value)}
                    className="w-full min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="pf-status"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Post Status
                  </label>
                  <select
                    id="pf-status"
                    value={postStatus}
                    onChange={(e) => {
                      const next = e.target.value as WorkflowStatus;
                      setPostStatus(next);
                      if (isPublishedStatus(next) && !actualPostingDate) {
                        setActualPostingDate(plannedDate || todayISO);
                      }
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 text-xs sm:text-xs bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  >
                    {WORKFLOW_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {WORKFLOW_STATUS_STYLES[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="pf-actual"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Actual Date
                  </label>
                  <input
                    id="pf-actual"
                    type="date"
                    value={actualPostingDate}
                    onChange={(e) => setActualPostingDate(e.target.value)}
                    className="w-full min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="pf-caption"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Post Caption &amp; Production Notes
                </label>
                <textarea
                  id="pf-caption"
                  rows={2}
                  maxLength={2000}
                  value={captionNotes}
                  onChange={(e) => setCaptionNotes(e.target.value)}
                  placeholder="Write post caption, hashtags, or editing notes..."
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg resize-y"
                />
              </div>

              {/* Post Creative Upload */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1">
                  Main Post Creative (Image or Video up to 25 MB)
                </span>
                <input
                  ref={postFileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) validateAndSetMedia(f, 'post');
                  }}
                  className="hidden"
                />
                {activePostUrl ? (
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3">
                    {activePostType === 'video' ? (
                      <div className="w-16 h-16 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                        <Film className="w-6 h-6" />
                      </div>
                    ) : (
                      <img
                        src={activePostUrl}
                        alt={activePostName || 'Post creative'}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {activePostName || 'Post Creative'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {postFile ? 'Ready to upload on save' : 'Uploaded to Firebase Storage'}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <button
                          type="button"
                          onClick={() => postFileInputRef.current?.click()}
                          className="text-xs font-semibold text-slate-700 underline min-h-[32px] inline-flex items-center"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => clearMedia('post')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 min-h-[32px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => postFileInputRef.current?.click()}
                    className="w-full py-3 sm:py-2.5 px-3 rounded-xl border border-dashed border-slate-300 hover:border-slate-400 bg-slate-50/70 text-xs font-medium text-slate-600 flex items-center justify-center gap-2 min-h-[46px]"
                  >
                    <ImagePlus className="w-4 h-4 text-slate-500" />
                    <span>Upload Main Post Image or Video</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <label
                  htmlFor="sf-title"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Story Title / Frame Idea
                </label>
                <input
                  id="sf-title"
                  type="text"
                  maxLength={160}
                  value={storyTitle}
                  onChange={(e) => setStoryTitle(e.target.value)}
                  placeholder={title ? `${title} — Story` : 'e.g., Admissions Q&A Story'}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-10"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="min-w-0">
                  <label
                    htmlFor="sf-date"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Story Date
                  </label>
                  <input
                    id="sf-date"
                    type="date"
                    value={storyPlannedDate}
                    onChange={(e) => setStoryPlannedDate(e.target.value)}
                    className="w-full min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="sf-time"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Story Time
                  </label>
                  <input
                    id="sf-time"
                    type="time"
                    value={storyPlannedTime}
                    onChange={(e) => setStoryPlannedTime(e.target.value)}
                    className="w-full min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  />
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="sf-status"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Story Status
                  </label>
                  <select
                    id="sf-status"
                    value={storyStatus}
                    onChange={(e) => setStoryStatus(e.target.value as WorkflowStatus)}
                    className="w-full min-w-0 px-2.5 py-1.5 text-sm sm:text-xs bg-white border border-slate-200 rounded-xl sm:rounded-lg h-11 sm:h-9"
                  >
                    {WORKFLOW_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {WORKFLOW_STATUS_STYLES[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="sf-caption"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Story Caption, Sticker Link &amp; Notes
                </label>
                <textarea
                  id="sf-caption"
                  rows={2}
                  maxLength={1500}
                  value={storyCaptionNotes}
                  onChange={(e) => setStoryCaptionNotes(e.target.value)}
                  placeholder="Story text overlay, poll prompt, link sticker URL, or notes..."
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl sm:rounded-lg resize-y"
                />
              </div>

              {/* Separate Story Creative Upload */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1">
                  Separate Story Creative (9:16 Image or Video up to 25 MB)
                </span>
                <input
                  ref={storyFileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) validateAndSetMedia(f, 'story');
                  }}
                  className="hidden"
                />
                {activeStoryUrl ? (
                  <div className="p-2.5 rounded-xl border border-violet-200 bg-violet-50/60 flex items-center gap-3">
                    {activeStoryType === 'video' ? (
                      <div className="w-16 h-16 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                        <Film className="w-6 h-6" />
                      </div>
                    ) : (
                      <img
                        src={activeStoryUrl}
                        alt={activeStoryName || 'Story creative'}
                        className="w-16 h-16 rounded-lg object-cover border border-violet-200 bg-white shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {activeStoryName || 'Story Creative'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {storyFile ? 'Ready to upload on save' : 'Uploaded separately in Storage'}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <button
                          type="button"
                          onClick={() => storyFileInputRef.current?.click()}
                          className="text-xs font-semibold text-violet-800 underline min-h-[32px] inline-flex items-center"
                        >
                          Replace Story Media
                        </button>
                        <button
                          type="button"
                          onClick={() => clearMedia('story')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 min-h-[32px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => storyFileInputRef.current?.click()}
                    className="w-full py-3 sm:py-2.5 px-3 rounded-xl border border-dashed border-violet-300 hover:border-violet-400 bg-violet-50/40 text-xs font-medium text-violet-800 flex items-center justify-center gap-2 min-h-[46px]"
                  >
                    <ImagePlus className="w-4 h-4 text-violet-600" />
                    <span>Upload Separate Story Image or Video</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* Footer */}
          <div className="pt-3 pb-safe flex flex-col-reverse sm:flex-row sm:justify-between sm:items-center gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'post' ? 'story' : 'post')}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline text-center sm:text-left py-2 sm:py-1"
            >
              {activeTab === 'post' ? 'Next: Configure Related Story →' : '← Back to Main Post'}
            </button>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="flex-1 sm:flex-none px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl sm:rounded-lg h-11 sm:h-9"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl sm:rounded-lg h-11 sm:h-9 disabled:opacity-60 ${palette.primaryBtn}`}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>
                  {submitting
                    ? 'Saving...'
                    : editingPost
                    ? 'Save Changes'
                    : 'Save Post & Story'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
