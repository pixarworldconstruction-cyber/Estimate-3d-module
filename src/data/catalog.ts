import {
  CustomerProfile,
  EstimateProject,
  FloorPlanType,
  FurnitureCategory,
  FurnitureItem,
  HardwareBrand,
  HardwareSegment,
  RateCardConfig,
  RoomConfig,
} from '../types/furniture';

export interface FurnitureCatalogItem {
  category: FurnitureCategory;
  label: string;
  shortDesc: string;
  defaultHeight: { value: number; unit: 'ft' | 'in' };
  defaultWidth: { value: number; unit: 'ft' | 'in' };
  defaultDepth: { value: number; unit: 'ft' | 'in' };
  defaultOptions: FurnitureItem['options'];
  areaFactor: number;
}

export const FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  {
    category: 'wardrobe',
    label: 'Wardrobe',
    shortDesc: 'Modular closet with optional loft & sliding/hinged shutters',
    defaultHeight: { value: 7, unit: 'ft' },
    defaultWidth: { value: 5, unit: 'ft' },
    defaultDepth: { value: 22, unit: 'in' },
    defaultOptions: { doorType: 'hinged', hasLoft: false, loftHeightFt: 2 },
    areaFactor: 1.0,
  },
  {
    category: 'bed',
    label: 'Bed',
    shortDesc: 'Platform bed with upholstered headboard & storage box',
    defaultHeight: { value: 3.5, unit: 'ft' },
    defaultWidth: { value: 6, unit: 'ft' },
    defaultDepth: { value: 6.5, unit: 'ft' },
    defaultOptions: { hasHydraulicStorage: true, upholsteryColor: '#D6D3CD' },
    areaFactor: 1.15,
  },
  {
    category: 'side_table',
    label: 'Side Table',
    shortDesc: 'Bedside nightstand with soft-close drawers',
    defaultHeight: { value: 18, unit: 'in' },
    defaultWidth: { value: 18, unit: 'in' },
    defaultDepth: { value: 16, unit: 'in' },
    defaultOptions: {},
    areaFactor: 1.35,
  },
  {
    category: 'tv_unit',
    label: 'TV Unit',
    shortDesc: 'Floating media console with fluted back panel & ledge',
    defaultHeight: { value: 5, unit: 'ft' },
    defaultWidth: { value: 6, unit: 'ft' },
    defaultDepth: { value: 16, unit: 'in' },
    defaultOptions: {},
    areaFactor: 0.85,
  },
  {
    category: 'dressing_unit',
    label: 'Dressing Unit',
    shortDesc: 'Full mirror vanity console with drawer & shelf column',
    defaultHeight: { value: 6.5, unit: 'ft' },
    defaultWidth: { value: 3, unit: 'ft' },
    defaultDepth: { value: 16, unit: 'in' },
    defaultOptions: { hasMirror: true },
    areaFactor: 1.05,
  },
  {
    category: 'study_table',
    label: 'Study Table',
    shortDesc: 'Work desk with pedestal drawers & overhead storage',
    defaultHeight: { value: 2.5, unit: 'ft' },
    defaultWidth: { value: 4.5, unit: 'ft' },
    defaultDepth: { value: 24, unit: 'in' },
    defaultOptions: {},
    areaFactor: 1.15,
  },
  {
    category: 'chair',
    label: 'Chair',
    shortDesc: 'Solid wood frame accent / study / dining chair',
    defaultHeight: { value: 32, unit: 'in' },
    defaultWidth: { value: 20, unit: 'in' },
    defaultDepth: { value: 20, unit: 'in' },
    defaultOptions: { upholsteryColor: '#52525B' },
    areaFactor: 1.1,
  },
  {
    category: 'puffy_stool',
    label: 'Puffy Stool',
    shortDesc: 'Cushioned modular pouffe stool with plinth ring',
    defaultHeight: { value: 18, unit: 'in' },
    defaultWidth: { value: 18, unit: 'in' },
    defaultDepth: { value: 18, unit: 'in' },
    defaultOptions: { upholsteryColor: '#B45309' },
    areaFactor: 1.0,
  },
  {
    category: 'kitchen_unit',
    label: 'Kitchen Base & Wall',
    shortDesc: 'Modular kitchen counter & overhead cabinet bank',
    defaultHeight: { value: 7, unit: 'ft' },
    defaultWidth: { value: 8, unit: 'ft' },
    defaultDepth: { value: 24, unit: 'in' },
    defaultOptions: { doorType: 'hinged' },
    areaFactor: 1.1,
  },
  {
    category: 'crockery_unit',
    label: 'Crockery Unit',
    shortDesc: 'Dining display cabinet with lower drawers & glass upper',
    defaultHeight: { value: 7, unit: 'ft' },
    defaultWidth: { value: 4, unit: 'ft' },
    defaultDepth: { value: 18, unit: 'in' },
    defaultOptions: { hasMirror: true },
    areaFactor: 1.05,
  },
];

