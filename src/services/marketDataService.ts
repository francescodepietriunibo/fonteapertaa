import { useCallback, useEffect, useMemo, useState } from 'react';
import { Article } from '../types';

export type MarketCategory = 'index' | 'stock-it' | 'stock-us' | 'fx' | 'bond' | 'commodity' | 'crypto';
export type MarketDataStatus = 'loading' | 'live' | 'closed' | 'unavailable';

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
  aliases: string[];
  yahooSymbol: string;
  yahooFallbackSymbol?: string;
  twelveDataSymbol?: string;
  useFrankfurterFx?: boolean;
}

export interface MarketQuote extends MarketAsset {
  price: number | null;
  changePercent: number | null;
  sparkline: number[];
  /** Actual timestamp (ms) returned by the financial API, never the local clock */
  dataTimestamp: number | null;
  marketStatus: MarketDataStatus;
  provider?: 'twelvedata' | 'yahoo' | 'frankfurter';
}

export const MARKET_CATALOG: MarketAsset[] = [
  // Macro & Indices for Economia Strip (all backed by real browser-accessible APIs)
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
    aliases: ['ftse mib', 'piazza affari', 'borsa milano', 'milano', 'indice italiano', 'ftsemib.mi'],
    yahooSymbol: 'FTSEMIB.MI',
    yahooFallbackSymbol: '^FTMIB',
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
    aliases: ['s&p 500', 'sp500', 'wall street', 'indice usa', 'gspc'],
    yahooSymbol: '^GSPC',
    twelveDataSymbol: 'SPX',
  },
  {
    code: 'EURUSD',
    exchangeSymbol: 'EUR/USD',
    name: 'Euro / Dollaro USA',
    shortName: 'EUR/USD',
    category: 'fx',
    exchange: 'BCE · Cambio',
    sourceLabel: 'BCE / Frankfurter',
    sourceUrl: 'https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html',
    decimals: 4,
    aliases: ['euro dollaro', 'eur/usd', 'cambio euro', 'valuta', 'forex'],
    yahooSymbol: 'EURUSD=X',
    twelveDataSymbol: 'EUR/USD',
    useFrankfurterFx: true,
  },
  {
    code: 'GOLD',
    exchangeSymbol: 'XAU/USD',
    name: 'Oro (Futures / Spot)',
    shortName: 'Oro',
    category: 'commodity',
    exchange: 'COMEX / LBMA',
    sourceLabel: 'Yahoo Finance',
    sourceUrl: 'https://finance.yahoo.com/quote/GC%3DF',
    currencySymbol: '$',
    decimals: 0,
    aliases: ['oro', 'gold', 'xau', 'metalli preziosi'],
    yahooSymbol: 'GC=F',
    twelveDataSymbol: 'XAU/USD',
  },
  {
    code: 'BTC',
    exchangeSymbol: 'BTC-USD',
    name: 'Bitcoin',
    shortName: 'Bitcoin',
    category: 'crypto',
    exchange: 'Mercato Spot',
    sourceLabel: 'Yahoo Finance',
    sourceUrl: 'https://finance.yahoo.com/quote/BTC-USD',
    currencySymbol: '$',
    decimals: 0,
    aliases: ['bitcoin', 'btc', 'crypto', 'criptovalute'],
    yahooSymbol: 'BTC-USD',
    twelveDataSymbol: 'BTC/USD',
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
    aliases: ['leonardo', 'leonardo spa', 'difesa', 'aerospazio', 'ldo.mi'],
    yahooSymbol: 'LDO.MI',
    twelveDataSymbol: 'LDO:MTA',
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
    aliases: ['intesa', 'intesa sanpaolo', 'sanpaolo', 'banche', 'isp.mi'],
    yahooSymbol: 'ISP.MI',
    twelveDataSymbol: 'ISP:MTA',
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
    aliases: ['unicredit', 'banche', 'credito', 'ucg.mi'],
    yahooSymbol: 'UCG.MI',
    twelveDataSymbol: 'UCG:MTA',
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
    aliases: ['eni', 'energia', 'petrolio', 'gas', 'eni.mi'],
    yahooSymbol: 'ENI.MI',
    twelveDataSymbol: 'ENI:MTA',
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
    aliases: ['enel', 'elettricità', 'rinnovabili', 'enel.mi'],
    yahooSymbol: 'ENEL.MI',
    twelveDataSymbol: 'ENEL:MTA',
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
    aliases: ['ferrari', 'maranello', 'lusso', 'automotive', 'race.mi'],
    yahooSymbol: 'RACE.MI',
    twelveDataSymbol: 'RACE:MTA',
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
    aliases: ['stellantis', 'fiat', 'auto', 'automotive', 'stlam.mi'],
    yahooSymbol: 'STLAM.MI',
    twelveDataSymbol: 'STLAM:MTA',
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
    aliases: ['generali', 'assicurazioni generali', 'trieste', 'g.mi'],
    yahooSymbol: 'G.MI',
    twelveDataSymbol: 'G:MTA',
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
    aliases: ['poste', 'poste italiane', 'pst.mi'],
    yahooSymbol: 'PST.MI',
    twelveDataSymbol: 'PST:MTA',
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
    aliases: ['apple', 'iphone', 'cupertino', 'big tech'],
    yahooSymbol: 'AAPL',
    twelveDataSymbol: 'AAPL',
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
    aliases: ['nvidia', 'semiconduttori', 'chip', 'gpu'],
    yahooSymbol: 'NVDA',
    twelveDataSymbol: 'NVDA',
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
    aliases: ['microsoft', 'cloud', 'azure'],
    yahooSymbol: 'MSFT',
    twelveDataSymbol: 'MSFT',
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
    aliases: ['tesla', 'auto elettriche', 'ev'],
    yahooSymbol: 'TSLA',
    twelveDataSymbol: 'TSLA',
  },
];

