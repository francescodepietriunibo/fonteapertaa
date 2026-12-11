import { useCallback, useEffect, useMemo, useState } from 'react';
import { Article } from '../types';

export type MarketCategory = 'index' | 'stock-it' | 'stock-us' | 'fx' | 'bond' | 'commodity' | 'crypto';

export interface MarketAsset {
  /** Canonical cashtag code without '$', e.g. 'LDO', 'FTSEMIB', 'ISP', 'AAPL' */
  code: string;
  /** Exchange symbol shown on cards, e.g. 'LDO.MI', 'FTSEMIB.MI', 'AAPL' */
  exchangeSymbol: string;
  /** Full company or instrument name */
  name: string;
  /** Compact inline label, e.g. 'Leonardo', 'FTSE MIB', 'Intesa' */
  shortName: string;
  category: MarketCategory;
  exchange: string;
  sourceLabel: string;
  sourceUrl: string;
  currencySymbol?: string;
  unitSuffix?: string;
  decimals: number;
  price: number;
  changePercent: number;
  sparkline: number[];
  aliases: string[];
  twelveDataSymbol?: string;
  finnhubSymbol?: string;
}

export interface MarketQuote extends MarketAsset {
  updatedAt: number;
  isLiveApi: boolean;
}

export const MARKET_CATALOG: MarketAsset[] = [
  // Macro & Indices for #Economia Strip
  {
    code: 'FTSEMIB',
    exchangeSymbol: 'FTSEMIB.MI',
    name: 'FTSE MIB (Piazza Affari)',
    shortName: 'FTSE MIB',
    category: 'index',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/indici/indici-in-continua/dettaglio.html?indexCode=FTSEMIB',
    unitSuffix: 'pt',
    decimals: 0,
    price: 38642,
    changePercent: 0.84,
    sparkline: [38190, 38260, 38240, 38385, 38410, 38530, 38495, 38642],
    aliases: ['ftse mib', 'piazza affari', 'borsa milano', 'milano', 'indice italiano', 'ftsemib.mi'],
    twelveDataSymbol: 'FTSEMIB',
  },
  {
    code: 'SPX',
    exchangeSymbol: 'S&P 500',
    name: 'S&P 500 Index',
    shortName: 'S&P 500',
    category: 'index',
    exchange: 'NYSE / S&P',
    sourceLabel: 'S&P Global',
    sourceUrl: 'https://www.spglobal.com/spdji/en/indices/equity/sp-500/',
    unitSuffix: 'pt',
    decimals: 0,
    price: 5984,
    changePercent: 0.52,
    sparkline: [5938, 5946, 5941, 5958, 5966, 5972, 5968, 5984],
    aliases: ['s&p 500', 'sp500', 'wall street', 'indice usa', 'gspc'],
    twelveDataSymbol: 'SPX',
  },
  {
    code: 'EURUSD',
    exchangeSymbol: 'EUR/USD',
    name: 'Euro / Dollaro USA',
    shortName: 'EUR/USD',
    category: 'fx',
    exchange: 'BCE · Cambio',
    sourceLabel: 'BCE',
    sourceUrl: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html',
    decimals: 4,
    price: 1.0842,
    changePercent: -0.18,
    sparkline: [1.0871, 1.0865, 1.0868, 1.0854, 1.0849, 1.0852, 1.0846, 1.0842],
    aliases: ['euro dollaro', 'eur/usd', 'cambio euro', 'valuta', 'forex'],
    twelveDataSymbol: 'EUR/USD',
    finnhubSymbol: 'OANDA:EUR_USD',
  },
  {
    code: 'BTPBUND',
    exchangeSymbol: 'BTP-Bund 10Y',
    name: 'Spread BTP-Bund 10 anni',
    shortName: 'Spread BTP-Bund',
    category: 'bond',
    exchange: 'MTS / BCE',
    sourceLabel: 'Borsa Italiana · BTP',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/obbligazioni/mot/btp/lista.html',
    unitSuffix: 'pb',
    decimals: 0,
    price: 114,
    changePercent: -2.4,
    sparkline: [119, 118, 117, 117, 116, 115, 115, 114],
    aliases: ['spread', 'btp', 'bund', 'btp-bund', 'titoli di stato', 'debito'],
  },
  {
    code: 'GOLD',
    exchangeSymbol: 'XAU/USD',
    name: 'Oro Spot (oncia)',
    shortName: 'Oro',
    category: 'commodity',
    exchange: 'LBMA Spot',
    sourceLabel: 'LBMA',
    sourceUrl: 'https://www.lbma.org.uk/prices-and-data/precious-metal-prices',
    currencySymbol: '$',
    decimals: 0,
    price: 2742,
    changePercent: 0.67,
    sparkline: [2714, 2720, 2718, 2726, 2731, 2729, 2736, 2742],
    aliases: ['oro', 'gold', 'xau', 'metalli preziosi'],
    twelveDataSymbol: 'XAU/USD',
    finnhubSymbol: 'OANDA:XAU_USD',
  },
  {
    code: 'BTC',
    exchangeSymbol: 'BTC/USD',
    name: 'Bitcoin',
    shortName: 'Bitcoin',
    category: 'crypto',
    exchange: 'Mercato Spot',
    sourceLabel: 'Mercato Spot',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/etc-etn.html',
    currencySymbol: '$',
    decimals: 0,
    price: 94280,
    changePercent: 1.92,
    sparkline: [91800, 92450, 92100, 93020, 93400, 93180, 93900, 94280],
    aliases: ['bitcoin', 'btc', 'crypto', 'criptovalute'],
    twelveDataSymbol: 'BTC/USD',
    finnhubSymbol: 'BINANCE:BTCUSDT',
  },

  // Borsa Italiana Blue Chips (FTSE MIB)
  {
    code: 'LDO',
    exchangeSymbol: 'LDO.MI',
    name: 'Leonardo S.p.A.',
    shortName: 'Leonardo',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0003856405.html',
    currencySymbol: '€',
    decimals: 2,
    price: 28.46,
    changePercent: 2.15,
    sparkline: [27.72, 27.85, 27.94, 28.02, 28.18, 28.12, 28.34, 28.46],
    aliases: ['leonardo', 'leonardo spa', 'difesa', 'aerospazio', 'ldo.mi'],
    twelveDataSymbol: 'LDO:MTA',
    finnhubSymbol: 'LDO.MI',
  },
  {
    code: 'ISP',
    exchangeSymbol: 'ISP.MI',
    name: 'Intesa Sanpaolo',
    shortName: 'Intesa Sanpaolo',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0000072618.html',
    currencySymbol: '€',
    decimals: 2,
    price: 4.18,
    changePercent: 1.24,
    sparkline: [4.11, 4.12, 4.13, 4.14, 4.15, 4.16, 4.17, 4.18],
    aliases: ['intesa', 'intesa sanpaolo', 'sanpaolo', 'banche', 'isp.mi'],
    twelveDataSymbol: 'ISP:MTA',
    finnhubSymbol: 'ISP.MI',
  },
  {
    code: 'UCG',
    exchangeSymbol: 'UCG.MI',
    name: 'UniCredit S.p.A.',
    shortName: 'UniCredit',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0005239360.html',
    currencySymbol: '€',
    decimals: 2,
    price: 42.9,
    changePercent: 1.68,
    sparkline: [42.05, 42.18, 42.3, 42.44, 42.52, 42.7, 42.81, 42.9],
    aliases: ['unicredit', 'banche', 'credito', 'ucg.mi'],
    twelveDataSymbol: 'UCG:MTA',
    finnhubSymbol: 'UCG.MI',
  },
  {
    code: 'ENI',
    exchangeSymbol: 'ENI.MI',
    name: 'Eni S.p.A.',
    shortName: 'Eni',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0003132476.html',
    currencySymbol: '€',
    decimals: 2,
    price: 14.12,
    changePercent: -0.42,
    sparkline: [14.24, 14.21, 14.19, 14.22, 14.17, 14.15, 14.14, 14.12],
    aliases: ['eni', 'energia', 'petrolio', 'gas', 'eni.mi'],
    twelveDataSymbol: 'ENI:MTA',
    finnhubSymbol: 'ENI.MI',
  },
  {
    code: 'ENEL',
    exchangeSymbol: 'ENEL.MI',
    name: 'Enel S.p.A.',
    shortName: 'Enel',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0003128367.html',
    currencySymbol: '€',
    decimals: 2,
    price: 7.08,
    changePercent: 0.57,
    sparkline: [7.01, 7.02, 7.04, 7.03, 7.05, 7.06, 7.07, 7.08],
    aliases: ['enel', 'elettricità', 'rinnovabili', 'enel.mi'],
    twelveDataSymbol: 'ENEL:MTA',
    finnhubSymbol: 'ENEL.MI',
  },
  {
    code: 'RACE',
    exchangeSymbol: 'RACE.MI',
    name: 'Ferrari N.V.',
    shortName: 'Ferrari',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/NL0011585146.html',
    currencySymbol: '€',
    decimals: 2,
    price: 438.2,
    changePercent: 0.95,
    sparkline: [433.4, 434.1, 435.0, 434.6, 436.2, 437.0, 437.5, 438.2],
    aliases: ['ferrari', 'maranello', 'lusso', 'automotive', 'race.mi'],
    twelveDataSymbol: 'RACE:MTA',
    finnhubSymbol: 'RACE.MI',
  },
  {
    code: 'STLAM',
    exchangeSymbol: 'STLAM.MI',
    name: 'Stellantis N.V.',
    shortName: 'Stellantis',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/NL00150001Q9.html',
    currencySymbol: '€',
    decimals: 2,
    price: 12.64,
    changePercent: -1.35,
    sparkline: [12.92, 12.88, 12.84, 12.79, 12.76, 12.72, 12.68, 12.64],
    aliases: ['stellantis', 'fiat', 'auto', 'automotive', 'torino', 'stlam.mi'],
    twelveDataSymbol: 'STLAM:MTA',
    finnhubSymbol: 'STLAM.MI',
  },
  {
    code: 'G',
    exchangeSymbol: 'G.MI',
    name: 'Assicurazioni Generali',
    shortName: 'Generali',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0000062072.html',
    currencySymbol: '€',
    decimals: 2,
    price: 27.85,
    changePercent: 0.61,
    sparkline: [27.58, 27.62, 27.66, 27.7, 27.74, 27.78, 27.81, 27.85],
    aliases: ['generali', 'assicurazioni generali', 'trieste', 'g.mi'],
    twelveDataSymbol: 'G:MTA',
    finnhubSymbol: 'G.MI',
  },
  {
    code: 'PST',
    exchangeSymbol: 'PST.MI',
    name: 'Poste Italiane S.p.A.',
    shortName: 'Poste Italiane',
    category: 'stock-it',
    exchange: 'Borsa Italiana',
    sourceLabel: 'Borsa Italiana',
    sourceUrl: 'https://www.borsaitaliana.it/borsa/azioni/scheda/IT0003796171.html',
    currencySymbol: '€',
    decimals: 2,
    price: 13.94,
    changePercent: 0.43,
    sparkline: [13.85, 13.87, 13.88, 13.89, 13.91, 13.9, 13.92, 13.94],
    aliases: ['poste', 'poste italiane', 'pst.mi'],
    twelveDataSymbol: 'PST:MTA',
    finnhubSymbol: 'PST.MI',
  },

  // Global Tech & Equities (NASDAQ / NYSE)
  {
    code: 'AAPL',
    exchangeSymbol: 'AAPL',
    name: 'Apple Inc.',
    shortName: 'Apple',
    category: 'stock-us',
    exchange: 'NASDAQ',
    sourceLabel: 'NASDAQ',
    sourceUrl: 'https://www.nasdaq.com/market-activity/stocks/aapl',
    currencySymbol: '$',
    decimals: 2,
    price: 234.8,
    changePercent: 0.74,
    sparkline: [232.6, 233.1, 232.9, 233.5, 234.0, 234.2, 234.5, 234.8],
    aliases: ['apple', 'iphone', 'cupertino', 'big tech'],
    twelveDataSymbol: 'AAPL',
    finnhubSymbol: 'AAPL',
  },
  {
    code: 'NVDA',
    exchangeSymbol: 'NVDA',
    name: 'NVIDIA Corporation',
    shortName: 'NVIDIA',
    category: 'stock-us',
    exchange: 'NASDAQ',
    sourceLabel: 'NASDAQ',
    sourceUrl: 'https://www.nasdaq.com/market-activity/stocks/nvda',
    currencySymbol: '$',
    decimals: 2,
    price: 142.6,
    changePercent: 2.88,
    sparkline: [138.1, 138.9, 139.4, 140.2, 140.8, 141.5, 142.1, 142.6],
    aliases: ['nvidia', 'semiconduttori', 'chip', 'gpu'],
    twelveDataSymbol: 'NVDA',
    finnhubSymbol: 'NVDA',
  },
  {
    code: 'MSFT',
    exchangeSymbol: 'MSFT',
    name: 'Microsoft Corporation',
    shortName: 'Microsoft',
    category: 'stock-us',
    exchange: 'NASDAQ',
    sourceLabel: 'NASDAQ',
    sourceUrl: 'https://www.nasdaq.com/market-activity/stocks/msft',
    currencySymbol: '$',
    decimals: 2,
    price: 431.15,
    changePercent: 0.39,
    sparkline: [429.2, 429.6, 429.9, 430.1, 430.4, 430.7, 430.9, 431.15],
    aliases: ['microsoft', 'cloud', 'azure'],
    twelveDataSymbol: 'MSFT',
    finnhubSymbol: 'MSFT',
  },
  {
    code: 'TSLA',
    exchangeSymbol: 'TSLA',
    name: 'Tesla, Inc.',
    shortName: 'Tesla',
    category: 'stock-us',
    exchange: 'NASDAQ',
    sourceLabel: 'NASDAQ',
    sourceUrl: 'https://www.nasdaq.com/market-activity/stocks/tsla',
    currencySymbol: '$',
    decimals: 2,
    price: 346.9,
    changePercent: -1.72,
    sparkline: [353.8, 352.4, 351.9, 350.6, 349.8, 348.7, 347.9, 346.9],
    aliases: ['tesla', 'auto elettriche', 'ev'],
    twelveDataSymbol: 'TSLA',
    finnhubSymbol: 'TSLA',
  },
];