export const CORE_SUBTYPES: Record<'plywood' | 'mdf' | 'board', { id: string; label: string; spec: string; defaultRate: number }[]> = {
  plywood: [
    { id: 'bwr_ply', label: 'Commercial BWR Ply (18mm)', spec: 'IS:303 Boiling Water Resistant', defaultRate: 850 },
    { id: 'bwp_marine', label: 'Marine BWP Ply (18mm)', spec: 'IS:710 Waterproof Gurjan Core', defaultRate: 1080 },
    { id: 'calibrated_ply', label: 'Calibrated Birch/Eucalyptus Ply', spec: 'Zero-gap CNC modular grade', defaultRate: 960 },
  ],
  mdf: [
    { id: 'hdhmr', label: 'HDHMR Board (18mm)', spec: 'High Density Moisture Resistant', defaultRate: 760 },
    { id: 'standard_mdf', label: 'Interior Grade MDF (18mm)', spec: 'Smooth routed surface core', defaultRate: 640 },
    { id: 'exterior_mdf', label: 'Exterior Grade MDF (18mm)', spec: 'Humidity sealed resin core', defaultRate: 790 },
  ],
  board: [
    { id: 'block_board', label: 'Pine Block Board (19mm)', spec: 'Lightweight warp-free shutter core', defaultRate: 780 },
    { id: 'prelam_particle', label: 'Pre-Lam Particle Board (18mm)', spec: 'Economical modular carcass', defaultRate: 520 },
  ],
};

export interface FinishSwatch {
  id: string;
  materialType: 'laminate' | 'veneer' | 'deco';
  label: string;
  color: string;
  grain: 'none' | 'oak' | 'walnut' | 'teak' | 'linen';
  roughness: number;
  clearcoat: number;
  defaultRate: number;
}

export const FINISH_SWATCHES: FinishSwatch[] = [
  // Laminate
  { id: 'lam_frost_white', materialType: 'laminate', label: 'Frost White Matte', color: '#F1EFEA', grain: 'linen', roughness: 0.65, clearcoat: 0.05, defaultRate: 380 },
  { id: 'lam_warm_oak', materialType: 'laminate', label: 'Nordic Warm Oak', color: '#C9A882', grain: 'oak', roughness: 0.55, clearcoat: 0.1, defaultRate: 440 },
  { id: 'lam_cashmere', materialType: 'laminate', label: 'Cashmere Suede', color: '#CFC8BC', grain: 'linen', roughness: 0.7, clearcoat: 0.05, defaultRate: 420 },
  { id: 'lam_graphite', materialType: 'laminate', label: 'Graphite Textured', color: '#3F4246', grain: 'linen', roughness: 0.52, clearcoat: 0.15, defaultRate: 460 },
  // Veneer
  { id: 'ven_teak', materialType: 'veneer', label: 'Natural Burma Teak', color: '#9D6B3B', grain: 'teak', roughness: 0.38, clearcoat: 0.45, defaultRate: 880 },
  { id: 'ven_walnut', materialType: 'veneer', label: 'American Crown Walnut', color: '#5A3A28', grain: 'walnut', roughness: 0.36, clearcoat: 0.5, defaultRate: 950 },
  { id: 'ven_smoked_oak', materialType: 'veneer', label: 'Smoked European Oak', color: '#78624D', grain: 'oak', roughness: 0.42, clearcoat: 0.35, defaultRate: 910 },
  // Deco
  { id: 'deco_ivory_satin', materialType: 'deco', label: 'Deco Ivory Satin PU', color: '#EAE5DA', grain: 'none', roughness: 0.25, clearcoat: 0.7, defaultRate: 780 },
  { id: 'deco_sage_matte', materialType: 'deco', label: 'Sage Olive Matte PU', color: '#7C8B7A', grain: 'none', roughness: 0.45, clearcoat: 0.25, defaultRate: 820 },
  { id: 'deco_charcoal_gloss', materialType: 'deco', label: 'Obsidian High-Gloss PU', color: '#27292E', grain: 'none', roughness: 0.12, clearcoat: 0.95, defaultRate: 920 },
  { id: 'deco_terracotta', materialType: 'deco', label: 'Clay Matte Deco', color: '#A56A54', grain: 'none', roughness: 0.42, clearcoat: 0.25, defaultRate: 840 },
];

