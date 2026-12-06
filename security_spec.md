# Security Specification — Little Home

## 1. Data Invariants
1. **Strict Private Inventory**: No home, room, furniture, item, or photo document is ever publicly readable. Only verified, approved members listed in `/homes/{homeId}/members/{request.auth.uid}` can read or modify inventory inside `{homeId}`.
2. **Invite-Gated Membership**: A user cannot add themselves to `/homes/{homeId}/members/{uid}` unless they are either creating a new home with `ownerId == request.auth.uid` or atomically accepting a `pending` document in `/homeInvites/{inviteId}` whose `invitedEmail` matches `request.auth.token.email` (with `email_verified == true`).
3. **PII Isolation**: User email addresses are stored exclusively in `/users/{userId}` (owner-only) and `/homeInvites/{inviteId}` (visible only to `homeOwnerId` or the `invitedEmail` holder). Member records in `/homes/{homeId}/members/{memberId}` contain only non-PII `displayName` and `role`.
4. **Relational Integrity**: Every `Furniture` document references an existing `Room` in the same home (`existsAfter`), and every `InventoryItem` references an existing `Room` and `Furniture` in the same home (`existsAfter`).
5. **Immutable Identity & Server Timestamps**: `uid`, `ownerId`, `createdBy`, `id`, and `createdAt` cannot be forged or modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Terminal Invite Locking**: Once a `HomeInvite` transitions from `pending` to `accepted` or `revoked`, no further status updates are permitted.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read**: `get(/homes/home1/items/item1)` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-Home Snooping**: Signed-in user B (not in `home1/members`) attempts `list(/homes/home1/items)` -> `PERMISSION_DENIED`.
3. **Self-Assigned Membership**: User B attempts `create(/homes/home1/members/userB)` with `role: 'owner'` and no invite -> `PERMISSION_DENIED`.
4. **Unverified Email Invite Acceptance**: User B with `email_verified: false` attempts to accept an invite for `userB@example.com` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Member attempts `create` or `update` on an item adding `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`).
6. **ID Poisoning**: Attacker attempts `create(/homes/home1/rooms/../../evil)` or a 500-char ID -> `PERMISSION_DENIED` (`isValidId`).
7. **Timestamp Forgery**: Member creates an item with backdated `createdAt` instead of `serverTimestamp()` -> `PERMISSION_DENIED` (`incoming().createdAt == request.time`).
8. **Orphaned Item Write**: Member creates an item pointing to a non-existent `furnitureId` -> `PERMISSION_DENIED` (`existsAfter`).
9. **PII Leak Read**: Non-owner family member attempts `get(/users/ownerUid)` -> `PERMISSION_DENIED`.
10. **Invite Replay / Terminal State Bypass**: User B attempts to revert an `accepted` or `revoked` invite back to `pending` -> `PERMISSION_DENIED`.
11. **Oversized Photo / Denial of Wallet**: Member uploads a 900KB `dataUrl` to `/homes/home1/photos/p1` -> `PERMISSION_DENIED` (`size() <= 160000`).
12. **Blanket Home Enumeration**: Signed-in user attempts `list(/homes)` -> `PERMISSION_DENIED` (`allow list: if false`).