export const ECONOMIA_STRIP_CODES = [
  'FTSEMIB',
  'SPX',
  'EURUSD',
  'GOLD',
  'BTC',
] as const;

const ASSET_BY_CODE = new Map<string, MarketAsset>(
  MARKET_CATALOG.map((asset) => [asset.code.toUpperCase(), asset])
);

const ASSET_BY_EXCHANGE_SYMBOL = new Map<string, MarketAsset>(
  MARKET_CATALOG.map((asset) => [asset.exchangeSymbol.toUpperCase(), asset])
);

export interface GlobalMarketSearchResult {
  /** Full ticker symbol e.g. RACE.MI, NVDA, UCG.MI, ^GSPC, BTC-USD */
  symbol: string;
  /** Company or instrument name e.g. Ferrari N.V. */
  name: string;
  /** Reference exchange e.g. MIL, NASDAQ, NYSE, XETRA */
  exchange: string;
  /** Normalized instrument type e.g. Equity, ETF, Index, Crypto */
  instrumentType: string;
  currency?: string;
  country?: string;
  source: 'twelvedata' | 'yahoo' | 'custom';
}

const dynamicAssetRegistry = new Map<string, MarketAsset>();

function normalizeExchangeLabel(rawExchange?: string, symbol?: string): string {
  const raw = (rawExchange ?? '').trim();
  const upper = raw.toUpperCase();
  if (upper === 'MTA' || upper === 'MIL' || upper === 'MILAN' || upper === 'XMIL') return 'MIL';
  if (upper === 'NMS' || upper === 'NGM' || upper === 'NCM' || upper === 'NAS' || upper === 'NASDAQ')
    return 'NASDAQ';
  if (upper === 'NYQ' || upper === 'NYSE' || upper === 'ASE' || upper === 'PCX') return 'NYSE';
  if (upper === 'GER' || upper === 'XETR' || upper === 'XETRA' || upper === 'FRA') return 'XETRA';
  if (upper === 'PAR' || upper === 'EPA' || upper === 'EURONEXT PARIS') return 'EPA';
  if (upper === 'LSE' || upper === 'LON' || upper === 'LONDON') return 'LSE';
  if (upper === 'CCC' || upper === 'CRYPTO') return 'CRYPTO';
  if (raw) return raw;

  const sym = (symbol ?? '').toUpperCase();
  if (sym.endsWith('.MI')) return 'MIL';
  if (sym.endsWith('.DE') || sym.endsWith('.F')) return 'XETRA';
  if (sym.endsWith('.PA')) return 'EPA';
  if (sym.endsWith('.L')) return 'LSE';
  if (sym.endsWith('-USD') || sym.endsWith('/USD')) return 'CRYPTO';
  if (sym.startsWith('^')) return 'INDEX';
  return 'GLOBAL';
}

function normalizeInstrumentType(rawType?: string): string {
  const upper = (rawType ?? '').trim().toUpperCase();
  if (!upper) return 'Equity';
  if (upper.includes('EQUITY') || upper.includes('STOCK') || upper === 'COMMON STOCK')
    return 'Equity';
  if (upper.includes('ETF')) return 'ETF';
  if (upper.includes('INDEX')) return 'Index';
  if (upper.includes('CRYPTO') || upper.includes('DIGITAL CURRENCY')) return 'Crypto';
  if (upper.includes('FUTURE') || upper.includes('COMMODITY')) return 'Commodity';
  if (upper.includes('CURRENCY') || upper.includes('FOREX') || upper === 'FX') return 'Forex';
  if (upper.includes('FUND') || upper.includes('TRUST')) return 'Fund';
  if (upper.includes('BOND')) return 'Bond';
  return rawType!.trim();
}

function mapInstrumentTypeToCategory(instrumentType: string, symbol: string): MarketCategory {
  const lower = instrumentType.toLowerCase();
  if (lower.includes('index')) return 'index';
  if (lower.includes('crypto')) return 'crypto';
  if (lower.includes('forex') || lower.includes('currency')) return 'fx';
  if (lower.includes('commodity') || lower.includes('future')) return 'commodity';
  if (lower.includes('bond')) return 'bond';
  if (symbol.toUpperCase().endsWith('.MI')) return 'stock-it';
  return 'stock-us';
}

