import { Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { AcademyLogo } from './components/AcademyLogo';
import { ContentPlannerView } from './components/ContentPlannerView';
import { DailyTrackingView } from './components/DailyTrackingView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './components/LoginPage';
import { ConfirmDeleteModal } from './components/modals/ConfirmDeleteModal';
import { PostDetailModal } from './components/modals/PostDetailModal';
import { PostFormModal } from './components/modals/PostFormModal';
import { RewardsView } from './components/RewardsView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { DashboardSkeleton } from './components/SkeletonLoader';
import { ToastBanner } from './components/ToastBanner';
import { TopHeader } from './components/TopHeader';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { ActiveSection, ContentPost, PlannerFilters, SettingsTab } from './types/planner';
import { getMonthKey, getTodayISO } from './utils/dateUtils';

function PlannerWorkspace() {
  const {
    user,
    authReady,
    loadingData,
    publicBranding,
    settings,
    posts,
    topicMap,
    deletePost,
  } = usePlanner();

  const todayISO = getTodayISO();
  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('branding');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [trackingDate, setTrackingDate] = useState<string>(todayISO);
  const [activeMonthKey, setActiveMonthKey] = useState<string>(getMonthKey(todayISO));
  const [filters, setFilters] = useState<PlannerFilters>({
    search: '',
    campusId: 'all',
    topicId: 'all',
    status: 'all',
    dateFilter: '',
  });

  const [viewingPostId, setViewingPostId] = useState<string | null>(null);
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean;
    editingPost: ContentPost | null;
    defaultDate: string;
  }>({
    isOpen: false,
    editingPost: null,
    defaultDate: todayISO,
  });
  const [deletingPost, setDeletingPost] = useState<ContentPost | null>(null);

  useEffect(() => {
    const titleName = user ? settings.academyName : publicBranding.academyName;
    document.title = `${titleName} - Social Media Content Planner`;
  }, [user, settings.academyName, publicBranding.academyName]);

  const viewingPost = useMemo(
    () => (viewingPostId ? posts.find((p) => p.id === viewingPostId) ?? null : null),
    [posts, viewingPostId]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#EEF2F7] flex flex-col items-center justify-center gap-4 p-6">
        <AcademyLogo
          logoUrl={publicBranding.logoUrl}
          logoShape={publicBranding.logoShape}
          academyName={publicBranding.academyName}
          className="w-14 h-14"
        />
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-700" aria-hidden="true" />
          <span>Connecting to {publicBranding.academyName}...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginPage />
        <ToastBanner />
      </>
    );
  }

  const handleOpenNewPostModal = (dateForPost?: string) => {
    setFormModalState({
      isOpen: true,
      editingPost: null,
      defaultDate: dateForPost || selectedDate || todayISO,
    });
  };

  const handleOpenEditPostModal = (post: ContentPost) => {
    setViewingPostId(null);
    setFormModalState({
      isOpen: true,
      editingPost: post,
      defaultDate: post.plannedDate,
    });
  };

  const handleOpenPlannerWithCampus = (campusId: string) => {
    setFilters((prev) => ({ ...prev, campusId }));
    setActiveSection('planner');
  };

  const handleOpenPlannerForMonth = (monthKey: string) => {
    setActiveMonthKey(monthKey);
    if (!selectedDate.startsWith(monthKey)) {
      setSelectedDate(`${monthKey}-01`);
    }
    setActiveSection('planner');
  };

  const handleOpenPlannerForDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveMonthKey(getMonthKey(dateKey));
    setFilters((prev) => ({ ...prev, dateFilter: '' }));
    setActiveSection('planner');
  };

  const handleOpenDailyTracking = (dateKey?: string) => {
    if (dateKey) setTrackingDate(dateKey);
    setActiveSection('daily-tracking');
  };

  const handleOpenSettingsTab = (tab: SettingsTab) => {
    setSettingsTab(tab);
    setActiveSection('settings');
  };

  const handleConfirmDeletePost = async () => {
    if (!deletingPost) return;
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
    <div className={`min-h-screen flex ${canvasBackground} text-slate-900`}>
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
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {loadingData ? (
            <DashboardSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeSection === 'dashboard' && (
                  <DashboardView
                    onOpenPlannerWithCampus={handleOpenPlannerWithCampus}
                    onOpenPlannerForMonth={handleOpenPlannerForMonth}
                    onOpenPlannerForDate={handleOpenPlannerForDate}
                    onOpenDailyTracking={handleOpenDailyTracking}
                    onOpenRewards={() => setActiveSection('rewards')}
                    onOpenSettingsTab={handleOpenSettingsTab}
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
                    onDeletePost={(post) => setDeletingPost(post)}
                  />
                )}

                {activeSection === 'daily-tracking' && (
                  <DailyTrackingView
                    selectedDate={trackingDate}
                    onChangeSelectedDate={setTrackingDate}
                  />
                )}

                {activeSection === 'rewards' && (
                  <RewardsView
                    onOpenRewardSettings={() => handleOpenSettingsTab('rewards')}
                    onOpenPlanner={() => setActiveSection('planner')}
                  />
                )}

                {activeSection === 'settings' && (
                  <SettingsView activeTab={settingsTab} onChangeTab={setSettingsTab} />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* View Post Details Modal */}
      <PostDetailModal
        post={viewingPost}
        onClose={() => setViewingPostId(null)}
        onEdit={handleOpenEditPostModal}
        onDelete={(post) => setDeletingPost(post)}
      />

      {/* Add / Edit Post Modal */}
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
        title="Delete Content Post"
        description={
          deletingPost
            ? `Are you sure you want to delete the post "${
                topicMap.get(deletingPost.topicId)?.name ?? 'Untitled Post'
              }" planned for ${deletingPost.plannedDate}? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Post"
        onConfirm={() => void handleConfirmDeletePost()}
        onCancel={() => setDeletingPost(null)}
      />

      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlannerProvider>
        <PlannerWorkspace />
      </PlannerProvider>
    </ErrorBoundary>
  );
}
