import React from 'react';
import { ExternalLink, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CASHTAG_REGEX,
  ECONOMIA_STRIP_CODES,
  MarketQuote,
  formatItalianPercent,
  formatItalianQuote,
  resolveMarketAsset,
  useMarketQuotes,
} from '../services/marketDataService';
import { formatTimeItalian } from '../utils/dateUtils';

interface MarketSparklineProps {
  points: number[];
  positive: boolean;
  width?: number;
  height?: number;
  className?: string;
}

export const MarketSparkline: React.FC<MarketSparklineProps> = ({
  points,
  positive,
  width = 64,
  height = 22,
  className = '',
}) => {
  if (!points || points.length < 2) return null;

  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const padY = 2.5;
  const usableH = height - padY * 2;

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width;
    const y = padY + usableH - ((val - min) / range) * usableH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const strokeColor = positive ? '#84CC16' : '#FB7185';
  const polylinePoints = coords.join(' ');
  const areaPath = `M 0,${height} L ${coords.join(' L ')} L ${width},${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
      className={`overflow-visible shrink-0 ${className}`}
    >
      <path d={areaPath} fill={strokeColor} fillOpacity="0.14" />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />
    </svg>
  );
};

export const EconomiaMarketStrip: React.FC = () => {
  const { quotes, updatedAt, isLiveApi } = useMarketQuotes(ECONOMIA_STRIP_CODES);

  return (
    <section
      aria-label="Mercati in tempo reale · Economia"
      className="space-y-2"
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#84CC16] dark:bg-[#BEF264] shrink-0" />
          <span>Mercati &amp; Macro · #Economia</span>
        </div>

        <span className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/[0.06] border border-black/5 dark:border-white/10 text-[10.5px] font-semibold text-[#666666] dark:text-[#A1A1A6] tabular-nums-clean whitespace-nowrap">
          {isLiveApi ? 'Feed live' : 'Dati mercati aggiornati'} · {formatTimeItalian(updatedAt)}
        </span>
      </div>

      <div className="relative -mx-4 sm:mx-0">
        <div className="flex items-stretch flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pl-4 pr-6 sm:pl-0 sm:pr-8 py-0.5 [mask-image:linear-gradient(to_right,black_0%,black_calc(100%-32px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,black_0%,black_calc(100%-32px),transparent_100%)]">
          {quotes.map((asset) => {
            const isPositive = asset.changePercent >= 0;
            return (
              <a
                key={asset.code}
                href={asset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`${asset.name} — Verifica su ${asset.sourceLabel}`}
                className="group min-w-[162px] sm:min-w-[172px] shrink-0 px-3 py-2 rounded-2xl bg-black/5 dark:bg-white/[0.05] border border-black/5 dark:border-white/10 backdrop-blur-xl hover:border-[#84CC16]/45 dark:hover:border-[#BEF264]/35 active:scale-[0.98] transition-all flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] truncate">
                      {asset.shortName}
                    </p>
                    <p className="text-[10px] font-medium text-[#666666] dark:text-[#9A9A9A] truncate">
                      {asset.exchangeSymbol}
                    </p>
                  </div>

                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums-clean whitespace-nowrap shrink-0 ${
                      isPositive
                        ? 'bg-[#BEF264] text-[#111111]'
                        : 'bg-[#FB7185]/20 text-[#BE123C] dark:text-[#FB7185]'
                    }`}
                  >
                    {formatItalianPercent(asset.changePercent)}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <span className="text-[14px] font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-none">
                    {formatItalianQuote(asset)}
                  </span>
                  <MarketSparkline
                    points={asset.sparkline}
                    positive={isPositive}
                    width={54}
                    height={18}
                  />
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface CitedMarketsSectionProps {
  quotes: MarketQuote[];
  updatedAt: number;
  highlightedCode: string | null;
}

