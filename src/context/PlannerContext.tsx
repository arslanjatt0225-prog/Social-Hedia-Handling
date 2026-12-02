import confetti from 'canvas-confetti';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes,
} from 'firebase/storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  buildStarterSchedulePosts,
  createDefaultSettings,
  getInitialPublicBranding,
  savePublicBrandingCache,
  STARTER_CAMPUSES,
  STARTER_TOPICS,
} from '../data/defaultConfig';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  storage,
  testConnection,
} from '../firebase';
import {
  Campus,
  ContentPost,
  DailyTrackingRecord,
  DailyTrackingStatus,
  PostStatus,
  PublicBrandingCache,
  Topic,
  WorkspaceSettings,
} from '../types/planner';
import { ADMIN_EMAIL, isAuthorizedAdminEmail } from '../utils/authConfig';
import { getTodayISO } from '../utils/dateUtils';
import {
  calculatePostCompletionPoints,
  computeRewardsSummary,
  RewardsSummary,
} from '../utils/rewardsEngine';

export interface ToastNotification {
  id: number;
  type: 'success' | 'error' | 'celebrate';
  title: string;
  message?: string;
}

interface PlannerContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  needsVerification: boolean;
  loadingData: boolean;
  publicBranding: PublicBrandingCache;
  settings: WorkspaceSettings;
  posts: ContentPost[];
  dailyTracking: DailyTrackingRecord[];
  campuses: Campus[];
  topics: Topic[];
  campusMap: Map<string, Campus>;
  topicMap: Map<string, Topic>;
  rewards: RewardsSummary;
  toast: ToastNotification | null;
  dismissToast: () => void;
  showToast: (toast: Omit<ToastNotification, 'id'>) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  signOutUser: () => Promise<void>;
  addPost: (
    data: Omit<
      ContentPost,
      'id' | 'ownerId' | 'pointsAwarded' | 'onTimeBonusAwarded' | 'completedAtIso'
    >
  ) => Promise<void>;
  updatePost: (
    id: string,
    updates: Partial<
      Omit<ContentPost, 'id' | 'ownerId' | 'pointsAwarded' | 'onTimeBonusAwarded' | 'completedAtIso'>
    >
  ) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  uploadPostAttachment: (
    file: File
  ) => Promise<{ attachmentUrl: string; attachmentStoragePath: string; attachmentName: string }>;
  removeStorageFile: (storagePath: string) => Promise<void>;
  addTrackingRecord: (data: Omit<DailyTrackingRecord, 'id' | 'ownerId'>) => Promise<void>;
  updateTrackingRecord: (
    id: string,
    updates: Partial<Omit<DailyTrackingRecord, 'id' | 'ownerId'>>
  ) => Promise<void>;
  deleteTrackingRecord: (id: string) => Promise<void>;
  addCampus: (data: Omit<Campus, 'id' | 'ownerId'>) => Promise<Campus>;
  updateCampus: (id: string, updates: Partial<Omit<Campus, 'id' | 'ownerId'>>) => Promise<void>;
  deleteCampus: (id: string, fallbackCampusId?: string) => Promise<void>;
  addTopic: (data: Omit<Topic, 'id' | 'ownerId'>) => Promise<Topic>;
  updateTopic: (id: string, updates: Partial<Omit<Topic, 'id' | 'ownerId'>>) => Promise<void>;
  deleteTopic: (id: string, fallbackTopicId?: string) => Promise<void>;
  saveWorkspaceSettings: (
    updates: Partial<Omit<WorkspaceSettings, 'ownerId' | 'seededDefaults'>>
  ) => Promise<void>;
  uploadAcademyLogo: (file: File) => Promise<{ logoUrl: string; logoStoragePath: string }>;
  removeAcademyLogo: () => Promise<void>;
  seedStarterPosts: () => Promise<void>;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

