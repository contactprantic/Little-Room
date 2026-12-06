import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Check,
  Edit3,
  Home,
  MoreHorizontal,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { compressImageFile, resolveFurnitureVisual } from '../services/illustrationAdapter';
import { FurnitureIconBadge } from './FurnitureIconBadge';
import { ItemIconBadge } from './ItemIconBadge';
import type {
  Compartment,
  FurnitureDoc,
  InventoryItemDoc,
  PhotoAssetDoc,
  RoomDoc,
} from '../types/inventory';

interface BottomDrawerShowcaseProps {
  rooms: RoomDoc[];
  room: RoomDoc | null;
  furniture: FurnitureDoc[];
  items: InventoryItemDoc[];
  photosById: Record<string, PhotoAssetDoc>;
  selectedFurnitureId: string | null;
  openCompartmentId: string | null;
  highlightedItemId?: string | null;
  isSaving: boolean;
  onSelectRoom: (roomId: string) => void;
  onFocusWholeHouse: () => void;
  onSelectFurniture: (furnitureId: string) => void;
  onSelectCompartment: (compartmentId: string | null) => void;
  onAddRoomClick: () => void;
  onEditRoomClick: (room: RoomDoc) => void;
  onDeleteRoomClick: (room: RoomDoc) => void;
  onAddFurnitureClick: (room: RoomDoc) => void;
  onEditFurnitureClick: (furn: FurnitureDoc) => void;
  onDeleteFurnitureClick: (furn: FurnitureDoc) => void;
  onAddCompartment: (furn: FurnitureDoc, label: string) => Promise<void>;
  onRenameCompartment: (furn: FurnitureDoc, compId: string, label: string) => Promise<void>;
  onDeleteCompartment: (furn: FurnitureDoc, comp: Compartment) => Promise<void>;
  onUploadFurniturePhoto: (
    furn: FurnitureDoc,
    photo: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp'; width: number; height: number },
  ) => Promise<void>;
  onRemoveFurniturePhoto: (furn: FurnitureDoc) => Promise<void>;
  onAddItemClick: (room: RoomDoc, furn: FurnitureDoc, compId: string) => void;
  onInspectItemClick: (item: InventoryItemDoc) => void;
}