function currencyCodeToSymbol(currency?: string): string | undefined {
  const upper = (currency ?? '').trim().toUpperCase();
  if (upper === 'EUR') return '€';
  if (upper === 'USD') return '$';
  if (upper === 'GBP') return '£';
  if (upper === 'JPY') return '¥';
  if (upper === 'CHF') return 'CHF';
  return undefined;
}

function formatTwelveDataFullSymbol(rawSymbol: string, exchange: string): string {
  const sym = rawSymbol.trim().toUpperCase();
  if (!sym || sym.includes('.') || sym.includes('/') || sym.includes('-') || sym.startsWith('^')) {
    return sym;
  }
  const ex = exchange.toUpperCase();
  if (ex === 'MIL' || ex === 'MTA' || ex === 'XMIL') return `${sym}.MI`;
  if (ex === 'XETRA' || ex === 'XETR') return `${sym}.DE`;
  if (ex === 'EPA' || ex === 'PAR') return `${sym}.PA`;
  if (ex === 'LSE' || ex === 'LON') return `${sym}.L`;
  return sym;
}

function toTwelveDataQuoteSymbol(symbol: string): string {
  const upper = symbol.trim().toUpperCase();
  if (upper.endsWith('.MI')) return `${upper.slice(0, -3)}:MTA`;
  if (upper.endsWith('.DE')) return `${upper.slice(0, -3)}:XETR`;
  if (upper.endsWith('.PA')) return `${upper.slice(0, -3)}:Euronext`;
  if (upper.endsWith('.L')) return `${upper.slice(0, -2)}:LSE`;
  return upper;
}

export function normalizeCustomTickerInput(raw: string): string {
  return raw
    .trim()
    .replace(/^\$+/, '')
    .replace(/\s+/g, '')
    .toUpperCase()
    .slice(0, 18);
}

