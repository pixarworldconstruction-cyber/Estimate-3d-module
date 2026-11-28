import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  CORE_SUBTYPES,
  DEFAULT_RATE_CARD,
  FINISH_SWATCHES,
  HARDWARE_BRANDS,
  HARDWARE_SEGMENTS,
  createId,
} from '../data/catalog';
import {
  CustomAddonEntry,
  CustomCoreEntry,
  CustomFinishEntry,
  CustomHardwareBrandEntry,
  CustomHardwareSegmentEntry,
  EstimateProject,
  HardwareBrand,
  HardwareSegment,
} from '../types/furniture';

interface RateCardViewProps {
  project: EstimateProject;
  onUpdateProject: (updater: (prev: EstimateProject) => EstimateProject) => void;
}

export const RateCardView: React.FC<RateCardViewProps> = ({ project, onUpdateProject }) => {
  const { rateCard, currencySymbol } = project;

  // Manual Core Material form state
  const [newCoreCat, setNewCoreCat] = useState<'plywood' | 'mdf' | 'board'>('plywood');
  const [newCoreLabel, setNewCoreLabel] = useState('');
  const [newCoreSpec, setNewCoreSpec] = useState('');
  const [newCoreRate, setNewCoreRate] = useState('920');

  // Manual Finish Material form state
  const [newFinishType, setNewFinishType] = useState<'laminate' | 'veneer' | 'deco'>('laminate');
  const [newFinishLabel, setNewFinishLabel] = useState('');
  const [newFinishColor, setNewFinishColor] = useState('#B88B58');
  const [newFinishGrain, setNewFinishGrain] = useState<'none' | 'oak' | 'walnut' | 'teak' | 'linen'>('oak');
  const [newFinishRate, setNewFinishRate] = useState('520');

  // Manual Hardware Brand form state
  const [newBrandLabel, setNewBrandLabel] = useState('');
  const [newBrandTagline, setNewBrandTagline] = useState('');
  const [newBrandMult, setNewBrandMult] = useState('1.35');

  // Manual Hardware Segment form state
  const [newSegLabel, setNewSegLabel] = useState('');
  const [newSegTagline, setNewSegTagline] = useState('');
  const [newSegMult, setNewSegMult] = useState('1.25');

  // Manual Add-On form state
  const [newAddonLabel, setNewAddonLabel] = useState('');
  const [newAddonCost, setNewAddonCost] = useState('2500');

  const updateCoreRate = (id: string, val: number) => {
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        coreRatesPerSqFt: { ...prev.rateCard.coreRatesPerSqFt, [id]: Math.max(0, val) },
        customCores: (prev.rateCard.customCores || []).map((c) =>
          c.id === id ? { ...c, ratePerSqFt: Math.max(0, val) } : c,
        ),
      },
    }));
  };

  const updateFinishRate = (id: string, val: number) => {
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        finishRatesPerSqFt: { ...prev.rateCard.finishRatesPerSqFt, [id]: Math.max(0, val) },
        customFinishes: (prev.rateCard.customFinishes || []).map((f) =>
          f.id === id ? { ...f, ratePerSqFt: Math.max(0, val) } : f,
        ),
      },
    }));
  };

  const updateBrandMult = (brand: HardwareBrand, val: number) => {
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        hardwareBrandMultiplier: { ...prev.rateCard.hardwareBrandMultiplier, [brand]: Math.max(0.1, val) },
        customHardwareBrands: (prev.rateCard.customHardwareBrands || []).map((b) =>
          b.id === brand ? { ...b, multiplier: Math.max(0.1, val) } : b,
        ),
      },
    }));
  };

  const updateSegMult = (seg: HardwareSegment, val: number) => {
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        hardwareSegmentMultiplier: { ...prev.rateCard.hardwareSegmentMultiplier, [seg]: Math.max(0.1, val) },
        customHardwareSegments: (prev.rateCard.customHardwareSegments || []).map((s) =>
          s.id === seg ? { ...s, multiplier: Math.max(0.1, val) } : s,
        ),
      },
    }));
  };

  const handleAddCore = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newCoreLabel.trim();
    if (!label) return;
    const rate = Math.max(0, Number(newCoreRate) || 0);
    const entry: CustomCoreEntry = {
      id: createId('core'),
      category: newCoreCat,
      label,
      spec: newCoreSpec.trim() || `Custom ${newCoreCat.toUpperCase()}`,
      ratePerSqFt: rate,
    };
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        coreRatesPerSqFt: { ...prev.rateCard.coreRatesPerSqFt, [entry.id]: rate },
        customCores: [...(prev.rateCard.customCores || []), entry],
      },
    }));
    setNewCoreLabel('');
    setNewCoreSpec('');
  };

  const handleRemoveCore = (id: string) => {
    onUpdateProject((prev) => {
      const nextRates = { ...prev.rateCard.coreRatesPerSqFt };
      delete nextRates[id];
      return {
        ...prev,
        rateCard: {
          ...prev.rateCard,
          coreRatesPerSqFt: nextRates,
          customCores: (prev.rateCard.customCores || []).filter((c) => c.id !== id),
        },
      };
    });
  };

  const handleAddFinish = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newFinishLabel.trim();
    if (!label) return;
    const rate = Math.max(0, Number(newFinishRate) || 0);
    const entry: CustomFinishEntry = {
      id: createId('fin'),
      materialType: newFinishType,
      label,
      color: newFinishColor,
      grain: newFinishGrain,
      roughness: newFinishType === 'deco' ? 0.28 : newFinishType === 'veneer' ? 0.4 : 0.58,
      clearcoat: newFinishType === 'deco' ? 0.65 : newFinishType === 'veneer' ? 0.42 : 0.08,
      ratePerSqFt: rate,
    };
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        finishRatesPerSqFt: { ...prev.rateCard.finishRatesPerSqFt, [entry.id]: rate },
        customFinishes: [...(prev.rateCard.customFinishes || []), entry],
      },
    }));
    setNewFinishLabel('');
  };

  const handleRemoveFinish = (id: string) => {
    onUpdateProject((prev) => {
      const nextRates = { ...prev.rateCard.finishRatesPerSqFt };
      delete nextRates[id];
      return {
        ...prev,
        rateCard: {
          ...prev.rateCard,
          finishRatesPerSqFt: nextRates,
          customFinishes: (prev.rateCard.customFinishes || []).filter((f) => f.id !== id),
        },
      };
    });
  };

  const handleAddBrand = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newBrandLabel.trim();
    if (!label) return;
    const multiplier = Math.max(0.1, Number(newBrandMult) || 1);
    const entry: CustomHardwareBrandEntry = {
      id: createId('hwbrand'),
      label,
      tagline: newBrandTagline.trim() || 'Custom hardware brand',
      multiplier,
    };
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        hardwareBrandMultiplier: { ...prev.rateCard.hardwareBrandMultiplier, [entry.id]: multiplier },
        customHardwareBrands: [...(prev.rateCard.customHardwareBrands || []), entry],
      },
    }));
    setNewBrandLabel('');
    setNewBrandTagline('');
  };

  const handleRemoveBrand = (id: string) => {
    onUpdateProject((prev) => {
      const nextMult = { ...prev.rateCard.hardwareBrandMultiplier };
      delete nextMult[id];
      return {
        ...prev,
        rateCard: {
          ...prev.rateCard,
          hardwareBrandMultiplier: nextMult,
          customHardwareBrands: (prev.rateCard.customHardwareBrands || []).filter((b) => b.id !== id),
        },
      };
    });
  };

  const handleAddSegment = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newSegLabel.trim();
    if (!label) return;
    const multiplier = Math.max(0.1, Number(newSegMult) || 1);
    const entry: CustomHardwareSegmentEntry = {
      id: createId('hwseg'),
      label,
      tagline: newSegTagline.trim() || 'Custom price segment',
      multiplier,
    };
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        hardwareSegmentMultiplier: { ...prev.rateCard.hardwareSegmentMultiplier, [entry.id]: multiplier },
        customHardwareSegments: [...(prev.rateCard.customHardwareSegments || []), entry],
      },
    }));
    setNewSegLabel('');
    setNewSegTagline('');
  };

  const handleRemoveSegment = (id: string) => {
    onUpdateProject((prev) => {
      const nextMult = { ...prev.rateCard.hardwareSegmentMultiplier };
      delete nextMult[id];
      return {
        ...prev,
        rateCard: {
          ...prev.rateCard,
          hardwareSegmentMultiplier: nextMult,
          customHardwareSegments: (prev.rateCard.customHardwareSegments || []).filter((s) => s.id !== id),
        },
      };
    });
  };

  const handleAddAddon = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newAddonLabel.trim();
    if (!label) return;
    const cost = Math.max(0, Number(newAddonCost) || 0);
    const entry: CustomAddonEntry = {
      id: createId('addon'),
      label,
      cost,
    };
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        customAddons: [...(prev.rateCard.customAddons || []), entry],
      },
    }));
    setNewAddonLabel('');
  };

  const handleUpdateAddonCost = (id: string, cost: number) => {
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        customAddons: (prev.rateCard.customAddons || []).map((a) =>
          a.id === id ? { ...a, cost: Math.max(0, cost) } : a,
        ),
      },
    }));
  };

  const handleRemoveAddon = (id: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      rateCard: {
        ...prev.rateCard,
        customAddons: (prev.rateCard.customAddons || []).filter((a) => a.id !== id),
      },
    }));
  };

  const customCores = rateCard.customCores || [];
  const customFinishes = rateCard.customFinishes || [];
  const customBrands = rateCard.customHardwareBrands || [];
  const customSegments = rateCard.customHardwareSegments || [];
  const customAddons = rateCard.customAddons || [];

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-medium text-amber-800 tracking-wide">Manufacturer Pricing Matrix</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-950 mt-1">
            Factory Rate Card ({currencySymbol} / sq.ft)
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Edit existing rates or manually add new Core Materials, Finish Materials, Hardware Brands, Segments, and Add-Ons. Everything added here becomes available in the 3D Studio immediately.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateProject((prev) => ({
              ...prev,
              rateCard: structuredClone(DEFAULT_RATE_CARD),
            }))
          }
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Default Rates</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Core Material Rates + Manual Add */}
        <section className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-zinc-950">
              Core Materials ({currencySymbol} / sq.ft)
            </h2>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {(['plywood', 'mdf', 'board'] as const).flatMap((group) =>
                CORE_SUBTYPES[group].map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-100"
                  >
                    <div>
                      <div className="text-xs font-medium text-zinc-900">{sub.label}</div>
                      <div className="text-[11px] text-zinc-500">{sub.spec}</div>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={rateCard.coreRatesPerSqFt[sub.id] ?? sub.defaultRate}
                      onChange={(e) => updateCoreRate(sub.id, Number(e.target.value) || 0)}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md"
                    />
                  </div>
                )),
              )}

              {customCores.map((cc) => (
                <div
                  key={cc.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-amber-100 bg-amber-50/40 px-2 rounded-md"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 truncate">{cc.label}</div>
                    <div className="text-[11px] text-amber-800 truncate">
                      {cc.category.toUpperCase()} · {cc.spec}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={rateCard.coreRatesPerSqFt[cc.id] ?? cc.ratePerSqFt}
                      onChange={(e) => updateCoreRate(cc.id, Number(e.target.value) || 0)}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-white border border-zinc-200 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCore(cc.id)}
                      title="Remove custom core"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddCore} className="pt-3 border-t border-zinc-200 space-y-2 bg-[#FAF9F6] p-3 rounded-lg">
            <div className="text-xs font-semibold text-zinc-900">Add Core Material Manually</div>
            <div className="grid grid-cols-12 gap-2">
              <select
                value={newCoreCat}
                onChange={(e) => setNewCoreCat(e.target.value as 'plywood' | 'mdf' | 'board')}
                className="col-span-3 px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              >
                <option value="plywood">Ply</option>
                <option value="mdf">MDF</option>
                <option value="board">Board</option>
              </select>
              <input
                type="text"
                placeholder="Material name (e.g. WPC 18mm)"
                value={newCoreLabel}
                onChange={(e) => setNewCoreLabel(e.target.value)}
                className="col-span-6 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              />
              <input
                type="number"
                min={0}
                placeholder="Rate/sf"
                value={newCoreRate}
                onChange={(e) => setNewCoreRate(e.target.value)}
                className="col-span-3 px-2 py-1.5 text-xs font-mono text-right bg-white border border-zinc-200 rounded-md"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Spec / grade note (optional)"
                value={newCoreSpec}
                onChange={(e) => setNewCoreSpec(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Core</span>
              </button>
            </div>
          </form>
        </section>

        {/* 2. Finish Material Rates + Manual Add */}
        <section className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-zinc-950">
              Finish Materials ({currencySymbol} / sq.ft)
            </h2>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {FINISH_SWATCHES.map((sw) => (
                <div
                  key={sw.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-100"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-5 h-5 rounded border border-zinc-300 shrink-0"
                      style={{ backgroundColor: sw.color }}
                    />
                    <div>
                      <div className="text-xs font-medium text-zinc-900">{sw.label}</div>
                      <div className="text-[11px] text-zinc-500 capitalize">{sw.materialType}</div>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={0}
                    value={rateCard.finishRatesPerSqFt[sw.id] ?? sw.defaultRate}
                    onChange={(e) => updateFinishRate(sw.id, Number(e.target.value) || 0)}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md"
                  />
                </div>
              ))}

              {customFinishes.map((cf) => (
                <div
                  key={cf.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-amber-100 bg-amber-50/40 px-2 rounded-md"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-5 h-5 rounded border border-zinc-300 shrink-0"
                      style={{ backgroundColor: cf.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-900 truncate">{cf.label}</div>
                      <div className="text-[11px] text-amber-800 capitalize truncate">
                        {cf.materialType} · {cf.grain} grain
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={rateCard.finishRatesPerSqFt[cf.id] ?? cf.ratePerSqFt}
                      onChange={(e) => updateFinishRate(cf.id, Number(e.target.value) || 0)}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-white border border-zinc-200 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveFinish(cf.id)}
                      title="Remove custom finish"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddFinish} className="pt-3 border-t border-zinc-200 space-y-2 bg-[#FAF9F6] p-3 rounded-lg">
            <div className="text-xs font-semibold text-zinc-900">Add Finish Material Manually</div>
            <div className="grid grid-cols-12 gap-2 items-center">
              <select
                value={newFinishType}
                onChange={(e) => setNewFinishType(e.target.value as 'laminate' | 'veneer' | 'deco')}
                className="col-span-3 px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              >
                <option value="laminate">Laminate</option>
                <option value="veneer">Veneer</option>
                <option value="deco">Deco</option>
              </select>
              <input
                type="text"
                placeholder="Finish name (e.g. Fluted Ash)"
                value={newFinishLabel}
                onChange={(e) => setNewFinishLabel(e.target.value)}
                className="col-span-6 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              />
              <input
                type="number"
                min={0}
                placeholder="Rate/sf"
                value={newFinishRate}
                onChange={(e) => setNewFinishRate(e.target.value)}
                className="col-span-3 px-2 py-1.5 text-xs font-mono text-right bg-white border border-zinc-200 rounded-md"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-[11px] text-zinc-600">
                <span>Swatch</span>
                <input
                  type="color"
                  value={newFinishColor}
                  onChange={(e) => setNewFinishColor(e.target.value)}
                  className="w-8 h-7 rounded border border-zinc-200 cursor-pointer bg-white"
                />
              </label>
              <select
                value={newFinishGrain}
                onChange={(e) =>
                  setNewFinishGrain(e.target.value as 'none' | 'oak' | 'walnut' | 'teak' | 'linen')
                }
                className="flex-1 px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              >
                <option value="oak">Oak Grain</option>
                <option value="teak">Teak Grain</option>
                <option value="walnut">Walnut Grain</option>
                <option value="linen">Linen / Matte</option>
                <option value="none">Solid Smooth</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Finish</span>
              </button>
            </div>
          </form>
        </section>

        {/* 3. Hardware Brand Multipliers + Manual Add */}
        <section className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-zinc-950">Hardware Brand Multipliers</h2>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {HARDWARE_BRANDS.filter((b) => b.id !== 'custom').map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-100"
                >
                  <div>
                    <div className="text-xs font-medium text-zinc-900">{b.label}</div>
                    <div className="text-[11px] text-zinc-500">{b.tagline}</div>
                  </div>
                  <input
                    type="number"
                    min={0.2}
                    step={0.05}
                    value={rateCard.hardwareBrandMultiplier[b.id] ?? b.multiplier}
                    onChange={(e) => updateBrandMult(b.id, Number(e.target.value) || 1)}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md"
                  />
                </div>
              ))}

              {customBrands.map((cb) => (
                <div
                  key={cb.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-amber-100 bg-amber-50/40 px-2 rounded-md"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 truncate">{cb.label}</div>
                    <div className="text-[11px] text-amber-800 truncate">{cb.tagline}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0.2}
                      step={0.05}
                      value={rateCard.hardwareBrandMultiplier[cb.id] ?? cb.multiplier}
                      onChange={(e) => updateBrandMult(cb.id, Number(e.target.value) || 1)}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-white border border-zinc-200 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveBrand(cb.id)}
                      title="Remove custom brand"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddBrand} className="pt-3 border-t border-zinc-200 space-y-2 bg-[#FAF9F6] p-3 rounded-lg">
            <div className="text-xs font-semibold text-zinc-900">Add Hardware Brand Manually</div>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Brand name (e.g. Grass / Ozone)"
                value={newBrandLabel}
                onChange={(e) => setNewBrandLabel(e.target.value)}
                className="col-span-8 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              />
              <input
                type="number"
                min={0.2}
                step={0.05}
                placeholder="Mult (1.4)"
                value={newBrandMult}
                onChange={(e) => setNewBrandMult(e.target.value)}
                className="col-span-4 px-2 py-1.5 text-xs font-mono text-right bg-white border border-zinc-200 rounded-md"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Description / tagline (optional)"
                value={newBrandTagline}
                onChange={(e) => setNewBrandTagline(e.target.value)}
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Brand</span>
              </button>
            </div>
          </form>
        </section>

        {/* 4. Hardware Segments & Add-Ons + Manual Add */}
        <section className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-zinc-950">Hardware Segments &amp; Add-Ons</h2>
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {HARDWARE_SEGMENTS.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-100"
                >
                  <div>
                    <div className="text-xs font-medium text-zinc-900">{s.label}</div>
                    <div className="text-[11px] text-zinc-500">{s.tagline}</div>
                  </div>
                  <input
                    type="number"
                    min={0.2}
                    step={0.05}
                    value={rateCard.hardwareSegmentMultiplier[s.id] ?? s.multiplier}
                    onChange={(e) => updateSegMult(s.id, Number(e.target.value) || 1)}
                    className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md"
                  />
                </div>
              ))}

              {customSegments.map((cs) => (
                <div
                  key={cs.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-amber-100 bg-amber-50/40 px-2 rounded-md"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 truncate">{cs.label}</div>
                    <div className="text-[11px] text-amber-800 truncate">{cs.tagline}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0.2}
                      step={0.05}
                      value={rateCard.hardwareSegmentMultiplier[cs.id] ?? cs.multiplier}
                      onChange={(e) => updateSegMult(cs.id, Number(e.target.value) || 1)}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-white border border-zinc-200 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSegment(cs.id)}
                      title="Remove custom segment"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-100">
                <div className="text-xs font-medium text-zinc-900">Wardrobe Sliding Track System ({currencySymbol})</div>
                <input
                  type="number"
                  min={0}
                  value={rateCard.slidingTrackCost}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      rateCard: { ...prev.rateCard, slidingTrackCost: Math.max(0, Number(e.target.value) || 0) },
                    }))
                  }
                  className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md"
                />
              </div>

              <div className="flex items-center justify-between gap-3 py-1.5 border-b border-zinc-100">
                <div className="text-xs font-medium text-zinc-900">Bed Hydraulic Storage Lift Kit ({currencySymbol})</div>
                <input
                  type="number"
                  min={0}
                  value={rateCard.hydraulicLiftCost}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      rateCard: { ...prev.rateCard, hydraulicLiftCost: Math.max(0, Number(e.target.value) || 0) },
                    }))
                  }
                  className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md"
                />
              </div>

              {customAddons.map((ca) => (
                <div
                  key={ca.id}
                  className="flex items-center justify-between gap-3 py-1.5 border-b border-amber-100 bg-amber-50/40 px-2 rounded-md"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-900 truncate">{ca.label}</div>
                    <div className="text-[11px] text-amber-800">Custom Add-On ({currencySymbol})</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={ca.cost}
                      onChange={(e) => handleUpdateAddonCost(ca.id, Number(e.target.value) || 0)}
                      className="w-24 px-2.5 py-1.5 text-xs font-mono text-right tabular-nums bg-white border border-zinc-200 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveAddon(ca.id)}
                      title="Remove custom add-on"
                      className="p-1.5 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 space-y-2.5 bg-[#FAF9F6] p-3 rounded-lg">
            <form onSubmit={handleAddSegment} className="space-y-2">
              <div className="text-xs font-semibold text-zinc-900">Add Hardware Segment Manually</div>
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Segment name (e.g. Heavy Duty)"
                  value={newSegLabel}
                  onChange={(e) => setNewSegLabel(e.target.value)}
                  className="col-span-5 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                />
                <input
                  type="text"
                  placeholder="Note (optional)"
                  value={newSegTagline}
                  onChange={(e) => setNewSegTagline(e.target.value)}
                  className="col-span-3 px-2 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                />
                <input
                  type="number"
                  min={0.2}
                  step={0.05}
                  placeholder="Mult"
                  value={newSegMult}
                  onChange={(e) => setNewSegMult(e.target.value)}
                  className="col-span-2 px-2 py-1.5 text-xs font-mono text-right bg-white border border-zinc-200 rounded-md"
                />
                <button
                  type="submit"
                  className="col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Seg</span>
                </button>
              </div>
            </form>

            <form onSubmit={handleAddAddon} className="space-y-2 pt-2 border-t border-zinc-200">
              <div className="text-xs font-semibold text-zinc-900">Add Custom Add-On Manually ({currencySymbol})</div>
              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Add-on name (e.g. Motion LED Strip)"
                  value={newAddonLabel}
                  onChange={(e) => setNewAddonLabel(e.target.value)}
                  className="col-span-7 px-2.5 py-1.5 text-xs bg-white border border-zinc-200 rounded-md"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Cost"
                  value={newAddonCost}
                  onChange={(e) => setNewAddonCost(e.target.value)}
                  className="col-span-3 px-2 py-1.5 text-xs font-mono text-right bg-white border border-zinc-200 rounded-md"
                />
                <button
                  type="submit"
                  className="col-span-2 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium bg-amber-700 text-white hover:bg-amber-600"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
};
