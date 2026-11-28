import {
  CORE_SUBTYPES,
  FINISH_SWATCHES,
  FURNITURE_CATALOG,
  HARDWARE_BRANDS,
  HARDWARE_SEGMENTS,
} from '../data/catalog';
import {
  EstimateProject,
  FurnitureItem,
  ItemPriceBreakdown,
  ProjectEstimateSummary,
  RateCardConfig,
} from '../types/furniture';
import { toFeet } from './units';

export function getCoreLabel(item: FurnitureItem, rateCard?: RateCardConfig): string {
  if (item.coreMaterial === 'custom') {
    return item.customCoreName?.trim() || 'Custom Core';
  }
  const customFound = rateCard?.customCores?.find((c) => c.id === item.coreSubtype);
  if (customFound) return customFound.label;
  const list = CORE_SUBTYPES[item.coreMaterial] || [];
  const found = list.find((s) => s.id === item.coreSubtype);
  return found ? found.label : item.coreMaterial.toUpperCase();
}

export function getFinishLabel(item: FurnitureItem, rateCard?: RateCardConfig): string {
  if (item.finishMaterial === 'custom') {
    return item.customFinishName?.trim() || 'Custom Finish';
  }
  const typeTag =
    item.finishMaterial === 'laminate'
      ? 'Laminate'
      : item.finishMaterial === 'veneer'
        ? 'Veneer'
        : 'Deco PU';
  const customFound = rateCard?.customFinishes?.find((f) => f.id === item.finishSwatchId);
  if (customFound) return `${typeTag} · ${customFound.label}`;
  const found = FINISH_SWATCHES.find((s) => s.id === item.finishSwatchId);
  return found ? `${typeTag} · ${found.label}` : typeTag;
}

export function getHardwareLabel(item: FurnitureItem, rateCard?: RateCardConfig): string {
  if (item.hardwareMode === 'brand') {
    if (item.hardwareBrand === 'custom') {
      return item.customHardwareName?.trim() || 'Custom Hardware';
    }
    const customBrand = rateCard?.customHardwareBrands?.find((b) => b.id === item.hardwareBrand);
    if (customBrand) return `${customBrand.label} (Brand)`;
    const brand = HARDWARE_BRANDS.find((b) => b.id === item.hardwareBrand);
    return brand ? `${brand.label} (Brand)` : item.hardwareBrand;
  }
  const customSeg = rateCard?.customHardwareSegments?.find((s) => s.id === item.hardwareSegment);
  if (customSeg) return customSeg.label;
  const seg = HARDWARE_SEGMENTS.find((s) => s.id === item.hardwareSegment);
  return seg ? seg.label : item.hardwareSegment;
}