export function registerDynamicMarketAsset(result: GlobalMarketSearchResult): MarketAsset {
  const canonicalSymbol = result.symbol.trim().toUpperCase();
  const existingCatalog =
    ASSET_BY_EXCHANGE_SYMBOL.get(canonicalSymbol) ?? ASSET_BY_CODE.get(canonicalSymbol);
  if (existingCatalog) {
    return existingCatalog;
  }

  const exchange = normalizeExchangeLabel(result.exchange, canonicalSymbol);
  const instrumentType = normalizeInstrumentType(result.instrumentType);
  const category = mapInstrumentTypeToCategory(instrumentType, canonicalSymbol);
  const name = result.name.trim() || canonicalSymbol;
  const shortName = name.length > 22 ? `${name.slice(0, 21).trim()}…` : name;

  const asset: MarketAsset = {
    code: canonicalSymbol,
    exchangeSymbol: canonicalSymbol,
    name,
    shortName,
    category,
    exchange,
    sourceLabel: exchange === 'MIL' ? 'Borsa Italiana / Yahoo Finance' : 'Yahoo Finance',
    sourceUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(canonicalSymbol)}`,
    currencySymbol: currencyCodeToSymbol(result.currency),
    decimals: 2,
    aliases: [canonicalSymbol.toLowerCase(), name.toLowerCase()],
    yahooSymbol: canonicalSymbol,
    twelveDataSymbol: toTwelveDataQuoteSymbol(canonicalSymbol),
  };

  dynamicAssetRegistry.set(canonicalSymbol, asset);
  return asset;
}

export function resolveMarketAsset(rawTicker: string): MarketAsset | undefined {
  const cleaned = rawTicker.trim().replace(/^\$+/, '').toUpperCase();
  if (!cleaned) return undefined;
  const exact =
    ASSET_BY_CODE.get(cleaned) ??
    ASSET_BY_EXCHANGE_SYMBOL.get(cleaned) ??
    dynamicAssetRegistry.get(cleaned);
  if (exact) return exact;
  const base = cleaned.split('.')[0];
  return ASSET_BY_CODE.get(base) ?? dynamicAssetRegistry.get(base);
}

export function resolveOrCreateMarketAsset(rawTicker: string): MarketAsset | undefined {
  const existing = resolveMarketAsset(rawTicker);
  if (existing) return existing;

  const cleaned = normalizeCustomTickerInput(rawTicker);
  if (!cleaned) return undefined;

  return registerDynamicMarketAsset({
    symbol: cleaned,
    name: cleaned,
    exchange: normalizeExchangeLabel('', cleaned),
    instrumentType: cleaned.startsWith('^')
      ? 'Index'
      : cleaned.includes('-USD') || cleaned.includes('/USD')
      ? 'Crypto'
      : 'Equity',
    source: 'custom',
  });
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

interface TwelveDataSearchItem {
  symbol?: string;
  instrument_name?: string;
  exchange?: string;
  mic_code?: string;
  instrument_type?: string;
  country?: string;
  currency?: string;
}

interface YahooSearchQuote {
  symbol?: string;
  shortname?: string;
  longname?: string;
  exchange?: string;
  exchDisp?: string;
  quoteType?: string;
  typeDisp?: string;
  currency?: string;
}

async function fetchJsonWithAbort<T>(
  url: string,
  signal?: AbortSignal,
  timeoutMs = 7000
): Promise<T | null> {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) return null;
    signal.addEventListener('abort', onParentAbort, { once: true });
  }
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onParentAbort);
  }
}

async function searchViaTwelveData(
  query: string,
  apiKey: string,
  signal?: AbortSignal
): Promise<GlobalMarketSearchResult[]> {
  const url = `https://api.twelvedata.com/symbol_search?symbol=${encodeURIComponent(
    query
  )}&apikey=${encodeURIComponent(apiKey)}`;

  const payload = await fetchJsonWithAbort<{
    data?: TwelveDataSearchItem[];
    status?: string;
  }>(url, signal);

  if (!payload || payload.status === 'error' || !Array.isArray(payload.data)) {
    return [];
  }

  const seen = new Set<string>();
  const results: GlobalMarketSearchResult[] = [];

  for (const item of payload.data) {
    const rawSym = (item.symbol ?? '').trim();
    if (!rawSym) continue;
    const exchange = normalizeExchangeLabel(item.exchange || item.mic_code, rawSym);
    const fullSymbol = formatTwelveDataFullSymbol(rawSym, exchange);
    const key = `${fullSymbol}|${exchange}`;
    if (seen.has(key)) continue;
    seen.add(key);

    results.push({
      symbol: fullSymbol,
      name: (item.instrument_name ?? rawSym).trim(),
      exchange,
      instrumentType: normalizeInstrumentType(item.instrument_type),
      currency: item.currency,
      country: item.country,
      source: 'twelvedata',
    });

    if (results.length >= 12) break;
  }

  return results;
}

function parseYahooSearchQuotes(quotes?: YahooSearchQuote[]): GlobalMarketSearchResult[] {
  if (!Array.isArray(quotes)) return [];
  const seen = new Set<string>();
  const results: GlobalMarketSearchResult[] = [];

  for (const item of quotes) {
    const sym = (item.symbol ?? '').trim().toUpperCase();
    if (!sym) continue;
    if (seen.has(sym)) continue;
    seen.add(sym);

    const exchange = normalizeExchangeLabel(item.exchDisp || item.exchange, sym);
    const name = (item.longname || item.shortname || sym).trim();
    const instrumentType = normalizeInstrumentType(item.quoteType || item.typeDisp);

    results.push({
      symbol: sym,
      name,
      exchange,
      instrumentType,
      currency: item.currency,
      source: 'yahoo',
    });

    if (results.length >= 10) break;
  }

  return results;
}

async function searchViaYahooFinance(
  query: string,
  signal?: AbortSignal
): Promise<GlobalMarketSearchResult[]> {
  const directUrl = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    query
  )}&quotesCount=10&newsCount=0`;

  const directPayload = await fetchJsonWithAbort<{ quotes?: YahooSearchQuote[] }>(
    directUrl,
    signal,
    4000
  );
  const directResults = parseYahooSearchQuotes(directPayload?.quotes);
  if (directResults.length > 0) {
    return directResults;
  }

  if (signal?.aborted) return [];

  const proxiedUrl = `https://corsproxy.io/?${encodeURIComponent(directUrl)}`;
  const proxiedPayload = await fetchJsonWithAbort<{ quotes?: YahooSearchQuote[] }>(
    proxiedUrl,
    signal,
    6500
  );
  return parseYahooSearchQuotes(proxiedPayload?.quotes);
}

/**
 * Dynamically searches global financial symbols (USA, Borsa Italiana, Europe, ETFs, Indices,
 * Commodities, Crypto). Uses Twelve Data when configured as provider, with automatic fallback
 * to Yahoo Finance (direct + CORS proxy fallback).
 */
export async function searchGlobalMarketSymbols(
  rawQuery: string,
  signal?: AbortSignal
): Promise<{ results: GlobalMarketSearchResult[]; providerUsed: 'twelvedata' | 'yahoo' | 'none' }> {
  const query = rawQuery.trim().replace(/^\$+/, '');
  if (!query) {
    return { results: [], providerUsed: 'none' };
  }

  const apiKey = (import.meta.env.VITE_FINANCE_API_KEY as string | undefined)?.trim();
  const provider = (
    (import.meta.env.VITE_FINANCE_API_PROVIDER as string | undefined) || ''
  )
    .trim()
    .toLowerCase();

  if (provider === 'twelvedata' && apiKey) {
    const tdResults = await searchViaTwelveData(query, apiKey, signal);
    if (tdResults.length > 0) {
      return { results: tdResults, providerUsed: 'twelvedata' };
    }
    if (signal?.aborted) {
      return { results: [], providerUsed: 'none' };
    }
  }

  const yahooResults = await searchViaYahooFinance(query, signal);
  if (yahooResults.length > 0) {
    return { results: yahooResults, providerUsed: 'yahoo' };
  }

  return { results: [], providerUsed: 'none' };
}