export const HARDWARE_BRANDS: { id: HardwareBrand; label: string; tagline: string; multiplier: number }[] = [
  { id: 'ebco', label: 'Ebco', tagline: 'Reliable Indian modular hardware', multiplier: 1.0 },
  { id: 'hettich', label: 'Hettich', tagline: 'German precision soft-close', multiplier: 1.45 },
  { id: 'hafele', label: 'Häfele', tagline: 'Architectural fittings & runners', multiplier: 1.65 },
  { id: 'blum', label: 'Blum', tagline: 'Austrian flagship lifetime motion', multiplier: 2.0 },
  { id: 'custom', label: 'Custom / Local', tagline: 'Specify custom hardware package', multiplier: 1.0 },
];

export const HARDWARE_SEGMENTS: { id: HardwareSegment; label: string; tagline: string; multiplier: number }[] = [
  { id: 'economy', label: 'Economy Range', tagline: 'Standard hinges & telescopic channels', multiplier: 0.85 },
  { id: 'standard', label: 'Standard Soft-Close', tagline: 'Hydraulic hinges & ball-bearing runners', multiplier: 1.15 },
  { id: 'premium', label: 'Premium Concealed', tagline: '3D soft-close hinges & tandem boxes', multiplier: 1.55 },
  { id: 'luxury', label: 'Luxury Architectural', tagline: 'Push-to-open, servo & anodized profiles', multiplier: 2.1 },
];

export const DEFAULT_RATE_CARD: RateCardConfig = {
  coreRatesPerSqFt: {
    bwr_ply: 850,
    bwp_marine: 1080,
    calibrated_ply: 960,
    hdhmr: 760,
    standard_mdf: 640,
    exterior_mdf: 790,
    block_board: 780,
    prelam_particle: 520,
    custom: 850,
  },
  finishRatesPerSqFt: {
    lam_frost_white: 380,
    lam_warm_oak: 440,
    lam_cashmere: 420,
    lam_graphite: 460,
    ven_teak: 880,
    ven_walnut: 950,
    ven_smoked_oak: 910,
    deco_ivory_satin: 780,
    deco_sage_matte: 820,
    deco_charcoal_gloss: 920,
    deco_terracotta: 840,
    custom: 500,
  },
  hardwareBrandMultiplier: {
    ebco: 1.0,
    hettich: 1.45,
    hafele: 1.65,
    blum: 2.0,
    custom: 1.0,
  },
  hardwareSegmentMultiplier: {
    economy: 0.85,
    standard: 1.15,
    premium: 1.55,
    luxury: 2.1,
  },
  baseHardwareUnitCost: {
    wardrobe: 6500,
    bed: 4200,
    side_table: 1800,
    tv_unit: 3200,
    dressing_unit: 3400,
    study_table: 2800,
    chair: 900,
    puffy_stool: 600,
    kitchen_unit: 11500,
    crockery_unit: 4800,
  },
  loftRateMultiplier: 0.85,
  slidingTrackCost: 9500,
  hydraulicLiftCost: 6800,
  customCores: [],
  customFinishes: [],
  customHardwareBrands: [],
  customHardwareSegments: [],
  customAddons: [],
};

