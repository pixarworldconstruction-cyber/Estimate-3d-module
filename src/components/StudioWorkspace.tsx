import React, { useState } from 'react';
import {
  Copy,
  Download,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCw,
  Share2,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  CORE_SUBTYPES,
  FINISH_SWATCHES,
  FURNITURE_CATALOG,
  HARDWARE_BRANDS,
  HARDWARE_SEGMENTS,
  createFurnitureFromCatalog,
  createId,
} from '../data/catalog';
import {
  CoreMaterialType,
  DiscountType,
  EstimateProject,
  FinishMaterialType,
  FurnitureCategory,
  FurnitureItem,
  HardwareBrand,
  HardwareSegment,
  LengthUnit,
  ProjectEstimateSummary,
  RoomConfig,
} from '../types/furniture';
import { formatMoney } from '../utils/pricing';
import { LENGTH_UNITS, convertDimension, formatDimensionsTriple, toFeet } from '../utils/units';
import { Viewport3D, Viewport3DHandle } from './Viewport3D';

interface StudioWorkspaceProps {
  project: EstimateProject;
  summary: ProjectEstimateSummary;
  activeRoomId: string;
  selectedItemId: string | null;
  viewportRef: React.RefObject<Viewport3DHandle | null>;
  onSelectRoom: (roomId: string) => void;
  onSelectItem: (itemId: string | null) => void;
  onUpdateProject: (updater: (prev: EstimateProject) => EstimateProject) => void;
  onOpenFullEstimate: () => void;
  onDownloadPdf: () => void;
  onOpenShare: () => void;
}

