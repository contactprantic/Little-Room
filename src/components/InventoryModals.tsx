import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Edit3, FolderInput, Plus, Search, Trash2, X } from 'lucide-react';
import {
  FURNITURE_STORAGE_TEMPLATES,
  SMALL_ITEM_GROUPS,
  SMALL_ITEMS_CATALOG,
  type SmallItemGroupId,
} from '../services/homeCatalog';
import { compressImageFile } from '../services/illustrationAdapter';
import { FurnitureIconBadge } from './FurnitureIconBadge';
import { ItemIconBadge } from './ItemIconBadge';
import {
  FURNITURE_PRESETS,
  ILLUSTRATION_STYLE_LABELS,
  ROOM_PRESETS,
  type Compartment,
  type FurnitureCategory,
  type FurnitureDoc,
  type IllustrationStyle,
  type InventoryItemDoc,
  type PhotoAssetDoc,
  type RoomDoc,
  type RoomType,
} from '../types/inventory';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#1C2233] border border-[#E4DBCD] dark:border-[#2B344D] rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE8DC] dark:border-[#283148] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-[#231F1C] dark:text-[#F4EFE6] truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[#6B6257] dark:text-[#A5AEC2] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B6257] dark:text-[#A5AEC2] hover:bg-[#F4EFE4] dark:hover:bg-[#252E45] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto custom-scrollbar">{children}</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------
// Room Modal (Add / Edit)
// ---------------------------------------------------------
interface RoomModalProps {
  editingRoom: RoomDoc | null;
  nextGridSlot: number;
  isSaving: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    type: RoomType;
    floor: number;
    wallColor: string;
    floorColor: string;
  }) => Promise<void>;
}

const WALL_SWATCHES = ['#E9E2D0', '#E5E8EE', '#E4ECE5', '#EFE4D6', '#ECE2DC', '#DFECEE'];

