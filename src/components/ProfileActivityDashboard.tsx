import React, { useMemo, useState } from 'react';
import { BarChart3, Bookmark, FileText, MapPin } from 'lucide-react';
import { Article } from '../types';

interface ProfileActivityDashboardProps {
  authoredArticles: Article[];
  savedArticles: Article[];
  savedCount: number;
  followedTerritories: string[];
  onSelectTagInFeed: (tag: string) => void;
}

interface DayPublicationBucket {
  key: string;
  shortWeekday: string;
  dayNumber: string;
  fullLabel: string;
  count: number;
  isToday: boolean;
}

interface DistributionSlice {
  id: string;
  label: string;
  kind: 'tema' | 'territorio' | 'altro';
  count: number;
  percent: number;
  strokeClassName: string;
  swatchClassName: string;
}

const SHORT_WEEKDAYS_IT = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'] as const;
const SHORT_MONTHS_IT = [
  'Gen',
  'Feb',
  'Mar',
  'Apr',
  'Mag',
  'Giu',
  'Lug',
  'Ago',
  'Set',
  'Ott',
  'Nov',
  'Dic',
] as const;

const DONUT_PALETTE = [
  {
    stroke: 'stroke-[#84CC16] dark:stroke-[#c4f82a]',
    swatch: 'bg-[#84CC16] dark:bg-[#c4f82a]',
  },
  {
    stroke: 'stroke-[#4D7C0F] dark:stroke-[#84CC16]',
    swatch: 'bg-[#4D7C0F] dark:bg-[#84CC16]',
  },
  {
    stroke: 'stroke-[#171717] dark:stroke-[#E5E5E5]',
    swatch: 'bg-[#171717] dark:bg-[#E5E5E5]',
  },
  {
    stroke: 'stroke-[#525252] dark:stroke-[#A3A3A3]',
    swatch: 'bg-[#525252] dark:bg-[#A3A3A3]',
  },
  {
    stroke: 'stroke-[#A3A3A3] dark:stroke-[#525252]',
    swatch: 'bg-[#A3A3A3] dark:bg-[#525252]',
  },
] as const;

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ProfileActivityDashboard: React.FC<ProfileActivityDashboardProps> = ({
  authoredArticles,
  savedArticles,
  savedCount,
  followedTerritories,
  onSelectTagInFeed,
}) => {
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const [hoveredSliceId, setHoveredSliceId] = useState<string | null>(null);

  // 1. Real 7-day publication series (rolling last 7 calendar days ending today)
  const { dayBuckets, totalLast7Days, maxBarCount, yTicks } = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const countsByKey = new Map<string, number>();

    authoredArticles.forEach((article) => {
      if (!Number.isFinite(article.publishedAt)) return;
      const key = toLocalDayKey(new Date(article.publishedAt));
      countsByKey.set(key, (countsByKey.get(key) ?? 0) + 1);
    });

    const buckets: DayPublicationBucket[] = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(todayStart);
      d.setDate(todayStart.getDate() - offset);
      const key = toLocalDayKey(d);
      const weekday = SHORT_WEEKDAYS_IT[d.getDay()];
      const dayNum = String(d.getDate());
      const monthLabel = SHORT_MONTHS_IT[d.getMonth()];
      const isToday = offset === 0;

      buckets.push({
        key,
        shortWeekday: isToday ? 'Oggi' : weekday,
        dayNumber: dayNum,
        fullLabel: isToday ? `Oggi, ${dayNum} ${monthLabel}` : `${weekday} ${dayNum} ${monthLabel}`,
        count: countsByKey.get(key) ?? 0,
        isToday,
      });
    }

    const total = buckets.reduce((sum, item) => sum + item.count, 0);
    const peak = Math.max(0, ...buckets.map((item) => item.count));
    const scaleMax = peak <= 2 ? Math.max(2, peak) : peak;
    const mid = Math.ceil(scaleMax / 2);

    return {
      dayBuckets: buckets,
      totalLast7Days: total,
      maxBarCount: scaleMax,
      yTicks: [scaleMax, mid, 0],
    };
  }, [authoredArticles]);

  // 2. Real Topic + Territory distribution across user's published & saved articles
  const { slices, totalMentions, analyzedArticlesCount } = useMemo(() => {
    const uniqueArticles = new Map<string, Article>();
    authoredArticles.forEach((article) => uniqueArticles.set(article.id, article));
    savedArticles.forEach((article) => uniqueArticles.set(article.id, article));

    const counts = new Map<string, { label: string; kind: 'tema' | 'territorio'; count: number }>();

    uniqueArticles.forEach((article) => {
      const seenInArticle = new Set<string>();

      article.tags.forEach((rawTag) => {
        const clean = rawTag.replace(/^#/, '').trim();
        if (!clean) return;
        const key = `tema:${clean.toLowerCase()}`;
        if (seenInArticle.has(key)) return;
        seenInArticle.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: clean, kind: 'tema', count: 1 });
        }
      });

      article.localTags.forEach((rawLoc) => {
        const clean = rawLoc.replace(/^#/, '').trim();
        if (!clean) return;
        const key = `territorio:${clean.toLowerCase()}`;
        if (seenInArticle.has(key)) return;
        seenInArticle.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: clean, kind: 'territorio', count: 1 });
        }
      });
    });

    const sorted = Array.from(counts.values()).sort((a, b) => b.count - a.count);
    const total = sorted.reduce((sum, item) => sum + item.count, 0);

    if (total === 0) {
      return {
        slices: [] as DistributionSlice[],
        totalMentions: 0,
        analyzedArticlesCount: uniqueArticles.size,
      };
    }

    const grouped: { label: string; kind: 'tema' | 'territorio' | 'altro'; count: number }[] = [];
    if (sorted.length <= 5) {
      sorted.forEach((item) => grouped.push(item));
    } else {
      sorted.slice(0, 4).forEach((item) => grouped.push(item));
      const otherCount = sorted.slice(4).reduce((sum, item) => sum + item.count, 0);
      if (otherCount > 0) {
        grouped.push({ label: 'Altri', kind: 'altro', count: otherCount });
      }
    }

    const computedSlices: DistributionSlice[] = grouped.map((item, index) => {
      const palette = DONUT_PALETTE[Math.min(index, DONUT_PALETTE.length - 1)];
      return {
        id: `${item.kind}-${item.label.toLowerCase()}`,
        label: item.label,
        kind: item.kind,
        count: item.count,
        percent: Math.max(1, Math.round((item.count / total) * 100)),
        strokeClassName: palette.stroke,
        swatchClassName: palette.swatch,
      };
    });

    return {
      slices: computedSlices,
      totalMentions: total,
      analyzedArticlesCount: uniqueArticles.size,
    };
  }, [authoredArticles, savedArticles]);

  const activeDay =
    hoveredDayIndex !== null ? dayBuckets[hoveredDayIndex] : null;
  const activeSlice =
    hoveredSliceId !== null ? slices.find((s) => s.id === hoveredSliceId) ?? null : null;

  // Donut SVG geometry
  const donutSize = 156;
  const donutCenter = donutSize / 2;
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const donutArcs = useMemo(() => {
    if (totalMentions === 0 || slices.length === 0) return [];
    let cumulative = 0;
    const gapLength = slices.length > 1 ? 3 : 0;

    return slices.map((slice) => {
      const fraction = slice.count / totalMentions;
      const fullArc = fraction * donutCircumference;
      const visibleArc = Math.max(2, fullArc - gapLength);
      const offset = -cumulative * donutCircumference;
      cumulative += fraction;

      return {
        slice,
        dashArray: `${visibleArc} ${donutCircumference - visibleArc}`,
        dashOffset: offset,
      };
    });
  }, [slices, totalMentions, donutCircumference]);

  const territoriesSubtitle = useMemo(() => {
    if (followedTerritories.length === 0) return 'Nessun territorio attivo';
    if (followedTerritories.length <= 2) {
      return followedTerritories.map((t) => `#${t}`).join(' · ');
    }
    return `${followedTerritories
      .slice(0, 2)
      .map((t) => `#${t}`)
      .join(' · ')} +${followedTerritories.length - 2}`;
  }, [followedTerritories]);

  return (
    <section
      aria-labelledby="profile-stats-heading"
      className="rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] p-5 sm:p-6 space-y-5"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-[10px] bg-[#c4f82a]/20 dark:bg-[#c4f82a]/15 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <h2
              id="profile-stats-heading"
              className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] leading-tight"
            >
              Attività e Statistiche
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Riepilogo reale dei tuoi articoli, segnalibri e territori seguiti
            </p>
          </div>
        </div>
      </div>

      {/* 3 Compact Real-Data KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A3A3A3]">
              Articoli Pubblicati
            </span>
            <FileText
              className="w-4 h-4 text-[#65A30D] dark:text-[#c4f82a] shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-none">
              {authoredArticles.length}
            </p>
            <p className="text-[11px] text-[#666666] dark:text-[#8E8E93] mt-1.5 truncate">
              {totalLast7Days > 0
                ? `${totalLast7Days} negli ultimi 7 giorni`
                : 'Nessuno negli ultimi 7 giorni'}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A3A3A3]">
              Articoli Salvati
            </span>
            <Bookmark
              className="w-4 h-4 text-[#65A30D] dark:text-[#c4f82a] shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-none">
              {savedCount}
            </p>
            <p className="text-[11px] text-[#666666] dark:text-[#8E8E93] mt-1.5 truncate">
              {savedCount === 1 ? 'Articolo nei tuoi salvati' : 'Articoli nei tuoi salvati'}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A3A3A3]">
              Territori Seguiti
            </span>
            <MapPin
              className="w-4 h-4 text-[#65A30D] dark:text-[#c4f82a] shrink-0"
              strokeWidth={2}
              aria-hidden="true"
            />
          </div>
          <div>
            <p className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-none">
              {followedTerritories.length}
            </p>
            <p className="text-[11px] text-[#666666] dark:text-[#8E8E93] mt-1.5 truncate">
              {territoriesSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* 2 Responsive Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Chart 1: Andamento Pubblicazioni (Ultimi 7 giorni) */}
        <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] leading-snug">
                Andamento Pubblicazioni (Ultimi 7 giorni)
              </h3>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A] mt-0.5 tabular-nums-clean">
                {activeDay ? (
                  <>
                    <span>{activeDay.fullLabel}</span>
                    <span className="mx-1.5 opacity-50" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-[#4D7C0F] dark:text-[#c4f82a]">
                      {activeDay.count} {activeDay.count === 1 ? 'articolo' : 'articoli'}
                    </span>
                  </>
                ) : (
                  <span>
                    {totalLast7Days}{' '}
                    {totalLast7Days === 1
                      ? 'articolo pubblicato negli ultimi 7 giorni'
                      : 'articoli pubblicati negli ultimi 7 giorni'}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Vertical Bar Chart with Subtle Dark Grid */}
          <div className="relative pt-1">
            <div className="flex items-stretch gap-2.5">
              {/* Y-Axis Scale */}
              <div
                aria-hidden="true"
                className="flex flex-col justify-between h-[132px] text-[10px] font-medium text-[#737373] dark:text-[#737373] tabular-nums-clean pr-1 select-none"
              >
                {yTicks.map((tick, idx) => (
                  <span key={`${tick}-${idx}`} className="leading-none">
                    {tick}
                  </span>
                ))}
              </div>

              {/* Plot Area */}
              <div className="relative flex-1">
                {/* Horizontal Subtle Gridlines */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[132px] flex flex-col justify-between"
                >
                  <div className="border-t border-dashed border-black/10 dark:border-[#262626]" />
                  <div className="border-t border-dashed border-black/10 dark:border-[#262626]" />
                  <div className="border-t border-black/15 dark:border-[#2E2E2E]" />
                </div>

                {/* Discreet Empty Overlay when all 7 days are 0 */}
                {totalLast7Days === 0 && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[132px] flex items-center justify-center px-3">
                    <p className="text-xs font-medium text-[#737373] dark:text-[#8E8E93] bg-white/85 dark:bg-[#1A1A1A]/90 px-3 py-1.5 rounded-lg border border-black/8 dark:border-[#262626]">
                      Nessuna pubblicazione negli ultimi 7 giorni
                    </p>
                  </div>
                )}

                {/* 7 Interactive Day Columns */}
                <div
                  role="group"
                  aria-label="Pubblicazioni giornaliere degli ultimi 7 giorni"
                  className="relative z-10 grid grid-cols-7 gap-1.5"
                >
                  {dayBuckets.map((bucket, idx) => {
                    const heightPct =
                      bucket.count > 0
                        ? Math.max(16, Math.round((bucket.count / maxBarCount) * 100))
                        : 0;
                    const isFocused = hoveredDayIndex === idx;

                    return (
                      <button
                        key={bucket.key}
                        type="button"
                        onMouseEnter={() => setHoveredDayIndex(idx)}
                        onMouseLeave={() => setHoveredDayIndex(null)}
                        onFocus={() => setHoveredDayIndex(idx)}
                        onBlur={() => setHoveredDayIndex(null)}
                        onClick={() =>
                          setHoveredDayIndex((prev) => (prev === idx ? null : idx))
                        }
                        aria-label={`${bucket.fullLabel}: ${bucket.count} ${
                          bucket.count === 1 ? 'articolo pubblicato' : 'articoli pubblicati'
                        }`}
                        className="group flex flex-col items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#c4f82a] rounded-lg cursor-pointer"
                      >
                        <div className="w-full h-[132px] flex items-end justify-center px-0.5">
                          {bucket.count > 0 ? (
                            <span
                              className={`w-full max-w-[26px] rounded-t-lg rounded-b-[3px] bg-[#84CC16] dark:bg-[#c4f82a] transition-all duration-200 ${
                                isFocused
                                  ? 'brightness-110 shadow-[0_0_16px_rgba(196,248,42,0.35)]'
                                  : 'group-hover:brightness-105'
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className={`w-full max-w-[26px] h-[3px] rounded-full transition-colors ${
                                isFocused
                                  ? 'bg-[#84CC16]/70 dark:bg-[#c4f82a]/65'
                                  : 'bg-black/10 dark:bg-[#2A2A2A]'
                              }`}
                            />
                          )}
                        </div>

                        <div className="flex flex-col items-center leading-tight">
                          <span
                            className={`text-[11px] font-semibold transition-colors ${
                              bucket.isToday || isFocused
                                ? 'text-[#111111] dark:text-[#c4f82a]'
                                : 'text-[#666666] dark:text-[#9A9A9A]'
                            }`}
                          >
                            {bucket.shortWeekday}
                          </span>
                          <span className="text-[10px] text-[#8E8E93] dark:text-[#737373] tabular-nums-clean">
                            {bucket.dayNumber}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Chart 2: Distribuzione per Tema e Territorio (SVG Donut + Essential Legend) */}
        <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] leading-snug">
                Distribuzione per Tema e Territorio
              </h3>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A] mt-0.5 tabular-nums-clean">
                {analyzedArticlesCount > 0
                  ? `Basata su ${analyzedArticlesCount} ${
                      analyzedArticlesCount === 1
                        ? 'articolo pubblicato o salvato'
                        : 'articoli pubblicati e salvati'
                    }`
                  : 'Articoli pubblicati e salvati'}
              </p>
            </div>
          </div>

          {slices.length === 0 ? (
            <div className="flex flex-col sm:flex-row items-center gap-5 py-2">
              <div className="relative w-[132px] h-[132px] shrink-0 flex items-center justify-center">
                <svg
                  viewBox={`0 0 ${donutSize} ${donutSize}`}
                  className="w-full h-full"
                  aria-hidden="true"
                >
                  <circle
                    cx={donutCenter}
                    cy={donutCenter}
                    r={donutRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="16"
                    className="text-black/8 dark:text-[#262626]"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean">
                    0
                  </span>
                  <span className="text-[10px] text-[#737373]">tag</span>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#666666] dark:text-[#9A9A9A] text-center sm:text-left leading-relaxed">
                Pubblica o salva un articolo per visualizzare la ripartizione per tema e territorio.
              </p>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center gap-5">
              {/* Responsive SVG Donut */}
              <div className="relative w-[148px] h-[148px] shrink-0 flex items-center justify-center">
                <svg
                  viewBox={`0 0 ${donutSize} ${donutSize}`}
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={`Distribuzione per tema e territorio: ${slices
                    .map((s) => `${s.label} ${s.percent}%`)
                    .join(', ')}`}
                >
                  <circle
                    cx={donutCenter}
                    cy={donutCenter}
                    r={donutRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="18"
                    className="text-black/6 dark:text-[#262626]"
                  />
                  {donutArcs.map(({ slice, dashArray, dashOffset }) => {
                    const isDimmed = hoveredSliceId !== null && hoveredSliceId !== slice.id;
                    const isActive = hoveredSliceId === slice.id;
                    return (
                      <circle
                        key={slice.id}
                        cx={donutCenter}
                        cy={donutCenter}
                        r={donutRadius}
                        fill="none"
                        strokeWidth={isActive ? 20 : 18}
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="butt"
                        onMouseEnter={() => setHoveredSliceId(slice.id)}
                        onMouseLeave={() => setHoveredSliceId(null)}
                        className={`${slice.strokeClassName} transition-all duration-200 cursor-pointer ${
                          isDimmed ? 'opacity-35' : 'opacity-100'
                        }`}
                      />
                    );
                  })}
                </svg>

                {/* Donut Center Readout */}
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span className="text-lg font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-tight">
                    {activeSlice ? `${activeSlice.percent}%` : totalMentions}
                  </span>
                  <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] truncate max-w-[92px] mt-0.5">
                    {activeSlice
                      ? activeSlice.kind === 'altro'
                        ? activeSlice.label
                        : `#${activeSlice.label}`
                      : 'tag totali'}
                  </span>
                </div>
              </div>

              {/* Essential Interactive Legend */}
              <div className="flex-1 w-full space-y-1.5">
                {slices.map((slice) => {
                  const isActive = hoveredSliceId === slice.id;
                  const rowBody = (
                    <>
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`w-2.5 h-2.5 rounded-[3px] shrink-0 ${slice.swatchClassName}`}
                        />
                        <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                          {slice.kind === 'altro' ? slice.label : `#${slice.label}`}
                        </span>
                        {slice.kind === 'territorio' && (
                          <span className="text-[10px] text-[#737373] dark:text-[#8E8E93] shrink-0">
                            territorio
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-semibold text-[#666666] dark:text-[#A3A3A3] tabular-nums-clean shrink-0">
                        {slice.percent}%
                      </span>
                    </>
                  );

                  if (slice.kind === 'altro') {
                    return (
                      <div
                        key={slice.id}
                        onMouseEnter={() => setHoveredSliceId(slice.id)}
                        onMouseLeave={() => setHoveredSliceId(null)}
                        className={`min-h-[32px] px-2.5 py-1 rounded-lg flex items-center justify-between gap-2 transition-colors ${
                          isActive ? 'bg-black/[0.05] dark:bg-white/[0.06]' : ''
                        }`}
                      >
                        {rowBody}
                      </div>
                    );
                  }

                  return (
                    <button
                      key={slice.id}
                      type="button"
                      onMouseEnter={() => setHoveredSliceId(slice.id)}
                      onMouseLeave={() => setHoveredSliceId(null)}
                      onFocus={() => setHoveredSliceId(slice.id)}
                      onBlur={() => setHoveredSliceId(null)}
                      onClick={() => onSelectTagInFeed(slice.label)}
                      className={`w-full min-h-[34px] px-2.5 py-1 rounded-lg flex items-center justify-between gap-2 transition-colors text-left cursor-pointer ${
                        isActive
                          ? 'bg-black/[0.06] dark:bg-white/[0.08]'
                          : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      {rowBody}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