export const FLOOR_PLAN_TEMPLATES: Record<
  FloorPlanType,
  { label: string; subtitle: string; rooms: Omit<RoomConfig, 'id'>[] }
> = {
  '2bhk': {
    label: '2 BHK Residence',
    subtitle: 'Living & Dining, Master Bedroom, Bedroom 2, Kitchen',
    rooms: [
      { name: 'Living & Dining', type: 'living', widthFt: 16, depthFt: 13, heightFt: 10, floorPlanOffset: { x: 0, z: 0 }, wallTint: '#ECE9E1' },
      { name: 'Master Bedroom', type: 'master_bedroom', widthFt: 14, depthFt: 12, heightFt: 10, floorPlanOffset: { x: 16.5, z: 0 }, wallTint: '#EAE7DF' },
      { name: 'Bedroom 2', type: 'bedroom', widthFt: 12, depthFt: 11, heightFt: 10, floorPlanOffset: { x: 16.5, z: 12.5 }, wallTint: '#ECEAE3' },
      { name: 'Modular Kitchen', type: 'kitchen', widthFt: 11, depthFt: 9, heightFt: 10, floorPlanOffset: { x: 0, z: 13.5 }, wallTint: '#F0EEE8' },
    ],
  },
  '3bhk': {
    label: '3 BHK Residence',
    subtitle: 'Living & Dining, Master Bedroom, Bedroom 2, Bedroom 3, Kitchen',
    rooms: [
      { name: 'Living & Dining', type: 'living', widthFt: 18, depthFt: 14, heightFt: 10, floorPlanOffset: { x: 0, z: 0 }, wallTint: '#ECE9E1' },
      { name: 'Master Bedroom', type: 'master_bedroom', widthFt: 14, depthFt: 13, heightFt: 10, floorPlanOffset: { x: 18.5, z: 0 }, wallTint: '#EAE7DF' },
      { name: 'Bedroom 2', type: 'bedroom', widthFt: 13, depthFt: 12, heightFt: 10, floorPlanOffset: { x: 18.5, z: 13.5 }, wallTint: '#ECEAE3' },
      { name: 'Bedroom 3 / Study', type: 'bedroom', widthFt: 12, depthFt: 11, heightFt: 10, floorPlanOffset: { x: 0, z: 14.5 }, wallTint: '#EBE9E2' },
      { name: 'Modular Kitchen', type: 'kitchen', widthFt: 11, depthFt: 10, heightFt: 10, floorPlanOffset: { x: -11.5, z: 0 }, wallTint: '#F0EEE8' },
    ],
  },
  '4bhk': {
    label: '4 BHK Luxury Flat',
    subtitle: 'Living & Dining, Master Suite, 2 Bedrooms, Guest/Study, Kitchen',
    rooms: [
      { name: 'Living & Dining', type: 'living', widthFt: 20, depthFt: 15, heightFt: 10.5, floorPlanOffset: { x: 0, z: 0 }, wallTint: '#ECE9E1' },
      { name: 'Master Suite', type: 'master_bedroom', widthFt: 16, depthFt: 14, heightFt: 10.5, floorPlanOffset: { x: 20.5, z: 0 }, wallTint: '#EAE7DF' },
      { name: 'Bedroom 2', type: 'bedroom', widthFt: 13, depthFt: 12, heightFt: 10.5, floorPlanOffset: { x: 20.5, z: 14.5 }, wallTint: '#ECEAE3' },
      { name: 'Bedroom 3', type: 'bedroom', widthFt: 13, depthFt: 12, heightFt: 10.5, floorPlanOffset: { x: 0, z: 15.5 }, wallTint: '#EBE9E2' },
      { name: 'Guest / Study Room', type: 'guest_room', widthFt: 12, depthFt: 11, heightFt: 10.5, floorPlanOffset: { x: -12.5, z: 15.5 }, wallTint: '#EAE8E0' },
      { name: 'Modular Kitchen', type: 'kitchen', widthFt: 12, depthFt: 11, heightFt: 10.5, floorPlanOffset: { x: -12.5, z: 0 }, wallTint: '#F0EEE8' },
    ],
  },
  custom: {
    label: 'Customize Floor Plan',
    subtitle: 'Define your own rooms, sizes & layout dimensions',
    rooms: [
      { name: 'Custom Room 1', type: 'custom', widthFt: 14, depthFt: 12, heightFt: 10, floorPlanOffset: { x: 0, z: 0 }, wallTint: '#ECE9E1' },
    ],
  },
};

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function buildRoomsFromTemplate(planType: FloorPlanType): RoomConfig[] {
  return FLOOR_PLAN_TEMPLATES[planType].rooms.map((r, idx) => ({
    ...r,
    id: `room_${planType}_${idx + 1}_${Math.random().toString(36).slice(2, 5)}`,
  }));
}

