import React from 'react';
import { ExternalLink, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CASHTAG_REGEX,
  ECONOMIA_STRIP_CODES,
  MarketDataStatus,
  MarketQuote,
  formatItalianPercent,
  formatItalianQuote,
  formatMarketDataTimestamp,
  resolveMarketAsset,
  useMarketQuotes,
} from '../services/marketDataService';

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

function formatStatusBadgeLabel(
  status: MarketDataStatus,
  updatedAt: number | null,
  isLoading: boolean
): string {
  if (isLoading && updatedAt === null) {
    return 'Caricamento dati...';
  }
  const timeText = formatMarketDataTimestamp(updatedAt);
  if (status === 'unavailable') {
    return 'Dati non disponibili';
  }
  if (status === 'closed') {
    return timeText ? `Chiusura mercato · ${timeText}` : 'Chiusura mercato';
  }
  return timeText ? `Ultimo dato · ${timeText}` : 'Dati live';
}

export const EconomiaMarketStrip: React.FC = () => {
  const { quotes, updatedAt, isLoading, marketStatusSummary, refresh } =
    useMarketQuotes(ECONOMIA_STRIP_CODES);

  const statusText = formatStatusBadgeLabel(marketStatusSummary, updatedAt, isLoading);

  return (
    <section aria-label="Mercati reali · Economia" className="space-y-2">
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              marketStatusSummary === 'unavailable'
                ? 'bg-[#A1A1AA]'
                : marketStatusSummary === 'closed'
                ? 'bg-amber-400'
                : 'bg-[#84CC16] dark:bg-[#BEF264]'
            }`}
          />
          <span>Mercati &amp; Macro · Economia</span>
        </div>

        <div className="inline-flex items-center gap-1.5 shrink-0">
          <span className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/[0.06] border border-black/5 dark:border-white/10 text-[10.5px] font-semibold text-[#666666] dark:text-[#A1A1A6] tabular-nums-clean whitespace-nowrap">
            {statusText}
          </span>

          <button
            type="button"
            onClick={refresh}
            disabled={isLoading}
            aria-label="Aggiorna dati mercati"
            title="Aggiorna dati mercati"
            className="w-6 h-6 rounded-full bg-black/5 dark:bg-white/[0.06] border border-black/5 dark:border-white/10 text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#BEF264] active:scale-[0.94] disabled:opacity-60 transition-all inline-flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} strokeWidth={2.25} />
          </button>
        </div>
      </div>

      <div className="relative -mx-4 sm:mx-0">
        <div className="flex items-stretch flex-nowrap gap-2.5 overflow-x-auto no-scrollbar pl-4 pr-6 sm:pl-0 sm:pr-8 py-1 [mask-image:linear-gradient(to_right,black_0%,black_calc(100%-36px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,black_0%,black_calc(100%-36px),transparent_100%)]">
          {quotes.map((asset) => {
            const hasRealData = asset.price !== null && asset.changePercent !== null;
            const isPositive = (asset.changePercent ?? 0) >= 0;
            const isCardLoading = asset.marketStatus === 'loading';

            return (
              <a
                key={asset.code}
                href={asset.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`${asset.name} — Verifica su ${asset.sourceLabel}`}
                className="group min-w-[168px] sm:min-w-[178px] shrink-0 px-3.5 py-2.5 rounded-2xl liquid-glass-control hover:border-[#84CC16]/45 dark:hover:border-[#BEF264]/40 active:scale-[0.97] ios-spring-nav transition-all flex flex-col justify-between gap-2"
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

                  {isCardLoading ? (
                    <span className="h-4 w-11 rounded-full bg-black/8 dark:bg-white/10 animate-pulse shrink-0" />
                  ) : hasRealData ? (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums-clean whitespace-nowrap shrink-0 ${
                        isPositive
                          ? 'bg-[#BEF264] text-[#111111]'
                          : 'bg-[#FB7185]/20 text-[#BE123C] dark:text-[#FB7185]'
                      }`}
                    >
                      {formatItalianPercent(asset.changePercent)}
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded-full bg-black/6 dark:bg-white/10 text-[9.5px] font-semibold text-[#666666] dark:text-[#9A9A9A] whitespace-nowrap shrink-0">
                      N/D
                    </span>
                  )}
                </div>

                {isCardLoading ? (
                  <div className="flex items-end justify-between gap-2">
                    <span className="h-4 w-16 rounded bg-black/8 dark:bg-white/10 animate-pulse" />
                    <span className="h-4 w-12 rounded bg-black/6 dark:bg-white/8 animate-pulse" />
                  </div>
                ) : hasRealData ? (
                  <div className="space-y-1">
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
                    {asset.marketStatus === 'closed' && (
                      <p className="text-[9.5px] font-medium text-[#666666] dark:text-[#8E8E93] tabular-nums-clean truncate">
                        Chiusura{asset.dataTimestamp ? ` · ${formatMarketDataTimestamp(asset.dataTimestamp)}` : ''}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A]">
                    Dati non disponibili
                  </p>
                )}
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
  updatedAt: number | null;
  marketStatusSummary?: MarketDataStatus;
  isLoading?: boolean;
  onRefresh?: () => void;
  highlightedCode: string | null;
}

