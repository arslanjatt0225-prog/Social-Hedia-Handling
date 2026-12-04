import confetti from 'canvas-confetti';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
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
  DEFAULT_REMINDER_SETTINGS,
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
  CreativeMediaType,
  LogoShape,
  PostType,
  PublicBrandingCache,
  ReminderLog,
  Topic,
  UserAccount,
  UserPermissions,
  UserRole,
  WorkflowStatus,
  WorkspaceSettings,
} from '../types/planner';
import { isBootstrapAdminEmail, WORKSPACE_ID } from '../utils/authConfig';
import { getTodayISO } from '../utils/dateUtils';
import {
  compressImageToDataUrl,
  generateInlineLogoDataUrls,
  generatePwaIconsFromFile,
} from '../utils/logoIconGenerator';
import { evaluateDueReminders } from '../utils/reminderEngine';
import {
  calculatePostCompletionPoints,
  computeRewardsSummary,
  RewardsSummary,
} from '../utils/rewardsEngine';
import { isPublishedStatus, mapLegacyWorkflowStatus } from '../utils/statusStyles';

export interface ToastNotification {
  id: number;
  type: 'success' | 'error' | 'celebrate' | 'reminder';
  title: string;
  message?: string;
}

export type NotificationPermissionState = 'default' | 'granted' | 'denied' | 'unsupported';

interface RequestAccessEmailInput {
  displayName: string;
  email: string;
  password: string;
  requestMessage?: string;
}

interface PlannerContextValue {
  user: User | null;
  account: UserAccount | null;
  allUsers: UserAccount[];
  pendingUsersCount: number;
  isAdmin: boolean;
  canEditPosts: boolean;
  canDeletePosts: boolean;
  canManageSettings: boolean;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  showGoogleRedirectFallback: boolean;
  needsVerification: boolean;
  loadingData: boolean;
  publicBranding: PublicBrandingCache;
  settings: WorkspaceSettings;
  posts: ContentPost[];
  reminderLogs: ReminderLog[];
  campuses: Campus[];
  topics: Topic[];
  campusMap: Map<string, Campus>;
  topicMap: Map<string, Topic>;
  rewards: RewardsSummary;
  notificationPermission: NotificationPermissionState;
  toast: ToastNotification | null;
  dismissToast: () => void;
  showToast: (toast: Omit<ToastNotification, 'id'>) => void;
  signInWithGoogle: (requestMessage?: string) => Promise<void>;
  signInWithGoogleRedirect: (requestMessage?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  requestAccessWithEmail: (input: RequestAccessEmailInput) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthSession: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateOwnPendingRequest: (displayName: string, requestMessage: string) => Promise<void>;
  // Admin user approval controls
  approveUser: (uid: string, permissions: UserPermissions) => Promise<void>;
  rejectUser: (uid: string) => Promise<void>;
  setUserDisabled: (uid: string, disabled: boolean) => Promise<void>;
  updateUserPermissions: (uid: string, permissions: UserPermissions) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  removeUserAccount: (uid: string) => Promise<void>;
  // Content Posts & Stories
  addPost: (
    data: Omit<
      ContentPost,
      | 'id'
      | 'workspaceId'
      | 'createdBy'
      | 'rescheduleCount'
      | 'pointsAwarded'
      | 'onTimeBonusAwarded'
      | 'completedAtIso'
    >
  ) => Promise<void>;
  updatePost: (
    id: string,
    updates: Partial<
      Omit<
        ContentPost,
        | 'id'
        | 'workspaceId'
        | 'createdBy'
        | 'pointsAwarded'
        | 'onTimeBonusAwarded'
        | 'completedAtIso'
      >
    >
  ) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  uploadCreativeMedia: (
    file: File,
    target: 'post' | 'story'
  ) => Promise<{
    url: string;
    storagePath: string;
    fileName: string;
    mediaType: CreativeMediaType;
  }>;
  removeStorageFile: (storagePath: string) => Promise<void>;
  // Campuses & Topics
  addCampus: (data: Omit<Campus, 'id' | 'workspaceId'>) => Promise<Campus>;
  updateCampus: (id: string, updates: Partial<Omit<Campus, 'id' | 'workspaceId'>>) => Promise<void>;
  deleteCampus: (id: string, fallbackCampusId?: string) => Promise<void>;
  addTopic: (data: Omit<Topic, 'id' | 'workspaceId'>) => Promise<Topic>;
  updateTopic: (id: string, updates: Partial<Omit<Topic, 'id' | 'workspaceId'>>) => Promise<void>;
  deleteTopic: (id: string, fallbackTopicId?: string) => Promise<void>;
  // Settings & Branding
  saveWorkspaceSettings: (
    updates: Partial<Omit<WorkspaceSettings, 'workspaceId' | 'seededDefaults'>>
  ) => Promise<void>;
  uploadAcademyLogo: (
    file: File,
    logoShape?: LogoShape
  ) => Promise<{
    logoUrl: string;
    logoStoragePath: string;
    logo192Url: string;
    logo512Url: string;
    logoMaskable512Url: string;
    logo192StoragePath: string;
    logo512StoragePath: string;
    logoMaskable512StoragePath: string;
    logoVersion: number;
  }>;
  removeAcademyLogo: () => Promise<void>;
  seedStarterPosts: () => Promise<void>;
  // Reminders
  requestNotificationPermission: () => Promise<NotificationPermissionState>;
  sendTestReminder: () => Promise<void>;
  runReminderCheckNow: () => Promise<number>;
  deleteReminderLog: (id: string) => Promise<void>;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

const PENDING_REQUEST_CACHE_KEY = 'almiftah_pending_request_meta_v1';
const GOOGLE_REDIRECT_PENDING_KEY = 'almiftah_google_redirect_pending_v1';

function getEffectiveUserEmail(firebaseUser: User | null | undefined): string {
  if (!firebaseUser) return '';
  if (firebaseUser.email && firebaseUser.email.trim()) {
    return firebaseUser.email.trim();
  }
  const providerEmail = firebaseUser.providerData?.find((p) => p?.email?.trim())?.email;
  return providerEmail ? providerEmail.trim() : '';
}

function formatGoogleAuthError(err: unknown): {
  code: string;
  message: string;
  canOfferRedirect: boolean;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMsg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
  const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';

  if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      message: `Domain "${host}" is not authorized in Firebase Authentication → Settings → Authorized domains.`,
      canOfferRedirect: false,
    };
  }
  if (code === 'auth/operation-not-allowed' || rawMsg.includes('auth/operation-not-allowed')) {
    return {
      code: 'auth/operation-not-allowed',
      message:
        'Google Sign-In is disabled in Firebase Authentication. Enable the Google provider in Firebase Console.',
      canOfferRedirect: false,
    };
  }
  if (code === 'auth/popup-blocked' || rawMsg.includes('auth/popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      message: 'Browser blocked the Google sign-in popup. Trying full-page Google redirect sign-in instead.',
      canOfferRedirect: true,
    };
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    rawMsg.includes('auth/popup-closed-by-user') ||
    code === 'auth/cancelled-popup-request' ||
    rawMsg.includes('auth/cancelled-popup-request')
  ) {
    return {
      code: code || 'auth/popup-closed-by-user',
      message:
        'Google sign-in popup closed before completing. If your browser blocks popups, tap "Try Google Redirect Sign-In" below.',
      canOfferRedirect: true,
    };
  }
  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    rawMsg.includes('operation-not-supported-in-this-environment')
  ) {
    return {
      code: 'auth/operation-not-supported-in-this-environment',
      message: 'This browser environment does not support sign-in popups. Use Google Redirect Sign-In below.',
      canOfferRedirect: true,
    };
  }
  if (
    code === 'auth/account-exists-with-different-credential' ||
    rawMsg.includes('auth/account-exists-with-different-credential')
  ) {
    return {
      code: 'auth/account-exists-with-different-credential',
      message:
        'An account with this email already exists using a different sign-in method. Sign in with your email and password first.',
      canOfferRedirect: false,
    };
  }
  if (code === 'auth/network-request-failed' || rawMsg.includes('auth/network-request-failed')) {
    return {
      code: 'auth/network-request-failed',
      message: 'Network error while contacting Google Sign-In. Check your internet connection and try again.',
      canOfferRedirect: false,
    };
  }
  if (code === 'auth/internal-error' || rawMsg.includes('auth/internal-error')) {
    return {
      code: 'auth/internal-error',
      message:
        'Google Sign-In hit a browser error (often caused by blocked third-party cookies or extensions). Try disabling blockers or use Google Redirect Sign-In below.',
      canOfferRedirect: true,
    };
  }

  return {
    code,
    message: code ? `${rawMsg} (${code})` : rawMsg,
    canOfferRedirect: true,
  };
}

function getBrowserNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

function fireTastefulConfetti() {
  try {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    confetti({
      particleCount: 50,
      spread: 58,
      origin: { y: 0.72 },
      colors: ['#047857', '#0D9488', '#F59E0B', '#3B82F6', '#8B5CF6'],
    });
  } catch {
    // Ignore confetti errors
  }
}

