/**
 * Phase 0 Payload-First Security TDD Spec Runner
 * Documents the 12 adversarial payloads tested against Firestore Security Rules.
 * Note: Intended for execution with @firebase/rules-unit-testing in an emulator environment.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated Read on Inventory Item', path: '/homes/home_1/items/item_1', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Non-Member List Query on Home Rooms', path: '/homes/home_1/rooms', op: 'list', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Self-Assigned Membership Without Valid Invite', path: '/homes/home_1/members/attacker_uid', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified Email Accepting Family Invite', path: '/homeInvites/inv_1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow Ghost Field (isAdmin: true) on Item Create', path: '/homes/home_1/items/item_2', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Invalid ID Characters / Oversized Doc ID', path: '/homes/home_1/rooms/invalid.id$123', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Client-Forged createdAt Timestamp', path: '/homes/home_1/rooms/room_2', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Orphaned InventoryItem Referencing Missing Furniture', path: '/homes/home_1/items/item_3', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Cross-User PII Read on /users/{otherUid}', path: '/users/owner_uid', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Re-opening a Revoked/Accepted Invite', path: '/homeInvites/inv_1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Oversized Photo Payload (>160KB)', path: '/homes/home_1/photos/photo_1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket Collection List on /homes', path: '/homes', op: 'list', expected: 'PERMISSION_DENIED' },
] as const;