export const CitedMarketsSection: React.FC<CitedMarketsSectionProps> = ({
  quotes,
  updatedAt,
  marketStatusSummary = 'live',
  isLoading = false,
  onRefresh,
  highlightedCode,
}) => {
  if (quotes.length === 0) return null;

  const statusText = formatStatusBadgeLabel(marketStatusSummary, updatedAt, isLoading);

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

        <div className="inline-flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
            {statusText}
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Aggiorna quotazioni citate"
              title="Aggiorna quotazioni"
              className="w-6 h-6 rounded-full bg-black/5 dark:bg-white/[0.06] text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#BEF264] inline-flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {quotes.map((asset) => {
          const hasPrice = asset.price !== null && asset.changePercent !== null;
          const isCardLoading = asset.marketStatus === 'loading';
          const isPositive = (asset.changePercent ?? 0) >= 0;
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
                    {asset.exchangeSymbol} · {asset.exchange}
                  </p>
                </div>

                {isCardLoading ? (
                  <span className="h-5 w-14 rounded-full bg-black/8 dark:bg-white/10 animate-pulse shrink-0" />
                ) : hasPrice ? (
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
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-black/6 dark:bg-white/10 text-[10.5px] font-semibold text-[#666666] dark:text-[#A1A1A6] shrink-0">
                    {asset.exchange}
                  </span>
                )}
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  {isCardLoading ? (
                    <div className="h-5 w-24 rounded bg-black/8 dark:bg-white/10 animate-pulse mb-1" />
                  ) : hasPrice ? (
                    <div className="flex items-baseline gap-2">
                      <p className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean leading-tight">
                        {formatItalianQuote(asset)}
                      </p>
                      {asset.marketStatus === 'closed' && (
                        <span className="text-[10px] font-medium text-[#666666] dark:text-[#8E8E93]">
                          Chiusura
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A]">
                      Dati non disponibili
                    </p>
                  )}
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

                {hasPrice && asset.sparkline.length >= 2 && (
                  <MarketSparkline
                    points={asset.sparkline}
                    positive={isPositive}
                    width={76}
                    height={26}
                  />
                )}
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
 * into compact interactive pills showing Asset Name + Real Daily % Change when available.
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
      const quote = quotesMap[asset.code];
      const hasRealPrice = quote && quote.price !== null && quote.changePercent !== null;
      const isPositive = (quote?.changePercent ?? 0) >= 0;

      nodes.push(
        <button
          key={`${asset.code}-${matchStart}`}
          type="button"
          onClick={() => onSelectTicker?.(asset.code)}
          title={
            hasRealPrice
              ? `${asset.name} (${asset.exchangeSymbol}): ${formatItalianQuote(quote)} (${formatItalianPercent(quote.changePercent)})`
              : `${asset.name} (${asset.exchangeSymbol})`
          }
          className={`inline-flex items-baseline gap-1 mx-0.5 px-2 py-0.5 rounded-full align-baseline text-[0.84em] font-semibold leading-none transition-all active:scale-[0.96] cursor-pointer tabular-nums-clean ${
            hasRealPrice
              ? isPositive
                ? 'bg-[#BEF264]/45 dark:bg-[#BEF264]/20 text-[#111111] dark:text-[#BEF264] border border-[#84CC16]/35 hover:bg-[#BEF264]/70 dark:hover:bg-[#BEF264]/30'
                : 'bg-[#FB7185]/18 dark:bg-[#FB7185]/20 text-[#9F1239] dark:text-[#FB7185] border border-[#FB7185]/35 hover:bg-[#FB7185]/28'
              : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] border border-black/10 dark:border-white/15 hover:bg-black/10 dark:hover:bg-white/15'
          }`}
        >
          <span>{asset.shortName}</span>
          {hasRealPrice && (
            <span className="font-bold">{formatItalianPercent(quote.changePercent)}</span>
          )}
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