export function PlannerProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [allUsers, setAllUsers] = useState<UserAccount[]>([]);

  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showGoogleRedirectFallback, setShowGoogleRedirectFallback] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [publicBranding, setPublicBranding] = useState<PublicBrandingCache>(() =>
    getInitialPublicBranding()
  );
  const [settings, setSettings] = useState<WorkspaceSettings>(() =>
    createDefaultSettings(WORKSPACE_ID)
  );
  const [posts, setPosts] = useState<ContentPost[]>([]);
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>([]);
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>(() => getBrowserNotificationPermission());
  const [toast, setToast] = useState<ToastNotification | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const pendingMetaRef = useRef<{ displayName?: string; requestMessage?: string }>({});
  const processingSlotKeysRef = useRef<Set<string>>(new Set());
  const legacyPostMetaRef = useRef<
    Map<string, { missingCreatedAt: boolean; missingCreatedBy: boolean }>
  >(new Map());
  const storageUnavailableRef = useRef(false);

  const normalizeTimeHHMM = (raw: unknown, fallback = '10:00'): string => {
    const val = String(raw || '').trim();
    const match = /^(\d{1,2}):(\d{2})$/.exec(val);
    if (!match) return fallback;
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const showToast = useCallback((next: Omit<ToastNotification, 'id'>) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    const id = Date.now();
    setToast({ ...next, id });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5200);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const isAdmin = useMemo(() => {
    if (!user || !account) return false;
    return (
      isBootstrapAdminEmail(getEffectiveUserEmail(user)) ||
      (account.role === 'admin' && account.approvalStatus === 'approved')
    );
  }, [user, account]);

  const isApproved = useMemo(() => {
    if (!user || !account) return false;
    return isBootstrapAdminEmail(getEffectiveUserEmail(user)) || account.approvalStatus === 'approved';
  }, [user, account]);

  const canEditPosts = useMemo(
    () => isAdmin || (isApproved && account?.permissions.canCreateEditPosts === true),
    [isAdmin, isApproved, account]
  );

  const canDeletePosts = useMemo(
    () => isAdmin || (isApproved && account?.permissions.canDeletePosts === true),
    [isAdmin, isApproved, account]
  );

  const canManageSettings = useMemo(
    () => isAdmin || (isApproved && account?.permissions.canManageSettings === true),
    [isAdmin, isApproved, account]
  );

  const pendingUsersCount = useMemo(
    () => allUsers.filter((u) => u.approvalStatus === 'pending').length,
    [allUsers]
  );

  const ensureUserAccountDoc = useCallback(async (firebaseUser: User): Promise<UserAccount> => {
    const uid = firebaseUser.uid;
    const userRef = doc(db, 'users', uid);
    const effectiveEmail = getEffectiveUserEmail(firebaseUser);
    const bootstrapAdmin = isBootstrapAdminEmail(effectiveEmail);

    let cachedMeta: { displayName?: string; requestMessage?: string } = { ...pendingMetaRef.current };
    try {
      const raw = localStorage.getItem(PENDING_REQUEST_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          email?: string;
          displayName?: string;
          requestMessage?: string;
        };
        if (parsed.email?.toLowerCase() === effectiveEmail.toLowerCase()) {
          cachedMeta = {
            displayName: cachedMeta.displayName || parsed.displayName,
            requestMessage: cachedMeta.requestMessage || parsed.requestMessage,
          };
        }
      }
    } catch {
      // Ignore cache read error
    }

    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const nowIso = new Date().toISOString();
      const safeName = (
        cachedMeta.displayName ||
        firebaseUser.displayName ||
        (bootstrapAdmin ? 'Academy Admin' : effectiveEmail.split('@')[0] || 'Team Member')
      )
        .trim()
        .slice(0, 100);
      const safeEmail = effectiveEmail.trim().slice(0, 160);
      const safeRequestMsg = (cachedMeta.requestMessage || '').trim().slice(0, 300);

      const newAccount: UserAccount = {
        uid,
        displayName: safeName,
        email: safeEmail,
        role: bootstrapAdmin ? 'admin' : 'user',
        approvalStatus: bootstrapAdmin ? 'approved' : 'pending',
        requestMessage: bootstrapAdmin ? '' : safeRequestMsg,
        permissions: bootstrapAdmin
          ? { canCreateEditPosts: true, canDeletePosts: true, canManageSettings: true }
          : { canCreateEditPosts: false, canDeletePosts: false, canManageSettings: false },
        reviewedBy: bootstrapAdmin ? 'system-bootstrap' : '',
        reviewedAtIso: bootstrapAdmin ? nowIso : '',
        createdAtIso: nowIso,
      };

      await setDoc(userRef, {
        ...newAccount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        localStorage.removeItem(PENDING_REQUEST_CACHE_KEY);
      } catch {
        // Ignore
      }
      pendingMetaRef.current = {};
      return newAccount;
    }

    const data = snap.data();
    const adminPerms: UserPermissions = {
      canCreateEditPosts: true,
      canDeletePosts: true,
      canManageSettings: true,
    };

    if (bootstrapAdmin) {
      const needsAdminSync =
        data.role !== 'admin' ||
        data.approvalStatus !== 'approved' ||
        data.permissions?.canCreateEditPosts !== true ||
        data.permissions?.canDeletePosts !== true ||
        data.permissions?.canManageSettings !== true ||
        !data.createdAt ||
        !data.createdAtIso;
      const nowIso = new Date().toISOString();

      if (needsAdminSync) {
        try {
          await updateDoc(userRef, {
            displayName: String(data.displayName || firebaseUser.displayName || 'Academy Admin')
              .trim()
              .slice(0, 100),
            role: 'admin',
            approvalStatus: 'approved',
            permissions: adminPerms,
            reviewedBy: String(data.reviewedBy || 'system-bootstrap'),
            reviewedAtIso: String(data.reviewedAtIso || nowIso),
            ...(!data.createdAt ? { createdAt: serverTimestamp() } : {}),
            ...(!data.createdAtIso ? { createdAtIso: nowIso } : {}),
            ...(data.requestMessage === undefined ? { requestMessage: '' } : {}),
            updatedAt: serverTimestamp(),
          });
        } catch (syncErr) {
          console.warn('Bootstrap admin profile sync warning:', syncErr);
        }
      }

      return {
        uid: String(data.uid || uid),
        displayName: String(data.displayName || firebaseUser.displayName || 'Academy Admin'),
        email: String(data.email || effectiveEmail),
        role: 'admin',
        approvalStatus: 'approved',
        requestMessage: String(data.requestMessage || ''),
        permissions: adminPerms,
        reviewedBy: String(data.reviewedBy || 'system-bootstrap'),
        reviewedAtIso: String(data.reviewedAtIso || nowIso),
        createdAtIso: String(data.createdAtIso || nowIso),
      };
    }

    return {
      uid: String(data.uid || uid),
      displayName: String(data.displayName || firebaseUser.displayName || 'Team Member'),
      email: String(data.email || effectiveEmail),
      role: data.role === 'admin' ? 'admin' : 'user',
      approvalStatus: data.approvalStatus || 'pending',
      requestMessage: String(data.requestMessage || ''),
      permissions: {
        canCreateEditPosts: Boolean(data.permissions?.canCreateEditPosts),
        canDeletePosts: Boolean(data.permissions?.canDeletePosts),
        canManageSettings: Boolean(data.permissions?.canManageSettings),
      },
      reviewedBy: String(data.reviewedBy || ''),
      reviewedAtIso: String(data.reviewedAtIso || ''),
      createdAtIso: String(data.createdAtIso || ''),
    };
  }, []);

  // Public branding real-time listener (works on Login screen & before login)
  useEffect(() => {
    const publicRef = doc(db, 'publicBranding', WORKSPACE_ID);
    const unsubPublic = onSnapshot(
      publicRef,
      (snap) => {
        if (!snap.exists()) return;
        const raw = snap.data();
        const nextBranding: PublicBrandingCache = {
          academyName: String(raw.academyName || 'Al Miftah Academy'),
          tagline: String(raw.tagline || 'Social Media Content Planner'),
          logoUrl: String(raw.logoUrl || ''),
          logo192Url: String(raw.logo192Url || raw.logoUrl || ''),
          logo512Url: String(raw.logo512Url || raw.logoUrl || ''),
          logoMaskable512Url: String(raw.logoMaskable512Url || raw.logo512Url || raw.logoUrl || ''),
          logoVersion: Math.max(1, Math.round(Number(raw.logoVersion) || 1)),
          logoShape: raw.logoShape === 'square' ? 'square' : 'circle',
          themePalette: raw.themePalette || 'emerald',
        };
        setPublicBranding(nextBranding);
        savePublicBrandingCache(nextBranding);
      },
      (err) => {
        console.warn('Public branding listener skipped:', err?.message || err);
      }
    );
    return () => unsubPublic();
  }, []);

  // Handle Google Redirect Sign-In results (used on mobile/PWA when popups are blocked)
  useEffect(() => {
    let active = true;
    const hadPendingRedirect = (() => {
      try {
        return sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
      } catch {
        return false;
      }
    })();

    getRedirectResult(auth)
      .then(async (result) => {
        try {
          sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
        } catch {
          // Ignore
        }
        if (!active) return;

        if (result?.user) {
          setAuthError(null);
          setShowGoogleRedirectFallback(false);
          try {
            await result.user.getIdToken(true);
          } catch {
            // Ignore token refresh issue here; onAuthStateChanged also checks claims
          }
          return;
        }

        if (hadPendingRedirect && !auth.currentUser) {
          const msg =
            'Google redirect sign-in returned without an active session. Your mobile browser may be blocking cross-site cookies/storage—please use standard Chrome or Safari and tap "Continue with Google".';
          setAuthError(msg);
          setShowGoogleRedirectFallback(true);
          showToast({
            type: 'error',
            title: 'Google Sign-In Incomplete',
            message: msg,
          });
        }
      })
      .catch((err) => {
        try {
          sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
        } catch {
          // Ignore
        }
        if (!active) return;
        console.error('Google redirect result error:', err);
        const formatted = formatGoogleAuthError(err);
        setAuthError(formatted.message);
        setShowGoogleRedirectFallback(formatted.canOfferRedirect);
        showToast({
          type: 'error',
          title: 'Google Sign-In Failed',
          message: formatted.message,
        });
      });

    return () => {
      active = false;
    };
  }, [showToast]);

  // Auth listener + real-time user account listener
  useEffect(() => {
    void testConnection();
    let unsubAccount: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      unsubAccount?.();
      unsubAccount = null;

      if (!firebaseUser) {
        setUser(null);
        setAccount(null);
        setAllUsers([]);
        setNeedsVerification(false);
        setPosts([]);
        setReminderLogs([]);
        setCampuses([]);
        setTopics([]);
        setLoadingData(false);
        setAuthReady(true);
        return;
      }

      setUser(firebaseUser);

      // Google accounts can occasionally need a reload before emailVerified updates on linked accounts
      const usesGoogleProvider = firebaseUser.providerData?.some(
        (p) => p.providerId === 'google.com'
      );
      if (usesGoogleProvider && !firebaseUser.emailVerified) {
        try {
          await firebaseUser.reload();
        } catch {
          // Ignore reload failure
        }
      }

      if (!firebaseUser.emailVerified) {
        setAccount(null);
        setAllUsers([]);
        setNeedsVerification(true);
        setLoadingData(false);
        setAuthReady(true);
        return;
      }

      setNeedsVerification(false);
      setAuthError(null);
      setShowGoogleRedirectFallback(false);

      try {
        const tokenResult = await firebaseUser.getIdTokenResult();
        if (!tokenResult.claims.email_verified || !tokenResult.claims.email) {
          await firebaseUser.getIdToken(true);
        }
        const ensured = await ensureUserAccountDoc(firebaseUser);
        setAccount(ensured);
        setAuthReady(true);

        const effectiveEmail = getEffectiveUserEmail(firebaseUser);
        const bootstrapAdmin = isBootstrapAdminEmail(effectiveEmail);
        const userRef = doc(db, 'users', firebaseUser.uid);

        unsubAccount = onSnapshot(
          userRef,
          (snap) => {
            if (!snap.exists()) {
              setAccount(bootstrapAdmin ? ensured : null);
              return;
            }
            const data = snap.data();
            if (bootstrapAdmin) {
              setAccount({
                uid: String(data.uid || firebaseUser.uid),
                displayName: String(data.displayName || firebaseUser.displayName || 'Academy Admin'),
                email: String(data.email || effectiveEmail),
                role: 'admin',
                approvalStatus: 'approved',
                requestMessage: String(data.requestMessage || ''),
                permissions: {
                  canCreateEditPosts: true,
                  canDeletePosts: true,
                  canManageSettings: true,
                },
                reviewedBy: String(data.reviewedBy || 'system-bootstrap'),
                reviewedAtIso: String(data.reviewedAtIso || ''),
                createdAtIso: String(data.createdAtIso || ''),
              });
              return;
            }
            setAccount({
              uid: String(data.uid || firebaseUser.uid),
              displayName: String(data.displayName || firebaseUser.displayName || 'Team Member'),
              email: String(data.email || effectiveEmail),
              role: data.role === 'admin' ? 'admin' : 'user',
              approvalStatus: data.approvalStatus || 'pending',
              requestMessage: String(data.requestMessage || ''),
              permissions: {
                canCreateEditPosts: Boolean(data.permissions?.canCreateEditPosts),
                canDeletePosts: Boolean(data.permissions?.canDeletePosts),
                canManageSettings: Boolean(data.permissions?.canManageSettings),
              },
              reviewedBy: String(data.reviewedBy || ''),
              reviewedAtIso: String(data.reviewedAtIso || ''),
              createdAtIso: String(data.createdAtIso || ''),
            });
          },
          (err) => {
            console.error('Account listener error:', err);
          }
        );
      } catch (err) {
        console.error('Failed to initialize account:', err);
        const message =
          err instanceof Error
            ? `Signed in, but failed to initialize your account profile: ${err.message}`
            : 'Unable to load your account profile.';
        setAuthError(message);
        showToast({
          type: 'error',
          title: 'Account Initialization Failed',
          message,
        });
        setLoadingData(false);
        setAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      unsubAccount?.();
    };
  }, [ensureUserAccountDoc, showToast]);

  const ensureWorkspaceSeeded = useCallback(async (userAccount: UserAccount) => {
    const userCanManage =
      isBootstrapAdminEmail(userAccount.email) ||
      userAccount.role === 'admin' ||
      userAccount.permissions.canManageSettings;
    if (!userCanManage) return;

    const settingsRef = doc(db, 'workspaces', WORKSPACE_ID, 'settings', 'workspace');
    const publicRef = doc(db, 'publicBranding', WORKSPACE_ID);
    const [settingsSnap, publicSnap] = await Promise.all([
      getDoc(settingsRef),
      getDoc(publicRef),
    ]);
    const defaults = createDefaultSettings(WORKSPACE_ID);

    let brandingSource = {
      academyName: defaults.academyName,
      tagline: defaults.tagline,
      logoUrl: defaults.logoUrl,
      logo192Url: defaults.logo192Url,
      logo512Url: defaults.logo512Url,
      logoMaskable512Url: defaults.logoMaskable512Url,
      logoVersion: defaults.logoVersion,
      logoShape: defaults.logoShape,
      themePalette: defaults.themePalette,
    };

    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        ...defaults,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = settingsSnap.data();
      brandingSource = {
        academyName: String(existingData.academyName || defaults.academyName),
        tagline: String(existingData.tagline || defaults.tagline),
        logoUrl: String(existingData.logoUrl || ''),
        logo192Url: String(existingData.logo192Url || existingData.logoUrl || ''),
        logo512Url: String(existingData.logo512Url || existingData.logoUrl || ''),
        logoMaskable512Url: String(
          existingData.logoMaskable512Url || existingData.logo512Url || existingData.logoUrl || ''
        ),
        logoVersion: Math.max(1, Math.round(Number(existingData.logoVersion) || 1)),
        logoShape: existingData.logoShape === 'square' ? 'square' : 'circle',
        themePalette: existingData.themePalette || defaults.themePalette,
      };
      if (!existingData.reminderSettings || !existingData.createdAt || !existingData.logoVersion) {
        await updateDoc(settingsRef, {
          academyName: brandingSource.academyName,
          tagline: brandingSource.tagline,
          logoUrl: brandingSource.logoUrl,
          logoStoragePath: String(existingData.logoStoragePath || ''),
          logo192Url: brandingSource.logo192Url,
          logo512Url: brandingSource.logo512Url,
          logoMaskable512Url: brandingSource.logoMaskable512Url,
          logo192StoragePath: String(existingData.logo192StoragePath || ''),
          logo512StoragePath: String(existingData.logo512StoragePath || ''),
          logoMaskable512StoragePath: String(existingData.logoMaskable512StoragePath || ''),
          logoVersion: brandingSource.logoVersion,
          logoShape: brandingSource.logoShape,
          themePalette: brandingSource.themePalette,
          surfaceStyle: existingData.surfaceStyle === 'classic' ? 'classic' : 'vibrant',
          rewardConfig: {
            ...defaults.rewardConfig,
            ...(existingData.rewardConfig || {}),
          },
          reminderSettings: {
            ...defaults.reminderSettings,
            ...(existingData.reminderSettings || {}),
          },
          seededDefaults: true,
          ...(!existingData.createdAt ? { createdAt: serverTimestamp() } : {}),
          updatedAt: serverTimestamp(),
        });
      }
    }

    if (!publicSnap.exists()) {
      await setDoc(publicRef, {
        workspaceId: WORKSPACE_ID,
        ...brandingSource,
        updatedAt: serverTimestamp(),
      });
    }

    const [existingCampusesSnap, existingTopicsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'workspaces', WORKSPACE_ID, 'campuses'),
          where('workspaceId', '==', WORKSPACE_ID)
        )
      ),
      getDocs(
        query(
          collection(db, 'workspaces', WORKSPACE_ID, 'topics'),
          where('workspaceId', '==', WORKSPACE_ID)
        )
      ),
    ]);

    if (existingCampusesSnap.empty || existingTopicsSnap.empty) {
      const batch = writeBatch(db);
      let writes = 0;

      if (existingCampusesSnap.empty) {
        STARTER_CAMPUSES.forEach((c) => {
          const refDoc = doc(db, 'workspaces', WORKSPACE_ID, 'campuses', c.id);
          batch.set(refDoc, {
            workspaceId: WORKSPACE_ID,
            name: c.name,
            code: c.code,
            location: c.location,
            color: c.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          writes++;
        });
      }

      if (existingTopicsSnap.empty) {
        STARTER_TOPICS.forEach((t) => {
          const refDoc = doc(db, 'workspaces', WORKSPACE_ID, 'topics', t.id);
          batch.set(refDoc, {
            workspaceId: WORKSPACE_ID,
            name: t.name,
            category: t.category,
            color: t.color,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          writes++;
        });
      }

      if (writes > 0) {
        await batch.commit();
      }
    }
  }, []);

  // Admin-only users list subscription
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !isAdmin) {
      setAllUsers([]);
      return;
    }

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list: UserAccount[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            displayName: String(data.displayName || ''),
            email: String(data.email || ''),
            role: data.role === 'admin' ? 'admin' : 'user',
            approvalStatus: data.approvalStatus || 'pending',
            requestMessage: String(data.requestMessage || ''),
            permissions: {
              canCreateEditPosts: Boolean(data.permissions?.canCreateEditPosts),
              canDeletePosts: Boolean(data.permissions?.canDeletePosts),
              canManageSettings: Boolean(data.permissions?.canManageSettings),
            },
            reviewedBy: String(data.reviewedBy || ''),
            reviewedAtIso: String(data.reviewedAtIso || ''),
            createdAtIso: String(data.createdAtIso || ''),
          };
        });
        const orderRank: Record<string, number> = {
          pending: 0,
          approved: 1,
          disabled: 2,
          rejected: 3,
        };
        list.sort((a, b) => {
          const rankDiff = (orderRank[a.approvalStatus] ?? 9) - (orderRank[b.approvalStatus] ?? 9);
          if (rankDiff !== 0) return rankDiff;
          return b.createdAtIso.localeCompare(a.createdAtIso);
        });
        setAllUsers(list);
      },
      (err) => {
        console.error('Users list error:', err);
      }
    );

    return () => unsubUsers();
  }, [authReady, user, isAdmin]);

  // Approved workspace collections subscription
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !account || !isApproved) {
      setPosts([]);
      setReminderLogs([]);
      setCampuses([]);
      setTopics([]);
      setLoadingData(false);
      return;
    }

    let cancelled = false;
    setLoadingData(true);

    let unsubSettings: (() => void) | null = null;
    let unsubCampuses: (() => void) | null = null;
    let unsubTopics: (() => void) | null = null;
    let unsubPosts: (() => void) | null = null;
    let unsubReminders: (() => void) | null = null;

    const loadedFlags = {
      settings: false,
      campuses: false,
      topics: false,
      posts: false,
      reminders: false,
    };

    const markLoaded = (key: keyof typeof loadedFlags) => {
      loadedFlags[key] = true;
      if (
        !cancelled &&
        loadedFlags.settings &&
        loadedFlags.campuses &&
        loadedFlags.topics &&
        loadedFlags.posts &&
        loadedFlags.reminders
      ) {
        setLoadingData(false);
      }
    };

    ensureWorkspaceSeeded(account)
      .then(() => {
        if (cancelled) return;

        const settingsDocPath = `workspaces/${WORKSPACE_ID}/settings/workspace`;
        unsubSettings = onSnapshot(
          doc(db, 'workspaces', WORKSPACE_ID, 'settings', 'workspace'),
          (snap) => {
            if (snap.exists()) {
              const raw = snap.data();
              const parsed: WorkspaceSettings = {
                workspaceId: WORKSPACE_ID,
                academyName: String(raw.academyName || 'Al Miftah Academy'),
                tagline: String(raw.tagline || 'Social Media Content Planner'),
                logoUrl: String(raw.logoUrl || ''),
                logoStoragePath: String(raw.logoStoragePath || ''),
                logo192Url: String(raw.logo192Url || raw.logoUrl || ''),
                logo512Url: String(raw.logo512Url || raw.logoUrl || ''),
                logoMaskable512Url: String(
                  raw.logoMaskable512Url || raw.logo512Url || raw.logoUrl || ''
                ),
                logo192StoragePath: String(raw.logo192StoragePath || ''),
                logo512StoragePath: String(raw.logo512StoragePath || ''),
                logoMaskable512StoragePath: String(raw.logoMaskable512StoragePath || ''),
                logoVersion: Math.max(1, Math.round(Number(raw.logoVersion) || 1)),
                logoShape: raw.logoShape === 'square' ? 'square' : 'circle',
                themePalette: raw.themePalette || 'emerald',
                surfaceStyle: raw.surfaceStyle === 'classic' ? 'classic' : 'vibrant',
                rewardConfig: {
                  pointsPerCompletion: Number(raw.rewardConfig?.pointsPerCompletion ?? 20),
                  onTimeBonus: Number(raw.rewardConfig?.onTimeBonus ?? 10),
                  streakBonusThreshold: Number(raw.rewardConfig?.streakBonusThreshold ?? 3),
                  dailyTarget: Number(raw.rewardConfig?.dailyTarget ?? 2),
                  weeklyTarget: Number(raw.rewardConfig?.weeklyTarget ?? 7),
                },
                reminderSettings: {
                  enabled: raw.reminderSettings?.enabled ?? DEFAULT_REMINDER_SETTINGS.enabled,
                  intervalHours: Number(
                    raw.reminderSettings?.intervalHours ?? DEFAULT_REMINDER_SETTINGS.intervalHours
                  ),
                  quietHoursStart: String(
                    raw.reminderSettings?.quietHoursStart ||
                      DEFAULT_REMINDER_SETTINGS.quietHoursStart
                  ),
                  quietHoursEnd: String(
                    raw.reminderSettings?.quietHoursEnd || DEFAULT_REMINDER_SETTINGS.quietHoursEnd
                  ),
                  browserNotifications:
                    raw.reminderSettings?.browserNotifications ??
                    DEFAULT_REMINDER_SETTINGS.browserNotifications,
                },
                seededDefaults: Boolean(raw.seededDefaults),
              };
              setSettings(parsed);
              savePublicBrandingCache(parsed);
              setPublicBranding({
                academyName: parsed.academyName,
                tagline: parsed.tagline,
                logoUrl: parsed.logoUrl,
                logo192Url: parsed.logo192Url,
                logo512Url: parsed.logo512Url,
                logoMaskable512Url: parsed.logoMaskable512Url,
                logoVersion: parsed.logoVersion,
                logoShape: parsed.logoShape,
                themePalette: parsed.themePalette,
              });
            }
            markLoaded('settings');
          },
          (error) => handleFirestoreError(error, OperationType.GET, settingsDocPath)
        );

        const campusesPath = `workspaces/${WORKSPACE_ID}/campuses`;
        unsubCampuses = onSnapshot(
          query(collection(db, campusesPath), where('workspaceId', '==', WORKSPACE_ID)),
          (snap) => {
            const list: Campus[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                workspaceId: String(data.workspaceId || WORKSPACE_ID),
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

        const topicsPath = `workspaces/${WORKSPACE_ID}/topics`;
        unsubTopics = onSnapshot(
          query(collection(db, topicsPath), where('workspaceId', '==', WORKSPACE_ID)),
          (snap) => {
            const list: Topic[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                workspaceId: String(data.workspaceId || WORKSPACE_ID),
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

        const postsPath = `workspaces/${WORKSPACE_ID}/posts`;
        unsubPosts = onSnapshot(
          query(collection(db, postsPath), where('workspaceId', '==', WORKSPACE_ID)),
          (snap) => {
            const nextLegacyMap = new Map<
              string,
              { missingCreatedAt: boolean; missingCreatedBy: boolean }
            >();
            const list: ContentPost[] = snap.docs.map((d) => {
              const data = d.data();
              const isLegacy =
                'status' in data ||
                'attachmentUrl' in data ||
                'attachmentStoragePath' in data ||
                'attachmentName' in data ||
                !('postStatus' in data) ||
                !('storyStatus' in data) ||
                !('createdAt' in data) ||
                !('createdBy' in data);
              if (isLegacy) {
                nextLegacyMap.set(d.id, {
                  missingCreatedAt: !('createdAt' in data),
                  missingCreatedBy: !('createdBy' in data),
                });
              }

              const plannedDate = String(data.plannedDate || '');
              const plannedTime = normalizeTimeHHMM(data.plannedTime, '10:00');
              return {
                id: d.id,
                workspaceId: String(data.workspaceId || WORKSPACE_ID),
                createdBy: String(data.createdBy || ''),
                topicId: String(data.topicId || ''),
                title: String(data.title || 'Scheduled Post'),
                campusId: String(data.campusId || ''),
                postType: (data.postType as PostType) || PostType.StaticGraphic,
                plannedDate,
                plannedTime,
                postStatus: mapLegacyWorkflowStatus(data.postStatus ?? data.status),
                captionNotes: String(data.captionNotes || ''),
                actualPostingDate: String(data.actualPostingDate || ''),
                postCreativeUrl: String(data.postCreativeUrl ?? data.attachmentUrl ?? ''),
                postCreativeStoragePath: String(
                  data.postCreativeStoragePath ?? data.attachmentStoragePath ?? ''
                ),
                postCreativeName: String(data.postCreativeName ?? data.attachmentName ?? ''),
                postCreativeType:
                  data.postCreativeType === 'video'
                    ? 'video'
                    : data.postCreativeUrl || data.attachmentUrl
                    ? 'image'
                    : (data.postCreativeType as CreativeMediaType) || '',
                storyTitle: String(data.storyTitle || ''),
                storyStatus: mapLegacyWorkflowStatus(data.storyStatus),
                storyPlannedDate: String(data.storyPlannedDate || plannedDate),
                storyPlannedTime: normalizeTimeHHMM(data.storyPlannedTime, plannedTime),
                storyCaptionNotes: String(data.storyCaptionNotes || ''),
                storyCreativeUrl: String(data.storyCreativeUrl || ''),
                storyCreativeStoragePath: String(data.storyCreativeStoragePath || ''),
                storyCreativeName: String(data.storyCreativeName || ''),
                storyCreativeType:
                  data.storyCreativeType === 'video'
                    ? 'video'
                    : data.storyCreativeUrl
                    ? 'image'
                    : '',
                rescheduleCount: Number(data.rescheduleCount || 0),
                pointsAwarded: Number(data.pointsAwarded || 0),
                onTimeBonusAwarded: Boolean(data.onTimeBonusAwarded),
                completedAtIso: String(data.completedAtIso || ''),
              };
            });
            legacyPostMetaRef.current = nextLegacyMap;
            list.sort((a, b) => {
              const dateCmp = a.plannedDate.localeCompare(b.plannedDate);
              if (dateCmp !== 0) return dateCmp;
              return a.plannedTime.localeCompare(b.plannedTime);
            });
            setPosts(list);
            markLoaded('posts');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, postsPath)
        );

        const remindersPath = `workspaces/${WORKSPACE_ID}/reminders`;
        unsubReminders = onSnapshot(
          query(collection(db, remindersPath), where('workspaceId', '==', WORKSPACE_ID)),
          (snap) => {
            const list: ReminderLog[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                workspaceId: String(data.workspaceId || WORKSPACE_ID),
                postId: String(data.postId || ''),
                postTitle: String(data.postTitle || ''),
                campusId: String(data.campusId || ''),
                plannedDate: String(data.plannedDate || ''),
                plannedTime: String(data.plannedTime || '10:00'),
                slotKey: String(data.slotKey || ''),
                sentAtIso: String(data.sentAtIso || ''),
                channel: data.channel === 'browser+in-app' ? 'browser+in-app' : 'in-app',
                postStatusAtSend: mapLegacyWorkflowStatus(data.postStatusAtSend),
                storyStatusAtSend: mapLegacyWorkflowStatus(data.storyStatusAtSend),
                storyIncluded: Boolean(data.storyIncluded),
                message: String(data.message || ''),
              };
            });
            list.sort((a, b) => b.sentAtIso.localeCompare(a.sentAtIso));
            setReminderLogs(list);
            markLoaded('reminders');
          },
          (error) => handleFirestoreError(error, OperationType.LIST, remindersPath)
        );
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) {
          setLoadingData(false);
          showToast({
            type: 'error',
            title: 'Sync Error',
            message: 'Unable to sync workspace with Cloud Firestore.',
          });
        }
      });

    return () => {
      cancelled = true;
      unsubSettings?.();
      unsubCampuses?.();
      unsubTopics?.();
      unsubPosts?.();
      unsubReminders?.();
    };
  }, [authReady, user, account, isApproved, ensureWorkspaceSeeded, showToast]);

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

  const fireBrowserNotification = useCallback(
    (title: string, body: string): boolean => {
      if (
        !settings.reminderSettings.browserNotifications ||
        typeof window === 'undefined' ||
        typeof Notification === 'undefined' ||
        Notification.permission !== 'granted'
      ) {
        return false;
      }
      try {
        new Notification(title, {
          body,
          icon: settings.logoUrl || undefined,
          tag: `almiftah-reminder-${Date.now()}`,
        });
        return true;
      } catch {
        return false;
      }
    },
    [settings.reminderSettings.browserNotifications, settings.logoUrl]
  );

  const runReminderCheckNow = useCallback(async (): Promise<number> => {
    if (!user || !isApproved || loadingData) return 0;
    const due = evaluateDueReminders(
      posts,
      reminderLogs,
      settings.reminderSettings,
      new Date()
    );
    if (due.length === 0) return 0;

    let sentCount = 0;
    for (const candidate of due) {
      if (processingSlotKeysRef.current.has(candidate.slotKey)) continue;
      processingSlotKeysRef.current.add(candidate.slotKey);

      const safeDocId = `${candidate.post.id}_${candidate.post.plannedDate}_${candidate.post.plannedTime.replace(':', '')}_${candidate.slotTime.replace(':', '')}`
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 128);

      const docRef = doc(db, 'workspaces', WORKSPACE_ID, 'reminders', safeDocId);
      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) continue;

        const browserSent = fireBrowserNotification(
          `${settings.academyName} Reminder`,
          candidate.message
        );
        const channel: ReminderLog['channel'] = browserSent ? 'browser+in-app' : 'in-app';

        await setDoc(docRef, {
          workspaceId: WORKSPACE_ID,
          postId: candidate.post.id,
          postTitle: candidate.post.title.slice(0, 160),
          campusId: candidate.post.campusId,
          plannedDate: candidate.post.plannedDate,
          plannedTime: candidate.post.plannedTime,
          slotKey: candidate.slotKey,
          sentAtIso: new Date().toISOString(),
          channel,
          postStatusAtSend: candidate.post.postStatus,
          storyStatusAtSend: candidate.post.storyStatus,
          storyIncluded: candidate.storyIncluded,
          message: candidate.message.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        sentCount++;
      } catch (err) {
        // Ignore if another client just wrote the same deterministic reminder slot
        console.warn('Reminder slot log skipped:', err);
      }
    }

    if (sentCount > 0) {
      const first = due[0];
      showToast({
        type: 'reminder',
        title:
          sentCount === 1
            ? 'Content Readiness Reminder'
            : `${sentCount} Content Readiness Reminders`,
        message: first.message,
      });
    }
    return sentCount;
  }, [
    user,
    isApproved,
    loadingData,
    posts,
    reminderLogs,
    settings.reminderSettings,
    settings.academyName,
    fireBrowserNotification,
    showToast,
  ]);

  // Automatic 2-hour cadence reminder scheduler (runs on load, every 60s, and on tab focus)
  useEffect(() => {
    if (!isApproved || loadingData || !settings.reminderSettings.enabled) return;

    const timer = window.setTimeout(() => {
      void runReminderCheckNow();
    }, 1200);

    const intervalId = window.setInterval(() => {
      void runReminderCheckNow();
    }, 60_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setNotificationPermission(getBrowserNotificationPermission());
        void runReminderCheckNow();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isApproved, loadingData, settings.reminderSettings.enabled, runReminderCheckNow]);

  const requestNotificationPermission = async (): Promise<NotificationPermissionState> => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setNotificationPermission('unsupported');
      return 'unsupported';
    }
    const result = await Notification.requestPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      showToast({
        type: 'success',
        title: 'Browser alerts enabled',
        message: 'You will receive desktop/mobile alerts while this planner is open.',
      });
    } else if (result === 'denied') {
      showToast({
        type: 'error',
        title: 'Browser alerts blocked',
        message: 'Enable notifications in your browser site settings; in-app alerts remain active.',
      });
    }
    return result;
  };

  const sendTestReminder = async () => {
    if (!user || !isApproved) return;
    const todayISO = getTodayISO();
    const targetPost =
      posts.find((p) => p.plannedDate === todayISO) ||
      posts[0] ||
      null;

    const body = targetPost
      ? `Test Alert: "${targetPost.title}" (${targetPost.plannedDate} at ${targetPost.plannedTime}) — Post: ${targetPost.postStatus}, Story: ${targetPost.storyStatus}.`
      : 'Test Alert: Al Miftah Academy 2-hour reminder alerts are active.';

    const browserSent = fireBrowserNotification(`${settings.academyName} — Test Reminder`, body);

    if (targetPost) {
      const testId = `test_${targetPost.id}_${Date.now()}`.slice(0, 128);
      try {
        await setDoc(doc(db, 'workspaces', WORKSPACE_ID, 'reminders', testId), {
          workspaceId: WORKSPACE_ID,
          postId: targetPost.id,
          postTitle: targetPost.title.slice(0, 160),
          campusId: targetPost.campusId,
          plannedDate: targetPost.plannedDate || todayISO,
          plannedTime: targetPost.plannedTime || '10:00',
          slotKey: `manual-test-${Date.now()}`,
          sentAtIso: new Date().toISOString(),
          channel: browserSent ? 'browser+in-app' : 'in-app',
          postStatusAtSend: targetPost.postStatus,
          storyStatusAtSend: targetPost.storyStatus,
          storyIncluded: true,
          message: body.slice(0, 500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `workspaces/${WORKSPACE_ID}/reminders`);
      }
    }

    showToast({
      type: 'reminder',
      title: 'Test reminder sent',
      message: browserSent
        ? 'Delivered via browser notification and in-app banner.'
        : 'Delivered via in-app banner (enable browser permission for OS alerts).',
    });
  };

  const deleteReminderLog = async (id: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'workspaces', WORKSPACE_ID, 'reminders', id));
      showToast({ type: 'success', title: 'Reminder log removed' });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `workspaces/${WORKSPACE_ID}/reminders/${id}`);
    }
  };

  // Auth Methods
  const signInWithGoogleRedirect = async (requestMessage?: string) => {
    setAuthLoading(true);
    setAuthError(null);
    setNeedsVerification(false);
    if (requestMessage) {
      pendingMetaRef.current = { requestMessage };
    }
    try {
      try {
        sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
      } catch {
        // Ignore storage error
      }
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      try {
        sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
      } catch {
        // Ignore
      }
      console.error('Google redirect sign-in error:', err);
      const formatted = formatGoogleAuthError(err);
      setAuthError(formatted.message);
      showToast({
        type: 'error',
        title: 'Google Sign-In Failed',
        message: formatted.message,
      });
      setAuthLoading(false);
    }
  };

  const signInWithGoogle = async (requestMessage?: string) => {
    setAuthLoading(true);
    setAuthError(null);
    setShowGoogleRedirectFallback(false);
    setNeedsVerification(false);
    if (requestMessage) {
      pendingMetaRef.current = { requestMessage };
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const effectiveEmail = getEffectiveUserEmail(cred.user);
      if (effectiveEmail && requestMessage) {
        try {
          localStorage.setItem(
            PENDING_REQUEST_CACHE_KEY,
            JSON.stringify({ email: effectiveEmail, requestMessage })
          );
        } catch {
          // Ignore
        }
      }
      await cred.user.getIdToken(true);
    } catch (err) {
      console.error('Google popup sign-in error:', err);
      const formatted = formatGoogleAuthError(err);

      // Automatically fall back to redirect when popup is blocked or unsupported (e.g. standalone PWA)
      if (
        formatted.code === 'auth/popup-blocked' ||
        formatted.code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          try {
            sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
          } catch {
            // Ignore
          }
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          console.error('Google fallback redirect error:', redirectErr);
          const redirectFormatted = formatGoogleAuthError(redirectErr);
          setAuthError(redirectFormatted.message);
          setShowGoogleRedirectFallback(redirectFormatted.canOfferRedirect);
          showToast({
            type: 'error',
            title: 'Google Sign-In Failed',
            message: redirectFormatted.message,
          });
          return;
        }
      }

      setAuthError(formatted.message);
      setShowGoogleRedirectFallback(formatted.canOfferRedirect);
      showToast({
        type: 'error',
        title: 'Google Sign-In Failed',
        message: formatted.message,
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    setNeedsVerification(false);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        setNeedsVerification(true);
        setAuthError(
          'Please verify your email address using the link sent to your inbox before continuing.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
        setAuthError('Invalid email or password. Please check your credentials.');
      } else if (msg.includes('auth/operation-not-allowed')) {
        setAuthError(
          'Email/Password sign-in is not enabled in Firebase Authentication yet. Enable it in Firebase Console or use Google Sign-In.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const requestAccessWithEmail = async ({
    displayName,
    email,
    password,
    requestMessage = '',
  }: RequestAccessEmailInput) => {
    setAuthLoading(true);
    setAuthError(null);
    setNeedsVerification(false);
    const cleanName = displayName.trim().slice(0, 100);
    const cleanEmail = email.trim();
    const cleanMsg = requestMessage.trim().slice(0, 300);

    pendingMetaRef.current = { displayName: cleanName, requestMessage: cleanMsg };
    try {
      localStorage.setItem(
        PENDING_REQUEST_CACHE_KEY,
        JSON.stringify({ email: cleanEmail, displayName: cleanName, requestMessage: cleanMsg })
      );
    } catch {
      // Ignore
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      await sendEmailVerification(cred.user);
      setNeedsVerification(true);
      showToast({
        type: 'success',
        title: 'Verification email sent',
        message: 'Verify your email, then click "I have verified" to submit your approval request.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit access request.';
      if (msg.includes('auth/email-already-in-use')) {
        setAuthError('An account with this email already exists. Please switch to Sign In.');
      } else if (msg.includes('auth/weak-password')) {
        setAuthError('Please choose a stronger password (at least 6 characters).');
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
        message: `Check ${auth.currentUser.email} and click the verification link.`,
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to send email',
        message: err instanceof Error ? err.message : 'Please try again shortly.',
      });
    }
  };

  const refreshAuthSession = async () => {
    if (!auth.currentUser) return;
    setAuthLoading(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      const refreshed = auth.currentUser;
      setUser(refreshed);
      if (refreshed.emailVerified) {
        setNeedsVerification(false);
        setAuthError(null);
        const ensured = await ensureUserAccountDoc(refreshed);
        setAccount(ensured);
      } else {
        showToast({
          type: 'error',
          title: 'Email not verified yet',
          message: 'Please click the link in your verification email first.',
        });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not refresh verification status.');
    } finally {
      setAuthLoading(false);
    }
  };

  const updateOwnPendingRequest = async (displayName: string, requestMessage: string) => {
    if (!user || !account || account.approvalStatus !== 'pending') return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: displayName.trim().slice(0, 100) || account.displayName,
        requestMessage: requestMessage.trim().slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      showToast({
        type: 'success',
        title: 'Request note updated',
        message: 'The academy administrator will review your request.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      showToast({
        type: 'success',
        title: 'Signed out securely',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Sign-out failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  // Admin Approval Controls
  const approveUser = async (uid: string, permissions: UserPermissions) => {
    if (!isAdmin || !account) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        approvalStatus: 'approved',
        permissions,
        reviewedBy: account.email,
        reviewedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      showToast({ type: 'success', title: 'User approved & access granted' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const rejectUser = async (uid: string) => {
    if (!isAdmin || !account) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        approvalStatus: 'rejected',
        permissions: {
          canCreateEditPosts: false,
          canDeletePosts: false,
          canManageSettings: false,
        },
        reviewedBy: account.email,
        reviewedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      showToast({ type: 'success', title: 'Access request rejected' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const setUserDisabled = async (uid: string, disabled: boolean) => {
    if (!isAdmin || !account) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        approvalStatus: disabled ? 'disabled' : 'approved',
        reviewedBy: account.email,
        reviewedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      showToast({
        type: 'success',
        title: disabled ? 'User account disabled' : 'User account re-enabled',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const updateUserPermissions = async (uid: string, permissions: UserPermissions) => {
    if (!isAdmin || !account) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        permissions,
        reviewedBy: account.email,
        reviewedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      showToast({ type: 'success', title: 'User permissions updated' });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    if (!isAdmin || !account) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        role,
        ...(role === 'admin'
          ? {
              approvalStatus: 'approved',
              permissions: {
                canCreateEditPosts: true,
                canDeletePosts: true,
                canManageSettings: true,
              },
            }
          : {}),
        reviewedBy: account.email,
        reviewedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
      showToast({ type: 'success', title: `Role updated to ${role}` });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const removeUserAccount = async (uid: string) => {
    if (!isAdmin || !user || uid === user.uid) return;
    try {
      await deleteDoc(doc(db, 'users', uid));
      showToast({ type: 'success', title: 'User account removed' });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  };

  // Storage Helpers
  const removeStorageFile = async (storagePath: string) => {
    if (!storagePath || storageUnavailableRef.current) return;
    try {
      await deleteObject(ref(storage, storagePath));
    } catch {
      // Ignore missing objects or unprovisioned Storage bucket
    }
  };

  const uploadWithFastStorageProbe = async (
    storageRef: ReturnType<typeof ref>,
    data: Blob,
    metadata: { contentType?: string; cacheControl?: string }
  ): Promise<string> => {
    if (storageUnavailableRef.current) {
      throw new Error('Firebase Storage unavailable in current session.');
    }
    let timerId: number | undefined;
    try {
      await Promise.race([
        uploadBytes(storageRef, data, metadata),
        new Promise<never>((_, reject) => {
          timerId = window.setTimeout(() => {
            reject(new Error('Firebase Storage timed out.'));
          }, 2600);
        }),
      ]);
      return await getDownloadURL(storageRef);
    } catch (err) {
      storageUnavailableRef.current = true;
      throw err;
    } finally {
      if (timerId !== undefined) window.clearTimeout(timerId);
    }
  };

  const uploadCreativeMedia: PlannerContextValue['uploadCreativeMedia'] = async (file, target) => {
    if (!user || !canEditPosts) {
      throw new Error('You do not have permission to upload media.');
    }
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) {
      throw new Error('Creative must be an image (PNG, JPG, WebP) or video (MP4, MOV, WebM).');
    }
    if (file.size > 25 * 1024 * 1024) {
      throw new Error('Creative file must be under 25 MB.');
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
    const storagePath = `creatives/${WORKSPACE_ID}/${target}_${Date.now()}_${safeName}`;

    try {
      const storageRef = ref(storage, storagePath);
      const url = await uploadWithFastStorageProbe(storageRef, file, {
        contentType: file.type,
      });

      return {
        url,
        storagePath,
        fileName: file.name.slice(0, 160),
        mediaType: isVideo ? 'video' : 'image',
      };
    } catch (storageErr) {
      if (isImage) {
        console.warn(
          'Firebase Storage unavailable for creative upload, storing compressed image in Firestore:',
          storageErr
        );
        const compressedDataUrl = await compressImageToDataUrl(file);
        return {
          url: compressedDataUrl,
          storagePath: '',
          fileName: file.name.slice(0, 160),
          mediaType: 'image',
        };
      }
      throw new Error(
        'Video uploads require Firebase Storage to be enabled in Firebase Console. You can upload PNG, JPG, or WebP images directly right now.'
      );
    }
  };

  const maybeCelebrateCompletion = useCallback(
    (simulatedNextPosts: ContentPost[], pointsEarned: number, onTimeBonus: boolean) => {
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
          message: `+${pointsEarned} pts earned${onTimeBonus ? ' (on-time bonus included)' : ''}.`,
        });
      } else {
        showToast({
          type: 'celebrate',
          title: `Post Published! +${pointsEarned} pts`,
          message: onTimeBonus
            ? 'Published on time — bonus points awarded!'
            : 'Great momentum across Al Miftah Academy.',
        });
      }
    },
    [rewards, settings.rewardConfig, showToast]
  );

  // Content Post + Story CRUD
  const addPost: PlannerContextValue['addPost'] = async (data) => {
    if (!user || !canEditPosts) return;
    const newRef = doc(collection(db, 'workspaces', WORKSPACE_ID, 'posts'));

    const isDone = isPublishedStatus(data.postStatus);
    const effectiveActual = isDone
      ? data.actualPostingDate || data.plannedDate || getTodayISO()
      : data.actualPostingDate;

    const rewardResult = isDone
      ? calculatePostCompletionPoints(data.plannedDate, effectiveActual, settings.rewardConfig)
      : { pointsAwarded: 0, onTimeBonusAwarded: false };

    const completedAtIso = isDone ? new Date().toISOString() : '';

    const payload = {
      workspaceId: WORKSPACE_ID,
      createdBy: user.uid,
      topicId: data.topicId,
      title: data.title.trim().slice(0, 160) || 'Untitled Post',
      campusId: data.campusId,
      postType: data.postType,
      plannedDate: data.plannedDate,
      plannedTime: data.plannedTime || '10:00',
      postStatus: data.postStatus,
      captionNotes: data.captionNotes.trim().slice(0, 2000),
      actualPostingDate: effectiveActual,
      postCreativeUrl: data.postCreativeUrl || '',
      postCreativeStoragePath: data.postCreativeStoragePath || '',
      postCreativeName: (data.postCreativeName || '').slice(0, 160),
      postCreativeType: data.postCreativeType || '',
      storyTitle: (data.storyTitle || '').trim().slice(0, 160),
      storyStatus: data.storyStatus,
      storyPlannedDate: data.storyPlannedDate || data.plannedDate,
      storyPlannedTime: data.storyPlannedTime || data.plannedTime || '11:00',
      storyCaptionNotes: (data.storyCaptionNotes || '').trim().slice(0, 1500),
      storyCreativeUrl: data.storyCreativeUrl || '',
      storyCreativeStoragePath: data.storyCreativeStoragePath || '',
      storyCreativeName: (data.storyCreativeName || '').slice(0, 160),
      storyCreativeType: data.storyCreativeType || '',
      rescheduleCount: 0,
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
          title: 'Scheduled post & story saved',
          message: `Planned for ${payload.plannedDate} at ${payload.plannedTime}.`,
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `workspaces/${WORKSPACE_ID}/posts/${newRef.id}`
      );
    }
  };

  const updatePost: PlannerContextValue['updatePost'] = async (id, updates) => {
    if (!user || !canEditPosts) return;
    const existingPost = posts.find((p) => p.id === id);
    if (!existingPost) return;

    const nextPostStatus = updates.postStatus ?? existingPost.postStatus;
    const nextPlannedDate = updates.plannedDate ?? existingPost.plannedDate;
    const nextPlannedTime = updates.plannedTime ?? existingPost.plannedTime;
    let nextActualDate =
      updates.actualPostingDate !== undefined
        ? updates.actualPostingDate
        : existingPost.actualPostingDate;

    const scheduleChanged =
      nextPlannedDate !== existingPost.plannedDate ||
      nextPlannedTime !== existingPost.plannedTime;

    const nextRescheduleCount =
      updates.rescheduleCount !== undefined
        ? updates.rescheduleCount
        : scheduleChanged
        ? existingPost.rescheduleCount + 1
        : existingPost.rescheduleCount;

    let pointsAwarded = existingPost.pointsAwarded;
    let onTimeBonusAwarded = existingPost.onTimeBonusAwarded;
    let completedAtIso = existingPost.completedAtIso;

    const transitionedToPublished =
      isPublishedStatus(nextPostStatus) && !isPublishedStatus(existingPost.postStatus);
    const transitionedOutOfPublished =
      !isPublishedStatus(nextPostStatus) && isPublishedStatus(existingPost.postStatus);

    if (transitionedToPublished) {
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
    } else if (transitionedOutOfPublished) {
      pointsAwarded = 0;
      onTimeBonusAwarded = false;
      completedAtIso = '';
    }

    const postRef = doc(db, 'workspaces', WORKSPACE_ID, 'posts', id);
    const legacyMeta = legacyPostMetaRef.current.get(id);
    const updatePayload: Record<string, unknown> = {
      postStatus: nextPostStatus,
      actualPostingDate: nextActualDate,
      rescheduleCount: Math.min(1000, Math.max(0, nextRescheduleCount)),
      pointsAwarded,
      onTimeBonusAwarded,
      completedAtIso,
      updatedAt: serverTimestamp(),
    };

    if (legacyMeta) {
      updatePayload.topicId = updates.topicId ?? existingPost.topicId;
      updatePayload.title = (updates.title ?? existingPost.title).trim().slice(0, 160) || 'Scheduled Post';
      updatePayload.campusId = updates.campusId ?? existingPost.campusId;
      updatePayload.postType = updates.postType ?? existingPost.postType;
      updatePayload.plannedDate = updates.plannedDate ?? existingPost.plannedDate;
      updatePayload.plannedTime = normalizeTimeHHMM(updates.plannedTime ?? existingPost.plannedTime, '10:00');
      updatePayload.captionNotes = (updates.captionNotes ?? existingPost.captionNotes).trim().slice(0, 2000);
      updatePayload.postCreativeUrl = updates.postCreativeUrl ?? existingPost.postCreativeUrl;
      updatePayload.postCreativeStoragePath =
        updates.postCreativeStoragePath ?? existingPost.postCreativeStoragePath;
      updatePayload.postCreativeName = (
        updates.postCreativeName ?? existingPost.postCreativeName
      ).slice(0, 160);
      updatePayload.postCreativeType = updates.postCreativeType ?? existingPost.postCreativeType;
      updatePayload.storyTitle = (updates.storyTitle ?? existingPost.storyTitle).trim().slice(0, 160);
      updatePayload.storyStatus = updates.storyStatus ?? existingPost.storyStatus;
      updatePayload.storyPlannedDate =
        updates.storyPlannedDate ?? existingPost.storyPlannedDate ?? nextPlannedDate;
      updatePayload.storyPlannedTime = normalizeTimeHHMM(
        updates.storyPlannedTime ?? existingPost.storyPlannedTime,
        nextPlannedTime
      );
      updatePayload.storyCaptionNotes = (
        updates.storyCaptionNotes ?? existingPost.storyCaptionNotes
      )
        .trim()
        .slice(0, 1500);
      updatePayload.storyCreativeUrl = updates.storyCreativeUrl ?? existingPost.storyCreativeUrl;
      updatePayload.storyCreativeStoragePath =
        updates.storyCreativeStoragePath ?? existingPost.storyCreativeStoragePath;
      updatePayload.storyCreativeName = (
        updates.storyCreativeName ?? existingPost.storyCreativeName
      ).slice(0, 160);
      updatePayload.storyCreativeType =
        updates.storyCreativeType ?? existingPost.storyCreativeType;
      updatePayload.status = deleteField();
      updatePayload.attachmentUrl = deleteField();
      updatePayload.attachmentStoragePath = deleteField();
      updatePayload.attachmentName = deleteField();
      if (legacyMeta.missingCreatedBy) {
        updatePayload.createdBy = existingPost.createdBy || user.uid;
      }
      if (legacyMeta.missingCreatedAt) {
        updatePayload.createdAt = serverTimestamp();
      }
    } else {
      if (updates.topicId !== undefined) updatePayload.topicId = updates.topicId;
      if (updates.title !== undefined) {
        updatePayload.title = updates.title.trim().slice(0, 160) || existingPost.title;
      }
      if (updates.campusId !== undefined) updatePayload.campusId = updates.campusId;
      if (updates.postType !== undefined) updatePayload.postType = updates.postType;
      if (updates.plannedDate !== undefined) updatePayload.plannedDate = updates.plannedDate;
      if (updates.plannedTime !== undefined) {
        updatePayload.plannedTime = normalizeTimeHHMM(updates.plannedTime, '10:00');
      }
      if (updates.captionNotes !== undefined) {
        updatePayload.captionNotes = updates.captionNotes.trim().slice(0, 2000);
      }
      if (updates.postCreativeUrl !== undefined) updatePayload.postCreativeUrl = updates.postCreativeUrl;
      if (updates.postCreativeStoragePath !== undefined) {
        updatePayload.postCreativeStoragePath = updates.postCreativeStoragePath;
      }
      if (updates.postCreativeName !== undefined) {
        updatePayload.postCreativeName = updates.postCreativeName.slice(0, 160);
      }
      if (updates.postCreativeType !== undefined) {
        updatePayload.postCreativeType = updates.postCreativeType;
      }
      if (updates.storyTitle !== undefined) {
        updatePayload.storyTitle = updates.storyTitle.trim().slice(0, 160);
      }
      if (updates.storyStatus !== undefined) updatePayload.storyStatus = updates.storyStatus;
      if (updates.storyPlannedDate !== undefined) {
        updatePayload.storyPlannedDate = updates.storyPlannedDate;
      }
      if (updates.storyPlannedTime !== undefined) {
        updatePayload.storyPlannedTime = normalizeTimeHHMM(updates.storyPlannedTime, '11:00');
      }
      if (updates.storyCaptionNotes !== undefined) {
        updatePayload.storyCaptionNotes = updates.storyCaptionNotes.trim().slice(0, 1500);
      }
      if (updates.storyCreativeUrl !== undefined) {
        updatePayload.storyCreativeUrl = updates.storyCreativeUrl;
      }
      if (updates.storyCreativeStoragePath !== undefined) {
        updatePayload.storyCreativeStoragePath = updates.storyCreativeStoragePath;
      }
      if (updates.storyCreativeName !== undefined) {
        updatePayload.storyCreativeName = updates.storyCreativeName.slice(0, 160);
      }
      if (updates.storyCreativeType !== undefined) {
        updatePayload.storyCreativeType = updates.storyCreativeType;
      }
    }

    try {
      await updateDoc(postRef, updatePayload);

      // Clean up replaced storage objects after successful Firestore save
      if (
        updates.postCreativeStoragePath !== undefined &&
        existingPost.postCreativeStoragePath &&
        updates.postCreativeStoragePath !== existingPost.postCreativeStoragePath
      ) {
        await removeStorageFile(existingPost.postCreativeStoragePath);
      }
      if (
        updates.storyCreativeStoragePath !== undefined &&
        existingPost.storyCreativeStoragePath &&
        updates.storyCreativeStoragePath !== existingPost.storyCreativeStoragePath
      ) {
        await removeStorageFile(existingPost.storyCreativeStoragePath);
      }

      if (transitionedToPublished) {
        const simulated = posts.map((p) =>
          p.id === id
            ? {
                ...p,
                ...updates,
                postStatus: nextPostStatus,
                actualPostingDate: nextActualDate,
                pointsAwarded,
                onTimeBonusAwarded,
                completedAtIso,
              }
            : p
        );
        maybeCelebrateCompletion(simulated, pointsAwarded, onTimeBonusAwarded);
      } else if (scheduleChanged) {
        showToast({
          type: 'success',
          title: 'Schedule updated',
          message: `Moved to ${nextPlannedDate} at ${nextPlannedTime}. Reminders adjusted.`,
        });
      } else {
        showToast({ type: 'success', title: 'Changes saved' });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `workspaces/${WORKSPACE_ID}/posts/${id}`
      );
    }
  };

  const deletePost: PlannerContextValue['deletePost'] = async (id) => {
    if (!user || !canDeletePosts) return;
    const target = posts.find((p) => p.id === id);
    try {
      if (target?.postCreativeStoragePath) {
        await removeStorageFile(target.postCreativeStoragePath);
      }
      if (target?.storyCreativeStoragePath) {
        await removeStorageFile(target.storyCreativeStoragePath);
      }
      await deleteDoc(doc(db, 'workspaces', WORKSPACE_ID, 'posts', id));
      showToast({
        type: 'success',
        title: 'Post & story deleted',
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `workspaces/${WORKSPACE_ID}/posts/${id}`
      );
    }
  };

  // Campuses & Topics
  const addCampus: PlannerContextValue['addCampus'] = async (data) => {
    if (!user || !canManageSettings) throw new Error('Insufficient permissions');
    const newRef = doc(collection(db, 'workspaces', WORKSPACE_ID, 'campuses'));
    const clean = {
      workspaceId: WORKSPACE_ID,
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
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `workspaces/${WORKSPACE_ID}/campuses/${newRef.id}`
      );
    }
  };

  const updateCampus: PlannerContextValue['updateCampus'] = async (id, updates) => {
    if (!user || !canManageSettings) return;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
    if (updates.code !== undefined) payload.code = updates.code.trim().slice(0, 20);
    if (updates.location !== undefined) payload.location = updates.location.trim().slice(0, 120);
    if (updates.color !== undefined) payload.color = updates.color;

    try {
      await updateDoc(doc(db, 'workspaces', WORKSPACE_ID, 'campuses', id), payload);
      showToast({ type: 'success', title: 'Campus updated' });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `workspaces/${WORKSPACE_ID}/campuses/${id}`
      );
    }
  };

  const deleteCampus: PlannerContextValue['deleteCampus'] = async (id, fallbackCampusId) => {
    if (!user || !canManageSettings) return;
    const linked = posts.filter((p) => p.campusId === id);

    try {
      const batch = writeBatch(db);
      linked.forEach((p) => {
        const postRef = doc(db, 'workspaces', WORKSPACE_ID, 'posts', p.id);
        if (fallbackCampusId) {
          batch.update(postRef, {
            campusId: fallbackCampusId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.delete(postRef);
        }
      });
      batch.delete(doc(db, 'workspaces', WORKSPACE_ID, 'campuses', id));
      await batch.commit();
      showToast({ type: 'success', title: 'Campus removed' });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `workspaces/${WORKSPACE_ID}/campuses/${id}`
      );
    }
  };

  const addTopic: PlannerContextValue['addTopic'] = async (data) => {
    if (!user || !canManageSettings) throw new Error('Insufficient permissions');
    const newRef = doc(collection(db, 'workspaces', WORKSPACE_ID, 'topics'));
    const clean = {
      workspaceId: WORKSPACE_ID,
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
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `workspaces/${WORKSPACE_ID}/topics/${newRef.id}`
      );
    }
  };

  const updateTopic: PlannerContextValue['updateTopic'] = async (id, updates) => {
    if (!user || !canManageSettings) return;
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
    if (updates.category !== undefined) {
      payload.category = updates.category.trim().slice(0, 50) || 'General';
    }
    if (updates.color !== undefined) payload.color = updates.color;

    try {
      await updateDoc(doc(db, 'workspaces', WORKSPACE_ID, 'topics', id), payload);
      showToast({ type: 'success', title: 'Topic updated' });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `workspaces/${WORKSPACE_ID}/topics/${id}`
      );
    }
  };

  const deleteTopic: PlannerContextValue['deleteTopic'] = async (id, fallbackTopicId) => {
    if (!user || !canManageSettings) return;
    const linked = posts.filter((p) => p.topicId === id);

    try {
      const batch = writeBatch(db);
      linked.forEach((p) => {
        const postRef = doc(db, 'workspaces', WORKSPACE_ID, 'posts', p.id);
        if (fallbackTopicId) {
          batch.update(postRef, {
            topicId: fallbackTopicId,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.delete(postRef);
        }
      });
      batch.delete(doc(db, 'workspaces', WORKSPACE_ID, 'topics', id));
      await batch.commit();
      showToast({ type: 'success', title: 'Topic removed' });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `workspaces/${WORKSPACE_ID}/topics/${id}`
      );
    }
  };

  // Settings & Branding
  const saveWorkspaceSettings: PlannerContextValue['saveWorkspaceSettings'] = async (updates) => {
    if (!user || !canManageSettings) return;

    const brandingTouched =
      updates.logoUrl !== undefined ||
      updates.logo192Url !== undefined ||
      updates.logo512Url !== undefined ||
      updates.logoMaskable512Url !== undefined ||
      updates.logoShape !== undefined ||
      updates.academyName !== undefined ||
      updates.tagline !== undefined ||
      updates.themePalette !== undefined;

    const nextLogoVersion = Math.max(
      1,
      Math.round(
        updates.logoVersion ??
          (brandingTouched ? Math.floor(Date.now()) : settings.logoVersion || 1)
      )
    );

    const merged: WorkspaceSettings = {
      ...settings,
      ...updates,
      workspaceId: WORKSPACE_ID,
      academyName:
        (updates.academyName ?? settings.academyName).trim().slice(0, 100) || 'Al Miftah Academy',
      tagline: (updates.tagline ?? settings.tagline).trim().slice(0, 160),
      logoVersion: nextLogoVersion,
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
      reminderSettings: {
        enabled: updates.reminderSettings?.enabled ?? settings.reminderSettings.enabled,
        intervalHours: Math.min(
          12,
          Math.max(
            1,
            Math.round(
              updates.reminderSettings?.intervalHours ?? settings.reminderSettings.intervalHours
            )
          )
        ),
        quietHoursStart:
          updates.reminderSettings?.quietHoursStart ?? settings.reminderSettings.quietHoursStart,
        quietHoursEnd:
          updates.reminderSettings?.quietHoursEnd ?? settings.reminderSettings.quietHoursEnd,
        browserNotifications:
          updates.reminderSettings?.browserNotifications ??
          settings.reminderSettings.browserNotifications,
      },
    };

    try {
      await Promise.all([
        updateDoc(doc(db, 'workspaces', WORKSPACE_ID, 'settings', 'workspace'), {
          academyName: merged.academyName,
          tagline: merged.tagline,
          logoUrl: merged.logoUrl,
          logoStoragePath: merged.logoStoragePath,
          logo192Url: merged.logo192Url,
          logo512Url: merged.logo512Url,
          logoMaskable512Url: merged.logoMaskable512Url,
          logo192StoragePath: merged.logo192StoragePath,
          logo512StoragePath: merged.logo512StoragePath,
          logoMaskable512StoragePath: merged.logoMaskable512StoragePath,
          logoVersion: merged.logoVersion,
          logoShape: merged.logoShape,
          themePalette: merged.themePalette,
          surfaceStyle: merged.surfaceStyle,
          rewardConfig: merged.rewardConfig,
          reminderSettings: merged.reminderSettings,
          seededDefaults: merged.seededDefaults,
          updatedAt: serverTimestamp(),
        }),
        setDoc(doc(db, 'publicBranding', WORKSPACE_ID), {
          workspaceId: WORKSPACE_ID,
          academyName: merged.academyName,
          tagline: merged.tagline,
          logoUrl: merged.logoUrl,
          logo192Url: merged.logo192Url || merged.logoUrl,
          logo512Url: merged.logo512Url || merged.logoUrl,
          logoMaskable512Url: merged.logoMaskable512Url || merged.logo512Url || merged.logoUrl,
          logoVersion: merged.logoVersion,
          logoShape: merged.logoShape,
          themePalette: merged.themePalette,
          updatedAt: serverTimestamp(),
        }),
      ]);
      savePublicBrandingCache(merged);
      setPublicBranding({
        academyName: merged.academyName,
        tagline: merged.tagline,
        logoUrl: merged.logoUrl,
        logo192Url: merged.logo192Url,
        logo512Url: merged.logo512Url,
        logoMaskable512Url: merged.logoMaskable512Url,
        logoVersion: merged.logoVersion,
        logoShape: merged.logoShape,
        themePalette: merged.themePalette,
      });
      showToast({
        type: 'success',
        title: 'Workspace settings saved',
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `workspaces/${WORKSPACE_ID}/settings/workspace`
      );
    }
  };

  const uploadAcademyLogo: PlannerContextValue['uploadAcademyLogo'] = async (
    file,
    logoShape = settings.logoShape
  ) => {
    if (!user || !canManageSettings) throw new Error('Insufficient permissions');
    if (!file.type.startsWith('image/')) {
      throw new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Logo image must be under 5 MB.');
    }

    const version = Math.floor(Date.now());
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
    const storagePath = `logos/${WORKSPACE_ID}/logo_${version}_${safeName}`;

    try {
      const storageRef = ref(storage, storagePath);
      const downloadUrl = await uploadWithFastStorageProbe(storageRef, file, {
        contentType: file.type,
        cacheControl: 'public, max-age=31536000',
      });

      let logo192Url = downloadUrl;
      let logo512Url = downloadUrl;
      let logoMaskable512Url = downloadUrl;
      let logo192StoragePath = '';
      let logo512StoragePath = '';
      let logoMaskable512StoragePath = '';

      try {
        const icons = await generatePwaIconsFromFile(file, logoShape);
        const path192 = `logos/${WORKSPACE_ID}/pwa_192_${version}.png`;
        const path512 = `logos/${WORKSPACE_ID}/pwa_512_${version}.png`;
        const pathMaskable = `logos/${WORKSPACE_ID}/pwa_maskable_512_${version}.png`;

        const ref192 = ref(storage, path192);
        const ref512 = ref(storage, path512);
        const refMaskable = ref(storage, pathMaskable);

        await Promise.all([
          uploadBytes(ref192, icons.png192, {
            contentType: 'image/png',
            cacheControl: 'public, max-age=31536000',
          }),
          uploadBytes(ref512, icons.png512, {
            contentType: 'image/png',
            cacheControl: 'public, max-age=31536000',
          }),
          uploadBytes(refMaskable, icons.maskable512, {
            contentType: 'image/png',
            cacheControl: 'public, max-age=31536000',
          }),
        ]);

        [logo192Url, logo512Url, logoMaskable512Url] = await Promise.all([
          getDownloadURL(ref192),
          getDownloadURL(ref512),
          getDownloadURL(refMaskable),
        ]);
        logo192StoragePath = path192;
        logo512StoragePath = path512;
        logoMaskable512StoragePath = pathMaskable;
      } catch (err) {
        console.warn('Fallback to original logo URL for PWA icon sizes:', err);
      }

      const oldPaths = [
        settings.logoStoragePath,
        settings.logo192StoragePath,
        settings.logo512StoragePath,
        settings.logoMaskable512StoragePath,
      ].filter(
        (p) =>
          Boolean(p) &&
          p !== storagePath &&
          p !== logo192StoragePath &&
          p !== logo512StoragePath &&
          p !== logoMaskable512StoragePath
      );
      void Promise.all(oldPaths.map((p) => removeStorageFile(p)));

      return {
        logoUrl: downloadUrl,
        logoStoragePath: storagePath,
        logo192Url,
        logo512Url,
        logoMaskable512Url,
        logo192StoragePath,
        logo512StoragePath,
        logoMaskable512StoragePath,
        logoVersion: version,
      };
    } catch (storageErr) {
      console.warn(
        'Firebase Storage unavailable for logo upload, generating Firestore-safe inline icons:',
        storageErr
      );
      const inlineIcons = await generateInlineLogoDataUrls(file, logoShape);

      const oldPaths = [
        settings.logoStoragePath,
        settings.logo192StoragePath,
        settings.logo512StoragePath,
        settings.logoMaskable512StoragePath,
      ].filter(Boolean);
      void Promise.all(oldPaths.map((p) => removeStorageFile(p)));

      return {
        logoUrl: inlineIcons.logoUrl,
        logoStoragePath: '',
        logo192Url: inlineIcons.logo192Url,
        logo512Url: inlineIcons.logo512Url,
        logoMaskable512Url: inlineIcons.logoMaskable512Url,
        logo192StoragePath: '',
        logo512StoragePath: '',
        logoMaskable512StoragePath: '',
        logoVersion: version,
      };
    }
  };

  const removeAcademyLogo = async () => {
    if (!user || !canManageSettings) return;
    const oldPaths = [
      settings.logoStoragePath,
      settings.logo192StoragePath,
      settings.logo512StoragePath,
      settings.logoMaskable512StoragePath,
    ].filter(Boolean);
    void Promise.all(oldPaths.map((p) => removeStorageFile(p)));
    await saveWorkspaceSettings({
      logoUrl: '',
      logoStoragePath: '',
      logo192Url: '',
      logo512Url: '',
      logoMaskable512Url: '',
      logo192StoragePath: '',
      logo512StoragePath: '',
      logoMaskable512StoragePath: '',
      logoVersion: Math.floor(Date.now()),
    });
  };

  const seedStarterPosts = async () => {
    if (!user || !canEditPosts) return;
    const starterPosts = buildStarterSchedulePosts(user.uid, campuses, topics, WORKSPACE_ID);
    if (starterPosts.length === 0) {
      showToast({
        type: 'error',
        title: 'Missing Campuses or Topics',
        message: 'Ensure at least one campus and topic exist first.',
      });
      return;
    }

    try {
      const batch = writeBatch(db);
      starterPosts.forEach((p) => {
        const refDoc = doc(collection(db, 'workspaces', WORKSPACE_ID, 'posts'));
        batch.set(refDoc, {
          ...p,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
      showToast({
        type: 'success',
        title: 'Monthly starter schedule created',
        message: `Added ${starterPosts.length} planned posts with linked Stories.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${WORKSPACE_ID}/posts`);
    }
  };

  return (
    <PlannerContext.Provider
      value={{
        user,
        account,
        allUsers,
        pendingUsersCount,
        isAdmin,
        canEditPosts,
        canDeletePosts,
        canManageSettings,
        authReady,
        authLoading,
        authError,
        showGoogleRedirectFallback,
        needsVerification,
        loadingData,
        publicBranding,
        settings,
        posts,
        reminderLogs,
        campuses,
        topics,
        campusMap,
        topicMap,
        rewards,
        notificationPermission,
        toast,
        dismissToast,
        showToast,
        signInWithGoogle,
        signInWithGoogleRedirect,
        signInWithEmail,
        requestAccessWithEmail,
        resendVerificationEmail,
        refreshAuthSession,
        signOutUser,
        updateOwnPendingRequest,
        approveUser,
        rejectUser,
        setUserDisabled,
        updateUserPermissions,
        updateUserRole,
        removeUserAccount,
        addPost,
        updatePost,
        deletePost,
        uploadCreativeMedia,
        removeStorageFile,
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
        requestNotificationPermission,
        sendTestReminder,
        runReminderCheckNow,
        deleteReminderLog,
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