export const ECONOMIA_STRIP_CODES = [
  'FTSEMIB',
  'SPX',
  'EURUSD',
  'BTPBUND',
  'GOLD',
  'BTC',
] as const;

const ASSET_BY_CODE = new Map<string, MarketAsset>(
  MARKET_CATALOG.map((asset) => [asset.code.toUpperCase(), asset])
);

const ASSET_BY_EXCHANGE_SYMBOL = new Map<string, MarketAsset>(
  MARKET_CATALOG.map((asset) => [asset.exchangeSymbol.toUpperCase(), asset])
);

export function resolveMarketAsset(rawTicker: string): MarketAsset | undefined {
  const cleaned = rawTicker.trim().replace(/^\$/, '').toUpperCase();
  if (!cleaned) return undefined;
  const exact = ASSET_BY_CODE.get(cleaned) ?? ASSET_BY_EXCHANGE_SYMBOL.get(cleaned);
  if (exact) return exact;
  // Handle exchange suffix e.g. LDO.MI -> LDO
  const base = cleaned.split('.')[0];
  return ASSET_BY_CODE.get(base);
}

export function searchMarketCatalog(query: string): MarketAsset[] {
  const q = query.trim().toLowerCase().replace(/^\$/, '');
  if (!q) return MARKET_CATALOG;

  return MARKET_CATALOG.filter((asset) => {
    if (asset.code.toLowerCase().includes(q)) return true;
    if (asset.exchangeSymbol.toLowerCase().includes(q)) return true;
    if (asset.name.toLowerCase().includes(q)) return true;
    if (asset.shortName.toLowerCase().includes(q)) return true;
    if (asset.exchange.toLowerCase().includes(q)) return true;
    if (asset.aliases.some((alias) => alias.toLowerCase().includes(q))) return true;
    return false;
  });
}

