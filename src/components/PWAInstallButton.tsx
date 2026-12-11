import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-[#F7F7F5] dark:bg-[#252525] text-[#191919] dark:text-[#EBEBEB] hover:bg-[#191919] hover:text-white dark:hover:bg-[#EBEBEB] dark:hover:text-[#121212] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[38px] px-3.5 text-xs font-medium' : 'min-h-[44px] px-5 text-sm font-medium'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
        <span>Installa app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-full border border-black/10 dark:border-white/15 bg-[#F7F7F5] dark:bg-[#252525] text-[#191919] dark:text-[#EBEBEB] hover:bg-neutral-200/80 dark:hover:bg-neutral-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[38px] px-3.5 text-xs font-medium' : 'min-h-[44px] px-5 text-sm font-medium'
          }`}
        >
          <Share className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
          <span>Aggiungi a Home</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-3xl bg-white/95 dark:bg-[#1E1E1E]/95 backdrop-blur-xl border border-black/10 dark:border-white/10 shadow-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 pt-5 pb-3">
                <h3
                  id="ios-install-title"
                  className="text-base font-semibold text-[#191919] dark:text-[#EBEBEB]"
                >
                  Installa su iPhone o iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Chiudi"
                  className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-[#787774] dark:text-[#9B9A97] hover:text-[#191919] dark:hover:text-[#EBEBEB] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="px-5 pb-5 space-y-4 text-sm text-[#191919] dark:text-[#EBEBEB]">
                <p className="text-[#787774] dark:text-[#9B9A97] leading-relaxed">
                  Usa Fonte Aperta a schermo intero direttamente dalla tua schermata Home:
                </p>
                <ol className="space-y-3 rounded-2xl bg-[#F7F7F5] dark:bg-[#262626] p-4 text-sm">
                  <li className="flex gap-3 items-start">
                    <span className="w-5 h-5 rounded-full bg-[#007AFF] text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Tocca il pulsante <strong>Condividi</strong> nella barra di Safari.
                    </span>
                  </li>
                  <li className="flex gap-3 items-start">
                    <span className="w-5 h-5 rounded-full bg-[#007AFF] text-white text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Scorri e scegli <strong>Aggiungi alla schermata Home</strong>.
                    </span>
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-full min-h-[46px] rounded-full bg-[#191919] dark:bg-[#EBEBEB] text-white dark:text-[#121212] text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Ho capito
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-[#191919] dark:bg-[#262626] text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b border-white/10"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Modalità offline — stai consultando l’archivio salvato sul dispositivo</span>
    </div>
  );
};
