/**
 * Cloudflare Pages Function: /api/stock
 * Fetches Korean (KOSPI .KS / KOSDAQ .KQ) & US (NASDAQ / NYSE / ETF) OHLCV candles and live quotes
 * server-side to eliminate browser CORS blocks while keeping 100% open-source Canvas rendering.
 */

function aggregateCandles(candles, bucketSec, isWeekly = false) {
  const map = new Map();
  for (const c of candles) {
    const bTime = isWeekly
      ? Math.floor((c.time - 345600) / 604800) * 604800 + 345600
      : Math.floor(c.time / bucketSec) * bucketSec;
    if (!map.has(bTime)) {
      map.set(bTime, { ...c, time: bTime });
    } else {
      const cur = map.get(bTime);
      cur.high = Math.max(cur.high, c.high);
      cur.low = Math.min(cur.low, c.low);
      cur.close = c.close;
      cur.volume += c.volume || 0;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.time - b.time);
}

async function fetchYahooChart(yahooSym, intervalParam, rangeParam) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSym)}?interval=${intervalParam}&range=${rangeParam}&includePrePost=false`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'application/json'
    }
  });
  if (!resp.ok) return null;
  const json = await resp.json();
  const res = json?.chart?.result?.[0];
  if (!res || !Array.isArray(res.timestamp) || res.timestamp.length === 0) return null;

  const q = res.indicators?.quote?.[0] || {};
  const opens = q.open || [];
  const highs = q.high || [];
  const lows = q.low || [];
  const closes = q.close || [];
  const vols = q.volume || [];

  const seen = new Set();
  const candles = [];
  for (let i = 0; i < res.timestamp.length; i++) {
    const t = Number(res.timestamp[i]);
    const o = opens[i];
    const h = highs[i];
    const l = lows[i];
    const c = closes[i];
    if (!t || seen.has(t) || o == null || h == null || l == null || c == null) continue;
    seen.add(t);
    candles.push({
      time: t,
      open: Number(o),
      high: Number(h),
      low: Number(l),
      close: Number(c),
      volume: Number(vols[i] || 0)
    });
  }
  candles.sort((a, b) => a.time - b.time);
  if (candles.length === 0) return null;

  const meta = res.meta || {};
  const lastClose = candles[candles.length - 1].close;
  const price = Number(meta.regularMarketPrice ?? lastClose);
  const prevClose = Number(meta.chartPreviousClose ?? meta.previousClose ?? (candles.length > 1 ? candles[candles.length - 2].close : price));
  const pct = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;

  return {
    yahooSymbol: meta.symbol || yahooSym,
    currency: meta.currency || (yahooSym.endsWith('.KS') || yahooSym.endsWith('.KQ') ? 'KRW' : 'USD'),
    name: meta.shortName || meta.longName || yahooSym,
    price,
    prevClose,
    pct,
    candles
  };
}

async function searchStockItems(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  try {
    const resp = await fetch(`https://ac.stock.naver.com/ac?q=${encodeURIComponent(q)}&target=stock,etf`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        Accept: 'application/json'
      }
    });
    if (!resp.ok) return [];
    const data = await resp.json();
    const items = Array.isArray(data?.items) ? data.items : [];
    return items
      .filter((it) => it && it.code && (it.nationCode === 'KOR' || it.nationCode === 'USA'))
      .slice(0, 12)
      .map((it) => {
        const isKor = it.nationCode === 'KOR';
        return {
          symbol: isKor ? `KRX:${it.code}` : `US:${it.code}`,
          code: it.code,
          name: `${it.name} (${it.typeName || (isKor ? '국내주식' : '미국주식')})`,
          rawName: it.name,
          market: it.typeName || (isKor ? 'KOSPI/KOSDAQ' : 'US'),
          type: isKor ? 'kr_stock' : 'us_stock'
        };
      });
  } catch {
    return [];
  }
}

async function resolveAndFetchStock(normSymbol, tf) {
  const tfCfgMap = {
    '1m': { yInt: '1m', range: '2d' },
    '5m': { yInt: '5m', range: '10d' },
    '15m': { yInt: '15m', range: '1mo' },
    '1h': { yInt: '60m', range: '3mo' },
    '4h': { yInt: '60m', range: '6mo', aggSec: 14400 },
    '1d': { yInt: '1d', range: '1y' },
    '1w': { yInt: '1wk', range: '5y' }
  };
  const cfg = tfCfgMap[tf] || tfCfgMap['1d'];

  let candidates = [];
  if (normSymbol.startsWith('KRX:')) {
    const code = normSymbol.replace('KRX:', '').trim();
    candidates = [`${code}.KS`, `${code}.KQ`];
  } else if (normSymbol.startsWith('US:')) {
    const ticker = normSymbol.replace('US:', '').trim();
    candidates = [ticker];
  } else if (/^\d{6}$/.test(normSymbol)) {
    candidates = [`${normSymbol}.KS`, `${normSymbol}.KQ`];
  } else if (/[가-힣]/.test(normSymbol)) {
    const found = await searchStockItems(normSymbol.replace(/^(KRX:|US:)/, ''));
    if (found.length > 0) {
      return resolveAndFetchStock(found[0].symbol, tf);
    }
    candidates = [normSymbol];
  } else {
    candidates = [normSymbol];
  }

  for (const cand of candidates) {
    const data = await fetchYahooChart(cand, cfg.yInt, cfg.range);
    if (data && data.candles.length > 0) {
      if (cfg.aggSec) {
        data.candles = aggregateCandles(data.candles, cfg.aggSec, false);
      }
      data.candles = data.candles.slice(-300);
      return data;
    }
  }
  return null;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const mode = url.searchParams.get('mode') || 'klines';
  const corsHeaders = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=10'
  };

  try {
    if (mode === 'search') {
      const q = url.searchParams.get('q') || '';
      const items = await searchStockItems(q);
      return new Response(JSON.stringify({ ok: true, items }), { status: 200, headers: corsHeaders });
    }

    if (mode === 'quotes') {
      const rawSyms = (url.searchParams.get('symbols') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 30);

      const quotes = {};
      await Promise.allSettled(
        rawSyms.map(async (sym) => {
          const data = await resolveAndFetchStock(sym, '1d');
          if (data) {
            quotes[sym] = {
              price: data.price,
              pct: data.pct,
              currency: data.currency,
              name: data.name
            };
          }
        })
      );

      return new Response(JSON.stringify({ ok: true, quotes }), { status: 200, headers: corsHeaders });
    }

    const symbol = (url.searchParams.get('symbol') || 'US:NVDA').trim();
    const interval = (url.searchParams.get('interval') || '1d').trim().toLowerCase();
    const data = await resolveAndFetchStock(symbol, interval);
    if (!data) {
      return new Response(JSON.stringify({ ok: false, error: `${symbol} 주식 시세를 찾을 수 없습니다.` }), {
        status: 404,
        headers: corsHeaders
      });
    }

    return new Response(JSON.stringify({ ok: true, symbol, ...data }), {
      status: 200,
      headers: corsHeaders
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: err.message || 'Stock fetch error' }), {
      status: 500,
      headers: corsHeaders
    });
  }
}
