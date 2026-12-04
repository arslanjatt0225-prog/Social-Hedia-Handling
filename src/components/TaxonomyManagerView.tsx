import { Building2, Check, Loader2, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ITEM_COLORS } from '../data/defaultConfig';
import { Campus, ItemColor, Topic } from '../types/planner';
import { ITEM_COLOR_CLASSES, THEME_PALETTES } from '../utils/themePalettes';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';

export function TaxonomyManagerView() {
  const {
    posts,
    topics,
    campuses,
    settings,
    addTopic,
    updateTopic,
    deleteTopic,
    addCampus,
    updateCampus,
    deleteCampus,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  // New Topic form
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicCategory, setNewTopicCategory] = useState('Academic');
  const [newTopicColor, setNewTopicColor] = useState<ItemColor>('emerald');
  const [topicSubmitting, setTopicSubmitting] = useState(false);

  // Edit Topic inline state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicCategory, setEditTopicCategory] = useState('');
  const [editTopicColor, setEditTopicColor] = useState<ItemColor>('emerald');

  // New Campus form
  const [newCampusName, setNewCampusName] = useState('');
  const [newCampusCode, setNewCampusCode] = useState('');
  const [newCampusLocation, setNewCampusLocation] = useState('');
  const [newCampusColor, setNewCampusColor] = useState<ItemColor>('sky');
  const [campusSubmitting, setCampusSubmitting] = useState(false);

  // Edit Campus inline state
  const [editingCampusId, setEditingCampusId] = useState<string | null>(null);
  const [editCampusName, setEditCampusName] = useState('');
  const [editCampusCode, setEditCampusCode] = useState('');
  const [editCampusLocation, setEditCampusLocation] = useState('');
  const [editCampusColor, setEditCampusColor] = useState<ItemColor>('sky');

  // Delete confirmation target
  const [pendingDeleteTopic, setPendingDeleteTopic] = useState<Topic | null>(null);
  const [pendingDeleteCampus, setPendingDeleteCampus] = useState<Campus | null>(null);

  const topicPostCounts = useMemo(() => {
    const map = new Map<string, number>();
    posts.forEach((p) => map.set(p.topicId, (map.get(p.topicId) ?? 0) + 1));
    return map;
  }, [posts]);

  const campusPostCounts = useMemo(() => {
    const map = new Map<string, number>();
    posts.forEach((p) => map.set(p.campusId, (map.get(p.campusId) ?? 0) + 1));
    return map;
  }, [posts]);

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTopicName.trim();
    if (!trimmed || topicSubmitting) return;
    setTopicSubmitting(true);
    try {
      await addTopic({
        name: trimmed,
        category: newTopicCategory.trim() || 'General',
        color: newTopicColor,
      });
      setNewTopicName('');
    } finally {
      setTopicSubmitting(false);
    }
  };

  const handleStartEditTopic = (topic: Topic) => {
    setEditingTopicId(topic.id);
    setEditTopicName(topic.name);
    setEditTopicCategory(topic.category);
    setEditTopicColor(topic.color || 'emerald');
  };

  const handleSaveEditTopic = async (id: string) => {
    if (!editTopicName.trim()) return;
    await updateTopic(id, {
      name: editTopicName.trim(),
      category: editTopicCategory.trim() || 'General',
      color: editTopicColor,
    });
    setEditingTopicId(null);
  };

  const handleAddCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCampusName.trim();
    if (!trimmed || campusSubmitting) return;
    setCampusSubmitting(true);
    try {
      const autoCode =
        newCampusCode.trim() ||
        trimmed
          .split(/\s+/)
          .map((w) => w[0])
          .join('')
          .toUpperCase()
          .slice(0, 4);
      await addCampus({
        name: trimmed,
        code: autoCode,
        location: newCampusLocation.trim() || 'Main Wing',
        color: newCampusColor,
      });
      setNewCampusName('');
      setNewCampusCode('');
      setNewCampusLocation('');
    } finally {
      setCampusSubmitting(false);
    }
  };

  const handleStartEditCampus = (campus: Campus) => {
    setEditingCampusId(campus.id);
    setEditCampusName(campus.name);
    setEditCampusCode(campus.code);
    setEditCampusLocation(campus.location);
    setEditCampusColor(campus.color || 'sky');
  };

  const handleSaveEditCampus = async (id: string) => {
    if (!editCampusName.trim()) return;
    await updateCampus(id, {
      name: editCampusName.trim(),
      code: editCampusCode.trim() || 'AC-01',
      location: editCampusLocation.trim() || 'Academy Wing',
      color: editCampusColor,
    });
    setEditingCampusId(null);
  };

  const handleConfirmDeleteTopic = async () => {
    if (!pendingDeleteTopic) return;
    const fallback = topics.find((t) => t.id !== pendingDeleteTopic.id)?.id;
    await deleteTopic(pendingDeleteTopic.id, fallback);
    setPendingDeleteTopic(null);
  };

  const handleConfirmDeleteCampus = async () => {
    if (!pendingDeleteCampus) return;
    const fallback = campuses.find((c) => c.id !== pendingDeleteCampus.id)?.id;
    await deleteCampus(pendingDeleteCampus.id, fallback);
    setPendingDeleteCampus(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
      {/* Topics / Post Categories Manager */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Tag className={`w-4.5 h-4.5 ${palette.accentText}`} aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Post Topics & Categories
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {topics.length} topics
          </span>
        </div>

        {/* Add Topic Form */}
        <form
          onSubmit={handleAddTopic}
          className="p-4 bg-slate-50/70 border-b border-slate-200 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              maxLength={80}
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="New topic name (e.g. Sports Gala)"
              aria-label="New topic name"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
            <input
              type="text"
              maxLength={50}
              value={newTopicCategory}
              onChange={(e) => setNewTopicCategory(e.target.value)}
              placeholder="Category"
              aria-label="New topic category"
              className="sm:w-36 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              <span className="text-xs text-slate-500 mr-1">Color:</span>
              {ITEM_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewTopicColor(c)}
                  aria-label={`Select ${c} color`}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full"
                >
                  <span
                    className={`w-5 h-5 rounded-full ${ITEM_COLOR_CLASSES[c].dot} transition-transform ${
                      newTopicColor === c ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-75'
                    }`}
                  />
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={topicSubmitting || !newTopicName.trim()}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl sm:rounded-lg transition-all min-h-[44px] sm:min-h-[40px] whitespace-nowrap disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {topicSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Add Topic</span>
            </button>
          </div>
        </form>

        {/* Topics List */}
        <div className="divide-y divide-slate-100">
          {topics.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No topics configured. Add one above to get started.
            </div>
          ) : (
            topics.map((topic) => {
              const isEditing = editingTopicId === topic.id;
              const count = topicPostCounts.get(topic.id) ?? 0;
              const colorToken = ITEM_COLOR_CLASSES[topic.color] ?? ITEM_COLOR_CLASSES.emerald;

              return (
                <div
                  key={topic.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  {isEditing ? (
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={editTopicName}
                          onChange={(e) => setEditTopicName(e.target.value)}
                          aria-label="Edit topic name"
                          className="flex-1 px-3 py-1.5 text-sm bg-white border border-emerald-700 rounded-lg min-h-[38px] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editTopicCategory}
                          onChange={(e) => setEditTopicCategory(e.target.value)}
                          aria-label="Edit topic category"
                          className="sm:w-32 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg min-h-[38px] focus:outline-none"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {ITEM_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditTopicColor(c)}
                              aria-label={`Select ${c} color`}
                              className={`w-5 h-5 rounded-full ${ITEM_COLOR_CLASSES[c].dot} ${
                                editTopicColor === c ? 'ring-2 ring-offset-1 ring-slate-900' : 'opacity-65'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveEditTopic(topic.id)}
                            aria-label="Save topic"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTopicId(null)}
                            aria-label="Cancel editing topic"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${colorToken.dot}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {topic.name}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span>{topic.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {count} {count === 1 ? 'post' : 'posts'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditTopic(topic)}
                          aria-label={`Edit topic ${topic.name}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteTopic(topic)}
                          aria-label={`Delete topic ${topic.name}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Campuses Manager */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Building2 className={`w-4.5 h-4.5 ${palette.accentText}`} aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Academy Campuses
            </h3>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {campuses.length} campuses
          </span>
        </div>

        {/* Add Campus Form */}
        <form
          onSubmit={handleAddCampus}
          className="p-4 bg-slate-50/70 border-b border-slate-200 space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              required
              maxLength={80}
              value={newCampusName}
              onChange={(e) => setNewCampusName(e.target.value)}
              placeholder="Campus name (e.g. Junior Wing)"
              aria-label="New campus name"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
            <input
              type="text"
              maxLength={20}
              value={newCampusCode}
              onChange={(e) => setNewCampusCode(e.target.value)}
              placeholder="Code (e.g. JW-06)"
              aria-label="New campus code"
              className="sm:w-32 px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            />
          </div>
          <input
            type="text"
            maxLength={120}
            value={newCampusLocation}
            onChange={(e) => setNewCampusLocation(e.target.value)}
            placeholder="Building / Location note"
            aria-label="New campus location"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              <span className="text-xs text-slate-500 mr-1">Color:</span>
              {ITEM_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewCampusColor(c)}
                  aria-label={`Select ${c} color`}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-full"
                >
                  <span
                    className={`w-5 h-5 rounded-full ${ITEM_COLOR_CLASSES[c].dot} transition-transform ${
                      newCampusColor === c ? 'ring-2 ring-offset-2 ring-slate-900 scale-110' : 'opacity-75'
                    }`}
                  />
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={campusSubmitting || !newCampusName.trim()}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl sm:rounded-lg transition-all min-h-[44px] sm:min-h-[40px] whitespace-nowrap disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {campusSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Add Campus</span>
            </button>
          </div>
        </form>

        {/* Campuses List */}
        <div className="divide-y divide-slate-100">
          {campuses.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No campuses configured. Add one above to get started.
            </div>
          ) : (
            campuses.map((campus) => {
              const isEditing = editingCampusId === campus.id;
              const count = campusPostCounts.get(campus.id) ?? 0;
              const colorToken = ITEM_COLOR_CLASSES[campus.color] ?? ITEM_COLOR_CLASSES.sky;

              return (
                <div
                  key={campus.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  {isEditing ? (
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={editCampusName}
                          onChange={(e) => setEditCampusName(e.target.value)}
                          aria-label="Edit campus name"
                          className="flex-1 px-3 py-1.5 text-sm bg-white border border-emerald-700 rounded-lg min-h-[38px] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={editCampusCode}
                          onChange={(e) => setEditCampusCode(e.target.value)}
                          aria-label="Edit campus code"
                          className="sm:w-28 px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg min-h-[38px] focus:outline-none"
                        />
                      </div>
                      <input
                        type="text"
                        value={editCampusLocation}
                        onChange={(e) => setEditCampusLocation(e.target.value)}
                        aria-label="Edit campus location"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg min-h-[38px] focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {ITEM_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditCampusColor(c)}
                              aria-label={`Select ${c} color`}
                              className={`w-5 h-5 rounded-full ${ITEM_COLOR_CLASSES[c].dot} ${
                                editCampusColor === c ? 'ring-2 ring-offset-1 ring-slate-900' : 'opacity-65'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSaveEditCampus(campus.id)}
                            aria-label="Save campus"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCampusId(null)}
                            aria-label="Cancel editing campus"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${colorToken.dot}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {campus.name}
                          </div>
                          <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                            <span className="font-mono">{campus.code}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{campus.location}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {count} {count === 1 ? 'post' : 'posts'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditCampus(campus)}
                          aria-label={`Edit campus ${campus.name}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteCampus(campus)}
                          aria-label={`Delete campus ${campus.name}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Confirm Topic Deletion */}
      <ConfirmDeleteModal
        isOpen={Boolean(pendingDeleteTopic)}
        title="Delete Topic"
        description={
          pendingDeleteTopic
            ? `Are you sure you want to delete "${pendingDeleteTopic.name}"? ${
                (topicPostCounts.get(pendingDeleteTopic.id) ?? 0) > 0
                  ? topics.length > 1
                    ? `Its ${topicPostCounts.get(pendingDeleteTopic.id)} linked post(s) will be reassigned to "${
                        topics.find((t) => t.id !== pendingDeleteTopic.id)?.name
                      }".`
                    : `Its ${topicPostCounts.get(pendingDeleteTopic.id)} linked post(s) will also be removed since no other topic remains.`
                  : 'No posts are currently linked to this topic.'
              }`
            : ''
        }
        confirmLabel="Delete Topic"
        onConfirm={handleConfirmDeleteTopic}
        onCancel={() => setPendingDeleteTopic(null)}
      />

      {/* Confirm Campus Deletion */}
      <ConfirmDeleteModal
        isOpen={Boolean(pendingDeleteCampus)}
        title="Delete Campus"
        description={
          pendingDeleteCampus
            ? `Are you sure you want to delete "${pendingDeleteCampus.name}"? ${
                (campusPostCounts.get(pendingDeleteCampus.id) ?? 0) > 0
                  ? campuses.length > 1
                    ? `Its ${campusPostCounts.get(pendingDeleteCampus.id)} linked post(s) will be reassigned to "${
                        campuses.find((c) => c.id !== pendingDeleteCampus.id)?.name
                      }".`
                    : `Its ${campusPostCounts.get(pendingDeleteCampus.id)} linked post(s) will also be removed since no other campus remains.`
                  : 'No posts are currently linked to this campus.'
              }`
            : ''
        }
        confirmLabel="Delete Campus"
        onConfirm={handleConfirmDeleteCampus}
        onCancel={() => setPendingDeleteCampus(null)}
      />
    </div>
  );
}