const UPHOLSTERY_COLORS = ['#D6D3CD', '#B5ADA0', '#52525B', '#B45309', '#4B5D4E', '#2C3E50'];

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  project,
  summary,
  activeRoomId,
  selectedItemId,
  viewportRef,
  onSelectRoom,
  onSelectItem,
  onUpdateProject,
  onOpenFullEstimate,
  onDownloadPdf,
  onOpenShare,
}) => {
  const [showLiveDrawer, setShowLiveDrawer] = useState(true);
  const [editingRoomSize, setEditingRoomSize] = useState(false);

  const activeRoom = project.rooms.find((r) => r.id === activeRoomId) || project.rooms[0];
  const roomItems = project.items.filter((i) => i.roomId === activeRoom?.id);
  const selectedItem = project.items.find((i) => i.id === selectedItemId) || null;

  const updateItem = (itemId: string, updater: (item: FurnitureItem) => FurnitureItem) => {
    onUpdateProject((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === itemId ? updater(it) : it)),
    }));
  };

  const handleAddFurniture = (category: FurnitureCategory) => {
    if (!activeRoom) return;
    // Offset slightly based on existing count so items don't stack on top of each other
    const count = roomItems.length;
    const offsetX = ((count % 3) - 1) * 2.5;
    const offsetZ = Math.floor(count / 3) * 2.5 - activeRoom.depthFt * 0.25;
    const newItem = createFurnitureFromCatalog(category, activeRoom.id, {
      x: Number(offsetX.toFixed(1)),
      z: Number(offsetZ.toFixed(1)),
    });
    onUpdateProject((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    onSelectItem(newItem.id);
  };

  const handleDuplicateItem = (item: FurnitureItem) => {
    const copy: FurnitureItem = {
      ...structuredClone(item),
      id: createId('item'),
      name: `${item.name} (Copy)`,
      position: {
        x: Number((item.position.x + 1.5).toFixed(2)),
        z: Number((item.position.z + 1.0).toFixed(2)),
      },
    };
    onUpdateProject((prev) => ({
      ...prev,
      items: [...prev.items, copy],
    }));
    onSelectItem(copy.id);
  };

  const handleDeleteItem = (itemId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
    if (selectedItemId === itemId) onSelectItem(null);
  };

  const handleAddRoom = () => {
    const idx = project.rooms.length + 1;
    const col = (idx - 1) % 3;
    const row = Math.floor((idx - 1) / 3);
    const newRoom: RoomConfig = {
      id: createId('room'),
      name: `Room ${idx}`,
      type: 'custom',
      widthFt: 13,
      depthFt: 12,
      heightFt: 10,
      floorPlanOffset: { x: col * 16, z: row * 15 },
      wallTint: '#ECE9E1',
    };
    onUpdateProject((prev) => ({
      ...prev,
      rooms: [...prev.rooms, newRoom],
    }));
    onSelectRoom(newRoom.id);
    onSelectItem(null);
  };

  const handleMoveItem = (itemId: string, xFt: number, zFt: number) => {
    updateItem(itemId, (it) => ({ ...it, position: { x: xFt, z: zFt } }));
  };

  const handleConvertItemUnits = (item: FurnitureItem, targetUnit: LengthUnit) => {
    updateItem(item.id, (it) => ({
      ...it,
      height: convertDimension(it.height, targetUnit),
      width: convertDimension(it.width, targetUnit),
      depth: convertDimension(it.depth, targetUnit),
    }));
  };

  const handleSnapToBackWall = (item: FurnitureItem) => {
    if (!activeRoom) return;
    const itemD = toFeet(item.depth);
    const zBack = Number((-activeRoom.depthFt / 2 + itemD / 2 + 0.1).toFixed(2));
    updateItem(item.id, (it) => ({
      ...it,
      rotationDeg: 0,
      position: { ...it.position, z: zBack },
    }));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] overflow-hidden bg-[#F6F5F0]">
      {/* Room Switcher Toolbar */}
      <div className="bg-white border-b border-zinc-200 px-4 py-2 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {project.rooms.map((rm) => {
            const active = rm.id === activeRoom?.id;
            const count = project.items.filter((i) => i.roomId === rm.id).length;
            return (
              <button
                key={rm.id}
                type="button"
                onClick={() => {
                  onSelectRoom(rm.id);
                  onSelectItem(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'bg-[#FAF9F6] text-zinc-700 border border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                <span>{rm.name}</span>
                <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-amber-300' : 'text-zinc-400'}`}>
                  ({count})
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleAddRoom}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-700 hover:bg-zinc-100 border border-dashed border-zinc-300 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Room</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setEditingRoomSize((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              editingRoomSize ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Room Size: {activeRoom?.widthFt}×{activeRoom?.depthFt} ft</span>
          </button>

          <div className="hidden md:flex items-center gap-2 pl-2 border-l border-zinc-200 text-xs">
            <span className="text-zinc-500">Live Total:</span>
            <span className="font-mono font-semibold text-zinc-950 tabular-nums">
              {formatMoney(summary.grandTotal, project.currencySymbol)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowLiveDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0"
          >
            {showLiveDrawer ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span>{showLiveDrawer ? 'Hide Estimate' : 'Show Estimate'}</span>
          </button>
        </div>
      </div>

      {/* Inline Room Size Editor Bar */}
      {editingRoomSize && activeRoom && (
        <div className="bg-amber-50/70 border-b border-amber-200 px-4 py-2 flex flex-wrap items-center gap-4 text-xs shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-zinc-700">Room Name:</span>
            <input
              type="text"
              value={activeRoom.name}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  rooms: prev.rooms.map((r) => (r.id === activeRoom.id ? { ...r, name: e.target.value } : r)),
                }))
              }
              className="bg-white border border-zinc-300 rounded px-2 py-1 text-xs w-40"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-zinc-700">Width (ft):</span>
            <input
              type="number"
              min={6}
              max={40}
              step={0.5}
              value={activeRoom.widthFt}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  rooms: prev.rooms.map((r) =>
                    r.id === activeRoom.id ? { ...r, widthFt: Math.max(6, Number(e.target.value) || 10) } : r,
                  ),
                }))
              }
              className="bg-white border border-zinc-300 rounded px-2 py-1 text-xs font-mono w-16"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-zinc-700">Depth (ft):</span>
            <input
              type="number"
              min={6}
              max={40}
              step={0.5}
              value={activeRoom.depthFt}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  rooms: prev.rooms.map((r) =>
                    r.id === activeRoom.id ? { ...r, depthFt: Math.max(6, Number(e.target.value) || 10) } : r,
                  ),
                }))
              }
              className="bg-white border border-zinc-300 rounded px-2 py-1 text-xs font-mono w-16"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-zinc-700">Height (ft):</span>
            <input
              type="number"
              min={7}
              max={16}
              step={0.5}
              value={activeRoom.heightFt}
              onChange={(e) =>
                onUpdateProject((prev) => ({
                  ...prev,
                  rooms: prev.rooms.map((r) =>
                    r.id === activeRoom.id ? { ...r, heightFt: Math.max(7, Number(e.target.value) || 10) } : r,
                  ),
                }))
              }
              className="bg-white border border-zinc-300 rounded px-2 py-1 text-xs font-mono w-16"
            />
          </div>
          <button
            type="button"
            onClick={() => setEditingRoomSize(false)}
            className="ml-auto px-2.5 py-1 rounded bg-zinc-900 text-white text-xs font-medium"
          >
            Done
          </button>
        </div>
      )}

      {/* Main 3-Column Studio Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT PANEL: Furniture Palette & Customizer */}
        <aside className="w-[360px] xl:w-[390px] bg-white border-r border-zinc-200 flex flex-col min-h-0 shrink-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-5">
            {/* Quick Add Modular Furniture */}
            <section>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-sm font-semibold text-zinc-950">Add Furniture to {activeRoom?.name}</h2>
                <span className="text-[11px] text-zinc-500">Click to place</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {FURNITURE_CATALOG.map((cat) => (
                  <button
                    key={cat.category}
                    type="button"
                    onClick={() => handleAddFurniture(cat.category)}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium bg-[#FAF9F6] border border-zinc-200 text-zinc-800 hover:border-zinc-900 hover:bg-zinc-50 transition-colors text-left"
                  >
                    <span className="truncate">{cat.label}</span>
                    <Plus className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  </button>
                ))}
              </div>
            </section>

            {/* Items in Current Room */}
            <section className="pt-4 border-t border-zinc-200">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-zinc-700">Room Components ({roomItems.length})</h3>
                <span className="text-xs font-mono tabular-nums text-zinc-600">
                  {formatMoney(summary.roomSubtotals[activeRoom?.id || ''] || 0, project.currencySymbol)}
                </span>
              </div>

              {roomItems.length === 0 ? (
                <div className="bg-[#FAF9F6] border border-dashed border-zinc-300 rounded-lg p-4 text-center">
                  <p className="text-xs text-zinc-600">No furniture added to {activeRoom?.name} yet.</p>
                  <p className="text-[11px] text-zinc-400 mt-1">Select any modular unit above to place it in 3D.</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {roomItems.map((it) => {
                    const isSel = it.id === selectedItem?.id;
                    const bd = summary.itemBreakdowns[it.id];
                    return (
                      <div
                        key={it.id}
                        onClick={() => onSelectItem(it.id)}
                        className={`cursor-pointer px-3 py-2 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                          isSel
                            ? 'bg-amber-50/80 border-amber-400'
                            : 'bg-[#FAF9F6] border-zinc-200 hover:border-zinc-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-zinc-900 truncate">
                            {it.name} {it.quantity > 1 ? `×${it.quantity}` : ''}
                          </div>
                          <div className="text-[11px] font-mono text-zinc-500 truncate tabular-nums">
                            {formatDimensionsTriple(it.height, it.width, it.depth)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono font-semibold text-zinc-900 tabular-nums">
                            {formatMoney(bd?.lineTotal || 0, project.currencySymbol)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Selected Component Inspector */}
            {selectedItem && (
              <section className="pt-4 border-t border-zinc-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-zinc-950">Configure Component</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDuplicateItem(selectedItem)}
                      title="Duplicate"
                      className="p-1.5 rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(selectedItem.id)}
                      title="Delete Item"
                      className="p-1.5 rounded-md text-zinc-600 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Name & Quantity */}
                <div className="grid grid-cols-12 gap-2">
                  <div className="col-span-8">
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">Component Name</label>
                    <input
                      type="text"
                      value={selectedItem.name}
                      onChange={(e) => updateItem(selectedItem.id, (it) => ({ ...it, name: e.target.value }))}
                      className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-900 focus:bg-white"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">Qty</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={selectedItem.quantity}
                      onChange={(e) =>
                        updateItem(selectedItem.id, (it) => ({
                          ...it,
                          quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-900 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Manual Dimensions + Per-Axis Unit Switcher */}
                <div className="bg-[#FAF9F6] border border-zinc-200 rounded-lg p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-900">Dimensions (Manual)</span>
                    <select
                      aria-label="Convert all units"
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) {
                          handleConvertItemUnits(selectedItem, e.target.value as LengthUnit);
                          e.target.value = '';
                        }
                      }}
                      className="text-[11px] bg-white border border-zinc-200 rounded px-1.5 py-0.5 text-zinc-700"
                    >
                      <option value="" disabled>
                        Convert all...
                      </option>
                      {LENGTH_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          All to {u.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'height', label: 'Height' },
                        { key: 'width', label: 'Width' },
                        { key: 'depth', label: 'Depth' },
                      ] as const
                    ).map(({ key, label }) => {
                      const dim = selectedItem[key];
                      return (
                        <div key={key}>
                          <label className="block text-[11px] text-zinc-500 mb-1">{label}</label>
                          <div className="flex">
                            <input
                              type="number"
                              min={0.1}
                              step={dim.unit === 'mm' ? 10 : dim.unit === 'in' || dim.unit === 'cm' ? 1 : 0.25}
                              value={dim.value}
                              onChange={(e) => {
                                const val = Math.max(0.1, Number(e.target.value) || 0.1);
                                updateItem(selectedItem.id, (it) => ({
                                  ...it,
                                  [key]: { ...it[key], value: val },
                                }));
                              }}
                              className="w-full min-w-0 px-1.5 py-1 text-xs font-mono tabular-nums bg-white border border-r-0 border-zinc-200 rounded-l-md focus:outline-none focus:border-zinc-900"
                            />
                            <select
                              value={dim.unit}
                              onChange={(e) => {
                                const newUnit = e.target.value as LengthUnit;
                                updateItem(selectedItem.id, (it) => ({
                                  ...it,
                                  [key]: convertDimension(it[key], newUnit),
                                }));
                              }}
                              className="px-1 py-1 text-[11px] font-mono bg-zinc-100 border border-zinc-200 rounded-r-md text-zinc-800"
                            >
                              {LENGTH_UNITS.map((u) => (
                                <option key={u.value} value={u.value}>
                                  {u.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Placement & Orientation */}
                <div className="bg-[#FAF9F6] border border-zinc-200 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-900">Placement in Room</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSnapToBackWall(selectedItem)}
                        className="px-2 py-1 rounded text-[11px] font-medium bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700"
                      >
                        Snap Wall
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            rotationDeg: (it.rotationDeg + 90) % 360,
                          }))
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>90°</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="flex justify-between text-[11px] text-zinc-500">
                        <span>Left / Right</span>
                        <span className="font-mono tabular-nums">{selectedItem.position.x} ft</span>
                      </div>
                      <input
                        type="range"
                        min={-(activeRoom?.widthFt || 14) / 2 + 1}
                        max={(activeRoom?.widthFt || 14) / 2 - 1}
                        step={0.25}
                        value={selectedItem.position.x}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            position: { ...it.position, x: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-amber-700"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-zinc-500">
                        <span>Back / Front</span>
                        <span className="font-mono tabular-nums">{selectedItem.position.z} ft</span>
                      </div>
                      <input
                        type="range"
                        min={-(activeRoom?.depthFt || 12) / 2 + 1}
                        max={(activeRoom?.depthFt || 12) / 2 - 1}
                        step={0.25}
                        value={selectedItem.position.z}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            position: { ...it.position, z: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-amber-700"
                      />
                    </div>
                  </div>
                </div>

                {/* Category-Specific Options */}
                {selectedItem.category === 'wardrobe' && (
                  <div className="bg-[#FAF9F6] border border-zinc-200 rounded-lg p-3 space-y-2.5">
                    <span className="block text-xs font-semibold text-zinc-900">Wardrobe Configuration</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['hinged', 'sliding'] as const).map((dt) => (
                        <button
                          key={dt}
                          type="button"
                          onClick={() =>
                            updateItem(selectedItem.id, (it) => ({
                              ...it,
                              options: { ...it.options, doorType: dt },
                            }))
                          }
                          className={`py-1.5 text-xs font-medium rounded-md border capitalize transition-colors ${
                            (selectedItem.options.doorType || 'hinged') === dt
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-700 border-zinc-200'
                          }`}
                        >
                          {dt} Doors
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center justify-between text-xs text-zinc-700 cursor-pointer pt-1">
                      <span>Include Overhead Loft</span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedItem.options.hasLoft)}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            options: { ...it.options, hasLoft: e.target.checked },
                          }))
                        }
                        className="accent-amber-700 w-4 h-4"
                      />
                    </label>
                  </div>
                )}

                {selectedItem.category === 'bed' && (
                  <div className="bg-[#FAF9F6] border border-zinc-200 rounded-lg p-3 space-y-2.5">
                    <label className="flex items-center justify-between text-xs font-medium text-zinc-800 cursor-pointer">
                      <span>Hydraulic Storage Box</span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedItem.options.hasHydraulicStorage)}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            options: { ...it.options, hasHydraulicStorage: e.target.checked },
                          }))
                        }
                        className="accent-amber-700 w-4 h-4"
                      />
                    </label>
                    <div>
                      <span className="block text-[11px] text-zinc-500 mb-1.5">Headboard &amp; Mattress Fabric</span>
                      <div className="flex items-center gap-2">
                        {UPHOLSTERY_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              updateItem(selectedItem.id, (it) => ({
                                ...it,
                                options: { ...it.options, upholsteryColor: hex },
                              }))
                            }
                            style={{ backgroundColor: hex }}
                            className={`w-6 h-6 rounded-full border-2 transition-transform ${
                              selectedItem.options.upholsteryColor === hex
                                ? 'border-amber-700 scale-110'
                                : 'border-zinc-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {(selectedItem.category === 'chair' || selectedItem.category === 'puffy_stool') && (
                  <div className="bg-[#FAF9F6] border border-zinc-200 rounded-lg p-3">
                    <span className="block text-[11px] font-medium text-zinc-600 mb-1.5">Upholstery Fabric Shade</span>
                    <div className="flex items-center gap-2">
                      {UPHOLSTERY_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            updateItem(selectedItem.id, (it) => ({
                              ...it,
                              options: { ...it.options, upholsteryColor: hex },
                            }))
                          }
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-full border-2 transition-transform ${
                            selectedItem.options.upholsteryColor === hex
                              ? 'border-amber-700 scale-110'
                              : 'border-zinc-300'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Core Material Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-zinc-900">Core Material</label>
                  <div className="grid grid-cols-4 gap-1 bg-zinc-100 p-1 rounded-lg">
                    {(
                      [
                        { id: 'plywood', label: 'Ply' },
                        { id: 'mdf', label: 'MDF' },
                        { id: 'board', label: 'Board' },
                        { id: 'custom', label: 'Custom' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          const firstSub = m.id !== 'custom' ? CORE_SUBTYPES[m.id][0].id : 'custom';
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            coreMaterial: m.id as CoreMaterialType,
                            coreSubtype: firstSub,
                          }));
                        }}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                          selectedItem.coreMaterial === m.id
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {selectedItem.coreMaterial === 'custom' ? (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Custom core name"
                        value={selectedItem.customCoreName || ''}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({ ...it, customCoreName: e.target.value }))
                        }
                        className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md"
                      />
                      <input
                        type="number"
                        placeholder="Rate / sq.ft"
                        value={selectedItem.customCoreRate ?? 850}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            customCoreRate: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="px-2.5 py-1.5 text-xs font-mono bg-[#FAF9F6] border border-zinc-200 rounded-md"
                      />
                    </div>
                  ) : (
                    <select
                      value={selectedItem.coreSubtype}
                      onChange={(e) =>
                        updateItem(selectedItem.id, (it) => ({ ...it, coreSubtype: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md text-zinc-900"
                    >
                      {CORE_SUBTYPES[selectedItem.coreMaterial].map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.label} — {formatMoney(project.rateCard.coreRatesPerSqFt[sub.id] ?? sub.defaultRate, project.currencySymbol)}/sf
                        </option>
                      ))}
                      {(project.rateCard.customCores || [])
                        .filter((cc) => cc.category === selectedItem.coreMaterial)
                        .map((cc) => (
                          <option key={cc.id} value={cc.id}>
                            {cc.label} — {formatMoney(project.rateCard.coreRatesPerSqFt[cc.id] ?? cc.ratePerSqFt, project.currencySymbol)}/sf
                          </option>
                        ))}
                    </select>
                  )}
                </div>

                {/* Finish Material Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-zinc-900">Finish Material</label>
                  <div className="grid grid-cols-4 gap-1 bg-zinc-100 p-1 rounded-lg">
                    {(
                      [
                        { id: 'laminate', label: 'Laminate' },
                        { id: 'veneer', label: 'Veneer' },
                        { id: 'deco', label: 'Deco' },
                        { id: 'custom', label: 'Custom' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          const firstSwatch = FINISH_SWATCHES.find((s) => s.materialType === f.id);
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            finishMaterial: f.id as FinishMaterialType,
                            finishSwatchId: firstSwatch ? firstSwatch.id : it.finishSwatchId,
                          }));
                        }}
                        className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                          selectedItem.finishMaterial === f.id
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  {selectedItem.finishMaterial === 'custom' ? (
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="color"
                        value={selectedItem.customFinishColor || '#B89B7A'}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({ ...it, customFinishColor: e.target.value }))
                        }
                        className="col-span-2 h-8 w-full rounded border border-zinc-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        placeholder="Custom finish name"
                        value={selectedItem.customFinishName || ''}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({ ...it, customFinishName: e.target.value }))
                        }
                        className="col-span-6 px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md"
                      />
                      <input
                        type="number"
                        placeholder="Rate/sf"
                        value={selectedItem.customFinishRate ?? 500}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            customFinishRate: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="col-span-4 px-2 py-1.5 text-xs font-mono bg-[#FAF9F6] border border-zinc-200 rounded-md"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        ...FINISH_SWATCHES.filter((s) => s.materialType === selectedItem.finishMaterial),
                        ...(project.rateCard.customFinishes || []).filter(
                          (cf) => cf.materialType === selectedItem.finishMaterial,
                        ),
                      ].map((sw) => {
                        const active = selectedItem.finishSwatchId === sw.id;
                        return (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() =>
                              updateItem(selectedItem.id, (it) => ({ ...it, finishSwatchId: sw.id }))
                            }
                            className={`flex items-center gap-2 p-1.5 rounded-md border text-left transition-colors ${
                              active
                                ? 'bg-amber-50 border-amber-500'
                                : 'bg-[#FAF9F6] border-zinc-200 hover:border-zinc-300'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded border border-zinc-300 shrink-0"
                              style={{ backgroundColor: sw.color }}
                            />
                            <span className="text-[11px] font-medium text-zinc-800 truncate">{sw.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Hardware Range Selector */}
                <div className="space-y-2 pb-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-900">Hardware Range</label>
                    <div className="flex items-center gap-1 bg-zinc-100 p-0.5 rounded-md">
                      {(
                        [
                          { id: 'brand', label: 'By Brand' },
                          { id: 'segment', label: 'By Segment' },
                        ] as const
                      ).map((hm) => (
                        <button
                          key={hm.id}
                          type="button"
                          onClick={() =>
                            updateItem(selectedItem.id, (it) => ({ ...it, hardwareMode: hm.id }))
                          }
                          className={`px-2 py-0.5 text-[11px] font-medium rounded ${
                            selectedItem.hardwareMode === hm.id
                              ? 'bg-white text-zinc-950 shadow-xs'
                              : 'text-zinc-600'
                          }`}
                        >
                          {hm.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedItem.hardwareMode === 'brand' ? (
                    <div className="space-y-1.5">
                      <select
                        value={selectedItem.hardwareBrand}
                        onChange={(e) =>
                          updateItem(selectedItem.id, (it) => ({
                            ...it,
                            hardwareBrand: e.target.value as HardwareBrand,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md text-zinc-900"
                      >
                        {HARDWARE_BRANDS.filter((b) => b.id !== 'custom').map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label} — {b.tagline}
                          </option>
                        ))}
                        {(project.rateCard.customHardwareBrands || []).map((cb) => (
                          <option key={cb.id} value={cb.id}>
                            {cb.label} — {cb.tagline}
                          </option>
                        ))}
                        <option value="custom">Custom / Local — Specify custom hardware package</option>
                      </select>
                      {selectedItem.hardwareBrand === 'custom' && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Brand / Package Name"
                            value={selectedItem.customHardwareName || ''}
                            onChange={(e) =>
                              updateItem(selectedItem.id, (it) => ({
                                ...it,
                                customHardwareName: e.target.value,
                              }))
                            }
                            className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md"
                          />
                          <input
                            type="number"
                            placeholder="Hardware Cost"
                            value={selectedItem.customHardwareCost ?? 3000}
                            onChange={(e) =>
                              updateItem(selectedItem.id, (it) => ({
                                ...it,
                                customHardwareCost: Math.max(0, Number(e.target.value) || 0),
                              }))
                            }
                            className="px-2.5 py-1.5 text-xs font-mono bg-[#FAF9F6] border border-zinc-200 rounded-md"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <select
                      value={selectedItem.hardwareSegment}
                      onChange={(e) =>
                        updateItem(selectedItem.id, (it) => ({
                          ...it,
                          hardwareSegment: e.target.value as HardwareSegment,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-md text-zinc-900"
                    >
                      {HARDWARE_SEGMENTS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label} — {s.tagline}
                        </option>
                      ))}
                      {(project.rateCard.customHardwareSegments || []).map((cs) => (
                        <option key={cs.id} value={cs.id}>
                          {cs.label} — {cs.tagline}
                        </option>
                      ))}
                    </select>
                  )}

                  {(project.rateCard.customAddons || []).length > 0 && (
                    <div className="pt-2 space-y-1.5">
                      <span className="block text-[11px] font-semibold text-zinc-700">Custom Add-Ons</span>
                      {(project.rateCard.customAddons || []).map((addon) => {
                        const checked = (selectedItem.options.selectedAddonIds || []).includes(addon.id);
                        return (
                          <label
                            key={addon.id}
                            className="flex items-center justify-between text-xs text-zinc-800 bg-[#FAF9F6] border border-zinc-200 rounded-md px-2.5 py-1.5 cursor-pointer"
                          >
                            <span className="truncate pr-2">{addon.label}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-[11px] text-zinc-500">
                                +{formatMoney(addon.cost, project.currencySymbol)}
                              </span>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const prevIds = selectedItem.options.selectedAddonIds || [];
                                  const nextIds = e.target.checked
                                    ? [...prevIds, addon.id]
                                    : prevIds.filter((id) => id !== addon.id);
                                  updateItem(selectedItem.id, (it) => ({
                                    ...it,
                                    options: { ...it.options, selectedAddonIds: nextIds },
                                  }));
                                }}
                                className="accent-amber-700 w-3.5 h-3.5"
                              />
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </aside>

        {/* CENTER 3D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Viewport3D
            ref={viewportRef}
            rooms={project.rooms}
            activeRoomId={activeRoom?.id || ''}
            items={project.items}
            selectedItemId={selectedItemId}
            customFinishes={project.rateCard.customFinishes}
            onSelectItem={onSelectItem}
            onSelectRoom={onSelectRoom}
            onMoveItem={handleMoveItem}
          />
        </main>

        {/* RIGHT PANEL: Live Estimate Field */}
        {showLiveDrawer && (
          <aside className="w-[330px] xl:w-[350px] bg-white border-l border-zinc-200 flex flex-col min-h-0 shrink-0">
            <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-semibold text-zinc-950">Live Estimate</h2>
                <p className="text-[11px] text-zinc-500">
                  {summary.totalUnits} units · {summary.totalSqFt} sq.ft total
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenFullEstimate}
                className="text-xs font-medium text-amber-800 hover:text-amber-950 underline underline-offset-2"
              >
                Full Sheet
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {project.items.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-xs font-medium text-zinc-700">Estimate is empty</p>
                  <p className="text-[11px] text-zinc-500 mt-1">
                    Add furniture components from the left panel to see live item-wise pricing.
                  </p>
                </div>
              ) : (
                project.rooms.map((rm) => {
                  const rItems = project.items.filter((i) => i.roomId === rm.id);
                  if (rItems.length === 0) return null;
                  return (
                    <div key={rm.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold text-zinc-800 pb-1 border-b border-zinc-100">
                        <span>{rm.name}</span>
                        <span className="font-mono tabular-nums">
                          {formatMoney(summary.roomSubtotals[rm.id] || 0, project.currencySymbol)}
                        </span>
                      </div>
                      {rItems.map((it) => {
                        const bd = summary.itemBreakdowns[it.id];
                        if (!bd) return null;
                        return (
                          <button
                            key={it.id}
                            type="button"
                            onClick={() => {
                              onSelectRoom(rm.id);
                              onSelectItem(it.id);
                            }}
                            className={`w-full text-left p-2 rounded-lg border transition-colors ${
                              it.id === selectedItemId
                                ? 'bg-amber-50/70 border-amber-300'
                                : 'bg-[#FAF9F6] border-zinc-200 hover:border-zinc-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-medium text-zinc-900 truncate">
                                {it.name} {it.quantity > 1 ? `×${it.quantity}` : ''}
                              </span>
                              <span className="text-xs font-mono font-semibold text-zinc-900 tabular-nums shrink-0">
                                {formatMoney(bd.lineTotal, project.currencySymbol)}
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-500 mt-0.5 truncate">
                              {bd.effectiveSqFt} sf · {bd.finishLabel} · {bd.hardwareLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>

            {/* Live Discount & Commercial Totals */}
            <div className="p-4 border-t border-zinc-200 bg-[#FAF9F6] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between text-xs text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono font-medium text-zinc-900 tabular-nums">
                  {formatMoney(summary.subtotal, project.currencySymbol)}
                </span>
              </div>

              {/* Discount Selector */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-zinc-200/70 p-0.5 rounded-md">
                  {(
                    [
                      { id: 'percentage', label: 'Disc %' },
                      { id: 'amount', label: `Disc ${project.currencySymbol}` },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({ ...prev, discountType: d.id as DiscountType }))
                      }
                      className={`px-2 py-0.5 text-[11px] font-medium rounded ${
                        project.discountType === d.id ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={0}
                  max={project.discountType === 'percentage' ? 100 : summary.subtotal}
                  value={project.discountValue}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      discountValue: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-24 px-2 py-1 text-xs font-mono text-right tabular-nums bg-white border border-zinc-300 rounded-md"
                />
              </div>

              {summary.discountAmount > 0 && (
                <div className="flex items-center justify-between text-xs text-amber-800">
                  <span>Discount Applied</span>
                  <span className="font-mono tabular-nums">
                    - {formatMoney(summary.discountAmount, project.currencySymbol)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-zinc-600">
                <div className="flex items-center gap-1.5">
                  <span>GST / Tax</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={project.taxPercent}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({
                        ...prev,
                        taxPercent: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-12 px-1.5 py-0.5 text-[11px] font-mono text-center bg-white border border-zinc-300 rounded"
                  />
                  <span>%</span>
                </div>
                <span className="font-mono tabular-nums">
                  {formatMoney(summary.taxAmount, project.currencySymbol)}
                </span>
              </div>

              <div className="pt-2 border-t border-zinc-300 flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-zinc-950">Grand Total</span>
                <span className="font-mono text-base font-bold text-zinc-950 tabular-nums">
                  {formatMoney(summary.grandTotal, project.currencySymbol)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onDownloadPdf}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF Quote</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-900 hover:bg-zinc-50 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