export function calculateItemPrice(
  item: FurnitureItem,
  rateCard: RateCardConfig,
): ItemPriceBreakdown {
  const catalogInfo = FURNITURE_CATALOG.find((c) => c.category === item.category);
  const widthFt = toFeet(item.width);
  const heightFt = toFeet(item.height);
  const depthFt = toFeet(item.depth);

  // Elevation area (W * H) for vertical units; plan area blended for beds/tables
  let baseSqFt = widthFt * heightFt;
  if (item.category === 'bed') {
    baseSqFt = widthFt * depthFt * 0.72 + widthFt * heightFt * 0.45;
  } else if (item.category === 'study_table') {
    baseSqFt = widthFt * depthFt + widthFt * heightFt * 0.4;
  } else if (item.category === 'chair' || item.category === 'puffy_stool') {
    baseSqFt = Math.max(4, widthFt * depthFt * 1.4 + widthFt * heightFt * 0.6);
  }

  // Depth adjustment for cabinetry deeper than standard 1.75 ft (21 in)
  const depthFactor =
    item.category === 'wardrobe' || item.category === 'kitchen_unit' || item.category === 'crockery_unit'
      ? Math.max(0.85, Math.min(1.45, depthFt / 1.85))
      : 1.0;

  const loftSqFt =
    item.category === 'wardrobe' && item.options.hasLoft
      ? widthFt * (item.options.loftHeightFt ?? 2) * rateCard.loftRateMultiplier
      : 0;

  const areaFactor = catalogInfo?.areaFactor ?? 1.0;
  const effectiveSqFt = Number(((baseSqFt * depthFactor + loftSqFt) * areaFactor).toFixed(2));

  const customCore = rateCard.customCores?.find((c) => c.id === item.coreSubtype);
  const coreRatePerSqFt =
    item.coreMaterial === 'custom'
      ? item.customCoreRate ?? rateCard.coreRatesPerSqFt.custom ?? 850
      : rateCard.coreRatesPerSqFt[item.coreSubtype] ?? customCore?.ratePerSqFt ?? 850;

  const customFinish = rateCard.customFinishes?.find((f) => f.id === item.finishSwatchId);
  const finishRatePerSqFt =
    item.finishMaterial === 'custom'
      ? item.customFinishRate ?? rateCard.finishRatesPerSqFt.custom ?? 500
      : rateCard.finishRatesPerSqFt[item.finishSwatchId] ?? customFinish?.ratePerSqFt ?? 420;

  const coreCost = Math.round(effectiveSqFt * coreRatePerSqFt);
  const finishCost = Math.round(effectiveSqFt * finishRatePerSqFt);

  const baseHw = rateCard.baseHardwareUnitCost[item.category] ?? 2500;
  const sizeScale = Math.max(0.75, Math.min(2.4, effectiveSqFt / 28));
  let hardwareCost = 0;

  if (item.hardwareMode === 'brand') {
    if (item.hardwareBrand === 'custom' && typeof item.customHardwareCost === 'number') {
      hardwareCost = Math.round(item.customHardwareCost);
    } else {
      const customBrand = rateCard.customHardwareBrands?.find((b) => b.id === item.hardwareBrand);
      const mult =
        rateCard.hardwareBrandMultiplier[item.hardwareBrand] ?? customBrand?.multiplier ?? 1.0;
      hardwareCost = Math.round(baseHw * sizeScale * mult);
    }
  } else {
    const customSeg = rateCard.customHardwareSegments?.find((s) => s.id === item.hardwareSegment);
    const mult =
      rateCard.hardwareSegmentMultiplier[item.hardwareSegment] ?? customSeg?.multiplier ?? 1.0;
    hardwareCost = Math.round(baseHw * sizeScale * mult);
  }

  let accessoryCost = 0;
  if (item.category === 'wardrobe' && item.options.doorType === 'sliding') {
    accessoryCost += rateCard.slidingTrackCost;
  }
  if (item.category === 'bed' && item.options.hasHydraulicStorage) {
    accessoryCost += rateCard.hydraulicLiftCost;
  }
  if (item.category === 'dressing_unit' && item.options.hasMirror !== false) {
    accessoryCost += 2800;
  }
  if (item.options.selectedAddonIds?.length && rateCard.customAddons?.length) {
    for (const addonId of item.options.selectedAddonIds) {
      const addon = rateCard.customAddons.find((a) => a.id === addonId);
      if (addon) accessoryCost += addon.cost;
    }
  }

  const unitPrice = coreCost + finishCost + hardwareCost + accessoryCost;
  const qty = Math.max(1, Math.round(item.quantity || 1));
  const lineTotal = unitPrice * qty;

  return {
    itemId: item.id,
    widthFt,
    heightFt,
    depthFt,
    elevationSqFt: Number((widthFt * heightFt).toFixed(2)),
    effectiveSqFt,
    coreRatePerSqFt,
    finishRatePerSqFt,
    coreCost,
    finishCost,
    hardwareCost,
    accessoryCost,
    unitPrice,
    lineTotal,
    coreLabel: getCoreLabel(item, rateCard),
    finishLabel: getFinishLabel(item, rateCard),
    hardwareLabel: getHardwareLabel(item, rateCard),
  };
}

export function calculateProjectSummary(project: EstimateProject): ProjectEstimateSummary {
  const itemBreakdowns: Record<string, ItemPriceBreakdown> = {};
  const roomSubtotals: Record<string, number> = {};
  let totalSqFt = 0;
  let totalUnits = 0;
  let subtotal = 0;

  for (const room of project.rooms) {
    roomSubtotals[room.id] = 0;
  }

  for (const item of project.items) {
    const bd = calculateItemPrice(item, project.rateCard);
    itemBreakdowns[item.id] = bd;
    const qty = Math.max(1, Math.round(item.quantity || 1));
    totalSqFt += bd.effectiveSqFt * qty;
    totalUnits += qty;
    subtotal += bd.lineTotal;
    roomSubtotals[item.roomId] = (roomSubtotals[item.roomId] || 0) + bd.lineTotal;
  }

  let discountAmount = 0;
  if (project.discountType === 'percentage') {
    const pct = Math.max(0, Math.min(100, project.discountValue || 0));
    discountAmount = Math.round((subtotal * pct) / 100);
  } else {
    discountAmount = Math.max(0, Math.min(subtotal, Math.round(project.discountValue || 0)));
  }

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxPct = Math.max(0, Math.min(40, project.taxPercent ?? 18));
  const taxAmount = Math.round((taxableAmount * taxPct) / 100);
  const grandTotal = taxableAmount + taxAmount;

  return {
    itemBreakdowns,
    roomSubtotals,
    totalSqFt: Number(totalSqFt.toFixed(1)),
    totalUnits,
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    grandTotal,
  };
}

export function formatMoney(amount: number, currencySymbol = '₹'): string {
  const locale = currencySymbol === '₹' ? 'en-IN' : 'en-US';
  return `${currencySymbol}${Math.round(amount).toLocaleString(locale)}`;
}
