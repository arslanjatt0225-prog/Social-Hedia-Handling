import { useMemo, useState } from 'react';
import { ContentPlannerView } from './components/ContentPlannerView';
import { DashboardView } from './components/DashboardView';
import { ConfirmDeleteModal } from './components/modals/ConfirmDeleteModal';
import { PostDetailModal } from './components/modals/PostDetailModal';
import { PostFormModal } from './components/modals/PostFormModal';
import { Sidebar } from './components/Sidebar';
import { TaxonomyManagerView } from './components/TaxonomyManagerView';
import { TopHeader } from './components/TopHeader';
import { PlannerProvider, usePlanner } from './context/PlannerContext';
import { ActiveSection, ContentPost, PlannerFilters, PostStatus } from './types/planner';
import { getMonthKey, TODAY_ISO } from './utils/dateUtils';

function PlannerWorkspace() {
  const { posts, topicMap, deletePost, resetSampleData } = usePlanner();

  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [activeMonthKey, setActiveMonthKey] = useState<string>(getMonthKey(TODAY_ISO));
  const [filters, setFilters] = useState<PlannerFilters>({
    search: '',
    campusId: 'all',
    topicId: 'all',
    status: 'all',
    dateFilter: '',
  });

  // Modal states
  const [viewingPostId, setViewingPostId] = useState<string | null>(null);
  const [formModalState, setFormModalState] = useState<{
    isOpen: boolean;
    editingPost: ContentPost | null;
    defaultDate: string;
  }>({
    isOpen: false,
    editingPost: null,
    defaultDate: TODAY_ISO,
  });
  const [deletingPost, setDeletingPost] = useState<ContentPost | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const viewingPost = useMemo(
    () => (viewingPostId ? posts.find((p) => p.id === viewingPostId) ?? null : null),
    [posts, viewingPostId]
  );

  const totalDonePosts = useMemo(
    () => posts.filter((p) => p.status === PostStatus.PostDone).length,
    [posts]
  );

  const handleOpenNewPostModal = (dateForPost?: string) => {
    setFormModalState({
      isOpen: true,
      editingPost: null,
      defaultDate: dateForPost || selectedDate || TODAY_ISO,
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

  const handleConfirmDeletePost = () => {
    if (!deletingPost) return;
    deletePost(deletingPost.id);
    if (viewingPostId === deletingPost.id) {
      setViewingPostId(null);
    }
    setDeletingPost(null);
  };

  const handleConfirmResetData = () => {
    resetSampleData();
    setSelectedDate(TODAY_ISO);
    setActiveMonthKey(getMonthKey(TODAY_ISO));
    setFilters({
      search: '',
      campusId: 'all',
      topicId: 'all',
      status: 'all',
      dateFilter: '',
    });
    setConfirmResetOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        totalPosts={posts.length}
        donePosts={totalDonePosts}
        onRequestReset={() => {
          setMobileMenuOpen(false);
          setConfirmResetOpen(true);
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onAddNewPost={() => handleOpenNewPostModal(selectedDate)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              onOpenPlannerWithCampus={handleOpenPlannerWithCampus}
              onOpenPlannerForMonth={handleOpenPlannerForMonth}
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

          {activeSection === 'taxonomy' && <TaxonomyManagerView />}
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
        onConfirm={handleConfirmDeletePost}
        onCancel={() => setDeletingPost(null)}
      />

      {/* Confirm Reset Sample Data Modal */}
      <ConfirmDeleteModal
        isOpen={confirmResetOpen}
        title="Reset to Sample Data"
        description="This will restore the default Al Miftah Academy sample campuses, topics, and scheduled posts, replacing any edits made in this browser."
        confirmLabel="Reset Data"
        onConfirm={handleConfirmResetData}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <PlannerProvider>
      <PlannerWorkspace />
    </PlannerProvider>
  );
}