/** Matches $LDO, $FTSEMIB, $RACE.MI, $BTC-USD, $^GSPC etc. */
export const CASHTAG_REGEX = /\$([A-Za-z^][A-Za-z0-9.\-/]{0,15})\b/g;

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

  const pushCode = (raw: string, allowCustom: boolean) => {
    const asset = allowCustom ? resolveOrCreateMarketAsset(raw) : resolveMarketAsset(raw);
    if (asset && !seen.has(asset.code)) {
      seen.add(asset.code);
      ordered.push(asset.code);
    }
  };

  article.marketTickers?.forEach((code) => pushCode(code, true));

  const textChunks: string[] = [
    article.summary,
    ...article.sections.map((s) => `${s.heading ?? ''} ${s.content}`),
    ...(article.liveUpdates ?? []).map((lu) => `${lu.headline ?? ''} ${lu.text}`),
  ];

  textChunks.forEach((chunk) => {
    extractTickersFromText(chunk).forEach((code) => pushCode(code, false));
  });

  return ordered;
}

export function formatItalianQuote(
  asset: Pick<MarketQuote, 'price' | 'decimals' | 'currencySymbol' | 'unitSuffix'>
): string {
  if (asset.price === null || !Number.isFinite(asset.price)) {
    return '—';
  }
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

export function formatItalianPercent(changePercent: number | null): string {
  if (changePercent === null || !Number.isFinite(changePercent)) {
    return '—';
  }
  const sign = changePercent >= 0 ? '+' : '';
  const formatter = new Intl.NumberFormat('it-IT', {
    useGrouping: 'always',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${sign}${formatter.format(changePercent)}%`;
}

export function formatMarketDataTimestamp(timestamp: number | null): string {
  if (!timestamp || !Number.isFinite(timestamp)) return '';
  const date = new Date(timestamp);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const hasTimeComponent = date.getHours() !== 0 || date.getMinutes() !== 0;

  if (sameDay && hasTimeComponent) {
    return new Intl.DateTimeFormat('it-IT', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  if (hasTimeComponent) {
    return new Intl.DateTimeFormat('it-IT', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat('it-IT', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

interface CachedQuoteEntry {
  quote: MarketQuote;
  fetchedAt: number;
}

const quoteCache = new Map<string, CachedQuoteEntry>();
const marketRefreshListeners = new Set<() => Promise<void>>();
const CACHE_TTL_MS = 180_000;
const QUOTA_COOLDOWN_MS = 5 * 60_000;
let twelveDataCooldownUntil = 0;

/**
 * Clears cached market quotes and triggers an immediate reload across all active
 * useMarketQuotes hooks (e.g. from pull-to-refresh or manual refresh).
 */
export async function triggerMarketQuotesRefresh(timeoutMs = 4500): Promise<void> {
  quoteCache.clear();
  if (marketRefreshListeners.size === 0) return;

  const tasks = Array.from(marketRefreshListeners).map((fn) =>
    fn().catch(() => {
      // Ignore individual ticker refresh errors
    })
  );

  await Promise.race([
    Promise.allSettled(tasks),
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, timeoutMs);
    }),
  ]);
}

function isWeekendNow(): boolean {
  const day = new Date().getDay();
  return day === 0 || day === 6;
}

function buildLoadingQuote(asset: MarketAsset): MarketQuote {
  return {
    ...asset,
    price: null,
    changePercent: null,
    sparkline: [],
    dataTimestamp: null,
    marketStatus: 'loading',
  };
}

function buildUnavailableQuote(asset: MarketAsset): MarketQuote {
  return {
    ...asset,
    price: null,
    changePercent: null,
    sparkline: [],
    dataTimestamp: null,
    marketStatus: 'unavailable',
  };
}

interface TwelveDataSeriesValue {
  datetime?: string;
  close?: string;
}

interface TwelveDataSeriesResponse {
  status?: string;
  code?: number;
  message?: string;
  meta?: {
    currency?: string;
    exchange?: string;
  };
  values?: TwelveDataSeriesValue[];
}

async function fetchFromTwelveData(
  asset: MarketAsset,
  apiKey: string,
  signal?: AbortSignal
): Promise<MarketQuote | null> {
  if (!asset.twelveDataSymbol || Date.now() < twelveDataCooldownUntil) {
    return null;
  }

  const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(
    asset.twelveDataSymbol
  )}&interval=1day&outputsize=7&apikey=${encodeURIComponent(apiKey)}`;

  const data = await fetchJsonWithAbort<TwelveDataSeriesResponse>(url, signal, 6500);
  if (!data) return null;

  if (data.status === 'error') {
    if (data.code === 429 || (data.message && /credit|limit|quota/i.test(data.message))) {
      twelveDataCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
    }
    return null;
  }

  if (!Array.isArray(data.values) || data.values.length === 0) return null;

  // Twelve Data returns newest first; reverse for chronological sparkline
  const validRows = data.values
    .map((v) => ({
      close: Number(v.close),
      datetime: v.datetime ?? '',
    }))
    .filter((v) => Number.isFinite(v.close) && v.close > 0);

  if (validRows.length === 0) return null;

  const latest = validRows[0];
  const previous = validRows[1];
  const changePercent =
    previous && previous.close > 0
      ? ((latest.close - previous.close) / previous.close) * 100
      : 0;

  const sparkline = validRows.map((v) => v.close).reverse();
  const parsedTs = latest.datetime ? Date.parse(latest.datetime.replace(' ', 'T')) : NaN;
  const dataTimestamp = Number.isFinite(parsedTs) ? parsedTs : null;
  const isClosed =
    asset.category !== 'crypto' &&
    (isWeekendNow() ||
      (dataTimestamp !== null && Date.now() - dataTimestamp > 14 * 60 * 60 * 1000));

  return {
    ...asset,
    currencySymbol: asset.currencySymbol ?? currencyCodeToSymbol(data.meta?.currency),
    price: latest.close,
    changePercent,
    sparkline,
    dataTimestamp,
    marketStatus: isClosed ? 'closed' : 'live',
    provider: 'twelvedata',
  };
}

interface FrankfurterRangeResponse {
  amount?: number;
  base?: string;
  start_date?: string;
  end_date?: string;
  date?: string;
  rates?: Record<string, Record<string, number> | number>;
}

async function fetchFromFrankfurterEurUsd(
  asset: MarketAsset,
  signal?: AbortSignal
): Promise<MarketQuote | null> {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 12);
  const startStr = start.toISOString().slice(0, 10);
  const endStr = end.toISOString().slice(0, 10);

  // Fetch recent business-day series for real sparkline + exact ECB daily change
  const rangeUrl = `https://api.frankfurter.app/${startStr}..${endStr}?from=EUR&to=USD`;
  const rangeData = await fetchJsonWithAbort<FrankfurterRangeResponse>(rangeUrl, signal, 5500);

  if (rangeData?.rates && typeof rangeData.rates === 'object') {
    const entries = Object.entries(rangeData.rates)
      .map(([dateStr, val]) => {
        const usd = typeof val === 'object' && val !== null ? (val as Record<string, number>).USD : NaN;
        return { dateStr, rate: Number(usd) };
      })
      .filter((item) => Number.isFinite(item.rate) && item.rate > 0)
      .sort((a, b) => a.dateStr.localeCompare(b.dateStr));

    if (entries.length > 0) {
      const latest = entries[entries.length - 1];
      const previous = entries.length >= 2 ? entries[entries.length - 2] : null;
      const changePercent =
        previous && previous.rate > 0
          ? ((latest.rate - previous.rate) / previous.rate) * 100
          : 0;
      const sparkline = entries.slice(-7).map((e) => e.rate);
      // ECB publishes daily reference rates around 16:00 CET
      const parsedDate = Date.parse(`${latest.dateStr}T16:00:00+01:00`);
      const dataTimestamp = Number.isFinite(parsedDate) ? parsedDate : null;

      return {
        ...asset,
        price: latest.rate,
        changePercent,
        sparkline,
        dataTimestamp,
        marketStatus: isWeekendNow() ? 'closed' : 'live',
        provider: 'frankfurter',
      };
    }
  }

  // Fallback to /latest endpoint
  const latestUrl = 'https://api.frankfurter.app/latest?from=EUR&to=USD';
  const latestData = await fetchJsonWithAbort<{
    date?: string;
    rates?: { USD?: number };
  }>(latestUrl, signal, 5000);

  const latestRate = Number(latestData?.rates?.USD);
  if (Number.isFinite(latestRate) && latestRate > 0) {
    const parsedDate = latestData?.date ? Date.parse(`${latestData.date}T16:00:00+01:00`) : NaN;
    return {
      ...asset,
      price: latestRate,
      changePercent: 0,
      sparkline: [],
      dataTimestamp: Number.isFinite(parsedDate) ? parsedDate : null,
      marketStatus: isWeekendNow() ? 'closed' : 'live',
      provider: 'frankfurter',
    };
  }

  return null;
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        regularMarketTime?: number;
        marketState?: string;
        currency?: string;
        shortName?: string;
        longName?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          close?: Array<number | null>;
        }>;
      };
    }>;
  };
}

