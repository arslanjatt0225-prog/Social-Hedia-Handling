# Firestore Security Specification

## Data Invariants
1. Every document in `/users/{userId}` and its subcollections (`settings`, `campuses`, `topics`, `posts`) belongs strictly to `userId` (`request.auth.uid == userId`) with `email_verified == true`.
2. `UserProfile` (`uid`), `WorkspaceSettings`, `Campus`, `Topic`, and `ContentPost` (`ownerId`, `createdAt`) are immutable once created.
3. All `createdAt` and `updatedAt` timestamps must match `request.time`.
4. Every `ContentPost` created must reference an existing `Campus` and `Topic` under the same `userId` (`exists()`), and validate `plannedDate` (`YYYY-MM-DD`), `status`, `postType`, and `pointsAwarded` (`0 <= pointsAwarded <= 1000`).
5. No blanket unauthenticated reads, no cross-user list queries, and no extra shadow fields allowed (`hasOnly`).

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/users/{uid}/posts/{postId}` -> `PERMISSION_DENIED`.
2. Cross-user read/get/list of another user's `/users/{otherUid}/posts` -> `PERMISSION_DENIED`.
3. Identity spoofing on create (`ownerId: otherUid` under `/users/{myUid}/posts/p1`) -> `PERMISSION_DENIED`.
4. Unverified email token (`email_verified: false`) writing to `/users/{uid}/settings/workspace` -> `PERMISSION_DENIED`.
5. Shadow/ghost field injection (`isAdmin: true` or `extraField: "x"`) on `create` or `update` -> `PERMISSION_DENIED`.
6. Oversized document ID (`150` chars or invalid characters `../bad`) -> `PERMISSION_DENIED`.
7. Client timestamp spoofing (`createdAt` != `request.time` or `updatedAt` != `request.time`) -> `PERMISSION_DENIED`.
8. Mutating immutable `ownerId` or `createdAt` on `update` -> `PERMISSION_DENIED`.
9. Oversized `captionNotes` (> 2000 chars) or `academyName` (> 100 chars) -> `PERMISSION_DENIED`.
10. Invalid `pointsAwarded` (negative `-50` or excessive `999999` or string `"100"`) -> `PERMISSION_DENIED`.
11. Orphaned `ContentPost` pointing to non-existent `campusId` or `topicId` -> `PERMISSION_DENIED`.
12. Invalid `status` (`"Approved"`) or invalid `plannedDate` (`"2026/12/02"`) -> `PERMISSION_DENIED`.
