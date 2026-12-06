import type {
  FurnitureCategory,
  IllustrationStyle,
  RoomType,
} from '../types/inventory';

export interface FurnitureTemplate {
  id: string;
  name: string;
  category: FurnitureCategory;
  style: IllustrationStyle;
  compartments: string[];
  rooms: RoomType[];
}

export type SmallItemGroupId =
  | 'keys'
  | 'tech'
  | 'docs'
  | 'health'
  | 'study'
  | 'tools'
  | 'cleaning'
  | 'kitchen'
  | 'wardrobe'
  | 'keepsakes';

export interface SmallItemGroup {
  id: SmallItemGroupId;
  label: string;
}

export interface SmallItemTemplate {
  id: string;
  name: string;
  group: SmallItemGroupId;
  defaultQty: number;
  description: string;
  keywords: string;
}

export const FURNITURE_STORAGE_TEMPLATES: FurnitureTemplate[] = [
  {
    id: 'tpl_study_desk',
    name: 'Study Desk',
    category: 'desk',
    style: 'classic-oak',
    compartments: ['Drawer 1', 'Drawer 2', 'Drawer 3'],
    rooms: ['study', 'bedroom', 'living'],
  },
  {
    id: 'tpl_bookshelf',
    name: 'Bookshelf',
    category: 'shelf',
    style: 'warm-walnut',
    compartments: ['Top Shelf', 'Middle Shelf', 'Lower Shelf'],
    rooms: ['study', 'living', 'bedroom'],
  },
  {
    id: 'tpl_filing_cabinet',
    name: 'Document Cabinet',
    category: 'cabinet',
    style: 'classic-oak',
    compartments: ['Top Drawer', 'Papers Drawer', 'Archive Drawer'],
    rooms: ['study', 'storage'],
  },
  {
    id: 'tpl_wardrobe',
    name: 'Wardrobe Closet',
    category: 'wardrobe',
    style: 'cream-linen',
    compartments: ['Hanging Rail', 'Drawer 1', 'Drawer 2', 'Top Shelf'],
    rooms: ['bedroom', 'storage'],
  },
  {
    id: 'tpl_dresser',
    name: 'Chest of Drawers',
    category: 'cabinet',
    style: 'classic-oak',
    compartments: ['Top Drawer', 'Middle Drawer', 'Bottom Drawer'],
    rooms: ['bedroom', 'living'],
  },
  {
    id: 'tpl_nightstand',
    name: 'Bedside Nightstand',
    category: 'nightstand',
    style: 'cream-linen',
    compartments: ['Top Drawer', 'Lower Shelf'],
    rooms: ['bedroom'],
  },
  {
    id: 'tpl_kitchen_cupboard',
    name: 'Kitchen Cupboard',
    category: 'cupboard',
    style: 'sage-painted',
    compartments: ['Top Shelf', 'Middle Shelf', 'Bottom Shelf'],
    rooms: ['kitchen', 'dining'],
  },
  {
    id: 'tpl_cutlery_cabinet',
    name: 'Cutlery & Spice Unit',
    category: 'cabinet',
    style: 'classic-oak',
    compartments: ['Cutlery Drawer', 'Spice Drawer', 'Lower Cabinet'],
    rooms: ['kitchen', 'dining'],
  },
  {
    id: 'tpl_pantry_rack',
    name: 'Pantry Rack',
    category: 'pantry',
    style: 'warm-walnut',
    compartments: ['Snacks Tier', 'Dry Goods Tier', 'Appliances Tier'],
    rooms: ['kitchen', 'storage'],
  },
  {
    id: 'tpl_tv_console',
    name: 'TV Media Console',
    category: 'cabinet',
    style: 'warm-walnut',
    compartments: ['Left Drawer', 'Right Drawer', 'Media Shelf'],
    rooms: ['living'],
  },
  {
    id: 'tpl_sideboard',
    name: 'Dining Sideboard',
    category: 'cupboard',
    style: 'classic-oak',
    compartments: ['Linen Drawer', 'Glassware Shelf', 'Serving Cabinet'],
    rooms: ['dining', 'living'],
  },
  {
    id: 'tpl_shoe_cabinet',
    name: 'Entryway Shoe & Key Unit',
    category: 'cabinet',
    style: 'sage-painted',
    compartments: ['Key & Mail Tray', 'Shoe Rack 1', 'Shoe Rack 2'],
    rooms: ['living', 'storage', 'other'],
  },
  {
    id: 'tpl_medicine_cabinet',
    name: 'Medicine & First Aid Cabinet',
    category: 'cabinet',
    style: 'cream-linen',
    compartments: ['Daily Meds Shelf', 'First Aid Shelf'],
    rooms: ['bathroom', 'kitchen', 'bedroom'],
  },
  {
    id: 'tpl_linen_cupboard',
    name: 'Linen & Towel Cupboard',
    category: 'cupboard',
    style: 'cream-linen',
    compartments: ['Towels Shelf', 'Bed Sheets Shelf', 'Toiletries Tray'],
    rooms: ['bathroom', 'bedroom', 'storage'],
  },
  {
    id: 'tpl_tool_box',
    name: 'Tool & Hardware Chest',
    category: 'chest',
    style: 'warm-walnut',
    compartments: ['Top Tray', 'Main Tool Bin'],
    rooms: ['storage', 'other'],
  },
  {
    id: 'tpl_storage_bin',
    name: 'Toy & Keepsake Chest',
    category: 'chest',
    style: 'sage-painted',
    compartments: ['Main Bin', 'Small Items Tray'],
    rooms: ['bedroom', 'living', 'storage'],
  },
];