function parseYahooChartPayload(
  asset: MarketAsset,
  payload: YahooChartResponse | null
): MarketQuote | null {
  const result = payload?.chart?.result?.[0];
  if (!result) return null;

  const meta = result.meta ?? {};
  const rawCloses = result.indicators?.quote?.[0]?.close ?? [];
  const validCloses = rawCloses.filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  );

  const marketPrice =
    typeof meta.regularMarketPrice === 'number' &&
    Number.isFinite(meta.regularMarketPrice) &&
    meta.regularMarketPrice > 0
      ? meta.regularMarketPrice
      : validCloses.length > 0
      ? validCloses[validCloses.length - 1]
      : null;

  if (marketPrice === null) return null;

  // Compute real daily change against previous trading session close
  let prevClose: number | null = null;
  if (validCloses.length >= 2) {
    const lastClose = validCloses[validCloses.length - 1];
    const secondLast = validCloses[validCloses.length - 2];
    // If regularMarketPrice matches the last bar closely, compare against secondLast; otherwise lastClose
    prevClose =
      Math.abs(marketPrice - lastClose) / marketPrice < 0.0002 ? secondLast : lastClose;
  } else if (
    typeof meta.previousClose === 'number' &&
    Number.isFinite(meta.previousClose) &&
    meta.previousClose > 0
  ) {
    prevClose = meta.previousClose;
  } else if (
    typeof meta.chartPreviousClose === 'number' &&
    Number.isFinite(meta.chartPreviousClose) &&
    meta.chartPreviousClose > 0
  ) {
    prevClose = meta.chartPreviousClose;
  }

  const changePercent =
    prevClose && prevClose > 0 ? ((marketPrice - prevClose) / prevClose) * 100 : 0;

  const sparkline =
    validCloses.length >= 2
      ? [...validCloses.slice(0, -1), marketPrice]
      : prevClose
      ? [prevClose, marketPrice]
      : [];

  const rawTsSec =
    typeof meta.regularMarketTime === 'number' && Number.isFinite(meta.regularMarketTime)
      ? meta.regularMarketTime
      : Array.isArray(result.timestamp) && result.timestamp.length > 0
      ? result.timestamp[result.timestamp.length - 1]
      : null;

  const dataTimestamp = rawTsSec ? rawTsSec * 1000 : null;
  const stateUpper = (meta.marketState ?? '').toUpperCase();
  const isClosedState =
    stateUpper === 'CLOSED' ||
    stateUpper === 'POSTPOST' ||
    stateUpper === 'PREPRE' ||
    (asset.category !== 'crypto' &&
      (isWeekendNow() ||
        (dataTimestamp !== null && Date.now() - dataTimestamp > 4 * 60 * 60 * 1000)));

  return {
    ...asset,
    name:
      asset.name === asset.code && (meta.longName || meta.shortName)
        ? (meta.longName || meta.shortName || asset.name).trim()
        : asset.name,
    currencySymbol: asset.currencySymbol ?? currencyCodeToSymbol(meta.currency),
    price: marketPrice,
    changePercent,
    sparkline,
    dataTimestamp,
    marketStatus: isClosedState ? 'closed' : 'live',
    provider: 'yahoo',
  };
}