/** Matches $LDO, $FTSEMIB, $LDO.MI, $EURUSD, $G etc. */
export const CASHTAG_REGEX = /\$([A-Za-z][A-Za-z0-9.]{0,11})\b/g;

export function extractTickersFromText(text: string): string[] {
  if (!text) return [];
  const found: string[] = [];
  const seen = new Set<string>();
  const matches = text.matchAll(CASHTAG_REGEX);
  for (const match of matches) {
    const asset = resolveMarketAsset(match[1]);
    if (asset && !seen.has(asset.code)) {
      seen.add(asset.code);
      found.push(asset.code);
    }
  }
  return found;
}

export function collectArticleTickers(article: Article): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  const pushCode = (raw: string) => {
    const asset = resolveMarketAsset(raw);
    if (asset && !seen.has(asset.code)) {
      seen.add(asset.code);
      ordered.push(asset.code);
    }
  };

  article.marketTickers?.forEach(pushCode);

  const textChunks: string[] = [
    article.summary,
    ...article.sections.map((s) => `${s.heading ?? ''} ${s.content}`),
    ...(article.liveUpdates ?? []).map((lu) => `${lu.headline ?? ''} ${lu.text}`),
  ];

  textChunks.forEach((chunk) => {
    extractTickersFromText(chunk).forEach(pushCode);
  });

  return ordered;
}