export const SMALL_ITEM_GROUPS: SmallItemGroup[] = [
  { id: 'keys', label: 'Keys & Carry' },
  { id: 'tech', label: 'Tech & Cables' },
  { id: 'docs', label: 'Documents' },
  { id: 'health', label: 'First Aid' },
  { id: 'study', label: 'Stationery' },
  { id: 'tools', label: 'Tools' },
  { id: 'cleaning', label: 'Cleaning' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'wardrobe', label: 'Bed & Bath' },
  { id: 'keepsakes', label: 'Travel & Kids' },
];

export const SMALL_ITEMS_CATALOG: SmallItemTemplate[] = [
  // Keys & Daily Carry
  { id: 'si_house_keys', name: 'Spare House Keys', group: 'keys', defaultQty: 2, description: 'Backup front and back door keys.', keywords: 'key lock door spare entry' },
  { id: 'si_car_keys', name: 'Spare Car Key', group: 'keys', defaultQty: 1, description: 'Backup vehicle key fob.', keywords: 'car auto fob key remote' },
  { id: 'si_padlock', name: 'Padlock & Keys', group: 'keys', defaultQty: 1, description: 'Small brass padlock with matching keys.', keywords: 'lock security luggage gate key' },
  { id: 'si_sunglasses', name: 'Sunglasses', group: 'keys', defaultQty: 1, description: 'Everyday UV sunglasses in case.', keywords: 'glasses shades eyewear sun' },
  { id: 'si_wallet', name: 'Spare Wallet / Cards', group: 'keys', defaultQty: 1, description: 'Travel wallet or backup cards.', keywords: 'wallet purse card cash' },
  { id: 'si_umbrella', name: 'Folding Umbrella', group: 'keys', defaultQty: 1, description: 'Compact travel umbrella.', keywords: 'rain umbrella compact outdoor' },
  { id: 'si_watch', name: 'Wristwatch', group: 'keys', defaultQty: 1, description: 'Everyday watch or strap.', keywords: 'watch timepiece strap' },
  { id: 'si_tote_bag', name: 'Foldable Tote Bag', group: 'keys', defaultQty: 2, description: 'Reusable grocery shopping bags.', keywords: 'bag tote grocery shopping' },

  // Tech & Cables
  { id: 'si_pen_drive', name: 'Pen Drive', group: 'tech', defaultQty: 1, description: 'USB flash drive for backups and files.', keywords: 'usb flash thumb drive storage memory' },
  { id: 'si_phone_charger', name: 'Phone Charger', group: 'tech', defaultQty: 1, description: 'Wall power adapter and charging brick.', keywords: 'charger plug adapter usb phone' },
  { id: 'si_usbc_cable', name: 'USB-C Cable', group: 'tech', defaultQty: 2, description: 'Braided charging and data cable.', keywords: 'cable cord usb charging wire' },
  { id: 'si_power_bank', name: 'Power Bank', group: 'tech', defaultQty: 1, description: 'Portable battery charger for trips.', keywords: 'battery portable charger powerbank' },
  { id: 'si_earbuds', name: 'Earphones / Earbuds', group: 'tech', defaultQty: 1, description: 'Wireless or wired earbuds.', keywords: 'headphones audio earbuds earphones' },
  { id: 'si_aa_batteries', name: 'AA Batteries', group: 'tech', defaultQty: 4, description: 'Spare AA batteries pack.', keywords: 'battery aa power remote' },
  { id: 'si_aaa_batteries', name: 'AAA Batteries', group: 'tech', defaultQty: 4, description: 'Spare AAA batteries for remotes.', keywords: 'battery aaa power remote' },
  { id: 'si_sd_card', name: 'Memory / SD Card', group: 'tech', defaultQty: 1, description: 'Camera SD or microSD storage card.', keywords: 'sd card camera storage memory' },
  { id: 'si_tv_remote', name: 'Spare Remote Control', group: 'tech', defaultQty: 1, description: 'TV or AC remote control.', keywords: 'remote tv ac controller' },
  { id: 'si_hdmi_cable', name: 'HDMI Cable', group: 'tech', defaultQty: 1, description: 'Display HDMI video cable.', keywords: 'hdmi monitor tv cable' },
  { id: 'si_extension_cord', name: 'Extension Strip', group: 'tech', defaultQty: 1, description: 'Multi-socket power strip.', keywords: 'power strip socket plug extension' },
  { id: 'si_tracker_tag', name: 'Smart Key Tag', group: 'tech', defaultQty: 1, description: 'Bluetooth item finder tag.', keywords: 'tracker airtag tile finder' },

  // Documents & Important Papers
  { id: 'si_passports', name: 'Passports', group: 'docs', defaultQty: 2, description: 'Family travel passports in protective sleeve.', keywords: 'passport travel id visa' },
  { id: 'si_birth_certs', name: 'Birth Certificates', group: 'docs', defaultQty: 1, description: 'Official family identity certificates.', keywords: 'certificate birth id legal paper' },
  { id: 'si_insurance', name: 'Insurance Policies', group: 'docs', defaultQty: 1, description: 'Home, health, and vehicle insurance papers.', keywords: 'insurance policy health home car' },
  { id: 'si_warranties', name: 'Warranty & Manuals', group: 'docs', defaultQty: 1, description: 'Appliance receipts and warranty booklets.', keywords: 'warranty receipt manual appliance' },
  { id: 'si_house_deed', name: 'House Lease / Deed', group: 'docs', defaultQty: 1, description: 'Rental agreement or property deed.', keywords: 'lease deed contract rent house' },
  { id: 'si_car_papers', name: 'Car Registration', group: 'docs', defaultQty: 1, description: 'Vehicle title and registration papers.', keywords: 'car registration title vehicle' },
  { id: 'si_medical_records', name: 'Medical Records', group: 'docs', defaultQty: 1, description: 'Prescriptions, vaccination cards, and reports.', keywords: 'medical health prescription vaccine' },
  { id: 'si_tax_folder', name: 'Tax & Bank Folder', group: 'docs', defaultQty: 1, description: 'Tax returns and bank statements.', keywords: 'tax bank statement finance' },
  { id: 'si_emergency_cash', name: 'Emergency Cash', group: 'docs', defaultQty: 1, description: 'Backup emergency envelope.', keywords: 'cash money emergency envelope' },

  // Medicine & First Aid
  { id: 'si_bandages', name: 'Band-Aids / Plasters', group: 'health', defaultQty: 1, description: 'Assorted adhesive bandages box.', keywords: 'bandaid plaster cut first aid' },
  { id: 'si_thermometer', name: 'Thermometer', group: 'health', defaultQty: 1, description: 'Digital fever thermometer.', keywords: 'thermometer fever temperature health' },
  { id: 'si_pain_reliever', name: 'Pain Reliever', group: 'health', defaultQty: 1, description: 'Fever and headache tablets.', keywords: 'medicine headache fever paracetamol ibuprofen' },
  { id: 'si_antiseptic', name: 'Antiseptic Cream', group: 'health', defaultQty: 1, description: 'Antiseptic ointment for minor cuts.', keywords: 'antiseptic cream ointment wound' },
  { id: 'si_gauze', name: 'Gauze & Medical Tape', group: 'health', defaultQty: 1, description: 'Sterile gauze pads and roll tape.', keywords: 'gauze dressing bandage tape' },
  { id: 'si_allergy_meds', name: 'Allergy Tablets', group: 'health', defaultQty: 1, description: 'Antihistamine allergy relief.', keywords: 'allergy antihistamine medicine' },
  { id: 'si_cough_syrup', name: 'Cough & Cold Drops', group: 'health', defaultQty: 1, description: 'Throat lozenges and cold relief.', keywords: 'cough cold throat medicine' },
  { id: 'si_tweezers', name: 'Tweezers', group: 'health', defaultQty: 1, description: 'Precision stainless tweezers.', keywords: 'tweezers splinter first aid' },
  { id: 'si_vitamins', name: 'Daily Vitamins', group: 'health', defaultQty: 1, description: 'Multivitamin supplement bottle.', keywords: 'vitamins supplement health' },
  { id: 'si_sanitizer', name: 'Hand Sanitizer', group: 'health', defaultQty: 1, description: 'Pocket or pump hand sanitizer.', keywords: 'sanitizer gel clean hands' },
  { id: 'si_face_masks', name: 'Face Masks', group: 'health', defaultQty: 10, description: 'Disposable protective masks.', keywords: 'mask medical health' },

  // Stationery & Study
  { id: 'si_pens', name: 'Ballpoint Pens', group: 'study', defaultQty: 5, description: 'Blue and black everyday writing pens.', keywords: 'pen ballpoint ink writing' },
  { id: 'si_pencils', name: 'Pencils & Eraser', group: 'study', defaultQty: 4, description: 'HB pencils, sharpener, and eraser.', keywords: 'pencil eraser sharpener draw' },
  { id: 'si_scissors', name: 'Scissors', group: 'study', defaultQty: 1, description: 'All-purpose household scissors.', keywords: 'scissors cut craft paper' },
  { id: 'si_clear_tape', name: 'Clear Tape & Glue', group: 'study', defaultQty: 1, description: 'Scotch tape dispenser and glue stick.', keywords: 'tape glue stick adhesive' },
  { id: 'si_sticky_notes', name: 'Sticky Notes', group: 'study', defaultQty: 2, description: 'Reminder pads and page flags.', keywords: 'postit sticky note memo' },
  { id: 'si_notebook', name: 'Notebooks', group: 'study', defaultQty: 2, description: 'Lined notebooks for lists and sketches.', keywords: 'notebook journal pad paper' },
  { id: 'si_stapler', name: 'Stapler & Staples', group: 'study', defaultQty: 1, description: 'Desktop stapler with refill pins.', keywords: 'stapler staples desk office' },
  { id: 'si_highlighters', name: 'Highlighter Markers', group: 'study', defaultQty: 4, description: 'Assorted pastel highlighters.', keywords: 'marker highlighter pen study' },
  { id: 'si_paper_clips', name: 'Paper Clips & Binder Clips', group: 'study', defaultQty: 1, description: 'Small organizer box of clips.', keywords: 'clips binder paper office' },
  { id: 'si_envelopes', name: 'Envelopes & Stamps', group: 'study', defaultQty: 10, description: 'Mailing envelopes and postage stamps.', keywords: 'envelope mail stamp letter' },
  { id: 'si_ruler', name: 'Ruler', group: 'study', defaultQty: 1, description: '30cm clear measuring ruler.', keywords: 'ruler measure geometry' },

  // Tools & Hardware
  { id: 'si_screwdriver', name: 'Screwdriver Set', group: 'tools', defaultQty: 1, description: 'Phillips and flathead precision drivers.', keywords: 'screwdriver repair fix tool' },
  { id: 'si_hammer', name: 'Hammer', group: 'tools', defaultQty: 1, description: 'Claw hammer for home repairs.', keywords: 'hammer nail tool repair' },
  { id: 'si_measuring_tape', name: 'Measuring Tape', group: 'tools', defaultQty: 1, description: 'Retractable 5m tape measure.', keywords: 'tape measure ruler length' },
  { id: 'si_pliers', name: 'Pliers & Wrench', group: 'tools', defaultQty: 1, description: 'Grip pliers and adjustable wrench.', keywords: 'pliers wrench tool fix' },
  { id: 'si_flashlight', name: 'Flashlight / Torch', group: 'tools', defaultQty: 1, description: 'LED flashlight for power cuts.', keywords: 'flashlight torch light emergency' },
  { id: 'si_duct_tape', name: 'Duct Tape', group: 'tools', defaultQty: 1, description: 'Heavy-duty silver repair tape.', keywords: 'duct tape fix heavy' },
  { id: 'si_super_glue', name: 'Super Glue', group: 'tools', defaultQty: 1, description: 'Quick-bond repair glue.', keywords: 'glue adhesive super repair' },
  { id: 'si_nails_hooks', name: 'Picture Hooks & Nails', group: 'tools', defaultQty: 1, description: 'Assorted wall hooks, screws, and anchors.', keywords: 'nails screws hooks wall frame' },
  { id: 'si_allen_keys', name: 'Allen Key Set', group: 'tools', defaultQty: 1, description: 'Hex keys for furniture assembly.', keywords: 'allen hex wrench furniture' },
  { id: 'si_light_bulbs', name: 'Spare Light Bulbs', group: 'tools', defaultQty: 2, description: 'Warm white LED replacement bulbs.', keywords: 'bulb led light lamp spare' },
  { id: 'si_utility_knife', name: 'Box Cutter / Knife', group: 'tools', defaultQty: 1, description: 'Retractable parcel opener.', keywords: 'cutter knife box parcel' },

  // Cleaning & Household Care
  { id: 'si_cleaning_kit', name: 'Cleaning Kit', group: 'cleaning', defaultQty: 1, description: 'Screen spray, microfiber cloth, and brush.', keywords: 'cleaning kit spray cloth brush' },
  { id: 'si_microfiber', name: 'Microfiber Cloths', group: 'cleaning', defaultQty: 3, description: 'Soft dusting and polishing cloths.', keywords: 'cloth rag duster microfiber' },
  { id: 'si_trash_bags', name: 'Trash Bags', group: 'cleaning', defaultQty: 1, description: 'Roll of kitchen and bin liners.', keywords: 'trash garbage bin bag liners' },
  { id: 'si_sponges', name: 'Dish Sponges', group: 'cleaning', defaultQty: 4, description: 'Fresh pack of scrub sponges.', keywords: 'sponge scrub dish clean' },
  { id: 'si_laundry_pods', name: 'Laundry Detergent Pods', group: 'cleaning', defaultQty: 1, description: 'Washing machine detergent pack.', keywords: 'laundry wash detergent soap' },
  { id: 'si_stain_remover', name: 'Stain Remover', group: 'cleaning', defaultQty: 1, description: 'Fabric spot stain spray.', keywords: 'stain laundry clean spray' },
  { id: 'si_lint_roller', name: 'Lint Roller', group: 'cleaning', defaultQty: 1, description: 'Clothes and sofa lint remover.', keywords: 'lint roller clothes dust' },
  { id: 'si_rubber_gloves', name: 'Cleaning Gloves', group: 'cleaning', defaultQty: 1, description: 'Reusable kitchen cleaning gloves.', keywords: 'gloves rubber dish clean' },

  // Kitchen & Pantry Smalls
  { id: 'si_tea_coffee', name: 'Tea & Coffee Tins', group: 'kitchen', defaultQty: 2, description: 'Tea bags, loose leaf, and coffee jars.', keywords: 'tea coffee drink pantry' },
  { id: 'si_spices', name: 'Spice Jars', group: 'kitchen', defaultQty: 4, description: 'Everyday cooking herbs and spices.', keywords: 'spice herb salt pepper cooking' },
  { id: 'si_foil_wrap', name: 'Aluminum Foil & Cling Wrap', group: 'kitchen', defaultQty: 2, description: 'Food wrap and baking foil rolls.', keywords: 'foil wrap kitchen food' },
  { id: 'si_ziplock', name: 'Ziplock Storage Bags', group: 'kitchen', defaultQty: 1, description: 'Reusable freezer and snack bags.', keywords: 'ziplock bag freezer storage' },
  { id: 'si_matches', name: 'Matches / Lighter', group: 'kitchen', defaultQty: 1, description: 'Long kitchen lighter and safety matches.', keywords: 'lighter match candle stove' },
  { id: 'si_bottle_opener', name: 'Bottle & Can Opener', group: 'kitchen', defaultQty: 1, description: 'Corkscrew and tin opener.', keywords: 'opener corkscrew bottle can' },
  { id: 'si_measuring_spoons', name: 'Measuring Spoons & Cups', group: 'kitchen', defaultQty: 1, description: 'Nested baking measuring set.', keywords: 'measure spoon cup bake' },
  { id: 'si_peeler', name: 'Vegetable Peeler', group: 'kitchen', defaultQty: 1, description: 'Stainless kitchen peeler.', keywords: 'peeler utensil kitchen' },
  { id: 'si_kitchen_towels', name: 'Kitchen Towels', group: 'kitchen', defaultQty: 3, description: 'Cotton dish drying towels.', keywords: 'towel cloth kitchen dish' },
  { id: 'si_candles', name: 'Tea Light Candles', group: 'kitchen', defaultQty: 6, description: 'Scented or emergency candles.', keywords: 'candle light emergency scent' },

  // Clothing, Bed & Bath
  { id: 'si_socks', name: 'Socks', group: 'wardrobe', defaultQty: 6, description: 'Folded everyday cotton socks.', keywords: 'socks clothes drawer' },
  { id: 'si_belts', name: 'Belts', group: 'wardrobe', defaultQty: 2, description: 'Rolled leather and casual belts.', keywords: 'belt waist wardrobe' },
  { id: 'si_scarves_gloves', name: 'Scarves & Winter Gloves', group: 'wardrobe', defaultQty: 2, description: 'Cold weather knitwear.', keywords: 'scarf gloves winter hat' },
  { id: 'si_bed_sheets', name: 'Extra Bed Sheets', group: 'wardrobe', defaultQty: 2, description: 'Clean fitted sheets and pillowcases.', keywords: 'sheets bedding pillowcase linen' },
  { id: 'si_bath_towels', name: 'Bath Towels', group: 'wardrobe', defaultQty: 3, description: 'Folded bath and hand towels.', keywords: 'towel bath shower linen' },
  { id: 'si_hair_dryer', name: 'Hair Dryer', group: 'wardrobe', defaultQty: 1, description: 'Compact folding hair dryer.', keywords: 'hair dryer bathroom' },
  { id: 'si_nail_clippers', name: 'Nail Clippers & Grooming Kit', group: 'wardrobe', defaultQty: 1, description: 'Nail clippers, file, and small scissors.', keywords: 'nail clipper grooming' },
  { id: 'si_hairbrush', name: 'Comb & Hairbrush', group: 'wardrobe', defaultQty: 1, description: 'Everyday brush and comb.', keywords: 'comb brush hair' },
  { id: 'si_sewing_kit', name: 'Sewing Kit', group: 'wardrobe', defaultQty: 1, description: 'Needles, thread spools, and spare buttons.', keywords: 'sewing needle thread button mend' },

  // Kids, Travel & Keepsakes
  { id: 'si_playing_cards', name: 'Playing Cards', group: 'keepsakes', defaultQty: 1, description: 'Deck of cards for family game night.', keywords: 'cards game fun' },
  { id: 'si_travel_adapter', name: 'Universal Travel Adapter', group: 'keepsakes', defaultQty: 1, description: 'International plug adapter.', keywords: 'travel plug adapter trip' },
  { id: 'si_luggage_locks', name: 'Luggage Locks & Tags', group: 'keepsakes', defaultQty: 2, description: 'TSA suitcase locks and name tags.', keywords: 'luggage travel lock tag' },
  { id: 'si_camera', name: 'Camera', group: 'keepsakes', defaultQty: 1, description: 'Digital or instant family camera.', keywords: 'camera photo lens' },
  { id: 'si_photo_album', name: 'Photo Album', group: 'keepsakes', defaultQty: 1, description: 'Printed family memories album.', keywords: 'photo album memories' },
  { id: 'si_gift_wrap', name: 'Gift Wrap & Ribbons', group: 'keepsakes', defaultQty: 1, description: 'Wrapping paper, ribbons, and gift tags.', keywords: 'gift wrap ribbon birthday' },
  { id: 'si_pet_leash', name: 'Pet Leash & Collar', group: 'keepsakes', defaultQty: 1, description: 'Spare leash, collar, and waste bags.', keywords: 'pet dog leash collar' },
];
