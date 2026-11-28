import { DimensionValue, LengthUnit } from '../types/furniture';

const TO_FEET: Record<LengthUnit, number> = {
  ft: 1,
  in: 1 / 12,
  mm: 1 / 304.8,
  cm: 1 / 30.48,
  m: 1 / 0.3048,
};

const TO_METERS: Record<LengthUnit, number> = {
  ft: 0.3048,
  in: 0.0254,
  mm: 0.001,
  cm: 0.01,
  m: 1,
};

export function toFeet(dim: DimensionValue): number {
  const safe = Number.isFinite(dim.value) ? Math.max(0.01, dim.value) : 1;
  return safe * TO_FEET[dim.unit];
}

export function toMeters(dim: DimensionValue): number {
  const safe = Number.isFinite(dim.value) ? Math.max(0.01, dim.value) : 1;
  return safe * TO_METERS[dim.unit];
}

export function feetToMeters(ft: number): number {
  return ft * 0.3048;
}

export function metersToFeet(m: number): number {
  return m / 0.3048;
}

export function convertDimension(dim: DimensionValue, targetUnit: LengthUnit): DimensionValue {
  if (dim.unit === targetUnit) return dim;
  const feet = toFeet(dim);
  const raw = feet / TO_FEET[targetUnit];
  const decimals = targetUnit === 'mm' ? 0 : targetUnit === 'cm' || targetUnit === 'in' ? 1 : 2;
  const rounded = Number(raw.toFixed(decimals));
  return { value: rounded, unit: targetUnit };
}

export function formatDim(dim: DimensionValue): string {
  const val = Number.isInteger(dim.value) ? dim.value.toString() : dim.value.toFixed(1).replace(/\.0$/, '');
  return `${val} ${dim.unit}`;
}

export function formatDimensionsTriple(h: DimensionValue, w: DimensionValue, d: DimensionValue): string {
  return `${formatDim(h)} H × ${formatDim(w)} W × ${formatDim(d)} D`;
}

export const LENGTH_UNITS: { value: LengthUnit; label: string }[] = [
  { value: 'ft', label: 'ft' },
  { value: 'in', label: 'in' },
  { value: 'mm', label: 'mm' },
  { value: 'cm', label: 'cm' },
  { value: 'm', label: 'm' },
];
