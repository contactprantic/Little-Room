import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FURNITURE_PRESETS,
  ROOM_PRESETS,
  SCHEMA_LIMITS,
  type Compartment,
  type FurnitureCategory,
  type FurnitureDoc,
  type HomeBackupBundle,
  type HomeDoc,
  type HomeInvite,
  type HomeMember,
  type IllustrationStyle,
  type InventoryItemDoc,
  type PhotoAssetDoc,
  type RoomDoc,
  type RoomType,
} from '../types/inventory';
import { buildSampleHomeData } from './sampleHome';

export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`;
}

function clampText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = clampText(
      user.displayName || user.email?.split('@')[0] || 'Family Member',
      SCHEMA_LIMITS.DISPLAY_NAME_MAX,
    );
    const email = clampText(user.email || '', SCHEMA_LIMITS.EMAIL_MAX);
    const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        email,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
    } else {
      const payload: Record<string, unknown> = {
        email,
        displayName,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createNewHome(
  user: User,
  homeName: string,
  includeSampleData: boolean,
): Promise<string> {
  const homeId = makeSafeId('home');
  const cleanName = clampText(homeName || 'Our Little Home', SCHEMA_LIMITS.HOME_NAME_MAX);
  const displayName = clampText(
    user.displayName || user.email?.split('@')[0] || 'Owner',
    SCHEMA_LIMITS.DISPLAY_NAME_MAX,
  );

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'homes', homeId), {
      id: homeId,
      name: cleanName,
      ownerId: user.uid,
      hasSampleData: includeSampleData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'homes', homeId, 'members', user.uid), {
      uid: user.uid,
      displayName,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', user.uid, 'homeRefs', homeId), {
      homeId,
      name: cleanName,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });

    if (includeSampleData) {
      const sample = buildSampleHomeData(user.uid);
      for (const room of sample.rooms) {
        batch.set(doc(db, 'homes', homeId, 'rooms', room.id), {
          ...room,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const furn of sample.furniture) {
        batch.set(doc(db, 'homes', homeId, 'furniture', furn.id), {
          ...furn,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const item of sample.items) {
        batch.set(doc(db, 'homes', homeId, 'items', item.id), {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch.update(doc(db, 'users', user.uid), {
      activeHomeId: homeId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return homeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homes/${homeId}`);
  }
}

export async function renameHome(
  userUid: string,
  homeId: string,
  newName: string,
): Promise<void> {
  const cleanName = clampText(newName, SCHEMA_LIMITS.HOME_NAME_MAX);
  if (!cleanName) throw new Error('Home name cannot be empty.');
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'homes', homeId), {
      name: cleanName,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', userUid, 'homeRefs', homeId), {
      name: cleanName,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `homes/${homeId}`);
  }
}

export async function setActiveHomePreference(userUid: string, homeId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', userUid), {
      activeHomeId: homeId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${userUid}`);
  }
}

export async function sendFamilyInvite(
  user: User,
  home: HomeDoc,
  emailInput: string,
): Promise<void> {
  const invitedEmail = clampText(emailInput.toLowerCase(), SCHEMA_LIMITS.EMAIL_MAX);
  if (!invitedEmail || !invitedEmail.includes('@')) {
    throw new Error('Please enter a valid Google email address.');
  }
  if (user.email && invitedEmail === user.email.toLowerCase()) {
    throw new Error('You are already a member of this home.');
  }

  const inviteId = makeSafeId('inv');
  const invitedByName = clampText(
    user.displayName || user.email || 'Home Owner',
    SCHEMA_LIMITS.DISPLAY_NAME_MAX,
  );

  try {
    await setDoc(doc(db, 'homeInvites', inviteId), {
      id: inviteId,
      homeId: home.id,
      homeName: clampText(home.name, SCHEMA_LIMITS.HOME_NAME_MAX),
      homeOwnerId: user.uid,
      invitedEmail,
      invitedByName,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homeInvites/${inviteId}`);
  }
}

export async function revokeFamilyInvite(inviteId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'homeInvites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `homeInvites/${inviteId}`);
  }
}

