# Security Specification — Al Miftah Academy Social Media Content Planner

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Verified Email Requirement**: All authenticated reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Self-Assigned Roles or Approval**: Only bootstrap admins (`arslanjatt@gmail.com` and `arslanjatt0225@gmail.com` with verified email) can create an `admin` / `approved` user record for themselves. All other new accounts MUST create with `role: 'user'`, `approvalStatus: 'pending'`, `permissions: { canCreateEditPosts: false, canDeletePosts: false, canManageSettings: false }`, and empty review fields.
4. **Pending / Rejected / Disabled Isolation**: Unapproved (`pending`, `rejected`, `disabled`) users cannot read, list, create, update, or delete any document under `/workspaces/{workspaceId}/...` or list `/users`.
5. **Permission Enforcement**:
   - Approved `Viewer` users (`canCreateEditPosts: false`) can read workspace data only; writes are rejected by Firestore rules.
   - Approved `Editor` users (`canCreateEditPosts: true`) can create/update posts and reminder logs, and delete posts only if `canDeletePosts == true`.
   - Only `isAdmin()` can approve/reject/disable/delete users or change user roles and permissions.
6. **Immutability & Timestamps**: `uid`, `workspaceId`, `createdBy`, and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict Schema & Bounds**: Every document enforces `hasAll` and `hasOnly` key checks, string `.size()` bounds, enum allowlists (`WorkflowStatus`, `PostType`, `approvalStatus`), and regex ID validation (`^[a-zA-Z0-9_\\-]+$`).

## 2. Adversarial Payload Matrix ("Dirty Dozen")
1. **Self-Approval Injection**: Non-admin user attempts `setDoc('/users/u1', { role: 'user', approvalStatus: 'approved', ... })` -> DENIED.
2. **Privilege Escalation**: Non-admin user attempts `setDoc('/users/u1', { role: 'admin', approvalStatus: 'approved', ... })` -> DENIED.
3. **Self-Permission Tampering**: Approved viewer user attempts `updateDoc('/users/u1', { permissions: { canCreateEditPosts: true, ... } })` -> DENIED.
4. **Pending User Workspace Scrape**: Pending user queries `collection(db, '/workspaces/almiftah/posts')` -> DENIED.
5. **Email Spoofing**: Unverified account with admin email attempts read/write -> DENIED (`email_verified == true` check).
6. **Shadow Field Injection**: Approved editor adds `extraFlag: true` to a `ContentPost` -> DENIED (`hasOnly` check).
7. **Invalid Workflow Status**: User writes `postStatus: 'HackedStatus'` or `storyStatus: 'Invalid'` -> DENIED.
8. **XSS URL Injection**: User writes `postCreativeUrl: 'javascript:alert(1)'` -> DENIED (`https://` check).
9. **Viewer Mutation Attempt**: Approved user with `canCreateEditPosts: false` tries `setDoc` on a post -> DENIED.
10. **Cross-Workspace Poisoning**: User tries writing to `/workspaces/other/posts/p1` -> DENIED (`workspaceId == 'almiftah'`).
11. **Timestamp Forgery**: Client sends past ISO/timestamp for `createdAt` instead of `serverTimestamp()` -> DENIED.
12. **ID Poisoning**: Client writes document with 500-char ID or `/../` characters -> DENIED (`isValidId`).
