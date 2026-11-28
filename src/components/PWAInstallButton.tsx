import React, { useState } from 'react';
import { MonitorDown, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide when already launched as an installed standalone desktop/mobile app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-amber-700 text-white hover:bg-amber-600 transition-colors whitespace-nowrap shrink-0"
      >
        <MonitorDown className="w-3.5 h-3.5" />
        <span>Install Desktop App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200">
              <div className="flex items-center gap-2">
                <MonitorDown className="w-4 h-4 text-amber-700" />
                <h2 className="font-display text-base font-semibold text-zinc-950">
                  {isIOS ? 'Install on iPhone / iPad' : 'Install as Desktop App'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-zinc-700 leading-relaxed">
              {isIOS ? (
                <ol className="list-decimal pl-4 space-y-1.5">
                  <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> to launch ModuCraft 3D standalone.</li>
                </ol>
              ) : (
                <>
                  <p>
                    Install <strong>ModuCraft 3D Studio+ Estimate</strong> directly onto Windows, macOS, or Linux for offline access and a dedicated desktop window:
                  </p>
                  <ol className="list-decimal pl-4 space-y-1.5">
                    <li>
                      Open your deployed Vercel site URL directly in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong> (outside embedded preview frames).
                    </li>
                    <li>
                      Click the <strong>Install</strong> icon on the right side of the browser address bar, or open the browser menu (⋮) → <strong>Cast, save, and share</strong> → <strong>Install ModuCraft 3D Studio+ Estimate</strong>.
                    </li>
                    <li>
                      On macOS Safari: choose <strong>File → Add to Dock</strong>.
                    </li>
                  </ol>
                </>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-2 w-full py-2 rounded-lg bg-zinc-900 text-white font-medium hover:bg-zinc-800 transition-colors"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-lg bg-zinc-900 text-white border border-zinc-700 px-3 py-2 text-xs font-medium shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-amber-400" />
      <span>Offline Desktop Mode — Local data &amp; 3D Studio active</span>
    </div>
  );
};