async function fetchYahooChartSymbol(
  asset: MarketAsset,
  yahooSymbol: string,
  signal?: AbortSignal
): Promise<MarketQuote | null> {
  const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yahooSymbol
  )}?range=5d&interval=1d`;

  // 1. Direct browser attempt
  const direct = await fetchJsonWithAbort<YahooChartResponse>(chartUrl, signal, 3800);
  const directQuote = parseYahooChartPayload(asset, direct);
  if (directQuote) return directQuote;

  if (signal?.aborted) return null;

  // 2. CORS proxy fallback
  const proxiedUrl = `https://corsproxy.io/?${encodeURIComponent(chartUrl)}`;
  const proxied = await fetchJsonWithAbort<YahooChartResponse>(proxiedUrl, signal, 6800);
  return parseYahooChartPayload(asset, proxied);
}

async function fetchRealAssetQuote(
  asset: MarketAsset,
  signal?: AbortSignal
): Promise<MarketQuote> {
  const apiKey = (import.meta.env.VITE_FINANCE_API_KEY as string | undefined)?.trim();

  // 1. Twelve Data time_series if API key is configured
  if (apiKey && asset.twelveDataSymbol) {
    const tdQuote = await fetchFromTwelveData(asset, apiKey, signal);
    if (tdQuote) return tdQuote;
    if (signal?.aborted) return buildUnavailableQuote(asset);
  }

  // 2. Frankfurter API for EUR/USD (CORS-friendly ECB reference rates)
  if (asset.useFrankfurterFx) {
    const fxQuote = await fetchFromFrankfurterEurUsd(asset, signal);
    if (fxQuote) return fxQuote;
    if (signal?.aborted) return buildUnavailableQuote(asset);
  }

  // 3. Public Yahoo Finance v8 chart API (direct + corsproxy.io fallback)
  const yahooQuote = await fetchYahooChartSymbol(asset, asset.yahooSymbol, signal);
  if (yahooQuote) return yahooQuote;

  if (asset.yahooFallbackSymbol && !signal?.aborted) {
    const fallbackQuote = await fetchYahooChartSymbol(asset, asset.yahooFallbackSymbol, signal);
    if (fallbackQuote) return fallbackQuote;
  }

  return buildUnavailableQuote(asset);
}

