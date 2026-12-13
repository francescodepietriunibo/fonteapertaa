import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Clock,
  Cookie,
  Database,
  FileCheck2,
  Mail,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { Button, IconButton } from './Button';

export type LegalTab = 'privacy' | 'terms';

interface LegalModalProps {
  open: boolean;
  initialTab?: LegalTab;
  /** Force dark surface styling when opened from the dark Landing Page */
  darkSurface?: boolean;
  onClose: () => void;
  onRequestDeleteAccount?: () => void;
}

const EASE_SILK = [0.16, 1, 0.3, 1] as const;

const SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 34,
};

export const LegalModal: React.FC<LegalModalProps> = ({
  open,
  initialTab = 'privacy',
  darkSurface = false,
  onClose,
  onRequestDeleteAccount,
}) => {
  const prefersReduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const sheetClasses = darkSurface
    ? 'bg-[#09090b]/96 text-[#f4f4f5] border border-white/10'
    : 'bg-[#F6F6F4]/96 dark:bg-[#09090b]/96 text-[#111111] dark:text-[#f4f4f5] border border-black/10 dark:border-white/10';

  const cardClasses = darkSurface
    ? 'rounded-2xl bg-white/[0.04] backdrop-blur-md border border-white/[0.08] p-4 space-y-2'
    : 'rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] backdrop-blur-md border border-black/8 dark:border-white/[0.08] p-4 space-y-2';

  const headingText = darkSurface ? 'text-[#f4f4f5]' : 'text-[#111111] dark:text-[#f4f4f5]';
  const bodyText = darkSurface ? 'text-[#a1a1aa]' : 'text-[#555555] dark:text-[#a1a1aa]';
  const strongText = darkSurface ? 'text-[#f4f4f5]' : 'text-[#111111] dark:text-[#f4f4f5]';
  const accentText = darkSurface ? 'text-[#c4f82a]' : 'text-[#4D7C0F] dark:text-[#c4f82a]';
  const dividerBorder = darkSurface
    ? 'border-white/[0.08]'
    : 'border-black/8 dark:border-white/[0.08]';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="legal-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md"
        >
          <motion.div
            key="legal-modal-sheet"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EASE_SILK }}
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-2xl max-h-[90dvh] rounded-t-[28px] sm:rounded-[28px] backdrop-blur-2xl shadow-[0_28px_80px_rgba(0,0,0,0.7)] flex flex-col overflow-hidden pb-safe ${sheetClasses}`}
          >
            {/* Mobile drag handle */}
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
              <span
                aria-hidden="true"
                className={
                  darkSurface
                    ? 'w-10 h-1.5 rounded-full bg-white/20'
                    : 'w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/20'
                }
              />
            </div>

            {/* Sticky Header & Rounded-Full Tab Switcher */}
            <div className={`px-5 sm:px-6 pt-4 sm:pt-5 pb-4 border-b space-y-4 shrink-0 ${dividerBorder}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[#c4f82a]/18 border border-[#c4f82a]/35 flex items-center justify-center shrink-0">
                    {activeTab === 'privacy' ? (
                      <ShieldCheck className={`w-5 h-5 ${accentText}`} strokeWidth={2.1} />
                    ) : (
                      <Scale className={`w-5 h-5 ${accentText}`} strokeWidth={2.1} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="legal-modal-title"
                      className={`text-lg sm:text-xl font-bold tracking-tight leading-tight ${headingText}`}
                    >
                      Privacy e Termini
                    </h2>
                    <p className={`text-xs mt-0.5 ${bodyText}`}>
                      Fonte Aperta · Conformità GDPR (Reg. UE 2016/679)
                    </p>
                  </div>
                </div>

                <IconButton
                  variant="secondary"
                  darkSurface={darkSurface}
                  size="md"
                  onClick={onClose}
                  aria-label="Chiudi informativa legale"
                >
                  <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
                </IconButton>
              </div>

              <div
                role="tablist"
                aria-label="Sezioni legali"
                className={`relative grid grid-cols-2 p-1 rounded-full border ${
                  darkSurface
                    ? 'bg-white/[0.04] border-white/10'
                    : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/8 dark:border-white/10'
                }`}
              >
                {(
                  [
                    { id: 'privacy', label: 'Informativa Privacy' },
                    { id: 'terms', label: 'Termini di Servizio' },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative z-10 h-10 px-3 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.96] transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'text-[#09090b]'
                          : darkSurface
                          ? 'text-zinc-400 hover:text-zinc-100'
                          : 'text-[#666666] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-zinc-100'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="legal-modal-active-tab"
                          transition={SPRING_SOFT}
                          className="absolute inset-0 -z-10 rounded-full bg-[#c4f82a]"
                        />
                      )}
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Body Content */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-3.5">
              {activeTab === 'privacy' ? (
                <div role="tabpanel" aria-label="Informativa Privacy" className="space-y-3.5">
                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <UserCheck className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Titolare del trattamento
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      Il Titolare del trattamento dei dati personali per la piattaforma{' '}
                      <strong className={`font-semibold ${strongText}`}>Fonte Aperta</strong> è{' '}
                      <strong className={`font-semibold ${strongText}`}>Francesco De Pietri</strong>.
                      Per qualsiasi richiesta relativa alla privacy puoi scrivere a{' '}
                      <a
                        href="mailto:frdepietri@gmail.com"
                        className={`font-semibold underline underline-offset-2 ${accentText}`}
                      >
                        frdepietri@gmail.com
                      </a>
                      .
                    </p>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <Database className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Dati raccolti e finalità
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      Raccogliamo esclusivamente i dati forniti volontariamente dall&apos;utente:
                      indirizzo email, nome visualizzato, handle, foto profilo opzionale,
                      preferenze editoriali (temi e territori seguiti) e articoli o contributi
                      pubblicati. Tali dati vengono utilizzati unicamente per l&apos;autenticazione,
                      il funzionamento tecnico della piattaforma, la personalizzazione del feed e la
                      pubblicazione dei contenuti editoriali.
                    </p>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <Clock className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Base giuridica e conservazione
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      Il trattamento si fonda sull&apos;esecuzione del servizio richiesto
                      dall&apos;utente ai sensi dell&apos;
                      <strong className={`font-semibold ${strongText}`}>
                        art. 6, par. 1, lett. b del GDPR
                      </strong>
                      . I dati personali restano conservati fino alla cancellazione dell&apos;account
                      da parte dell&apos;utente. Alla rimozione dell&apos;account i dati associati al
                      profilo vengono eliminati in modo definitivo.
                    </p>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <Server className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Fornitori tecnici e cookie
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      La piattaforma si avvale di{' '}
                      <strong className={`font-semibold ${strongText}`}>Vercel</strong> per
                      l&apos;hosting applicativo e di{' '}
                      <strong className={`font-semibold ${strongText}`}>Supabase</strong> per
                      database, storage media e autenticazione. L&apos;app utilizza esclusivamente
                      storage e cookie tecnici strettamente necessari per mantenere attiva la
                      sessione di accesso e le preferenze di interfaccia: non utilizza alcun cookie
                      di profilazione né strumenti di tracciamento pubblicitario di terze parti.
                    </p>
                    <div className="pt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      <Cookie className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
                      <span>Solo cookie tecnici di sessione · Zero tracciamento pubblicitario</span>
                    </div>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Diritti dell&apos;utente (artt. 15–22 GDPR)
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      In qualsiasi momento hai diritto di accedere ai tuoi dati, rettificarli,
                      richiederne la portabilità o esercitare il diritto all&apos;oblio tramite la
                      cancellazione autonoma immediata dell&apos;account dalla sezione Profilo,
                      oppure scrivendo a{' '}
                      <a
                        href="mailto:frdepietri@gmail.com"
                        className={`font-semibold underline underline-offset-2 ${accentText}`}
                      >
                        frdepietri@gmail.com
                      </a>
                      .
                    </p>
                    {onRequestDeleteAccount && (
                      <div className="pt-1.5">
                        <Button
                          variant="danger"
                          size="xs"
                          darkSurface={darkSurface}
                          onClick={() => {
                            onClose();
                            onRequestDeleteAccount();
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
                          <span>Vai a Elimina account</span>
                        </Button>
                      </div>
                    )}
                  </article>
                </div>
              ) : (
                <div role="tabpanel" aria-label="Termini di Servizio" className="space-y-3.5">
                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <FileCheck2 className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Responsabilità dell&apos;autore e veridicità delle fonti
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      Ogni utente che pubblica articoli, aggiornamenti in diretta o immagini su{' '}
                      <strong className={`font-semibold ${strongText}`}>Fonte Aperta</strong> è
                      personalmente responsabile della veridicità dei fatti riportati,
                      dell&apos;attendibilità delle fonti primarie citate e del rispetto dei diritti
                      di proprietà intellettuale sui contenuti caricati.
                    </p>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Moderazione editoriale e verifica comunitaria
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      Gli articoli inviati dai nuovi utenti vengono esaminati da Editor e
                      Amministratori prima della pubblicazione in Prima Pagina. La redazione si
                      riserva il diritto di approvare, mettere in revisione o rifiutare articoli
                      privi di riscontro, incompleti o segnalati dalla community.
                    </p>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <ShieldAlert className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Divieto di diffamazione, spam e contenuti illeciti
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      È severamente vietato pubblicare contenuti diffamatori, ingiuriosi, falsi in
                      modo intenzionale, spam, materiale promozionale non autorizzato, dati
                      personali di terzi senza consenso o qualsiasi contenuto illecito ai sensi
                      della legge italiana ed europea. Le violazioni possono comportare la rimozione
                      immediata dei contenuti e la chiusura dell&apos;account.
                    </p>
                  </article>

                  <article className={cardClasses}>
                    <div className="flex items-center gap-2">
                      <Mail className={`w-4 h-4 shrink-0 ${accentText}`} strokeWidth={2.1} />
                      <h3 className={`text-sm font-bold ${headingText}`}>
                        Contatti e segnalazioni legali
                      </h3>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed ${bodyText}`}>
                      Il servizio è offerto gratuitamente, senza pubblicità e senza paywall. Per
                      segnalazioni editoriali, richieste di rettifica o comunicazioni legali è
                      possibile contattare il titolare Francesco De Pietri all&apos;indirizzo{' '}
                      <a
                        href="mailto:frdepietri@gmail.com"
                        className={`font-semibold underline underline-offset-2 ${accentText}`}
                      >
                        frdepietri@gmail.com
                      </a>
                      .
                    </p>
                  </article>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className={`px-5 sm:px-6 py-4 border-t flex items-center justify-between gap-3 shrink-0 ${dividerBorder}`}>
              <a
                href="mailto:frdepietri@gmail.com"
                className={`text-xs font-medium inline-flex items-center gap-1.5 hover:underline ${bodyText}`}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>frdepietri@gmail.com</span>
              </a>

              <Button variant="primary" size="md" onClick={onClose}>
                Chiudi
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
