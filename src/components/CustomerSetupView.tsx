import React from 'react';
import {
  ArrowRight,
  Building2,
  FolderOpen,
  MapPin,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { FLOOR_PLAN_TEMPLATES, buildRoomsFromTemplate, createId } from '../data/catalog';
import { EstimateProject, FloorPlanType, RoomConfig } from '../types/furniture';
import { formatMoney } from '../utils/pricing';
import { PWAInstallButton } from './PWAInstallButton';

interface CustomerSetupViewProps {
  project: EstimateProject;
  savedProjects: EstimateProject[];
  onUpdateProject: (updater: (prev: EstimateProject) => EstimateProject) => void;
  onSelectFloorPlan: (planType: FloorPlanType) => void;
  onLoadProject: (projId: string) => void;
  onDeleteSavedProject: (projId: string) => void;
  onCreateNewProject: () => void;
  onLoadSample3BHK: () => void;
  onProceedToStudio: () => void;
}

const PLAN_OPTIONS: FloorPlanType[] = ['2bhk', '3bhk', '4bhk', 'custom'];

export const CustomerSetupView: React.FC<CustomerSetupViewProps> = ({
  project,
  savedProjects,
  onUpdateProject,
  onSelectFloorPlan,
  onLoadProject,
  onDeleteSavedProject,
  onCreateNewProject,
  onLoadSample3BHK,
  onProceedToStudio,
}) => {
  const { customer, floorPlanType, rooms } = project;

  const updateCustomer = (field: keyof typeof customer, value: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      customer: {
        ...prev.customer,
        [field]: value,
      },
    }));
  };

  const handleAddCustomRoom = () => {
    onUpdateProject((prev) => {
      const idx = prev.rooms.length + 1;
      const col = (idx - 1) % 3;
      const row = Math.floor((idx - 1) / 3);
      const newRoom: RoomConfig = {
        id: createId('room'),
        name: `Custom Room ${idx}`,
        type: 'custom',
        widthFt: 13,
        depthFt: 12,
        heightFt: 10,
        floorPlanOffset: { x: col * 16, z: row * 15 },
        wallTint: '#ECE9E1',
      };
      return {
        ...prev,
        rooms: [...prev.rooms, newRoom],
      };
    });
  };

  const handleUpdateRoom = (roomId: string, patch: Partial<RoomConfig>) => {
    onUpdateProject((prev) => ({
      ...prev,
      rooms: prev.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    }));
  };

  const handleRemoveRoom = (roomId: string) => {
    if (rooms.length <= 1) return;
    onUpdateProject((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== roomId),
      items: prev.items.filter((i) => i.roomId !== roomId),
    }));
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-medium text-amber-800 tracking-wide">Step 01 · Client Intake &amp; Floor Plan</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-950 mt-1">
            Customer Profile &amp; Residence Configuration
          </h1>
          <p className="text-sm text-zinc-600 mt-1 max-w-2xl">
            Enter customer and site details, choose a 2 BHK, 3 BHK, 4 BHK, or custom layout, then launch the 3D room studio with live modular pricing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onLoadSample3BHK}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>Load Sample 3BHK</span>
          </button>
          <button
            type="button"
            onClick={onCreateNewProject}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Estimate</span>
          </button>
          <PWAInstallButton />
          <button
            type="button"
            onClick={onProceedToStudio}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open 3D Drawing Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8 items-start">
        {/* Left 8 Columns: Floor Plan + Customer Details */}
        <div className="lg:col-span-8 space-y-8">
          {/* Floor Plan Size Selector */}
          <section className="bg-white border border-zinc-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950">01. Select Floor Plan Size</h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Rooms are pre-configured in 3D space. You can customize dimensions or add rooms below.
                </p>
              </div>
              <span className="text-xs font-mono text-zinc-600 tabular-nums">
                {rooms.length} {rooms.length === 1 ? 'Room' : 'Rooms'} Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {PLAN_OPTIONS.map((type) => {
                const tpl = FLOOR_PLAN_TEMPLATES[type];
                const active = floorPlanType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onSelectFloorPlan(type)}
                    className={`text-left p-4 rounded-xl border transition-all ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900 shadow-sm'
                        : 'bg-[#FAF9F6] text-zinc-900 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-semibold">
                        {type === 'custom' ? 'Customize' : type.toUpperCase()}
                      </span>
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          active ? 'text-amber-300' : 'text-zinc-500'
                        }`}
                      >
                        {type === 'custom' ? 'Flexible' : `${tpl.rooms.length} Rooms`}
                      </span>
                    </div>
                    <p className={`text-xs mt-1.5 leading-relaxed ${active ? 'text-zinc-300' : 'text-zinc-600'}`}>
                      {tpl.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Room Dimension & Name Customizer */}
            <div className="mt-6 pt-5 border-t border-zinc-200">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-zinc-900">Room Layout &amp; Dimensions (ft)</h3>
                <button
                  type="button"
                  onClick={handleAddCustomRoom}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 hover:bg-zinc-200 text-zinc-900 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Room</span>
                </button>
              </div>

              <div className="space-y-2">
                {rooms.map((room, idx) => (
                  <div
                    key={room.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center bg-[#FAF9F6] border border-zinc-200 rounded-lg px-3 py-2.5"
                  >
                    <div className="sm:col-span-5 flex items-center gap-2">
                      <span className="text-xs font-mono text-zinc-400 w-5">{String(idx + 1).padStart(2, '0')}</span>
                      <input
                        type="text"
                        value={room.name}
                        onChange={(e) => handleUpdateRoom(room.id, { name: e.target.value })}
                        className="w-full bg-white border border-zinc-200 rounded-md px-2.5 py-1.5 text-sm text-zinc-900 focus:outline-none focus:border-zinc-900"
                        placeholder="Room Name"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <span className="text-[11px] text-zinc-500">W</span>
                      <input
                        type="number"
                        min={6}
                        max={40}
                        step={0.5}
                        value={room.widthFt}
                        onChange={(e) => handleUpdateRoom(room.id, { widthFt: Math.max(6, Number(e.target.value) || 10) })}
                        className="w-full bg-white border border-zinc-200 rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <span className="text-[11px] text-zinc-500">D</span>
                      <input
                        type="number"
                        min={6}
                        max={40}
                        step={0.5}
                        value={room.depthFt}
                        onChange={(e) => handleUpdateRoom(room.id, { depthFt: Math.max(6, Number(e.target.value) || 10) })}
                        className="w-full bg-white border border-zinc-200 rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <span className="text-[11px] text-zinc-500">H</span>
                      <input
                        type="number"
                        min={7}
                        max={16}
                        step={0.5}
                        value={room.heightFt}
                        onChange={(e) => handleUpdateRoom(room.id, { heightFt: Math.max(7, Number(e.target.value) || 10) })}
                        className="w-full bg-white border border-zinc-200 rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-zinc-900 focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={rooms.length <= 1}
                        onClick={() => handleRemoveRoom(room.id)}
                        title="Remove Room"
                        className="p-1.5 text-zinc-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Customer & Site Details Form */}
          <section className="bg-white border border-zinc-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-zinc-950">02. Customer &amp; Site Information</h2>
                <p className="text-xs text-zinc-500 mt-0.5">Appears on live quotation sheets and exported client PDFs.</p>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-zinc-600">Currency</label>
                <select
                  value={project.currencySymbol}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      currencySymbol: e.target.value,
                    }))
                  }
                  className="bg-[#FAF9F6] border border-zinc-200 rounded-md px-2.5 py-1.5 text-xs font-medium text-zinc-900"
                >
                  <option value="₹">INR (₹)</option>
                  <option value="$">USD ($)</option>
                  <option value="€">EUR (€)</option>
                  <option value="£">GBP (£)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Customer Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customer.customerName}
                    onChange={(e) => updateCustomer('customerName', e.target.value)}
                    placeholder="e.g. Aarav Mehta"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Contact Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customer.contactNumber}
                    onChange={(e) => updateCustomer('contactNumber', e.target.value)}
                    placeholder="e.g. +91 98250 41290"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Site / Project Name</label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customer.siteName}
                    onChange={(e) => updateCustomer('siteName', e.target.value)}
                    placeholder="e.g. Skyview Tower B — Apt 402"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Site Location / City</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customer.siteLocation}
                    onChange={(e) => updateCustomer('siteLocation', e.target.value)}
                    placeholder="e.g. Prahlad Nagar, Ahmedabad"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Billing / Residence Address</label>
                <input
                  type="text"
                  value={customer.address}
                  onChange={(e) => updateCustomer('address', e.target.value)}
                  placeholder="Street address, apartment wing, postal code"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Customer Email</label>
                <input
                  type="email"
                  value={customer.email}
                  onChange={(e) => updateCustomer('email', e.target.value)}
                  placeholder="client@domain.com"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Sales Consultant</label>
                <input
                  type="text"
                  value={customer.salespersonName}
                  onChange={(e) => updateCustomer('salespersonName', e.target.value)}
                  placeholder="e.g. Rohan Desai"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Estimate Reference #</label>
                <input
                  type="text"
                  value={customer.estimateNumber}
                  onChange={(e) => updateCustomer('estimateNumber', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Estimate Date</label>
                <input
                  type="date"
                  value={customer.estimateDate}
                  onChange={(e) => updateCustomer('estimateDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">Estimate Notes &amp; Delivery Terms</label>
                <textarea
                  rows={2}
                  value={customer.notes}
                  onChange={(e) => updateCustomer('notes', e.target.value)}
                  placeholder="Factory dispatch timeline, payment milestones, site measurement notes..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900 focus:bg-white"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Saved Customer Projects */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-zinc-950 flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-amber-700" />
                <span>Saved Customer Estimates</span>
              </h2>
              <span className="text-xs font-mono text-zinc-500 tabular-nums">{savedProjects.length}</span>
            </div>

            {savedProjects.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">
                Your saved customer profiles and 3D estimates appear here automatically as you work.
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {savedProjects.map((sp) => {
                  const isCurrent = sp.id === project.id;
                  return (
                    <div
                      key={sp.id}
                      className={`p-3 rounded-lg border transition-colors ${
                        isCurrent
                          ? 'bg-amber-50/70 border-amber-300'
                          : 'bg-[#FAF9F6] border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onLoadProject(sp.id)}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-sm font-semibold text-zinc-900 truncate">
                            {sp.customer.customerName || 'Untitled Client'}
                          </div>
                          <div className="text-xs text-zinc-500 truncate mt-0.5">
                            {sp.floorPlanType.toUpperCase()} · {sp.customer.siteName || 'No site name'} · {sp.items.length} items
                          </div>
                        </button>
                        {savedProjects.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteSavedProject(sp.id)}
                            title="Delete saved estimate"
                            className="p-1 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-zinc-900 text-white rounded-xl p-5">
            <h3 className="font-display text-base font-semibold">Ready for Room Drawing</h3>
            <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
              Your {floorPlanType === 'custom' ? 'Custom' : floorPlanType.toUpperCase()} plan has{' '}
              <span className="font-mono text-white">{rooms.length}</span> rooms configured. Next, add wardrobes, beds, TV units, study tables, and customize every millimeter &amp; material live in 3D.
            </p>
            <button
              type="button"
              onClick={onProceedToStudio}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white transition-colors"
            >
              <span>Start 3D Room Drawing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