export function createFurnitureFromCatalog(
  category: FurnitureCategory,
  roomId: string,
  position: { x: number; z: number } = { x: 0, z: 0 },
): FurnitureItem {
  const tpl = FURNITURE_CATALOG.find((c) => c.category === category) || FURNITURE_CATALOG[0];
  return {
    id: createId('item'),
    roomId,
    category,
    name: tpl.label,
    height: { ...tpl.defaultHeight },
    width: { ...tpl.defaultWidth },
    depth: { ...tpl.defaultDepth },
    position,
    rotationDeg: 0,
    quantity: 1,
    coreMaterial: 'plywood',
    coreSubtype: 'bwr_ply',
    finishMaterial: 'laminate',
    finishSwatchId: 'lam_warm_oak',
    hardwareMode: 'brand',
    hardwareBrand: 'hettich',
    hardwareSegment: 'standard',
    options: { ...tpl.defaultOptions },
    notes: '',
  };
}

export function createEmptyCustomerProfile(): CustomerProfile {
  const today = new Date().toISOString().slice(0, 10);
  const randRef = Math.floor(1000 + Math.random() * 9000);
  return {
    customerName: '',
    contactNumber: '',
    email: '',
    address: '',
    siteName: '',
    siteLocation: '',
    salespersonName: '',
    estimateNumber: `EST-${new Date().getFullYear()}-${randRef}`,
    estimateDate: today,
    notes: '',
  };
}

export function createNewProject(planType: FloorPlanType = '3bhk'): EstimateProject {
  return {
    id: createId('proj'),
    customer: createEmptyCustomerProfile(),
    floorPlanType: planType,
    rooms: buildRoomsFromTemplate(planType),
    items: [],
    discountType: 'percentage',
    discountValue: 0,
    taxPercent: 18,
    currencySymbol: '₹',
    rateCard: structuredClone(DEFAULT_RATE_CARD),
    updatedAt: new Date().toISOString(),
  };
}

