import React, { useState } from 'react';
import { ArrowLeft, Download, Edit3, Search, Share2, Trash2 } from 'lucide-react';
import { DiscountType, EstimateProject, ProjectEstimateSummary } from '../types/furniture';
import { formatMoney } from '../utils/pricing';
import { formatDimensionsTriple } from '../utils/units';

interface LiveEstimateViewProps {
  project: EstimateProject;
  summary: ProjectEstimateSummary;
  onUpdateProject: (updater: (prev: EstimateProject) => EstimateProject) => void;
  onEditItemInStudio: (roomId: string, itemId: string) => void;
  onBackToStudio: () => void;
  onDownloadPdf: () => void;
  onOpenShare: () => void;
}

export const LiveEstimateView: React.FC<LiveEstimateViewProps> = ({
  project,
  summary,
  onUpdateProject,
  onEditItemInStudio,
  onBackToStudio,
  onDownloadPdf,
  onOpenShare,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roomFilter, setRoomFilter] = useState<string>('all');

  const query = searchQuery.trim().toLowerCase();

  const filteredRooms = project.rooms.filter((rm) => roomFilter === 'all' || rm.id === roomFilter);

  const handleQtyChange = (itemId: string, qty: number) => {
    onUpdateProject((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === itemId ? { ...it, quantity: Math.max(1, qty) } : it)),
    }));
  };

  const handleRemoveItem = (itemId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== itemId),
    }));
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <p className="text-xs font-medium text-amber-800 tracking-wide">
            Part 02 · Live Commercial Quotation
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-950 mt-1">
            Itemized Estimate &amp; Billing Summary
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600 mt-1.5">
            <span>{project.customer.customerName || 'Valued Client'}</span>
            <span aria-hidden="true">·</span>
            <span>{project.customer.siteName || 'Residence Site'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{project.customer.estimateNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              {project.floorPlanType === 'custom' ? 'Custom Plan' : project.floorPlanType.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to 3D Drawing</span>
          </button>
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Estimate</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PDF Quote</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <div className="text-xs text-zinc-500">Total Modular Area</div>
          <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
            {summary.totalSqFt} <span className="text-sm font-normal text-zinc-500">sq.ft</span>
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <div className="text-xs text-zinc-500">Total Components</div>
          <div className="font-mono text-2xl font-semibold text-zinc-950 tabular-nums mt-1">
            {summary.totalUnits} <span className="text-sm font-normal text-zinc-500">units</span>
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4">
          <div className="text-xs text-zinc-500">Discount Offered</div>
          <div className="font-mono text-2xl font-semibold text-amber-800 tabular-nums mt-1">
            {formatMoney(summary.discountAmount, project.currencySymbol)}
          </div>
        </div>
        <div className="bg-zinc-900 text-white rounded-xl p-4">
          <div className="text-xs text-zinc-400">Net Payable (Incl. GST)</div>
          <div className="font-mono text-2xl font-semibold tabular-nums mt-1">
            {formatMoney(summary.grandTotal, project.currencySymbol)}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-zinc-200/60 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setRoomFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              roomFilter === 'all' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            All Rooms
          </button>
          {project.rooms.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => setRoomFilter(rm.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                roomFilter === rm.id ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {rm.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter furniture or finish..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
          />
        </div>
      </div>

      {/* Room-by-Room Itemized Valuation Table */}
      {project.items.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-900">No Furniture Items Added Yet</h2>
          <p className="text-sm text-zinc-500 mt-1 max-w-md mx-auto">
            Head into the 3D Room Studio to add wardrobes, beds, TV units, study tables, and configure materials.
          </p>
          <button
            type="button"
            onClick={onBackToStudio}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800"
          >
            <span>Add Furniture in 3D Studio</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredRooms.map((room) => {
            const roomItems = project.items.filter((it) => {
              if (it.roomId !== room.id) return false;
              if (!query) return true;
              const bd = summary.itemBreakdowns[it.id];
              return (
                it.name.toLowerCase().includes(query) ||
                bd?.coreLabel.toLowerCase().includes(query) ||
                bd?.finishLabel.toLowerCase().includes(query) ||
                bd?.hardwareLabel.toLowerCase().includes(query)
              );
            });
            if (roomItems.length === 0) return null;

            return (
              <section key={room.id} className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 bg-[#FAF9F6] border-b border-zinc-200 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-sm font-semibold text-zinc-950">{room.name}</h2>
                    <span className="text-xs font-mono text-zinc-500">
                      {room.widthFt} ft × {room.depthFt} ft
                    </span>
                  </div>
                  <div className="text-xs font-mono font-semibold text-zinc-950 tabular-nums">
                    Room Total: {formatMoney(summary.roomSubtotals[room.id] || 0, project.currencySymbol)}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-[11px] font-medium text-zinc-500">
                        <th className="py-2.5 px-4">Item &amp; Dimensions</th>
                        <th className="py-2.5 px-4">Core &amp; Finish</th>
                        <th className="py-2.5 px-4">Hardware</th>
                        <th className="py-2.5 px-4 text-right">Area (sf)</th>
                        <th className="py-2.5 px-4 text-right">Core + Finish</th>
                        <th className="py-2.5 px-4 text-right">Hardware/Acc</th>
                        <th className="py-2.5 px-4 text-center">Qty</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                        <th className="py-2.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-xs">
                      {roomItems.map((it) => {
                        const bd = summary.itemBreakdowns[it.id];
                        if (!bd) return null;
                        return (
                          <tr key={it.id} className="hover:bg-[#FAF9F6]/70">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-zinc-900">{it.name}</div>
                              <div className="font-mono text-[11px] text-zinc-500 tabular-nums mt-0.5">
                                {formatDimensionsTriple(it.height, it.width, it.depth)}
                                {it.options.hasLoft ? ' · +Loft' : ''}
                                {it.options.doorType === 'sliding' ? ' · Sliding' : ''}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-zinc-900">{bd.coreLabel}</div>
                              <div className="text-[11px] text-zinc-500 mt-0.5">{bd.finishLabel}</div>
                            </td>
                            <td className="py-3 px-4 text-zinc-700">{bd.hardwareLabel}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700">
                              {bd.effectiveSqFt.toFixed(1)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700">
                              {formatMoney(bd.coreCost + bd.finishCost, project.currencySymbol)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-700">
                              {formatMoney(bd.hardwareCost + bd.accessoryCost, project.currencySymbol)}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <input
                                type="number"
                                min={1}
                                max={20}
                                value={it.quantity}
                                onChange={(e) => handleQtyChange(it.id, parseInt(e.target.value, 10) || 1)}
                                className="w-12 px-1.5 py-1 text-center font-mono tabular-nums bg-[#FAF9F6] border border-zinc-200 rounded"
                              />
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-zinc-950">
                              {formatMoney(bd.lineTotal, project.currencySymbol)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onEditItemInStudio(room.id, it.id)}
                                  title="Edit in 3D Studio"
                                  className="p-1.5 rounded text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveItem(it.id)}
                                  title="Remove item"
                                  className="p-1.5 rounded text-zinc-500 hover:text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Commercial Discount & Grand Total Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-zinc-950">Estimate Notes &amp; Client Terms</h3>
          <textarea
            rows={3}
            value={project.customer.notes}
            onChange={(e) =>
              onUpdateProject((prev) => ({
                ...prev,
                customer: { ...prev.customer, notes: e.target.value },
              }))
            }
            placeholder="Add payment terms, warranty details, or site delivery notes..."
            className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-zinc-200 rounded-lg focus:outline-none focus:border-zinc-900"
          />
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-sm text-zinc-700">
            <span>Gross Subtotal</span>
            <span className="font-mono font-semibold text-zinc-950 tabular-nums">
              {formatMoney(summary.subtotal, project.currencySymbol)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-1.5 bg-zinc-100 p-1 rounded-lg">
              {(
                [
                  { id: 'percentage', label: 'Discount %' },
                  { id: 'amount', label: `Flat ${project.currencySymbol}` },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() =>
                    onUpdateProject((prev) => ({ ...prev, discountType: d.id as DiscountType }))
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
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
              className="w-28 px-3 py-1.5 text-sm font-mono text-right tabular-nums bg-[#FAF9F6] border border-zinc-300 rounded-lg"
            />
          </div>

          {summary.discountAmount > 0 && (
            <div className="flex items-center justify-between text-xs text-amber-800">
              <span>Discount Deduction</span>
              <span className="font-mono tabular-nums">
                - {formatMoney(summary.discountAmount, project.currencySymbol)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-sm text-zinc-700">
            <div className="flex items-center gap-2">
              <span>GST / Tax Rate (%)</span>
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
                className="w-16 px-2 py-1 text-xs font-mono text-center bg-[#FAF9F6] border border-zinc-300 rounded-md"
              />
            </div>
            <span className="font-mono tabular-nums">
              {formatMoney(summary.taxAmount, project.currencySymbol)}
            </span>
          </div>

          <div className="pt-3 border-t border-zinc-200 flex items-center justify-between">
            <span className="font-display text-base font-semibold text-zinc-950">Grand Total</span>
            <span className="font-mono text-xl font-bold text-zinc-950 tabular-nums">
              {formatMoney(summary.grandTotal, project.currencySymbol)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
