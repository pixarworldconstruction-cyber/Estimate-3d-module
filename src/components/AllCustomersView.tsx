import React, { useMemo, useState } from 'react';
import {
  Box,
  Cloud,
  CloudOff,
  Download,
  FileText,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { EstimateProject, FloorPlanType } from '../types/furniture';
import { calculateProjectSummary, formatMoney } from '../utils/pricing';
import { toFeet } from '../utils/units';
import { getFirebaseProjectId } from '../lib/firebase';
import { PWAInstallButton } from './PWAInstallButton';

interface AllCustomersViewProps {
  projects: EstimateProject[];
  activeProjectId: string;
  firebaseUser: User | null;
  cloudStatus: 'local' | 'syncing' | 'synced' | 'error';
  cloudError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncAllToCloud: () => void;
  onOpenDrawing: (projId: string) => void;
  onOpenEstimate: (projId: string) => void;
  onOpenSetup: (projId: string) => void;
  onDownloadProjectPdf: (proj: EstimateProject) => void;
  onDeleteProject: (projId: string) => void;
  onCreateNewProject: () => void;
}

const FloorPlanDrawingPreview: React.FC<{ project: EstimateProject }> = ({ project }) => {
  const { rooms, items } = project;
  if (rooms.length === 0) {
    return (
      <div className="h-36 bg-[#F2F0EA] rounded-lg border border-zinc-200 flex items-center justify-center text-xs text-zinc-500">
        No rooms configured
      </div>
    );
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const r of rooms) {
    const ox = r.floorPlanOffset?.x || 0;
    const oz = r.floorPlanOffset?.z || 0;
    minX = Math.min(minX, ox - r.widthFt / 2);
    maxX = Math.max(maxX, ox + r.widthFt / 2);
    minZ = Math.min(minZ, oz - r.depthFt / 2);
    maxZ = Math.max(maxZ, oz + r.depthFt / 2);
  }

  const pad = 2;
  const vbX = minX - pad;
  const vbY = minZ - pad;
  const vbW = Math.max(10, maxX - minX + pad * 2);
  const vbH = Math.max(10, maxZ - minZ + pad * 2);

  return (
    <div className="h-36 bg-[#F2F0EA] rounded-lg border border-zinc-200 overflow-hidden relative">
      <svg
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        className="w-full h-full"
        preserveAspectRatio="xMidYMid meet"
      >
        {rooms.map((rm) => {
          const rx = (rm.floorPlanOffset?.x || 0) - rm.widthFt / 2;
          const rz = (rm.floorPlanOffset?.z || 0) - rm.depthFt / 2;
          const roomItems = items.filter((it) => it.roomId === rm.id);
          return (
            <g key={rm.id}>
              <rect
                x={rx}
                y={rz}
                width={rm.widthFt}
                height={rm.depthFt}
                fill="#FFFFFF"
                stroke="#3F3F46"
                strokeWidth={0.28}
              />
              <text
                x={rx + 0.6}
                y={rz + 1.4}
                fontSize={Math.max(0.95, Math.min(1.4, vbW * 0.028))}
                fill="#71717A"
                fontFamily="DM Sans, sans-serif"
              >
                {rm.name}
              </text>
              {roomItems.map((it) => {
                const wFt = Math.max(0.8, toFeet(it.width));
                const dFt = Math.max(0.8, toFeet(it.depth));
                const cx = (rm.floorPlanOffset?.x || 0) + (it.position?.x || 0);
                const cz = (rm.floorPlanOffset?.z || 0) + (it.position?.z || 0);
                return (
                  <g
                    key={it.id}
                    transform={`translate(${cx}, ${cz}) rotate(${it.rotationDeg || 0})`}
                  >
                    <rect
                      x={-wFt / 2}
                      y={-dFt / 2}
                      width={wFt}
                      height={dFt}
                      fill="#B45309"
                      fillOpacity={0.22}
                      stroke="#B45309"
                      strokeWidth={0.2}
                      rx={0.15}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="absolute bottom-1.5 right-2 text-[10px] font-mono text-zinc-600 bg-white/90 px-1.5 py-0.5 rounded border border-zinc-200">
        {rooms.length} Rooms · {items.length} Units
      </div>
    </div>
  );
};

export const AllCustomersView: React.FC<AllCustomersViewProps> = ({
  projects,
  activeProjectId,
  firebaseUser,
  cloudStatus,
  cloudError,
  onSignIn,
  onSignOut,
  onSyncAllToCloud,
  onOpenDrawing,
  onOpenEstimate,
  onOpenSetup,
  onDownloadProjectPdf,
  onDeleteProject,
  onCreateNewProject,
}) => {
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | FloorPlanType>('all');

  const summaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof calculateProjectSummary>>();
    for (const p of projects) {
      map.set(p.id, calculateProjectSummary(p));
    }
    return map;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (planFilter !== 'all' && p.floorPlanType !== planFilter) return false;
      if (!q) return true;
      return (
        (p.customer.customerName || '').toLowerCase().includes(q) ||
        (p.customer.contactNumber || '').toLowerCase().includes(q) ||
        (p.customer.siteName || '').toLowerCase().includes(q) ||
        (p.customer.siteLocation || '').toLowerCase().includes(q) ||
        (p.customer.estimateNumber || '').toLowerCase().includes(q)
      );
    });
  }, [projects, search, planFilter]);

  const totalPipeline = useMemo(
    () =>
      projects.reduce((acc, p) => acc + (summaries.get(p.id)?.grandTotal || 0), 0),
    [projects, summaries],
  );
  const totalComponents = useMemo(
    () => projects.reduce((acc, p) => acc + (summaries.get(p.id)?.totalUnits || 0), 0),
    [projects, summaries],
  );
  const totalSqFt = useMemo(
    () => projects.reduce((acc, p) => acc + (summaries.get(p.id)?.totalSqFt || 0), 0),
    [projects, summaries],
  );

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-medium text-amber-800 tracking-wide">
            Workspace Directory · Customers, Estimates &amp; 3D Drawings
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-950 mt-1">
            All Customers &amp; Project Drawings
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            View every client profile, floor plan drawing layout, and commercial estimate in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {firebaseUser ? (
            <>
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs bg-white border border-zinc-200 text-zinc-700">
                <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span className="max-w-[160px] truncate">{firebaseUser.email || firebaseUser.displayName}</span>
              </div>
              <button
                type="button"
                onClick={onSyncAllToCloud}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync to Cloud</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-50 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 text-amber-700" />
              <span>Sign in with Google (Cloud Sync)</span>
            </button>
          )}

          <PWAInstallButton />

          <button
            type="button"
            onClick={onCreateNewProject}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Customer Estimate</span>
          </button>
        </div>
      </div>

      {/* Cloud Sync Status Strip */}
      <div className="bg-white border border-zinc-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-zinc-700">
          {firebaseUser && cloudStatus !== 'error' ? (
            <Cloud className="w-4 h-4 text-emerald-700" />
          ) : (
            <CloudOff className="w-4 h-4 text-zinc-500" />
          )}
          <span>
            {firebaseUser
              ? cloudStatus === 'syncing'
                ? `Syncing projects with Firebase (${getFirebaseProjectId()})...`
                : cloudStatus === 'error'
                  ? `Cloud sync unavailable (${cloudError || 'check Firestore rules'}); saved locally in browser.`
                  : `Cloud Sync Active · Project ${getFirebaseProjectId()}`
              : `Local Browser Storage Active · Sign in with Google to sync estimates across devices via Firebase (${getFirebaseProjectId()}).`}
          </span>
        </div>
        <span className="font-mono text-zinc-500 tabular-nums">
          {filteredProjects.length} of {projects.length} estimates shown
        </span>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <div className="text-xs text-zinc-500">Total Customer Projects</div>
          <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
            {projects.length}
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <div className="text-xs text-zinc-500">Total Furniture Units</div>
          <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
            {totalComponents}
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <div className="text-xs text-zinc-500">Combined Modular Area</div>
          <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
            {totalSqFt.toFixed(1)} <span className="text-sm font-normal text-zinc-500">sq.ft</span>
          </div>
        </div>
        <div className="bg-zinc-900 text-white rounded-xl p-4">
          <div className="text-xs text-zinc-400">Combined Estimate Value</div>
          <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
            {formatMoney(totalPipeline, projects[0]?.currencySymbol || '₹')}
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-zinc-200/60 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All Plans' },
              { id: '2bhk', label: '2 BHK' },
              { id: '3bhk', label: '3 BHK' },
              { id: '4bhk', label: '4 BHK' },
              { id: 'custom', label: 'Custom Plan' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPlanFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                planFilter === f.id ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, site, or ref..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
          />
        </div>
      </div>

      {/* Customer Cards Grid */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-900">No Matching Customer Estimates</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Adjust your search filter or create a new customer estimate.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProjects.map((proj) => {
            const sum = summaries.get(proj.id);
            const isCurrent = proj.id === activeProjectId;
            return (
              <article
                key={proj.id}
                className={`bg-white rounded-xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isCurrent ? 'border-amber-500 ring-1 ring-amber-400/50' : 'border-zinc-200'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Meta */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono">
                        <span>{proj.customer.estimateNumber || 'EST'}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {proj.floorPlanType === 'custom'
                            ? 'Custom Plan'
                            : proj.floorPlanType.toUpperCase()}
                        </span>
                        {isCurrent && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-800 font-semibold font-sans">Active</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-zinc-950 truncate mt-0.5">
                        {proj.customer.customerName || 'Untitled Customer'}
                      </h2>
                    </div>

                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Delete customer estimate"
                        className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md hover:bg-red-50 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Customer Contact & Site */}
                  <div className="space-y-1 text-xs text-zinc-600">
                    <div className="flex items-center gap-1.5 truncate">
                      <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">{proj.customer.contactNumber || 'No contact number'}</span>
                    </div>
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span className="truncate">
                        {proj.customer.siteName || 'No site name'}
                        {proj.customer.siteLocation ? ` — ${proj.customer.siteLocation}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Architectural Floor Plan & Furniture Drawing Preview */}
                  <FloorPlanDrawingPreview project={proj} />

                  {/* Estimate Totals Row */}
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-lg p-2.5">
                    <div>
                      <div className="text-[11px] text-zinc-500">Area</div>
                      <div className="font-mono font-semibold text-zinc-900 tabular-nums">
                        {sum?.totalSqFt ?? 0} sf
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-zinc-500">Discount</div>
                      <div className="font-mono font-semibold text-amber-800 tabular-nums">
                        {formatMoney(sum?.discountAmount ?? 0, proj.currencySymbol)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-zinc-500">Grand Total</div>
                      <div className="font-mono font-bold text-zinc-950 tabular-nums">
                        {formatMoney(sum?.grandTotal ?? 0, proj.currencySymbol)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-zinc-100">
                  <button
                    type="button"
                    onClick={() => onOpenDrawing(proj.id)}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Drawing</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenEstimate(proj.id)}
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-medium bg-[#FAF9F6] border border-zinc-200 text-zinc-800 hover:bg-zinc-100 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Quote</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownloadProjectPdf(proj)}
                    title="Download PDF Estimate"
                    className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-lg text-xs font-medium bg-[#FAF9F6] border border-zinc-200 text-zinc-800 hover:bg-zinc-100 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSetup(proj.id)}
                  className="text-[11px] text-zinc-500 hover:text-zinc-900 text-left underline underline-offset-2"
                >
                  Edit Customer Profile &amp; Room Sizes
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
