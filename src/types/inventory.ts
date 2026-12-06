import type { Timestamp } from 'firebase/firestore';

export type RoomType =
  | 'study'
  | 'bedroom'
  | 'kitchen'
  | 'living'
  | 'dining'
  | 'storage'
  | 'bathroom'
  | 'other';

export type FurnitureCategory =
  | 'desk'
  | 'cupboard'
  | 'shelf'
  | 'cabinet'
  | 'wardrobe'
  | 'nightstand'
  | 'pantry'
  | 'chest'
  | 'other';

export type IllustrationStyle =
  | 'classic-oak'
  | 'warm-walnut'
  | 'sage-painted'
  | 'cream-linen';

export type LightingPreference = 'auto' | 'day' | 'night';

export const SCHEMA_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  HOME_NAME_MAX: 80,
  ROOM_NAME_MAX: 60,
  FURNITURE_NAME_MAX: 60,
  COMPARTMENT_LABEL_MAX: 40,
  COMPARTMENTS_MAX: 24,
  ITEM_NAME_MAX: 80,
  ITEM_DESC_MAX: 400,
  ITEM_KEYWORDS_MAX: 200,
  ITEM_QTY_MAX: 999,
  EMAIL_MAX: 254,
  DISPLAY_NAME_MAX: 100,
  PHOTO_DATA_URL_MAX: 160000,
} as const;

export interface Compartment {
  id: string;
  label: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  activeHomeId?: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface UserHomeRef {
  homeId: string;
  name: string;
  role: 'owner' | 'member';
  joinedAt?: Timestamp | Date;
}

export interface HomeDoc {
  id: string;
  name: string;
  ownerId: string;
  hasSampleData: boolean;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface HomeMember {
  uid: string;
  displayName: string;
  role: 'owner' | 'member';
  inviteId?: string;
  joinedAt?: Timestamp | Date;
}

export interface HomeInvite {
  id: string;
  homeId: string;
  homeName: string;
  homeOwnerId: string;
  invitedEmail: string;
  invitedByName: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface RoomDoc {
  id: string;
  name: string;
  type: RoomType;
  floor: number;
  gridSlot: number;
  wallColor: string;
  floorColor: string;
  lampOn: boolean;
  isSample: boolean;
  createdBy: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface FurnitureDoc {
  id: string;
  roomId: string;
  name: string;
  category: FurnitureCategory;
  compartments: Compartment[];
  photoId?: string;
  illustrationStyle: IllustrationStyle;
  x: number;
  y: number;
  isSample: boolean;
  createdBy: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface InventoryItemDoc {
  id: string;
  roomId: string;
  furnitureId: string;
  compartmentId: string;
  name: string;
  description: string;
  keywords: string;
  photoId?: string;
  quantity: number;
  isSample: boolean;
  createdBy: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface PhotoAssetDoc {
  id: string;
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp' | 'image/png';
  width: number;
  height: number;
  createdBy: string;
  createdAt?: Timestamp | Date;
}

export interface SearchMatch {
  item: InventoryItemDoc;
  room: RoomDoc;
  furniture: FurnitureDoc;
  compartment: Compartment;
  score: number;
  fullPath: string;
}

export interface HomeBackupBundle {
  version: 1;
  exportedAt: string;
  homeName: string;
  rooms: Array<Omit<RoomDoc, 'createdAt' | 'updatedAt'>>;
  furniture: Array<Omit<FurnitureDoc, 'createdAt' | 'updatedAt'>>;
  items: Array<Omit<InventoryItemDoc, 'createdAt' | 'updatedAt'>>;
  photos: Array<Omit<PhotoAssetDoc, 'createdAt'>>;
}

export const ROOM_PRESETS: Record<
  RoomType,
  { label: string; wallColor: string; floorColor: string }
> = {
  study: { label: 'Study', wallColor: '#E9E2D0', floorColor: '#C8A882' },
  bedroom: { label: 'Bedroom', wallColor: '#E5E8EE', floorColor: '#D4B996' },
  kitchen: { label: 'Kitchen', wallColor: '#E4ECE5', floorColor: '#C9B398' },
  living: { label: 'Living Room', wallColor: '#EFE4D6', floorColor: '#C59E76' },
  dining: { label: 'Dining Room', wallColor: '#ECE2DC', floorColor: '#B89470' },
  storage: { label: 'Storage', wallColor: '#E4E2DD', floorColor: '#B5ADA1' },
  bathroom: { label: 'Bathroom', wallColor: '#DFECEE', floorColor: '#C6D1D3' },
  other: { label: 'Other Room', wallColor: '#EAE6DF', floorColor: '#C8B094' },
};

export const FURNITURE_PRESETS: Record<
  FurnitureCategory,
  { label: string; defaultCompartments: string[] }
> = {
  desk: { label: 'Desk', defaultCompartments: ['Drawer 1', 'Drawer 2', 'Drawer 3'] },
  cupboard: { label: 'Cupboard', defaultCompartments: ['Top Shelf', 'Middle Shelf', 'Bottom Shelf'] },
  shelf: { label: 'Bookshelf', defaultCompartments: ['Top Shelf', 'Middle Shelf', 'Lower Shelf'] },
  cabinet: { label: 'Cabinet', defaultCompartments: ['Upper Drawer', 'Lower Cabinet'] },
  wardrobe: { label: 'Wardrobe', defaultCompartments: ['Hanging Rail', 'Drawer 1', 'Drawer 2'] },
  nightstand: { label: 'Nightstand', defaultCompartments: ['Top Drawer', 'Lower Shelf'] },
  pantry: { label: 'Pantry Rack', defaultCompartments: ['Top Tier', 'Middle Tier', 'Bottom Tier'] },
  chest: { label: 'Storage Chest', defaultCompartments: ['Main Bin', 'Side Tray'] },
  other: { label: 'Storage Unit', defaultCompartments: ['Compartment 1', 'Compartment 2'] },
};

export const ILLUSTRATION_STYLE_LABELS: Record<IllustrationStyle, { label: string; primary: string; secondary: string; trim: string }> = {
  'classic-oak': { label: 'Honey Oak', primary: '#D8B185', secondary: '#BC8F5E', trim: '#8F6438' },
  'warm-walnut': { label: 'Warm Walnut', primary: '#9D6E4B', secondary: '#7B5134', trim: '#53341F' },
  'sage-painted': { label: 'Sage Painted', primary: '#95B0A3', secondary: '#739183', trim: '#4F6C5F' },
  'cream-linen': { label: 'Cream Linen', primary: '#EDE6D8', secondary: '#D7CEBC', trim: '#9B907E' },
};