function fireTastefulConfetti() {
  try {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    confetti({
      particleCount: 55,
      spread: 62,
      origin: { y: 0.72 },
      colors: ['#047857', '#0D9488', '#F59E0B', '#3B82F6', '#8B5CF6'],
    });
  } catch {
    // Ignore confetti errors
  }
}

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [publicBranding, setPublicBranding] = useState<PublicBrandingCache>(() =>
    getInitialPublicBranding()
  );
  const [settings, setSettings] = useState<WorkspaceSettings>(() =>
    createDefaultSettings('guest')
  );
  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [dailyTracking, setDailyTracking] = useState<DailyTrackingRecord[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((next: Omit<ToastNotification, 'id'>) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ ...next, id });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  useEffect(() => {
    void testConnection();

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setNeedsVerification(false);
        setPosts([]);
        setDailyTracking([]);
        setCampuses([]);
        setTopics([]);
        setLoadingData(false);
        setAuthReady(true);
        return;
      }

      if (!isAuthorizedAdminEmail(firebaseUser.email)) {
        await signOut(auth);
        setUser(null);
        setNeedsVerification(false);
        setAuthError(
          `Access denied: Only the authorized administrator (${ADMIN_EMAIL}) can access this workspace.`
        );
        setLoadingData(false);
        setAuthReady(true);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setUser(null);
        setNeedsVerification(true);
        setAuthError(
          'Your admin email is not verified yet. Please verify your email address and sign in again.'
        );
        setLoadingData(false);
        setAuthReady(true);
        return;
      }

      setNeedsVerification(false);
      setAuthError(null);
      setUser(firebaseUser);
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const ensureUserInitialized = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const userRef = doc(db, 'users', uid);
    const settingsRef = doc(db, 'users', uid, 'settings', 'workspace');

    const safeName = (firebaseUser.displayName || 'Academy Admin').trim().slice(0, 100);
    const safeEmail = (firebaseUser.email || ADMIN_EMAIL).trim().slice(0, 160);

    try {
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid,
          displayName: safeName,
          email: safeEmail,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        const defaults = createDefaultSettings(uid);
        await setDoc(settingsRef, {
          ...defaults,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const batch = writeBatch(db);
        STARTER_CAMPUSES.forEach((c) => {
          const refDoc = doc(db, 'users', uid, 'campuses', c.id);
          batch.set(refDoc, {
            ownerId: uid,
            name: c.name,
            code: c.code,
            location: c.location,
            color: c.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        STARTER_TOPICS.forEach((t) => {
          const refDoc = doc(db, 'users', uid, 'topics', t.id);
          batch.set(refDoc, {
            ownerId: uid,
            name: t.name,
            category: t.category,
            color: t.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    let cancelled = false;
    setLoadingData(true);

    const uid = user.uid;
    let unsubSettings: (() => void) | null = null;
    let unsubCampuses: (() => void) | null = null;
    let unsubTopics: (() => void) | null = null;
    let unsubPosts: (() => void) | null = null;
    let unsubTracking: (() => void) | null = null;

    const loadedFlags = {
      settings: false,
      campuses: false,
      topics: false,
      posts: false,
      tracking: false,
    };

    const markLoaded = (key: keyof typeof loadedFlags) => {
      loadedFlags[key] = true;
      if (
        !cancelled &&
        loadedFlags.settings &&
        loadedFlags.campuses &&
        loadedFlags.topics &&
        loadedFlags.posts &&
        loadedFlags.tracking
      ) {
        setLoadingData(false);
      }
    };

    ensureUserInitialized(user)
      .then(() => {
        if (cancelled) return;

        const settingsPath = `users/${uid}/settings`;
        unsubSettings = onSnapshot(
          query(collection(db, settingsPath), where('ownerId', '==', uid)),
          (snap) => {
            const wsDoc = snap.docs.find((d) => d.id === 'workspace') ?? snap.docs[0];
            if (wsDoc) {
              const data = wsDoc.data() as WorkspaceSettings;
              setSettings(data);
              savePublicBrandingCache(data);
              setPublicBranding({
                academyName: data.academyName,
                tagline: data.tagline,
                logoUrl: data.logoUrl,
                logoShape: data.logoShape,
                themePalette: data.themePalette,
              });
            }
            markLoaded('settings');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, settingsPath)
        );

        const campusesPath = `users/${uid}/campuses`;
        unsubCampuses = onSnapshot(
          query(collection(db, campusesPath), where('ownerId', '==', uid)),
          (snap) => {
            const list: Campus[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: String(data.ownerId || uid),
                name: String(data.name || ''),
                code: String(data.code || ''),
                location: String(data.location || ''),
                color: data.color || 'emerald',
              };
            });
            list.sort((a, b) => a.name.localeCompare(b.name));
            setCampuses(list);
            markLoaded('campuses');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, campusesPath)
        );

        const topicsPath = `users/${uid}/topics`;
        unsubTopics = onSnapshot(
          query(collection(db, topicsPath), where('ownerId', '==', uid)),
          (snap) => {
            const list: Topic[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: String(data.ownerId || uid),
                name: String(data.name || ''),
                category: String(data.category || 'General'),
                color: data.color || 'teal',
              };
            });
            list.sort((a, b) => a.name.localeCompare(b.name));
            setTopics(list);
            markLoaded('topics');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, topicsPath)
        );

        const postsPath = `users/${uid}/posts`;
        unsubPosts = onSnapshot(
          query(collection(db, postsPath), where('ownerId', '==', uid)),
          (snap) => {
            const list: ContentPost[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: String(data.ownerId || uid),
                topicId: String(data.topicId || ''),
                campusId: String(data.campusId || ''),
                postType: data.postType,
                plannedDate: String(data.plannedDate || ''),
                status: data.status as PostStatus,
                captionNotes: String(data.captionNotes || ''),
                actualPostingDate: String(data.actualPostingDate || ''),
                attachmentUrl: String(data.attachmentUrl || ''),
                attachmentStoragePath: String(data.attachmentStoragePath || ''),
                attachmentName: String(data.attachmentName || ''),
                pointsAwarded: Number(data.pointsAwarded || 0),
                onTimeBonusAwarded: Boolean(data.onTimeBonusAwarded),
                completedAtIso: String(data.completedAtIso || ''),
              };
            });
            list.sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
            setPosts(list);
            markLoaded('posts');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, postsPath)
        );

        const trackingPath = `users/${uid}/dailyTracking`;
        unsubTracking = onSnapshot(
          query(collection(db, trackingPath), where('ownerId', '==', uid)),
          (snap) => {
            const list: DailyTrackingRecord[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: String(data.ownerId || uid),
                date: String(data.date || ''),
                postId: String(data.postId || ''),
                plannedPostTitle: String(data.plannedPostTitle || ''),
                campusId: String(data.campusId || ''),
                trackingStatus: data.trackingStatus as DailyTrackingStatus,
                plannedTime: String(data.plannedTime || ''),
                actualTime: String(data.actualTime || ''),
                reason: data.reason || '',
                customReason: String(data.customReason || ''),
                notes: String(data.notes || ''),
              };
            });
            list.sort((a, b) => b.date.localeCompare(a.date));
            setDailyTracking(list);
            markLoaded('tracking');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, trackingPath)
        );
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) {
          setLoadingData(false);
          showToast({
            type: 'error',
            title: 'Connection Error',
            message: 'Unable to sync with Cloud Firestore. Please reload.',
          });
        }
      });

    return () => {
      cancelled = true;
      unsubSettings?.();
      unsubCampuses?.();
      unsubTopics?.();
      unsubPosts?.();
      unsubTracking?.();
    };
  }, [authReady, user, ensureUserInitialized, showToast]);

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

  const rewards = useMemo(
    () => computeRewardsSummary(posts, settings.rewardConfig),
    [posts, settings.rewardConfig]
  );

  const signInWithGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    setNeedsVerification(false);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdminEmail(cred.user.email)) {
        await signOut(auth);
        setAuthError(
          `Access denied: Only the authorized administrator (${ADMIN_EMAIL}) can sign in.`
        );
        return;
      }
      showToast({
        type: 'success',
        title: 'Welcome back, Admin',
        message: 'Al Miftah Academy planner synced with Cloud Firestore.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setAuthError(
        msg.includes('popup-closed-by-user')
          ? 'Sign-in popup was closed before completing login.'
          : msg
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    setNeedsVerification(false);
    const trimmedEmail = email.trim();

    if (!isAuthorizedAdminEmail(trimmedEmail)) {
      setAuthLoading(false);
      setAuthError(
        `Access denied: Only the authorized administrator (${ADMIN_EMAIL}) is permitted.`
      );
      return;
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      if (!cred.user.emailVerified) {
        setNeedsVerification(true);
        setAuthError(
          'Email verification required before accessing Firestore. Use the button below to send a verification email.'
        );
        return;
      }
      showToast({
        type: 'success',
        title: 'Signed in as Administrator',
        message: 'Your academy workspace is synced with Cloud Firestore.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
        setAuthError('Invalid admin email or password. Please check your credentials.');
      } else if (msg.includes('auth/operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-in is not enabled in Firebase Console yet. Use Google Sign-In or enable Email/Password under Authentication > Sign-in method.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      showToast({
        type: 'success',
        title: 'Verification email sent',
        message: `Check ${auth.currentUser.email} and reload after verifying.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to send verification email',
        message: err instanceof Error ? err.message : 'Please try again shortly.',
      });
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      showToast({
        type: 'success',
        title: 'Signed out securely',
        message: 'All academy records remain safely saved in Firestore.',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Sign-out failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const maybeCelebrateCompletion = useCallback(
    (
      simulatedNextPosts: ContentPost[],
      pointsEarned: number,
      onTimeBonus: boolean
    ) => {
      const prevRewards = rewards;
      const nextRewards = computeRewardsSummary(simulatedNextPosts, settings.rewardConfig);

      const newlyUnlocked = nextRewards.badges.filter(
        (b, idx) => b.unlocked && !prevRewards.badges[idx]?.unlocked
      );
      const leveledUp = nextRewards.level.level > prevRewards.level.level;

      if (newlyUnlocked.length > 0 || leveledUp) {
        fireTastefulConfetti();
        const highlight =
          newlyUnlocked[0]?.title ||
          `Level ${nextRewards.level.level}: ${nextRewards.level.title}`;
        showToast({
          type: 'celebrate',
          title: `Milestone Reached: ${highlight}!`,
          message: `+${pointsEarned} pts earned${onTimeBonus ? ' (includes on-time bonus)' : ''}.`,
        });
      } else {
        showToast({
          type: 'celebrate',
          title: `Post Completed! +${pointsEarned} pts`,
          message: onTimeBonus
            ? 'Completed on time — bonus points awarded!'
            : 'Keep up the steady momentum across your campuses.',
        });
      }
    },
    [rewards, settings.rewardConfig, showToast]
  );

  const removeStorageFile = async (storagePath: string) => {
    if (!storagePath) return;
    try {
      await deleteObject(ref(storage, storagePath));
    } catch {
      // Ignore missing objects
    }
  };

  const uploadPostAttachment = async (file: File) => {
    if (!user) throw new Error('Must be signed in');
    if (!file.type.startsWith('image/')) {
      throw new Error('Attachment must be a valid image (PNG, JPG, WebP, or GIF).');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Creative attachment must be under 5 MB.');
    }
    const uid = user.uid;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
    const storagePath = `attachments/${uid}/post_${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, file, { contentType: file.type });
    const attachmentUrl = await getDownloadURL(storageRef);
    return {
      attachmentUrl,
      attachmentStoragePath: storagePath,
      attachmentName: file.name.slice(0, 160),
    };
  };

  const addPost: PlannerContextValue['addPost'] = async (data) => {
    if (!user) return;
    const uid = user.uid;
    const newRef = doc(collection(db, 'users', uid, 'posts'));

    const isDone = data.status === PostStatus.PostDone;
    const effectiveActual = isDone
      ? data.actualPostingDate || data.plannedDate || getTodayISO()
      : data.actualPostingDate;

    const rewardResult = isDone
      ? calculatePostCompletionPoints(data.plannedDate, effectiveActual, settings.rewardConfig)
      : { pointsAwarded: 0, onTimeBonusAwarded: false };

    const completedAtIso = isDone ? new Date().toISOString() : '';

    const payload = {
      ownerId: uid,
      topicId: data.topicId,
      campusId: data.campusId,
      postType: data.postType,
      plannedDate: data.plannedDate,
      status: data.status,
      captionNotes: data.captionNotes.trim().slice(0, 2000),
      actualPostingDate: effectiveActual,
      attachmentUrl: data.attachmentUrl || '',
      attachmentStoragePath: data.attachmentStoragePath || '',
      attachmentName: (data.attachmentName || '').slice(0, 160),
      pointsAwarded: Math.min(1000, Math.max(0, Math.round(rewardResult.pointsAwarded))),
      onTimeBonusAwarded: rewardResult.onTimeBonusAwarded,
      completedAtIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(newRef, payload);
      if (isDone) {
        const simulated = [...posts, { id: newRef.id, ...payload } as ContentPost];
        maybeCelebrateCompletion(simulated, payload.pointsAwarded, payload.onTimeBonusAwarded);
      } else {
        showToast({
          type: 'success',
          title: 'Post saved to planner',
          message: `Scheduled for ${data.plannedDate}.`,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/posts/${newRef.id}`);
    }
  };

  const updatePost: PlannerContextValue['updatePost'] = async (id, updates) => {
    if (!user) return;
    const uid = user.uid;
    const existingPost = posts.find((p) => p.id === id);
    if (!existingPost) return;

    const nextStatus = updates.status ?? existingPost.status;
    const nextPlannedDate = updates.plannedDate ?? existingPost.plannedDate;
    let nextActualDate =
      updates.actualPostingDate !== undefined
        ? updates.actualPostingDate
        : existingPost.actualPostingDate;

    let pointsAwarded = existingPost.pointsAwarded;
    let onTimeBonusAwarded = existingPost.onTimeBonusAwarded;
    let completedAtIso = existingPost.completedAtIso;

    const transitionedToDone =
      nextStatus === PostStatus.PostDone && existingPost.status !== PostStatus.PostDone;
    const transitionedOutOfDone =
      nextStatus !== PostStatus.PostDone && existingPost.status === PostStatus.PostDone;

    if (transitionedToDone) {
      if (!nextActualDate) {
        nextActualDate = nextPlannedDate || getTodayISO();
      }
      const calc = calculatePostCompletionPoints(
        nextPlannedDate,
        nextActualDate,
        settings.rewardConfig
      );
      pointsAwarded = Math.min(1000, Math.max(0, Math.round(calc.pointsAwarded)));
      onTimeBonusAwarded = calc.onTimeBonusAwarded;
      completedAtIso = new Date().toISOString();
    } else if (transitionedOutOfDone) {
      pointsAwarded = 0;
      onTimeBonusAwarded = false;
      completedAtIso = '';
    }

    const postRef = doc(db, 'users', uid, 'posts', id);
    const updatePayload: Record<string, unknown> = {
      status: nextStatus,
      actualPostingDate: nextActualDate,
      pointsAwarded,
      onTimeBonusAwarded,
      completedAtIso,
      updatedAt: serverTimestamp(),
    };

    if (updates.topicId !== undefined) updatePayload.topicId = updates.topicId;
    if (updates.campusId !== undefined) updatePayload.campusId = updates.campusId;
    if (updates.postType !== undefined) updatePayload.postType = updates.postType;
    if (updates.plannedDate !== undefined) updatePayload.plannedDate = updates.plannedDate;
    if (updates.captionNotes !== undefined) {
      updatePayload.captionNotes = updates.captionNotes.trim().slice(0, 2000);
    }
    if (updates.attachmentUrl !== undefined) updatePayload.attachmentUrl = updates.attachmentUrl;
    if (updates.attachmentStoragePath !== undefined) {
      updatePayload.attachmentStoragePath = updates.attachmentStoragePath;
    }
    if (updates.attachmentName !== undefined) {
      updatePayload.attachmentName = updates.attachmentName.slice(0, 160);
    }

    try {
      await updateDoc(postRef, updatePayload);
      if (transitionedToDone) {
        const simulated = posts.map((p) =>
          p.id === id
            ? {
                ...p,
                ...updates,
                status: nextStatus,
                actualPostingDate: nextActualDate,
                pointsAwarded,
                onTimeBonusAwarded,
                completedAtIso,
              }
            : p
        );
        maybeCelebrateCompletion(simulated, pointsAwarded, onTimeBonusAwarded);
      } else if (transitionedOutOfDone) {
        showToast({
          type: 'success',
          title: 'Status updated',
          message: 'Points and achievements updated automatically.',
        });
      } else {
        showToast({ type: 'success', title: 'Changes saved' });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/posts/${id}`);
    }
  };

  const deletePost: PlannerContextValue['deletePost'] = async (id) => {
    if (!user) return;
    const uid = user.uid;
    const target = posts.find((p) => p.id === id);
    try {
      if (target?.attachmentStoragePath) {
        await removeStorageFile(target.attachmentStoragePath);
      }
      await deleteDoc(doc(db, 'users', uid, 'posts', id));
      showToast({
        type: 'success',
        title: 'Post deleted',
        message:
          target?.status === PostStatus.PostDone
            ? 'Points and achievements were recalculated.'
            : undefined,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/posts/${id}`);
    }
  };

  const addTrackingRecord: PlannerContextValue['addTrackingRecord'] = async (data) => {
    if (!user) return;
    const uid = user.uid;
    const newRef = doc(collection(db, 'users', uid, 'dailyTracking'));
    const payload = {
      ownerId: uid,
      date: data.date,
      postId: data.postId || '',
      plannedPostTitle: data.plannedPostTitle.trim().slice(0, 160),
      campusId: data.campusId || '',
      trackingStatus: data.trackingStatus,
      plannedTime: data.plannedTime || '',
      actualTime: data.actualTime || '',
      reason: data.trackingStatus === DailyTrackingStatus.NotPosted ? data.reason : '',
      customReason:
        data.trackingStatus === DailyTrackingStatus.NotPosted && data.reason === 'Other'
          ? data.customReason.trim().slice(0, 200)
          : '',
      notes: data.notes.trim().slice(0, 1500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(newRef, payload);
      showToast({
        type: 'success',
        title: 'Daily tracking saved',
        message: `Logged "${payload.plannedPostTitle}" for ${payload.date}.`,
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `users/${uid}/dailyTracking/${newRef.id}`
      );
    }
  };

  const updateTrackingRecord: PlannerContextValue['updateTrackingRecord'] = async (
    id,
    updates
  ) => {
    if (!user) return;
    const uid = user.uid;
    const existingRec = dailyTracking.find((r) => r.id === id);
    if (!existingRec) return;

    const merged = { ...existingRec, ...updates };
    const cleanReason =
      merged.trackingStatus === DailyTrackingStatus.NotPosted ? merged.reason : '';
    const cleanCustomReason =
      merged.trackingStatus === DailyTrackingStatus.NotPosted && cleanReason === 'Other'
        ? merged.customReason.trim().slice(0, 200)
        : '';

    const payload = {
      date: merged.date,
      postId: merged.postId || '',
      plannedPostTitle: merged.plannedPostTitle.trim().slice(0, 160),
      campusId: merged.campusId || '',
      trackingStatus: merged.trackingStatus,
      plannedTime: merged.plannedTime || '',
      actualTime: merged.actualTime || '',
      reason: cleanReason,
      customReason: cleanCustomReason,
      notes: merged.notes.trim().slice(0, 1500),
      updatedAt: serverTimestamp(),
    };

    try {
      await updateDoc(doc(db, 'users', uid, 'dailyTracking', id), payload);
      showToast({ type: 'success', title: 'Tracking record updated' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/dailyTracking/${id}`);
    }
  };

  const deleteTrackingRecord: PlannerContextValue['deleteTrackingRecord'] = async (id) => {
    if (!user) return;
    const uid = user.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'dailyTracking', id));
      showToast({ type: 'success', title: 'Tracking record deleted' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/dailyTracking/${id}`);
    }
  };

  const addCampus: PlannerContextValue['addCampus'] = async (data) => {
    if (!user) throw new Error('Must be signed in');
    const uid = user.uid;
    const newRef = doc(collection(db, 'users', uid, 'campuses'));
    const clean = {
      ownerId: uid,
      name: data.name.trim().slice(0, 80),
      code: data.code.trim().slice(0, 20),
      location: data.location.trim().slice(0, 120),
      color: data.color,
    };
    try {
      await setDoc(newRef, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast({ type: 'success', title: `Campus "${clean.name}" added` });
      return { id: newRef.id, ...clean };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/campuses/${newRef.id}`);
    }
  };

  const updateCampus: PlannerContextValue['updateCampus'] = async (id, updates) => {
    if (!user) return;
    const uid = user.uid;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
    if (updates.code !== undefined) payload.code = updates.code.trim().slice(0, 20);
    if (updates.location !== undefined) payload.location = updates.location.trim().slice(0, 120);
    if (updates.color !== undefined) payload.color = updates.color;

    try {
      await updateDoc(doc(db, 'users', uid, 'campuses', id), payload);
      showToast({ type: 'success', title: 'Campus updated' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/campuses/${id}`);
    }
  };

  const deleteCampus: PlannerContextValue['deleteCampus'] = async (id, fallbackCampusId) => {
    if (!user) return;
    const uid = user.uid;
    const linked = posts.filter((p) => p.campusId === id);

    try {
      const batch = writeBatch(db);
      linked.forEach((p) => {
        const postRef = doc(db, 'users', uid, 'posts', p.id);
        if (fallbackCampusId) {
          batch.update(postRef, {
            campusId: fallbackCampusId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.delete(postRef);
        }
      });
      batch.delete(doc(db, 'users', uid, 'campuses', id));
      await batch.commit();
      showToast({ type: 'success', title: 'Campus removed' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/campuses/${id}`);
    }
  };

  const addTopic: PlannerContextValue['addTopic'] = async (data) => {
    if (!user) throw new Error('Must be signed in');
    const uid = user.uid;
    const newRef = doc(collection(db, 'users', uid, 'topics'));
    const clean = {
      ownerId: uid,
      name: data.name.trim().slice(0, 80),
      category: data.category.trim().slice(0, 50) || 'General',
      color: data.color,
    };
    try {
      await setDoc(newRef, {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast({ type: 'success', title: `Topic "${clean.name}" added` });
      return { id: newRef.id, ...clean };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/topics/${newRef.id}`);
    }
  };

  const updateTopic: PlannerContextValue['updateTopic'] = async (id, updates) => {
    if (!user) return;
    const uid = user.uid;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
    if (updates.category !== undefined) {
      payload.category = updates.category.trim().slice(0, 50) || 'General';
    }
    if (updates.color !== undefined) payload.color = updates.color;

    try {
      await updateDoc(doc(db, 'users', uid, 'topics', id), payload);
      showToast({ type: 'success', title: 'Topic updated' });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/topics/${id}`);
    }
  };

  const deleteTopic: PlannerContextValue['deleteTopic'] = async (id, fallbackTopicId) => {
    if (!user) return;
    const uid = user.uid;
    const linked = posts.filter((p) => p.topicId === id);

    try {
      const batch = writeBatch(db);
      linked.forEach((p) => {
        const postRef = doc(db, 'users', uid, 'posts', p.id);
        if (fallbackTopicId) {
          batch.update(postRef, {
            topicId: fallbackTopicId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.delete(postRef);
        }
      });
      batch.delete(doc(db, 'users', uid, 'topics', id));
      await batch.commit();
      showToast({ type: 'success', title: 'Topic removed' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${uid}/topics/${id}`);
    }
  };

  const saveWorkspaceSettings: PlannerContextValue['saveWorkspaceSettings'] = async (
    updates
  ) => {
    if (!user) return;
    const uid = user.uid;
    const merged: WorkspaceSettings = {
      ...settings,
      ...updates,
      ownerId: uid,
      academyName:
        (updates.academyName ?? settings.academyName).trim().slice(0, 100) || 'Al Miftah Academy',
      tagline: (updates.tagline ?? settings.tagline).trim().slice(0, 160),
      statusLabels: {
        Planned:
          (updates.statusLabels?.Planned ?? settings.statusLabels.Planned).trim().slice(0, 40) ||
          'Planned',
        PostDone:
          (updates.statusLabels?.PostDone ?? settings.statusLabels.PostDone).trim().slice(0, 40) ||
          'Post Done',
        NotProper:
          (updates.statusLabels?.NotProper ?? settings.statusLabels.NotProper).trim().slice(0, 40) ||
          'Not Proper',
      },
      rewardConfig: {
        pointsPerCompletion: Math.min(
          500,
          Math.max(
            1,
            Math.round(
              updates.rewardConfig?.pointsPerCompletion ?? settings.rewardConfig.pointsPerCompletion
            )
          )
        ),
        onTimeBonus: Math.min(
          500,
          Math.max(0, Math.round(updates.rewardConfig?.onTimeBonus ?? settings.rewardConfig.onTimeBonus))
        ),
        streakBonusThreshold: Math.min(
          30,
          Math.max(
            1,
            Math.round(
              updates.rewardConfig?.streakBonusThreshold ??
                settings.rewardConfig.streakBonusThreshold
            )
          )
        ),
        dailyTarget: Math.min(
          20,
          Math.max(1, Math.round(updates.rewardConfig?.dailyTarget ?? settings.rewardConfig.dailyTarget))
        ),
        weeklyTarget: Math.min(
          50,
          Math.max(
            1,
            Math.round(updates.rewardConfig?.weeklyTarget ?? settings.rewardConfig.weeklyTarget)
          )
        ),
      },
    };

    try {
      await updateDoc(doc(db, 'users', uid, 'settings', 'workspace'), {
        academyName: merged.academyName,
        tagline: merged.tagline,
        logoUrl: merged.logoUrl,
        logoStoragePath: merged.logoStoragePath,
        logoShape: merged.logoShape,
        themePalette: merged.themePalette,
        surfaceStyle: merged.surfaceStyle,
        statusLabels: merged.statusLabels,
        rewardConfig: merged.rewardConfig,
        seededDefaults: merged.seededDefaults,
        updatedAt: serverTimestamp(),
      });
      savePublicBrandingCache(merged);
      showToast({
        type: 'success',
        title: 'Settings saved',
        message: 'Logo, theme, and workspace rules updated across all views.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/settings/workspace`);
    }
  };

  const uploadAcademyLogo: PlannerContextValue['uploadAcademyLogo'] = async (file) => {
    if (!user) throw new Error('Must be signed in to upload logo');
    if (!file.type.startsWith('image/')) {
      throw new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).');
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Logo image must be under 2 MB.');
    }

    const uid = user.uid;
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
    const storagePath = `logos/${uid}/logo_${Date.now()}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, file, { contentType: file.type });
    const downloadUrl = await getDownloadURL(storageRef);

    if (settings.logoStoragePath && settings.logoStoragePath !== storagePath) {
      await removeStorageFile(settings.logoStoragePath);
    }

    return { logoUrl: downloadUrl, logoStoragePath: storagePath };
  };

  const removeAcademyLogo = async () => {
    if (!user) return;
    if (settings.logoStoragePath) {
      await removeStorageFile(settings.logoStoragePath);
    }
    await saveWorkspaceSettings({ logoUrl: '', logoStoragePath: '' });
  };

  const seedStarterPosts = async () => {
    if (!user) return;
    const uid = user.uid;
    const starterPosts = buildStarterSchedulePosts(uid, campuses, topics);
    if (starterPosts.length === 0) {
      showToast({
        type: 'error',
        title: 'Missing Campuses or Topics',
        message: 'Please ensure at least one campus and one topic exist first.',
      });
      return;
    }

    try {
      const batch = writeBatch(db);
      starterPosts.forEach((p) => {
        const refDoc = doc(collection(db, 'users', uid, 'posts'));
        batch.set(refDoc, {
          ...p,
          attachmentUrl: '',
          attachmentStoragePath: '',
          attachmentName: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      showToast({
        type: 'success',
        title: 'Starter schedule created',
        message: `Added ${starterPosts.length} planned posts to your calendar.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/posts`);
    }
  };

  return (
    <PlannerContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        authError,
        needsVerification,
        loadingData,
        publicBranding,
        settings,
        posts,
        dailyTracking,
        campuses,
        topics,
        campusMap,
        topicMap,
        rewards,
        toast,
        dismissToast,
        showToast,
        signInWithGoogle,
        signInWithEmail,
        resendVerificationEmail,
        signOutUser,
        addPost,
        updatePost,
        deletePost,
        uploadPostAttachment,
        removeStorageFile,
        addTrackingRecord,
        updateTrackingRecord,
        deleteTrackingRecord,
        addCampus,
        updateCampus,
        deleteCampus,
        addTopic,
        updateTopic,
        deleteTopic,
        saveWorkspaceSettings,
        uploadAcademyLogo,
        removeAcademyLogo,
        seedStarterPosts,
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