export function getSnapshotQuote(code: string): MarketQuote | null {
  const asset = resolveOrCreateMarketAsset(code);
  if (!asset) return null;
  const cached = quoteCache.get(asset.code);
  if (cached) return cached.quote;
  return buildUnavailableQuote(asset);
}

export function useMarketQuotes(codes: readonly string[]) {
  const normalizedKey = useMemo(
    () =>
      Array.from(
        new Set(
          codes
            .map((c) => resolveOrCreateMarketAsset(c)?.code)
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
    list.forEach((code) => {
      const cached = quoteCache.get(code);
      if (cached) {
        map[code] = cached.quote;
      } else {
        const asset = resolveOrCreateMarketAsset(code);
        if (asset) {
          map[code] = buildLoadingQuote(asset);
        }
      }
    });
    return map;
  }, []);

  const [quotesMap, setQuotesMap] = useState<Record<string, MarketQuote>>(() =>
    buildInitialMap(normalizedCodes)
  );
  const [isLoading, setIsLoading] = useState<boolean>(normalizedCodes.length > 0);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const refresh = useCallback(() => {
    normalizedCodes.forEach((code) => quoteCache.delete(code));
    setRefreshNonce((n) => n + 1);
  }, [normalizedCodes]);

  // Subscribe to global pull-to-refresh events and await live fetches cleanly
  useEffect(() => {
    if (normalizedCodes.length === 0) return;

    const listener = async () => {
      normalizedCodes.forEach((code) => quoteCache.delete(code));
      setIsLoading(true);
      const results = await Promise.all(
        normalizedCodes.map(async (code) => {
          const asset = resolveOrCreateMarketAsset(code);
          if (!asset) return null;
          return fetchRealAssetQuote(asset);
        })
      );
      const fetchedAt = Date.now();
      setQuotesMap((prev) => {
        const merged: Record<string, MarketQuote> = { ...prev };
        results.forEach((quote) => {
          if (!quote) return;
          quoteCache.set(quote.code, { quote, fetchedAt });
          merged[quote.code] = quote;
        });
        return merged;
      });
      setIsLoading(false);
    };

    marketRefreshListeners.add(listener);
    return () => {
      marketRefreshListeners.delete(listener);
    };
  }, [normalizedCodes]);

  useEffect(() => {
    if (normalizedCodes.length === 0) {
      setQuotesMap({});
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const now = Date.now();

    const baseline = buildInitialMap(normalizedCodes);
    setQuotesMap(baseline);

    const staleCodes = normalizedCodes.filter((code) => {
      const cached = quoteCache.get(code);
      return !cached || now - cached.fetchedAt > CACHE_TTL_MS || cached.quote.marketStatus === 'unavailable';
    });

    if (staleCodes.length === 0) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    void (async () => {
      const results = await Promise.all(
        staleCodes.map(async (code) => {
          const asset = resolveOrCreateMarketAsset(code);
          if (!asset) return null;
          return fetchRealAssetQuote(asset, controller.signal);
        })
      );

      if (controller.signal.aborted) return;

      const fetchedAt = Date.now();
      setQuotesMap((prev) => {
        const merged: Record<string, MarketQuote> = { ...baseline, ...prev };
        results.forEach((quote) => {
          if (!quote) return;
          quoteCache.set(quote.code, { quote, fetchedAt });
          merged[quote.code] = quote;
        });
        return merged;
      });
      setIsLoading(false);
    })();

    return () => {
      controller.abort();
    };
  }, [normalizedCodes, buildInitialMap, refreshNonce]);

  const quotes = useMemo(
    () =>
      normalizedCodes
        .map((code) => quotesMap[code])
        .filter((q): q is MarketQuote => Boolean(q)),
    [normalizedCodes, quotesMap]
  );

  // Actual latest timestamp returned by financial APIs (never Date.now())
  const updatedAt = useMemo<number | null>(() => {
    let latest: number | null = null;
    for (const q of quotes) {
      if (q.dataTimestamp && (latest === null || q.dataTimestamp > latest)) {
        latest = q.dataTimestamp;
      }
    }
    return latest;
  }, [quotes]);

  const marketStatusSummary = useMemo<MarketDataStatus>(() => {
    if (isLoading && quotes.every((q) => q.marketStatus === 'loading')) {
      return 'loading';
    }
    const withData = quotes.filter((q) => q.price !== null);
    if (withData.length === 0) return isLoading ? 'loading' : 'unavailable';
    if (withData.some((q) => q.marketStatus === 'live')) return 'live';
    return 'closed';
  }, [quotes, isLoading]);

  return {
    quotes,
    quotesMap,
    updatedAt,
    isLoading,
    marketStatusSummary,
    refresh,
  };
}
