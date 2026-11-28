import React, { useState } from 'react';
import { Check, Copy, Download, Mail, MessageSquare, Share2, X } from 'lucide-react';
import { EstimateProject, ProjectEstimateSummary } from '../types/furniture';
import { buildShareText } from '../utils/pdfExport';

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  project: EstimateProject;
  summary: ProjectEstimateSummary;
  onDownloadPdf: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  open,
  onClose,
  project,
  summary,
  onDownloadPdf,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const shareText = buildShareText(project, summary);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const emailSubject = `Modular Furniture Estimate ${project.customer.estimateNumber} — ${project.customer.siteName || 'ModuCraft Studio'}`;
  const mailtoUrl = `mailto:${encodeURIComponent(project.customer.email || '')}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement('textarea');
      ta.value = shareText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.customer.estimateNumber || 'estimate'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-amber-700" />
            <h2 className="font-display text-base font-semibold text-zinc-950">Share Client Estimate</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 mb-1.5">Formatted Summary Preview</label>
            <pre className="text-xs font-mono bg-[#FAF9F6] border border-zinc-200 rounded-lg p-3.5 max-h-56 overflow-y-auto whitespace-pre-wrap text-zinc-800">
              {shareText}
            </pre>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard' : 'Copy Quote Summary'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onDownloadPdf();
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-amber-700 text-white hover:bg-amber-600 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
              <span>Send via WhatsApp</span>
            </a>

            <a
              href={mailtoUrl}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium bg-white border border-zinc-300 text-zinc-900 hover:bg-zinc-50 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-zinc-700" />
              <span>Send via Email</span>
            </a>
          </div>

          <div className="pt-3 border-t border-zinc-200 flex items-center justify-between">
            <span className="text-xs text-zinc-500">Save project file for backup or import</span>
            <button
              type="button"
              onClick={handleExportJson}
              className="text-xs font-medium text-zinc-800 hover:text-zinc-950 underline underline-offset-2"
            >
              Export Project JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
