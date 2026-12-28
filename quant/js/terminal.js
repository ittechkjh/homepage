/**
 * CrytoPnL Multi-Chart & Strategy Workstation Controller
 * Multi-chart (1/2/4), Live Binance (USDT) & Upbit (KRW) Open-Source Canvas Engine,
 * Multi-Indicators, Bar Replay, Drawing Tools, Strategy Backtester, Price Alerts, PNG Snapshot.
 */

(function () {
  const LEGACY_WATCHLIST = 'crytopnl_mc_watchlist_v2';
  const LEGACY_ALERTS = 'crytopnl_mc_alerts_v2';
  const LEGACY_WORKSPACE = 'crytopnl_mc_workspace_v2';
  const LEGACY_DRAWINGS = 'tvpro_drawings_v1';
  const LEGACY_MIGRATED_FLAG = 'crytopnl_mc_legacy_migrated_v3';
  const DEVICE_UID_KEY = 'crytopnl_quant_device_uid_v1';
  const THEME_KEY = 'crytopnl_theme';
  const CLIENT_INSTANCE_ID = `mc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const FIRESTORE_COLLECTION = 'user_quant_workspaces';
  const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/homepage-437c0/databases/(default)/documents/${FIRESTORE_COLLECTION}`;
  const FIRESTORE_KEY = 'AIzaSyBeitTmyXj2MNAyCETk1FkD2h9mIDA8Z2Y';

  function getOrCreateDeviceUid() {
    try {
      let id = localStorage.getItem(DEVICE_UID_KEY);
      if (!id) {
        id = `device_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem(DEVICE_UID_KEY, id);
      }
      return id;
    } catch {
      return 'device_fallback';
    }
  }

  function getFirestoreSdk() {
    try {
      if (window.quantDb) return window.quantDb;
      if (window.parent && window.parent !== window && window.parent.db) return window.parent.db;
      if (typeof firebase !== 'undefined' && firebase.firestore) return firebase.firestore();
    } catch {}
    return null;
  }

  function getCurrentAccount() {
    try {
      const isSessionAdmin =
        sessionStorage.getItem('crytopnl_admin_authenticated') === '1' ||
        sessionStorage.getItem('coinhub_admin_authenticated') === '1';
      const raw = localStorage.getItem('crytopnl_user') || localStorage.getItem('coinhub_user');
      if (raw) {
        const user = JSON.parse(raw);
        const uname = String(user?.username || user?.nickname || '').trim();
        const clean = uname.toLowerCase().replace(/[^a-zA-Z0-9가-힣_-]/g, '');
        if (clean) {
          const uid = `user_${clean}`;
          return { loggedIn: true, uid, syncDocId: uid, displayName: uname };
        }
      }
      if (isSessionAdmin) {
        return { loggedIn: true, uid: 'user_admin', syncDocId: 'user_admin', displayName: 'admin' };
      }
    } catch {}
    const devUid = getOrCreateDeviceUid();
    return { loggedIn: false, uid: devUid, syncDocId: devUid, displayName: '비회원 기기' };
  }

  function keyWatchlist(uid) { return `crytopnl_mc_wl_${uid}`; }
  function keyAlerts(uid) { return `crytopnl_mc_al_${uid}`; }
  function keyWorkspace(uid) { return `crytopnl_mc_ws_${uid}`; }
  function keyDrawings(uid) { return `crytopnl_mc_dw_${uid}`; }
  function keyUpdatedAt(uid) { return `crytopnl_mc_ts_${uid}`; }
  function keyDirtyFlag(uid) { return `crytopnl_mc_dirty_${uid}`; }
  function firestoreDocUrl(docId) {
    return `${FIRESTORE_BASE}/${encodeURIComponent(docId)}?key=${FIRESTORE_KEY}`;
  }

  function isKrStockSymbol(sym) { return String(sym || '').startsWith('KRX:'); }
  function isUsStockSymbol(sym) { return String(sym || '').startsWith('US:'); }
  function isStockSymbol(sym) { return isKrStockSymbol(sym) || isUsStockSymbol(sym); }
  function isUpbitSymbol(sym) { return String(sym || '').startsWith('KRW-'); }
  function isKrwPricedSymbol(sym) { return isUpbitSymbol(sym) || isKrStockSymbol(sym); }
  function displaySymCode(sym) {
    return String(sym || '').replace(/^(KRX:|US:|NASDAQ:|NYSE:|AMEX:)/, '');
  }

  function isLightMode() {
    return document.documentElement.classList.contains('light-theme');
  }

  function applyTheme(theme, rerender = true) {
    const light = theme === 'light';
    document.documentElement.classList.toggle('light-theme', light);
    try { localStorage.setItem(THEME_KEY, light ? 'light' : 'dark'); } catch {}
    const icon = document.getElementById('theme-icon');
    const lbl = document.getElementById('theme-label');
    if (icon) icon.setAttribute('data-lucide', light ? 'moon' : 'sun');
    if (lbl) lbl.textContent = light ? '다크' : '라이트';
    if (window.lucide) window.lucide.createIcons();
    if (rerender) {
      const count = getVisiblePaneCount();
      for (let i = 0; i < count; i++) renderPane(i);
    }
  }

  function getTvColors() {
    if (isLightMode()) {
      return {
        bg: '#ffffff',
        text: '#334155',
        grid: 'rgba(226, 232, 240, 0.9)',
        border: '#e2e8f0'
      };
    }
    return {
      bg: '#0b0f19',
      text: '#94a3b8',
      grid: 'rgba(19, 29, 56, 0.65)',
      border: '#131d38'
    };
  }

  const STOCK_PRESET_CATALOG = [
    { symbol: 'KRX:005930', code: '005930', aliases: ['삼성전자', '삼전'], name: '삼성전자 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:000660', code: '000660', aliases: ['SK하이닉스', '하이닉스'], name: 'SK하이닉스 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:373220', code: '373220', aliases: ['LG에너지솔루션', '엘지에너지솔루션'], name: 'LG에너지솔루션 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:207940', code: '207940', aliases: ['삼성바이오로직스', '삼바'], name: '삼성바이오로직스 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:005380', code: '005380', aliases: ['현대차', '현대자동차'], name: '현대차 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:000270', code: '000270', aliases: ['기아', '기아차'], name: '기아 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:068270', code: '068270', aliases: ['셀트리온'], name: '셀트리온 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:105560', code: '105560', aliases: ['KB금융'], name: 'KB금융 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:005490', code: '005490', aliases: ['POSCO홀딩스', '포스코홀딩스', '포스코'], name: 'POSCO홀딩스 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:035420', code: '035420', aliases: ['NAVER', '네이버'], name: 'NAVER (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:035720', code: '035720', aliases: ['카카오'], name: '카카오 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:323410', code: '323410', aliases: ['카카오뱅크', '카뱅'], name: '카카오뱅크 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:006400', code: '006400', aliases: ['삼성SDI'], name: '삼성SDI (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:012450', code: '012450', aliases: ['한화에어로스페이스', '한화에어로'], name: '한화에어로스페이스 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:034020', code: '034020', aliases: ['두산에너빌리티'], name: '두산에너빌리티 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:042700', code: '042700', aliases: ['한미반도체'], name: '한미반도체 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:196170', code: '196170', aliases: ['알테오젠'], name: '알테오젠 (코스닥)', type: 'kr_stock' },
    { symbol: 'KRX:247540', code: '247540', aliases: ['에코프로비엠'], name: '에코프로비엠 (코스닥)', type: 'kr_stock' },
    { symbol: 'KRX:086520', code: '086520', aliases: ['에코프로'], name: '에코프로 (코스닥)', type: 'kr_stock' },
    { symbol: 'KRX:277810', code: '277810', aliases: ['레인보우로보틱스'], name: '레인보우로보틱스 (코스닥)', type: 'kr_stock' },
    { symbol: 'US:NVDA', code: 'NVDA', aliases: ['엔비디아', 'NVIDIA'], name: '엔비디아 NVIDIA (미국주식)', type: 'us_stock' },
    { symbol: 'US:TSLA', code: 'TSLA', aliases: ['테슬라', 'TESLA'], name: '테슬라 Tesla (미국주식)', type: 'us_stock' },
    { symbol: 'US:AAPL', code: 'AAPL', aliases: ['애플', 'APPLE'], name: '애플 Apple (미국주식)', type: 'us_stock' },
    { symbol: 'US:MSFT', code: 'MSFT', aliases: ['마이크로소프트', 'MS'], name: '마이크로소프트 (미국주식)', type: 'us_stock' },
    { symbol: 'US:AMZN', code: 'AMZN', aliases: ['아마존', 'AMAZON'], name: '아마존 Amazon (미국주식)', type: 'us_stock' },
    { symbol: 'US:GOOGL', code: 'GOOGL', aliases: ['구글', '알파벳', 'GOOGLE'], name: '알파벳 Google (미국주식)', type: 'us_stock' },
    { symbol: 'US:META', code: 'META', aliases: ['메타', '페이스북', 'META'], name: '메타 Meta (미국주식)', type: 'us_stock' },
    { symbol: 'US:AVGO', code: 'AVGO', aliases: ['브로드컴'], name: '브로드컴 Broadcom (미국주식)', type: 'us_stock' },
    { symbol: 'US:AMD', code: 'AMD', aliases: ['AMD', '에이엠디'], name: 'AMD (미국주식)', type: 'us_stock' },
    { symbol: 'US:PLTR', code: 'PLTR', aliases: ['팔란티어', 'PALANTIR'], name: '팔란티어 Palantir (미국주식)', type: 'us_stock' },
    { symbol: 'US:MSTR', code: 'MSTR', aliases: ['마이크로스트래티지', '스트래티지'], name: '스트래티지 MSTR (미국주식)', type: 'us_stock' },
    { symbol: 'US:COIN', code: 'COIN', aliases: ['코인베이스', 'COINBASE'], name: '코인베이스 Coinbase (미국주식)', type: 'us_stock' },
    { symbol: 'US:QQQ', code: 'QQQ', aliases: ['나스닥100', '나스닥ETF'], name: 'Invesco QQQ (나스닥100 ETF)', type: 'us_stock' },
    { symbol: 'US:SPY', code: 'SPY', aliases: ['S&P500', 'SPY'], name: 'SPDR S&P500 ETF (SPY)', type: 'us_stock' },
    { symbol: 'US:SOXL', code: 'SOXL', aliases: ['반도체3배', '속슬'], name: 'Direxion 반도체 3배 ETF (SOXL)', type: 'us_stock' },
    { symbol: 'US:SCHD', code: 'SCHD', aliases: ['슈드', '배당ETF'], name: 'Schwab 미국배당 ETF (SCHD)', type: 'us_stock' }
  ];

  function findStockPreset(inputStr) {
    const q = String(inputStr || '').trim();
    if (!q) return null;
    const upper = q.toUpperCase().replace(/^(KRX:|US:|NASDAQ:|NYSE:|AMEX:)/, '');
    return (
      STOCK_PRESET_CATALOG.find(
        (it) =>
          it.code.toUpperCase() === upper ||
          it.symbol.toUpperCase() === q.toUpperCase() ||
          it.aliases.some((al) => al.toUpperCase() === upper)
      ) || null
    );
  }

  function normalizeSymbolItem(item) {
    if (!item || !item.symbol) {
      return { symbol: 'BTCUSDT', name: '비트코인 (Binance USDT)', type: 'binance' };
    }
    const rawSym = String(item.symbol).trim();
    const sym = rawSym.toUpperCase();

    if (sym.startsWith('KRX:') || item.type === 'kr_stock' || /^\d{6}$/.test(sym)) {
      const code = sym.replace(/^KRX:/, '');
      const preset = findStockPreset(code);
      return {
        symbol: `KRX:${code}`,
        name: item.name || preset?.name || `${code} (국내주식)`,
        type: 'kr_stock'
      };
    }

    if (
      sym.startsWith('US:') ||
      sym.startsWith('NASDAQ:') ||
      sym.startsWith('NYSE:') ||
      sym.startsWith('AMEX:') ||
      item.type === 'us_stock' ||
      item.type === 'stock'
    ) {
      if (sym.includes('GOLD')) return { symbol: 'PAXGUSDT', name: '금 토큰 PAX Gold (USDT)', type: 'binance' };
      const ticker = sym.replace(/^(US|NASDAQ|NYSE|AMEX):/, '');
      if (/^\d{6}$/.test(ticker)) {
        const presetKr = findStockPreset(ticker);
        return { symbol: `KRX:${ticker}`, name: item.name || presetKr?.name || `${ticker} (국내주식)`, type: 'kr_stock' };
      }
      const presetUs = findStockPreset(ticker);
      return {
        symbol: `US:${ticker}`,
        name: item.name || presetUs?.name || `${ticker} (미국주식)`,
        type: 'us_stock'
      };
    }

    if (sym.startsWith('KRW-') || item.type === 'upbit') {
      const mkt = sym.startsWith('KRW-') ? sym : `KRW-${sym.replace(/USDT$/, '')}`;
      return { symbol: mkt, name: item.name || `${mkt} (업비트)`, type: 'upbit' };
    }

    return { symbol: sym, name: item.name || `${sym} (Binance)`, type: 'binance' };
  }

  const DEFAULT_WATCHLIST = [
    { symbol: 'BTCUSDT', name: '비트코인 (Binance USDT)', type: 'binance' },
    { symbol: 'ETHUSDT', name: '이더리움 (Binance USDT)', type: 'binance' },
    { symbol: 'SOLUSDT', name: '솔라나 (Binance USDT)', type: 'binance' },
    { symbol: 'XRPUSDT', name: '리플 (Binance USDT)', type: 'binance' },
    { symbol: 'KRW-BTC', name: '비트코인 (업비트 KRW)', type: 'upbit' },
    { symbol: 'KRW-ETH', name: '이더리움 (업비트 KRW)', type: 'upbit' },
    { symbol: 'KRW-XRP', name: '리플 (업비트 KRW)', type: 'upbit' },
    { symbol: 'KRW-SOL', name: '솔라나 (업비트 KRW)', type: 'upbit' },
    { symbol: 'KRW-ADA', name: '에이다 (업비트 KRW)', type: 'upbit' },
    { symbol: 'KRW-POL', name: '폴리곤 (업비트 KRW)', type: 'upbit' },
    { symbol: 'KRX:005930', name: '삼성전자 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:000660', name: 'SK하이닉스 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:035420', name: 'NAVER (코스피)', type: 'kr_stock' },
    { symbol: 'US:NVDA', name: '엔비디아 NVIDIA (미국주식)', type: 'us_stock' },
    { symbol: 'US:TSLA', name: '테슬라 Tesla (미국주식)', type: 'us_stock' },
    { symbol: 'US:AAPL', name: '애플 Apple (미국주식)', type: 'us_stock' },
    { symbol: 'US:QQQ', name: 'Invesco QQQ (나스닥100 ETF)', type: 'us_stock' }
  ];

  const QUICK_SYMBOLS = [
    { symbol: 'KRX:005930', name: '삼성전자 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:000660', name: 'SK하이닉스 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:005380', name: '현대차 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:035420', name: 'NAVER (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:035720', name: '카카오 (코스피)', type: 'kr_stock' },
    { symbol: 'KRX:247540', name: '에코프로비엠 (코스닥)', type: 'kr_stock' },
    { symbol: 'US:NVDA', name: '엔비디아 (미국주식)', type: 'us_stock' },
    { symbol: 'US:TSLA', name: '테슬라 (미국주식)', type: 'us_stock' },
    { symbol: 'US:AAPL', name: '애플 (미국주식)', type: 'us_stock' },
    { symbol: 'US:MSTR', name: '스트래티지 (미국주식)', type: 'us_stock' },
    { symbol: 'US:PLTR', name: '팔란티어 (미국주식)', type: 'us_stock' },
    { symbol: 'US:QQQ', name: '나스닥100 ETF (QQQ)', type: 'us_stock' },
    { symbol: 'BTCUSDT', name: '비트코인 (USDT)', type: 'binance' },
    { symbol: 'ETHUSDT', name: '이더리움 (USDT)', type: 'binance' },
    { symbol: 'SOLUSDT', name: '솔라나 (USDT)', type: 'binance' },
    { symbol: 'KRW-BTC', name: '비트코인 (업비트)', type: 'upbit' },
    { symbol: 'KRW-XRP', name: '리플 (업비트)', type: 'upbit' },
    { symbol: 'KRW-POL', name: '폴리곤 (업비트)', type: 'upbit' }
  ];

  const INDICATOR_DEFS = [
    { id: 'ema9', name: 'EMA 9 (초단기 이평)', group: '오버레이', color: '#38bdf8' },
    { id: 'ema20', name: 'EMA 20 (단기 추세)', group: '오버레이', color: '#f59e0b' },
    { id: 'ema50', name: 'EMA 50 (중기 추세)', group: '오버레이', color: '#06b6d4' },
    { id: 'ema200', name: 'EMA 200 (장기 추세)', group: '오버레이', color: '#a855f7' },
    { id: 'bb', name: '볼린저밴드 (20, 2)', group: '오버레이', color: '#60a5fa' },
    { id: 'supertrend', name: 'SuperTrend (10, 3) 추세 시그널', group: '오버레이', color: '#10b981' },
    { id: 'vwap', name: 'VWAP (거래량 가중 평균가)', group: '오버레이', color: '#f472b6' },
    { id: 'ichimoku', name: '일목균형표 (Ichimoku)', group: '오버레이', color: '#fb7185' },
    { id: 'rsi', name: 'RSI (14) 과매수·과매도', group: '하단 보조지표', color: '#a855f7' },
    { id: 'macd', name: 'MACD (12, 26, 9)', group: '하단 보조지표', color: '#06b6d4' },
    { id: 'stochrsi', name: 'Stochastic RSI (14, 14)', group: '하단 보조지표', color: '#f59e0b' }
  ];

  function createPaneConfig(symbol, name, type, _legacyTvSym, interval = '1d') {
    const norm = normalizeSymbolItem({ symbol, name, type });
    return {
      symbol: norm.symbol,
      name: norm.name,
      type: norm.type,
      interval,
      engine: 'pro',
      chartStyle: 'candle',
      logScale: false,
      indicators: {
        ema9: false,
        ema20: true,
        ema50: true,
        ema200: false,
        bb: false,
        supertrend: false,
        vwap: false,
        ichimoku: false,
        rsi: true,
        macd: false,
        stochrsi: false
      },
      drawings: { objects: [] },
      candles: [],
      backtestMarkers: [],
      chart: null,
      mainSeries: null,
      subCharts: [],
      resizeObs: null,
      drawOverlay: null
    };
  }

  function createDefaultPanes() {
    return [
      createPaneConfig('BTCUSDT', '비트코인 (Binance USDT)', 'binance', null, '1d'),
      createPaneConfig('KRW-BTC', '비트코인 (업비트 KRW)', 'upbit', null, '4h'),
      createPaneConfig('KRX:005930', '삼성전자 (코스피)', 'kr_stock', null, '1d'),
      createPaneConfig('US:NVDA', '엔비디아 NVIDIA (미국주식)', 'us_stock', null, '1d')
    ];
  }

  const initialAcc = getCurrentAccount();

  const state = {
    currentUid: initialAcc.uid,
    quickCatFilter: 'all',
    layout: '1', // '1' | '2h' | '2v' | '4'
    activePaneIdx: 0,
    activeTool: 'cursor',
    magnet: false,
    pendingPoint: null,
    wlFilter: 'all',
    rightTab: 'watchlist',
    drawerOpen: false,
    showBtMarkers: true,
    replay: {
      active: false,
      playing: false,
      cursorIdx: 0,
      timer: null
    },
    tickerMap: {},
    watchlist: DEFAULT_WATCHLIST.map(normalizeSymbolItem),
    alerts: [],
    drawingsBySymbol: {},
    panes: createDefaultPanes()
  };

  const drawCtrl = window.QuantDrawingEngine.createController({
    onToast: (m) => toast(m)
  });
  let toolbarHandle = null;

  function emptyDrawings() {
    return { objects: [] };
  }

  function loadDrawingsForSymbol(sym, candles) {
    const saved = state.drawingsBySymbol[sym];
    return window.QuantDrawingEngine.normalizeDrawingStore(saved, candles);
  }

  function buildWorkspacePayload() {
    return {
      layout: state.layout,
      activePaneIdx: state.activePaneIdx,
      panes: state.panes.map((p) => ({
        symbol: p.symbol,
        name: p.name,
        type: p.type,
        interval: p.interval,
        engine: p.engine,
        chartStyle: p.chartStyle,
        logScale: p.logScale,
        indicators: p.indicators
      }))
    };
  }

  let activeFirestoreUnsub = null;

  function formatKstShort(isoStr) {
    if (!isoStr) return '--';
    try {
      return new Date(isoStr).toLocaleString('ko-KR', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
    } catch {
      return isoStr;
    }
  }

  function updateAccountBadgeUi(statusText, stateMode = 'ok') {
    const acc = getCurrentAccount();
    const txt = document.getElementById('account-sync-text');
    const dot = document.getElementById('db-sync-dot');
    const saveLbl = document.getElementById('btn-save-label');
    const modalAcc = document.getElementById('db-modal-account');
    const modalLast = document.getElementById('db-modal-last-sync');
    const lastTs = (() => { try { return localStorage.getItem(keyUpdatedAt(acc.syncDocId)) || ''; } catch { return ''; } })();

    const labelPrefix = acc.loggedIn ? acc.displayName : '기기연동';
    if (txt) {
      txt.textContent = `${labelPrefix} · ${statusText || 'DB 자동연동됨'}`;
    }
    if (dot) {
      dot.className =
        stateMode === 'syncing'
          ? 'w-2 h-2 rounded-full bg-cyan-400 animate-pulse'
          : stateMode === 'queued'
          ? 'w-2 h-2 rounded-full bg-amber-400'
          : 'w-2 h-2 rounded-full bg-emerald-400';
    }
    if (saveLbl && statusText) saveLbl.textContent = statusText;
    if (modalAcc) modalAcc.textContent = acc.loggedIn ? `${acc.displayName} (${acc.syncDocId})` : `비회원 기기 (${acc.syncDocId.slice(0, 15)})`;
    if (modalLast) modalLast.textContent = lastTs ? formatKstShort(lastTs) : '방금 전';
    setGhStatusText(statusText || '실시간 자동 연동 활성', stateMode === 'err');
  }

  function buildFullCloudBundle(acc, nowIso) {
    state.panes.forEach((p) => {
      if (p.symbol && p.drawings) {
        state.drawingsBySymbol[p.symbol] = p.drawings;
      }
    });
    return {
      version: 4,
      uid: acc.syncDocId,
      username: acc.displayName,
      isGuest: !acc.loggedIn,
      updatedByClient: CLIENT_INSTANCE_ID,
      updatedAt: nowIso,
      watchlist: state.watchlist,
      alerts: state.alerts,
      drawingsBySymbol: state.drawingsBySymbol,
      workspace: buildWorkspacePayload()
    };
  }

  async function pushAccountWorkspaceToFirestore(silent = true) {
    const acc = getCurrentAccount();
    const docId = acc.syncDocId;
    if (!docId || state.currentUid !== docId) return false;

    const nowIso = (() => {
      try { return localStorage.getItem(keyUpdatedAt(docId)) || new Date().toISOString(); } catch { return new Date().toISOString(); }
    })();
    const bundle = buildFullCloudBundle(acc, nowIso);
    const payloadStr = JSON.stringify(bundle);

    updateAccountBadgeUi('DB 동기화 중...', 'syncing');

    // 1. Primary: Official Firebase Firestore SDK (with IndexedDB offline/quota queue & real-time sync)
    const db = getFirestoreSdk();
    if (db) {
      try {
        await db.collection(FIRESTORE_COLLECTION).doc(docId).set(
          {
            uid: docId,
            username: acc.displayName,
            isGuest: !acc.loggedIn,
            updatedByClient: CLIENT_INSTANCE_ID,
            updatedAt: nowIso,
            watchlistCount: state.watchlist.length,
            payloadJson: payloadStr
          },
          { merge: true }
        );
        try {
          localStorage.setItem(keyDirtyFlag(docId), '0');
          localStorage.setItem(keyUpdatedAt(docId), nowIso);
        } catch {}
        updateAccountBadgeUi('DB 자동연동됨', 'ok');
        if (!silent) toast(`✓ [${acc.displayName}] 주식·코인·그리기 내역이 데이터베이스에 저장되었습니다!`);
        return true;
      } catch (sdkErr) {
        // Fall through to REST fallback if SDK encounters an error
      }
    }

    // 2. Fallback: Direct Firestore REST PATCH
    try {
      const resp = await fetch(firestoreDocUrl(docId), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            uid: { stringValue: docId },
            username: { stringValue: acc.displayName },
            updatedByClient: { stringValue: CLIENT_INSTANCE_ID },
            updatedAt: { stringValue: nowIso },
            payloadJson: { stringValue: payloadStr }
          }
        })
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      try {
        localStorage.setItem(keyDirtyFlag(docId), '0');
        localStorage.setItem(keyUpdatedAt(docId), nowIso);
      } catch {}
      updateAccountBadgeUi('DB 자동연동됨', 'ok');
      if (!silent) toast(`✓ [${acc.displayName}] 주식·코인·그리기 내역이 데이터베이스에 저장되었습니다!`);
      return true;
    } catch {
      // Keep dirty='1' so background retry queue automatically flushes to DB as soon as available
      updateAccountBadgeUi('자동 재연동 대기', 'queued');
      if (!silent) toast('로컬에 안전 저장되었으며 DB 연결 즉시 자동 동기화됩니다.');
      return false;
    }
  }

  async function pullAccountWorkspaceFromFirestore(docId, silent = true) {
    if (!docId) return false;
    const isDirty = (() => { try { return localStorage.getItem(keyDirtyFlag(docId)) === '1'; } catch { return false; } })();

    // If local has unsynced edits, push them up first instead of overwriting with older DB state
    if (silent && isDirty) {
      return pushAccountWorkspaceToFirestore(true);
    }

    let rawJson = null;
    let docExists = false;

    const db = getFirestoreSdk();
    if (db) {
      try {
        const snap = await db.collection(FIRESTORE_COLLECTION).doc(docId).get();
        if (snap.exists) {
          docExists = true;
          rawJson = snap.data()?.payloadJson || null;
        }
      } catch {}
    }

    if (!docExists && !rawJson) {
      try {
        const resp = await fetch(firestoreDocUrl(docId));
        if (resp.status === 404) {
          if (localStorage.getItem(keyWatchlist(docId)) && state.currentUid === docId) {
            pushAccountWorkspaceToFirestore(true);
          }
          return false;
        }
        if (resp.ok) {
          const doc = await resp.json();
          rawJson = doc?.fields?.payloadJson?.stringValue || null;
          docExists = Boolean(rawJson);
        }
      } catch {}
    }

    if (!docExists || !rawJson) {
      if (localStorage.getItem(keyWatchlist(docId)) && state.currentUid === docId) {
        pushAccountWorkspaceToFirestore(true);
      }
      return false;
    }

    try {
      const bundle = JSON.parse(rawJson);
      if (state.currentUid !== docId) return false;

      const localUpdated = (() => { try { return localStorage.getItem(keyUpdatedAt(docId)) || ''; } catch { return ''; } })();
      const cloudUpdated = bundle.updatedAt || '';
      if (silent && localUpdated && cloudUpdated && new Date(localUpdated) >= new Date(cloudUpdated)) {
        updateAccountBadgeUi('DB 자동연동됨', 'ok');
        return false;
      }

      applyCloudBundle(bundle, docId);
      try { localStorage.setItem(keyDirtyFlag(docId), '0'); } catch {}
      renderWatchlist();
      renderAlertsList();
      renderMultiChartGrid();
      refreshWatchlistTickers();
      updateAccountBadgeUi('DB 자동연동됨', 'ok');
      if (!silent) toast('☁ 데이터베이스에서 최신 관심종목·주식·그리기를 불러왔습니다!');
      return true;
    } catch {
      return false;
    }
  }

  function subscribeRealtimeWorkspaceListener(docId) {
    if (activeFirestoreUnsub) {
      try { activeFirestoreUnsub(); } catch {}
      activeFirestoreUnsub = null;
    }
    const db = getFirestoreSdk();
    if (!db || !docId) return;

    try {
      activeFirestoreUnsub = db
        .collection(FIRESTORE_COLLECTION)
        .doc(docId)
        .onSnapshot(
          { includeMetadataChanges: true },
          (snap) => {
            if (state.currentUid !== docId) return;
            if (!snap.exists) return;

            if (!snap.metadata.hasPendingWrites) {
              const d = snap.data();
              if (d?.updatedByClient === CLIENT_INSTANCE_ID) {
                try { localStorage.setItem(keyDirtyFlag(docId), '0'); } catch {}
                updateAccountBadgeUi('DB 자동연동됨', 'ok');
                return;
              }
            }
            if (snap.metadata.hasPendingWrites) return;

            const isDirty = (() => { try { return localStorage.getItem(keyDirtyFlag(docId)) === '1'; } catch { return false; } })();
            if (isDirty) return;

            const rawJson = snap.data()?.payloadJson;
            if (!rawJson) return;
            try {
              const bundle = JSON.parse(rawJson);
              if (bundle.updatedByClient === CLIENT_INSTANCE_ID) return;
              const localUpdated = localStorage.getItem(keyUpdatedAt(docId)) || '';
              const cloudUpdated = bundle.updatedAt || '';
              if (localUpdated && cloudUpdated && new Date(localUpdated) >= new Date(cloudUpdated)) return;

              applyCloudBundle(bundle, docId);
              renderWatchlist();
              renderAlertsList();
              renderMultiChartGrid();
              refreshWatchlistTickers();
              updateAccountBadgeUi('DB 실시간 반영됨', 'ok');
            } catch {}
          },
          () => {}
        );
    } catch {}
  }

  function loadAccountWorkspaceIntoMemory(acc) {
    const uid = acc.syncDocId;
    state.currentUid = uid;

    const hasAccountData = (() => {
      try { return localStorage.getItem(keyWatchlist(uid)) !== null || localStorage.getItem(keyWorkspace(uid)) !== null; } catch { return false; }
    })();

    if (!hasAccountData) {
      // Carry over from guest device or legacy v2 keys if this fresh account has no saved workspace yet
      const devUid = getOrCreateDeviceUid();
      const guestWl = acc.loggedIn ? loadJson(keyWatchlist(devUid), null) : null;
      const guestDw = acc.loggedIn ? loadJson(keyDrawings(devUid), null) : null;
      const guestWs = acc.loggedIn ? loadJson(keyWorkspace(devUid), null) : null;
      const guestAl = acc.loggedIn ? loadJson(keyAlerts(devUid), null) : null;

      const alreadyMigrated = (() => { try { return localStorage.getItem(LEGACY_MIGRATED_FLAG); } catch { return null; } })();
      const legacyWl = !alreadyMigrated ? loadJson(LEGACY_WATCHLIST, null) : null;
      const legacyDw = !alreadyMigrated ? loadJson(LEGACY_DRAWINGS, null) : null;
      const legacyWs = !alreadyMigrated ? loadJson(LEGACY_WORKSPACE, null) : null;
      const legacyAl = !alreadyMigrated ? loadJson(LEGACY_ALERTS, null) : null;

      const seedWl = guestWl || legacyWl || loadJson('crytopnl_mc_wl_guest', null);
      const seedDw = guestDw || legacyDw || loadJson('crytopnl_mc_dw_guest', null);
      const seedWs = guestWs || legacyWs || loadJson('crytopnl_mc_ws_guest', null);
      const seedAl = guestAl || legacyAl || loadJson('crytopnl_mc_al_guest', null);

      if (seedWl || seedDw || seedWs) {
        if (seedWl) saveJson(keyWatchlist(uid), seedWl);
        if (seedDw) saveJson(keyDrawings(uid), seedDw);
        if (seedWs) saveJson(keyWorkspace(uid), seedWs);
        if (seedAl) saveJson(keyAlerts(uid), seedAl);
        if (acc.loggedIn && !alreadyMigrated) {
          try { localStorage.setItem(LEGACY_MIGRATED_FLAG, uid); } catch {}
        }
      }
    }

    const loadedWl = loadJson(keyWatchlist(uid), null);
    state.watchlist = (Array.isArray(loadedWl) && loadedWl.length > 0 ? loadedWl : DEFAULT_WATCHLIST).map(normalizeSymbolItem);
    state.alerts = loadJson(keyAlerts(uid), []);
    state.drawingsBySymbol = loadJson(keyDrawings(uid), {});
    restoreWorkspaceState(uid);
    updateAccountBadgeUi('DB 자동연동됨', 'ok');
  }

  function reloadForCurrentAccount(forceToast = false) {
    const nextAcc = getCurrentAccount();
    if (!forceToast && nextAcc.syncDocId === state.currentUid) {
      updateAccountBadgeUi();
      return;
    }
    if (state.replay.active) stopReplay();
    loadAccountWorkspaceIntoMemory(nextAcc);
    renderWatchlist();
    renderAlertsList();
    renderMultiChartGrid();
    refreshWatchlistTickers();
    subscribeRealtimeWorkspaceListener(nextAcc.syncDocId);
    pullAccountWorkspaceFromFirestore(nextAcc.syncDocId, true);
    if (nextAcc.loggedIn) {
      toast(`👤 [${nextAcc.displayName}] 계정의 DB 관심종목·주식·그리기가 자동 연동되었습니다.`);
    } else {
      toast('기기별 DB 자동 연동 모드로 전환되었습니다.');
    }
  }

  function flushPendingDatabaseSync() {
    if (window.__acctCloudSaveTimer) {
      clearTimeout(window.__acctCloudSaveTimer);
      window.__acctCloudSaveTimer = null;
      pushAccountWorkspaceToFirestore(true);
      return;
    }
    const acc = getCurrentAccount();
    const isDirty = (() => { try { return localStorage.getItem(keyDirtyFlag(acc.syncDocId)) === '1'; } catch { return false; } })();
    if (isDirty) {
      pushAccountWorkspaceToFirestore(true);
    }
  }

  function saveWorkspaceState(showFeedback = false) {
    const acc = getCurrentAccount();
    const uid = acc.syncDocId;
    state.currentUid = uid;

    // Save drawings per symbol
    state.panes.forEach((p) => {
      if (p.symbol && p.drawings) {
        state.drawingsBySymbol[p.symbol] = p.drawings;
      }
    });
    saveJson(keyDrawings(uid), state.drawingsBySymbol);

    // Save layout & all 4 panes' configuration (symbol, tf, indicators, style, log)
    const wsPayload = buildWorkspacePayload();
    saveJson(keyWorkspace(uid), wsPayload);
    saveJson(keyWatchlist(uid), state.watchlist);
    saveJson(keyAlerts(uid), state.alerts);
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(keyUpdatedAt(uid), nowIso);
      localStorage.setItem(keyDirtyFlag(uid), '1');
    } catch {}

    clearTimeout(window.__acctCloudSaveTimer);
    if (showFeedback) {
      window.__acctCloudSaveTimer = null;
      pushAccountWorkspaceToFirestore(false);
    } else {
      updateAccountBadgeUi('DB 저장 중...', 'syncing');
      window.__acctCloudSaveTimer = setTimeout(() => {
        window.__acctCloudSaveTimer = null;
        pushAccountWorkspaceToFirestore(true);
      }, 350);
    }
  }

  function setGhStatusText(msg, isErr = false) {
    const el = document.getElementById('gh-sync-status');
    if (el) {
      el.textContent = msg;
      el.className = `font-mono-num text-[11px] font-bold ${isErr ? 'text-rose-400' : 'text-emerald-400'}`;
    }
  }

  function applyCloudBundle(bundle, targetUid) {
    const uid = targetUid || state.currentUid || getCurrentAccount().syncDocId;
    if (!bundle || typeof bundle !== 'object') return false;
    if (Array.isArray(bundle.watchlist) && bundle.watchlist.length > 0) {
      const seen = new Set();
      state.watchlist = bundle.watchlist
        .filter((it) => it && it.symbol)
        .map(normalizeSymbolItem)
        .filter((it) => {
          if (seen.has(it.symbol)) return false;
          seen.add(it.symbol);
          return true;
        });
      if (state.watchlist.length === 0) state.watchlist = DEFAULT_WATCHLIST.map(normalizeSymbolItem);
      saveJson(keyWatchlist(uid), state.watchlist);
    }
    if (Array.isArray(bundle.alerts)) {
      state.alerts = bundle.alerts;
      saveJson(keyAlerts(uid), state.alerts);
    }
    if (bundle.drawingsBySymbol && typeof bundle.drawingsBySymbol === 'object') {
      state.drawingsBySymbol = bundle.drawingsBySymbol;
      saveJson(keyDrawings(uid), state.drawingsBySymbol);
    }
    if (bundle.workspace) {
      saveJson(keyWorkspace(uid), bundle.workspace);
      restoreWorkspaceState(uid);
    }
    if (bundle.updatedAt) {
      try { localStorage.setItem(keyUpdatedAt(uid), bundle.updatedAt); } catch {}
    }
    return true;
  }

  function restoreWorkspaceState(targetUid) {
    const uid = targetUid || state.currentUid || getCurrentAccount().syncDocId;
    const saved = loadJson(keyWorkspace(uid), null);
    if (saved) {
      state.layout = saved.layout || '1';
      state.activePaneIdx = typeof saved.activePaneIdx === 'number' ? saved.activePaneIdx : 0;
      if (Array.isArray(saved.panes) && saved.panes.length === 4) {
        state.panes = saved.panes.map((sp) => {
          const base = createPaneConfig(sp.symbol, sp.name, sp.type, sp.tvSymbol, sp.interval || '1d');
          base.engine = sp.engine || base.engine;
          base.chartStyle = sp.chartStyle || 'candle';
          base.logScale = Boolean(sp.logScale);
          if (sp.indicators) base.indicators = { ...base.indicators, ...sp.indicators };
          base.drawings = loadDrawingsForSymbol(base.symbol);
          return base;
        });
      }
    } else {
      state.layout = '1';
      state.activePaneIdx = 0;
      state.panes = createDefaultPanes();
      state.panes.forEach((p) => {
        p.drawings = loadDrawingsForSymbol(p.symbol);
      });
    }
    document.querySelectorAll('#layout-selector [data-layout]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-layout') === state.layout);
    });
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function toast(msg) {
    const el = document.getElementById('tv-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__tvToastTimer);
    window.__tvToastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function fmtPrice(p, symbol = '') {
    if (p === undefined || p === null || isNaN(p)) return '--';
    const isKrw = isKrwPricedSymbol(symbol);
    if (isKrw) {
      if (Math.abs(p) >= 100) return Math.round(p).toLocaleString('ko-KR') + '원';
      return Number(p).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '원';
    }
    if (isUsStockSymbol(symbol)) {
      return Number(p).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    const abs = Math.abs(p);
    if (abs >= 1000) return p.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    if (abs >= 1) return p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
    return p.toFixed(6);
  }

  function fmtSymPrice(symbol, p) {
    if (p === undefined || p === null || isNaN(p)) return '--';
    return isKrwPricedSymbol(symbol) ? fmtPrice(p, symbol) : `$${fmtPrice(p, symbol)}`;
  }

  function getActivePane() {
    return state.panes[state.activePaneIdx] || state.panes[0];
  }

  function getVisiblePaneCount() {
    if (state.layout === '1') return 1;
    if (state.layout === '4') return 4;
    return 2;
  }

  function getIntervalSeconds(interval) {
    const map = { '1m': 60, '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800 };
    return map[interval] || 86400;
  }

  function getCandleBucketTime(nowSec, interval) {
    const sec = getIntervalSeconds(interval);
    if (interval === '1w') {
      return Math.floor((nowSec - 345600) / 604800) * 604800 + 345600;
    }
    return Math.floor(nowSec / sec) * sec;
  }

  function formatCandleRemaining(interval) {
    const nowSec = Math.floor(Date.now() / 1000);
    const dur = getIntervalSeconds(interval);
    const start = getCandleBucketTime(nowSec, interval);
    const rem = Math.max(0, start + dur - nowSec);
    const d = Math.floor(rem / 86400);
    const h = Math.floor((rem % 86400) / 3600);
    const m = Math.floor((rem % 3600) / 60);
    const s = rem % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (d > 0) return `${d}d ${pad(h)}:${pad(m)}`;
    if (dur > 3600) return `${pad(h)}:${pad(m)}:${pad(s)}`;
    return `${pad(m)}:${pad(s)}`;
  }

  async function fetchBithumbKrwCandles(coinSym, interval, limit = 200) {
    const bMap = {
      '1m': { ep: '1m', bucket: 60 },
      '5m': { ep: '5m', bucket: 300 },
      '15m': { ep: '5m', bucket: 900 },
      '1h': { ep: '1h', bucket: 3600 },
      '4h': { ep: '1h', bucket: 14400 },
      '1d': { ep: '24h', bucket: 86400 },
      '1w': { ep: '24h', bucket: 604800 }
    };
    const cfg = bMap[interval] || bMap['1d'];
    const candidates = coinSym === 'POL' ? ['POL', 'MATIC'] : [coinSym];
    for (const sym of candidates) {
      try {
        const bResp = await fetch(`https://api.bithumb.com/public/candlestick/${encodeURIComponent(sym)}_KRW/${cfg.ep}`);
        if (!bResp.ok) continue;
        const bJson = await bResp.json();
        if (!bJson || bJson.status !== '0000' || !Array.isArray(bJson.data) || bJson.data.length === 0) continue;

        const bucketMap = new Map();
        const rawSlice = bJson.data.slice(-Math.max(limit * 8, 600));
        rawSlice.forEach((row) => {
          const sec = Math.floor(Number(row[0]) / 1000);
          if (!sec) return;
          const bTime = interval === '1w' ? getCandleBucketTime(sec, '1w') : Math.floor(sec / cfg.bucket) * cfg.bucket;
          const o = parseFloat(row[1]);
          const c = parseFloat(row[2]);
          const h = parseFloat(row[3]);
          const l = parseFloat(row[4]);
          const v = parseFloat(row[5]) || 0;
          if (!bucketMap.has(bTime)) {
            bucketMap.set(bTime, { time: bTime, open: o, high: h, low: l, close: c, volume: v });
          } else {
            const cur = bucketMap.get(bTime);
            cur.high = Math.max(cur.high, h);
            cur.low = Math.min(cur.low, l);
            cur.close = c;
            cur.volume += v;
          }
        });
        const out = Array.from(bucketMap.values()).sort((a, b) => a.time - b.time).slice(-limit);
        if (out.length > 5) return out;
      } catch (e) {}
    }
    return null;
  }

  const secidHintMap = {};
  let stocksMasterCache = null;
  let stocksMasterPromise = null;

  async function ensureStocksMasterLoaded() {
    if (stocksMasterCache) return stocksMasterCache;
    if (!stocksMasterPromise) {
      stocksMasterPromise = fetch('/quant/data/stocks-master.json?v=20261227_04')
        .then((r) => (r.ok ? r.json() : []))
        .then((arr) => {
          if (!Array.isArray(arr)) return [];
          stocksMasterCache = arr.map((row) => {
            const sym = String(row[0] || '');
            const rawName = String(row[1] || '');
            const mktLabel = String(row[2] || '');
            const mktNum = row[3] ? String(row[3]) : sym.startsWith('KRX:') ? '177' : '';
            const enName = String(row[4] || '');
            const code = displaySymCode(sym);
            if (mktNum) secidHintMap[sym] = `${mktNum}.${code}`;
            const isKr = sym.startsWith('KRX:');
            return {
              symbol: sym,
              code,
              rawName,
              enName,
              name: `${rawName} (${mktLabel || (isKr ? '국내주식' : '미국주식')})`,
              type: isKr ? 'kr_stock' : 'us_stock'
            };
          });
          return stocksMasterCache;
        })
        .catch(() => {
          stocksMasterCache = [];
          return [];
        });
    }
    return stocksMasterPromise;
  }

  function searchEastMoneyJsonp(query) {
    return new Promise((resolve) => {
      const q = String(query || '').trim();
      if (!q) return resolve([]);
      const cbName = `__emSugCb_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const script = document.createElement('script');
      let done = false;
      const cleanup = () => {
        if (done) return;
        done = true;
        try { delete window[cbName]; } catch { window[cbName] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      };
      const timer = setTimeout(() => {
        cleanup();
        resolve([]);
      }, 2500);

      window[cbName] = (res) => {
        clearTimeout(timer);
        cleanup();
        const rows = res?.QuotationCodeTable?.Data;
        if (!Array.isArray(rows)) return resolve([]);
        const mapped = rows
          .filter((r) => r && r.Code && ['177', '105', '106', '107'].includes(String(r.MktNum)))
          .map((r) => {
            const isKr = String(r.MktNum) === '177';
            const code = String(r.Code).toUpperCase();
            const sym = isKr ? `KRX:${code}` : `US:${code}`;
            if (r.QuoteID) secidHintMap[sym] = r.QuoteID;
            const preset = findStockPreset(code);
            return {
              symbol: sym,
              code,
              name: preset?.name || `${r.Name || code} (${isKr ? '국내주식' : '미국주식'})`,
              type: isKr ? 'kr_stock' : 'us_stock'
            };
          });
        resolve(mapped);
      };

      script.onerror = () => {
        clearTimeout(timer);
        cleanup();
        resolve([]);
      };
      script.src = `https://searchadapter.eastmoney.com/api/suggest/get?cb=${cbName}&input=${encodeURIComponent(q)}&type=14&count=10`;
      document.head.appendChild(script);
    });
  }

  async function searchStocksCatalog(query, preferredType = '') {
    const q = String(query || '').trim();
    if (!q) return [];
    const qUp = q.toUpperCase().replace(/^(KRX:|US:|NASDAQ:|NYSE:|AMEX:)/, '');

    const presetMatches = STOCK_PRESET_CATALOG.filter(
      (it) =>
        it.code.toUpperCase().includes(qUp) ||
        it.name.toUpperCase().includes(qUp) ||
        it.aliases.some((a) => a.toUpperCase().includes(qUp))
    );

    const master = await ensureStocksMasterLoaded();
    const exact = [];
    const prefix = [];
    const partial = [];

    for (let i = 0; i < master.length; i++) {
      const it = master[i];
      const codeUp = it.code.toUpperCase();
      const nameUp = it.rawName.toUpperCase();
      const enUp = it.enName.toUpperCase();
      if (codeUp === qUp || nameUp === qUp) {
        exact.push(it);
      } else if (codeUp.startsWith(qUp) || nameUp.startsWith(qUp) || (enUp && enUp.startsWith(qUp))) {
        prefix.push(it);
      } else if (nameUp.includes(qUp) || codeUp.includes(qUp) || (enUp && enUp.includes(qUp))) {
        partial.push(it);
      }
      if (exact.length + prefix.length > 25) break;
    }

    const seen = new Set();
    let merged = [...exact, ...presetMatches, ...prefix, ...partial].filter((it) => {
      if (seen.has(it.symbol)) return false;
      seen.add(it.symbol);
      return true;
    });

    if (merged.length === 0) {
      const remote = await searchEastMoneyJsonp(q);
      merged = remote.filter((it) => {
        if (seen.has(it.symbol)) return false;
        seen.add(it.symbol);
        return true;
      });
    }

    if (preferredType === 'kr_stock' || preferredType === 'us_stock') {
      merged.sort((a, b) => (a.type === preferredType ? -1 : 1) - (b.type === preferredType ? -1 : 1));
    }
    return merged.slice(0, 12);
  }

  function aggregateStock4hCandles(candles) {
    const map = new Map();
    for (const c of candles) {
      const bTime = Math.floor(c.time / 14400) * 14400;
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

  async function fetchStockMarketKlines(symbol, interval, limit = 300) {
    await ensureStocksMasterLoaded();
    const code = displaySymCode(symbol);
    const kltMap = { '1m': '1', '5m': '5', '15m': '15', '1h': '60', '4h': '60', '1d': '101', '1w': '102' };
    const klt = kltMap[interval] || '101';
    const reqLimit = interval === '4h' ? Math.min(1000, limit * 4) : limit;

    let secidCandidates = [];
    if (isKrStockSymbol(symbol)) {
      secidCandidates = [`177.${code}`];
    } else {
      const hinted = secidHintMap[symbol];
      secidCandidates = [...new Set([hinted, `105.${code}`, `107.${code}`, `106.${code}`].filter(Boolean))];
    }

    for (const secid of secidCandidates) {
      try {
        const url = `https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=${encodeURIComponent(secid)}&fields1=f1,f2,f3&fields2=f51,f52,f53,f54,f55,f56&klt=${klt}&fqt=1&end=20500101&lmt=${reqLimit}`;
        const r = await fetch(url);
        if (!r.ok) continue;
        const j = await r.json();
        const kl = j?.data?.klines;
        if (Array.isArray(kl) && kl.length > 0) {
          secidHintMap[symbol] = secid;
          const seenTime = new Set();
          let parsed = kl
            .map((line) => {
              const parts = String(line).split(',');
              // EastMoney timestamps are CST (UTC+8) for both KRX (177) and US (105/106/107)
              const dtStr = parts[0].includes(' ') ? parts[0].replace(' ', 'T') + ':00+08:00' : parts[0] + 'T00:00:00Z';
              return {
                time: Math.floor(new Date(dtStr).getTime() / 1000),
                open: parseFloat(parts[1]),
                close: parseFloat(parts[2]),
                high: parseFloat(parts[3]),
                low: parseFloat(parts[4]),
                volume: parseFloat(parts[5] || 0)
              };
            })
            .filter((c) => {
              if (!c.time || isNaN(c.open) || isNaN(c.close) || seenTime.has(c.time)) return false;
              seenTime.add(c.time);
              return true;
            })
            .sort((a, b) => a.time - b.time);

          if (interval === '4h' && parsed.length > 1) {
            parsed = aggregateStock4hCandles(parsed);
          }
          parsed = parsed.slice(-limit);

          if (parsed.length > 0) {
            const last = parsed[parsed.length - 1];
            const prev = parsed[parsed.length - 2] || last;
            if (!state.tickerMap[symbol]) {
              state.tickerMap[symbol] = {
                price: last.close,
                pct: prev.close > 0 ? ((last.close - prev.close) / prev.close) * 100 : 0
              };
            }
            return parsed;
          }
        }
      } catch {}
    }
    throw new Error(`${code} 주식 시세를 불러올 수 없습니다`);
  }

  async function fetchMarketKlines(symbol, interval, limit = 300) {
    if (isStockSymbol(symbol)) {
      return fetchStockMarketKlines(symbol, interval, limit);
    }
    if (String(symbol).startsWith('KRW-')) {
      const coinSym = String(symbol).replace(/^KRW-/, '').toUpperCase();
      const epMap = {
        '1m': 'minutes/1',
        '5m': 'minutes/5',
        '15m': 'minutes/15',
        '1h': 'minutes/60',
        '4h': 'minutes/240',
        '1d': 'days',
        '1w': 'weeks'
      };
      const ep = epMap[interval] || 'days';
      const cnt = Math.min(200, limit);

      // 1. Try Upbit Official Candles first
      try {
        const resp = await fetch(`https://api.upbit.com/v1/candles/${ep}?market=${encodeURIComponent(symbol)}&count=${cnt}`);
        if (resp.ok) {
          const raw = await resp.json();
          const seen = new Set();
          const upbitCandles = raw
            .slice()
            .reverse()
            .map((k) => ({
              time: Math.floor(new Date(k.candle_date_time_utc + 'Z').getTime() / 1000),
              open: Number(k.opening_price),
              high: Number(k.high_price),
              low: Number(k.low_price),
              close: Number(k.trade_price),
              volume: Number(k.candle_acc_trade_volume)
            }))
            .filter((b) => {
              if (!b.time || seen.has(b.time)) return false;
              seen.add(b.time);
              return true;
            })
            .sort((a, b) => a.time - b.time);
          if (upbitCandles.length > 5) return upbitCandles;
        }
      } catch (e) {}

      // 2. Fallback to Bithumb Native KRW Candlestick API (CORS *, immune to Upbit 429)
      const bithumbCandles = await fetchBithumbKrwCandles(coinSym, interval, cnt);
      if (bithumbCandles && bithumbCandles.length > 5) {
        const knownPrice = state.tickerMap[symbol]?.price;
        if (knownPrice > 0) {
          const last = bithumbCandles[bithumbCandles.length - 1];
          last.close = knownPrice;
          last.high = Math.max(last.high, knownPrice);
          last.low = Math.min(last.low, knownPrice);
        }
        return bithumbCandles;
      }

      // 3. Fallback for Upbit-only coins: Binance USDT * Live KRW Anchor
      const binSym = `${coinSym === 'POL' ? 'POL' : coinSym}USDT`;
      const bResp = await fetch(`https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(binSym)}&interval=${interval}&limit=${cnt}`);
      if (bResp.ok) {
        const bRaw = await bResp.json();
        if (Array.isArray(bRaw) && bRaw.length > 0) {
          const lastUsdt = parseFloat(bRaw[bRaw.length - 1][4]) || 1;
          const knownKrw = state.tickerMap[symbol]?.price;
          const fx = knownKrw > 0 ? knownKrw / lastUsdt : (state.usdtKrwRate || 1385);
          return bRaw.map((k) => ({
            time: Math.floor(k[0] / 1000),
            open: parseFloat(k[1]) * fx,
            high: parseFloat(k[2]) * fx,
            low: parseFloat(k[3]) * fx,
            close: parseFloat(k[4]) * fx,
            volume: parseFloat(k[5])
          }));
        }
      }
      throw new Error('원화 마켓 캔들을 불러올 수 없습니다');
    }

    const resp = await fetch(`https://api.binance.com/api/v3/klines?symbol=${encodeURIComponent(symbol)}&interval=${interval}&limit=${limit}`);
    if (!resp.ok) throw new Error(`Binance HTTP ${resp.status}`);
    const raw = await resp.json();
    return raw.map((k) => ({
      time: Math.floor(k[0] / 1000),
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5])
    }));
  }

  async function refreshWatchlistTickers() {
    const binanceSyms = [...new Set(state.watchlist.filter((w) => !isUpbitSymbol(w.symbol) && !isStockSymbol(w.symbol)).map((w) => w.symbol))];
    const upbitSyms = [...new Set(state.watchlist.filter((w) => isUpbitSymbol(w.symbol)).map((w) => w.symbol))];
    const stockSet = new Set(state.watchlist.filter((w) => isStockSymbol(w.symbol)).map((w) => w.symbol));
    for (let i = 0; i < getVisiblePaneCount(); i++) {
      const ps = state.panes[i]?.symbol;
      if (isStockSymbol(ps)) stockSet.add(ps);
    }
    const stockSyms = [...stockSet];

    try {
      if (binanceSyms.length > 0) {
        const chunkSize = 40;
        for (let i = 0; i < binanceSyms.length; i += chunkSize) {
          const chunk = binanceSyms.slice(i, i + chunkSize);
          const qs = encodeURIComponent(JSON.stringify(chunk));
          const resp = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${qs}`);
          if (resp.ok) {
            const arr = await resp.json();
            arr.forEach((t) => {
              state.tickerMap[t.symbol] = {
                price: parseFloat(t.lastPrice),
                pct: parseFloat(t.priceChangePercent)
              };
            });
          } else {
            await Promise.allSettled(
              chunk.map(async (sym) => {
                const r = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${encodeURIComponent(sym)}`);
                if (!r.ok) return;
                const t = await r.json();
                state.tickerMap[t.symbol] = {
                  price: parseFloat(t.lastPrice),
                  pct: parseFloat(t.priceChangePercent)
                };
              })
            );
          }
        }
      }

      if (upbitSyms.length > 0) {
        let upbitOk = false;
        try {
          const uResp = await fetch(`https://api.upbit.com/v1/ticker?markets=${encodeURIComponent(upbitSyms.join(','))}`);
          if (uResp.ok) {
            const uArr = await uResp.json();
            if (Array.isArray(uArr) && uArr.length > 0) {
              upbitOk = true;
              uArr.forEach((t) => {
                state.tickerMap[t.market] = {
                  price: Number(t.trade_price),
                  pct: Number(t.signed_change_rate) * 100
                };
              });
            }
          }
        } catch (e) {}

        // Fallback / Merge with Bithumb ALL_KRW whenever Upbit 429s
        if (!upbitOk || upbitSyms.some((m) => !state.tickerMap[m])) {
          try {
            const bResp = await fetch('https://api.bithumb.com/public/ticker/ALL_KRW');
            if (bResp.ok) {
              const bJson = await bResp.json();
              const bd = bJson?.data || {};
              if (bd.USDT?.closing_price) state.usdtKrwRate = Number(bd.USDT.closing_price) || 1385;
              upbitSyms.forEach((mkt) => {
                if (upbitOk && state.tickerMap[mkt]) return;
                const coin = mkt.replace(/^KRW-/, '');
                const row = bd[coin] || (coin === 'POL' ? bd.MATIC : null);
                if (row && row.closing_price) {
                  state.tickerMap[mkt] = {
                    price: Number(row.closing_price),
                    pct: Number(row.fluctate_rate_24H || 0)
                  };
                }
              });
            }
          } catch (e) {}
        }
      }

      if (stockSyms.length > 0) {
        try {
          await ensureStocksMasterLoaded();
          const secids = [];
          stockSyms.forEach((sym) => {
            const code = displaySymCode(sym);
            if (isKrStockSymbol(sym)) {
              secids.push(`177.${code}`);
            } else if (secidHintMap[sym]) {
              secids.push(secidHintMap[sym]);
            } else {
              secids.push(`105.${code}`, `107.${code}`, `106.${code}`);
            }
          });
          const sResp = await fetch(
            `https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&fields=f2,f3,f12,f13,f14,f18&secids=${encodeURIComponent([...new Set(secids)].join(','))}`
          );
          if (sResp.ok) {
            const sJson = await sResp.json();
            const diff = sJson?.data?.diff;
            if (Array.isArray(diff)) {
              diff.forEach((row) => {
                if (!row || !row.f12) return;
                const code = String(row.f12).toUpperCase();
                const mkt = String(row.f13);
                const sym = mkt === '177' ? `KRX:${code}` : `US:${code}`;
                secidHintMap[sym] = `${mkt}.${code}`;
                const liveP = Number(row.f2);
                const prevP = Number(row.f18);
                const price = liveP > 0 ? liveP : prevP;
                const pct = typeof row.f3 === 'number' && !isNaN(row.f3) ? Number(row.f3) : 0;
                if (price > 0) {
                  applyLivePriceTickToKrwPanes(sym, price, pct);
                }
              });
            }
          }
        } catch {}
      }

      renderWatchlist();
      checkPriceAlerts();
    } catch {}
  }

  function checkPriceAlerts() {
    let changed = false;
    state.alerts.forEach((al) => {
      if (al.triggered) return;
      const tk = state.tickerMap[al.symbol];
      if (!tk) return;
      const hit = (al.cond === 'above' && tk.price >= al.price) || (al.cond === 'below' && tk.price <= al.price);
      if (hit) {
        al.triggered = true;
        changed = true;
        toast(`🔔 알림 도달! ${displaySymCode(al.symbol)} ${fmtSymPrice(al.symbol, tk.price)} (${al.memo || (al.cond === 'above' ? '돌파' : '하락')})`);
      }
    });
    if (changed) {
      saveWorkspaceState(false);
      renderAlertsList();
    }
  }

  function getSymbolBadgeMeta(symbol) {
    if (isKrStockSymbol(symbol)) return { short: '국내주식', marketDesc: 'KRX 한국거래소', cls: 'bg-emerald-500/20 text-emerald-400', rowCls: 'bg-emerald-500/15 text-emerald-400' };
    if (isUsStockSymbol(symbol)) return { short: '미국주식', marketDesc: 'US NASDAQ·NYSE', cls: 'bg-violet-500/20 text-violet-400', rowCls: 'bg-violet-500/15 text-violet-400' };
    if (isUpbitSymbol(symbol)) return { short: '업비트', marketDesc: '업비트 원화마켓', cls: 'bg-cyan-500/20 text-cyan-400', rowCls: 'bg-cyan-500/15 text-cyan-400' };
    return { short: 'BINANCE', rowShort: 'USDT', marketDesc: 'Binance Spot', cls: 'bg-amber-500/20 text-amber-400', rowCls: 'bg-amber-500/15 text-amber-400' };
  }

  function syncTopToolbarToActivePane() {
    const p = getActivePane();
    const meta = getSymbolBadgeMeta(p.symbol);
    document.getElementById('top-active-symbol').textContent = displaySymCode(p.symbol);
    const typeEl = document.getElementById('top-active-type');
    if (typeEl) {
      typeEl.textContent = meta.short;
      typeEl.className = `text-[10px] px-1.5 py-0.5 rounded ${meta.cls} font-bold`;
    }

    document.querySelectorAll('#top-tf-bar [data-tf]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tf') === p.interval);
    });

    const styleSel = document.getElementById('sel-chart-style');
    if (styleSel) styleSel.value = p.chartStyle;

    const activeIndCount = Object.values(p.indicators).filter(Boolean).length;
    document.getElementById('top-ind-count').textContent = activeIndCount;

    if (toolbarHandle) toolbarHandle.refresh();
    renderWatchlistDetail();
  }

  function renderWatchlistDetail() {
    const p = getActivePane();
    const tk = state.tickerMap[p.symbol];
    const meta = getSymbolBadgeMeta(p.symbol);
    document.getElementById('wld-sym').textContent = displaySymCode(p.symbol);
    document.getElementById('wld-name').textContent = `${p.name} · ${meta.marketDesc}`;
    document.getElementById('wld-price').textContent = tk ? fmtSymPrice(p.symbol, tk.price) : '--';
    const chgEl = document.getElementById('wld-chg');
    if (tk) {
      chgEl.textContent = `${tk.pct >= 0 ? '+' : ''}${tk.pct.toFixed(2)}%`;
      chgEl.className = `text-xs font-extrabold ${tk.pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    } else {
      chgEl.textContent = '--';
      chgEl.className = 'text-xs font-bold text-slate-400';
    }
  }

  function renderWatchlist() {
    const container = document.getElementById('watchlist-rows');
    if (!container) return;
    const activePane = getActivePane();
    const list = state.watchlist.filter((w) => {
      if (state.wlFilter === 'all') return true;
      if (state.wlFilter === 'stock') return isStockSymbol(w.symbol);
      if (state.wlFilter === 'upbit') return isUpbitSymbol(w.symbol);
      return !isUpbitSymbol(w.symbol) && !isStockSymbol(w.symbol);
    });

    if (list.length === 0) {
      const emptyLabel = state.wlFilter === 'stock' ? '추가된 주식 종목이 없습니다.' : '해당 탭에 등록된 종목이 없습니다.';
      container.innerHTML = `
        <div class="p-4 text-center space-y-2.5">
          <div class="text-xs text-[#787b86]">${emptyLabel}<br>국내(삼성전자 등) 및 미국 주식(NVDA 등)을 자유롭게 추가해 보세요.</div>
          <button type="button" id="btn-empty-add-sym" class="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold">
            + 종목 검색 및 추가
          </button>
        </div>
      `;
      container.querySelector('#btn-empty-add-sym')?.addEventListener('click', () => {
        document.getElementById('btn-add-symbol-wl')?.click();
      });
      renderWatchlistDetail();
      return;
    }

    container.innerHTML = list
      .map((w) => {
        const tk = state.tickerMap[w.symbol];
        const isAct = activePane.symbol === w.symbol;
        const pct = tk ? tk.pct : null;
        const meta = getSymbolBadgeMeta(w.symbol);
        return `
        <div class="tv-wl-row group ${isAct ? 'active' : ''}" data-wlsym="${w.symbol}">
          <div class="min-w-0 pr-2">
            <div class="flex items-center gap-1.5">
              <span class="font-mono-num text-xs font-extrabold text-white truncate">${displaySymCode(w.symbol)}</span>
              <span class="text-[9px] px-1 rounded ${meta.rowCls} font-bold whitespace-nowrap">${meta.rowShort || meta.short}</span>
            </div>
            <div class="text-[10px] text-[#787b86] truncate">${w.name}</div>
          </div>
          <div class="flex items-center gap-2 flex-shrink-0">
            <div class="text-right font-mono-num">
              <div class="text-xs font-bold text-[#d1d4dc]">${tk ? fmtSymPrice(w.symbol, tk.price) : '--'}</div>
              <div class="text-[10px] font-bold ${pct === null ? 'text-slate-500' : pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
                ${pct === null ? '로딩' : `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`}
              </div>
            </div>
            <button type="button" data-delwl="${w.symbol}" class="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 p-0.5" title="관심종목 삭제">
              <i data-lucide="x" class="w-3 h-3"></i>
            </button>
          </div>
        </div>
      `;
      })
      .join('');

    container.querySelectorAll('[data-wlsym]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-delwl]')) return;
        const sym = row.getAttribute('data-wlsym');
        const item = state.watchlist.find((x) => x.symbol === sym);
        if (item) selectSymbolIntoActivePane(item);
      });
    });

    container.querySelectorAll('[data-delwl]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sym = btn.getAttribute('data-delwl');
        state.watchlist = state.watchlist.filter((x) => x.symbol !== sym);
        saveWorkspaceState(false);
        renderWatchlist();
        toast(`${displaySymCode(sym)} 관심종목에서 제거됨`);
      });
    });

    if (window.lucide) window.lucide.createIcons();
    renderWatchlistDetail();
  }

  function renderAlertsList() {
    const listEl = document.getElementById('alerts-list');
    const cntEl = document.getElementById('rtab-alert-cnt');
    if (cntEl) cntEl.textContent = `(${state.alerts.length})`;
    if (!listEl) return;

    if (state.alerts.length === 0) {
      listEl.innerHTML = `<div class="p-4 text-center text-xs text-[#787b86]">등록된 가격 알림이 없습니다.<br>무제한으로 알림을 추가해 보세요!</div>`;
      return;
    }

    listEl.innerHTML = state.alerts
      .map(
        (al, idx) => `
      <div class="p-2.5 rounded-lg bg-[#131722] border ${al.triggered ? 'border-emerald-500/60' : 'border-[#2a2e39]'} text-xs">
        <div class="flex items-center justify-between mb-1">
          <span class="font-mono-num font-extrabold text-white">${al.symbol}</span>
          <button type="button" data-delalert="${idx}" class="text-slate-500 hover:text-rose-400"><i data-lucide="trash-2" class="w-3 h-3"></i></button>
        </div>
        <div class="font-mono-num text-[11px] ${al.cond === 'above' ? 'text-emerald-400' : 'text-rose-400'} font-bold">
          ${al.cond === 'above' ? '↑ 이상 돌파' : '↓ 이하 하락'} ${fmtSymPrice(al.symbol, al.price)}
        </div>
        ${al.memo ? `<div class="text-[10px] text-slate-400 mt-0.5">${al.memo}</div>` : ''}
        <div class="text-[10px] mt-1 font-bold ${al.triggered ? 'text-emerald-400' : 'text-amber-400'}">
          ${al.triggered ? '✓ 알림 도달 완료' : '● 실시간 감시 중'}
        </div>
      </div>
    `
      )
      .join('');

    listEl.querySelectorAll('[data-delalert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-delalert'), 10);
        state.alerts.splice(idx, 1);
        saveWorkspaceState(false);
        renderAlertsList();
      });
    });
    if (window.lucide) window.lucide.createIcons();
  }

  function destroyPaneCharts(pane) {
    if (pane.drawOverlay) {
      try { pane.drawOverlay.destroy(); } catch {}
      pane.drawOverlay = null;
    }
    if (pane.chart) {
      try { pane.chart.remove(); } catch {}
      pane.chart = null;
      pane.mainSeries = null;
    }
    if (Array.isArray(pane.subCharts)) {
      pane.subCharts.forEach((sc) => { try { sc.remove(); } catch {} });
      pane.subCharts = [];
    }
    if (pane.resizeObs) {
      pane.resizeObs.disconnect();
      pane.resizeObs = null;
    }
  }

  async function renderPane(paneIdx) {
    const pane = state.panes[paneIdx];
    const hostEl = document.getElementById(`pane-host-${paneIdx}`);
    if (!hostEl || !pane) return;

    destroyPaneCharts(pane);
    hostEl.innerHTML = '';

    // 100% Open-Source Canvas Engine Mode (Binance USDT + Upbit KRW)
    if (!pane.candles || pane.candles.length === 0) {
      hostEl.innerHTML = `<div class="w-full h-full flex items-center justify-center text-xs text-slate-400">실시간 ${pane.symbol} (${pane.interval}) 캔들 로딩 중...</div>`;
      try {
        pane.candles = await fetchMarketKlines(pane.symbol, pane.interval, 300);
      } catch (err) {
        hostEl.innerHTML = `<div class="w-full h-full flex items-center justify-center text-xs text-rose-400">${pane.symbol} 시세 로드 실패 (${err.message})</div>`;
        return;
      }
    }

    const activeCandles =
      state.replay.active && paneIdx === state.activePaneIdx
        ? pane.candles.slice(0, Math.max(40, state.replay.cursorIdx))
        : pane.candles;

    const displayCandles = pane.chartStyle === 'heikin' ? window.TVProEngine.heikinAshi(activeCandles) : activeCandles;
    const closes = activeCandles.map((c) => c.close);

    // Determine active lower indicator sub-panes (unlimited!)
    const activeSubs = ['rsi', 'macd', 'stochrsi'].filter((k) => pane.indicators[k]);
    const subHeight = state.layout === '4' ? 75 : 105;

    hostEl.innerHTML = `
      <div class="relative flex-1 min-h-0 w-full">
        <div id="pane-hud-${paneIdx}" class="pointer-events-none absolute top-1.5 left-2 z-10 flex flex-wrap items-center gap-x-2.5 text-[11px] font-mono-num bg-[#131722]/80 px-2 py-0.5 rounded border border-[#2a2e39]/70">
          <span class="font-extrabold text-white">${isStockSymbol(pane.symbol) ? `${pane.name.split(' (')[0]} (${displaySymCode(pane.symbol)})` : pane.symbol} · ${pane.interval.toUpperCase()}</span>
          <span id="pane-ohlcv-${paneIdx}" class="text-slate-300">--</span>
          <span class="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>LIVE</span>
        </div>
        <button type="button" id="pane-reset-${paneIdx}" class="qd-reset-view-btn" title="차트 자동 스케일 & 최신 캔들로 복귀">⟲</button>
        <div id="pane-timer-${paneIdx}" class="qd-candle-timer hidden"></div>
        <div id="pane-main-${paneIdx}" class="w-full h-full tv-touch-canvas"></div>
      </div>
      ${activeSubs
        .map(
          (sub) => `
        <div class="border-t border-[#2a2e39] relative flex-shrink-0" style="height:${subHeight}px">
          <div class="pointer-events-none absolute top-1 left-2 z-10 text-[10px] font-mono-num font-bold text-slate-400">${sub.toUpperCase()}</div>
          <div id="pane-sub-${paneIdx}-${sub}" class="w-full h-full tv-touch-canvas"></div>
        </div>
      `
        )
        .join('')}
    `;

    const mainEl = document.getElementById(`pane-main-${paneIdx}`);
    const tvCol = getTvColors();
    const isStackedScrollMobile = window.innerWidth <= 640 && (state.layout === '2h' || state.layout === '4');
    const exitOnTouchEnd = window.LightweightCharts.TrackingModeExitMode
      ? window.LightweightCharts.TrackingModeExitMode.OnTouchEnd
      : 0;
    const chart = window.LightweightCharts.createChart(mainEl, {
      width: mainEl.clientWidth,
      height: mainEl.clientHeight,
      layout: {
        background: { type: 'solid', color: tvCol.bg },
        textColor: tvCol.text,
        fontFamily: 'JetBrains Mono, Pretendard, sans-serif'
      },
      grid: {
        vertLines: { color: tvCol.grid },
        horzLines: { color: tvCol.grid }
      },
      crosshair: { mode: window.LightweightCharts.CrosshairMode.Normal },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: !isStackedScrollMobile
      },
      handleScale: {
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true },
        mouseWheel: true,
        pinch: true
      },
      kineticScroll: {
        touch: true,
        mouse: true
      },
      trackingMode: {
        exitMode: exitOnTouchEnd
      },
      rightPriceScale: {
        borderColor: tvCol.border,
        mode: pane.logScale
          ? window.LightweightCharts.PriceScaleMode.Logarithmic
          : window.LightweightCharts.PriceScaleMode.Normal
      },
      timeScale: {
        borderColor: tvCol.border,
        timeVisible: ['1m', '5m', '15m', '1h', '4h'].includes(pane.interval)
      }
    });
    pane.chart = chart;
    if (isStackedScrollMobile) {
      mainEl.classList.add('tv-touch-pany');
    }
    document.getElementById(`pane-reset-${paneIdx}`)?.addEventListener('click', (ev) => {
      ev.stopPropagation();
      chart.priceScale('right').applyOptions({ autoScale: true });
      chart.timeScale().fitContent();
      setTimeout(updateTimer, 30);
    });

    let mainSeries;
    if (pane.chartStyle === 'line') {
      mainSeries = chart.addLineSeries({ color: '#06b6d4', lineWidth: 2 });
      mainSeries.setData(displayCandles.map((c) => ({ time: c.time, value: c.close })));
    } else if (pane.chartStyle === 'area') {
      mainSeries = chart.addAreaSeries({
        lineColor: '#06b6d4',
        topColor: 'rgba(6, 182, 212, 0.32)',
        bottomColor: 'rgba(6, 182, 212, 0.02)',
        lineWidth: 2
      });
      mainSeries.setData(displayCandles.map((c) => ({ time: c.time, value: c.close })));
    } else {
      mainSeries = chart.addCandlestickSeries({
        upColor: '#10b981',
        downColor: '#f43f5e',
        borderVisible: false,
        wickUpColor: '#10b981',
        wickDownColor: '#f43f5e'
      });
      mainSeries.setData(displayCandles.map((c) => ({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close })));
    }
    if (isKrwPricedSymbol(pane.symbol)) {
      const lastClose = displayCandles[displayCandles.length - 1]?.close || 1000;
      mainSeries.applyOptions({
        priceFormat: lastClose >= 100 ? { type: 'price', precision: 0, minMove: 1 } : { type: 'price', precision: 2, minMove: 0.01 }
      });
    } else if (isUsStockSymbol(pane.symbol)) {
      mainSeries.applyOptions({
        priceFormat: { type: 'price', precision: 2, minMove: 0.01 }
      });
    }
    pane.mainSeries = mainSeries;

    // Volume
    const volS = chart.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: '' });
    volS.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    volS.setData(
      activeCandles.map((c) => ({
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(8, 153, 129, 0.25)' : 'rgba(242, 54, 69, 0.25)'
      }))
    );

    const ind = window.BTCIndicators;
    const addLineOverlay = (arr, color, width = 1.5, style = 0) => {
      const s = chart.addLineSeries({ color, lineWidth: width, lineStyle: style, priceLineVisible: false, lastValueVisible: false });
      const pts = [];
      for (let i = 0; i < activeCandles.length; i++) {
        if (arr[i] !== null && arr[i] !== undefined) pts.push({ time: activeCandles[i].time, value: arr[i] });
      }
      s.setData(pts);
    };

    // Unlimited Overlay Indicators
    if (pane.indicators.ema9) addLineOverlay(ind.ema(closes, 9), '#38bdf8', 1.3);
    if (pane.indicators.ema20) addLineOverlay(ind.ema(closes, 20), '#f59e0b', 1.5);
    if (pane.indicators.ema50) addLineOverlay(ind.ema(closes, 50), '#06b6d4', 1.5);
    if (pane.indicators.ema200) addLineOverlay(ind.ema(closes, 200), '#a855f7', 2.0);
    if (pane.indicators.bb) {
      const bb = ind.bollingerBands(closes, 20, 2);
      addLineOverlay(bb.upper, 'rgba(96, 165, 250, 0.75)', 1, 2);
      addLineOverlay(bb.lower, 'rgba(96, 165, 250, 0.75)', 1, 2);
    }
    if (pane.indicators.vwap) {
      addLineOverlay(window.TVProEngine.vwap(activeCandles), '#f472b6', 1.6);
    }
    if (pane.indicators.ichimoku) {
      // Inline simple Ichimoku from activeCandles
      const conv = (idx, p) => {
        if (idx < p - 1) return null;
        let hi = -Infinity, lo = Infinity;
        for (let j = idx - p + 1; j <= idx; j++) {
          if (activeCandles[j].high > hi) hi = activeCandles[j].high;
          if (activeCandles[j].low < lo) lo = activeCandles[j].low;
        }
        return (hi + lo) / 2;
      };
      const tArr = activeCandles.map((_, i) => conv(i, 9));
      const kArr = activeCandles.map((_, i) => conv(i, 26));
      addLineOverlay(tArr, '#38bdf8', 1.2);
      addLineOverlay(kArr, '#fb7185', 1.3);
    }

    // SuperTrend + Backtest Markers
    const allMarkers = [];
    if (pane.indicators.supertrend) {
      const st = window.TVProEngine.superTrend(activeCandles, 10, 3);
      addLineOverlay(st.line, '#10b981', 1.8);
      st.signals.forEach((sg) => {
        allMarkers.push({
          time: sg.time,
          position: sg.type === 'BUY' ? 'belowBar' : 'aboveBar',
          color: sg.type === 'BUY' ? '#089981' : '#f23645',
          shape: sg.type === 'BUY' ? 'arrowUp' : 'arrowDown',
          text: `ST ${sg.type}`
        });
      });
    }
    if (state.showBtMarkers && pane.backtestMarkers.length > 0 && !state.replay.active) {
      allMarkers.push(...pane.backtestMarkers);
    }
    if (allMarkers.length > 0 && mainSeries.setMarkers) {
      allMarkers.sort((a, b) => a.time - b.time);
      mainSeries.setMarkers(allMarkers);
    }

    // HUD & Right-Axis Remaining Time Badge Update
    const hudEl = document.getElementById(`pane-ohlcv-${paneIdx}`);
    const timerEl = document.getElementById(`pane-timer-${paneIdx}`);
    let isHoveringCrosshair = false;

    const setHud = (c) => {
      if (!hudEl || !c) return;
      const o = c.open ?? c.value, h = c.high ?? c.value, l = c.low ?? c.value, cl = c.close ?? c.value;
      const cls = cl >= o ? 'text-emerald-400' : 'text-rose-400';
      hudEl.innerHTML = `O <span class="${cls}">${fmtPrice(o, pane.symbol)}</span> H <span class="${cls}">${fmtPrice(h, pane.symbol)}</span> L <span class="${cls}">${fmtPrice(l, pane.symbol)}</span> C <span class="${cls} font-bold">${fmtPrice(cl, pane.symbol)}</span>`;
    };
    pane.setHud = (c) => {
      if (!isHoveringCrosshair) setHud(c);
    };

    const updateTimer = () => {
      if (!timerEl || !pane.mainSeries || (state.replay.active && paneIdx === state.activePaneIdx)) {
        timerEl?.classList.add('hidden');
        return;
      }
      const curList = pane.candles || [];
      const last = curList[curList.length - 1];
      if (!last) {
        timerEl.classList.add('hidden');
        return;
      }
      const y = pane.mainSeries.priceToCoordinate(last.close);
      if (y === null || isNaN(y)) {
        timerEl.classList.add('hidden');
        return;
      }
      const isBull = last.close >= last.open;
      const utcDay = new Date().getUTCDay();
      if (isStockSymbol(pane.symbol) && (utcDay === 0 || utcDay === 6)) {
        timerEl.textContent = '장마감';
        timerEl.style.backgroundColor = '#475569';
      } else {
        timerEl.textContent = formatCandleRemaining(pane.interval);
        timerEl.style.backgroundColor = isBull ? '#10b981' : '#f43f5e';
      }
      const maxTop = Math.max(20, mainEl.clientHeight - 42);
      timerEl.style.top = `${Math.min(maxTop, Math.max(16, Math.round(y + 10)))}px`;
      timerEl.classList.remove('hidden');
    };
    pane.updateTimer = updateTimer;

    setHud(displayCandles[displayCandles.length - 1]);

    chart.subscribeCrosshairMove((param) => {
      if (!param || !param.time) {
        isHoveringCrosshair = false;
        const latestList = pane.chartStyle === 'heikin' ? window.TVProEngine.heikinAshi(pane.candles) : pane.candles;
        setHud(latestList[latestList.length - 1]);
        return;
      }
      isHoveringCrosshair = true;
      const bar = param.seriesData.get(mainSeries);
      if (bar) setHud(bar);
    });

    chart.timeScale().fitContent();
    chart.timeScale().subscribeVisibleLogicalRangeChange(updateTimer);
    setTimeout(updateTimer, 50);

    // Attach Interactive HTML5 Canvas Drawing Overlay Engine
    pane.drawings = window.QuantDrawingEngine.normalizeDrawingStore(pane.drawings, activeCandles);
    pane.drawOverlay = drawCtrl.attachPane({
      containerEl: mainEl,
      chart,
      series: mainSeries,
      getCandles: () => activeCandles,
      getStore: () => pane.drawings,
      onSave: () => saveWorkspaceState(false),
      formatPrice: (v) => fmtSymPrice(pane.symbol, v),
      isLightMode,
      isActivePane: () => state.activePaneIdx === paneIdx,
      onToast: toast
    });

    // Render Synchronized Lower Sub-Panes (RSI / MACD / StochRSI)
    activeSubs.forEach((sub) => {
      const subEl = document.getElementById(`pane-sub-${paneIdx}-${sub}`);
      if (!subEl) return;
      const sc = window.LightweightCharts.createChart(subEl, {
        width: subEl.clientWidth,
        height: subEl.clientHeight,
        layout: { background: { type: 'solid', color: tvCol.bg }, textColor: tvCol.text, fontFamily: 'JetBrains Mono, sans-serif' },
        grid: { vertLines: { color: tvCol.grid }, horzLines: { color: tvCol.grid } },
        handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
        handleScale: { pinch: true, mouseWheel: true, axisPressedMouseMove: { time: true, price: true } },
        kineticScroll: { touch: true, mouse: true },
        trackingMode: { exitMode: exitOnTouchEnd },
        rightPriceScale: { borderColor: tvCol.border },
        timeScale: { borderColor: tvCol.border, visible: false }
      });
      pane.subCharts.push(sc);

      if (sub === 'rsi') {
        const rArr = ind.rsi(closes, 14);
        const s = sc.addLineSeries({ color: '#a855f7', lineWidth: 1.8, priceLineVisible: false });
        s.setData(activeCandles.map((c, i) => (rArr[i] !== null ? { time: c.time, value: rArr[i] } : null)).filter(Boolean));
        s.createPriceLine({ price: 70, color: 'rgba(242,54,69,0.55)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
        s.createPriceLine({ price: 30, color: 'rgba(8,153,129,0.55)', lineWidth: 1, lineStyle: 2, axisLabelVisible: false });
      } else if (sub === 'macd') {
        const m = ind.macd(closes, 12, 26, 9);
        const h = sc.addHistogramSeries({ priceLineVisible: false });
        const ml = sc.addLineSeries({ color: '#06b6d4', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
        const sl = sc.addLineSeries({ color: '#f59e0b', lineWidth: 1.4, priceLineVisible: false, lastValueVisible: false });
        h.setData(activeCandles.map((c, i) => (m.histogram[i] !== null ? { time: c.time, value: m.histogram[i], color: m.histogram[i] >= 0 ? 'rgba(8,153,129,0.55)' : 'rgba(242,54,69,0.55)' } : null)).filter(Boolean));
        ml.setData(activeCandles.map((c, i) => (m.macdLine[i] !== null ? { time: c.time, value: m.macdLine[i] } : null)).filter(Boolean));
        sl.setData(activeCandles.map((c, i) => (m.signalLine[i] !== null ? { time: c.time, value: m.signalLine[i] } : null)).filter(Boolean));
      } else if (sub === 'stochrsi') {
        const sr = window.TVProEngine.stochRsi(closes, 14, 14);
        const ks = sc.addLineSeries({ color: '#38bdf8', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
        const ds = sc.addLineSeries({ color: '#f59e0b', lineWidth: 1.4, priceLineVisible: false, lastValueVisible: false });
        ks.setData(activeCandles.map((c, i) => (sr.k[i] !== null ? { time: c.time, value: sr.k[i] } : null)).filter(Boolean));
        ds.setData(activeCandles.map((c, i) => (sr.d[i] !== null ? { time: c.time, value: sr.d[i] } : null)).filter(Boolean));
      }

      chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
        if (range) sc.timeScale().setVisibleLogicalRange(range);
      });
      const r = chart.timeScale().getVisibleLogicalRange();
      if (r) sc.timeScale().setVisibleLogicalRange(r);
    });

    pane.resizeObs = new ResizeObserver(() => {
      if (pane.chart && mainEl.clientWidth > 0) {
        pane.chart.applyOptions({ width: mainEl.clientWidth, height: mainEl.clientHeight });
      }
      pane.subCharts.forEach((sc, idx) => {
        const subEl = document.getElementById(`pane-sub-${paneIdx}-${activeSubs[idx]}`);
        if (subEl && subEl.clientWidth > 0) sc.applyOptions({ width: subEl.clientWidth, height: subEl.clientHeight });
      });
      if (pane.updateTimer) pane.updateTimer();
    });
    pane.resizeObs.observe(hostEl);
    scheduleLiveStreamSync();
  }

  // Real-Time Live Candle Stream Engine (Binance Multi-Stream WS + Upbit WS + Fast KRW Ticker Pulse)
  let liveBinWs = null;
  let liveUpbitWs = null;
  let streamSyncTimer = null;

  function applyLiveBarToPane(pane, paneIdx, nextBar) {
    if (!pane || !pane.mainSeries || !Array.isArray(pane.candles) || pane.candles.length === 0) return;
    if (state.replay.active && paneIdx === state.activePaneIdx) return;

    const last = pane.candles[pane.candles.length - 1];
    if (nextBar.time > last.time) {
      pane.candles.push({ ...nextBar });
    } else if (nextBar.time === last.time) {
      last.open = nextBar.open;
      last.high = Math.max(last.high, nextBar.high);
      last.low = Math.min(last.low, nextBar.low);
      last.close = nextBar.close;
      if (nextBar.volume !== undefined) last.volume = nextBar.volume;
    } else {
      return;
    }

    const target = pane.candles[pane.candles.length - 1];
    if (pane.chartStyle === 'line' || pane.chartStyle === 'area') {
      pane.mainSeries.update({ time: target.time, value: target.close });
    } else if (pane.chartStyle === 'heikin') {
      const ha = window.TVProEngine.heikinAshi(pane.candles.slice(-4));
      const hLast = ha[ha.length - 1];
      if (hLast) pane.mainSeries.update({ time: hLast.time, open: hLast.open, high: hLast.high, low: hLast.low, close: hLast.close });
    } else {
      pane.mainSeries.update({ time: target.time, open: target.open, high: target.high, low: target.low, close: target.close });
    }

    if (pane.setHud) pane.setHud(target);
    if (pane.updateTimer) pane.updateTimer();
  }

  function applyLivePriceTickToKrwPanes(marketCode, tradePrice, pct24h) {
    if (!tradePrice || isNaN(tradePrice)) return;
    if (state.tickerMap[marketCode]) {
      state.tickerMap[marketCode].price = tradePrice;
      if (pct24h !== undefined) state.tickerMap[marketCode].pct = pct24h;
    } else {
      state.tickerMap[marketCode] = { price: tradePrice, pct: pct24h || 0 };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const count = getVisiblePaneCount();
    for (let i = 0; i < count; i++) {
      const p = state.panes[i];
      if (p && p.symbol === marketCode && Array.isArray(p.candles) && p.candles.length > 0) {
        const last = p.candles[p.candles.length - 1];
        const bucket = getCandleBucketTime(nowSec, p.interval);
        const barTime = Math.max(last.time, bucket);
        const bar =
          barTime > last.time
            ? { time: barTime, open: tradePrice, high: tradePrice, low: tradePrice, close: tradePrice }
            : {
                time: last.time,
                open: last.open,
                high: Math.max(last.high, tradePrice),
                low: Math.min(last.low, tradePrice),
                close: tradePrice
              };
        applyLiveBarToPane(p, i, bar);
      }
    }
    if (getActivePane()?.symbol === marketCode) renderWatchlistDetail();
  }

  function syncLiveStreams() {
    if (liveBinWs) {
      try { liveBinWs.close(); } catch {}
      liveBinWs = null;
    }
    if (liveUpbitWs) {
      try { liveUpbitWs.close(); } catch {}
      liveUpbitWs = null;
    }

    const count = getVisiblePaneCount();
    const binStreams = [];
    const krwCodes = [];

    for (let i = 0; i < count; i++) {
      const p = state.panes[i];
      if (!p || !p.symbol) continue;
      if (isUpbitSymbol(p.symbol)) {
        if (!krwCodes.includes(p.symbol)) krwCodes.push(p.symbol);
      } else if (!isStockSymbol(p.symbol)) {
        const st = `${p.symbol.toLowerCase()}@kline_${p.interval}`;
        if (!binStreams.includes(st)) binStreams.push(st);
      }
    }

    if (binStreams.length > 0) {
      try {
        const ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${binStreams.join('/')}`);
        liveBinWs = ws;
        ws.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data);
            const d = payload.data || payload;
            const k = d.k;
            if (!k) return;
            const sym = String(k.s).toUpperCase();
            const iv = k.i;
            const bar = {
              time: Math.floor(k.t / 1000),
              open: parseFloat(k.o),
              high: parseFloat(k.h),
              low: parseFloat(k.l),
              close: parseFloat(k.c),
              volume: parseFloat(k.v)
            };
            if (state.tickerMap[sym]) state.tickerMap[sym].price = bar.close;
            for (let i = 0; i < getVisiblePaneCount(); i++) {
              const p = state.panes[i];
              if (p && p.symbol === sym && p.interval === iv) {
                applyLiveBarToPane(p, i, bar);
              }
            }
            if (getActivePane()?.symbol === sym) renderWatchlistDetail();
          } catch {}
        };
      } catch {}
    }

    if (krwCodes.length > 0) {
      try {
        const uws = new WebSocket('wss://api.upbit.com/websocket/v1');
        liveUpbitWs = uws;
        uws.onopen = () => {
          try {
            uws.send(JSON.stringify([{ ticket: 'crytopnl-mc-live' }, { type: 'ticker', codes: krwCodes }]));
          } catch {}
        };
        uws.onmessage = async (evt) => {
          try {
            const txt = typeof evt.data === 'string' ? evt.data : await evt.data.text();
            const d = JSON.parse(txt);
            if (d && d.code && d.trade_price) {
              applyLivePriceTickToKrwPanes(d.code, Number(d.trade_price), d.signed_change_rate !== undefined ? Number(d.signed_change_rate) * 100 : undefined);
            }
          } catch {}
        };
      } catch {}
    }
  }

  function scheduleLiveStreamSync() {
    clearTimeout(streamSyncTimer);
    streamSyncTimer = setTimeout(syncLiveStreams, 120);
  }

  async function pulseVisibleKrwTickers() {
    const count = getVisiblePaneCount();
    const krwCodes = [];
    for (let i = 0; i < count; i++) {
      const sym = state.panes[i]?.symbol;
      if (sym && String(sym).startsWith('KRW-') && !krwCodes.includes(sym)) krwCodes.push(sym);
    }
    if (krwCodes.length === 0) return;
    try {
      const resp = await fetch('https://api.bithumb.com/public/ticker/ALL_KRW');
      if (!resp.ok) return;
      const bJson = await resp.json();
      const bd = bJson?.data || {};
      if (bd.USDT?.closing_price) state.usdtKrwRate = Number(bd.USDT.closing_price) || 1385;
      krwCodes.forEach((code) => {
        const coin = code.replace(/^KRW-/, '');
        const row = bd[coin] || (coin === 'POL' ? bd.MATIC : null);
        if (row && row.closing_price) {
          applyLivePriceTickToKrwPanes(code, Number(row.closing_price), Number(row.fluctate_rate_24H || 0));
        }
      });
    } catch {}
  }

  function renderMultiChartGrid() {
    const grid = document.getElementById('multi-chart-grid');
    if (!grid) return;

    state.panes.forEach(destroyPaneCharts);
    grid.className = `flex-1 min-h-0 chart-grid-${state.layout}`;
    const count = getVisiblePaneCount();
    if (state.activePaneIdx >= count) state.activePaneIdx = 0;

    grid.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const div = document.createElement('div');
      div.className = `chart-pane ${i === state.activePaneIdx ? 'active-pane' : ''}`;
      div.setAttribute('data-pane', i);
      div.innerHTML = `<div id="pane-host-${i}" class="w-full h-full flex flex-col min-h-0"></div>`;
      div.addEventListener('mousedown', () => {
        if (state.activePaneIdx !== i) {
          state.activePaneIdx = i;
          grid.querySelectorAll('.chart-pane').forEach((el, idx) => el.classList.toggle('active-pane', idx === i));
          syncTopToolbarToActivePane();
          state.panes.forEach((pn) => pn.drawOverlay && pn.drawOverlay.requestDraw());
        }
      });
      div.addEventListener('touchstart', () => {
        if (state.activePaneIdx !== i) {
          state.activePaneIdx = i;
          grid.querySelectorAll('.chart-pane').forEach((el, idx) => el.classList.toggle('active-pane', idx === i));
          syncTopToolbarToActivePane();
          state.panes.forEach((pn) => pn.drawOverlay && pn.drawOverlay.requestDraw());
        }
      }, { passive: true });
      grid.appendChild(div);
      renderPane(i);
    }
    syncTopToolbarToActivePane();
  }

  function toggleMobileWatchlist(forceState) {
    const sb = document.getElementById('right-sidebar');
    const bd = document.getElementById('mobile-wl-backdrop');
    if (!sb) return;
    const next = typeof forceState === 'boolean' ? forceState : !sb.classList.contains('mobile-open');
    sb.classList.toggle('mobile-open', next);
    bd?.classList.toggle('hidden', !next);
  }

  function selectSymbolIntoActivePane(rawItem) {
    const item = normalizeSymbolItem(rawItem);
    const p = getActivePane();
    if (p.symbol && p.drawings) state.drawingsBySymbol[p.symbol] = p.drawings;
    p.symbol = item.symbol;
    p.name = item.name;
    p.type = item.type;
    p.engine = 'pro';
    p.candles = [];
    p.backtestMarkers = [];
    p.drawings = loadDrawingsForSymbol(item.symbol);
    if (state.replay.active) stopReplay();
    toggleMobileWatchlist(false);
    saveWorkspaceState(false);
    syncTopToolbarToActivePane();
    renderWatchlist();
    renderPane(state.activePaneIdx);
  }

  // Bar Replay Controls
  function startReplay() {
    const p = getActivePane();
    if (!p.candles || p.candles.length < 70) {
      toast('캔들 데이터가 충분한 차트에서 리플레이를 시작할 수 있습니다.');
      return;
    }
    state.replay.active = true;
    state.replay.playing = false;
    state.replay.cursorIdx = Math.max(50, p.candles.length - 60);
    document.getElementById('replay-bar')?.classList.remove('hidden');
    document.getElementById('btn-toggle-replay')?.classList.add('active');
    updateReplayUi();
    renderPane(state.activePaneIdx);
  }

  function stopReplay() {
    clearInterval(state.replay.timer);
    state.replay.active = false;
    state.replay.playing = false;
    document.getElementById('replay-bar')?.classList.add('hidden');
    document.getElementById('btn-toggle-replay')?.classList.remove('active');
    renderPane(state.activePaneIdx);
  }

  function stepReplay() {
    const p = getActivePane();
    if (!state.replay.active) return;
    if (state.replay.cursorIdx >= p.candles.length) {
      clearInterval(state.replay.timer);
      state.replay.playing = false;
      updateReplayUi();
      toast('리플레이가 마지막 최신 캔들에 도달했습니다.');
      return;
    }
    state.replay.cursorIdx += 1;
    updateReplayUi();
    renderPane(state.activePaneIdx);
  }

  function updateReplayUi() {
    const p = getActivePane();
    const prog = document.getElementById('replay-progress');
    if (prog) prog.textContent = `${state.replay.cursorIdx} / ${p.candles.length} 봉`;
    const playBtn = document.getElementById('btn-replay-play');
    if (playBtn) playBtn.innerHTML = state.replay.playing ? `<i data-lucide="pause" class="w-3.5 h-3.5"></i><span>일시정지</span>` : `<i data-lucide="play" class="w-3.5 h-3.5"></i><span>재생</span>`;
    if (window.lucide) window.lucide.createIcons();
  }

  // Strategy Backtester
  function runActiveBacktest() {
    const p = getActivePane();
    if (!p.candles || p.candles.length < 60) {
      toast('캔들 로딩 완료 후 백테스트를 실행해 주세요.');
      return;
    }
    const stratId = document.getElementById('sel-strategy')?.value || 'supertrend';
    const res = window.TVProEngine.runBacktest(p.candles, stratId);
    p.backtestMarkers = res.markers;
    renderPane(state.activePaneIdx);

    // Open drawer automatically
    setDrawerOpen(true);

    const summaryEl = document.getElementById('bt-quick-summary');
    if (summaryEl) {
      summaryEl.innerHTML = `${p.symbol} (${p.interval}) 수익률 <span class="${res.netProfitPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${res.netProfitPct >= 0 ? '+' : ''}${res.netProfitPct}%</span> · 승률 ${res.winRate}%`;
    }

    const metricsEl = document.getElementById('bt-metrics-row');
    if (metricsEl) {
      const box = (k, v, cls = 'text-white') => `
        <div class="p-2.5 rounded-lg bg-[#131722] border border-[#2a2e39]">
          <div class="text-[10px] text-[#787b86] font-bold">${k}</div>
          <div class="font-mono-num text-sm font-black ${cls} mt-0.5">${v}</div>
        </div>`;
      metricsEl.innerHTML =
        box('전략 순수익률', `${res.netProfitPct >= 0 ? '+' : ''}${res.netProfitPct}%`, res.netProfitPct >= 0 ? 'text-emerald-400' : 'text-rose-400') +
        box('단순 보유(B&H)', `${res.buyHoldPct >= 0 ? '+' : ''}${res.buyHoldPct}%`, res.buyHoldPct >= 0 ? 'text-cyan-400' : 'text-slate-400') +
        box('승률 (Win Rate)', `${res.winRate}%`, res.winRate >= 50 ? 'text-emerald-400' : 'text-amber-400') +
        box('최대 낙폭 (MDD)', `-${res.maxDrawdownPct}%`, 'text-rose-400') +
        box('손익팩터 (PF)', `${res.profitFactor}`, 'text-cyan-400') +
        box('총 거래 횟수', `${res.totalTrades}회`, 'text-white');
    }

    const tblEl = document.getElementById('bt-trades-table');
    if (tblEl) {
      if (res.trades.length === 0) {
        tblEl.innerHTML = `<div class="text-slate-400">해당 구간에서 발생한 매매 신호가 없습니다.</div>`;
      } else {
        tblEl.innerHTML = `
          <div class="text-[10px] font-bold text-[#787b86] mb-1">최근 거래 내역 (수수료 0.2% 왕복 반영)</div>
          <div class="grid grid-cols-4 gap-2 px-2 py-1 bg-[#131722] text-[#787b86] font-bold rounded-t">
            <span>진입가</span><span>청산가</span><span>수익률</span><span>상태</span>
          </div>
          ${res.trades
            .map(
              (tr) => `
            <div class="grid grid-cols-4 gap-2 px-2 py-1 border-b border-[#2a2e39]/60">
              <span>${fmtSymPrice(p.symbol, tr.entryPrice)}</span>
              <span>${fmtSymPrice(p.symbol, tr.exitPrice)}</span>
              <span class="${tr.pct >= 0 ? 'text-emerald-400' : 'text-rose-400'} font-bold">${tr.pct >= 0 ? '+' : ''}${tr.pct}%</span>
              <span class="text-slate-400">${tr.open ? '보유중' : '청산완료'}</span>
            </div>`
            )
            .join('')}
        `;
      }
    }
    toast(`백테스트 완료: 순수익 ${res.netProfitPct >= 0 ? '+' : ''}${res.netProfitPct}% (${res.totalTrades}회 거래)`);
  }

  function setDrawerOpen(open) {
    state.drawerOpen = open;
    const drawer = document.getElementById('bottom-drawer');
    const body = document.getElementById('drawer-body');
    const chev = document.getElementById('drawer-chevron');
    if (drawer) drawer.style.height = open ? '220px' : '34px';
    body?.classList.toggle('hidden', !open);
    if (chev) chev.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
  }

  function renderIndicatorModal() {
    const p = getActivePane();
    const listEl = document.getElementById('indicator-checklist');
    if (!listEl) return;
    listEl.innerHTML = INDICATOR_DEFS.map(
      (def) => `
      <label class="flex items-center justify-between p-2.5 rounded-lg bg-[#131722] border border-[#2a2e39] hover:border-[#2962ff] cursor-pointer">
        <div class="flex items-center gap-2.5">
          <span class="w-2.5 h-2.5 rounded-full" style="background:${def.color}"></span>
          <div>
            <div class="text-xs font-extrabold text-white">${def.name}</div>
            <div class="text-[10px] text-[#787b86]">${def.group}</div>
          </div>
        </div>
        <input type="checkbox" data-indtoggle="${def.id}" ${p.indicators[def.id] ? 'checked' : ''} class="w-4 h-4 accent-[#2962ff]">
      </label>
    `
    ).join('');

    listEl.querySelectorAll('[data-indtoggle]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.getAttribute('data-indtoggle');
        p.indicators[id] = chk.checked;
        saveWorkspaceState(false);
        syncTopToolbarToActivePane();
        renderPane(state.activePaneIdx);
      });
    });
  }

  function renderQuickSymbolsModal() {
    const grid = document.getElementById('quick-symbol-grid');
    if (!grid) return;
    const filtered = QUICK_SYMBOLS.filter((s) => {
      if (state.quickCatFilter === 'stock') return isStockSymbol(s.symbol);
      if (state.quickCatFilter === 'coin') return !isStockSymbol(s.symbol);
      return true;
    });

    grid.innerHTML = filtered
      .map((s) => {
        const idx = QUICK_SYMBOLS.indexOf(s);
        const meta = getSymbolBadgeMeta(s.symbol);
        return `
      <button type="button" data-qsym="${idx}" class="p-2 rounded-lg bg-[#131722] hover:bg-[#2a2e39] border border-[#2a2e39] text-left">
        <div class="flex items-center justify-between gap-1">
          <span class="font-mono-num text-xs font-extrabold text-white truncate">${displaySymCode(s.symbol)}</span>
          <span class="text-[9px] px-1 rounded ${meta.rowCls} font-bold whitespace-nowrap">${meta.rowShort || meta.short}</span>
        </div>
        <div class="text-[10px] text-[#787b86] truncate mt-0.5">${s.name}</div>
      </button>
    `;
      })
      .join('');

    grid.querySelectorAll('[data-qsym]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = QUICK_SYMBOLS[parseInt(btn.getAttribute('data-qsym'), 10)];
        if (!state.watchlist.some((w) => w.symbol === item.symbol)) {
          state.watchlist.unshift(item);
          saveWorkspaceState(false);
        }
        selectSymbolIntoActivePane(item);
        refreshWatchlistTickers();
        document.getElementById('modal-symbol')?.classList.add('hidden');
      });
    });
  }

  async function resolveSubmittedSymbol(rawType, rawCode, customName) {
    const trimmed = String(rawCode || '').trim();
    const upper = trimmed.toUpperCase();

    // Auto-detect Korean stock names, 6-digit codes, or explicit stock types
    const preset = findStockPreset(trimmed);
    const hasHangul = /[가-힣]/.test(trimmed);
    const isSixDigit = /^\d{6}$/.test(upper);

    if (
      rawType === 'kr_stock' ||
      rawType === 'us_stock' ||
      isSixDigit ||
      hasHangul ||
      upper.startsWith('KRX:') ||
      upper.startsWith('US:') ||
      (preset && !['BTC', 'ETH', 'SOL', 'XRP', 'ADA', 'DOGE', 'POL', 'SUI', 'BNB', 'LINK'].includes(upper))
    ) {
      if (preset && (preset.code.toUpperCase() === upper || preset.aliases.some((a) => a.toUpperCase() === upper))) {
        return {
          symbol: preset.symbol,
          name: customName || preset.name,
          type: preset.type
        };
      }
      const matches = await searchStocksCatalog(trimmed, rawType);
      if (matches.length > 0) {
        const picked = matches[0];
        return {
          symbol: picked.symbol,
          name: customName || picked.name,
          type: picked.type
        };
      }

      if (isSixDigit || rawType === 'kr_stock' || upper.startsWith('KRX:')) {
        const code = upper.replace(/^KRX:/, '');
        return { symbol: `KRX:${code}`, name: customName || `${code} (국내주식)`, type: 'kr_stock' };
      }
      const ticker = upper.replace(/^(US|NASDAQ|NYSE|AMEX):/, '');
      return { symbol: `US:${ticker}`, name: customName || `${ticker} (미국주식)`, type: 'us_stock' };
    }

    if (rawType === 'upbit' || upper.startsWith('KRW-')) {
      const clean = upper.replace(/^KRW-/, '').replace(/USDT$/, '');
      const sym = `KRW-${clean}`;
      return { symbol: sym, name: customName || `${clean} (업비트 KRW)`, type: 'upbit' };
    }

    const clean = upper.replace(/^KRW-/, '').replace(/USDT$/, '');
    const sym = `${clean}USDT`;
    return { symbol: sym, name: customName || `${clean} (Binance USDT)`, type: 'binance' };
  }

  function bindEvents() {
    // Modal close buttons
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.getAttribute('data-close'))?.classList.add('hidden');
      });
    });

    // Open Symbol Modal (Auto-matches active watchlist filter tab!)
    const openSymModal = () => {
      const typeSel = document.getElementById('custom-sym-type');
      if (typeSel) {
        if (state.wlFilter === 'stock') typeSel.value = 'kr_stock';
        else if (state.wlFilter === 'upbit') typeSel.value = 'upbit';
        else if (state.wlFilter === 'binance') typeSel.value = 'binance';
      }
      if (state.wlFilter === 'stock') state.quickCatFilter = 'stock';
      else if (state.wlFilter === 'upbit' || state.wlFilter === 'binance') state.quickCatFilter = 'coin';
      else state.quickCatFilter = 'all';

      document.querySelectorAll('#quick-sym-cat-tabs [data-qcat]').forEach((b) => {
        const act = b.getAttribute('data-qcat') === state.quickCatFilter;
        b.className = act ? 'px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400' : 'px-1.5 py-0.5 rounded text-slate-400 hover:text-white';
      });
      document.getElementById('stock-live-suggest')?.classList.add('hidden');
      renderQuickSymbolsModal();
      document.getElementById('modal-symbol')?.classList.remove('hidden');
      setTimeout(() => document.getElementById('custom-sym-code')?.focus(), 40);
    };
    document.getElementById('btn-symbol-search')?.addEventListener('click', openSymModal);
    document.getElementById('btn-add-symbol-wl')?.addEventListener('click', openSymModal);

    document.querySelectorAll('#quick-sym-cat-tabs [data-qcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.quickCatFilter = btn.getAttribute('data-qcat');
        document.querySelectorAll('#quick-sym-cat-tabs [data-qcat]').forEach((b) => {
          const act = b === btn;
          b.className = act ? 'px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400' : 'px-1.5 py-0.5 rounded text-slate-400 hover:text-white';
        });
        renderQuickSymbolsModal();
      });
    });

    // Live Stock Autocomplete Suggestions (Local Catalog + /api/stock?mode=search)
    let suggestTimer = null;
    const codeInputEl = document.getElementById('custom-sym-code');
    const suggestBoxEl = document.getElementById('stock-live-suggest');
    const renderSuggestItems = (items) => {
      if (!suggestBoxEl) return;
      if (!items || items.length === 0) {
        suggestBoxEl.classList.add('hidden');
        suggestBoxEl.innerHTML = '';
        return;
      }
      suggestBoxEl.innerHTML = items
        .slice(0, 8)
        .map((it, idx) => {
          const meta = getSymbolBadgeMeta(it.symbol);
          return `
          <button type="button" data-sugidx="${idx}" class="w-full px-3 py-2 text-left hover:bg-[#2a2e39] flex items-center justify-between gap-2">
            <div class="min-w-0">
              <span class="text-xs font-extrabold text-white">${it.name}</span>
            </div>
            <div class="flex items-center gap-1.5 flex-shrink-0">
              <span class="font-mono-num text-[11px] font-bold text-slate-300">${displaySymCode(it.symbol)}</span>
              <span class="text-[9px] px-1 rounded ${meta.rowCls} font-bold">${meta.short}</span>
            </div>
          </button>`;
        })
        .join('');
      suggestBoxEl.classList.remove('hidden');
      suggestBoxEl.querySelectorAll('[data-sugidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = items[parseInt(btn.getAttribute('data-sugidx'), 10)];
          if (!picked) return;
          if (!state.watchlist.some((w) => w.symbol === picked.symbol)) {
            state.watchlist.unshift({ symbol: picked.symbol, name: picked.name, type: picked.type });
            saveWorkspaceState(false);
          }
          selectSymbolIntoActivePane({ symbol: picked.symbol, name: picked.name, type: picked.type });
          refreshWatchlistTickers();
          suggestBoxEl.classList.add('hidden');
          document.getElementById('form-add-custom-symbol')?.reset();
          document.getElementById('modal-symbol')?.classList.add('hidden');
          toast(`${picked.name} 추가 및 차트 열기 완료!`);
        });
      });
    };

    const triggerStockSuggest = () => {
      clearTimeout(suggestTimer);
      const q = (codeInputEl?.value || '').trim();
      const selType = document.getElementById('custom-sym-type')?.value || 'binance';
      const isStockQuery =
        selType === 'kr_stock' ||
        selType === 'us_stock' ||
        /[가-힣]/.test(q) ||
        /^\d{3,6}$/.test(q) ||
        Boolean(findStockPreset(q));
      if (!q || !isStockQuery) {
        renderSuggestItems([]);
        return;
      }
      suggestTimer = setTimeout(async () => {
        const matches = await searchStocksCatalog(q, selType);
        if ((codeInputEl?.value || '').trim() === q) {
          renderSuggestItems(matches);
        }
      }, 80);
    };

    codeInputEl?.addEventListener('input', triggerStockSuggest);
    document.getElementById('custom-sym-type')?.addEventListener('change', (e) => {
      const v = e.target.value;
      if (codeInputEl) {
        if (v === 'kr_stock') codeInputEl.placeholder = '국내 주식명 또는 6자리 코드 (예: 삼성전자, SK하이닉스, 005930)';
        else if (v === 'us_stock') codeInputEl.placeholder = '미국 주식·ETF 티커 또는 한글명 (예: NVDA, 엔비디아, TSLA, QQQ)';
        else codeInputEl.placeholder = '코인 티커 또는 주식명 (예: BTC, POL, 삼성전자, NVDA)';
      }
      if (v === 'kr_stock' || v === 'us_stock') {
        ensureStocksMasterLoaded();
        state.quickCatFilter = 'stock';
      } else {
        state.quickCatFilter = 'coin';
      }
      document.querySelectorAll('#quick-sym-cat-tabs [data-qcat]').forEach((b) => {
        const act = b.getAttribute('data-qcat') === state.quickCatFilter;
        b.className = act ? 'px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400' : 'px-1.5 py-0.5 rounded text-slate-400 hover:text-white';
      });
      renderQuickSymbolsModal();
      triggerStockSuggest();
    });

    // Custom Coin & Stock Form (Binance USDT, Upbit KRW, KRX Stock, US Stock/ETF)
    document.getElementById('form-add-custom-symbol')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawType = document.getElementById('custom-sym-type').value;
      const rawCode = document.getElementById('custom-sym-code').value.trim();
      const customName = document.getElementById('custom-sym-name').value.trim();
      if (!rawCode) return;

      const item = await resolveSubmittedSymbol(rawType, rawCode, customName);
      if (!state.watchlist.some((w) => w.symbol === item.symbol)) {
        state.watchlist.unshift(item);
        saveWorkspaceState(false);
      }
      selectSymbolIntoActivePane(item);
      refreshWatchlistTickers();
      suggestBoxEl?.classList.add('hidden');
      e.target.reset();
      document.getElementById('modal-symbol')?.classList.add('hidden');
      toast(`${item.name} 추가 및 차트 열기 완료!`);
    });

    // Timeframe Bar
    document.querySelectorAll('#top-tf-bar [data-tf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = getActivePane();
        p.interval = btn.getAttribute('data-tf');
        p.candles = [];
        p.backtestMarkers = [];
        if (state.replay.active) stopReplay();
        saveWorkspaceState(false);
        syncTopToolbarToActivePane();
        renderPane(state.activePaneIdx);
      });
    });

    // Chart Style
    document.getElementById('sel-chart-style')?.addEventListener('change', (e) => {
      const p = getActivePane();
      p.chartStyle = e.target.value;
      saveWorkspaceState(false);
      renderPane(state.activePaneIdx);
    });

    // Indicators Modal
    document.getElementById('btn-open-indicators')?.addEventListener('click', () => {
      renderIndicatorModal();
      document.getElementById('modal-indicators')?.classList.remove('hidden');
    });

    // Layout Selector (1 / 2H / 2V / 4)
    document.querySelectorAll('#layout-selector [data-layout]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.layout = btn.getAttribute('data-layout');
        document.querySelectorAll('#layout-selector [data-layout]').forEach((b) => b.classList.toggle('active', b === btn));
        saveWorkspaceState(false);
        renderMultiChartGrid();
        toast(`멀티차트 레이아웃 변경 및 저장됨 (${state.layout.toUpperCase()})`);
      });
    });

    // Mount Expanded Left Drawing Toolbar
    toolbarHandle = window.QuantDrawingEngine.mountToolbar(document.getElementById('left-draw-bar'), drawCtrl, {
      showLogToggle: true,
      isLogActive: () => Boolean(getActivePane()?.logScale),
      onToggleLog: () => {
        const p = getActivePane();
        p.logScale = !p.logScale;
        saveWorkspaceState(false);
        syncTopToolbarToActivePane();
        renderPane(state.activePaneIdx);
        toast(p.logScale ? '로그(Log) 스케일 ON' : '일반 선형 스케일 ON');
      }
    });

    // Bar Replay
    document.getElementById('btn-toggle-replay')?.addEventListener('click', () => {
      if (state.replay.active) stopReplay();
      else startReplay();
    });
    document.getElementById('btn-replay-step')?.addEventListener('click', stepReplay);
    document.getElementById('btn-replay-exit')?.addEventListener('click', stopReplay);
    document.getElementById('btn-replay-play')?.addEventListener('click', () => {
      if (!state.replay.active) return;
      if (state.replay.playing) {
        clearInterval(state.replay.timer);
        state.replay.playing = false;
      } else {
        state.replay.playing = true;
        const ms = parseInt(document.getElementById('sel-replay-speed')?.value || '380', 10);
        state.replay.timer = setInterval(stepReplay, ms);
      }
      updateReplayUi();
    });

    // Strategy Backtester Drawer
    document.getElementById('btn-toggle-drawer')?.addEventListener('click', () => setDrawerOpen(!state.drawerOpen));
    document.getElementById('btn-run-backtest')?.addEventListener('click', runActiveBacktest);
    document.getElementById('chk-bt-markers')?.addEventListener('change', (e) => {
      state.showBtMarkers = e.target.checked;
      renderPane(state.activePaneIdx);
    });

    // Right Sidebar Tabs & Filters
    document.querySelectorAll('[data-rtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-rtab');
        state.rightTab = tab;
        document.querySelectorAll('[data-rtab]').forEach((b) => {
          const active = b.getAttribute('data-rtab') === tab;
          b.className = `flex-1 text-xs ${active ? 'font-extrabold text-white border-[#2962ff]' : 'font-bold text-[#787b86] hover:text-white border-transparent'} border-b-2`;
        });
        document.getElementById('panel-watchlist')?.classList.toggle('hidden', tab !== 'watchlist');
        document.getElementById('panel-alerts')?.classList.toggle('hidden', tab !== 'alerts');
      });
    });

    document.querySelectorAll('#wl-filter-tabs [data-wlf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wlFilter = btn.getAttribute('data-wlf');
        document.querySelectorAll('#wl-filter-tabs [data-wlf]').forEach((b) => {
          const act = b === btn;
          b.className = act
            ? 'px-2 py-1 rounded text-[11px] font-bold bg-[#2962ff]/20 text-[#5b9cf6]'
            : 'px-2 py-1 rounded text-[11px] font-bold text-slate-400 hover:text-white';
        });
        renderWatchlist();
      });
    });

    // Price Alerts Modal
    const openAlertModal = () => {
      const p = getActivePane();
      const sym = p.symbol || 'BTCUSDT';
      document.getElementById('alert-symbol').value = sym;
      const tk = state.tickerMap[sym];
      if (tk) {
        const rawTarget = tk.price * 1.02;
        document.getElementById('alert-price').value = isKrwPricedSymbol(sym) ? Math.round(rawTarget) : Number(rawTarget.toFixed(2));
      }
      document.getElementById('modal-alert')?.classList.remove('hidden');
    };
    document.getElementById('btn-open-alert')?.addEventListener('click', openAlertModal);
    document.getElementById('btn-add-alert-panel')?.addEventListener('click', openAlertModal);

    document.getElementById('form-add-alert')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const symbol = document.getElementById('alert-symbol').value;
      const cond = document.getElementById('alert-cond').value;
      const price = parseFloat(document.getElementById('alert-price').value);
      const memo = document.getElementById('alert-memo').value.trim();
      if (!price || isNaN(price)) return;
      state.alerts.unshift({ symbol, cond, price, memo, triggered: false });
      saveWorkspaceState(false);
      renderAlertsList();
      document.getElementById('modal-alert')?.classList.add('hidden');
      toast(`${symbol} ${fmtSymPrice(symbol, price)} 알림 등록 완료!`);
    });

    // Real-Time Database Sync Status Modal & Manual Sync Buttons
    document.getElementById('btn-github-sync')?.addEventListener('click', () => {
      updateAccountBadgeUi();
      document.getElementById('modal-gh-sync')?.classList.remove('hidden');
    });

    document.getElementById('btn-db-pull-now')?.addEventListener('click', () => {
      const acc = getCurrentAccount();
      pullAccountWorkspaceFromFirestore(acc.syncDocId, false);
    });
    document.getElementById('btn-db-push-now')?.addEventListener('click', () => {
      saveWorkspaceState(true);
    });

    // Manual Save, Export JSON Backup & Import JSON Restore
    document.getElementById('btn-save-workspace')?.addEventListener('click', () => {
      saveWorkspaceState(true);
    });

    document.getElementById('btn-export-backup')?.addEventListener('click', () => {
      saveWorkspaceState(false);
      const uid = state.currentUid || getCurrentAccount().uid;
      const bundle = {
        exportedAt: new Date().toISOString(),
        account: getCurrentAccount().displayName,
        watchlist: state.watchlist,
        alerts: state.alerts,
        drawingsBySymbol: state.drawingsBySymbol,
        workspace: loadJson(keyWorkspace(uid), null)
      };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `crytopnl_multichart_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast('관심종목 · 작도 · 레이아웃 백업 파일(JSON)이 저장되었습니다!');
    });

    const importInput = document.getElementById('input-import-backup');
    document.getElementById('btn-import-backup')?.addEventListener('click', () => importInput?.click());
    importInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          const uid = state.currentUid || getCurrentAccount().uid;
          applyCloudBundle(parsed, uid);
          saveWorkspaceState(false);
          renderWatchlist();
          renderAlertsList();
          renderMultiChartGrid();
          refreshWatchlistTickers();
          toast('✓ 백업 파일에서 관심종목·작도·레이아웃을 복원했습니다!');
        } catch {
          toast('올바른 백업 JSON 파일이 아닙니다.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Theme Toggle (Dark / Light)
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const next = isLightMode() ? 'dark' : 'light';
      applyTheme(next, true);
      toast(next === 'light' ? '라이트 모드로 전환되었습니다.' : '다크 모드로 전환되었습니다.');
    });

    // PNG Snapshot (Composites base chart + custom HTML5 Canvas drawings!)
    document.getElementById('btn-snapshot')?.addEventListener('click', () => {
      const p = getActivePane();
      if (!p.chart || !p.chart.takeScreenshot) {
        toast('차트 로딩 완료 후 스냅샷을 저장할 수 있습니다.');
        return;
      }
      const baseCanvas = p.chart.takeScreenshot();
      const outCanvas = document.createElement('canvas');
      outCanvas.width = baseCanvas.width;
      outCanvas.height = baseCanvas.height;
      const ctx = outCanvas.getContext('2d');
      ctx.drawImage(baseCanvas, 0, 0);
      const drawCanvas = document.querySelector(`#pane-main-${state.activePaneIdx} .qd-overlay-canvas`);
      if (drawCanvas) {
        ctx.drawImage(drawCanvas, 0, 0, outCanvas.width, outCanvas.height);
      }
      const a = document.createElement('a');
      a.download = `${p.symbol}_${p.interval}_snapshot.png`;
      a.href = outCanvas.toDataURL('image/png');
      a.click();
      toast('차트 + 작도 PNG 스냅샷이 다운로드되었습니다.');
    });

    // Fullscreen & Mobile Watchlist
    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });
    document.getElementById('btn-mobile-wl')?.addEventListener('click', () => toggleMobileWatchlist());
    document.getElementById('btn-close-mobile-wl')?.addEventListener('click', () => toggleMobileWatchlist(false));
    document.getElementById('mobile-wl-backdrop')?.addEventListener('click', () => toggleMobileWatchlist(false));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY) || 'light'; } catch { return 'light'; } })();
    applyTheme(savedTheme, false);
    const acc = getCurrentAccount();
    loadAccountWorkspaceIntoMemory(acc);
    bindEvents();
    renderWatchlist();
    renderAlertsList();
    renderMultiChartGrid();
    refreshWatchlistTickers();
    subscribeRealtimeWorkspaceListener(acc.syncDocId);
    pullAccountWorkspaceFromFirestore(acc.syncDocId, true);

    // Sync theme & login account switches in real time with parent CrytoPnL page
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'CRYTOPNL_THEME') {
        applyTheme(e.data.theme, true);
      } else if (e.data && e.data.type === 'CRYTOPNL_AUTH_CHANGED') {
        reloadForCurrentAccount();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e.key === THEME_KEY && e.newValue) {
        applyTheme(e.newValue, true);
      } else if (e.key === 'crytopnl_user' || e.key === 'coinhub_user') {
        reloadForCurrentAccount();
      }
    });
    window.addEventListener('focus', () => {
      reloadForCurrentAccount();
      flushPendingDatabaseSync();
    });
    window.addEventListener('online', () => flushPendingDatabaseSync());
    window.addEventListener('pagehide', () => flushPendingDatabaseSync());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPendingDatabaseSync();
    });
    setInterval(flushPendingDatabaseSync, 20000);

    setInterval(refreshWatchlistTickers, 15000);
    setInterval(pulseVisibleKrwTickers, 3000);
    setInterval(() => {
      const cnt = getVisiblePaneCount();
      for (let i = 0; i < cnt; i++) {
        if (state.panes[i]?.updateTimer) state.panes[i].updateTimer();
      }
    }, 1000);
    if (window.lucide) window.lucide.createIcons();
  });
})();
