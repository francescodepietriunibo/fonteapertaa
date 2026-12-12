import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  BellRing,
  ChevronRight,
  MapPin,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { Article, ReaderPreferences } from '../types';
import { formatRelativeTime } from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge } from './RoleBadge';
import { SwissImage } from './SwissImage';

interface SpotlightSearchOverlayProps {
  open: boolean;
  articles: Article[];
  preferences: ReaderPreferences;
  onToggleLocationAlert: (location: string) => void;
  onOpenArticle: (articleId: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onSelectTagInFeed: (tag: string) => void;
  onClose: () => void;
}

export const SpotlightSearchOverlay: React.FC<SpotlightSearchOverlayProps> = ({
  open,
  articles,
  preferences,
  onToggleLocationAlert,
  onOpenArticle,
  onOpenAuthor,
  onSelectTagInFeed,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const localChips = useMemo(() => {
    const map = new Map<string, number>();
    articles.forEach((a) => {
      a.localTags.forEach((loc) => {
        const clean = stripHashPrefix(loc);
        if (!clean) return;
        map.set(clean, (map.get(clean) ?? 0) + 1);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [articles]);

  const topicChips = useMemo(() => {
    const map = new Map<string, number>();
    articles.forEach((a) => {
      a.tags.forEach((tag) => {
        const clean = stripHashPrefix(tag);
        if (!clean) return;
        map.set(clean, (map.get(clean) ?? 0) + 1);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [articles]);

  const matchedLocation = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    if (!q) return null;
    const found = localChips.find(([loc]) => loc.toLowerCase() === q);
    return found ? found[0] : null;
  }, [query, localChips]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    if (!q) return articles.slice(0, 6);

    return articles.filter((article) => {
      if (article.title.toLowerCase().includes(q)) return true;
      if (article.summary.toLowerCase().includes(q)) return true;
      if (article.authorName.toLowerCase().includes(q)) return true;
      if (article.authorHandle.toLowerCase().includes(q)) return true;
      if (
        article.coAuthor &&
        (article.coAuthor.name.toLowerCase().includes(q) ||
          article.coAuthor.handle.toLowerCase().includes(q))
      ) {
        return true;
      }
      if (article.tags.some((t) => t.toLowerCase().includes(q))) return true;
      if (article.localTags.some((l) => l.toLowerCase().includes(q))) return true;
      if (
        article.sources?.some(
          (src) => src.label.toLowerCase().includes(q) || src.url.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (
        article.sections.some(
          (sec) =>
            (sec.heading && sec.heading.toLowerCase().includes(q)) ||
            sec.content.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      return false;
    });
  }, [articles, query]);

  const isMatchedLocationAlerted = matchedLocation
    ? preferences.emailAlertLocations.includes(matchedLocation)
    : false;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Ricerca rapida su Fonte Aperta"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-3 sm:pt-14 px-3 sm:px-4 bg-black/50 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            className="w-full max-w-2xl max-h-[86dvh] flex flex-col rounded-3xl liquid-glass-sheet overflow-hidden shadow-2xl"
          >
        {/* Top Spotlight Search Input */}
        <div className="p-3.5 sm:p-4 border-b border-black/8 dark:border-white/10 flex items-center gap-2.5 shrink-0">
          <span className="w-10 h-10 rounded-xl bg-[#BEF264] text-[#111111] flex items-center justify-center shrink-0">
            <Search className="w-[20px] h-[20px]" strokeWidth={1.85} />
          </span>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca notizie, autori, città o tag..."
            aria-label="Cerca articoli su Fonte Aperta"
            className="flex-1 min-h-[42px] bg-transparent text-base font-medium text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none"
          />

          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Cancella testo ricerca"
              className="w-8 h-8 rounded-[10px] bg-black/8 dark:bg-white/12 text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center active:scale-[0.94] transition-transform cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={2.35} />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-[10px] bg-black/5 dark:bg-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] hover:opacity-85 active:scale-[0.96] transition-all cursor-pointer shrink-0"
          >
            Chiudi
          </button>
        </div>

        {/* Quick-Tap City & Topic Chips */}
        <div className="px-4 py-3 border-b border-black/6 dark:border-white/8 space-y-2.5 shrink-0 bg-black/[0.015] dark:bg-white/[0.02]">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap">
            <span className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1 pr-1 shrink-0">
              <MapPin className="w-3 h-3" strokeWidth={2.25} />
              <span>Città</span>
            </span>
            {localChips.map(([loc]) => {
              const selected = query.trim().toLowerCase().replace(/^#/, '') === loc.toLowerCase();
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setQuery(selected ? '' : loc)}
                  className={`min-h-[30px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.96] transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                      : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap">
            <span className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] pr-1 shrink-0">
              Temi
            </span>
            {topicChips.map(([tag]) => {
              const selected = query.trim().toLowerCase().replace(/^#/, '') === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setQuery(selected ? '' : tag)}
                  className={`min-h-[30px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 active:scale-[0.96] transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                      : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Instant Results */}
        <div className="overflow-y-auto p-4 space-y-3">
          {/* Territory Email Alert Banner when a city/territory is active */}
          {matchedLocation && (
            <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-[9px] bg-[#BEF264]/35 dark:bg-[#BEF264]/15 text-[#111111] dark:text-[#BEF264] flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" strokeWidth={2.25} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#111111] dark:text-[#F5F5F5] truncate">
                    Sezione territoriale {matchedLocation}
                  </p>
                  <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                    Filtra in Prima Pagina o attiva il digest email
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleLocationAlert(matchedLocation)}
                  aria-pressed={isMatchedLocationAlerted}
                  className={`min-h-[34px] px-3 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-[0.96] cursor-pointer ${
                    isMatchedLocationAlerted
                      ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                      : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5]'
                  }`}
                >
                  {isMatchedLocationAlerted ? (
                    <>
                      <BellRing className="w-3.5 h-3.5" strokeWidth={2.25} />
                      <span>Alert email attivo</span>
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" strokeWidth={2.25} />
                      <span>Ricevi via email</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTagInFeed(matchedLocation);
                  }}
                  className="min-h-[34px] px-3 rounded-[10px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold cursor-pointer"
                >
                  Apri nel feed
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between px-0.5">
            <p className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]">
              {query.trim()
                ? `Risultati per «${query.trim()}»`
                : 'In evidenza oggi'}
            </p>
            <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {results.length} {results.length === 1 ? 'articolo' : 'articoli'}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] p-7 text-center space-y-2.5">
              <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                Nessun risultato trovato
              </p>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Prova con un’altra parola chiave oppure seleziona uno dei tag qui sopra.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="min-h-[38px] px-4 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold cursor-pointer"
              >
                Ripristina ricerca
              </button>
            </div>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/8 rounded-2xl border border-black/8 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] overflow-hidden">
              {results.map((article) => (
                <div
                  key={article.id}
                  className="p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors flex items-center gap-3.5 group"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArticle(article.id);
                    }}
                    className="w-16 h-16 rounded-xl overflow-hidden shrink-0 cursor-pointer block border border-black/8 dark:border-white/10"
                  >
                    <SwissImage
                      src={article.coverImage}
                      alt={article.title}
                      aspectClassName="aspect-square"
                      className="rounded-xl transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  </button>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      {article.format === 'flash' && article.isLive ? (
                        <span className="text-[#EF4444] font-bold inline-flex items-center gap-1">
                          <Radio className="w-3 h-3" strokeWidth={2.25} />
                          <span>IN DIRETTA</span>
                        </span>
                      ) : (
                        <span className="text-[#666666] dark:text-[#9A9A9A]">
                          {article.readMinutes ?? 5} min di lettura
                        </span>
                      )}
                      <span className="text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                        · {formatRelativeTime(article.publishedAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenArticle(article.id);
                      }}
                      className="block text-left cursor-pointer"
                    >
                      <h3 className="text-sm sm:text-[15px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug line-clamp-2 group-hover:underline decoration-[#84CC16] underline-offset-2">
                        {article.title}
                      </h3>
                    </button>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#666666] dark:text-[#9A9A9A]">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAuthor(article.authorId);
                        }}
                        className="font-semibold text-[#111111] dark:text-[#F5F5F5] hover:underline decoration-[#84CC16] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{article.authorName}</span>
                        <RoleBadge role={article.authorAccountRole} size="xs" />
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {[...article.localTags, ...article.tags]
                          .map((t) => stripHashPrefix(t))
                          .filter(Boolean)
                          .slice(0, 3)
                          .join(' · ')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArticle(article.id);
                    }}
                    aria-label={`Apri ${article.title}`}
                    className="p-1.5 text-[#666666] dark:text-[#9A9A9A] shrink-0 group-hover:translate-x-0.5 transition-transform cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
