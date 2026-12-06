import type {
  FurnitureDoc,
  HomeDoc,
  InventoryItemDoc,
  RoomDoc,
} from '../types/inventory';

export interface SampleHomeBundle {
  rooms: Omit<RoomDoc, 'createdAt' | 'updatedAt'>[];
  furniture: Omit<FurnitureDoc, 'createdAt' | 'updatedAt'>[];
  items: Omit<InventoryItemDoc, 'createdAt' | 'updatedAt'>[];
}

export function buildSampleHomeData(creatorUid: string): SampleHomeBundle {
  const rooms: Omit<RoomDoc, 'createdAt' | 'updatedAt'>[] = [
    {
      id: 'room_study',
      name: 'Study',
      type: 'study',
      floor: 1,
      gridSlot: 0,
      wallColor: '#E9E2D0',
      floorColor: '#C8A882',
      lampOn: true,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'room_bedroom',
      name: 'Bedroom',
      type: 'bedroom',
      floor: 1,
      gridSlot: 1,
      wallColor: '#E5E8EE',
      floorColor: '#D4B996',
      lampOn: true,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'room_kitchen',
      name: 'Kitchen',
      type: 'kitchen',
      floor: 0,
      gridSlot: 2,
      wallColor: '#E4ECE5',
      floorColor: '#C9B398',
      lampOn: true,
      isSample: true,
      createdBy: creatorUid,
    },
  ];

  const furniture: Omit<FurnitureDoc, 'createdAt' | 'updatedAt'>[] = [
    {
      id: 'furn_study_desk',
      roomId: 'room_study',
      name: 'Wooden Desk',
      category: 'desk',
      compartments: [
        { id: 'comp_drawer_1', label: 'Drawer 1' },
        { id: 'comp_drawer_2', label: 'Drawer 2' },
        { id: 'comp_drawer_3', label: 'Drawer 3' },
      ],
      illustrationStyle: 'classic-oak',
      x: 24,
      y: 52,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'furn_study_shelf',
      roomId: 'room_study',
      name: 'Oak Bookshelf',
      category: 'shelf',
      compartments: [
        { id: 'comp_shelf_top', label: 'Top Shelf' },
        { id: 'comp_shelf_mid', label: 'Middle Shelf' },
      ],
      illustrationStyle: 'warm-walnut',
      x: 72,
      y: 34,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'furn_bedroom_nightstand',
      roomId: 'room_bedroom',
      name: 'Bedside Nightstand',
      category: 'nightstand',
      compartments: [
        { id: 'comp_ns_top', label: 'Top Drawer' },
        { id: 'comp_ns_low', label: 'Lower Shelf' },
      ],
      illustrationStyle: 'cream-linen',
      x: 34,
      y: 56,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'furn_kitchen_cabinet',
      roomId: 'room_kitchen',
      name: 'Pantry Cupboard',
      category: 'cupboard',
      compartments: [
        { id: 'comp_kit_top', label: 'Top Shelf' },
        { id: 'comp_kit_drawer', label: 'Cutlery Drawer' },
        { id: 'comp_kit_bottom', label: 'Lower Cabinet' },
      ],
      illustrationStyle: 'sage-painted',
      x: 52,
      y: 44,
      isSample: true,
      createdBy: creatorUid,
    },
  ];

  const items: Omit<InventoryItemDoc, 'createdAt' | 'updatedAt'>[] = [
    {
      id: 'item_cleaning_kit',
      roomId: 'room_study',
      furnitureId: 'furn_study_desk',
      compartmentId: 'comp_drawer_1',
      name: 'Cleaning Kit',
      description: 'Microfiber cloths, screen spray, and small keyboard brush.',
      keywords: 'cleaning screen cloth brush duster keyboard',
      quantity: 1,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'item_pen_drive',
      roomId: 'room_study',
      furnitureId: 'furn_study_desk',
      compartmentId: 'comp_drawer_2',
      name: 'Pen Drive',
      description: '64GB silver USB flash drive with family photo backups.',
      keywords: 'usb flash drive thumb backup storage memory',
      quantity: 1,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'item_spare_notebooks',
      roomId: 'room_study',
      furnitureId: 'furn_study_desk',
      compartmentId: 'comp_drawer_3',
      name: 'Sketchbooks & Pens',
      description: 'Two lined notebooks and spare gel pens.',
      keywords: 'notebook stationery pen journal paper',
      quantity: 2,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'item_passport_folder',
      roomId: 'room_study',
      furnitureId: 'furn_study_shelf',
      compartmentId: 'comp_shelf_top',
      name: 'Document Binder',
      description: 'House warranty papers and appliance manuals.',
      keywords: 'manual warranty folder documents papers',
      quantity: 1,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'item_flashlight',
      roomId: 'room_bedroom',
      furnitureId: 'furn_bedroom_nightstand',
      compartmentId: 'comp_ns_top',
      name: 'Bedside Flashlight',
      description: 'Rechargeable warm LED torch for power outages.',
      keywords: 'torch light emergency battery',
      quantity: 1,
      isSample: true,
      createdBy: creatorUid,
    },
    {
      id: 'item_tea_tin',
      roomId: 'room_kitchen',
      furnitureId: 'furn_kitchen_cabinet',
      compartmentId: 'comp_kit_top',
      name: 'Chamomile Tea Tin',
      description: 'Evening herbal tea loose leaf canister.',
      keywords: 'tea tin chamomile kitchen beverage',
      quantity: 1,
      isSample: true,
      createdBy: creatorUid,
    },
  ];

  return { rooms, furniture, items };
}

export function buildGuestPreviewHome(): {
  home: HomeDoc;
  rooms: RoomDoc[];
  furniture: FurnitureDoc[];
  items: InventoryItemDoc[];
} {
  const sample = buildSampleHomeData('guest_preview');
  return {
    home: {
      id: 'preview_home',
      name: 'Maple Cottage (Preview)',
      ownerId: 'guest_preview',
      hasSampleData: true,
    },
    rooms: sample.rooms,
    furniture: sample.furniture,
    items: sample.items,
  };
}
