import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_CAMPUSES, DEFAULT_POSTS, DEFAULT_TOPICS } from '../data/sampleData';
import { Campus, ContentPost, PostStatus, Topic } from '../types/planner';
import { TODAY_ISO } from '../utils/dateUtils';

const STORAGE_KEY = 'almiftah_social_planner_v1';

interface StoredState {
  posts: ContentPost[];
  campuses: Campus[];
  topics: Topic[];
}

interface PlannerContextValue {
  posts: ContentPost[];
  campuses: Campus[];
  topics: Topic[];
  campusMap: Map<string, Campus>;
  topicMap: Map<string, Topic>;
  addPost: (data: Omit<ContentPost, 'id' | 'createdAt' | 'updatedAt'>) => ContentPost;
  updatePost: (id: string, updates: Partial<Omit<ContentPost, 'id' | 'createdAt'>>) => void;
  deletePost: (id: string) => void;
  addCampus: (data: Omit<Campus, 'id'>) => Campus;
  updateCampus: (id: string, updates: Partial<Omit<Campus, 'id'>>) => void;
  deleteCampus: (id: string, fallbackCampusId?: string) => void;
  addTopic: (data: Omit<Topic, 'id'>) => Topic;
  updateTopic: (id: string, updates: Partial<Omit<Topic, 'id'>>) => void;
  deleteTopic: (id: string, fallbackTopicId?: string) => void;
  resetSampleData: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (
        Array.isArray(parsed.posts) &&
        Array.isArray(parsed.campuses) &&
        Array.isArray(parsed.topics)
      ) {
        return {
          posts: parsed.posts,
          campuses: parsed.campuses,
          topics: parsed.topics,
        };
      }
    }
  } catch {
    // Fallback to defaults if storage is unavailable or corrupted
  }
  return {
    posts: DEFAULT_POSTS,
    campuses: DEFAULT_CAMPUSES,
    topics: DEFAULT_TOPICS,
  };
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);
  const [posts, setPosts] = useState<ContentPost[]>(initial.posts);
  const [campuses, setCampuses] = useState<Campus[]>(initial.campuses);
  const [topics, setTopics] = useState<Topic[]>(initial.topics);

  useEffect(() => {
    try {
      const payload: StoredState = { posts, campuses, topics };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [posts, campuses, topics]);

  const campusMap = useMemo(() => {
    const map = new Map<string, Campus>();
    campuses.forEach((c) => map.set(c.id, c));
    return map;
  }, [campuses]);

  const topicMap = useMemo(() => {
    const map = new Map<string, Topic>();
    topics.forEach((t) => map.set(t.id, t));
    return map;
  }, [topics]);

  const addPost = (data: Omit<ContentPost, 'id' | 'createdAt' | 'updatedAt'>): ContentPost => {
    const now = new Date().toISOString();
    const newPost: ContentPost = {
      ...data,
      id: generateId('post'),
      actualPostingDate:
        data.status === PostStatus.PostDone && !data.actualPostingDate
          ? data.plannedDate || TODAY_ISO
          : data.actualPostingDate,
      createdAt: now,
      updatedAt: now,
    };
    setPosts((prev) => [newPost, ...prev]);
    return newPost;
  };

  const updatePost = (id: string, updates: Partial<Omit<ContentPost, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== id) return post;
        let nextActualDate =
          updates.actualPostingDate !== undefined ? updates.actualPostingDate : post.actualPostingDate;

        // If transitioning into Post Done without an actual date, default to planned date or today
        if (
          updates.status === PostStatus.PostDone &&
          post.status !== PostStatus.PostDone &&
          !nextActualDate
        ) {
          nextActualDate = updates.plannedDate || post.plannedDate || TODAY_ISO;
        }

        return {
          ...post,
          ...updates,
          actualPostingDate: nextActualDate,
          updatedAt: now,
        };
      })
    );
  };

  const deletePost = (id: string) => {
    setPosts((prev) => prev.filter((post) => post.id !== id));
  };

  const addCampus = (data: Omit<Campus, 'id'>): Campus => {
    const newCampus: Campus = {
      ...data,
      id: generateId('campus'),
    };
    setCampuses((prev) => [...prev, newCampus]);
    return newCampus;
  };

  const updateCampus = (id: string, updates: Partial<Omit<Campus, 'id'>>) => {
    setCampuses((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  };

  const deleteCampus = (id: string, fallbackCampusId?: string) => {
    setCampuses((prev) => prev.filter((c) => c.id !== id));
    if (fallbackCampusId) {
      setPosts((prev) =>
        prev.map((p) => (p.campusId === id ? { ...p, campusId: fallbackCampusId } : p))
      );
    } else {
      setPosts((prev) => prev.filter((p) => p.campusId !== id));
    }
  };

  const addTopic = (data: Omit<Topic, 'id'>): Topic => {
    const newTopic: Topic = {
      ...data,
      id: generateId('topic'),
    };
    setTopics((prev) => [...prev, newTopic]);
    return newTopic;
  };

  const updateTopic = (id: string, updates: Partial<Omit<Topic, 'id'>>) => {
    setTopics((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
  };

  const deleteTopic = (id: string, fallbackTopicId?: string) => {
    setTopics((prev) => prev.filter((t) => t.id !== id));
    if (fallbackTopicId) {
      setPosts((prev) =>
        prev.map((p) => (p.topicId === id ? { ...p, topicId: fallbackTopicId } : p))
      );
    } else {
      setPosts((prev) => prev.filter((p) => p.topicId !== id));
    }
  };

  const resetSampleData = () => {
    setPosts(DEFAULT_POSTS);
    setCampuses(DEFAULT_CAMPUSES);
    setTopics(DEFAULT_TOPICS);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <PlannerContext.Provider
      value={{
        posts,
        campuses,
        topics,
        campusMap,
        topicMap,
        addPost,
        updatePost,
        deletePost,
        addCampus,
        updateCampus,
        deleteCampus,
        addTopic,
        updateTopic,
        deleteTopic,
        resetSampleData,
      }}
    >
      {children}
    </PlannerContext.Provider>
  );
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) {
    throw new Error('usePlanner must be used within a PlannerProvider');
  }
  return ctx;
}