export async function acceptFamilyInvite(user: User, invite: HomeInvite): Promise<void> {
  const displayName = clampText(
    user.displayName || user.email?.split('@')[0] || 'Family Member',
    SCHEMA_LIMITS.DISPLAY_NAME_MAX,
  );

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'homeInvites', invite.id), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'homes', invite.homeId, 'members', user.uid), {
      uid: user.uid,
      displayName,
      role: 'member',
      inviteId: invite.id,
      joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', user.uid, 'homeRefs', invite.homeId), {
      homeId: invite.homeId,
      name: clampText(invite.homeName, SCHEMA_LIMITS.HOME_NAME_MAX),
      role: 'member',
      joinedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', user.uid), {
      activeHomeId: invite.homeId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homeInvites/${invite.id}`);
  }
}

export async function removeFamilyMember(homeId: string, memberUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'homes', homeId, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homes/${homeId}/members/${memberUid}`);
  }
}

export async function leaveSharedHome(userUid: string, homeId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'homes', homeId, 'members', userUid));
    batch.delete(doc(db, 'users', userUid, 'homeRefs', homeId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homes/${homeId}/members/${userUid}`);
  }
}

// ---------------------------------------------------------
// Rooms
// ---------------------------------------------------------
export async function addRoom(
  homeId: string,
  userUid: string,
  input: {
    name: string;
    type: RoomType;
    floor: number;
    gridSlot: number;
    wallColor?: string;
    floorColor?: string;
  },
): Promise<string> {
  const roomId = makeSafeId('room');
  const preset = ROOM_PRESETS[input.type];
  const name = clampText(input.name || preset.label, SCHEMA_LIMITS.ROOM_NAME_MAX);
  try {
    await setDoc(doc(db, 'homes', homeId, 'rooms', roomId), {
      id: roomId,
      name,
      type: input.type,
      floor: Math.max(0, Math.min(2, Math.round(input.floor))),
      gridSlot: Math.max(0, Math.min(24, Math.round(input.gridSlot))),
      wallColor: input.wallColor || preset.wallColor,
      floorColor: input.floorColor || preset.floorColor,
      lampOn: true,
      isSample: false,
      createdBy: userUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homes/${homeId}/rooms/${roomId}`);
  }
}

export async function updateRoom(
  homeId: string,
  roomId: string,
  patch: Partial<Pick<RoomDoc, 'name' | 'type' | 'floor' | 'gridSlot' | 'wallColor' | 'floorColor' | 'lampOn' | 'isSample'>>,
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) payload.name = clampText(patch.name, SCHEMA_LIMITS.ROOM_NAME_MAX);
  if (patch.type !== undefined) payload.type = patch.type;
  if (patch.floor !== undefined) payload.floor = Math.max(0, Math.min(2, Math.round(patch.floor)));
  if (patch.gridSlot !== undefined) payload.gridSlot = Math.max(0, Math.min(24, Math.round(patch.gridSlot)));
  if (patch.wallColor !== undefined) payload.wallColor = patch.wallColor;
  if (patch.floorColor !== undefined) payload.floorColor = patch.floorColor;
  if (patch.lampOn !== undefined) payload.lampOn = patch.lampOn;
  if (patch.isSample !== undefined) payload.isSample = patch.isSample;

  try {
    await updateDoc(doc(db, 'homes', homeId, 'rooms', roomId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `homes/${homeId}/rooms/${roomId}`);
  }
}

export async function deleteRoomCascade(
  homeId: string,
  roomId: string,
  furnitureInRoom: FurnitureDoc[],
  itemsInRoom: InventoryItemDoc[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of itemsInRoom) {
      batch.delete(doc(db, 'homes', homeId, 'items', item.id));
      if (item.photoId) {
        batch.delete(doc(db, 'homes', homeId, 'photos', item.photoId));
      }
    }
    for (const furn of furnitureInRoom) {
      batch.delete(doc(db, 'homes', homeId, 'furniture', furn.id));
      if (furn.photoId) {
        batch.delete(doc(db, 'homes', homeId, 'photos', furn.photoId));
      }
    }
    batch.delete(doc(db, 'homes', homeId, 'rooms', roomId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homes/${homeId}/rooms/${roomId}`);
  }
}

// ---------------------------------------------------------
// Photos
// ---------------------------------------------------------
export async function savePhotoAsset(
  homeId: string,
  userUid: string,
  photo: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' | 'image/png'; width: number; height: number },
): Promise<string> {
  const photoId = makeSafeId('photo');
  if (photo.dataUrl.length > SCHEMA_LIMITS.PHOTO_DATA_URL_MAX) {
    throw new Error('Compressed photo exceeds maximum allowed size.');
  }
  try {
    await setDoc(doc(db, 'homes', homeId, 'photos', photoId), {
      id: photoId,
      dataUrl: photo.dataUrl,
      mimeType: photo.mimeType,
      width: Math.max(1, Math.round(photo.width)),
      height: Math.max(1, Math.round(photo.height)),
      createdBy: userUid,
      createdAt: serverTimestamp(),
    });
    return photoId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homes/${homeId}/photos/${photoId}`);
  }
}

