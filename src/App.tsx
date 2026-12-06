import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Archive,
  Clock,
  Home,
  Lightbulb,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  acceptFamilyInvite,
  addFurniture,
  addInventoryItem,
  addMultipleInventoryItems,
  addRoom,
  clearSampleDataFromHome,
  createNewHome,
  deleteFurnitureCascade,
  deleteInventoryItem,
  deleteRoomCascade,
  ensureUserProfile,
  importHomeBackupBundle,
  leaveSharedHome,
  makeSafeId,
  removeFamilyMember,
  removeFurniturePhoto,
  renameHome,
  revokeFamilyInvite,
  savePhotoAsset,
  sendFamilyInvite,
  setActiveHomePreference,
  updateFurniture,
  updateInventoryItem,
  updateInventoryItemClearingPhoto,
  updateRoom,
} from './services/homeService';
import { buildGuestPreviewHome } from './services/sampleHome';
import type {
  Compartment,
  FurnitureDoc,
  HomeBackupBundle,
  HomeDoc,
  HomeInvite,
  HomeMember,
  InventoryItemDoc,
  LightingPreference,
  PhotoAssetDoc,
  RoomDoc,
  SearchMatch,
  UserHomeRef,
  UserProfile,
} from './types/inventory';
import { BackupAndPublishModal } from './components/BackupAndPublishModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FamilyModal } from './components/FamilyModal';
import {
  ConfirmModal,
  FurnitureModal,
  ItemInspectModal,
  ItemModal,
  MoveItemModal,
  RoomModal,
} from './components/InventoryModals';
import { BottomDrawerShowcase } from './components/BottomDrawerShowcase';
import { House3DViewport, type CameraRequest } from './components/House3DViewport';
import { SmartSearchBar } from './components/SmartSearchBar';

function isLocalNightNow(): boolean {
  const hour = new Date().getHours();
  return hour >= 19 || hour < 6;
}

