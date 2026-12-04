import {
  Ban,
  CheckCircle2,
  Clock,
  Shield,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { UserAccount, UserPermissions } from '../types/planner';
import { isBootstrapAdminEmail } from '../utils/authConfig';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';

export function ApprovalsView() {
  const {
    user,
    allUsers,
    approveUser,
    rejectUser,
    setUserDisabled,
    updateUserPermissions,
    removeUserAccount,
  } = usePlanner();

  const [tab, setTab] = useState<'pending' | 'approved' | 'other' | 'all'>('pending');
  const [deletingTarget, setDeletingTarget] = useState<UserAccount | null>(null);

  const counts = useMemo(() => {
    const pending = allUsers.filter((u) => u.approvalStatus === 'pending').length;
    const approved = allUsers.filter((u) => u.approvalStatus === 'approved').length;
    const other = allUsers.filter(
      (u) => u.approvalStatus === 'rejected' || u.approvalStatus === 'disabled'
    ).length;
    return { pending, approved, other, all: allUsers.length };
  }, [allUsers]);

  const filtered = useMemo(() => {
    if (tab === 'pending') return allUsers.filter((u) => u.approvalStatus === 'pending');
    if (tab === 'approved') return allUsers.filter((u) => u.approvalStatus === 'approved');
    if (tab === 'other') {
      return allUsers.filter(
        (u) => u.approvalStatus === 'rejected' || u.approvalStatus === 'disabled'
      );
    }
    return allUsers;
  }, [allUsers, tab]);

  const togglePermission = (
    target: UserAccount,
    key: keyof UserPermissions
  ) => {
    const next: UserPermissions = {
      ...target.permissions,
      [key]: !target.permissions[key],
    };
    void updateUserPermissions(target.uid, next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            Team Access &amp; Approvals
          </h2>
          <p className="text-xs text-slate-500">
            Approve incoming team requests and control who can create, edit, delete, or manage settings.
          </p>
        </div>

        <div className="flex items-center p-1 bg-white border border-slate-200 rounded-2xl sm:rounded-xl shadow-xs w-full sm:w-auto overflow-x-auto no-scrollbar gap-1">
          {(
            [
              { id: 'pending', label: `Pending (${counts.pending})` },
              { id: 'approved', label: `Approved (${counts.approved})` },
              { id: 'other', label: `Blocked (${counts.other})` },
              { id: 'all', label: `All (${counts.all})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded-xl sm:rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] sm:min-h-0 ${
                tab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-1.5 shadow-xs">
          <UserCheck className="w-7 h-7 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-800">
            {tab === 'pending' ? 'No pending approval requests' : 'No accounts in this view'}
          </p>
          <p className="text-xs text-slate-500">
            When team members submit access requests from the login screen, they appear here for review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filtered.map((member) => {
            const isSelf = member.uid === user?.uid;
            const isBootAdmin = isBootstrapAdminEmail(member.email);

            return (
              <div
                key={member.uid}
                className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {member.displayName}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                          member.approvalStatus === 'approved'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : member.approvalStatus === 'pending'
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-rose-50 border-rose-200 text-rose-800'
                        }`}
                      >
                        {member.approvalStatus === 'approved' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : member.approvalStatus === 'pending' ? (
                          <Clock className="w-3 h-3" />
                        ) : (
                          <Ban className="w-3 h-3" />
                        )}
                        <span className="capitalize">{member.approvalStatus}</span>
                      </span>

                      {(member.role === 'admin' || isBootAdmin) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-50 border border-indigo-200 text-indigo-800">
                          <Shield className="w-3 h-3" />
                          <span>Admin</span>
                        </span>
                      )}

                      {isSelf && (
                        <span className="text-[11px] font-medium text-slate-400">(You)</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{member.email}</p>
                    {member.requestMessage && (
                      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 mt-2">
                        &ldquo;{member.requestMessage}&rdquo;
                      </p>
                    )}
                  </div>

                  {/* Quick Decision Actions */}
                  {!isBootAdmin && !isSelf && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {member.approvalStatus === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void approveUser(member.uid, {
                                canCreateEditPosts: true,
                                canDeletePosts: false,
                                canManageSettings: false,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                          >
                            Approve (Editor)
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void approveUser(member.uid, {
                                canCreateEditPosts: false,
                                canDeletePosts: false,
                                canManageSettings: false,
                              })
                            }
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                          >
                            Approve (Viewer)
                          </button>
                          <button
                            type="button"
                            onClick={() => void rejectUser(member.uid)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </>
                      )}

                      {member.approvalStatus === 'approved' && (
                        <button
                          type="button"
                          onClick={() => void setUserDisabled(member.uid, true)}
                          className="px-2.5 py-1.5 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 text-xs font-semibold"
                        >
                          Disable
                        </button>
                      )}

                      {(member.approvalStatus === 'rejected' ||
                        member.approvalStatus === 'disabled') && (
                        <button
                          type="button"
                          onClick={() =>
                            void approveUser(member.uid, {
                              canCreateEditPosts: true,
                              canDeletePosts: false,
                              canManageSettings: false,
                            })
                          }
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Re-Approve
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeletingTarget(member)}
                        aria-label={`Remove ${member.displayName}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 inline-flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Granular Permission Controls for Approved Non-Admin Members */}
                {member.approvalStatus === 'approved' && member.role !== 'admin' && !isBootAdmin && (
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3 text-xs">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                      Permissions:
                    </span>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:p-0 rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent border border-slate-200/80 sm:border-0">
                      <input
                        type="checkbox"
                        checked={member.permissions.canCreateEditPosts}
                        onChange={() => togglePermission(member, 'canCreateEditPosts')}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                      />
                      <span className="text-slate-700 font-medium">Create &amp; Edit Posts/Stories</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:p-0 rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent border border-slate-200/80 sm:border-0">
                      <input
                        type="checkbox"
                        checked={member.permissions.canDeletePosts}
                        onChange={() => togglePermission(member, 'canDeletePosts')}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                      />
                      <span className="text-slate-700 font-medium">Delete Posts</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:p-0 rounded-xl sm:rounded-none bg-slate-50 sm:bg-transparent border border-slate-200/80 sm:border-0">
                      <input
                        type="checkbox"
                        checked={member.permissions.canManageSettings}
                        onChange={() => togglePermission(member, 'canManageSettings')}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                      />
                      <span className="text-slate-700 font-medium">Manage Settings &amp; Campuses</span>
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deletingTarget)}
        title="Remove Team Account"
        description={
          deletingTarget
            ? `Remove "${deletingTarget.displayName}" (${deletingTarget.email}) from the workspace? They will lose access immediately.`
            : ''
        }
        confirmLabel="Remove User"
        onConfirm={() => {
          if (deletingTarget) {
            void removeUserAccount(deletingTarget.uid);
            setDeletingTarget(null);
          }
        }}
        onCancel={() => setDeletingTarget(null)}
      />
    </div>
  );
}