// ---------------------------------------------------------
// Furniture & Compartments
// ---------------------------------------------------------
export async function addFurniture(
  homeId: string,
  userUid: string,
  input: {
    roomId: string;
    name: string;
    category: FurnitureCategory;
    compartments?: Compartment[];
    illustrationStyle: IllustrationStyle;
    photoId?: string;
    x?: number;
    y?: number;
  },
): Promise<string> {
  const furnitureId = makeSafeId('furn');
  const preset = FURNITURE_PRESETS[input.category];
  const compartments: Compartment[] =
    input.compartments && input.compartments.length > 0
      ? input.compartments.slice(0, SCHEMA_LIMITS.COMPARTMENTS_MAX).map((c) => ({
          id: c.id || makeSafeId('comp'),
          label: clampText(c.label, SCHEMA_LIMITS.COMPARTMENT_LABEL_MAX) || 'Compartment',
        }))
      : preset.defaultCompartments.map((label, idx) => ({
          id: makeSafeId(`comp_${idx + 1}`),
          label: clampText(label, SCHEMA_LIMITS.COMPARTMENT_LABEL_MAX),
        }));

  const payload: Record<string, unknown> = {
    id: furnitureId,
    roomId: input.roomId,
    name: clampText(input.name || preset.label, SCHEMA_LIMITS.FURNITURE_NAME_MAX),
    category: input.category,
    compartments,
    illustrationStyle: input.illustrationStyle,
    x: Math.max(8, Math.min(88, input.x ?? 45)),
    y: Math.max(20, Math.min(84, input.y ?? 52)),
    isSample: false,
    createdBy: userUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.photoId) payload.photoId = input.photoId;

  try {
    await setDoc(doc(db, 'homes', homeId, 'furniture', furnitureId), payload);
    return furnitureId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homes/${homeId}/furniture/${furnitureId}`);
  }
}

export async function updateFurniture(
  homeId: string,
  furnitureId: string,
  patch: Partial<Pick<FurnitureDoc, 'roomId' | 'name' | 'category' | 'compartments' | 'photoId' | 'illustrationStyle' | 'x' | 'y' | 'isSample'>>,
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.roomId !== undefined) payload.roomId = patch.roomId;
  if (patch.name !== undefined) payload.name = clampText(patch.name, SCHEMA_LIMITS.FURNITURE_NAME_MAX);
  if (patch.category !== undefined) payload.category = patch.category;
  if (patch.illustrationStyle !== undefined) payload.illustrationStyle = patch.illustrationStyle;
  if (patch.photoId !== undefined) payload.photoId = patch.photoId;
  if (patch.x !== undefined) payload.x = Math.max(0, Math.min(100, patch.x));
  if (patch.y !== undefined) payload.y = Math.max(0, Math.min(100, patch.y));
  if (patch.isSample !== undefined) payload.isSample = patch.isSample;
  if (patch.compartments !== undefined) {
    payload.compartments = patch.compartments
      .slice(0, SCHEMA_LIMITS.COMPARTMENTS_MAX)
      .map((c) => ({
        id: c.id || makeSafeId('comp'),
        label: clampText(c.label, SCHEMA_LIMITS.COMPARTMENT_LABEL_MAX) || 'Compartment',
      }));
  }

  try {
    await updateDoc(doc(db, 'homes', homeId, 'furniture', furnitureId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `homes/${homeId}/furniture/${furnitureId}`);
  }
}

export async function deleteFurnitureCascade(
  homeId: string,
  furniture: FurnitureDoc,
  itemsInFurniture: InventoryItemDoc[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of itemsInFurniture) {
      batch.delete(doc(db, 'homes', homeId, 'items', item.id));
      if (item.photoId) {
        batch.delete(doc(db, 'homes', homeId, 'photos', item.photoId));
      }
    }
    batch.delete(doc(db, 'homes', homeId, 'furniture', furniture.id));
    if (furniture.photoId) {
      batch.delete(doc(db, 'homes', homeId, 'photos', furniture.photoId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homes/${homeId}/furniture/${furniture.id}`);
  }
}

