import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sun,
  X,
} from 'lucide-react';
import { Article } from '../types';
import { formatRelativeTime } from '../utils/dateUtils';
import { BrandIcon } from './BrandMark';
import { SwissImage } from './SwissImage';

interface MorningBriefingModalProps {
  open: boolean;
  stories: Article[];
  personalizedLabel: string;
  onOpenArticle: (articleId: string) => void;
  onClose: () => void;
}

function buildKeyTakeaway(article: Article): string {
  const lead = article.summary.trim();
  const firstFact = article.facts?.[0];
  if (firstFact) {
    return `${lead} ${firstFact.key}: ${firstFact.value}.`;
  }
  const firstSectionSentence = article.sections[0]?.content
    ?.split(/(?<=[.!?])\s+/)
    .find((s) => s.trim().length > 25);
  if (firstSectionSentence && !lead.includes(firstSectionSentence.slice(0, 24))) {
    return `${lead} ${firstSectionSentence.trim()}`;
  }
  return lead;
}

export const MorningBriefingModal: React.FC<MorningBriefingModalProps> = ({
  open,
  stories,
  personalizedLabel,
  onOpenArticle,
  onClose,
}) => {
  const [index, setIndex] = useState(0);

  const total = stories.length;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const currentStory = stories[safeIndex];

  const goNext = useCallback(() => {
    setIndex((prev) => {
      if (prev + 1 >= total) {
        onClose();
        return 0;
      }
      return prev + 1;
    });
  }, [total, onClose]);

  const goPrev = useCallback(() => {
    setIndex((prev) => (prev > 0 ? prev - 1 : 0));
  }, []);

  useEffect(() => {
    if (!open) {
      setIndex(0);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, goNext, goPrev, onClose]);

  if (!open || !currentStory) return null;

  const primaryCity = currentStory.localTags.find((l) => l !== 'Italia') ?? currentStory.localTags[0];
  const primarySource = currentStory.sources?.[0];
  const takeaway = buildKeyTakeaway(currentStory);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Edizione del Mattino — 5 notizie in 60 secondi"
      className="fixed inset-0 z-50 bg-[#070707] text-[#F5F5F5] flex items-center justify-center sm:p-5"
    >
      <div className="relative w-full h-full sm:max-w-[460px] sm:h-[86dvh] sm:max-h-[820px] sm:rounded-[32px] overflow-hidden bg-[#0E0E0E] sm:border sm:border-white/15 shadow-2xl flex flex-col">
        {/* Background Editorial Photography + Measured Scrim */}
        <div className="absolute inset-0 pointer-events-none">
          <SwissImage
            src={currentStory.coverImage}
            alt={currentStory.title}
            aspectClassName="h-full w-full"
            className="h-full w-full object-cover opacity-55 scale-[1.02] transition-all duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/45 to-[#0A0A0A] " />
          <div className="absolute inset-x-0 bottom-0 h-[68%] bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/92 to-transparent" />
        </div>

        {/* Top Progress Segments & Header */}
        <div className="relative z-20 px-4 pt-4 sm:pt-5 pt-safe space-y-3">
          {/* 5 Segmented Progress Bars */}
          <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
            {stories.map((story, idx) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Notizia ${idx + 1} di ${total}`}
                className="h-1.5 py-0.5 flex items-center cursor-pointer group"
              >
                <span
                  className={`block w-full h-[3px] rounded-full transition-all duration-300 ${
                    idx < safeIndex
                      ? 'bg-[#BEF264]'
                      : idx === safeIndex
                        ? 'bg-[#BEF264] shadow-[0_0_8px_rgba(190,242,100,0.7)]'
                        : 'bg-white/25 group-hover:bg-white/45'
                  }`}
                />
              </button>
            ))}
          </div>

          {/* Masthead Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <BrandIcon size={28} roundedClassName="rounded-[8px]" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#BEF264] shrink-0" strokeWidth={2.3} />
                  <span className="text-xs font-bold tracking-[-0.01em] text-white truncate">
                    Edizione del Mattino
                  </span>
                </div>
                <p className="text-[11px] text-white/65 truncate tabular-nums-clean">
                  {safeIndex + 1} di {total} · {personalizedLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi Edizione del Mattino"
              className="w-9 h-9 rounded-[11px] bg-white/12 hover:bg-white/20 backdrop-blur-xl text-white flex items-center justify-center active:scale-[0.94] transition-all cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>

        {/* Invisible Tap Zones for Fast Story-Style Left/Right Navigation */}
        <div className="relative z-10 flex-1 flex">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Notizia precedente"
            className="w-[30%] h-full cursor-pointer focus:outline-none"
          />
          <button
            type="button"
            onClick={goNext}
            aria-label={safeIndex + 1 === total ? 'Termina briefing' : 'Notizia successiva'}
            className="w-[70%] h-full cursor-pointer focus:outline-none"
          />
        </div>

        {/* Bottom Editorial Story Content */}
        <div className="relative z-20 px-5 pb-6 pb-safe space-y-4">
          {/* City + Topic + Timestamp */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-[#BEF264] text-[#111111] font-bold tabular-nums-clean">
              0{safeIndex + 1} / 0{total}
            </span>
            {primaryCity && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-md text-white font-semibold">
                <MapPin className="w-3 h-3 text-[#BEF264]" strokeWidth={2.25} />
                <span>#{primaryCity}</span>
              </span>
            )}
            {currentStory.tags[0] && (
              <span className="px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-md text-white/90 font-semibold">
                #{currentStory.tags[0]}
              </span>
            )}
            <span className="text-white/65 font-medium tabular-nums-clean">
              · {formatRelativeTime(currentStory.publishedAt)}
            </span>
          </div>

          {/* Crisp Display Headline */}
          <h2 className="text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] leading-[1.2] text-white text-balance">
            {currentStory.title}
          </h2>

          {/* 2-Sentence Key Takeaway */}
          <p className="text-[15px] leading-[1.58] text-white/85 line-clamp-4">
            {takeaway}
          </p>

          {/* Primary Source Badge + Author */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <span className="inline-flex items-center gap-1.5 text-white/80 font-medium">
              <span>{currentStory.authorName}</span>
              {currentStory.authorVerified && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#BEF264]" strokeWidth={2.25} />
              )}
              {currentStory.coAuthor && (
                <span className="text-white/60">con {currentStory.coAuthor.name}</span>
              )}
            </span>

            {primarySource && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#BEF264]/15 border border-[#BEF264]/35 text-[#BEF264] text-[11px] font-semibold max-w-full">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2.25} />
                <span className="truncate max-w-[200px]">{primarySource.label}</span>
              </span>
            )}
          </div>

          {/* Primary CTA + Prev/Next Controls */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIndex === 0}
              aria-label="Precedente"
              className="w-11 h-11 rounded-[14px] bg-white/10 hover:bg-white/18 disabled:opacity-30 text-white flex items-center justify-center active:scale-[0.95] transition-all cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenArticle(currentStory.id);
              }}
              className="flex-1 min-h-[46px] px-4 rounded-[14px] bg-[#BEF264] text-[#111111] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>Leggi l’approfondimento</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label={safeIndex + 1 === total ? 'Chiudi' : 'Successiva'}
              className="w-11 h-11 rounded-[14px] bg-white/10 hover:bg-white/18 text-white flex items-center justify-center active:scale-[0.95] transition-all cursor-pointer shrink-0"
            >
              <ChevronRight className="w-5 h-5" strokeWidth={2.3} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
