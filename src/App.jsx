'use client';

import { Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { AcademyLogo } from './components/AcademyLogo';
import { ApprovalsView } from './components/ApprovalsView';
import { ContentPlannerView } from './components/ContentPlannerView';
import { DashboardView } from './components/DashboardView';
import { DynamicPWAHead } from './components/DynamicPWAHead';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './components/LoginPage';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ConfirmDeleteModal } from './components/modals/ConfirmDeleteModal';
import { PostDetailModal } from './components/modals/PostDetailModal';
import { PostFormModal } from './components/modals/PostFormModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RemindersView } from './components/RemindersView';
import { RewardsView } from './components/RewardsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { DashboardSkeleton } from './components/SkeletonLoader';
import { ToastBanner } from './components/ToastBanner';
import { TopHeader } from './components/TopHeader';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { registerGlobalInstallPromptCapture } from './hooks/usePWAInstall';
import { getMonthKey, getTodayISO } from './utils/dateUtils';

function PlannerWorkspace() {
  const {
    user,
    account,
    isAdmin,
    canEditPosts,
    canDeletePosts,
    canManageSettings,
    authReady,
    loadingData,
    publicBranding,
    settings,
    posts,
    deletePost,
  } = usePlanner();

  const todayISO = getTodayISO();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [settingsTab, setSettingsTab] = useState('branding');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [activeMonthKey, setActiveMonthKey] = useState(getMonthKey(todayISO));
  const [filters, setFilters] = useState({
    search: '',
    campusId: 'all',
    topicId: 'all',
    postStatus: 'all',
    storyStatus: 'all',
    dateFilter: '',
    onlyMissingStory: false,
  });

  const [viewingPostId, setViewingPostId] = useState(null);
  const [formModalState, setFormModalState] = useState({
    isOpen: false,
    editingPost: null,
    defaultDate: todayISO,
  });
  const [deletingPost, setDeletingPost] = useState(null);

  const isAuthorizedMember = Boolean(
    user && user.emailVerified && account && (isAdmin || account.approvalStatus === 'approved')
  );

  // Guard restricted sections if permissions change
  useEffect(() => {
    if (!isAdmin && activeSection === 'approvals') {
      setActiveSection('dashboard');
    } else if (!canManageSettings && activeSection === 'settings') {
      setActiveSection('dashboard');
    }
  }, [isAdmin, canManageSettings, activeSection]);

  const viewingPost = useMemo(
    () => (viewingPostId ? posts.find((p) => p.id === viewingPostId) ?? null : null),
    [posts, viewingPostId]
  );

  if (!authReady) {
    return (
      <>
        <DynamicPWAHead />
        <div className="min-h-[100dvh] bg-[#EEF2F7] flex flex-col items-center justify-center gap-4 p-6">
          <AcademyLogo
            logoUrl={publicBranding.logoUrl}
            logoVersion={publicBranding.logoVersion}
            logoShape={publicBranding.logoShape}
            academyName={publicBranding.academyName}
            className="w-14 h-14"
          />
          <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-700" aria-hidden="true" />
            <span>Connecting to {publicBranding.academyName}...</span>
          </div>
        </div>
        <OfflineIndicator />
      </>
    );
  }

  if (!isAuthorizedMember) {
    return (
      <>
        <DynamicPWAHead />
        <LoginPage />
        <ToastBanner />
        <OfflineIndicator />
      </>
    );
  }

  const handleOpenNewPostModal = (dateForPost) => {
    if (!canEditPosts) return;
    setFormModalState({
      isOpen: true,
      editingPost: null,
      defaultDate: dateForPost || selectedDate || todayISO,
    });
  };

  const handleOpenEditPostModal = (post) => {
    if (!canEditPosts) return;
    setViewingPostId(null);
    setFormModalState({
      isOpen: true,
      editingPost: post,
      defaultDate: post.plannedDate,
    });
  };

  const handleOpenPlannerWithCampus = (campusId) => {
    setFilters((prev) => ({ ...prev, campusId }));
    setActiveSection('planner');
  };

  const handleOpenPlannerForMonth = (monthKey) => {
    setActiveMonthKey(monthKey);
    if (!selectedDate.startsWith(monthKey)) {
      setSelectedDate(`${monthKey}-01`);
    }
    setActiveSection('planner');
  };

  const handleOpenPlannerForDate = (dateKey) => {
    setSelectedDate(dateKey);
    setActiveMonthKey(getMonthKey(dateKey));
    setFilters((prev) => ({ ...prev, dateFilter: '' }));
    setActiveSection('planner');
  };

  const handleOpenSettingsTab = (tab) => {
    if (!canManageSettings) return;
    setSettingsTab(tab);
    setActiveSection('settings');
  };

  const handleConfirmDeletePost = async () => {
    if (!deletingPost || !canDeletePosts) return;
    await deletePost(deletingPost.id);
    if (viewingPostId === deletingPost.id) {
      setViewingPostId(null);
    }
    setDeletingPost(null);
  };

  const canvasBackground =
    settings.surfaceStyle === 'vibrant'
      ? 'bg-gradient-to-br from-[#EEF2F7] via-emerald-50/35 to-sky-50/40'
      : 'bg-[#EEF2F7]';

  return (
    <div className={`min-h-[100dvh] flex overflow-x-hidden ${canvasBackground} text-slate-900`}>
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onAddNewPost={() => handleOpenNewPostModal(selectedDate)}
          onOpenRewards={() => setActiveSection('rewards')}
          onOpenReminders={() => setActiveSection('reminders')}
        />

        <main className="flex-1 px-3 sm:px-5 lg:px-7 pt-3.5 sm:py-5 pb-24 lg:pb-6 max-w-[1400px] w-full mx-auto">
          {loadingData ? (
            <DashboardSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeSection === 'dashboard' && (
                  <DashboardView
                    onOpenPlannerWithCampus={handleOpenPlannerWithCampus}
                    onOpenPlannerForMonth={handleOpenPlannerForMonth}
                    onOpenPlannerForDate={handleOpenPlannerForDate}
                    onOpenReminders={() => setActiveSection('reminders')}
                    onOpenApprovals={() => {
                      if (isAdmin) setActiveSection('approvals');
                    }}
                    onViewPost={(post) => setViewingPostId(post.id)}
                    onEditPost={handleOpenEditPostModal}
                  />
                )}

                {activeSection === 'planner' && (
                  <ContentPlannerView
                    selectedDate={selectedDate}
                    activeMonthKey={activeMonthKey}
                    filters={filters}
                    onChangeSelectedDate={setSelectedDate}
                    onChangeActiveMonth={setActiveMonthKey}
                    onChangeFilters={setFilters}
                    onAddPostForDate={(date) => handleOpenNewPostModal(date)}
                    onViewPost={(post) => setViewingPostId(post.id)}
                    onEditPost={handleOpenEditPostModal}
                    onDeletePost={(post) => {
                      if (canDeletePosts) setDeletingPost(post);
                    }}
                  />
                )}

                {activeSection === 'reminders' && (
                  <RemindersView
                    onViewPost={(post) => setViewingPostId(post.id)}
                    onEditPost={handleOpenEditPostModal}
                    onOpenReminderSettings={() => handleOpenSettingsTab('reminders')}
                  />
                )}

                {activeSection === 'approvals' && isAdmin && <ApprovalsView />}

                {activeSection === 'rewards' && (
                  <RewardsView
                    onOpenRewardSettings={() => handleOpenSettingsTab('theme')}
                    onOpenPlanner={() => setActiveSection('planner')}
                  />
                )}

                {activeSection === 'settings' && canManageSettings && (
                  <SettingsView activeTab={settingsTab} onChangeTab={setSettingsTab} />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* View Post & Story Details Modal */}
      <PostDetailModal
        post={viewingPost}
        onClose={() => setViewingPostId(null)}
        onEdit={handleOpenEditPostModal}
        onDelete={(post) => {
          if (canDeletePosts) setDeletingPost(post);
        }}
      />

      {/* Add / Edit Post & Story Modal */}
      <PostFormModal
        isOpen={formModalState.isOpen}
        editingPost={formModalState.editingPost}
        defaultDate={formModalState.defaultDate}
        onClose={() =>
          setFormModalState((prev) => ({ ...prev, isOpen: false, editingPost: null }))
        }
        onSaved={(savedDate) => {
          setSelectedDate(savedDate);
          setActiveMonthKey(getMonthKey(savedDate));
        }}
      />

      {/* Confirm Delete Post Modal */}
      <ConfirmDeleteModal
        isOpen={Boolean(deletingPost)}
        title="Delete Content Post & Story"
        description={
          deletingPost
            ? `Are you sure you want to delete "${deletingPost.title}" scheduled for ${deletingPost.plannedDate}? Its linked Story and uploaded media will also be removed. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Post"
        onConfirm={() => void handleConfirmDeletePost()}
        onCancel={() => setDeletingPost(null)}
      />

      <MobileBottomNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onAddNewPost={() => handleOpenNewPostModal(selectedDate)}
      />
      <DynamicPWAHead />
      <ToastBanner />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    registerGlobalInstallPromptCapture();
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error) => {
        console.warn('Service worker registration skipped:', error);
      });
    }
  }, []);

  return (
    <ErrorBoundary>
      <PlannerProvider>
        <PlannerWorkspace />
      </PlannerProvider>
    </ErrorBoundary>
  );
}