// ---------------------------------------------------------
// Inventory Items
// ---------------------------------------------------------
export async function addInventoryItem(
  homeId: string,
  userUid: string,
  input: {
    roomId: string;
    furnitureId: string;
    compartmentId: string;
    name: string;
    description: string;
    keywords?: string;
    quantity?: number;
    photoId?: string;
  },
): Promise<string> {
  const itemId = makeSafeId('item');
  const payload: Record<string, unknown> = {
    id: itemId,
    roomId: input.roomId,
    furnitureId: input.furnitureId,
    compartmentId: input.compartmentId,
    name: clampText(input.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
    description: clampText(input.description || '', SCHEMA_LIMITS.ITEM_DESC_MAX),
    keywords: clampText(input.keywords || '', SCHEMA_LIMITS.ITEM_KEYWORDS_MAX),
    quantity: Math.max(1, Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, Math.round(input.quantity ?? 1))),
    isSample: false,
    createdBy: userUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.photoId) payload.photoId = input.photoId;

  try {
    await setDoc(doc(db, 'homes', homeId, 'items', itemId), payload);
    return itemId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homes/${homeId}/items/${itemId}`);
  }
}

export async function addMultipleInventoryItems(
  homeId: string,
  userUid: string,
  itemsInput: Array<{
    roomId: string;
    furnitureId: string;
    compartmentId: string;
    name: string;
    description: string;
    keywords?: string;
    quantity?: number;
  }>,
): Promise<void> {
  if (itemsInput.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const input of itemsInput.slice(0, 40)) {
      const itemId = makeSafeId('item');
      batch.set(doc(db, 'homes', homeId, 'items', itemId), {
        id: itemId,
        roomId: input.roomId,
        furnitureId: input.furnitureId,
        compartmentId: input.compartmentId,
        name: clampText(input.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
        description: clampText(input.description || '', SCHEMA_LIMITS.ITEM_DESC_MAX),
        keywords: clampText(input.keywords || '', SCHEMA_LIMITS.ITEM_KEYWORDS_MAX),
        quantity: Math.max(1, Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, Math.round(input.quantity ?? 1))),
        isSample: false,
        createdBy: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `homes/${homeId}/items`);
  }
}

export async function updateInventoryItem(
  homeId: string,
  itemId: string,
  patch: Partial<
    Pick<
      InventoryItemDoc,
      'roomId' | 'furnitureId' | 'compartmentId' | 'name' | 'description' | 'keywords' | 'quantity' | 'photoId' | 'isSample'
    >
  >,
): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.roomId !== undefined) payload.roomId = patch.roomId;
  if (patch.furnitureId !== undefined) payload.furnitureId = patch.furnitureId;
  if (patch.compartmentId !== undefined) payload.compartmentId = patch.compartmentId;
  if (patch.name !== undefined) payload.name = clampText(patch.name, SCHEMA_LIMITS.ITEM_NAME_MAX);
  if (patch.description !== undefined) payload.description = clampText(patch.description, SCHEMA_LIMITS.ITEM_DESC_MAX);
  if (patch.keywords !== undefined) payload.keywords = clampText(patch.keywords, SCHEMA_LIMITS.ITEM_KEYWORDS_MAX);
  if (patch.quantity !== undefined) {
    payload.quantity = Math.max(1, Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, Math.round(patch.quantity)));
  }
  if (patch.photoId !== undefined) payload.photoId = patch.photoId;
  if (patch.isSample !== undefined) payload.isSample = patch.isSample;

  try {
    await updateDoc(doc(db, 'homes', homeId, 'items', itemId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `homes/${homeId}/items/${itemId}`);
  }
}

export async function deleteInventoryItem(homeId: string, item: InventoryItemDoc): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'homes', homeId, 'items', item.id));
    if (item.photoId) {
      batch.delete(doc(db, 'homes', homeId, 'photos', item.photoId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `homes/${homeId}/items/${item.id}`);
  }
}

export async function removeFurniturePhoto(
  homeId: string,
  furniture: FurnitureDoc,
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'homes', homeId, 'furniture', furniture.id), {
      photoId: deleteField(),
      updatedAt: serverTimestamp(),
    });
    if (furniture.photoId) {
      batch.delete(doc(db, 'homes', homeId, 'photos', furniture.photoId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `homes/${homeId}/furniture/${furniture.id}`,
    );
  }
}

export async function updateInventoryItemClearingPhoto(
  homeId: string,
  item: InventoryItemDoc,
  patch: { name: string; description: string; keywords: string; quantity: number },
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'homes', homeId, 'items', item.id), {
      name: clampText(patch.name, SCHEMA_LIMITS.ITEM_NAME_MAX),
      description: clampText(patch.description || '', SCHEMA_LIMITS.ITEM_DESC_MAX),
      keywords: clampText(patch.keywords || '', SCHEMA_LIMITS.ITEM_KEYWORDS_MAX),
      quantity: Math.max(1, Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, Math.round(patch.quantity))),
      photoId: deleteField(),
      updatedAt: serverTimestamp(),
    });
    if (item.photoId) {
      batch.delete(doc(db, 'homes', homeId, 'photos', item.photoId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `homes/${homeId}/items/${item.id}`);
  }
}

// ---------------------------------------------------------
// Clear Sample Data & Backup Export/Import
// ---------------------------------------------------------
export async function clearSampleDataFromHome(
  homeId: string,
  rooms: RoomDoc[],
  furniture: FurnitureDoc[],
  items: InventoryItemDoc[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const sampleItems = items.filter((i) => i.isSample);
    const sampleFurniture = furniture.filter((f) => f.isSample);
    const sampleRooms = rooms.filter((r) => r.isSample);

    for (const item of sampleItems) {
      batch.delete(doc(db, 'homes', homeId, 'items', item.id));
    }

    // Only delete a sample furniture piece if it doesn't hold non-sample items
    const nonSampleItemFurnIds = new Set(
      items.filter((i) => !i.isSample).map((i) => i.furnitureId),
    );
    for (const furn of sampleFurniture) {
      if (!nonSampleItemFurnIds.has(furn.id)) {
        batch.delete(doc(db, 'homes', homeId, 'furniture', furn.id));
      } else {
        batch.update(doc(db, 'homes', homeId, 'furniture', furn.id), {
          isSample: false,
          updatedAt: serverTimestamp(),
        });
      }
    }

    // Only delete a sample room if it has no remaining non-sample furniture
    const keptFurnRoomIds = new Set(
      furniture
        .filter((f) => !f.isSample || nonSampleItemFurnIds.has(f.id))
        .map((f) => f.roomId),
    );
    for (const room of sampleRooms) {
      if (!keptFurnRoomIds.has(room.id)) {
        batch.delete(doc(db, 'homes', homeId, 'rooms', room.id));
      } else {
        batch.update(doc(db, 'homes', homeId, 'rooms', room.id), {
          isSample: false,
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch.update(doc(db, 'homes', homeId), {
      hasSampleData: false,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homes/${homeId}`);
  }
}

