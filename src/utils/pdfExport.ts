import { jsPDF } from 'jspdf';
import { EstimateProject, ProjectEstimateSummary } from '../types/furniture';
import { formatDimensionsTriple } from './units';

function pdfMoney(amount: number, currencySymbol: string): string {
  const prefix =
    currencySymbol === '₹'
      ? 'INR '
      : currencySymbol === '€'
        ? 'EUR '
        : currencySymbol === '£'
          ? 'GBP '
          : currencySymbol;
  const locale = currencySymbol === '₹' ? 'en-IN' : 'en-US';
  return `${prefix}${Math.round(amount).toLocaleString(locale)}`;
}

export function generateEstimatePdf(
  project: EstimateProject,
  summary: ProjectEstimateSummary,
  snapshotDataUrl: string | null = null,
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Banner
  doc.setFillColor(24, 24, 27);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('ModuCraft Studio', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 212, 216);
  doc.text('Modular Furniture Specification & Commercial Estimate', margin, 19);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Ref: ${project.customer.estimateNumber || 'EST-001'}`, pageWidth - margin, 11, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Date: ${project.customer.estimateDate || new Date().toISOString().slice(0, 10)}`, pageWidth - margin, 18, {
    align: 'right',
  });

  y = 34;

  // Customer & Site Details Grid
  doc.setDrawColor(226, 224, 216);
  doc.setFillColor(248, 247, 244);
  doc.roundedRect(margin, y, contentW, 34, 2, 2, 'FD');

  doc.setTextColor(24, 24, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('CLIENT & PROJECT DETAILS', margin + 4, y + 6);
  doc.text('SITE INFORMATION', margin + contentW * 0.52, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(63, 63, 70);

  const custName = project.customer.customerName || 'Valued Client';
  const contact = project.customer.contactNumber || '—';
  const email = project.customer.email || '—';
  const address = project.customer.address || '—';
  const siteName = project.customer.siteName || '—';
  const siteLoc = project.customer.siteLocation || '—';
  const planLabel = project.floorPlanType === 'custom' ? 'Custom Floor Plan' : project.floorPlanType.toUpperCase();

  doc.text(`Customer: ${custName}`, margin + 4, y + 13);
  doc.text(`Contact: ${contact}`, margin + 4, y + 19);
  doc.text(`Email: ${email}`, margin + 4, y + 25);
  doc.text(`Address: ${address.slice(0, 48)}`, margin + 4, y + 30.5);

  doc.text(`Site Name: ${siteName}`, margin + contentW * 0.52, y + 13);
  doc.text(`Location: ${siteLoc}`, margin + contentW * 0.52, y + 19);
  doc.text(`Floor Plan: ${planLabel} (${project.rooms.length} Rooms)`, margin + contentW * 0.52, y + 25);
  doc.text(`Consultant: ${project.customer.salespersonName || 'Sales Team'}`, margin + contentW * 0.52, y + 30.5);

  y += 42;

  // Optional 3D Render Snapshot
  if (snapshotDataUrl) {
    ensureSpace(64);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(24, 24, 27);
    doc.text('3D DESIGN PREVIEW', margin, y);
    y += 3;
    try {
      doc.addImage(snapshotDataUrl, 'PNG', margin, y, contentW, 56);
      doc.setDrawColor(212, 212, 216);
      doc.rect(margin, y, contentW, 56);
      y += 62;
    } catch {
      // Skip image cleanly if canvas snapshot fails
    }
  }

  // Room-by-Room BoQ Table
  for (const room of project.rooms) {
    const roomItems = project.items.filter((i) => i.roomId === room.id);
    if (roomItems.length === 0) continue;

    ensureSpace(24);
    // Room header bar
    doc.setFillColor(238, 236, 229);
    doc.rect(margin, y, contentW, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(24, 24, 27);
    doc.text(`${room.name} (${room.widthFt} ft × ${room.depthFt} ft)`, margin + 3, y + 5.2);
    doc.text(
      `Room Total: ${pdfMoney(summary.roomSubtotals[room.id] || 0, project.currencySymbol)}`,
      pageWidth - margin - 3,
      y + 5.2,
      { align: 'right' },
    );
    y += 9;

    // Column headers
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(113, 113, 122);
    doc.text('ITEM & DIMENSIONS', margin + 2, y + 3.5);
    doc.text('CORE / FINISH / HARDWARE', margin + 62, y + 3.5);
    doc.text('AREA', margin + 128, y + 3.5, { align: 'right' });
    doc.text('QTY', margin + 140, y + 3.5, { align: 'right' });
    doc.text('UNIT RATE', margin + 160, y + 3.5, { align: 'right' });
    doc.text('AMOUNT', pageWidth - margin - 2, y + 3.5, { align: 'right' });
    y += 5.5;
    doc.setDrawColor(228, 228, 231);
    doc.line(margin, y, pageWidth - margin, y);
    y += 2;

    for (const item of roomItems) {
      ensureSpace(14);
      const bd = summary.itemBreakdowns[item.id];
      if (!bd) continue;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(24, 24, 27);
      doc.text(item.name.slice(0, 32), margin + 2, y + 3.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(82, 82, 91);
      doc.text(formatDimensionsTriple(item.height, item.width, item.depth), margin + 2, y + 7.8);

      const specLine1 = `${bd.coreLabel}`.slice(0, 38);
      const specLine2 = `${bd.finishLabel} · ${bd.hardwareLabel}`.slice(0, 42);
      doc.text(specLine1, margin + 62, y + 3.5);
      doc.text(specLine2, margin + 62, y + 7.8);

      doc.setFontSize(8);
      doc.setTextColor(24, 24, 27);
      doc.text(`${bd.effectiveSqFt.toFixed(1)} sf`, margin + 128, y + 4.5, { align: 'right' });
      doc.text(`${item.quantity}`, margin + 140, y + 4.5, { align: 'right' });
      doc.text(pdfMoney(bd.unitPrice, project.currencySymbol), margin + 160, y + 4.5, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.text(pdfMoney(bd.lineTotal, project.currencySymbol), pageWidth - margin - 2, y + 4.5, { align: 'right' });

      y += 10.5;
      doc.setDrawColor(240, 240, 242);
      doc.line(margin, y, pageWidth - margin, y);
      y += 1.5;
    }

    y += 4;
  }

  // Commercial Summary Box
  ensureSpace(46);
  const sumW = 86;
  const sumX = pageWidth - margin - sumW;
  doc.setFillColor(248, 247, 244);
  doc.setDrawColor(212, 212, 216);
  doc.roundedRect(sumX, y, sumW, 38, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(63, 63, 70);
  doc.text(`Subtotal (${summary.totalUnits} Units · ${summary.totalSqFt} sq.ft):`, sumX + 4, y + 7);
  doc.text(pdfMoney(summary.subtotal, project.currencySymbol), sumX + sumW - 4, y + 7, { align: 'right' });

  const discLabel =
    project.discountType === 'percentage'
      ? `Discount (${project.discountValue}%):`
      : 'Discount (Flat):';
  doc.text(discLabel, sumX + 4, y + 14);
  doc.setTextColor(180, 83, 9);
  doc.text(`- ${pdfMoney(summary.discountAmount, project.currencySymbol)}`, sumX + sumW - 4, y + 14, {
    align: 'right',
  });

  doc.setTextColor(63, 63, 70);
  doc.text(`GST / Tax (${project.taxPercent}%):`, sumX + 4, y + 21);
  doc.text(pdfMoney(summary.taxAmount, project.currencySymbol), sumX + sumW - 4, y + 21, { align: 'right' });

  doc.setDrawColor(24, 24, 27);
  doc.line(sumX + 4, y + 25, sumX + sumW - 4, y + 25);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(24, 24, 27);
  doc.text('Grand Total:', sumX + 4, y + 32.5);
  doc.text(pdfMoney(summary.grandTotal, project.currencySymbol), sumX + sumW - 4, y + 32.5, { align: 'right' });

  // Notes on left of summary
  if (project.customer.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(24, 24, 27);
    doc.text('Notes & Terms', margin, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(82, 82, 91);
    const lines = doc.splitTextToSize(project.customer.notes, contentW - sumW - 8);
    doc.text(lines, margin, y + 12);
  }

  const safeName = (project.customer.customerName || 'Modular-Estimate').replace(/[^a-z0-9-_]+/gi, '_');
  doc.save(`${safeName}_${project.customer.estimateNumber || 'Quote'}.pdf`);
}

export function buildShareText(project: EstimateProject, summary: ProjectEstimateSummary): string {
  const sym = project.currencySymbol;
  const locale = sym === '₹' ? 'en-IN' : 'en-US';
  const fmt = (n: number) => `${sym}${Math.round(n).toLocaleString(locale)}`;
  const lines: string[] = [
    `*ModuCraft Studio — Modular Furniture Estimate*`,
    `Ref: ${project.customer.estimateNumber} | Date: ${project.customer.estimateDate}`,
    `Client: ${project.customer.customerName || 'Client'} (${project.customer.contactNumber || 'N/A'})`,
    `Site: ${project.customer.siteName || 'Residence'} — ${project.customer.siteLocation || ''}`,
    `Plan: ${project.floorPlanType.toUpperCase()} (${project.rooms.length} Rooms)`,
    ``,
    `*Room-wise Summary:*`,
  ];

  for (const room of project.rooms) {
    const roomItems = project.items.filter((i) => i.roomId === room.id);
    if (roomItems.length === 0) continue;
    lines.push(`• ${room.name}: ${fmt(summary.roomSubtotals[room.id] || 0)} (${roomItems.length} items)`);
    for (const item of roomItems) {
      const bd = summary.itemBreakdowns[item.id];
      if (!bd) continue;
      lines.push(
        `   - ${item.name} (${formatDimensionsTriple(item.height, item.width, item.depth)}) × ${item.quantity}: ${fmt(bd.lineTotal)}`,
      );
    }
  }

  lines.push(``);
  lines.push(`Subtotal: ${fmt(summary.subtotal)}`);
  if (summary.discountAmount > 0) {
    lines.push(`Discount: -${fmt(summary.discountAmount)}`);
  }
  lines.push(`GST (${project.taxPercent}%): ${fmt(summary.taxAmount)}`);
  lines.push(`*Grand Total: ${fmt(summary.grandTotal)}*`);

  return lines.join('\n');
}
