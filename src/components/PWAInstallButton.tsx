import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleAction}
          className="flex h-14 items-center justify-between rounded-xl border border-[#D4A853]/35 bg-[#241B17] px-4 text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <Download className="h-5 w-5 text-[#D4A853]" />
            <div>
              <p className="text-sm font-semibold text-[#F2E8D5]">
                {isIOS ? 'Installer sur iPhone / iPad' : 'Installer l’application'}
              </p>
              <p className="text-[11px] text-[#B6A68E]">
                Jouer hors ligne sur mobile ou PC
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#D4A853]">Installer</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D4A853]/40 bg-[#1F1814]/90 px-3 text-xs font-semibold text-[#D4A853] shadow-md backdrop-blur-xs active:scale-95"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isIOS ? 'Installer' : 'Installer l’app'}</span>
        </button>
      )}

      {showIOSGuide ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#D4A853]/35 bg-[#1B1411] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium text-[#D4A853]">Application hors ligne</p>
                <h3 className="font-display text-lg font-bold text-[#F2E8D5]">
                  Installer Yori sur iOS
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Fermer"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B6A68E]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#F2E8D5]/90">
              <p className="flex items-start gap-2">
                <span className="font-mono-num font-bold text-[#D4A853]">1.</span>
                <span>
                  Touchez le bouton <strong className="inline-flex items-center gap-1 text-[#F2E8D5]">Partager <Share className="h-3.5 w-3.5 text-[#D4A853]" /></strong> dans la barre Safari.
                </span>
              </p>
              <p className="flex items-start gap-2">
                <span className="font-mono-num font-bold text-[#D4A853]">2.</span>
                <span>
                  Faites défiler vers le bas puis touchez <strong>Sur l’écran d’accueil</strong>.
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 h-11 w-full rounded-xl bg-[#C85A32] text-sm font-semibold text-[#F2E8D5]"
            >
              Compris
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute left-1/2 top-2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-xl border border-[#D4A853]/35 bg-[#1B1411]/95 px-3 py-1.5 text-[11px] font-medium text-[#F2E8D5] shadow-lg backdrop-blur-xs">
      <WifiOff className="h-3.5 w-3.5 text-[#D4A853]" />
      <span className="whitespace-nowrap">Mode hors ligne · Cache actif</span>
    </div>
  );
};