export function buildHomeBackupBundle(
  homeName: string,
  rooms: RoomDoc[],
  furniture: FurnitureDoc[],
  items: InventoryItemDoc[],
  photos: PhotoAssetDoc[],
): HomeBackupBundle {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    homeName,
    rooms: rooms.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
    furniture: furniture.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
    items: items.map(({ createdAt: _c, updatedAt: _u, ...rest }) => rest),
    photos: photos.map(({ createdAt: _c, ...rest }) => rest),
  };
}

export async function importHomeBackupBundle(
  homeId: string,
  userUid: string,
  bundle: HomeBackupBundle,
): Promise<{ importedRooms: number; importedFurniture: number; importedItems: number }> {
  if (!bundle || bundle.version !== 1 || !Array.isArray(bundle.rooms) || !Array.isArray(bundle.furniture) || !Array.isArray(bundle.items)) {
    throw new Error('Invalid Little Home backup file format.');
  }

  try {
    const roomIdMap = new Map<string, string>();
    const furnIdMap = new Map<string, string>();
    const photoIdMap = new Map<string, string>();

    const ops: Array<{ type: 'set'; path: string[]; data: Record<string, unknown> }> = [];

    for (const photo of bundle.photos || []) {
      if (!photo.dataUrl || photo.dataUrl.length > SCHEMA_LIMITS.PHOTO_DATA_URL_MAX) continue;
      const newPhotoId = makeSafeId('photo');
      photoIdMap.set(photo.id, newPhotoId);
      ops.push({
        type: 'set',
        path: ['homes', homeId, 'photos', newPhotoId],
        data: {
          id: newPhotoId,
          dataUrl: photo.dataUrl,
          mimeType: photo.mimeType || 'image/jpeg',
          width: Math.max(1, Math.round(photo.width || 320)),
          height: Math.max(1, Math.round(photo.height || 240)),
          createdBy: userUid,
          createdAt: serverTimestamp(),
        },
      });
    }

    for (const room of bundle.rooms) {
      const newRoomId = makeSafeId('room');
      roomIdMap.set(room.id, newRoomId);
      ops.push({
        type: 'set',
        path: ['homes', homeId, 'rooms', newRoomId],
        data: {
          id: newRoomId,
          name: clampText(room.name || 'Room', SCHEMA_LIMITS.ROOM_NAME_MAX),
          type: room.type || 'other',
          floor: Math.max(0, Math.min(2, Math.round(room.floor ?? 0))),
          gridSlot: Math.max(0, Math.min(24, Math.round(room.gridSlot ?? 0))),
          wallColor: room.wallColor || '#E9E2D0',
          floorColor: room.floorColor || '#C8A882',
          lampOn: room.lampOn ?? true,
          isSample: false,
          createdBy: userUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const furn of bundle.furniture) {
      const mappedRoomId = roomIdMap.get(furn.roomId);
      if (!mappedRoomId) continue;
      const newFurnId = makeSafeId('furn');
      furnIdMap.set(furn.id, newFurnId);
      const data: Record<string, unknown> = {
        id: newFurnId,
        roomId: mappedRoomId,
        name: clampText(furn.name || 'Storage', SCHEMA_LIMITS.FURNITURE_NAME_MAX),
        category: furn.category || 'other',
        compartments: (furn.compartments?.length ? furn.compartments : [{ id: 'comp_1', label: 'Compartment 1' }])
          .slice(0, SCHEMA_LIMITS.COMPARTMENTS_MAX)
          .map((c, idx) => ({
            id: SCHEMA_LIMITS.ID_REGEX.test(c.id) ? c.id : makeSafeId(`comp_${idx}`),
            label: clampText(c.label || `Compartment ${idx + 1}`, SCHEMA_LIMITS.COMPARTMENT_LABEL_MAX),
          })),
        illustrationStyle: furn.illustrationStyle || 'classic-oak',
        x: Math.max(0, Math.min(100, furn.x ?? 45)),
        y: Math.max(0, Math.min(100, furn.y ?? 50)),
        isSample: false,
        createdBy: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (furn.photoId && photoIdMap.has(furn.photoId)) {
        data.photoId = photoIdMap.get(furn.photoId);
      }
      ops.push({
        type: 'set',
        path: ['homes', homeId, 'furniture', newFurnId],
        data,
      });
    }

    let importedItemsCount = 0;
    for (const item of bundle.items) {
      const mappedRoomId = roomIdMap.get(item.roomId);
      const mappedFurnId = furnIdMap.get(item.furnitureId);
      if (!mappedRoomId || !mappedFurnId) continue;
      importedItemsCount += 1;
      const newItemId = makeSafeId('item');
      const data: Record<string, unknown> = {
        id: newItemId,
        roomId: mappedRoomId,
        furnitureId: mappedFurnId,
        compartmentId: SCHEMA_LIMITS.ID_REGEX.test(item.compartmentId) ? item.compartmentId : 'comp_1',
        name: clampText(item.name || 'Item', SCHEMA_LIMITS.ITEM_NAME_MAX),
        description: clampText(item.description || '', SCHEMA_LIMITS.ITEM_DESC_MAX),
        keywords: clampText(item.keywords || '', SCHEMA_LIMITS.ITEM_KEYWORDS_MAX),
        quantity: Math.max(1, Math.min(SCHEMA_LIMITS.ITEM_QTY_MAX, Math.round(item.quantity ?? 1))),
        isSample: false,
        createdBy: userUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (item.photoId && photoIdMap.has(item.photoId)) {
        data.photoId = photoIdMap.get(item.photoId);
      }
      ops.push({
        type: 'set',
        path: ['homes', homeId, 'items', newItemId],
        data,
      });
    }

    // Commit in chunks of 400 to respect Firestore 500-write batch limit
    for (let i = 0; i < ops.length; i += 400) {
      const chunk = ops.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const op of chunk) {
        const ref = doc(db, op.path[0], ...op.path.slice(1));
        batch.set(ref, op.data);
      }
      await batch.commit();
    }

    return {
      importedRooms: roomIdMap.size,
      importedFurniture: furnIdMap.size,
      importedItems: importedItemsCount,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `homes/${homeId}`);
  }
}

export async function fetchPendingInvitesByEmail(email: string): Promise<HomeInvite[]> {
  const path = 'homeInvites';
  try {
    const q = query(
      collection(db, path),
      where('invitedEmail', '==', email.toLowerCase()),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as HomeInvite)
      .filter((inv) => inv.status === 'pending');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
