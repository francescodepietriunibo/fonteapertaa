import React, { useEffect, useState } from 'react';
import { Check, Download, PlusSquare, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { BrandIcon } from './BrandMark';
import { IOSShareIcon } from './AppIcons';

const INSTALL_DISMISSED_KEY = 'fonte_aperta_install_card_dismissed';

interface InstallGuideSheetProps {
  open: boolean;
  onClose: () => void;
}

const IOSInstallGuideSheet: React.FC<InstallGuideSheetProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden max-h-[90dvh] overflow-y-auto pb-safe">
        {/* Native iOS Bottom Sheet Grabber */}
        <div className="pt-2.5 pb-1 flex justify-center">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>

        {/* Header */}
        <div className="px-6 pt-3 pb-4 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandIcon size={36} roundedClassName="rounded-[10px]" />
            <div className="min-w-0">
              <h3
                id="ios-install-title"
                className="text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug"
              >
                Aggiungi alla schermata Home
              </h3>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A] truncate">
                Guida rapida per Safari su iPhone e iPad
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi guida installazione"
            className="w-9 h-9 rounded-[10px] bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] active:scale-[0.95] transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={2.25} />
          </button>
        </div>

        {/* 2 Visual Steps */}
        <div className="px-6 py-5 space-y-4">
          <ol className="space-y-3">
            {/* Step 1: iOS Share Icon */}
            <li className="rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/6 dark:border-white/10 p-4 flex items-start gap-3.5">
              <span className="w-10 h-10 rounded-[12px] bg-[#111111] dark:bg-[#BEF264] text-[#BEF264] dark:text-[#111111] flex items-center justify-center shrink-0">
                <IOSShareIcon className="w-5 h-5" />
              </span>
              <div className="space-y-1 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4D7C0F] dark:text-[#A3E635]">
                  Passaggio 1
                </span>
                <p className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5] leading-snug">
                  Tocca l’icona <strong>Condividi</strong> nella barra di Safari.
                </p>
              </div>
            </li>

            {/* Step 2: Add to Home Screen + Home Screen Preview */}
            <li className="rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/6 dark:border-white/10 p-4 space-y-3.5">
              <div className="flex items-start gap-3.5">
                <span className="w-10 h-10 rounded-[12px] bg-[#111111] dark:bg-[#BEF264] text-[#BEF264] dark:text-[#111111] flex items-center justify-center shrink-0">
                  <PlusSquare className="w-5 h-5" strokeWidth={2.25} />
                </span>
                <div className="space-y-1 min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4D7C0F] dark:text-[#A3E635]">
                    Passaggio 2
                  </span>
                  <p className="text-sm font-medium text-[#111111] dark:text-[#F5F5F5] leading-snug">
                    Scorri e seleziona <strong>«Aggiungi alla schermata Home»</strong>.
                  </p>
                </div>
              </div>

              {/* Crisp Home Screen App Icon Preview */}
              <div className="rounded-2xl bg-[#111111] dark:bg-[#0A0A0A] border border-white/10 px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-white">
                    Anteprima sulla Home
                  </p>
                  <p className="text-[11px] text-white/65 leading-snug">
                    Si aprirà a schermo intero senza barre del browser
                  </p>
                </div>
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <BrandIcon size={46} roundedClassName="rounded-[12px] shadow-md" />
                  <span className="text-[10px] font-medium text-white/90 tracking-tight">
                    Fonte Aperta
                  </span>
                </div>
              </div>
            </li>
          </ol>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
          >
            Ho capito
          </button>
        </div>
      </div>
    </div>
  );
};

interface PWAInstallCardProps {
  /** When true (e.g. Prima Pagina), card can be dismissed and hides automatically if already installed in standalone mode. */
  dismissible?: boolean;
  /** Optional eyebrow heading shown above the card in Profilo */
  sectionLabel?: string;
}

export const PWAInstallCard: React.FC<PWAInstallCardProps> = ({
  dismissible = false,
  sectionLabel,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (!dismissible) return false;
    try {
      return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  // On Prima Pagina (dismissible mode), hide if already installed in standalone mode or dismissed
  if (dismissible && (isInstalled || dismissed)) {
    return null;
  }

  return (
    <>
      <section
        aria-label={sectionLabel || 'Installa Fonte Aperta'}
        className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3"
      >
        {sectionLabel && (
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-black/8 dark:border-white/10">
            <h2 className="text-sm font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-[9px] bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#BEF264] inline-flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4" strokeWidth={2.25} />
              </span>
              <span>{sectionLabel}</span>
            </h2>
            {isInstalled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D9F99D] text-[#111111] text-[11px] font-semibold">
                <Check className="w-3 h-3" strokeWidth={2.5} />
                <span>Installata</span>
              </span>
            )}
          </div>
        )}

        <div className="flex items-start sm:items-center justify-between gap-3.5">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
            <BrandIcon size={48} roundedClassName="rounded-xl shadow-sm" />

            <div className="min-w-0 space-y-0.5">
              <h3 className="text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug">
                Installa Fonte Aperta
              </h3>
              <p className="text-xs sm:text-sm text-[#666666] dark:text-[#9A9A9A] leading-relaxed">
                Aggiungila alla schermata Home per leggerla a schermo intero come un’app nativa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-center">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => void handleInstallAction()}
                className="min-h-[40px] px-4 rounded-full bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.96] transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>Installa</span>
              </button>
            )}

            {dismissible && (
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Nascondi suggerimento installazione"
                className="w-9 h-9 rounded-[10px] bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] flex items-center justify-center active:scale-[0.94] transition-all cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={2.25} />
              </button>
            )}
          </div>
        </div>
      </section>

      <IOSInstallGuideSheet open={showGuide} onClose={() => setShowGuide(false)} />
    </>
  );
};

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowIOSGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#BEF264] text-[#111111] font-semibold hover:opacity-92 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[36px] px-3.5 text-xs' : 'min-h-[44px] px-5 text-sm'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2.35} />
        <span>Installa App</span>
      </button>

      <IOSInstallGuideSheet open={showIOSGuide} onClose={() => setShowIOSGuide(false)} />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-[#111111] dark:bg-[#1A1A1A] text-white px-4 py-2 text-xs font-medium flex items-center justify-center gap-2 border-b border-white/10"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#BEF264] shrink-0" strokeWidth={2.25} />
      <span>Modalità offline — stai consultando l’archivio salvato sul dispositivo</span>
    </div>
  );
};