function LittleHomeWorkspace() {
  // Auth & Connection State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Day/Night Experience
  const [lightingPref, setLightingPref] = useState<LightingPreference>(() => {
    const saved = localStorage.getItem('little_home_lighting');
    return saved === 'day' || saved === 'night' || saved === 'auto' ? saved : 'auto';
  });
  const [autoNightClock, setAutoNightClock] = useState(isLocalNightNow);

  useEffect(() => {
    const timer = setInterval(() => {
      setAutoNightClock(isLocalNightNow());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const isNight = lightingPref === 'night' || (lightingPref === 'auto' && autoNightClock);

  useEffect(() => {
    localStorage.setItem('little_home_lighting', lightingPref);
    if (isNight) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isNight, lightingPref]);

  // Startup connection check + Auth subscription
  useEffect(() => {
    testConnection().then((res) => {
      if (res.offline) setIsOffline(true);
    });

    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
        } catch {
          // Handled via error toast/state if needed
        }
      }
    });
    return unsub;
  }, []);

  // Firestore User Profile, HomeRefs, & Invites
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [homeRefs, setHomeRefs] = useState<UserHomeRef[]>([]);
  const [homeRefsLoaded, setHomeRefsLoaded] = useState(false);
  const [incomingInvites, setIncomingInvites] = useState<HomeInvite[]>([]);
  const [outgoingInvites, setOutgoingInvites] = useState<HomeInvite[]>([]);

  const uid = user?.uid || null;
  const userEmailLower = user?.email?.toLowerCase() || null;

  useEffect(() => {
    if (!authReady || !uid) {
      setUserProfile(null);
      setHomeRefs([]);
      setHomeRefsLoaded(false);
      setIncomingInvites([]);
      setOutgoingInvites([]);
      return;
    }

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        setUserProfile(snap.exists() ? (snap.data() as UserProfile) : null);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const unsubRefs = onSnapshot(
      query(collection(db, 'users', uid, 'homeRefs'), limit(25)),
      (snap) => {
        if (snap.metadata.hasPendingWrites) return; setHomeRefs(snap.docs.map((d) => d.data() as UserHomeRef));
        setHomeRefsLoaded(true);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/homeRefs`),
    );

    const unsubOutgoing = onSnapshot(
      query(
        collection(db, 'homeInvites'),
        where('homeOwnerId', '==', uid),
        limit(30),
      ),
      (snap) => {
        setOutgoingInvites(snap.docs.map((d) => d.data() as HomeInvite));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'homeInvites'),
    );

    let unsubIncoming = () => {};
    if (userEmailLower) {
      unsubIncoming = onSnapshot(
        query(
          collection(db, 'homeInvites'),
          where('invitedEmail', '==', userEmailLower),
          limit(20),
        ),
        (snap) => {
          setIncomingInvites(
            snap.docs
              .map((d) => d.data() as HomeInvite)
              .filter((inv) => inv.status === 'pending'),
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'homeInvites'),
      );
    }

    return () => {
      unsubProfile();
      unsubRefs();
      unsubOutgoing();
      unsubIncoming();
    };
  }, [authReady, uid, userEmailLower]);

  // Active Home ID Selection
  const activeHomeId = useMemo(() => {
    if (!uid || homeRefs.length === 0) return null;
    if (
      userProfile?.activeHomeId &&
      homeRefs.some((r) => r.homeId === userProfile.activeHomeId)
    ) {
      return userProfile.activeHomeId;
    }
    return homeRefs[0].homeId;
  }, [uid, homeRefs, userProfile?.activeHomeId]);

  // Firestore Live Data for Active Home
  const [activeHome, setActiveHome] = useState<HomeDoc | null>(null);
  const [members, setMembers] = useState<HomeMember[]>([]);
  const [cloudRooms, setCloudRooms] = useState<RoomDoc[]>([]);
  const [cloudFurniture, setCloudFurniture] = useState<FurnitureDoc[]>([]);
  const [cloudItems, setCloudItems] = useState<InventoryItemDoc[]>([]);
  const [cloudPhotos, setCloudPhotos] = useState<PhotoAssetDoc[]>([]);
  const [homeDataLoaded, setHomeDataLoaded] = useState(false); const [homeDataRetry, setHomeDataRetry] = useState(0); const onListenError = (err: unknown, path: string) => { console.warn(path, err); if (homeDataRetry < 5) setTimeout(() => setHomeDataRetry((n) => n + 1), 2000); };

  useEffect(() => {
    if (!authReady || !uid || !activeHomeId) {
      setActiveHome(null);
      setMembers([]);
      setCloudRooms([]);
      setCloudFurniture([]);
      setCloudItems([]);
      setCloudPhotos([]);
      setHomeDataLoaded(false);
      return;
    }

    setHomeDataLoaded(false);

    const unsubHome = onSnapshot(
      doc(db, 'homes', activeHomeId),
      (snap) => {
        setActiveHome(snap.exists() ? (snap.data() as HomeDoc) : null);
        setHomeDataLoaded(true);
      },
      (err) => onListenError(err, `homes/${activeHomeId}`),
    );

    const unsubMembers = onSnapshot(
      query(collection(db, 'homes', activeHomeId, 'members'), limit(30)),
      (snap) => setMembers(snap.docs.map((d) => d.data() as HomeMember)),
      (err) => onListenError(err, `homes/${activeHomeId}/members`),
    );

    const unsubRooms = onSnapshot(
      query(collection(db, 'homes', activeHomeId, 'rooms'), limit(40)),
      (snap) => setCloudRooms(snap.docs.map((d) => d.data() as RoomDoc)),
      (err) => onListenError(err, `homes/${activeHomeId}/rooms`),
    );

    const unsubFurniture = onSnapshot(
      query(collection(db, 'homes', activeHomeId, 'furniture'), limit(120)),
      (snap) => setCloudFurniture(snap.docs.map((d) => d.data() as FurnitureDoc)),
      (err) => onListenError(err, `homes/${activeHomeId}/furniture`),
    );

    const unsubItems = onSnapshot(
      query(collection(db, 'homes', activeHomeId, 'items'), limit(500)),
      (snap) => setCloudItems(snap.docs.map((d) => d.data() as InventoryItemDoc)),
      (err) => onListenError(err, `homes/${activeHomeId}/items`),
    );

    const unsubPhotos = onSnapshot(
      query(collection(db, 'homes', activeHomeId, 'photos'), limit(150)),
      (snap) => setCloudPhotos(snap.docs.map((d) => d.data() as PhotoAssetDoc)),
      (err) => onListenError(err, `homes/${activeHomeId}/photos`),
    );

    return () => {
      unsubHome();
      unsubMembers();
      unsubRooms();
      unsubFurniture();
      unsubItems();
      unsubPhotos();
    };
  }, [authReady, uid, activeHomeId, homeDataRetry]);

  // Guest Preview Local State (so signed-out visitors can immediately play with the house)
  const initialPreview = useMemo(() => buildGuestPreviewHome(), []);
  const [guestRooms, setGuestRooms] = useState<RoomDoc[]>(initialPreview.rooms);
  const [guestFurniture, setGuestFurniture] = useState<FurnitureDoc[]>(initialPreview.furniture);
  const [guestItems, setGuestItems] = useState<InventoryItemDoc[]>(initialPreview.items);
  const [guestPhotos, setGuestPhotos] = useState<PhotoAssetDoc[]>([]);

  const isGuestPreview = !user;
  const displayHome = isGuestPreview ? initialPreview.home : activeHome;
  const rooms = isGuestPreview ? guestRooms : cloudRooms;
  const furniture = isGuestPreview ? guestFurniture : cloudFurniture;
  const items = isGuestPreview ? guestItems : cloudItems;
  const photos = isGuestPreview ? guestPhotos : cloudPhotos;

  const photosById = useMemo(() => {
    const map: Record<string, PhotoAssetDoc> = {};
    for (const p of photos) map[p.id] = p;
    return map;
  }, [photos]);

  // Navigation & Selection State
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>('room_study');
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>('furn_study_desk');
  const [openCompartmentId, setOpenCompartmentId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showRoof, setShowRoof] = useState(false);
  const [cameraRequest, setCameraRequest] = useState<CameraRequest>({
    mode: 'house',
    roomId: null,
    nonce: 0,
  });

  const triggerCamera = (mode: 'house' | 'room', roomId: string | null = null) => {
    setCameraRequest((prev) => ({ mode, roomId, nonce: prev.nonce + 1 }));
  };

  // Search Highlight State
  const [highlightState, setHighlightState] = useState<{
    roomId?: string;
    furnitureId?: string;
    compartmentId?: string;
    itemId?: string;
  }>({});

  // Sync valid selection when rooms/furniture load (allowing openCompartmentId === null when closed)
  useEffect(() => {
    if (rooms.length === 0) {
      setSelectedRoomId(null);
      setSelectedFurnitureId(null);
      setOpenCompartmentId(null);
      return;
    }
    const validRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0];
    if (validRoom.id !== selectedRoomId) {
      setSelectedRoomId(validRoom.id);
    }
    const roomFurns = furniture.filter((f) => f.roomId === validRoom.id);
    const validFurn = roomFurns.find((f) => f.id === selectedFurnitureId) || roomFurns[0] || null;
    if ((validFurn?.id || null) !== selectedFurnitureId) {
      setSelectedFurnitureId(validFurn?.id || null);
      setOpenCompartmentId(null);
    } else if (
      openCompartmentId !== null &&
      validFurn &&
      !validFurn.compartments.some((c) => c.id === openCompartmentId)
    ) {
      setOpenCompartmentId(null);
    }
  }, [rooms, furniture, selectedRoomId, selectedFurnitureId, openCompartmentId]);

  // Modal & Toast State
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const showToast = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  };

  const [roomModalState, setRoomModalState] = useState<{ open: boolean; editing: RoomDoc | null }>({
    open: false,
    editing: null,
  });
  const [furnModalState, setFurnModalState] = useState<{
    open: boolean;
    room: RoomDoc | null;
    editing: FurnitureDoc | null;
  }>({ open: false, room: null, editing: null });
  const [itemModalState, setItemModalState] = useState<{
    open: boolean;
    room: RoomDoc | null;
    furn: FurnitureDoc | null;
    compartmentId: string;
    editing: InventoryItemDoc | null;
  }>({ open: false, room: null, furn: null, compartmentId: '', editing: null });
  const [movingItem, setMovingItem] = useState<InventoryItemDoc | null>(null);
  const [inspectingItem, setInspectingItem] = useState<InventoryItemDoc | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [onboardingHomeName, setOnboardingHomeName] = useState('Our Little Home');

  // Auth Handlers
  const handleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      showToast(msg, 'err');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out.');
  };

  // Search Jump Handler — closes search, flies camera to room, opens drawer & highlights item
  const handleSelectSearchMatch = (match: SearchMatch) => {
    setSearchOpen(false);
    setSelectedRoomId(match.room.id);
    setSelectedFurnitureId(match.furniture.id);
    setOpenCompartmentId(match.compartment.id);
    triggerCamera('room', match.room.id);
    setHighlightState({
      roomId: match.room.id,
      furnitureId: match.furniture.id,
      compartmentId: match.compartment.id,
      itemId: match.item.id,
    });
    setTimeout(() => setHighlightState({}), 4200);
  };

  // Room CRUD (works in both Cloud Firestore and Guest Preview)
  const handleSaveRoom = async (data: {
    name: string;
    type: RoomDoc['type'];
    floor: number;
    wallColor: string;
    floorColor: string;
  }) => {
    setIsSaving(true);
    try {
      if (isGuestPreview) {
        if (roomModalState.editing) {
          setGuestRooms((prev) =>
            prev.map((r) => (r.id === roomModalState.editing!.id ? { ...r, ...data } : r)),
          );
        } else {
          const id = makeSafeId('room');
          setGuestRooms((prev) => [
            ...prev,
            {
              id,
              ...data,
              gridSlot: prev.length,
              lampOn: true,
              isSample: false,
              createdBy: 'guest_preview',
            },
          ]);
          setSelectedRoomId(id);
        }
      } else if (user && activeHome) {
        if (roomModalState.editing) {
          await updateRoom(activeHome.id, roomModalState.editing.id, data);
        } else {
          const newId = await addRoom(activeHome.id, user.uid, {
            ...data,
            gridSlot: rooms.length,
          });
          setSelectedRoomId(newId);
        }
      }
      setRoomModalState({ open: false, editing: null });
      showToast(roomModalState.editing ? 'Room updated.' : 'Room added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save room.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestDeleteRoom = (room: RoomDoc) => {
    const furnInRoom = furniture.filter((f) => f.roomId === room.id);
    const itemsInRoom = items.filter((i) => i.roomId === room.id);
    setConfirmState({
      title: `Remove "${room.name}"?`,
      message: `This will permanently remove ${room.name}, ${furnInRoom.length} furniture piece(s), and ${itemsInRoom.length} saved item(s) inside it.`,
      confirmLabel: 'Remove Room',
      onConfirm: async () => {
        setIsSaving(true);
        try {
          if (isGuestPreview) {
            setGuestItems((prev) => prev.filter((i) => i.roomId !== room.id));
            setGuestFurniture((prev) => prev.filter((f) => f.roomId !== room.id));
            setGuestRooms((prev) => prev.filter((r) => r.id !== room.id));
          } else if (activeHome) {
            await deleteRoomCascade(activeHome.id, room.id, furnInRoom, itemsInRoom);
          }
          setConfirmState(null);
          showToast(`${room.name} removed.`);
        } finally {
          setIsSaving(false);
        }
      },
    });
  };

  const handleToggleRoomLamp = async (room: RoomDoc) => {
    if (isGuestPreview) {
      setGuestRooms((prev) =>
        prev.map((r) => (r.id === room.id ? { ...r, lampOn: !r.lampOn } : r)),
      );
      return;
    }
    if (activeHome) {
      await updateRoom(activeHome.id, room.id, { lampOn: !room.lampOn });
    }
  };

  // Furniture CRUD
  const handleSaveFurniture = async (data: {
    name: string;
    category: FurnitureDoc['category'];
    illustrationStyle: FurnitureDoc['illustrationStyle'];
    compartments: Compartment[];
  }) => {
    const targetRoom = furnModalState.room;
    if (!targetRoom) return;
    setIsSaving(true);
    try {
      if (isGuestPreview) {
        if (furnModalState.editing) {
          setGuestFurniture((prev) =>
            prev.map((f) => (f.id === furnModalState.editing!.id ? { ...f, ...data } : f)),
          );
        } else {
          const id = makeSafeId('furn');
          setGuestFurniture((prev) => [
            ...prev,
            {
              id,
              roomId: targetRoom.id,
              ...data,
              x: 45,
              y: 50,
              isSample: false,
              createdBy: 'guest_preview',
            },
          ]);
          setSelectedFurnitureId(id);
          setOpenCompartmentId(data.compartments[0]?.id || null);
        }
      } else if (user && activeHome) {
        if (furnModalState.editing) {
          await updateFurniture(activeHome.id, furnModalState.editing.id, data);
        } else {
          const id = await addFurniture(activeHome.id, user.uid, {
            roomId: targetRoom.id,
            ...data,
          });
          setSelectedFurnitureId(id);
          setOpenCompartmentId(data.compartments[0]?.id || null);
        }
      }
      setFurnModalState({ open: false, room: null, editing: null });
      showToast(furnModalState.editing ? 'Furniture updated.' : 'Furniture added.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save furniture.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestDeleteFurniture = (furn: FurnitureDoc) => {
    const furnItems = items.filter((i) => i.furnitureId === furn.id);
    setConfirmState({
      title: `Remove "${furn.name}"?`,
      message: `This will remove ${furn.name} and ${furnItems.length} item(s) stored inside it.`,
      confirmLabel: 'Remove Furniture',
      onConfirm: async () => {
        setIsSaving(true);
        try {
          if (isGuestPreview) {
            setGuestItems((prev) => prev.filter((i) => i.furnitureId !== furn.id));
            setGuestFurniture((prev) => prev.filter((f) => f.id !== furn.id));
          } else if (activeHome) {
            await deleteFurnitureCascade(activeHome.id, furn, furnItems);
          }
          setConfirmState(null);
          showToast(`${furn.name} removed.`);
        } finally {
          setIsSaving(false);
        }
      },
    });
  };

  // Compartment CRUD
  const handleAddCompartment = async (furn: FurnitureDoc, label: string) => {
    const next = [...furn.compartments, { id: makeSafeId('comp'), label }];
    if (isGuestPreview) {
      setGuestFurniture((prev) =>
        prev.map((f) => (f.id === furn.id ? { ...f, compartments: next } : f)),
      );
      setOpenCompartmentId(next[next.length - 1].id);
      return;
    }
    if (activeHome) {
      await updateFurniture(activeHome.id, furn.id, { compartments: next });
      setOpenCompartmentId(next[next.length - 1].id);
    }
  };

  const handleRenameCompartment = async (
    furn: FurnitureDoc,
    compId: string,
    label: string,
  ) => {
    const next = furn.compartments.map((c) => (c.id === compId ? { ...c, label } : c));
    if (isGuestPreview) {
      setGuestFurniture((prev) =>
        prev.map((f) => (f.id === furn.id ? { ...f, compartments: next } : f)),
      );
      return;
    }
    if (activeHome) {
      await updateFurniture(activeHome.id, furn.id, { compartments: next });
    }
  };

  const handleDeleteCompartment = async (furn: FurnitureDoc, comp: Compartment) => {
    if (furn.compartments.length <= 1) return;
    const next = furn.compartments.filter((c) => c.id !== comp.id);
    if (isGuestPreview) {
      setGuestFurniture((prev) =>
        prev.map((f) => (f.id === furn.id ? { ...f, compartments: next } : f)),
      );
      setOpenCompartmentId(next[0].id);
      return;
    }
    if (activeHome) {
      await updateFurniture(activeHome.id, furn.id, { compartments: next });
      setOpenCompartmentId(next[0].id);
    }
  };

  // Furniture Photo Upload / Removal
  const handleUploadFurniturePhoto = async (
    furn: FurnitureDoc,
    photo: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp'; width: number; height: number },
  ) => {
    setIsSaving(true);
    try {
      if (isGuestPreview) {
        const photoId = makeSafeId('photo');
        setGuestPhotos((prev) => [
          ...prev,
          { id: photoId, ...photo, createdBy: 'guest_preview' },
        ]);
        setGuestFurniture((prev) =>
          prev.map((f) => (f.id === furn.id ? { ...f, photoId } : f)),
        );
      } else if (user && activeHome) {
        const photoId = await savePhotoAsset(activeHome.id, user.uid, photo);
        await updateFurniture(activeHome.id, furn.id, { photoId });
      }
      showToast('Furniture photo added.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveFurniturePhoto = async (furn: FurnitureDoc) => {
    if (isGuestPreview) {
      setGuestFurniture((prev) =>
        prev.map((f) => (f.id === furn.id ? { ...f, photoId: undefined } : f)),
      );
      return;
    }
    if (activeHome) {
      await removeFurniturePhoto(activeHome.id, furn);
      showToast('Photo removed.');
    }
  };

  // Item CRUD & Move
  const handleSaveItem = async (data: {
    name: string;
    description: string;
    keywords: string;
    quantity: number;
    newPhoto?: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp'; width: number; height: number } | null;
    removeExistingPhoto?: boolean;
  }) => {
    const { room, furn, compartmentId, editing } = itemModalState;
    if (!room || !furn) return;
    setIsSaving(true);
    try {
      if (isGuestPreview) {
        let photoId = editing?.photoId;
        if (data.newPhoto) {
          photoId = makeSafeId('photo');
          setGuestPhotos((prev) => [
            ...prev,
            { id: photoId!, ...data.newPhoto!, createdBy: 'guest_preview' },
          ]);
        } else if (data.removeExistingPhoto) {
          photoId = undefined;
        }

        if (editing) {
          setGuestItems((prev) =>
            prev.map((i) =>
              i.id === editing.id
                ? {
                    ...i,
                    name: data.name,
                    description: data.description,
                    keywords: data.keywords,
                    quantity: data.quantity,
                    photoId,
                  }
                : i,
            ),
          );
        } else {
          setGuestItems((prev) => [
            ...prev,
            {
              id: makeSafeId('item'),
              roomId: room.id,
              furnitureId: furn.id,
              compartmentId,
              name: data.name,
              description: data.description,
              keywords: data.keywords,
              quantity: data.quantity,
              photoId,
              isSample: false,
              createdBy: 'guest_preview',
            },
          ]);
        }
      } else if (user && activeHome) {
        let photoId = editing?.photoId;
        if (data.newPhoto) {
          photoId = await savePhotoAsset(activeHome.id, user.uid, data.newPhoto);
        }

        if (editing) {
          if (data.removeExistingPhoto && !data.newPhoto) {
            await updateInventoryItemClearingPhoto(activeHome.id, editing, {
              name: data.name,
              description: data.description,
              keywords: data.keywords,
              quantity: data.quantity,
            });
          } else {
            await updateInventoryItem(activeHome.id, editing.id, {
              name: data.name,
              description: data.description,
              keywords: data.keywords,
              quantity: data.quantity,
              ...(photoId ? { photoId } : {}),
            });
          }
        } else {
          await addInventoryItem(activeHome.id, user.uid, {
            roomId: room.id,
            furnitureId: furn.id,
            compartmentId,
            name: data.name,
            description: data.description,
            keywords: data.keywords,
            quantity: data.quantity,
            photoId,
          });
        }
      }
      setItemModalState({
        open: false,
        room: null,
        furn: null,
        compartmentId: '',
        editing: null,
      });
      showToast(editing ? 'Item updated.' : 'Item saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save item.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveManyItems = async (
    list: Array<{
      name: string;
      description: string;
      keywords: string;
      quantity: number;
    }>,
  ) => {
    const { room, furn, compartmentId } = itemModalState;
    if (!room || !furn || list.length === 0) return;
    setIsSaving(true);
    try {
      if (isGuestPreview) {
        const added: InventoryItemDoc[] = list.map((item) => ({
          id: makeSafeId('item'),
          roomId: room.id,
          furnitureId: furn.id,
          compartmentId,
          name: item.name,
          description: item.description,
          keywords: item.keywords,
          quantity: item.quantity,
          isSample: false,
          createdBy: 'guest_preview',
        }));
        setGuestItems((prev) => [...prev, ...added]);
      } else if (user && activeHome) {
        await addMultipleInventoryItems(
          activeHome.id,
          user.uid,
          list.map((item) => ({
            ...item,
            roomId: room.id,
            furnitureId: furn.id,
            compartmentId,
          })),
        );
      }
      setItemModalState({
        open: false,
        room: null,
        furn: null,
        compartmentId: '',
        editing: null,
      });
      showToast(`Added ${list.length} ${list.length === 1 ? 'item' : 'items'} to drawer.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save items.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  const handleMoveItem = async (
    targetRoomId: string,
    targetFurnitureId: string,
    targetCompartmentId: string,
  ) => {
    if (!movingItem) return;
    setIsSaving(true);
    try {
      if (isGuestPreview) {
        setGuestItems((prev) =>
          prev.map((i) =>
            i.id === movingItem.id
              ? {
                  ...i,
                  roomId: targetRoomId,
                  furnitureId: targetFurnitureId,
                  compartmentId: targetCompartmentId,
                }
              : i,
          ),
        );
      } else if (activeHome) {
        await updateInventoryItem(activeHome.id, movingItem.id, {
          roomId: targetRoomId,
          furnitureId: targetFurnitureId,
          compartmentId: targetCompartmentId,
        });
      }
      setSelectedRoomId(targetRoomId);
      setSelectedFurnitureId(targetFurnitureId);
      setOpenCompartmentId(targetCompartmentId);
      setMovingItem(null);
      showToast(`Moved "${movingItem.name}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not move item.', 'err');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestDeleteItem = (item: InventoryItemDoc) => {
    setConfirmState({
      title: `Remove "${item.name}"?`,
      message: `Are you sure you want to remove "${item.name}" from your inventory?`,
      confirmLabel: 'Remove Item',
      onConfirm: async () => {
        setIsSaving(true);
        try {
          if (isGuestPreview) {
            setGuestItems((prev) => prev.filter((i) => i.id !== item.id));
          } else if (activeHome) {
            await deleteInventoryItem(activeHome.id, item);
          }
          setConfirmState(null);
          showToast(`"${item.name}" removed.`);
        } finally {
          setIsSaving(false);
        }
      },
    });
  };

  const handleRequestClearSamples = () => {
    if (!activeHome) return;
    setShowBackupModal(false);
    setConfirmState({
      title: 'Remove all sample items?',
      message:
        'This deletes all demo items, furniture, and empty rooms marked as "Sample". Any real items you added yourself are kept safe.',
      confirmLabel: 'Remove Sample Data',
      onConfirm: async () => {
        setIsSaving(true);
        try {
          await clearSampleDataFromHome(activeHome.id, rooms, furniture, items);
          setConfirmState(null);
          showToast('Sample data cleared.');
        } finally {
          setIsSaving(false);
        }
      },
    });
  };

  const hasSampleItems = useMemo(
    () =>
      rooms.some((r) => r.isSample) ||
      furniture.some((f) => f.isSample) ||
      items.some((i) => i.isSample),
    [rooms, furniture, items],
  );

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0] || null;

  // Signed-in Loading / Onboarding Gate
  const showSignedInOnboarding =
    Boolean(user) && authReady && homeRefsLoaded && homeRefs.length === 0;
  const showCloudLoading =
    Boolean(user) && (!authReady || !homeRefsLoaded || (Boolean(activeHomeId) && !homeDataLoaded));

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#7B7BB5] dark:bg-[#161B2E] text-[#231F1C] dark:text-[#F4EFE6]">
      {showCloudLoading ? (
        <div className="h-full w-full flex flex-col items-center justify-center bg-[#F9F6F0] dark:bg-[#141824] space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-[#2E6B5E] border-t-transparent animate-spin" />
          <p className="text-sm text-[#6B6257] dark:text-[#A5AEC2]">
            Opening your Little Home...
          </p>
        </div>
      ) : showSignedInOnboarding ? (
        <div className="h-full w-full overflow-y-auto bg-[#F9F6F0] dark:bg-[#141824] px-4 py-8 flex items-center justify-center">
          <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#1C2233] border border-[#E4DBCD] dark:border-[#2B344D] p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="space-y-2 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#E7F0ED] dark:bg-[#243537] text-[#2E6B5E] dark:text-amber-300 flex items-center justify-center mx-auto">
                <Home className="w-6 h-6" />
              </div>
              <h1 className="font-display text-2xl font-semibold">
                Welcome home, {user?.displayName?.split(' ')[0] || 'friend'}
              </h1>
              <p className="text-sm text-[#6B6257] dark:text-[#A5AEC2]">
                Start your family&rsquo;s private 3D inventory or join an invited home.
              </p>
            </div>

            {incomingInvites.length > 0 && (
              <div className="rounded-2xl p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3">
                <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  You were invited to join a family home
                </div>
                {incomingInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-3 bg-white dark:bg-[#1C2233] rounded-xl p-3 border border-emerald-200 dark:border-emerald-800"
                  >
                    <div>
                      <div className="text-sm font-semibold">{inv.homeName}</div>
                      <div className="text-xs text-[#6B6257] dark:text-[#A5AEC2]">
                        Invited by {inv.invitedByName}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={async () => {
                        if (!user) return;
                        setIsSaving(true);
                        try {
                          await acceptFamilyInvite(user, inv);
                          showToast(`Joined ${inv.homeName}.`);
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium min-h-[40px] cursor-pointer"
                    >
                      Join Home
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-4 pt-2 border-t border-[#EFE8DC] dark:border-[#283148]">
              <div>
                <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
                  Name your Little Home
                </label>
                <input
                  type="text"
                  value={onboardingHomeName}
                  onChange={(e) => setOnboardingHomeName(e.target.value)}
                  maxLength={80}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={async () => {
                    if (!user) return;
                    setIsSaving(true);
                    try {
                      await createNewHome(user, onboardingHomeName, true);
                      showToast('Created your Little Home with sample rooms.');
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  className="px-4 py-3 rounded-xl bg-[#2E6B5E] text-white text-sm font-medium hover:bg-[#25574C] transition-colors min-h-[48px] cursor-pointer"
                >
                  Start with Sample Rooms
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={async () => {
                    if (!user) return;
                    setIsSaving(true);
                    try {
                      await createNewHome(user, onboardingHomeName, false);
                      showToast('Created an empty Little Home.');
                    } finally {
                      setIsSaving(false);
                    }
                  }}
                  className="px-4 py-3 rounded-xl bg-[#F5EFE4] dark:bg-[#252E45] text-[#231F1C] dark:text-[#F4EFE6] text-sm font-medium hover:bg-[#EAE1D0] dark:hover:bg-[#313B57] transition-colors min-h-[48px] cursor-pointer"
                >
                  Start Empty House
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Full-Screen 3D Map Canvas */}
          <div className="absolute inset-0">
            <House3DViewport
              rooms={rooms}
              furniture={furniture}
              items={items}
              selectedRoomId={selectedRoom?.id || null}
              selectedFurnitureId={selectedFurnitureId}
              openCompartmentId={openCompartmentId}
              highlightedRoomId={highlightState.roomId}
              highlightedFurnitureId={highlightState.furnitureId}
              highlightedCompartmentId={highlightState.compartmentId}
              isNight={isNight}
              showRoof={showRoof}
              cameraRequest={cameraRequest}
              onSelectRoom={(roomId) => {
                setSelectedRoomId(roomId);
                const firstFurn = furniture.find((f) => f.roomId === roomId);
                setSelectedFurnitureId(firstFurn?.id || null);
                setOpenCompartmentId(null);
                triggerCamera('room', roomId);
              }}
              onSelectFurnitureInRoom={(roomId, furnId) => {
                setSelectedRoomId(roomId);
                setSelectedFurnitureId(furnId);
                const furn = furniture.find((f) => f.id === furnId);
                const firstCompId = furn?.compartments[0]?.id || null;
                setOpenCompartmentId((prev) =>
                  selectedFurnitureId === furnId && prev ? null : firstCompId,
                );
                triggerCamera('room', roomId);
              }}
              onSelectCompartmentInRoom={(roomId, furnId, compId) => {
                setSelectedRoomId(roomId);
                setSelectedFurnitureId(furnId);
                setOpenCompartmentId((prev) => (prev === compId ? null : compId));
              }}
              onBackgroundTap={() => {
                setSearchOpen(false);
                setOpenCompartmentId(null);
              }}
            />
          </div>

          {/* Minimal Floating Top HUD (No backdrop-blur over WebGL) */}
          <header className="fixed top-0 left-0 right-0 z-20 px-3 sm:px-5 pt-3 pointer-events-none">
            {searchOpen ? (
              <div className="max-w-lg mx-auto flex items-center gap-2 pointer-events-auto">
                <div className="flex-1 min-w-0">
                  <SmartSearchBar
                    rooms={rooms}
                    furniture={furniture}
                    items={items}
                    photosById={photosById}
                    onSelectMatch={handleSelectSearchMatch}
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="w-12 h-12 rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#181E2E]/95 border border-[#DFD5C3] dark:border-[#2E3854] shadow-lg flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                {/* Left: Menu + Brand */}
                <div className="pointer-events-auto flex items-center gap-1.5 h-11 px-2 rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#181E2E]/95 border border-[#DFD5C3] dark:border-[#2E3854] shadow-lg">
                  <button
                    type="button"
                    onClick={() => setMenuOpen(true)}
                    aria-label="Open menu"
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#EFE8DA] dark:hover:bg-[#252E45] cursor-pointer"
                  >
                    <Menu className="w-4 h-4" />
                  </button>
                  <span className="font-display text-sm sm:text-base font-bold tracking-tight pr-2 whitespace-nowrap">
                    {displayHome?.name || 'Little Home'}
                  </span>
                </div>

                {/* Right: Small Search Button + Lighting + Lamp + Sign in */}
                <div className="pointer-events-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label="Search items"
                    title="Search items"
                    className="w-11 h-11 rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#181E2E]/95 border border-[#DFD5C3] dark:border-[#2E3854] shadow-lg flex items-center justify-center text-[#231F1C] dark:text-[#F4EFE6] hover:bg-white dark:hover:bg-[#232B40] cursor-pointer"
                  >
                    <Search className="w-4.5 h-4.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setLightingPref(isNight ? 'day' : 'night')}
                    aria-label={isNight ? 'Switch to day mode' : 'Switch to night mode'}
                    title={isNight ? 'Day mode' : 'Night mode'}
                    className="w-11 h-11 rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#181E2E]/95 border border-[#DFD5C3] dark:border-[#2E3854] shadow-lg flex items-center justify-center text-[#231F1C] dark:text-amber-300 hover:bg-white dark:hover:bg-[#232B40] cursor-pointer"
                  >
                    {isNight ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
                  </button>

                  {isNight && selectedRoom && (
                    <button
                      type="button"
                      onClick={() => handleToggleRoomLamp(selectedRoom)}
                      aria-label={`Toggle ${selectedRoom.name} lamp`}
                      title={`Toggle ${selectedRoom.name} lamp`}
                      className={`w-11 h-11 rounded-2xl border shadow-lg flex items-center justify-center cursor-pointer ${
                        selectedRoom.lampOn
                          ? 'bg-amber-400 text-[#1F1605] border-amber-300'
                          : 'bg-[#181E2E]/95 text-slate-300 border-[#2E3854]'
                      }`}
                    >
                      <Lightbulb className="w-4.5 h-4.5" />
                    </button>
                  )}

                  {!user && (
                    <button
                      type="button"
                      onClick={handleSignIn}
                      disabled={authBusy}
                      className="h-11 px-3.5 rounded-2xl bg-[#2E6B5E] text-white text-xs font-medium shadow-lg hover:bg-[#25574C] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{authBusy ? '...' : 'Sign in'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {isOffline && (
              <div className="mt-2 max-w-md mx-auto rounded-xl bg-amber-100 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-800 px-3 py-1.5 text-[11px] text-amber-950 dark:text-amber-200 flex items-center justify-center gap-1.5 pointer-events-auto">
                <WifiOff className="w-3.5 h-3.5 shrink-0" />
                <span>Offline — check internet connection.</span>
              </div>
            )}
          </header>

          {/* Minimal Floating Bottom Showcase */}
          <BottomDrawerShowcase
            rooms={rooms}
            room={selectedRoom}
            furniture={furniture}
            items={items}
            photosById={photosById}
            selectedFurnitureId={selectedFurnitureId}
            openCompartmentId={openCompartmentId}
            highlightedItemId={highlightState.itemId}
            isSaving={isSaving}
            onSelectRoom={(roomId) => {
              setSelectedRoomId(roomId);
              const firstFurn = furniture.find((f) => f.roomId === roomId);
              setSelectedFurnitureId(firstFurn?.id || null);
              setOpenCompartmentId(null);
              triggerCamera('room', roomId);
            }}
            onFocusWholeHouse={() => {
              setOpenCompartmentId(null);
              triggerCamera('house', null);
            }}
            onSelectFurniture={(furnId) => {
              setSelectedFurnitureId(furnId);
              const furn = furniture.find((f) => f.id === furnId);
              setOpenCompartmentId(furn?.compartments[0]?.id || null);
            }}
            onSelectCompartment={setOpenCompartmentId}
            onAddRoomClick={() => setRoomModalState({ open: true, editing: null })}
            onEditRoomClick={(r) => setRoomModalState({ open: true, editing: r })}
            onDeleteRoomClick={handleRequestDeleteRoom}
            onAddFurnitureClick={(r) =>
              setFurnModalState({ open: true, room: r, editing: null })
            }
            onEditFurnitureClick={(f) =>
              setFurnModalState({
                open: true,
                room: rooms.find((r) => r.id === f.roomId) || selectedRoom,
                editing: f,
              })
            }
            onDeleteFurnitureClick={handleRequestDeleteFurniture}
            onAddCompartment={handleAddCompartment}
            onRenameCompartment={handleRenameCompartment}
            onDeleteCompartment={handleDeleteCompartment}
            onUploadFurniturePhoto={handleUploadFurniturePhoto}
            onRemoveFurniturePhoto={handleRemoveFurniturePhoto}
            onAddItemClick={(r, f, compId) =>
              setItemModalState({
                open: true,
                room: r,
                furn: f,
                compartmentId: compId,
                editing: null,
              })
            }
            onInspectItemClick={setInspectingItem}
          />

          {/* Slide-Over App Menu Sheet */}
          {menuOpen && (
            <div
              className="fixed inset-0 z-40 flex"
              role="dialog"
              aria-modal="true"
              aria-label="Home menu"
            >
              <div
                className="fixed inset-0 bg-black/45"
                onClick={() => setMenuOpen(false)}
              />
              <aside className="relative z-10 w-[300px] max-w-[85vw] h-full bg-[#FFFDF9] dark:bg-[#181E2E] border-r border-[#DFD5C3] dark:border-[#2E3854] shadow-2xl p-5 flex flex-col justify-between overflow-y-auto custom-scrollbar">
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-bold">
                        {displayHome?.name || 'Little Home'}
                      </h2>
                      <p className="text-xs text-[#6B6257] dark:text-[#A5AEC2]">
                        {rooms.length} rooms · {furniture.length} furniture · {items.length} items
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      aria-label="Close menu"
                      className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#EFE8DA] dark:hover:bg-[#252E45] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {isGuestPreview ? (
                    <div className="rounded-2xl p-3.5 bg-[#F4EFE4] dark:bg-[#222A3F] space-y-2.5">
                      <p className="text-xs text-[#4C443B] dark:text-[#CBD3E6] leading-relaxed">
                        You are exploring the interactive preview. Sign in with Google to save your own home and share with family.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          handleSignIn();
                        }}
                        disabled={authBusy}
                        className="w-full h-10 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        Sign in with Google
                      </button>
                    </div>
                  ) : (
                    user &&
                    incomingInvites.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setShowFamilyModal(true);
                        }}
                        className="w-full p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-left text-xs text-emerald-900 dark:text-emerald-200 cursor-pointer"
                      >
                        {incomingInvites.length} pending family invite — Tap to view
                      </button>
                    )
                  )}

                  {/* Lighting Mode */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-[#6B6257] dark:text-[#A5AEC2]">
                      Lighting
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F3ECE0] dark:bg-[#222A3F]">
                      {(
                        [
                          { id: 'day', label: 'Day', Icon: Sun },
                          { id: 'night', label: 'Night', Icon: Moon },
                          { id: 'auto', label: 'Auto', Icon: Clock },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setLightingPref(id)}
                          className={`h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer ${
                            lightingPref === id
                              ? 'bg-white dark:bg-[#313B57] text-[#231F1C] dark:text-amber-300 shadow-xs'
                              : 'text-[#6B6257] dark:text-[#A5AEC2]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Map & House Actions */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#6B6257] dark:text-[#A5AEC2] mb-1">
                      3D Map &amp; Home
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setOpenCompartmentId(null);
                        triggerCamera('house', null);
                      }}
                      className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Home className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300" />
                      Whole House View
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRoof((v) => !v)}
                      className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center justify-between cursor-pointer"
                    >
                      <span>{showRoof ? 'Cutaway Walls View' : 'Show Terracotta Roof'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setRoomModalState({ open: true, editing: null });
                      }}
                      className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300" />
                      Add New Room
                    </button>
                    {selectedRoom && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setFurnModalState({ open: true, room: selectedRoom, editing: null });
                        }}
                        className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300" />
                        <span className="truncate">Add Furniture to {selectedRoom.name}</span>
                      </button>
                    )}
                    {user && activeHome && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setShowFamilyModal(true);
                        }}
                        className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Users className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300" />
                        Family Sharing
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowBackupModal(true);
                      }}
                      className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Archive className="w-4 h-4 text-[#2E6B5E] dark:text-amber-300" />
                      Backup &amp; Publish
                    </button>
                    {hasSampleItems && !isGuestPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          handleRequestClearSamples();
                        }}
                        className="w-full h-10 px-3 rounded-xl text-left text-xs font-medium text-[#2E6B5E] dark:text-amber-300 hover:bg-[#F3ECE0] dark:hover:bg-[#242C42] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        Clear Sample Items
                      </button>
                    )}
                  </div>
                </div>

                {user && (
                  <div className="pt-4 border-t border-[#EFE8DC] dark:border-[#283148] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#5E554B] dark:text-[#C5CDE0] truncate">
                      {user.displayName || user.email}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        handleSignOut();
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-medium bg-[#F3ECE0] dark:bg-[#242C42] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </aside>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      {roomModalState.open && (
        <RoomModal
          editingRoom={roomModalState.editing}
          nextGridSlot={rooms.length}
          isSaving={isSaving}
          onClose={() => setRoomModalState({ open: false, editing: null })}
          onSave={handleSaveRoom}
        />
      )}

      {furnModalState.open && furnModalState.room && (
        <FurnitureModal
          room={furnModalState.room}
          editingFurniture={furnModalState.editing}
          isSaving={isSaving}
          onClose={() => setFurnModalState({ open: false, room: null, editing: null })}
          onSave={handleSaveFurniture}
        />
      )}

      {itemModalState.open && itemModalState.room && itemModalState.furn && (
        <ItemModal
          room={itemModalState.room}
          furniture={itemModalState.furn}
          compartmentId={itemModalState.compartmentId}
          editingItem={itemModalState.editing}
          existingPhoto={
            itemModalState.editing?.photoId
              ? photosById[itemModalState.editing.photoId]
              : undefined
          }
          isSaving={isSaving}
          onClose={() =>
            setItemModalState({
              open: false,
              room: null,
              furn: null,
              compartmentId: '',
              editing: null,
            })
          }
          onSave={handleSaveItem}
          onSaveMany={handleSaveManyItems}
        />
      )}

      {movingItem && (
        <MoveItemModal
          item={movingItem}
          rooms={rooms}
          furniture={furniture}
          isSaving={isSaving}
          onClose={() => setMovingItem(null)}
          onMove={handleMoveItem}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          isBusy={isSaving}
          onCancel={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      )}

      {showFamilyModal && user && activeHome && (
        <FamilyModal
          currentUserUid={user.uid}
          activeHome={activeHome}
          homeRefs={homeRefs}
          members={members}
          outgoingInvites={outgoingInvites}
          incomingInvites={incomingInvites}
          isSaving={isSaving}
          onClose={() => setShowFamilyModal(false)}
          onSwitchHome={async (homeId) => {
            await setActiveHomePreference(user.uid, homeId);
            setShowFamilyModal(false);
          }}
          onCreateHome={async (name, includeSample) => {
            await createNewHome(user, name, includeSample);
          }}
          onRenameHome={async (name) => {
            await renameHome(user.uid, activeHome.id, name);
          }}
          onSendInvite={async (email) => {
            await sendFamilyInvite(user, activeHome, email);
          }}
          onRevokeInvite={async (inviteId) => {
            await revokeFamilyInvite(inviteId);
          }}
          onAcceptInvite={async (invite) => {
            await acceptFamilyInvite(user, invite);
            showToast(`Joined ${invite.homeName}.`);
          }}
          onRemoveMember={async (memberUid) => {
            await removeFamilyMember(activeHome.id, memberUid);
            showToast('Family member removed.');
          }}
          onLeaveHome={async () => {
            await leaveSharedHome(user.uid, activeHome.id);
            setShowFamilyModal(false);
            showToast('Left shared home.');
          }}
        />
      )}

      {showBackupModal && displayHome && (
        <BackupAndPublishModal
          activeHome={displayHome}
          rooms={rooms}
          furniture={furniture}
          items={items}
          photos={photos}
          hasSampleItems={hasSampleItems}
          isGuestPreview={isGuestPreview}
          isBusy={isSaving}
          onClose={() => setShowBackupModal(false)}
          onImportBackup={async (bundle: HomeBackupBundle) => {
            if (!user || !activeHome) return;
            setIsSaving(true);
            try {
              const stats = await importHomeBackupBundle(activeHome.id, user.uid, bundle);
              showToast(
                `Imported ${stats.importedRooms} rooms, ${stats.importedItems} items.`,
              );
            } finally {
              setIsSaving(false);
            }
          }}
          onRequestClearSamples={handleRequestClearSamples}
        />
      )}

      {inspectingItem && (() => {
        const r = rooms.find((rm) => rm.id === inspectingItem.roomId);
        const f = furniture.find((fn) => fn.id === inspectingItem.furnitureId);
        const comp = f?.compartments.find((c) => c.id === inspectingItem.compartmentId);
        return (
          <ItemInspectModal
            item={inspectingItem}
            roomName={r?.name || 'Room'}
            furnitureName={f?.name || 'Furniture'}
            compartmentLabel={comp?.label || 'Drawer'}
            photo={inspectingItem.photoId ? photosById[inspectingItem.photoId] : undefined}
            onClose={() => setInspectingItem(null)}
            onEdit={() => {
              const target = inspectingItem;
              setInspectingItem(null);
              setItemModalState({
                open: true,
                room: r || null,
                furn: f || null,
                compartmentId: target.compartmentId,
                editing: target,
              });
            }}
            onMove={() => {
              const target = inspectingItem;
              setInspectingItem(null);
              setMovingItem(target);
            }}
            onDelete={() => {
              const target = inspectingItem;
              setInspectingItem(null);
              handleRequestDeleteItem(target);
            }}
          />
        );
      })()}

      {/* Subtle Toast Feedback (Positioned cleanly at top-right under HUD) */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 right-4 z-50 px-4 py-2.5 rounded-2xl text-xs font-medium shadow-lg border ${
            toast.tone === 'err'
              ? 'bg-rose-800 text-white border-rose-700'
              : 'bg-[#231F1C] dark:bg-[#F4EFE6] text-white dark:text-[#141824] border-black/10'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LittleHomeWorkspace />
    </ErrorBoundary>
  );
}