export function createSample3BHKProject(): EstimateProject {
  const rooms = buildRoomsFromTemplate('3bhk');
  const living = rooms[0].id;
  const master = rooms[1].id;
  const bed2 = rooms[2].id;
  const bed3 = rooms[3].id;
  const kitchen = rooms[4].id;

  const items: FurnitureItem[] = [
    {
      ...createFurnitureFromCatalog('tv_unit', living, { x: 0, z: -5.8 }),
      name: 'Living Media Wall Unit',
      width: { value: 8, unit: 'ft' },
      height: { value: 6, unit: 'ft' },
      depth: { value: 16, unit: 'in' },
      finishMaterial: 'veneer',
      finishSwatchId: 'ven_teak',
      hardwareMode: 'brand',
      hardwareBrand: 'hettich',
    },
    {
      ...createFurnitureFromCatalog('crockery_unit', living, { x: -6.8, z: -1 }),
      rotationDeg: 90,
      finishMaterial: 'deco',
      finishSwatchId: 'deco_ivory_satin',
      hardwareMode: 'brand',
      hardwareBrand: 'hettich',
    },
    {
      ...createFurnitureFromCatalog('puffy_stool', living, { x: 2.5, z: 1.5 }),
      quantity: 2,
      options: { upholsteryColor: '#B45309' },
    },
    {
      ...createFurnitureFromCatalog('wardrobe', master, { x: -4.2, z: -5.2 }),
      name: 'Master Sliding Wardrobe',
      height: { value: 7, unit: 'ft' },
      width: { value: 7, unit: 'ft' },
      depth: { value: 22, unit: 'in' },
      coreMaterial: 'plywood',
      coreSubtype: 'bwp_marine',
      finishMaterial: 'veneer',
      finishSwatchId: 'ven_walnut',
      hardwareMode: 'brand',
      hardwareBrand: 'hafele',
      options: { doorType: 'sliding', hasLoft: true, loftHeightFt: 2 },
    },
    {
      ...createFurnitureFromCatalog('bed', master, { x: 1.2, z: -2.8 }),
      name: 'Master King Hydraulic Bed',
      width: { value: 6.2, unit: 'ft' },
      depth: { value: 6.7, unit: 'ft' },
      finishMaterial: 'veneer',
      finishSwatchId: 'ven_walnut',
      options: { hasHydraulicStorage: true, upholsteryColor: '#CFC8BC' },
    },
    {
      ...createFurnitureFromCatalog('side_table', master, { x: 5.1, z: -5.1 }),
      quantity: 2,
      finishMaterial: 'veneer',
      finishSwatchId: 'ven_walnut',
    },
    {
      ...createFurnitureFromCatalog('dressing_unit', master, { x: 5.8, z: 1.8 }),
      rotationDeg: -90,
      finishMaterial: 'laminate',
      finishSwatchId: 'lam_cashmere',
      options: { hasMirror: true },
    },
    {
      ...createFurnitureFromCatalog('wardrobe', bed2, { x: -3.5, z: -4.8 }),
      height: { value: 6, unit: 'ft' },
      width: { value: 5, unit: 'ft' },
      depth: { value: 20, unit: 'in' },
      finishMaterial: 'laminate',
      finishSwatchId: 'lam_frost_white',
      hardwareMode: 'segment',
      hardwareSegment: 'premium',
      options: { doorType: 'hinged', hasLoft: false },
    },
    {
      ...createFurnitureFromCatalog('bed', bed2, { x: 2.2, z: -2.4 }),
      name: 'Queen Storage Bed',
      width: { value: 5.2, unit: 'ft' },
      depth: { value: 6.5, unit: 'ft' },
      finishMaterial: 'laminate',
      finishSwatchId: 'lam_warm_oak',
    },
    {
      ...createFurnitureFromCatalog('study_table', bed3, { x: -2.5, z: -4.2 }),
      finishMaterial: 'deco',
      finishSwatchId: 'deco_sage_matte',
    },
    {
      ...createFurnitureFromCatalog('chair', bed3, { x: -2.5, z: -2.1 }),
      rotationDeg: 180,
      finishMaterial: 'laminate',
      finishSwatchId: 'lam_warm_oak',
    },
    {
      ...createFurnitureFromCatalog('kitchen_unit', kitchen, { x: 0, z: -3.8 }),
      name: 'Main L-Wall Modular Kitchen',
      width: { value: 9, unit: 'ft' },
      coreMaterial: 'plywood',
      coreSubtype: 'bwp_marine',
      finishMaterial: 'deco',
      finishSwatchId: 'deco_charcoal_gloss',
      hardwareMode: 'brand',
      hardwareBrand: 'blum',
    },
  ];

  return {
    id: createId('proj'),
    customer: {
      customerName: 'Aarav Mehta',
      contactNumber: '+91 98250 41290',
      email: 'aarav.mehta@example.com',
      address: '402 Skyview Residences, Prahlad Nagar',
      siteName: 'Skyview Tower B — Apt 402',
      siteLocation: 'Ahmedabad, Gujarat',
      salespersonName: 'Rohan Desai',
      estimateNumber: 'EST-2026-3048',
      estimateDate: new Date().toISOString().slice(0, 10),
      notes: '3BHK turnkey modular package with soft-close hardware and 45-day factory dispatch.',
    },
    floorPlanType: '3bhk',
    rooms,
    items,
    discountType: 'percentage',
    discountValue: 5,
    taxPercent: 18,
    currencySymbol: '₹',
    rateCard: structuredClone(DEFAULT_RATE_CARD),
    updatedAt: new Date().toISOString(),
  };
}
