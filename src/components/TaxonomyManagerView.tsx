import { Building2, Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { Campus, Topic } from '../types/planner';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';

export function TaxonomyManagerView() {
  const {
    posts,
    topics,
    campuses,
    addTopic,
    updateTopic,
    deleteTopic,
    addCampus,
    updateCampus,
    deleteCampus,
  } = usePlanner();

  // New Topic form
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicCategory, setNewTopicCategory] = useState('Academic');

  // Edit Topic inline state
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicCategory, setEditTopicCategory] = useState('');

  // New Campus form
  const [newCampusName, setNewCampusName] = useState('');
  const [newCampusCode, setNewCampusCode] = useState('');
  const [newCampusLocation, setNewCampusLocation] = useState('');

  // Edit Campus inline state
  const [editingCampusId, setEditingCampusId] = useState<string | null>(null);
  const [editCampusName, setEditCampusName] = useState('');
  const [editCampusCode, setEditCampusCode] = useState('');
  const [editCampusLocation, setEditCampusLocation] = useState('');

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

  const handleAddTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    addTopic({
      name: newTopicName.trim(),
      category: newTopicCategory.trim() || 'General',
    });
    setNewTopicName('');
  };

  const handleStartEditTopic = (topic: Topic) => {
    setEditingTopicId(topic.id);
    setEditTopicName(topic.name);
    setEditTopicCategory(topic.category);
  };

  const handleSaveEditTopic = (id: string) => {
    if (!editTopicName.trim()) return;
    updateTopic(id, {
      name: editTopicName.trim(),
      category: editTopicCategory.trim() || 'General',
    });
    setEditingTopicId(null);
  };

  const handleAddCampus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampusName.trim()) return;
    const autoCode =
      newCampusCode.trim() ||
      newCampusName
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4);
    addCampus({
      name: newCampusName.trim(),
      code: autoCode,
      location: newCampusLocation.trim() || 'Main Wing',
    });
    setNewCampusName('');
    setNewCampusCode('');
    setNewCampusLocation('');
  };

  const handleStartEditCampus = (campus: Campus) => {
    setEditingCampusId(campus.id);
    setEditCampusName(campus.name);
    setEditCampusCode(campus.code);
    setEditCampusLocation(campus.location);
  };

  const handleSaveEditCampus = (id: string) => {
    if (!editCampusName.trim()) return;
    updateCampus(id, {
      name: editCampusName.trim(),
      code: editCampusCode.trim() || 'AC-01',
      location: editCampusLocation.trim() || 'Academy Wing',
    });
    setEditingCampusId(null);
  };

  const handleConfirmDeleteTopic = () => {
    if (!pendingDeleteTopic) return;
    const fallback = topics.find((t) => t.id !== pendingDeleteTopic.id)?.id;
    deleteTopic(pendingDeleteTopic.id, fallback);
    setPendingDeleteTopic(null);
  };

  const handleConfirmDeleteCampus = () => {
    if (!pendingDeleteCampus) return;
    const fallback = campuses.find((c) => c.id !== pendingDeleteCampus.id)?.id;
    deleteCampus(pendingDeleteCampus.id, fallback);
    setPendingDeleteCampus(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
          Topics & Campuses Management
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Add, rename, or remove content topics and academy campuses used across the planner.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        {/* Topics Manager */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Tag className="w-4.5 h-4.5 text-emerald-800" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Content Topics
              </h3>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {topics.length} topics
            </span>
          </div>

          {/* Add Topic Form */}
          <form
            onSubmit={handleAddTopic}
            className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="New topic name (e.g. Sports Gala)"
              aria-label="New topic name"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
            />
            <input
              type="text"
              value={newTopicCategory}
              onChange={(e) => setNewTopicCategory(e.target.value)}
              placeholder="Category"
              aria-label="New topic category"
              className="sm:w-36 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors min-h-[40px] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Topic</span>
            </button>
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

                return (
                  <div
                    key={topic.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    {isEditing ? (
                      <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
                        <div className="flex items-center gap-1 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleSaveEditTopic(topic.id)}
                            aria-label="Save topic"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800"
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
                    ) : (
                      <>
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

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditTopic(topic)}
                            aria-label={`Edit topic ${topic.name}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-900 hover:bg-emerald-50 transition-colors"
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
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Building2 className="w-4.5 h-4.5 text-emerald-800" aria-hidden="true" />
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
                value={newCampusName}
                onChange={(e) => setNewCampusName(e.target.value)}
                placeholder="Campus name (e.g. Junior Wing)"
                aria-label="New campus name"
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
              />
              <input
                type="text"
                value={newCampusCode}
                onChange={(e) => setNewCampusCode(e.target.value)}
                placeholder="Code (e.g. JW-06)"
                aria-label="New campus code"
                className="sm:w-32 px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newCampusLocation}
                onChange={(e) => setNewCampusLocation(e.target.value)}
                placeholder="Building / Location note"
                aria-label="New campus location"
                className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors min-h-[40px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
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
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editCampusLocation}
                            onChange={(e) => setEditCampusLocation(e.target.value)}
                            aria-label="Edit campus location"
                            className="flex-1 px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg min-h-[38px] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEditCampus(campus.id)}
                            aria-label="Save campus"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-900 text-white hover:bg-emerald-800 shrink-0"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCampusId(null)}
                            aria-label="Cancel editing campus"
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 shrink-0"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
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

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditCampus(campus)}
                            aria-label={`Edit campus ${campus.name}`}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-900 hover:bg-emerald-50 transition-colors"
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
      </div>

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