export const CitedMarketsSection: React.FC<CitedMarketsSectionProps> = ({
  quotes,
  updatedAt,
  highlightedCode,
}) => {
  if (quotes.length === 0) return null;

  return (
    <section
      id="mercati-citati-section"
      aria-label="Mercati Citati nell'articolo"
      className="mb-8 max-w-3xl space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#BEF264]" strokeWidth={2.3} />
          <span>Mercati Citati</span>
        </h2>

        <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
          Dati mercati aggiornati · {formatTimeItalian(updatedAt)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {quotes.map((asset) => {
          const isPositive = asset.changePercent >= 0;
          const isHighlighted = highlightedCode === asset.code;

          return (
            <div
              key={asset.code}
              id={`market-card-${asset.code}`}
              className={`p-3.5 rounded-2xl bg-black/5 dark:bg-white/[0.05] backdrop-blur-xl transition-all duration-300 flex flex-col justify-between gap-2.5 ${
                isHighlighted
                  ? 'border-2 border-[#BEF264] ring-4 ring-[#BEF264]/25'
                  : 'border border-black/5 dark:border-white/10'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[#111111] dark:text-[#F5F5F5] truncate">
                    {asset.name}
                  </p>
                  <p className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] truncate">
                    {asset.exchangeSymbol} · ${asset.code}
                  </p>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-0.5 tabular-nums-clean shrink-0 ${
                    isPositive
                      ? 'bg-[#BEF264] text-[#111111]'
                      : 'bg-[#FB7185]/20 text-[#BE123C] dark:text-[#FB7185]'
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp className="w-3 h-3" strokeWidth={2.4} />
                  ) : (
                    <TrendingDown className="w-3 h-3" strokeWidth={2.4} />
                  )}
                  <span>{formatItalianPercent(asset.changePercent)}</span>
                </span>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-tight">
                    {formatItalianQuote(asset)}
                  </p>
                  <a
                    href={asset.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#4D7C0F] dark:text-[#A3E635] hover:underline"
                  >
                    <span>Verifica su {asset.sourceLabel}</span>
                    <ExternalLink className="w-2.5 h-2.5" strokeWidth={2.3} />
                  </a>
                </div>

                <MarketSparkline
                  points={asset.sparkline}
                  positive={isPositive}
                  width={76}
                  height={26}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

interface InlineTickerTextProps {
  text: string;
  quotesMap: Record<string, MarketQuote>;
  onSelectTicker?: (code: string) => void;
}

/**
 * Renders plain text while upgrading recognized $TICKER cashtags (e.g. $LDO, $FTSEMIB, $ISP)
 * into compact interactive pills showing Asset Name + Live Daily % Change.
 */
export const InlineTickerText: React.FC<InlineTickerTextProps> = ({
  text,
  quotesMap,
  onSelectTicker,
}) => {
  if (!text.includes('$')) {
    return <>{text}</>;
  }

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  const regex = new RegExp(CASHTAG_REGEX.source, 'g');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const fullMatch = match[0];
    const rawCode = match[1];
    const matchStart = match.index;

    if (matchStart > lastIndex) {
      nodes.push(text.slice(lastIndex, matchStart));
    }

    const asset = resolveMarketAsset(rawCode);
    if (asset) {
      const quote = quotesMap[asset.code] ?? asset;
      const isPositive = quote.changePercent >= 0;

      nodes.push(
        <button
          key={`${asset.code}-${matchStart}`}
          type="button"
          onClick={() => onSelectTicker?.(asset.code)}
          title={`${quote.name} (${quote.exchangeSymbol}): ${formatItalianQuote(quote)} (${formatItalianPercent(quote.changePercent)})`}
          className={`inline-flex items-baseline gap-1 mx-0.5 px-2 py-0.5 rounded-full align-baseline text-[0.84em] font-semibold leading-none transition-all active:scale-[0.96] cursor-pointer tabular-nums-clean ${
            isPositive
              ? 'bg-[#BEF264]/45 dark:bg-[#BEF264]/20 text-[#111111] dark:text-[#BEF264] border border-[#84CC16]/35 hover:bg-[#BEF264]/70 dark:hover:bg-[#BEF264]/30'
              : 'bg-[#FB7185]/18 dark:bg-[#FB7185]/20 text-[#9F1239] dark:text-[#FB7185] border border-[#FB7185]/35 hover:bg-[#FB7185]/28'
          }`}
        >
          <span>{quote.shortName}</span>
          <span className="font-bold">{formatItalianPercent(quote.changePercent)}</span>
        </button>
      );
    } else {
      nodes.push(fullMatch);
    }

    lastIndex = matchStart + fullMatch.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
};
