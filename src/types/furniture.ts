export type LengthUnit = 'ft' | 'in' | 'mm' | 'cm' | 'm';

export interface DimensionValue {
  value: number;
  unit: LengthUnit;
}

export type FloorPlanType = '2bhk' | '3bhk' | '4bhk' | 'custom';

export type RoomType =
  | 'living'
  | 'master_bedroom'
  | 'bedroom'
  | 'kitchen'
  | 'study'
  | 'guest_room'
  | 'custom';

export interface RoomConfig {
  id: string;
  name: string;
  type: RoomType;
  widthFt: number;
  depthFt: number;
  heightFt: number;
  /** Offset in feet for full-flat 3D cutaway view */
  floorPlanOffset: { x: number; z: number };
  wallTint: string;
}

export type FurnitureCategory =
  | 'wardrobe'
  | 'bed'
  | 'side_table'
  | 'tv_unit'
  | 'dressing_unit'
  | 'study_table'
  | 'chair'
  | 'puffy_stool'
  | 'kitchen_unit'
  | 'crockery_unit';

export type CoreMaterialType = 'plywood' | 'mdf' | 'board' | 'custom';
export type FinishMaterialType = 'laminate' | 'veneer' | 'deco' | 'custom';
export type HardwareMode = 'brand' | 'segment';
export type BuiltInHardwareBrand = 'ebco' | 'hettich' | 'hafele' | 'blum' | 'custom';
export type HardwareBrand = BuiltInHardwareBrand | (string & {});
export type BuiltInHardwareSegment = 'economy' | 'standard' | 'premium' | 'luxury';
export type HardwareSegment = BuiltInHardwareSegment | (string & {});

export interface CustomCoreEntry {
  id: string;
  category: 'plywood' | 'mdf' | 'board';
  label: string;
  spec: string;
  ratePerSqFt: number;
}

export interface CustomFinishEntry {
  id: string;
  materialType: 'laminate' | 'veneer' | 'deco';
  label: string;
  color: string;
  grain: 'none' | 'oak' | 'walnut' | 'teak' | 'linen';
  roughness: number;
  clearcoat: number;
  ratePerSqFt: number;
}

export interface CustomHardwareBrandEntry {
  id: string;
  label: string;
  tagline: string;
  multiplier: number;
}

export interface CustomHardwareSegmentEntry {
  id: string;
  label: string;
  tagline: string;
  multiplier: number;
}

export interface CustomAddonEntry {
  id: string;
  label: string;
  cost: number;
}

export interface FurnitureOptions {
  doorType?: 'hinged' | 'sliding';
  hasLoft?: boolean;
  loftHeightFt?: number;
  hasHydraulicStorage?: boolean;
  hasMirror?: boolean;
  upholsteryColor?: string;
  selectedAddonIds?: string[];
}

export interface FurnitureItem {
  id: string;
  roomId: string;
  category: FurnitureCategory;
  name: string;
  height: DimensionValue;
  width: DimensionValue;
  depth: DimensionValue;
  /** Position inside the room in feet relative to room center (y is always grounded at 0) */
  position: { x: number; z: number };
  /** Rotation around Y axis in degrees (0, 90, 180, 270 or arbitrary) */
  rotationDeg: number;
  quantity: number;
  coreMaterial: CoreMaterialType;
  coreSubtype: string;
  customCoreName?: string;
  customCoreRate?: number;
  finishMaterial: FinishMaterialType;
  finishSwatchId: string;
  customFinishName?: string;
  customFinishColor?: string;
  customFinishRate?: number;
  hardwareMode: HardwareMode;
  hardwareBrand: HardwareBrand;
  hardwareSegment: HardwareSegment;
  customHardwareName?: string;
  customHardwareCost?: number;
  options: FurnitureOptions;
  notes?: string;
}

export interface CustomerProfile {
  customerName: string;
  contactNumber: string;
  email: string;
  address: string;
  siteName: string;
  siteLocation: string;
  salespersonName: string;
  estimateNumber: string;
  estimateDate: string;
  notes: string;
}

export interface RateCardConfig {
  coreRatesPerSqFt: Record<string, number>;
  finishRatesPerSqFt: Record<string, number>;
  hardwareBrandMultiplier: Record<string, number>;
  hardwareSegmentMultiplier: Record<string, number>;
  baseHardwareUnitCost: Record<FurnitureCategory, number>;
  loftRateMultiplier: number;
  slidingTrackCost: number;
  hydraulicLiftCost: number;
  customCores?: CustomCoreEntry[];
  customFinishes?: CustomFinishEntry[];
  customHardwareBrands?: CustomHardwareBrandEntry[];
  customHardwareSegments?: CustomHardwareSegmentEntry[];
  customAddons?: CustomAddonEntry[];
}

export type DiscountType = 'percentage' | 'amount';

export interface EstimateProject {
  id: string;
  customer: CustomerProfile;
  floorPlanType: FloorPlanType;
  rooms: RoomConfig[];
  items: FurnitureItem[];
  discountType: DiscountType;
  discountValue: number;
  taxPercent: number;
  currencySymbol: string;
  rateCard: RateCardConfig;
  updatedAt: string;
}

export interface ItemPriceBreakdown {
  itemId: string;
  widthFt: number;
  heightFt: number;
  depthFt: number;
  elevationSqFt: number;
  effectiveSqFt: number;
  coreRatePerSqFt: number;
  finishRatePerSqFt: number;
  coreCost: number;
  finishCost: number;
  hardwareCost: number;
  accessoryCost: number;
  unitPrice: number;
  lineTotal: number;
  coreLabel: string;
  finishLabel: string;
  hardwareLabel: string;
}

export interface ProjectEstimateSummary {
  itemBreakdowns: Record<string, ItemPriceBreakdown>;
  roomSubtotals: Record<string, number>;
  totalSqFt: number;
  totalUnits: number;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
}