export const BottomDrawerShowcase: React.FC<BottomDrawerShowcaseProps> = ({
  rooms,
  room,
  furniture,
  items,
  photosById,
  selectedFurnitureId,
  openCompartmentId,
  highlightedItemId,
  isSaving,
  onSelectRoom,
  onFocusWholeHouse,
  onSelectFurniture,
  onSelectCompartment,
  onAddRoomClick,
  onEditRoomClick,
  onDeleteRoomClick,
  onAddFurnitureClick,
  onEditFurnitureClick,
  onDeleteFurnitureClick,
  onAddCompartment,
  onRenameCompartment,
  onDeleteCompartment,
  onUploadFurniturePhoto,
  onRemoveFurniturePhoto,
  onAddItemClick,
  onInspectItemClick,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [showAddComp, setShowAddComp] = useState(false);
  const [newCompLabel, setNewCompLabel] = useState('');
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [editingCompLabel, setEditingCompLabel] = useState('');

  useEffect(() => {
    setMenuOpen(false);
    setShowAddComp(false);
    setEditingCompId(null);
  }, [openCompartmentId, selectedFurnitureId, room?.id]);

  if (!room) {
    return (
      <div className="fixed bottom-3 left-0 right-0 z-20 px-3 pointer-events-none">
        <div className="max-w-md mx-auto pointer-events-auto rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#181E2E]/95 border border-[#DFD5C3] dark:border-[#2E3854] px-4 py-2.5 shadow-xl flex items-center justify-between gap-3">
          <span className="text-xs text-[#5E554B] dark:text-[#C5CDE0]">
            Add a room to start organizing
          </span>
          <button
            type="button"
            onClick={onAddRoomClick}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium min-h-[36px] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Room
          </button>
        </div>
      </div>
    );
  }

  const roomFurniture = furniture.filter((f) => f.roomId === room.id);
  const activeFurniture =
    roomFurniture.find((f) => f.id === selectedFurnitureId) || roomFurniture[0] || null;
  const activeCompartment =
    activeFurniture?.compartments.find((c) => c.id === openCompartmentId) || null;

  const isDrawerTrayOpen = Boolean(activeFurniture && activeCompartment);

  const drawerItems =
    activeFurniture && activeCompartment
      ? items.filter(
          (i) =>
            i.roomId === room.id &&
            i.furnitureId === activeFurniture.id &&
            i.compartmentId === activeCompartment.id,
        )
      : [];

  const visual = activeFurniture ? resolveFurnitureVisual(activeFurniture, photosById) : null;

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeFurniture) return;
    setPhotoError(null);
    setPhotoUploading(true);
    try {
      const compressed = await compressImageFile(file);
      await onUploadFurniturePhoto(activeFurniture, compressed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleCreateComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFurniture || !newCompLabel.trim()) return;
    await onAddCompartment(activeFurniture, newCompLabel.trim());
    setNewCompLabel('');
    setShowAddComp(false);
  };

  const handleSaveRenameComp = async (compId: string) => {
    if (!activeFurniture || !editingCompLabel.trim()) return;
    await onRenameCompartment(activeFurniture, compId, editingCompLabel.trim());
    setEditingCompId(null);
  };

  return (
    <div className="fixed bottom-3 left-0 right-0 z-20 px-3 pointer-events-none">
      <div className="max-w-lg mx-auto pointer-events-auto">
        <AnimatePresence mode="wait">
          {!isDrawerTrayOpen ? (
            <motion.div
              key="room-strip"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.16 }}
              className="rounded-2xl bg-[#FFFDF9]/95 dark:bg-[#181E2E]/95 border border-[#DFD5C3] dark:border-[#2E3854] shadow-xl overflow-hidden"
            >
              {/* Furniture & Storage Icon/Image Quick Row for Active Room */}
              <div className="px-2.5 pt-2 pb-1.5 border-b border-[#EFE8DC] dark:border-[#283148] flex items-center gap-2 overflow-x-auto no-scrollbar">
                {roomFurniture.map((furn) => {
                  const furnPhoto = furn.photoId ? photosById[furn.photoId] : undefined;
                  return (
                    <button
                      key={furn.id}
                      type="button"
                      onClick={() => onSelectFurniture(furn.id)}
                      title={furn.name}
                      aria-label={furn.name}
                      className="shrink-0 rounded-xl hover:scale-[1.03] transition-transform cursor-pointer"
                    >
                      <FurnitureIconBadge
                        category={furn.category}
                        illustrationStyle={furn.illustrationStyle}
                        photoDataUrl={furnPhoto?.dataUrl}
                        name={furn.name}
                        size="sm"
                        active={furn.id === activeFurniture?.id}
                      />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onAddFurnitureClick(room)}
                  title="Add furniture or storage"
                  aria-label="Add furniture or storage"
                  className="w-10 h-10 rounded-xl border border-dashed border-[#B7A994] dark:border-[#49567A] text-[#2E6B5E] dark:text-amber-300 flex items-center justify-center shrink-0 hover:bg-[#F3ECE0] dark:hover:bg-[#232B40] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Room Switcher Row */}
              <div className="px-2 py-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onFocusWholeHouse}
                  title="Whole House View"
                  aria-label="Whole House View"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#EFE8DA] dark:hover:bg-[#252E45] shrink-0 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                </button>

                <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {rooms.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onSelectRoom(r.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer ${
                        r.id === room.id
                          ? 'bg-[#2E6B5E] text-white dark:bg-amber-400 dark:text-[#1F1605]'
                          : 'text-[#4C443B] dark:text-[#C5CDE0] hover:bg-[#F3ECE0] dark:hover:bg-[#242C42]'
                      }`}
                    >
                      {r.name}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onAddRoomClick}
                  aria-label="Add room"
                  title="Add Room"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#2E6B5E] dark:text-amber-300 hover:bg-[#EFE8DA] dark:hover:bg-[#252E45] shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.section
              key="drawer-tray"
              aria-label="Open Drawer Items"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.18 }}
              className="relative rounded-3xl bg-[#FFFDF9]/96 dark:bg-[#181E2E]/96 border border-[#DFD5C3] dark:border-[#2E3854] shadow-2xl"
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoFile}
                className="hidden"
              />

              {/* Compact Header */}
              <div className="px-3.5 pt-2.5 pb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    title={visual?.photoDataUrl ? 'Change furniture photo' : 'Add real furniture photo'}
                    className="shrink-0 cursor-pointer"
                  >
                    <FurnitureIconBadge
                      category={activeFurniture!.category}
                      illustrationStyle={activeFurniture!.illustrationStyle}
                      photoDataUrl={visual?.photoDataUrl}
                      name={activeFurniture!.name}
                      size="xs"
                    />
                  </button>
                  <div className="min-w-0 truncate">
                    <span className="text-xs font-semibold text-[#231F1C] dark:text-[#F4EFE6]">
                      {activeFurniture!.name}
                    </span>
                    <span className="text-xs text-[#7A6F62] dark:text-[#9AA3B8]">
                      {' · '}
                      {room.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 relative">
                  <button
                    type="button"
                    onClick={() =>
                      onAddItemClick(room, activeFurniture!, activeCompartment!.id)
                    }
                    aria-label="Add item"
                    title="Add item"
                    className="h-8 px-2.5 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium inline-flex items-center gap-1 hover:bg-[#25574C] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-label="Manage drawer and furniture"
                    className="w-8 h-8 flex items-center justify-center rounded-xl text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#EFE8DA] dark:hover:bg-[#252E45] cursor-pointer"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectCompartment(null)}
                    aria-label="Close drawer"
                    className="w-8 h-8 flex items-center justify-center rounded-xl text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#EFE8DA] dark:hover:bg-[#252E45] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* Compact Overflow Menu */}
                  {menuOpen && (
                    <div className="absolute right-0 bottom-10 w-52 rounded-2xl bg-white dark:bg-[#1C2233] border border-[#DFD5C3] dark:border-[#2E3854] shadow-2xl py-1.5 z-30 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          photoInputRef.current?.click();
                        }}
                        disabled={photoUploading || isSaving}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#F5EFE4] dark:hover:bg-[#252E45] cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        {visual?.photoDataUrl ? 'Change Furniture Photo' : 'Add Real Furniture Photo'}
                      </button>
                      {visual?.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onRemoveFurniturePhoto(activeFurniture!);
                          }}
                          className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove Furniture Photo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setShowAddComp(true);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#F5EFE4] dark:hover:bg-[#252E45] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Drawer / Shelf
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setEditingCompId(activeCompartment!.id);
                          setEditingCompLabel(activeCompartment!.label);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#F5EFE4] dark:hover:bg-[#252E45] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Rename {activeCompartment!.label}
                      </button>
                      {activeFurniture!.compartments.length > 1 && drawerItems.length === 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onDeleteCompartment(activeFurniture!, activeCompartment!);
                          }}
                          className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove {activeCompartment!.label}
                        </button>
                      )}
                      <div className="my-1 border-t border-[#EFE8DC] dark:border-[#283148]" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onEditFurnitureClick(activeFurniture!);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#F5EFE4] dark:hover:bg-[#252E45] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit {activeFurniture!.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onAddFurnitureClick(room);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#F5EFE4] dark:hover:bg-[#252E45] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Furniture to {room.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onEditRoomClick(room);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-[#231F1C] dark:text-[#F4EFE6] hover:bg-[#F5EFE4] dark:hover:bg-[#252E45] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Rename {room.name}
                      </button>
                      <div className="my-1 border-t border-[#EFE8DC] dark:border-[#283148]" />
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onDeleteFurnitureClick(activeFurniture!);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete {activeFurniture!.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onDeleteRoomClick(room);
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete {room.name}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {photoError && (
                <div className="px-3.5 pb-1 text-[11px] text-rose-700 dark:text-rose-300">
                  {photoError}
                </div>
              )}

              {/* Inline Rename / Add Drawer Bar when triggered from menu */}
              {(showAddComp || editingCompId) && (
                <form
                  onSubmit={
                    editingCompId
                      ? (e) => {
                          e.preventDefault();
                          handleSaveRenameComp(editingCompId);
                        }
                      : handleCreateComp
                  }
                  className="px-3.5 pb-2 flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    autoFocus
                    value={editingCompId ? editingCompLabel : newCompLabel}
                    onChange={(e) =>
                      editingCompId
                        ? setEditingCompLabel(e.target.value)
                        : setNewCompLabel(e.target.value)
                    }
                    placeholder={editingCompId ? 'Drawer name...' : 'New drawer name...'}
                    maxLength={40}
                    className="flex-1 h-8 px-2.5 rounded-xl bg-white dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-xs"
                  />
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="h-8 w-8 flex items-center justify-center rounded-xl bg-[#2E6B5E] text-white cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddComp(false);
                      setEditingCompId(null);
                    }}
                    className="h-8 w-8 flex items-center justify-center rounded-xl text-[#6B6257] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}

              {/* Single-Line Drawer Tabs (+ icon furniture switch if room has >1 piece) */}
              <div className="px-3.5 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {roomFurniture.length > 1 && (
                  <div className="flex items-center gap-1 pr-1.5 mr-0.5 border-r border-[#E4DBCD] dark:border-[#2E3854] shrink-0">
                    {roomFurniture.map((f) => {
                      const fPhoto = f.photoId ? photosById[f.photoId] : undefined;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onSelectFurniture(f.id)}
                          title={f.name}
                          aria-label={f.name}
                          className="shrink-0 rounded-xl cursor-pointer"
                        >
                          <FurnitureIconBadge
                            category={f.category}
                            illustrationStyle={f.illustrationStyle}
                            photoDataUrl={fPhoto?.dataUrl}
                            name={f.name}
                            size="xs"
                            active={f.id === activeFurniture!.id}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeFurniture!.compartments.map((comp) => {
                  const isOpen = activeCompartment!.id === comp.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => onSelectCompartment(comp.id)}
                      className={`h-8 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isOpen
                          ? 'bg-[#2E6B5E] text-white dark:bg-amber-400 dark:text-[#1F1605]'
                          : 'bg-[#F3ECE0] dark:bg-[#232B40] text-[#5E554B] dark:text-[#B4BDD1]'
                      }`}
                    >
                      {comp.label}
                    </button>
                  );
                })}
              </div>

              {/* Minimal Item Showcase: Just Photo / Icon + Item Name */}
              <div className="px-3.5 pb-3 pt-2 border-t border-[#EFE8DC] dark:border-[#283148]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCompartment!.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.14 }}
                  >
                    {drawerItems.length === 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          onAddItemClick(room, activeFurniture!, activeCompartment!.id)
                        }
                        className="w-full h-11 rounded-2xl bg-[#F6F1E6] dark:bg-[#21283B] text-xs font-medium text-[#5E554B] dark:text-[#B4BDD1] flex items-center justify-center gap-1.5 hover:bg-[#EDE5D5] dark:hover:bg-[#293148] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Empty · Add item to {activeCompartment!.label}
                      </button>
                    ) : (
                      <div className="flex items-stretch gap-2.5 overflow-x-auto no-scrollbar">
                        {drawerItems.map((item) => {
                          const itemPhoto = item.photoId ? photosById[item.photoId] : undefined;
                          const isMatch = highlightedItemId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onInspectItemClick(item)}
                              className={`w-[84px] shrink-0 flex flex-col items-center text-center gap-1.5 p-1.5 rounded-2xl transition-colors cursor-pointer ${
                                isMatch
                                  ? 'bg-amber-50 dark:bg-amber-950/50 ring-2 ring-amber-400'
                                  : 'hover:bg-[#F3ECE0] dark:hover:bg-[#232B40]'
                              }`}
                            >
                              {itemPhoto?.dataUrl ? (
                                <img
                                  src={itemPhoto.dataUrl}
                                  alt={item.name}
                                  referrerPolicy="no-referrer"
                                  className="w-12 h-12 rounded-xl object-cover border border-[#DDD3C3] dark:border-[#343F5E]"
                                />
                              ) : (
                                <ItemIconBadge
                                  name={item.name}
                                  keywords={item.keywords}
                                  size="md"
                                />
                              )}
                              <span className="text-[11px] font-medium leading-tight text-[#231F1C] dark:text-[#F4EFE6] line-clamp-2 w-full">
                                {item.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