export const RoomModal: React.FC<RoomModalProps> = ({
  editingRoom,
  isSaving,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(editingRoom?.name || '');
  const [type, setType] = useState<RoomType>(editingRoom?.type || 'living');
  const [floor, setFloor] = useState<number>(editingRoom?.floor ?? 0);
  const [wallColor, setWallColor] = useState(
    editingRoom?.wallColor || ROOM_PRESETS.living.wallColor,
  );
  const [error, setError] = useState<string | null>(null);

  const handleTypeChange = (nextType: RoomType) => {
    setType(nextType);
    if (!editingRoom) {
      setWallColor(ROOM_PRESETS[nextType].wallColor);
      if (!name.trim() || Object.values(ROOM_PRESETS).some((p) => p.label === name.trim())) {
        setName(ROOM_PRESETS[nextType].label);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a room name.');
      return;
    }
    setError(null);
    await onSave({
      name: name.trim(),
      type,
      floor,
      wallColor,
      floorColor: ROOM_PRESETS[type].floorColor,
    });
  };

  return (
    <ModalShell
      title={editingRoom ? `Rename ${editingRoom.name}` : 'Add a New Room'}
      subtitle="Rooms appear inside your isometric miniature house."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Room type
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(ROOM_PRESETS) as RoomType[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleTypeChange(key)}
                className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors min-h-[40px] cursor-pointer ${
                  type === key
                    ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                    : 'bg-[#FAF6EE] dark:bg-[#232B40] text-[#231F1C] dark:text-[#F4EFE6] border-[#E4DBCD] dark:border-[#343F5E]'
                }`}
              >
                {ROOM_PRESETS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Room name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Kids Bedroom, Hallway, Attic"
            maxLength={60}
            className="w-full h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E6B5E]"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
              House level
            </label>
            <div className="flex gap-2">
              {[
                { val: 1, label: 'Upstairs' },
                { val: 0, label: 'Ground' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setFloor(opt.val)}
                  className={`flex-1 h-10 rounded-xl text-xs font-medium border cursor-pointer ${
                    floor === opt.val
                      ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                      : 'bg-[#FAF6EE] dark:bg-[#232B40] border-[#E4DBCD] dark:border-[#343F5E]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
              Wall tint
            </label>
            <div className="flex items-center gap-2 h-10">
              {WALL_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setWallColor(hex)}
                  aria-label={`Wall color ${hex}`}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                    wallColor === hex ? 'border-[#231F1C] dark:border-amber-300 scale-110' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {error && <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#F4EFE4] dark:hover:bg-[#252E45] min-h-[44px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#2E6B5E] text-white hover:bg-[#25574C] disabled:opacity-50 min-h-[44px] cursor-pointer"
          >
            {isSaving ? 'Saving...' : editingRoom ? 'Save Changes' : 'Add Room'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// ---------------------------------------------------------
// Furniture Modal (Add / Edit)
// ---------------------------------------------------------
interface FurnitureModalProps {
  room: RoomDoc;
  editingFurniture: FurnitureDoc | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    category: FurnitureCategory;
    illustrationStyle: IllustrationStyle;
    compartments: Compartment[];
  }) => Promise<void>;
}

export const FurnitureModal: React.FC<FurnitureModalProps> = ({
  room,
  editingFurniture,
  isSaving,
  onClose,
  onSave,
}) => {
  const [category, setCategory] = useState<FurnitureCategory>(
    editingFurniture?.category || 'desk',
  );
  const [name, setName] = useState(editingFurniture?.name || '');
  const [illustrationStyle, setIllustrationStyle] = useState<IllustrationStyle>(
    editingFurniture?.illustrationStyle || 'classic-oak',
  );
  const [compartments, setCompartments] = useState<Compartment[]>(
    editingFurniture?.compartments ||
      FURNITURE_PRESETS.desk.defaultCompartments.map((label, idx) => ({
        id: `comp_new_${idx + 1}`,
        label,
      })),
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(
    editingFurniture ? null : 'tpl_study_desk',
  );
  const [error, setError] = useState<string | null>(null);

  const orderedTemplates = useMemo(() => {
    return [...FURNITURE_STORAGE_TEMPLATES].sort((a, b) => {
      const aMatch = a.rooms.includes(room.type) ? 0 : 1;
      const bMatch = b.rooms.includes(room.type) ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [room.type]);

  const applyTemplate = (tplId: string) => {
    const tpl = FURNITURE_STORAGE_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setSelectedTemplateId(tpl.id);
    setCategory(tpl.category);
    setName(tpl.name);
    setIllustrationStyle(tpl.style);
    setCompartments(
      tpl.compartments.map((label, idx) => ({
        id: `comp_new_${idx + 1}_${Date.now().toString(36)}`,
        label,
      })),
    );
  };

  const handleCategoryChange = (nextCat: FurnitureCategory) => {
    setSelectedTemplateId(null);
    setCategory(nextCat);
    if (!editingFurniture) {
      setCompartments(
        FURNITURE_PRESETS[nextCat].defaultCompartments.map((label, idx) => ({
          id: `comp_new_${idx + 1}_${Date.now().toString(36)}`,
          label,
        })),
      );
      if (!name.trim() || Object.values(FURNITURE_PRESETS).some((p) => p.label === name.trim())) {
        setName(FURNITURE_PRESETS[nextCat].label);
      }
    }
  };

  const handleAddCompartmentRow = () => {
    if (compartments.length >= 24) return;
    setCompartments([
      ...compartments,
      {
        id: `comp_${Date.now().toString(36)}_${compartments.length + 1}`,
        label: `Compartment ${compartments.length + 1}`,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please name this furniture piece.');
      return;
    }
    const cleanComps = compartments.filter((c) => c.label.trim().length > 0);
    if (cleanComps.length === 0) {
      setError('Add at least one drawer or shelf.');
      return;
    }
    setError(null);
    await onSave({
      name: name.trim(),
      category,
      illustrationStyle,
      compartments: cleanComps.map((c) => ({ id: c.id, label: c.label.trim() })),
    });
  };

  return (
    <ModalShell
      title={editingFurniture ? `Edit ${editingFurniture.name}` : `Add Furniture to ${room.name}`}
      subtitle="Pick a home storage unit or customize your own drawers and shelves."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!editingFurniture && (
          <div>
            <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
              Quick pick furniture &amp; storage
            </label>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {orderedTemplates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl.id)}
                  className={`pl-1.5 pr-3 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    selectedTemplateId === tpl.id
                      ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                      : 'bg-[#FAF6EE] dark:bg-[#232B40] text-[#231F1C] dark:text-[#F4EFE6] border-[#E4DBCD] dark:border-[#343F5E] hover:bg-[#F1EAE0]'
                  }`}
                >
                  <FurnitureIconBadge
                    category={tpl.category}
                    illustrationStyle={tpl.style}
                    size="xs"
                  />
                  <span>{tpl.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            3D furniture style
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(FURNITURE_PRESETS) as FurnitureCategory[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handleCategoryChange(key)}
                className={`px-2 py-2.5 rounded-xl text-[11px] font-medium border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                  category === key
                    ? 'bg-[#2E6B5E] text-white border-[#2E6B5E]'
                    : 'bg-[#FAF6EE] dark:bg-[#232B40] border-[#E4DBCD] dark:border-[#343F5E]'
                }`}
              >
                <FurnitureIconBadge
                  category={key}
                  illustrationStyle={illustrationStyle}
                  size="sm"
                />
                <span className="truncate max-w-full">{FURNITURE_PRESETS[key].label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Furniture name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Wooden Desk, Spice Cupboard"
            maxLength={60}
            className="w-full h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E6B5E]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Finish & color
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(ILLUSTRATION_STYLE_LABELS) as IllustrationStyle[]).map((styleKey) => {
              const info = ILLUSTRATION_STYLE_LABELS[styleKey];
              return (
                <button
                  key={styleKey}
                  type="button"
                  onClick={() => setIllustrationStyle(styleKey)}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                    illustrationStyle === styleKey
                      ? 'border-[#2E6B5E] dark:border-amber-400 ring-1 ring-[#2E6B5E]'
                      : 'border-[#E4DBCD] dark:border-[#343F5E]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: info.primary }}
                  />
                  <span className="truncate">{info.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0]">
              Drawers / shelves ({compartments.length})
            </label>
            <button
              type="button"
              onClick={handleAddCompartmentRow}
              className="text-xs font-medium text-[#2E6B5E] dark:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add slot
            </button>
          </div>
          <div className="space-y-2 max-h-44 overflow-y-auto custom-scrollbar pr-1">
            {compartments.map((comp, idx) => (
              <div key={comp.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={comp.label}
                  onChange={(e) => {
                    const next = [...compartments];
                    next[idx] = { ...comp, label: e.target.value };
                    setCompartments(next);
                  }}
                  maxLength={40}
                  className="flex-1 h-10 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
                />
                {compartments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setCompartments(compartments.filter((_, i) => i !== idx))}
                    aria-label={`Remove ${comp.label}`}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {error && <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#F4EFE4] dark:hover:bg-[#252E45] min-h-[44px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#2E6B5E] text-white hover:bg-[#25574C] disabled:opacity-50 min-h-[44px] cursor-pointer"
          >
            {isSaving ? 'Saving...' : editingFurniture ? 'Save Furniture' : 'Add Furniture'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// ---------------------------------------------------------
// Item Modal (Add / Edit)
// ---------------------------------------------------------
interface ItemModalProps {
  room: RoomDoc;
  furniture: FurnitureDoc;
  compartmentId: string;
  editingItem: InventoryItemDoc | null;
  existingPhoto?: PhotoAssetDoc;
  isSaving: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    description: string;
    keywords: string;
    quantity: number;
    newPhoto?: { dataUrl: string; mimeType: 'image/jpeg' | 'image/webp'; width: number; height: number } | null;
    removeExistingPhoto?: boolean;
  }) => Promise<void>;
  onSaveMany?: (
    items: Array<{
      name: string;
      description: string;
      keywords: string;
      quantity: number;
    }>,
  ) => Promise<void>;
}

export const ItemModal: React.FC<ItemModalProps> = ({
  room,
  furniture,
  compartmentId,
  editingItem,
  existingPhoto,
  isSaving,
  onClose,
  onSave,
  onSaveMany,
}) => {
  const compLabel =
    furniture.compartments.find((c) => c.id === compartmentId)?.label || 'Compartment';
  const showCatalogOption = !editingItem && Boolean(onSaveMany);
  const [mode, setMode] = useState<'catalog' | 'custom'>(showCatalogOption ? 'catalog' : 'custom');

  // Quick-Pick Household Small-Things Catalog State
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<SmallItemGroupId | 'all'>('all');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return SMALL_ITEMS_CATALOG.filter((tpl) => {
      if (selectedGroup !== 'all' && tpl.group !== selectedGroup) return false;
      if (!q) return true;
      return `${tpl.name} ${tpl.keywords} ${tpl.description}`.toLowerCase().includes(q);
    });
  }, [catalogSearch, selectedGroup]);

  const toggleCatalogItem = (id: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSaveSelectedCatalog = async () => {
    if (!onSaveMany || selectedTemplateIds.length === 0) return;
    const chosen = SMALL_ITEMS_CATALOG.filter((t) => selectedTemplateIds.includes(t.id)).map(
      (t) => ({
        name: t.name,
        description: t.description,
        keywords: t.keywords,
        quantity: t.defaultQty,
      }),
    );
    await onSaveMany(chosen);
  };

  // Custom Item Form State
  const [name, setName] = useState(editingItem?.name || '');
  const [description, setDescription] = useState(editingItem?.description || '');
  const [keywords, setKeywords] = useState(editingItem?.keywords || '');
  const [quantity, setQuantity] = useState(editingItem?.quantity ?? 1);
  const [newPhoto, setNewPhoto] = useState<{
    dataUrl: string;
    mimeType: 'image/jpeg' | 'image/webp';
    width: number;
    height: number;
  } | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewUrl = newPhoto?.dataUrl || (!removeExistingPhoto ? existingPhoto?.dataUrl : undefined);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    try {
      const compressed = await compressImageFile(file);
      setNewPhoto(compressed);
      setRemoveExistingPhoto(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter an item name.');
      return;
    }
    setError(null);
    await onSave({
      name: name.trim(),
      description: description.trim(),
      keywords: keywords.trim(),
      quantity: Math.max(1, Math.min(999, Number(quantity) || 1)),
      newPhoto,
      removeExistingPhoto,
    });
  };

  return (
    <ModalShell
      title={editingItem ? `Edit ${editingItem.name}` : `Put in ${compLabel}`}
      subtitle={`${room.name} → ${furniture.name} → ${compLabel}`}
      onClose={onClose}
    >
      {showCatalogOption && (
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F3ECE0] dark:bg-[#232B40] mb-4">
          <button
            type="button"
            onClick={() => setMode('catalog')}
            className={`h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              mode === 'catalog'
                ? 'bg-white dark:bg-[#313B57] text-[#231F1C] dark:text-[#F4EFE6] shadow-xs'
                : 'text-[#6B6257] dark:text-[#A5AEC2]'
            }`}
          >
            Small-Things Inventory
          </button>
          <button
            type="button"
            onClick={() => setMode('custom')}
            className={`h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              mode === 'custom'
                ? 'bg-white dark:bg-[#313B57] text-[#231F1C] dark:text-[#F4EFE6] shadow-xs'
                : 'text-[#6B6257] dark:text-[#A5AEC2]'
            }`}
          >
            Custom Item
          </button>
        </div>
      )}

      {mode === 'catalog' && showCatalogOption ? (
        <div className="space-y-3">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-3 text-[#7A6F62] dark:text-[#9AA3B8] pointer-events-none" />
            <input
              type="search"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Find keys, usb, charger, band-aids, tools..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-xs focus:outline-none focus:ring-2 focus:ring-[#2E6B5E]"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className={`h-8 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                selectedGroup === 'all'
                  ? 'bg-[#2E6B5E] text-white'
                  : 'bg-[#F3ECE0] dark:bg-[#232B40] text-[#5E554B] dark:text-[#B4BDD1]'
              }`}
            >
              All ({SMALL_ITEMS_CATALOG.length})
            </button>
            {SMALL_ITEM_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroup(g.id)}
                className={`h-8 px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedGroup === g.id
                    ? 'bg-[#2E6B5E] text-white'
                    : 'bg-[#F3ECE0] dark:bg-[#232B40] text-[#5E554B] dark:text-[#B4BDD1]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[42vh] overflow-y-auto custom-scrollbar pr-0.5">
            {filteredCatalog.length === 0 ? (
              <div className="col-span-full py-6 text-center text-xs text-[#6B6257] dark:text-[#A5AEC2]">
                No matches — switch to &ldquo;Custom Item&rdquo; to add &ldquo;{catalogSearch}&rdquo;.
              </div>
            ) : (
              filteredCatalog.map((tpl) => {
                const checked = selectedTemplateIds.includes(tpl.id);
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => toggleCatalogItem(tpl.id)}
                    className={`p-2 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                      checked
                        ? 'bg-[#E9F3F0] dark:bg-[#213633] border-[#2E6B5E] dark:border-amber-400'
                        : 'bg-[#FAF6EE] dark:bg-[#20273B] border-[#E4DBCD] dark:border-[#303B57] hover:bg-[#F3ECE0]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ItemIconBadge name={tpl.name} keywords={tpl.keywords} size="sm" />
                      <span className="text-xs font-medium text-[#231F1C] dark:text-[#F4EFE6] truncate">
                        {tpl.name}
                      </span>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                        checked
                          ? 'bg-[#2E6B5E] border-[#2E6B5E] text-white'
                          : 'border-[#C7B9A5] dark:border-[#49567A]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EFE8DC] dark:border-[#283148]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] min-h-[44px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving || selectedTemplateIds.length === 0}
              onClick={handleSaveSelectedCatalog}
              className="px-5 py-2.5 rounded-xl text-xs font-medium bg-[#2E6B5E] text-white hover:bg-[#25574C] disabled:opacity-45 min-h-[44px] cursor-pointer"
            >
              {isSaving
                ? 'Adding...'
                : selectedTemplateIds.length === 0
                  ? 'Tap items to select'
                  : `Add ${selectedTemplateIds.length} ${selectedTemplateIds.length === 1 ? 'Item' : 'Items'} to ${compLabel}`}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
              Item name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pen Drive, Spare House Keys, AA Batteries"
              maxLength={80}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm focus:outline-none focus:ring-2 focus:ring-[#2E6B5E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
                Search keywords (optional)
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="e.g. usb flash backup memory"
                maxLength={200}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                max={999}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
              Description / notes (optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Helpful details so anyone in the family recognizes it"
              maxLength={400}
              className="w-full p-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
              Photo (optional)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            {previewUrl ? (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E]">
                <img
                  src={previewUrl}
                  alt="Item preview"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="text-xs font-medium text-[#2E6B5E] dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    Change photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPhoto(null);
                      setRemoveExistingPhoto(true);
                    }}
                    className="text-xs font-medium text-rose-700 dark:text-rose-300 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full h-11 rounded-xl border border-dashed border-[#C7B9A5] dark:border-[#49567A] text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#FAF6EE] dark:hover:bg-[#232B40] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Attach a photo of this item
              </button>
            )}
          </div>

          {error && <p className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#F4EFE4] dark:hover:bg-[#252E45] min-h-[44px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#2E6B5E] text-white hover:bg-[#25574C] disabled:opacity-50 min-h-[44px] cursor-pointer"
            >
              {isSaving ? 'Saving...' : editingItem ? 'Save Item' : 'Save to Drawer'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
};

// ---------------------------------------------------------
// Move Item Modal
// ---------------------------------------------------------
interface MoveItemModalProps {
  item: InventoryItemDoc;
  rooms: RoomDoc[];
  furniture: FurnitureDoc[];
  isSaving: boolean;
  onClose: () => void;
  onMove: (targetRoomId: string, targetFurnitureId: string, targetCompartmentId: string) => Promise<void>;
}

export const MoveItemModal: React.FC<MoveItemModalProps> = ({
  item,
  rooms,
  furniture,
  isSaving,
  onClose,
  onMove,
}) => {
  const [targetRoomId, setTargetRoomId] = useState(item.roomId);
  const roomFurniture = furniture.filter((f) => f.roomId === targetRoomId);
  const [targetFurnitureId, setTargetFurnitureId] = useState(item.furnitureId);
  const activeFurn = roomFurniture.find((f) => f.id === targetFurnitureId) || roomFurniture[0];
  const [targetCompartmentId, setTargetCompartmentId] = useState(item.compartmentId);

  useEffect(() => {
    const furns = furniture.filter((f) => f.roomId === targetRoomId);
    if (!furns.some((f) => f.id === targetFurnitureId)) {
      const firstFurn = furns[0];
      setTargetFurnitureId(firstFurn?.id || '');
      setTargetCompartmentId(firstFurn?.compartments[0]?.id || '');
    }
  }, [targetRoomId, furniture, targetFurnitureId]);

  useEffect(() => {
    if (activeFurn && !activeFurn.compartments.some((c) => c.id === targetCompartmentId)) {
      setTargetCompartmentId(activeFurn.compartments[0]?.id || '');
    }
  }, [activeFurn, targetCompartmentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRoomId || !targetFurnitureId || !targetCompartmentId) return;
    await onMove(targetRoomId, targetFurnitureId, targetCompartmentId);
  };

  return (
    <ModalShell
      title={`Move "${item.name}"`}
      subtitle="Pick the new room, furniture piece, and drawer."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Destination room
          </label>
          <select
            value={targetRoomId}
            onChange={(e) => setTargetRoomId(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
          >
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Destination furniture
          </label>
          <select
            value={activeFurn?.id || ''}
            onChange={(e) => setTargetFurnitureId(e.target.value)}
            disabled={roomFurniture.length === 0}
            className="w-full h-11 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
          >
            {roomFurniture.length === 0 ? (
              <option value="">No furniture in this room</option>
            ) : (
              roomFurniture.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#5E554B] dark:text-[#C5CDE0] mb-1.5">
            Destination drawer / compartment
          </label>
          <select
            value={targetCompartmentId}
            onChange={(e) => setTargetCompartmentId(e.target.value)}
            disabled={!activeFurn}
            className="w-full h-11 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#DDD3C3] dark:border-[#343F5E] text-sm"
          >
            {!activeFurn ? (
              <option value="">Select furniture first</option>
            ) : (
              activeFurn.compartments.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#5E554B] dark:text-[#C5CDE0] min-h-[44px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || !activeFurn || !targetCompartmentId}
            className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[#2E6B5E] text-white hover:bg-[#25574C] disabled:opacity-50 min-h-[44px] cursor-pointer"
          >
            {isSaving ? 'Moving...' : 'Move Item'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// ---------------------------------------------------------
// Confirmation Dialog (Anti-Accidental Deletion)
// ---------------------------------------------------------
interface ConfirmModalProps {
  title: string;
  message: string;
  confirmLabel: string;
  isBusy: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmLabel,
  isBusy,
  onCancel,
  onConfirm,
}) => {
  return (
    <ModalShell title={title} onClose={onCancel}>
      <div className="space-y-5">
        <p className="text-sm text-[#5E554B] dark:text-[#C5CDE0] leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#5E554B] dark:text-[#C5CDE0] hover:bg-[#F4EFE4] dark:hover:bg-[#252E45] min-h-[44px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isBusy}
            className="px-5 py-2.5 rounded-xl text-sm font-medium bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50 min-h-[44px] cursor-pointer"
          >
            {isBusy ? 'Removing...' : confirmLabel}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// ---------------------------------------------------------
// Item Quick Inspect Modal (Tapped from Minimal Bottom Tray)
// ---------------------------------------------------------
interface ItemInspectModalProps {
  item: InventoryItemDoc;
  roomName: string;
  furnitureName: string;
  compartmentLabel: string;
  photo?: PhotoAssetDoc;
  onClose: () => void;
  onEdit: () => void;
  onMove: () => void;
  onDelete: () => void;
}

export const ItemInspectModal: React.FC<ItemInspectModalProps> = ({
  item,
  roomName,
  furnitureName,
  compartmentLabel,
  photo,
  onClose,
  onEdit,
  onMove,
  onDelete,
}) => {
  return (
    <ModalShell
      title={item.name}
      subtitle={`${roomName} → ${furnitureName} → ${compartmentLabel}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-4">
          {photo?.dataUrl ? (
            <img
              src={photo.dataUrl}
              alt={item.name}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-2xl object-cover shrink-0 border border-[#DDD3C3] dark:border-[#343F5E]"
            />
          ) : (
            <ItemIconBadge name={item.name} keywords={item.keywords} size="lg" />
          )}

          <div className="min-w-0 space-y-1.5">
            <div className="text-xs font-mono tabular-nums text-[#6B6257] dark:text-[#A5AEC2]">
              Qty {item.quantity}
              {item.isSample ? ' · Sample' : ''}
            </div>
            {item.description ? (
              <p className="text-sm text-[#231F1C] dark:text-[#F4EFE6] leading-relaxed">
                {item.description}
              </p>
            ) : (
              <p className="text-xs text-[#8E8273] dark:text-[#7F8AA4]">
                No extra notes added yet.
              </p>
            )}
            {item.keywords && (
              <p className="text-xs text-[#6B6257] dark:text-[#9AA3B8]">
                Keywords: {item.keywords}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#EFE8DC] dark:border-[#283148]">
          <button
            type="button"
            onClick={onEdit}
            className="h-11 px-3 rounded-xl bg-[#2E6B5E] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#25574C] cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={onMove}
            className="h-11 px-3 rounded-xl bg-[#FAF6EE] dark:bg-[#232B40] border border-[#E4DBCD] dark:border-[#343F5E] text-[#231F1C] dark:text-[#F4EFE6] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FolderInput className="w-3.5 h-3.5" />
            Move
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="h-11 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

