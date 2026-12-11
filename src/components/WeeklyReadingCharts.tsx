import React, { useMemo, useState } from 'react';
import { ReadHistoryEntry } from '../types';
import { formatCompactItalianDate } from '../utils/dateUtils';

interface WeeklyReadingChartsProps {
  readHistory: ReadHistoryEntry[];
  onSelectTopic: (topic: string) => void;
}

interface DayBarData {
  key: string;
  shortLetter: string;
  fullLabel: string;
  dateLabel: string;
  count: number;
  isToday: boolean;
  isFuture: boolean;
}

interface TopicSegment {
  label: string;
  count: number;
  percent: number;
  isOther: boolean;
  barClassName: string;
  dotClassName: string;
}

const WEEKDAY_LETTERS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'] as const;
const WEEKDAY_NAMES = [
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
  'Domenica',
] as const;

const SEGMENT_STYLES = [
  {
    bar: 'bg-[#BEF264] dark:bg-[#BEF264]',
    dot: 'bg-[#BEF264] ring-1 ring-[#65A30D]/55 dark:ring-[#BEF264]/40',
  },
  {
    bar: 'bg-[#111111] dark:bg-[#F5F5F5]',
    dot: 'bg-[#111111] dark:bg-[#F5F5F5]',
  },
  {
    bar: 'bg-[#6B7280] dark:bg-[#8E8E93]',
    dot: 'bg-[#6B7280] dark:bg-[#8E8E93]',
  },
  {
    bar: 'bg-[#A3A3A3] dark:bg-[#52525B]',
    dot: 'bg-[#A3A3A3] dark:bg-[#52525B]',
  },
] as const;

function toLocalDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const WeeklyReadingCharts: React.FC<WeeklyReadingChartsProps> = ({
  readHistory,
  onSelectTopic,
}) => {
  const [activeDayIndex, setActiveDayIndex] = useState<number | null>(null);

  const { dayBars, maxDayCount, peakCount, todayIndex, totalWeekReads } = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayKey = toLocalDayKey(todayStart);

    // Monday-first week offset (0 = Lun ... 6 = Dom)
    const jsDay = todayStart.getDay();
    const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
    const monday = new Date(todayStart);
    monday.setDate(todayStart.getDate() + mondayOffset);

    const countsByDayKey = new Map<string, number>();
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    readHistory.forEach((entry) => {
      if (entry.readAt < sevenDaysAgo) return;
      const key = toLocalDayKey(new Date(entry.readAt));
      countsByDayKey.set(key, (countsByDayKey.get(key) ?? 0) + 1);
    });

    let foundTodayIdx = 0;
    const bars: DayBarData[] = WEEKDAY_LETTERS.map((letter, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = toLocalDayKey(d);
      const isToday = key === todayKey;
      if (isToday) foundTodayIdx = idx;

      return {
        key,
        shortLetter: letter,
        fullLabel: WEEKDAY_NAMES[idx],
        dateLabel: formatCompactItalianDate(d),
        count: countsByDayKey.get(key) ?? 0,
        isToday,
        isFuture: d.getTime() > todayStart.getTime(),
      };
    });

    const peak = Math.max(0, ...bars.map((b) => b.count));
    const total = bars.reduce((sum, b) => sum + b.count, 0);

    return {
      dayBars: bars,
      maxDayCount: Math.max(1, peak),
      peakCount: peak,
      todayIndex: foundTodayIdx,
      totalWeekReads: total,
    };
  }, [readHistory]);

  const { topicSegments, totalTopicCount } = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const counts = new Map<string, number>();

    readHistory.forEach((entry) => {
      if (entry.readAt < sevenDaysAgo) return;
      entry.tags.forEach((tag) => {
        const clean = tag.trim();
        if (!clean) return;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      });
    });

    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((sum, [, c]) => sum + c, 0);
    if (total === 0) {
      return { topicSegments: [] as TopicSegment[], totalTopicCount: 0 };
    }

    const grouped: { label: string; count: number; isOther: boolean }[] = [];
    if (sorted.length <= 4) {
      sorted.forEach(([label, count]) => grouped.push({ label, count, isOther: false }));
    } else {
      sorted.slice(0, 3).forEach(([label, count]) => grouped.push({ label, count, isOther: false }));
      const restCount = sorted.slice(3).reduce((sum, [, c]) => sum + c, 0);
      if (restCount > 0) {
        grouped.push({ label: 'Altri', count: restCount, isOther: true });
      }
    }

    const segments: TopicSegment[] = grouped.map((item, idx) => {
      const style = SEGMENT_STYLES[Math.min(idx, SEGMENT_STYLES.length - 1)];
      return {
        label: item.label,
        count: item.count,
        percent: Math.max(1, Math.round((item.count / total) * 100)),
        isOther: item.isOther,
        barClassName: style.bar,
        dotClassName: style.dot,
      };
    });

    return { topicSegments: segments, totalTopicCount: total };
  }, [readHistory]);

  const inspectedDay = dayBars[activeDayIndex ?? todayIndex] ?? dayBars[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
      {/* Chart 1: Weekly Activity Bar Chart ("Ritmo Settimanale" · Lun–Dom) */}
      <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8 p-4 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Ritmo Settimanale
            </p>
            <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean mt-0.5">
              {inspectedDay ? (
                <>
                  <span>{inspectedDay.dateLabel}</span>
                  <span className="mx-1.5 opacity-40 font-normal">·</span>
                  <span className="text-[#3F6212] dark:text-[#BEF264]">
                    {inspectedDay.count}{' '}
                    {inspectedDay.count === 1 ? 'articolo' : 'articoli'}
                  </span>
                </>
              ) : (
                'Lun–Dom'
              )}
            </p>
          </div>

          <span className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean whitespace-nowrap">
            {totalWeekReads} {totalWeekReads === 1 ? 'lettura' : 'letture'}
          </span>
        </div>

        {/* 7 Vertical Pill-Bars (Apple Health / Screen Time proportions) */}
        <div
          role="group"
          aria-label="Ritmo di lettura settimanale da Lunedì a Domenica"
          className="grid grid-cols-7 gap-1.5 items-end pt-2"
        >
          {dayBars.map((day, idx) => {
            const isPeak = peakCount > 0 && day.count === peakCount;
            const isHighlighted = day.isToday || isPeak;
            const isSelected = activeDayIndex === idx;
            const barHeightPct =
              day.count > 0 ? Math.max(22, Math.round((day.count / maxDayCount) * 100)) : 0;

            return (
              <button
                key={day.key}
                type="button"
                onMouseEnter={() => setActiveDayIndex(idx)}
                onMouseLeave={() => setActiveDayIndex(null)}
                onFocus={() => setActiveDayIndex(idx)}
                onBlur={() => setActiveDayIndex(null)}
                onClick={() => setActiveDayIndex((curr) => (curr === idx ? null : idx))}
                aria-label={`${day.fullLabel} (${day.dateLabel}): ${day.count} ${
                  day.count === 1 ? 'articolo letto' : 'articoli letti'
                }`}
                aria-pressed={isSelected}
                className="group relative flex flex-col items-center gap-2 min-h-[44px] py-0.5 rounded-xl focus-visible:outline-2 focus-visible:outline-[#84CC16] cursor-pointer active:scale-[0.97] ios-spring-nav transition-transform"
              >
                {/* Floating count badge on hover/tap */}
                <span
                  aria-hidden="true"
                  className={`text-[10px] font-bold tabular-nums-clean leading-none transition-opacity duration-150 ${
                    isSelected || (activeDayIndex === null && isPeak && day.count > 0)
                      ? 'opacity-100 text-[#111111] dark:text-[#BEF264]'
                      : 'opacity-0 group-hover:opacity-100 text-[#666666] dark:text-[#A1A1A6]'
                  }`}
                >
                  {day.count}
                </span>

                {/* Pill-Bar Track */}
                <div className="w-full max-w-[20px] h-[72px] rounded-full bg-black/[0.05] dark:bg-white/[0.07] p-[2px] flex items-end overflow-hidden">
                  {day.count > 0 ? (
                    <span
                      className={`w-full rounded-full transition-all duration-300 ios-spring-nav ${
                        isHighlighted
                          ? 'bg-[#BEF264] shadow-[0_2px_10px_rgba(190,242,100,0.35)]'
                          : 'bg-[#111111]/80 dark:bg-[#F5F5F5]/80'
                      } ${isSelected ? 'brightness-95 dark:brightness-110' : ''}`}
                      style={{ height: `${barHeightPct}%` }}
                    />
                  ) : (
                    <span
                      className={`w-full h-[4px] rounded-full ${
                        day.isToday
                          ? 'bg-[#BEF264]'
                          : day.isFuture
                          ? 'bg-transparent'
                          : 'bg-black/10 dark:bg-white/12'
                      }`}
                    />
                  )}
                </div>

                {/* Day Initial Pill */}
                <span
                  className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center leading-none transition-colors ${
                    day.isToday
                      ? 'bg-[#BEF264] text-[#111111]'
                      : isSelected
                      ? 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111]'
                      : 'text-[#666666] dark:text-[#9A9A9A]'
                  }`}
                >
                  {day.shortLetter}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart 2: iOS Storage-Style Topic Breakdown Bar ("Temi Approfonditi") */}
      <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8 p-4 flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Temi Approfonditi
            </p>
            <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] mt-0.5">
              {topicSegments.length > 0
                ? `In testa #${topicSegments[0].label}`
                : 'Distribuzione settimanale'}
            </p>
          </div>

          {totalTopicCount > 0 && (
            <span className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean whitespace-nowrap">
              {topicSegments.length} {topicSegments.length === 1 ? 'tema' : 'temi'}
            </span>
          )}
        </div>

        {/* Horizontal Segmented Storage Bar */}
        <div className="space-y-4">
          <div
            role="img"
            aria-label={
              topicSegments.length > 0
                ? `Temi approfonditi: ${topicSegments
                    .map((s) => `${s.label} ${s.percent}%`)
                    .join(', ')}`
                : 'Nessun tema registrato negli ultimi 7 giorni'
            }
            className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-black/[0.06] dark:bg-white/[0.08]"
          >
            {topicSegments.map((seg) => (
              <div
                key={seg.label}
                className={`h-full transition-all duration-300 ios-spring-nav first:rounded-l-full last:rounded-r-full ${seg.barClassName}`}
                style={{ width: `${(seg.count / totalTopicCount) * 100}%` }}
                title={`${seg.label}: ${seg.percent}% (${seg.count})`}
              />
            ))}
          </div>

          {/* Compact 2-Column Dot Legend */}
          {topicSegments.length > 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              {topicSegments.map((seg) => {
                const content = (
                  <>
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dotClassName}`}
                      />
                      <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                        {seg.isOther ? seg.label : `#${seg.label}`}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean shrink-0">
                      {seg.percent}%
                    </span>
                  </>
                );

                if (seg.isOther) {
                  return (
                    <div
                      key={seg.label}
                      className="min-h-[34px] px-2 py-1 rounded-xl flex items-center justify-between gap-2"
                    >
                      {content}
                    </div>
                  );
                }

                return (
                  <button
                    key={seg.label}
                    type="button"
                    onClick={() => onSelectTopic(seg.label)}
                    className="min-h-[34px] px-2 py-1 rounded-xl hover:bg-black/[0.05] dark:hover:bg-white/[0.06] active:scale-[0.97] ios-spring-nav transition-all flex items-center justify-between gap-2 cursor-pointer text-left"
                  >
                    {content}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Apri un articolo in Prima Pagina per visualizzare la distribuzione dei tuoi temi.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