export function formatItalianQuote(
  asset: Pick<MarketAsset, 'price' | 'decimals' | 'currencySymbol' | 'unitSuffix'>
): string {
  const formatter = new Intl.NumberFormat('it-IT', {
    useGrouping: 'always',
    minimumFractionDigits: asset.decimals,
    maximumFractionDigits: asset.decimals,
  });
  const formattedNum = formatter.format(asset.price);
  if (asset.currencySymbol) {
    return `${formattedNum} ${asset.currencySymbol}`;
  }
  if (asset.unitSuffix) {
    return `${formattedNum} ${asset.unitSuffix}`;
  }
  return formattedNum;
}

export function formatItalianPercent(changePercent: number): string {
  const sign = changePercent >= 0 ? '+' : '';
  const formatter = new Intl.NumberFormat('it-IT', {
    useGrouping: 'always',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${formatter.format(changePercent)}%`;
}

// In-memory cache & quota cooldown so navigating stays instant and quota limits fall back gracefully
const quoteCache = new Map<string, MarketQuote>();
const CACHE_TTL_MS = 120_000;
const QUOTA_COOLDOWN_MS = 5 * 60_000;
let quotaCooldownUntil = 0;

export function isFinanceApiConfigured(): boolean {
  return Boolean((import.meta.env.VITE_FINANCE_API_KEY as string | undefined)?.trim());
}

function triggerQuotaCooldown(): void {
  quotaCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchLiveAssetQuote(
  asset: MarketAsset,
  apiKey: string,
  provider: string
): Promise<MarketQuote | null> {
  if (Date.now() < quotaCooldownUntil) return null;

  try {
    if (provider === 'finnhub' && asset.finnhubSymbol) {
      const res = await fetchWithTimeout(
        `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(asset.finnhubSymbol)}&token=${encodeURIComponent(apiKey)}`
      );
      if (res.status === 429) {
        triggerQuotaCooldown();
        return null;
      }
      if (!res.ok) return null;
      const data = (await res.json()) as { c?: number; dp?: number; error?: string };
      if (data.error) {
        if (/limit|quota|429/i.test(data.error)) triggerQuotaCooldown();
        return null;
      }
      if (typeof data.c === 'number' && data.c > 0 && typeof data.dp === 'number') {
        const spark = [...asset.sparkline.slice(0, -1), data.c];
        return {
          ...asset,
          price: data.c,
          changePercent: data.dp,
          sparkline: spark,
          updatedAt: Date.now(),
          isLiveApi: true,
        };
      }
      return null;
    }

    // Default: Twelve Data
    if (asset.twelveDataSymbol) {
      const res = await fetchWithTimeout(
        `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(asset.twelveDataSymbol)}&apikey=${encodeURIComponent(apiKey)}`
      );
      if (res.status === 429) {
        triggerQuotaCooldown();
        return null;
      }
      if (!res.ok) return null;
      const data = (await res.json()) as {
        close?: string;
        percent_change?: string;
        status?: string;
        code?: number;
        message?: string;
      };
      if (data.status === 'error') {
        if (data.code === 429 || (data.message && /credit|limit|quota/i.test(data.message))) {
          triggerQuotaCooldown();
        }
        return null;
      }
      const price = Number(data.close);
      const pct = Number(data.percent_change);
      if (Number.isFinite(price) && price > 0 && Number.isFinite(pct)) {
        const spark = [...asset.sparkline.slice(0, -1), price];
        return {
          ...asset,
          price,
          changePercent: pct,
          sparkline: spark,
          updatedAt: Date.now(),
          isLiveApi: true,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function getSnapshotQuote(code: string): MarketQuote | null {
  const asset = resolveMarketAsset(code);
  if (!asset) return null;
  const cached = quoteCache.get(asset.code);
  if (cached) return cached;
  return {
    ...asset,
    updatedAt: Date.now(),
    isLiveApi: false,
  };
}

export function useMarketQuotes(codes: readonly string[]) {
  const normalizedKey = useMemo(
    () =>
      Array.from(
        new Set(
          codes
            .map((c) => resolveMarketAsset(c)?.code)
            .filter((c): c is string => Boolean(c))
        )
      ).join(','),
    [codes]
  );

  const normalizedCodes = useMemo(
    () => (normalizedKey ? normalizedKey.split(',') : []),
    [normalizedKey]
  );

  const buildInitialMap = useCallback((list: string[]) => {
    const map: Record<string, MarketQuote> = {};
    const now = Date.now();
    list.forEach((code) => {
      const cached = quoteCache.get(code);
      if (cached) {
        map[code] = cached;
      } else {
        const asset = resolveMarketAsset(code);
        if (asset) {
          map[code] = { ...asset, updatedAt: now, isLiveApi: false };
        }
      }
    });
    return map;
  }, []);

  const [quotesMap, setQuotesMap] = useState<Record<string, MarketQuote>>(() =>
    buildInitialMap(normalizedCodes)
  );
  const [updatedAt, setUpdatedAt] = useState<number>(() => Date.now());
  const [isLiveApi, setIsLiveApi] = useState(false);

  useEffect(() => {
    if (normalizedCodes.length === 0) return;

    const baseline = buildInitialMap(normalizedCodes);
    setQuotesMap(baseline);

    const apiKey = (import.meta.env.VITE_FINANCE_API_KEY as string | undefined)?.trim();
    const provider = (
      (import.meta.env.VITE_FINANCE_API_PROVIDER as string | undefined) || 'twelvedata'
    )
      .trim()
      .toLowerCase();

    if (!apiKey) {
      setIsLiveApi(false);
      setUpdatedAt(Date.now());
      return;
    }

    let cancelled = false;
    const now = Date.now();
    const staleCodes = normalizedCodes.filter((code) => {
      const c = quoteCache.get(code);
      return !c || !c.isLiveApi || now - c.updatedAt > CACHE_TTL_MS;
    });

    if (staleCodes.length === 0) {
      setIsLiveApi(true);
      return;
    }

    void (async () => {
      const results = await Promise.all(
        staleCodes.map(async (code) => {
          const asset = resolveMarketAsset(code);
          if (!asset) return null;
          return fetchLiveAssetQuote(asset, apiKey, provider);
        })
      );

      if (cancelled) return;

      let anyLive = false;
      const merged: Record<string, MarketQuote> = { ...baseline };
      results.forEach((liveQuote) => {
        if (liveQuote) {
          anyLive = true;
          quoteCache.set(liveQuote.code, liveQuote);
          merged[liveQuote.code] = liveQuote;
        }
      });

      setQuotesMap(merged);
      setIsLiveApi(anyLive);
      setUpdatedAt(Date.now());
    })();

    return () => {
      cancelled = true;
    };
  }, [normalizedCodes, buildInitialMap]);

  const quotes = useMemo(
    () =>
      normalizedCodes
        .map((code) => quotesMap[code])
        .filter((q): q is MarketQuote => Boolean(q)),
    [normalizedCodes, quotesMap]
  );

  return {
    quotes,
    quotesMap,
    updatedAt,
    isLiveApi,
  };
}
