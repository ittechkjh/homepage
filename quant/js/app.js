/**
 * CrytoPnL - BTC Quant Analysis UI & Open-Source Chart Controller
 */

(function () {
  const THEME_KEY = 'crytopnl_theme';

  function isLightMode() {
    return document.documentElement.classList.contains('light-theme');
  }

  function postEmbedHeight() {
    if (window.self === window.top) return;
    const h = Math.max(
      document.body ? document.body.scrollHeight : 0,
      document.documentElement ? document.documentElement.offsetHeight : 0
    );
    if (h > 100) {
      try {
        window.parent.postMessage({ type: 'CRYTOPNL_QUANT_RESIZE', height: h }, '*');
      } catch (e) {}
    }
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
    if (rerender && state.marketData && state.analysis) {
      renderChart();
      renderOnChainSection();
      renderFractalSection();
    }
    setTimeout(postEmbedHeight, 60);
  }

  function getChartColors() {
    if (isLightMode()) {
      return {
        bg: '#ffffff',
        text: '#334155',
        grid: 'rgba(226, 232, 240, 0.9)',
        border: '#cbd5e1',
        subText: '#475569'
      };
    }
    return {
      bg: '#0b0f19',
      text: '#94a3b8',
      grid: 'rgba(19, 29, 56, 0.65)',
      border: '#131d38',
      subText: '#cbd5e1'
    };
  }

  const FIRESTORE_COLLECTION = 'user_quant_workspaces';
  const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/homepage-437c0/databases/(default)/documents/${FIRESTORE_COLLECTION}`;
  const FIRESTORE_KEY = 'AIzaSyBeitTmyXj2MNAyCETk1FkD2h9mIDA8Z2Y';
  const LEGACY_QUANT_DRAWINGS = 'crytopnl_quant_drawings_v1';
  const LEGACY_QUANT_MIGRATED = 'crytopnl_quant_drawings_migrated_v2';
  const DEVICE_UID_KEY = 'crytopnl_quant_device_uid_v1';
  const CLIENT_INSTANCE_ID = `btc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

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
        if (clean) return { loggedIn: true, uid: `user_${clean}`, displayName: uname };
      }
      if (isSessionAdmin) return { loggedIn: true, uid: 'user_admin', displayName: 'admin' };
    } catch {}
    const devUid = getOrCreateDeviceUid();
    return { loggedIn: false, uid: devUid, displayName: '비회원 기기' };
  }

  function quantDrawingKey(uid) { return `crytopnl_quant_dw_${uid}`; }
  function quantDrawingTsKey(uid) { return `crytopnl_quant_dw_ts_${uid}`; }
  function quantDrawingDirtyKey(uid) { return `crytopnl_quant_dw_dirty_${uid}`; }
  function loadAccountDrawings(acc) {
    const uid = acc.uid;
    try {
      let raw = localStorage.getItem(quantDrawingKey(uid));
      if (!raw) {
        const migrated = localStorage.getItem(LEGACY_QUANT_MIGRATED);
        const legacy = localStorage.getItem(LEGACY_QUANT_DRAWINGS);
        if (!migrated && legacy) {
          raw = legacy;
          localStorage.setItem(quantDrawingKey(uid), legacy);
          if (acc.loggedIn) localStorage.setItem(LEGACY_QUANT_MIGRATED, uid);
        }
      }
      return raw ? JSON.parse(raw) : { BINANCE: { objects: [] }, UPBIT: { objects: [] } };
    } catch {
      return { BINANCE: { objects: [] }, UPBIT: { objects: [] } };
    }
  }

  const initAcc = getCurrentAccount();

  const state = {
    currentUid: initAcc.uid,
    exchange: 'BINANCE', // 'BINANCE' | 'UPBIT'
    upbitCandles: null,
    interval: '1d',
    overlays: {
      targets: true,
      ema: true,
      bb: false,
      ichimoku: false,
      fib: false
    },
    subpane: 'rsi', // 'rsi' | 'macd' | 'none'
    logScale: false,
    drawingStore: loadAccountDrawings(initAcc),
    drawOverlay: null,
    selectedFractalIdx: 0,
    marketData: null,
    analysis: null,
    chart: null,
    candleSeries: null,
    subChart: null,
    resizeObserver: null,
    ws: null
  };

  function showToast(msg) {
    const el = document.getElementById('app-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__btcToastTimer);
    window.__btcToastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  function fmtUsd(val, decimals = 0) {
    if (val === null || val === undefined || isNaN(val)) return '--';
    return '$' + Number(val).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function fmtKrw(val) {
    if (!val || isNaN(val)) return '--';
    return Math.round(val).toLocaleString('ko-KR') + '원';
  }

  function usdToKrw(usd) {
    const rate = state.marketData?.derivatives?.usdtKrw || 1380;
    const kimpMult = 1 + ((state.marketData?.derivatives?.kimchiPremium || 0) / 100);
    return usd * rate * kimpMult;
  }

  function renderHeader() {
    const { ticker, derivatives, fetchedAt } = state.marketData;
    const usdEl = document.getElementById('hdr-btc-usd');
    const chgEl = document.getElementById('hdr-btc-chg');
    const krwEl = document.getElementById('hdr-btc-krw');
    const kimpEl = document.getElementById('hdr-kimp');
    const fundEl = document.getElementById('hdr-funding');
    const btcdEl = document.getElementById('hdr-btcd');
    const syncEl = document.getElementById('hdr-sync-time');

    if (usdEl) usdEl.textContent = fmtUsd(ticker.lastPrice, 1);
    if (chgEl) {
      const pct = ticker.priceChangePercent;
      chgEl.textContent = `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`;
      chgEl.className = `font-mono-num text-xs font-extrabold ${pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    }
    if (krwEl) krwEl.textContent = derivatives.krwPrice ? fmtKrw(derivatives.krwPrice) : fmtKrw(usdToKrw(ticker.lastPrice));
    if (kimpEl) {
      const k = derivatives.kimchiPremium;
      kimpEl.textContent = `김프 ${k >= 0 ? '+' : ''}${k.toFixed(2)}%`;
      kimpEl.className = `font-mono-num text-[11px] font-bold ${k > 4 ? 'text-rose-400' : k < 0 ? 'text-emerald-400' : 'text-cyan-400'}`;
    }
    if (fundEl) {
      const fp = derivatives.fundingRate * 100;
      fundEl.textContent = `펀딩 ${fp >= 0 ? '+' : ''}${fp.toFixed(4)}%`;
      fundEl.className = fp > 0.03 ? 'text-rose-400' : fp <= 0 ? 'text-emerald-400' : 'text-slate-200';
    }
    if (btcdEl) {
      btcdEl.textContent = derivatives.btcDominance ? `BTC.D ${derivatives.btcDominance.toFixed(1)}%` : '';
    }
    if (syncEl && fetchedAt) {
      const hh = String(fetchedAt.getHours()).padStart(2, '0');
      const mm = String(fetchedAt.getMinutes()).padStart(2, '0');
      const ss = String(fetchedAt.getSeconds()).padStart(2, '0');
      syncEl.textContent = `${hh}:${mm}:${ss}`;
    }
  }

  function renderHeroAndTargets() {
    const a = state.analysis;
    if (!a) return;

    const tfLabels = { '15m': '15M 초단타', '1h': '1H 단타/스캘핑', '4h': '4H 단기 스윙', '1d': '1D 일봉 스윙', '1w': '1W 주봉 거시' };
    const tfBadge = document.getElementById('hero-tf-badge');
    if (tfBadge) tfBadge.textContent = `기준봉: ${tfLabels[state.interval] || state.interval.toUpperCase()}`;

    // Circular Gauge
    const circumference = 2 * Math.PI * 48; // 301.59
    const ring = document.getElementById('quant-gauge-ring');
    const scoreEl = document.getElementById('quant-score-num');
    if (scoreEl) scoreEl.textContent = a.scores.composite;
    if (ring) {
      const offset = circumference * (1 - a.scores.composite / 100);
      ring.style.strokeDashoffset = offset.toFixed(1);
      ring.style.stroke = a.scores.composite >= 56 ? '#10b981' : a.scores.composite <= 44 ? '#f43f5e' : '#f59e0b';
    }

    const vBadge = document.getElementById('verdict-badge');
    const vSub = document.getElementById('verdict-subtitle');
    if (vBadge) {
      vBadge.textContent = a.verdict.title;
      vBadge.className = `inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold mb-2 ${a.verdict.badgeClass}`;
    }
    if (vSub) vSub.textContent = a.verdict.subtitle;

    // 3 Pillars
    document.getElementById('pillar-tech-val').textContent = `${a.scores.tech}점`;
    document.getElementById('pillar-tech-bar').style.width = `${a.scores.tech}%`;
    document.getElementById('pillar-onchain-val').textContent = `${a.scores.onchain}점`;
    document.getElementById('pillar-onchain-bar').style.width = `${a.scores.onchain}%`;
    document.getElementById('pillar-fractal-val').textContent = `${a.scores.fractal}점`;
    document.getElementById('pillar-fractal-bar').style.width = `${a.scores.fractal}%`;

    // Risk / Reward Ratio
    const rrEl = document.getElementById('rr-ratio-text');
    if (rrEl) rrEl.textContent = `1 : ${a.levels.rrRatio.toFixed(2)} (2차 1:${a.levels.rrRatio2.toFixed(1)})`;
    const atrEl = document.getElementById('atr-info-text');
    if (atrEl) atrEl.textContent = `현재 ATR(14) 평균 변동폭: ${fmtUsd(a.levels.atr)} (${((a.levels.atr / a.price) * 100).toFixed(2)}%)`;

    // Actionable Entry / Exit Cards
    const pctDiff = (target) => {
      const p = ((target - a.price) / a.price) * 100;
      return `${p >= 0 ? '+' : ''}${p.toFixed(2)}%`;
    };

    const cards = [
      {
        label: '1차 분할 매수 타점 (Entry 1)',
        price: a.levels.entry1,
        reason: a.levels.entry1Reason,
        accent: 'border-emerald-500/35 bg-emerald-500/5',
        tagClass: 'text-emerald-400',
        pill: 'BUY 1'
      },
      {
        label: '2차 강력 매수 타점 (Entry 2)',
        price: a.levels.entry2,
        reason: a.levels.entry2Reason,
        accent: 'border-emerald-400/50 bg-emerald-500/10',
        tagClass: 'text-emerald-300',
        pill: 'BUY 2'
      },
      {
        label: '1차 목표 익절가 (TP 1)',
        price: a.levels.tp1,
        reason: a.levels.tp1Reason,
        accent: 'border-cyan-500/35 bg-cyan-500/5',
        tagClass: 'text-cyan-400',
        pill: 'SELL 1'
      },
      {
        label: '2차 확장 익절가 (TP 2)',
        price: a.levels.tp2,
        reason: a.levels.tp2Reason,
        accent: 'border-amber-500/35 bg-amber-500/5',
        tagClass: 'text-amber-400',
        pill: 'SELL 2'
      }
    ];

    const grid = document.getElementById('entry-exit-grid');
    if (grid) {
      grid.innerHTML =
        cards
          .map(
            (c) => `
          <div class="rounded-xl border ${c.accent} p-3.5 flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="text-[11px] font-extrabold ${c.tagClass}">${c.label}</span>
              <span class="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900/80 text-slate-300">${pctDiff(c.price)}</span>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-mono-num text-lg font-black text-white">${fmtUsd(c.price)}</span>
              <span class="font-mono-num text-[11px] font-bold text-slate-400">${fmtKrw(usdToKrw(c.price))}</span>
            </div>
            <div class="text-[11px] text-slate-400 mt-1.5 truncate" title="${c.reason}">근거: ${c.reason}</div>
          </div>
        `
          )
          .join('') +
        `
          <div class="sm:col-span-2 rounded-xl border border-rose-500/35 bg-rose-500/5 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="text-[11px] font-extrabold text-rose-400">손절 무효화가 (Stop Loss)</span>
              <span class="text-[11px] text-slate-400 ml-2">근거: ${a.levels.slReason}</span>
            </div>
            <div class="flex items-baseline gap-2.5 font-mono-num">
              <span class="text-base font-black text-rose-400">${fmtUsd(a.levels.stopLoss)}</span>
              <span class="text-xs font-bold text-slate-400">(${fmtKrw(usdToKrw(a.levels.stopLoss))} · ${pctDiff(a.levels.stopLoss)})</span>
            </div>
          </div>
        `;
    }
  }

  function updateOhlcvHud(c) {
    const hud = document.getElementById('hud-ohlcv');
    const symLbl = document.getElementById('hud-symbol-label');
    if (symLbl) symLbl.textContent = state.exchange === 'UPBIT' ? 'KRW-BTC (업비트)' : 'BTCUSDT (바이낸스)';
    if (!hud || !c) return;
    const chg = c.open > 0 ? ((c.close - c.open) / c.open) * 100 : 0;
    const cls = c.close >= c.open ? 'text-emerald-400' : 'text-rose-400';
    const fVal = (v) => state.exchange === 'UPBIT' ? Math.round(v).toLocaleString('ko-KR') + '원' : fmtUsd(v, 1);
    hud.innerHTML = `
      O <span class="${cls}">${fVal(c.open)}</span>
      H <span class="${cls}">${fVal(c.high)}</span>
      L <span class="${cls}">${fVal(c.low)}</span>
      C <span class="${cls} font-extrabold">${fVal(c.close)}</span>
      <span class="${cls}">(${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%)</span>
    `;
  }

  const drawCtrl = window.QuantDrawingEngine.createController({
    onToast: (m) => showToast(m)
  });

  let btcFirestoreUnsub = null;

  async function pushQuantDrawingsToFirestore(acc, nowIso) {
    if (!acc.uid || state.currentUid !== acc.uid) return;
    const docId = `${acc.uid}_btc`;
    const payloadStr = JSON.stringify({
      updatedAt: nowIso,
      updatedByClient: CLIENT_INSTANCE_ID,
      drawingStore: state.drawingStore
    });

    const db = getFirestoreSdk();
    if (db) {
      try {
        await db.collection(FIRESTORE_COLLECTION).doc(docId).set(
          {
            uid: acc.uid,
            username: acc.displayName,
            updatedByClient: CLIENT_INSTANCE_ID,
            updatedAt: nowIso,
            payloadJson: payloadStr
          },
          { merge: true }
        );
        try { localStorage.setItem(quantDrawingDirtyKey(acc.uid), '0'); } catch {}
        return;
      } catch {}
    }

    try {
      const r = await fetch(`${FIRESTORE_BASE}/${encodeURIComponent(docId)}?key=${FIRESTORE_KEY}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            uid: { stringValue: acc.uid },
            username: { stringValue: acc.displayName },
            updatedByClient: { stringValue: CLIENT_INSTANCE_ID },
            updatedAt: { stringValue: nowIso },
            payloadJson: { stringValue: payloadStr }
          }
        })
      });
      if (r.ok) {
        try { localStorage.setItem(quantDrawingDirtyKey(acc.uid), '0'); } catch {}
      }
    } catch {}
  }

  async function pullQuantDrawingsFromFirestore(uid) {
    if (!uid) return;
    const isDirty = (() => { try { return localStorage.getItem(quantDrawingDirtyKey(uid)) === '1'; } catch { return false; } })();
    if (isDirty) {
      const acc = getCurrentAccount();
      if (acc.uid === uid) pushQuantDrawingsToFirestore(acc, localStorage.getItem(quantDrawingTsKey(uid)) || new Date().toISOString());
      return;
    }

    const docId = `${uid}_btc`;
    let rawJson = null;

    const db = getFirestoreSdk();
    if (db) {
      try {
        const snap = await db.collection(FIRESTORE_COLLECTION).doc(docId).get();
        if (snap.exists) rawJson = snap.data()?.payloadJson || null;
      } catch {}
    }

    if (!rawJson) {
      try {
        const resp = await fetch(`${FIRESTORE_BASE}/${encodeURIComponent(docId)}?key=${FIRESTORE_KEY}`);
        if (resp.status === 404) {
          const acc = getCurrentAccount();
          if (acc.uid === uid && localStorage.getItem(quantDrawingKey(uid))) {
            pushQuantDrawingsToFirestore(acc, new Date().toISOString());
          }
          return;
        }
        if (resp.ok) {
          const doc = await resp.json();
          rawJson = doc?.fields?.payloadJson?.stringValue || null;
        }
      } catch {}
    }

    if (!rawJson || state.currentUid !== uid) return;
    try {
      const parsed = JSON.parse(rawJson);
      const localTs = localStorage.getItem(quantDrawingTsKey(uid)) || '';
      const cloudTs = parsed.updatedAt || '';
      if (localTs && cloudTs && new Date(localTs) >= new Date(cloudTs)) return;
      if (parsed.drawingStore && typeof parsed.drawingStore === 'object') {
        state.drawingStore = parsed.drawingStore;
        localStorage.setItem(quantDrawingKey(uid), JSON.stringify(state.drawingStore));
        if (cloudTs) localStorage.setItem(quantDrawingTsKey(uid), cloudTs);
        localStorage.setItem(quantDrawingDirtyKey(uid), '0');
        if (state.analysis) renderMainChart();
      }
    } catch {}
  }

  function subscribeBtcDrawingsRealtime(uid) {
    if (btcFirestoreUnsub) {
      try { btcFirestoreUnsub(); } catch {}
      btcFirestoreUnsub = null;
    }
    const db = getFirestoreSdk();
    if (!db || !uid) return;
    try {
      btcFirestoreUnsub = db
        .collection(FIRESTORE_COLLECTION)
        .doc(`${uid}_btc`)
        .onSnapshot(
          (snap) => {
            if (!snap.exists || snap.metadata.hasPendingWrites || state.currentUid !== uid) return;
            if (localStorage.getItem(quantDrawingDirtyKey(uid)) === '1') return;
            const rawJson = snap.data()?.payloadJson;
            if (!rawJson) return;
            try {
              const parsed = JSON.parse(rawJson);
              if (parsed.updatedByClient === CLIENT_INSTANCE_ID) return;
              const localTs = localStorage.getItem(quantDrawingTsKey(uid)) || '';
              const cloudTs = parsed.updatedAt || '';
              if (localTs && cloudTs && new Date(localTs) >= new Date(cloudTs)) return;
              if (parsed.drawingStore && typeof parsed.drawingStore === 'object') {
                state.drawingStore = parsed.drawingStore;
                localStorage.setItem(quantDrawingKey(uid), JSON.stringify(state.drawingStore));
                if (cloudTs) localStorage.setItem(quantDrawingTsKey(uid), cloudTs);
                if (state.analysis) renderMainChart();
              }
            } catch {}
          },
          () => {}
        );
    } catch {}
  }

  function reloadQuantDrawingsForAccount() {
    const acc = getCurrentAccount();
    if (acc.uid === state.currentUid) return;
    state.currentUid = acc.uid;
    state.drawingStore = loadAccountDrawings(acc);
    if (state.analysis) renderMainChart();
    subscribeBtcDrawingsRealtime(acc.uid);
    pullQuantDrawingsFromFirestore(acc.uid);
  }

  function flushQuantDrawingsSync() {
    const acc = getCurrentAccount();
    if (window.__quantBtcCloudTimer) {
      clearTimeout(window.__quantBtcCloudTimer);
      window.__quantBtcCloudTimer = null;
      pushQuantDrawingsToFirestore(acc, localStorage.getItem(quantDrawingTsKey(acc.uid)) || new Date().toISOString());
      return;
    }
    try {
      if (localStorage.getItem(quantDrawingDirtyKey(acc.uid)) === '1') {
        pushQuantDrawingsToFirestore(acc, localStorage.getItem(quantDrawingTsKey(acc.uid)) || new Date().toISOString());
      }
    } catch {}
  }

  function saveQuantDrawings() {
    const acc = getCurrentAccount();
    state.currentUid = acc.uid;
    const nowIso = new Date().toISOString();
    try {
      localStorage.setItem(quantDrawingKey(acc.uid), JSON.stringify(state.drawingStore));
      localStorage.setItem(quantDrawingTsKey(acc.uid), nowIso);
      localStorage.setItem(quantDrawingDirtyKey(acc.uid), '1');
    } catch {}
    clearTimeout(window.__quantBtcCloudTimer);
    window.__quantBtcCloudTimer = setTimeout(() => {
      window.__quantBtcCloudTimer = null;
      pushQuantDrawingsToFirestore(acc, nowIso);
    }, 350);
  }

  function renderSubPane(candles, a) {
    const subWrap = document.getElementById('tv-subchart-container');
    const liveValEl = document.getElementById('subpane-live-val');
    if (state.subChart) {
      state.subChart.remove();
      state.subChart = null;
    }
    if (!subWrap) return;
    if (state.subpane === 'none') {
      subWrap.classList.add('hidden');
      if (liveValEl) liveValEl.textContent = '숨김';
      return;
    }
    subWrap.classList.remove('hidden');

    const cCol = getChartColors();
    const exitOnTouchEnd = window.LightweightCharts.TrackingModeExitMode
      ? window.LightweightCharts.TrackingModeExitMode.OnTouchEnd
      : 0;
    const subChart = window.LightweightCharts.createChart(subWrap, {
      width: subWrap.clientWidth,
      height: subWrap.clientHeight || 135,
      layout: {
        background: { type: 'solid', color: cCol.bg },
        textColor: cCol.text,
        fontFamily: 'JetBrains Mono, Pretendard, sans-serif'
      },
      grid: {
        vertLines: { color: cCol.grid },
        horzLines: { color: cCol.grid }
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false
      },
      handleScale: {
        pinch: true,
        mouseWheel: true,
        axisPressedMouseMove: { time: true, price: true }
      },
      kineticScroll: { touch: true, mouse: true },
      trackingMode: { exitMode: exitOnTouchEnd },
      rightPriceScale: { borderColor: cCol.border },
      timeScale: { borderColor: cCol.border, visible: true, timeVisible: state.interval === '15m' || state.interval === '1h' || state.interval === '4h' }
    });
    state.subChart = subChart;

    if (state.subpane === 'rsi') {
      const rsiSeries = subChart.addLineSeries({ color: '#a855f7', lineWidth: 2, priceLineVisible: false });
      const pts = [];
      for (let i = 0; i < candles.length; i++) {
        if (a.series.rsi[i] !== null) pts.push({ time: candles[i].time, value: a.series.rsi[i] });
      }
      rsiSeries.setData(pts);
      rsiSeries.createPriceLine({ price: 70, color: 'rgba(244,63,94,0.65)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '과매수 70' });
      rsiSeries.createPriceLine({ price: 30, color: 'rgba(16,185,129,0.65)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '과매도 30' });
      const lastRsi = pts[pts.length - 1]?.value;
      if (liveValEl) liveValEl.textContent = lastRsi !== undefined ? `RSI(14) ${lastRsi.toFixed(1)}` : '--';
    } else if (state.subpane === 'macd') {
      const histSeries = subChart.addHistogramSeries({ priceLineVisible: false });
      const macdSeries = subChart.addLineSeries({ color: '#06b6d4', lineWidth: 1.8, priceLineVisible: false, lastValueVisible: false });
      const sigSeries = subChart.addLineSeries({ color: '#f59e0b', lineWidth: 1.6, priceLineVisible: false, lastValueVisible: false });
      const histPts = [], macdPts = [], sigPts = [];
      for (let i = 0; i < candles.length; i++) {
        if (a.series.macdHist[i] !== null) {
          histPts.push({
            time: candles[i].time,
            value: a.series.macdHist[i],
            color: a.series.macdHist[i] >= 0 ? 'rgba(16,185,129,0.55)' : 'rgba(244,63,94,0.55)'
          });
        }
        if (a.series.macdLine[i] !== null) macdPts.push({ time: candles[i].time, value: a.series.macdLine[i] });
        if (a.series.macdSignal[i] !== null) sigPts.push({ time: candles[i].time, value: a.series.macdSignal[i] });
      }
      histSeries.setData(histPts);
      macdSeries.setData(macdPts);
      sigSeries.setData(sigPts);
      const lastM = macdPts[macdPts.length - 1]?.value;
      const lastS = sigPts[sigPts.length - 1]?.value;
      if (liveValEl) liveValEl.textContent = lastM !== undefined ? `MACD ${lastM.toFixed(0)} / Sig ${(lastS || 0).toFixed(0)}` : '--';
    }

    // Two-way timeScale sync between main chart and lower indicator sub-pane
    if (state.drawOverlay) {
      try { state.drawOverlay.destroy(); } catch {}
      state.drawOverlay = null;
    }
    if (state.chart) {
      let syncing = false;
      state.chart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
        if (syncing || !range || !state.subChart) return;
        syncing = true;
        state.subChart.timeScale().setVisibleLogicalRange(range);
        syncing = false;
      });
      subChart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
        if (syncing || !range || !state.chart) return;
        syncing = true;
        state.chart.timeScale().setVisibleLogicalRange(range);
        syncing = false;
      });
      const mainRange = state.chart.timeScale().getVisibleLogicalRange();
      if (mainRange) subChart.timeScale().setVisibleLogicalRange(mainRange);
    }
  }

  function renderChart() {
    const container = document.getElementById('tv-chart-container');
    if (!container || !window.LightweightCharts || !state.marketData || !state.analysis) return;

    if (state.drawOverlay) {
      try { state.drawOverlay.destroy(); } catch {}
      state.drawOverlay = null;
    }
    if (state.chart) {
      state.chart.remove();
      state.chart = null;
      state.candleSeries = null;
    }
    if (state.resizeObserver) {
      state.resizeObserver.disconnect();
    }

    const cCol = getChartColors();
    const isMobileDash = window.innerWidth < 768;
    const allowFree2d = !isMobileDash || Boolean(state.mobileFree2dPan);
    container.classList.toggle('btc-touch-free2d', allowFree2d);
    container.classList.toggle('btc-touch-horz', !allowFree2d);
    const exitOnTouchEnd = window.LightweightCharts.TrackingModeExitMode
      ? window.LightweightCharts.TrackingModeExitMode.OnTouchEnd
      : 0;
    const chart = window.LightweightCharts.createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: 'solid', color: cCol.bg },
        textColor: cCol.text,
        fontFamily: 'JetBrains Mono, Pretendard, sans-serif'
      },
      grid: {
        vertLines: { color: cCol.grid },
        horzLines: { color: cCol.grid }
      },
      crosshair: {
        mode: window.LightweightCharts.CrosshairMode.Normal
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: allowFree2d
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
        borderColor: cCol.border,
        mode: state.logScale
          ? window.LightweightCharts.PriceScaleMode.Logarithmic
          : window.LightweightCharts.PriceScaleMode.Normal
      },
      timeScale: {
        borderColor: cCol.border,
        timeVisible: state.interval === '15m' || state.interval === '1h' || state.interval === '4h'
      }
    });

    state.chart = chart;
    const resetBtn = document.getElementById('btn-reset-main-chart');
    if (resetBtn) {
      resetBtn.onclick = (ev) => {
        ev.stopPropagation();
        chart.priceScale('right').applyOptions({ autoScale: true });
        chart.timeScale().fitContent();
        setTimeout(updateMainCandleTimer, 30);
      };
    }
    const freePanBtn = document.getElementById('btn-toggle-2d-pan');
    if (freePanBtn) {
      freePanBtn.classList.toggle('active', Boolean(state.mobileFree2dPan));
      freePanBtn.onclick = (ev) => {
        ev.stopPropagation();
        state.mobileFree2dPan = !state.mobileFree2dPan;
        const next2d = Boolean(state.mobileFree2dPan);
        freePanBtn.classList.toggle('active', next2d);
        container.classList.toggle('btc-touch-free2d', next2d);
        container.classList.toggle('btc-touch-horz', !next2d);
        chart.applyOptions({
          handleScroll: { horzTouchDrag: true, vertTouchDrag: next2d, mouseWheel: true, pressedMouseMove: true }
        });
        showToast(next2d ? '차트 상하·좌우 자유 이동 ON (페이지 스크롤 시 바깥 여백 터치)' : '좌우 차트 이동 + 상하 페이지 스크롤 모드');
      };
    }

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#f43f5e',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#f43f5e'
    });
    state.candleSeries = candleSeries;

    const isKrw = state.exchange === 'UPBIT' && Array.isArray(state.upbitCandles) && state.upbitCandles.length > 20;
    const candles = isKrw ? state.upbitCandles : state.marketData.activeCandles;
    const convPrice = (usd) => (isKrw ? Math.round(usdToKrw(usd)) : usd);
    if (isKrw) {
      candleSeries.applyOptions({ priceFormat: { type: 'price', precision: 0, minMove: 1000 } });
    }
    candleSeries.setData(
      candles.map((c) => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close
      }))
    );

    if (candles.length > 0) updateOhlcvHud(candles[candles.length - 1]);

    state.isHoveringCrosshair = false;
    // Live Crosshair OHLCV HUD
    chart.subscribeCrosshairMove((param) => {
      if (!param || !param.time) {
        state.isHoveringCrosshair = false;
        const curList = state.exchange === 'UPBIT' && Array.isArray(state.upbitCandles) && state.upbitCandles.length > 0 ? state.upbitCandles : candles;
        if (curList.length > 0) updateOhlcvHud(curList[curList.length - 1]);
        return;
      }
      state.isHoveringCrosshair = true;
      const bar = param.seriesData.get(candleSeries);
      if (bar) updateOhlcvHud(bar);
    });

    // Volume histogram at bottom 16%
    const volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: ''
    });
    volSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.84, bottom: 0 }
    });
    volSeries.setData(
      candles.map((c) => ({
        time: c.time,
        value: c.volume,
        color: c.close >= c.open ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.28)'
      }))
    );

    const a = isKrw
      ? window.BTCIndicators.runFullQuantAnalysis({
          activeCandles: candles,
          dailyCandles: state.marketData.dailyCandles,
          weeklyCandles: state.marketData.weeklyCandles,
          onchain: state.marketData.onchain,
          derivatives: state.marketData.derivatives,
          ticker: state.marketData.ticker
        })
      : state.analysis;

    // EMA Overlay
    if (state.overlays.ema) {
      const addLine = (arr, color, title, width = 1.5) => {
        const s = chart.addLineSeries({ color, lineWidth: width, title, priceLineVisible: false, lastValueVisible: false });
        const pts = [];
        for (let i = 0; i < candles.length; i++) {
          if (arr[i] !== null) pts.push({ time: candles[i].time, value: arr[i] });
        }
        s.setData(pts);
      };
      addLine(a.series.ema20, '#f59e0b', 'EMA20', 1.6);
      addLine(a.series.ema50, '#06b6d4', 'EMA50', 1.6);
      addLine(a.series.ema200, '#a855f7', 'EMA200', 2);
    }

    // Bollinger Bands Overlay
    if (state.overlays.bb) {
      const addBb = (arr, color) => {
        const s = chart.addLineSeries({
          color,
          lineWidth: 1,
          lineStyle: window.LightweightCharts.LineStyle.Dashed,
          priceLineVisible: false,
          lastValueVisible: false
        });
        const pts = [];
        for (let i = 0; i < candles.length; i++) {
          if (arr[i] !== null) pts.push({ time: candles[i].time, value: arr[i] });
        }
        s.setData(pts);
      };
      addBb(a.series.bbUpper, 'rgba(56, 189, 248, 0.7)');
      addBb(a.series.bbLower, 'rgba(56, 189, 248, 0.7)');
    }

    // Ichimoku Cloud Overlay
    if (state.overlays.ichimoku && a.series.ichimoku) {
      const addIchi = (arr, color, style = 0, width = 1.2) => {
        const s = chart.addLineSeries({ color, lineWidth: width, lineStyle: style, priceLineVisible: false, lastValueVisible: false });
        const pts = [];
        for (let i = 0; i < candles.length; i++) {
          if (arr[i] !== null) pts.push({ time: candles[i].time, value: arr[i] });
        }
        s.setData(pts);
      };
      addIchi(a.series.ichimoku.tenkan, '#38bdf8', 0, 1.2);
      addIchi(a.series.ichimoku.kijun, '#fb7185', 0, 1.4);
      addIchi(a.series.ichimoku.spanA, 'rgba(16, 185, 129, 0.65)', 2, 1.2);
      addIchi(a.series.ichimoku.spanB, 'rgba(244, 63, 94, 0.65)', 2, 1.2);
    }

    // Target Price Lines (Entry 1, Entry 2, SL, TP1, TP2)
    if (state.overlays.targets) {
      const baseLv = state.analysis.levels;
      const lines = [
        { price: convPrice(baseLv.tp2), color: '#f59e0b', title: '2차 익절 (TP2)', style: 2 },
        { price: convPrice(baseLv.tp1), color: '#06b6d4', title: '1차 익절 (TP1)', style: 2 },
        { price: convPrice(baseLv.entry1), color: '#10b981', title: '1차 매수 (Entry1)', style: 0 },
        { price: convPrice(baseLv.entry2), color: '#34d399', title: '2차 매수 (Entry2)', style: 2 },
        { price: convPrice(baseLv.stopLoss), color: '#f43f5e', title: '손절가 (SL)', style: 1 }
      ];
      lines.forEach((l) => {
        candleSeries.createPriceLine({
          price: l.price,
          color: l.color,
          lineWidth: 1.5,
          lineStyle: l.style,
          axisLabelVisible: true,
          title: l.title
        });
      });
    }

    // Fibonacci Reference Lines
    if (state.overlays.fib) {
      [
        { price: a.fib.levels.r382, title: 'Fib 0.382', color: 'rgba(250, 204, 21, 0.65)' },
        { price: a.fib.levels.r618, title: 'Fib 0.618', color: 'rgba(251, 146, 60, 0.75)' }
      ].forEach((f) => {
        candleSeries.createPriceLine({
          price: f.price,
          color: f.color,
          lineWidth: 1,
          lineStyle: window.LightweightCharts.LineStyle.Dotted,
          axisLabelVisible: true,
          title: f.title
        });
      });
    }

    chart.timeScale().fitContent();
    chart.timeScale().subscribeVisibleLogicalRangeChange(updateMainCandleTimer);
    renderSubPane(candles, a);
    setTimeout(updateMainCandleTimer, 50);

    // Attach Interactive HTML5 Canvas Drawing Overlay
    const exKey = isKrw ? 'UPBIT' : 'BINANCE';
    if (!state.drawingStore[exKey]) state.drawingStore[exKey] = { objects: [] };
    state.drawOverlay = drawCtrl.attachPane({
      containerEl: container,
      chart,
      series: candleSeries,
      getCandles: () => candles,
      getStore: () => state.drawingStore[exKey],
      onSave: () => saveQuantDrawings(),
      formatPrice: (v) => (isKrw ? fmtKrw(v) : fmtUsd(v, 1)),
      isLightMode,
      isActivePane: () => true,
      onToast: showToast
    });

    state.resizeObserver = new ResizeObserver(() => {
      if (state.chart && container.clientWidth > 0) {
        state.chart.applyOptions({ width: container.clientWidth, height: container.clientHeight });
      }
      const subWrap = document.getElementById('tv-subchart-container');
      if (state.subChart && subWrap && subWrap.clientWidth > 0) {
        state.subChart.applyOptions({ width: subWrap.clientWidth, height: subWrap.clientHeight });
      }
      updateMainCandleTimer();
    });
    state.resizeObserver.observe(container);
  }

  function getIntervalSeconds(interval) {
    const map = { '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400, '1w': 604800 };
    return map[interval] || 86400;
  }

  function getCandleBucketTime(nowSec, interval) {
    const sec = getIntervalSeconds(interval);
    if (interval === '1w') return Math.floor((nowSec - 345600) / 604800) * 604800 + 345600;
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

  function updateMainCandleTimer() {
    const timerEl = document.getElementById('main-candle-timer');
    const container = document.getElementById('tv-chart-container');
    if (!timerEl || !container || !state.candleSeries || !state.marketData) {
      timerEl?.classList.add('hidden');
      return;
    }
    const isKrw = state.exchange === 'UPBIT' && Array.isArray(state.upbitCandles) && state.upbitCandles.length > 0;
    const list = isKrw ? state.upbitCandles : state.marketData.activeCandles;
    const last = list && list[list.length - 1];
    if (!last) {
      timerEl.classList.add('hidden');
      return;
    }
    const y = state.candleSeries.priceToCoordinate(last.close);
    if (y === null || isNaN(y)) {
      timerEl.classList.add('hidden');
      return;
    }
    timerEl.textContent = formatCandleRemaining(state.interval);
    timerEl.style.backgroundColor = last.close >= last.open ? '#10b981' : '#f43f5e';
    const maxTop = Math.max(20, container.clientHeight - 42);
    timerEl.style.top = `${Math.min(maxTop, Math.max(16, Math.round(y + 10)))}px`;
    timerEl.classList.remove('hidden');
  }

  function applyLiveKrwBtcTick(krwPrice) {
    if (!krwPrice || isNaN(krwPrice)) return;
    const krwEl = document.getElementById('hdr-btc-krw');
    if (krwEl) krwEl.textContent = fmtKrw(krwPrice);
    if (state.marketData?.derivatives) state.marketData.derivatives.krwPrice = krwPrice;

    if (state.exchange === 'UPBIT' && state.candleSeries && Array.isArray(state.upbitCandles) && state.upbitCandles.length > 0) {
      const last = state.upbitCandles[state.upbitCandles.length - 1];
      const nowSec = Math.floor(Date.now() / 1000);
      const bucket = getCandleBucketTime(nowSec, state.interval);
      if (bucket > last.time) {
        const nextBar = { time: bucket, open: krwPrice, high: krwPrice, low: krwPrice, close: krwPrice, volume: 0 };
        state.upbitCandles.push(nextBar);
        state.candleSeries.update(nextBar);
        if (!state.isHoveringCrosshair) updateOhlcvHud(nextBar);
      } else {
        last.close = krwPrice;
        last.high = Math.max(last.high, krwPrice);
        last.low = Math.min(last.low, krwPrice);
        state.candleSeries.update({ time: last.time, open: last.open, high: last.high, low: last.low, close: last.close });
        if (!state.isHoveringCrosshair) updateOhlcvHud(last);
      }
      updateMainCandleTimer();
    }
  }

  function connectBinanceWebSocket() {
    if (state.ws) {
      try { state.ws.close(); } catch (e) {}
      state.ws = null;
    }
    if (state.upbitWs) {
      try { state.upbitWs.close(); } catch (e) {}
      state.upbitWs = null;
    }

    // 1. Live Binance BTCUSDT Kline WebSocket
    try {
      const ws = new WebSocket(`wss://stream.binance.com:9443/ws/btcusdt@kline_${state.interval}`);
      state.ws = ws;
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          const k = msg.k;
          if (!k) return;
          const bar = {
            time: Math.floor(k.t / 1000),
            open: parseFloat(k.o),
            high: parseFloat(k.h),
            low: parseFloat(k.l),
            close: parseFloat(k.c),
            volume: parseFloat(k.v)
          };
          if (state.marketData?.activeCandles?.length > 0) {
            const arr = state.marketData.activeCandles;
            const last = arr[arr.length - 1];
            if (bar.time > last.time) arr.push(bar);
            else if (bar.time === last.time) Object.assign(last, bar);
          }
          if (state.exchange === 'BINANCE' && state.candleSeries) {
            state.candleSeries.update(bar);
            if (!state.isHoveringCrosshair) updateOhlcvHud(bar);
            updateMainCandleTimer();
          }
          const usdEl = document.getElementById('hdr-btc-usd');
          if (usdEl) usdEl.textContent = fmtUsd(bar.close, 1);
        } catch (e) {}
      };
    } catch (e) {}

    // 2. Live Upbit KRW-BTC WebSocket
    try {
      const uws = new WebSocket('wss://api.upbit.com/websocket/v1');
      state.upbitWs = uws;
      uws.onopen = () => {
        try {
          uws.send(JSON.stringify([{ ticket: 'crytopnl-btc-live' }, { type: 'ticker', codes: ['KRW-BTC'] }]));
        } catch (e) {}
      };
      uws.onmessage = async (evt) => {
        try {
          const txt = typeof evt.data === 'string' ? evt.data : await evt.data.text();
          const d = JSON.parse(txt);
          if (d && d.code === 'KRW-BTC' && d.trade_price) {
            applyLiveKrwBtcTick(Number(d.trade_price));
          }
        } catch (e) {}
      };
    } catch (e) {}
  }

  const upbitCandleCache = {};

  function buildFallbackKrwCandles() {
    const src = state.marketData?.activeCandles || [];
    const mult = usdToKrw(1);
    return src.map((c) => ({
      time: c.time,
      open: Math.round(c.open * mult),
      high: Math.round(c.high * mult),
      low: Math.round(c.low * mult),
      close: Math.round(c.close * mult),
      volume: c.volume
    }));
  }

  async function fetchUpbitBtcCandles(interval) {
    const cached = upbitCandleCache[interval];
    if (cached && Date.now() - cached.ts < 30000 && cached.data.length > 20) {
      return cached.data;
    }
    const epMap = {
      '15m': 'minutes/15',
      '1h': 'minutes/60',
      '4h': 'minutes/240',
      '1d': 'days',
      '1w': 'weeks'
    };
    const ep = epMap[interval] || 'days';

    // 1. Try Upbit REST
    try {
      const resp = await fetch(`https://api.upbit.com/v1/candles/${ep}?market=KRW-BTC&count=200`);
      if (resp.ok) {
        const raw = await resp.json();
        const seen = new Set();
        const parsed = raw
          .slice()
          .reverse()
          .map((c) => ({
            time: Math.floor(new Date(c.candle_date_time_utc + 'Z').getTime() / 1000),
            open: Number(c.opening_price),
            high: Number(c.high_price),
            low: Number(c.low_price),
            close: Number(c.trade_price),
            volume: Number(c.candle_acc_trade_volume)
          }))
          .filter((b) => {
            if (!b.time || seen.has(b.time)) return false;
            seen.add(b.time);
            return true;
          })
          .sort((x, y) => x.time - y.time);
        if (parsed.length > 20) {
          upbitCandleCache[interval] = { ts: Date.now(), data: parsed };
          return parsed;
        }
      }
    } catch (e) {}

    // 2. Native Korean Won Candles via Bithumb Public Candlestick API (CORS *, immune to Upbit 429)
    const bMap = {
      '15m': { ep: '5m', bucket: 900 },
      '1h': { ep: '1h', bucket: 3600 },
      '4h': { ep: '1h', bucket: 14400 },
      '1d': { ep: '24h', bucket: 86400 },
      '1w': { ep: '24h', bucket: 604800 }
    };
    const cfg = bMap[interval] || bMap['1d'];
    const bResp = await fetch(`https://api.bithumb.com/public/candlestick/BTC_KRW/${cfg.ep}`);
    if (bResp.ok) {
      const bJson = await bResp.json();
      if (bJson && bJson.status === '0000' && Array.isArray(bJson.data)) {
        const bucketMap = new Map();
        bJson.data.slice(-1600).forEach((row) => {
          const sec = Math.floor(Number(row[0]) / 1000);
          if (!sec) return;
          const bTime = interval === '1w' ? getCandleBucketTime(sec, '1w') : Math.floor(sec / cfg.bucket) * cfg.bucket;
          const o = parseFloat(row[1]), c = parseFloat(row[2]), h = parseFloat(row[3]), l = parseFloat(row[4]), v = parseFloat(row[5]) || 0;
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
        const out = Array.from(bucketMap.values()).sort((a, b) => a.time - b.time).slice(-200);
        if (out.length > 20) {
          upbitCandleCache[interval] = { ts: Date.now(), data: out };
          return out;
        }
      }
    }

    throw new Error('KRW-BTC candle fetch fallback triggered');
  }

  function syncExchangeTabButtons() {
    document.querySelectorAll('#exchange-market-tabs [data-market]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-market') === state.exchange);
    });
  }

  async function switchExchangeMarket(market) {
    state.exchange = market;
    syncExchangeTabButtons();
    if (market === 'UPBIT') {
      try {
        state.upbitCandles = await fetchUpbitBtcCandles(state.interval);
      } catch (e) {
        const fallback = buildFallbackKrwCandles();
        if (fallback.length > 20) {
          state.upbitCandles = fallback;
        } else {
          showToast('업비트 KRW-BTC 데이터를 불러오지 못해 바이낸스 차트로 복귀합니다.');
          state.exchange = 'BINANCE';
        }
      }
    }
    syncExchangeTabButtons();
    renderChart();
    postEmbedHeight();
  }

  function renderTechStrategies() {
    const grid = document.getElementById('tech-strategies-grid');
    if (!grid || !state.analysis) return;

    grid.innerHTML = state.analysis.techStrategies
      .map((s) => {
        const bCls = s.signal === 'bull' ? 'badge-bull' : s.signal === 'bear' ? 'badge-bear' : 'badge-neutral';
        return `
        <div class="terminal-card p-4 flex flex-col justify-between gap-2.5">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <h3 class="text-sm font-extrabold text-white">${s.name}</h3>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${bCls}">${s.signalText}</span>
            </div>
            <div class="font-mono-num text-[11px] font-bold text-cyan-400 mb-2">${s.metric}</div>
            <p class="text-xs text-slate-300 leading-relaxed">${s.reason}</p>
          </div>
        </div>
      `;
      })
      .join('');
  }

  function renderOnChainSection() {
    const a = state.analysis;
    const { onchain, derivatives } = state.marketData;
    const hr = a.onchainMetrics.hashRibbons;

    // Hash Ribbons Header
    const badge = document.getElementById('hash-status-badge');
    const curVal = document.getElementById('hash-current-val');
    const detailEl = document.getElementById('hash-detail-text');
    if (curVal) curVal.textContent = hr.currentEH ? `${hr.currentEH.toFixed(1)} EH/s` : '--';
    if (detailEl) detailEl.textContent = hr.detail || '';
    if (badge) {
      badge.textContent = hr.label;
      badge.className = `px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
        hr.status === 'buy_signal' || hr.status === 'healthy_bull'
          ? 'badge-bull'
          : hr.status === 'capitulation'
          ? 'badge-neutral'
          : 'badge-neutral'
      }`;
    }

    // Hash Ribbons SVG Chart
    const wrap = document.getElementById('hash-chart-wrap');
    if (wrap && hr.series.length > 5) {
      const W = 560;
      const H = 175;
      const padL = 42, padR = 12, padT = 16, padB = 24;
      const allVals = hr.series.flatMap((d) => [d.val, d.ma30 || d.val, d.ma60 || d.val]);
      const minV = Math.min(...allVals) * 0.96;
      const maxV = Math.max(...allVals) * 1.04;
      const range = Math.max(1, maxV - minV);

      const toX = (i) => padL + (i / (hr.series.length - 1)) * (W - padL - padR);
      const toY = (v) => padT + (H - padT - padB) - ((v - minV) / range) * (H - padT - padB);

      const buildPath = (getter) =>
        hr.series
          .map((d, i) => {
            const v = getter(d);
            if (v === null || v === undefined) return null;
            return `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)},${toY(v).toFixed(1)}`;
          })
          .filter(Boolean)
          .join(' ');

      const rawPath = buildPath((d) => d.val);
      const ma30Path = buildPath((d) => d.ma30);
      const ma60Path = buildPath((d) => d.ma60);

      const svgTxt = isLightMode() ? '#334155' : '#cbd5e1';
      const svgLine = isLightMode() ? '#e2e8f0' : '#1f293d';
      wrap.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-full">
          <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="${svgLine}" stroke-dasharray="3 3"/>
          <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="${svgLine}"/>
          <text x="4" y="${padT + 4}" fill="#64748b" font-size="9" font-family="JetBrains Mono">${maxV.toFixed(0)} EH</text>
          <text x="4" y="${H - padB}" fill="#64748b" font-size="9" font-family="JetBrains Mono">${minV.toFixed(0)} EH</text>
          <path d="${rawPath}" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="1.2"/>
          <path d="${ma60Path}" fill="none" stroke="#a855f7" stroke-width="2" stroke-dasharray="4 3"/>
          <path d="${ma30Path}" fill="none" stroke="#10b981" stroke-width="2.4"/>
          <g font-size="10" font-weight="700">
            <rect x="${padL + 6}" y="4" width="10" height="3" fill="#10b981"/>
            <text x="${padL + 20}" y="9" fill="${svgTxt}">30D MA (${hr.ma30EH.toFixed(0)} EH/s)</text>
            <rect x="${padL + 145}" y="4" width="10" height="3" fill="#a855f7"/>
            <text x="${padL + 159}" y="9" fill="${svgTxt}">60D MA (${hr.ma60EH.toFixed(0)} EH/s)</text>
          </g>
        </svg>
      `;
    }

    // Mayer Multiple
    const mm = a.onchainMetrics.mayerMultiple;
    document.getElementById('mayer-val').textContent = `${mm.toFixed(2)}x`;
    document.getElementById('mayer-desc').textContent = `${a.onchainMetrics.mayerText} (200일선: ${fmtUsd(a.onchainMetrics.ma200D)})`;
    const mmPct = Math.max(2, Math.min(98, ((mm - 0.5) / (2.5 - 0.5)) * 100));
    document.getElementById('mayer-pointer').style.left = `${mmPct}%`;

    // Derivatives & Network Grid
    const diff = onchain.difficulty;
    const fees = onchain.fees;
    const fundPct = derivatives.fundingRate * 100;
    const oiBillions = derivatives.openInterestUsd / 1e9;
    const fngText = onchain.fng ? `${onchain.fng.value} (${onchain.fng.classification})` : `퀀트 심리 ${a.scores.composite}`;

    const metrics = [
      {
        label: '바이낸스 펀딩비 (8H)',
        val: `${fundPct >= 0 ? '+' : ''}${fundPct.toFixed(4)}%`,
        sub: fundPct <= 0 ? '숏 우세 (반등 우호)' : fundPct > 0.03 ? '롱 과열 경계' : '정상 중립',
        cls: fundPct <= 0 ? 'text-emerald-400' : fundPct > 0.03 ? 'text-rose-400' : 'text-white'
      },
      {
        label: '선물 미결제약정 (OI)',
        val: `$${oiBillions.toFixed(2)}B`,
        sub: `${Math.round(derivatives.openInterestBtc).toLocaleString()} BTC`,
        cls: 'text-cyan-400'
      },
      {
        label: '글로벌 롱/숏 계정비',
        val: `${derivatives.longShortRatio.toFixed(2)}`,
        sub: `롱 ${derivatives.longAccount.toFixed(1)}% / 숏 ${derivatives.shortAccount.toFixed(1)}%`,
        cls: derivatives.longShortRatio > 2.2 ? 'text-rose-400' : 'text-slate-100'
      },
      {
        label: '채굴 난이도 예상 조정',
        val: diff ? `${diff.difficultyChange >= 0 ? '+' : ''}${diff.difficultyChange.toFixed(2)}%` : '--',
        sub: diff ? `진행률 ${diff.progressPercent.toFixed(1)}%` : 'Mempool 연동',
        cls: 'text-amber-400'
      },
      {
        label: '온체인 수수료 (Mempool)',
        val: fees ? `${fees.fastestFee} sat/vB` : '--',
        sub: fees ? `보통 ${fees.halfHourFee} / 절약 ${fees.economyFee} sat/vB` : '--',
        cls: 'text-slate-100'
      },
      {
        label: '시장 심리 / 공포탐욕',
        val: fngText,
        sub: `BTC 도미넌스 ${derivatives.btcDominance.toFixed(1)}%`,
        cls: 'text-violet-300'
      }
    ];

    const mGrid = document.getElementById('onchain-metrics-grid');
    if (mGrid) {
      mGrid.innerHTML = metrics
        .map(
          (m) => `
        <div class="terminal-subcard p-3">
          <div class="text-[10px] font-bold text-slate-400 mb-0.5">${m.label}</div>
          <div class="font-mono-num text-sm font-black ${m.cls}">${m.val}</div>
          <div class="text-[10px] text-slate-400 mt-0.5 truncate">${m.sub}</div>
        </div>
      `
        )
        .join('');
    }
  }

  function renderFractalSection() {
    const a = state.analysis;
    const fractals = a.fractals || [];
    const tabsEl = document.getElementById('fractal-tabs');
    const wrapEl = document.getElementById('fractal-chart-wrap');
    const statsEl = document.getElementById('fractal-stats-bar');
    const pillEl = document.getElementById('fractal-summary-pill');

    if (fractals.length === 0) {
      if (wrapEl) wrapEl.innerHTML = `<div class="h-full flex items-center justify-center text-xs text-slate-400">주봉 프랙탈 데이터를 불러오는 중입니다.</div>`;
      return;
    }

    if (state.selectedFractalIdx >= fractals.length) state.selectedFractalIdx = 0;
    const active = fractals[state.selectedFractalIdx];

    if (pillEl) {
      const avg = a.avgFractalRet12;
      pillEl.innerHTML = `Top 3 프랙탈 이후 12주 평균: <span class="font-mono-num ml-1 ${avg >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${avg >= 0 ? '+' : ''}${avg}%</span>`;
    }

    if (tabsEl) {
      tabsEl.innerHTML = fractals
        .map(
          (f, idx) => `
        <button type="button" data-fidx="${idx}" class="fractal-tab w-full ${idx === state.selectedFractalIdx ? 'active' : ''}">
          <div class="flex items-center justify-between mb-1">
            <span class="text-xs font-extrabold text-white">유사도 ${f.rank}위 · ${f.periodLabel}</span>
            <span class="font-mono-num text-xs font-black text-cyan-400">${f.similarity}% 일치</span>
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-400">
            <span>당시 구간 종가 ${fmtUsd(f.endPrice)}</span>
            <span class="font-mono-num font-bold ${f.ret12 >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
              이후 12주 ${f.ret12 >= 0 ? '+' : ''}${f.ret12}%
            </span>
          </div>
        </button>
      `
        )
        .join('');

      tabsEl.querySelectorAll('[data-fidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.selectedFractalIdx = parseInt(btn.getAttribute('data-fidx'), 10);
          renderFractalSection();
        });
      });
    }

    // SVG Overlay Chart: 24-week matched past vs current + 12-week projected forward path
    if (wrapEl) {
      const W = 680;
      const H = 250;
      const padL = 44, padR = 16, padT = 22, padB = 26;
      const nPast = active.histRel.length; // 24
      const nFwd = active.fwdRel.length; // 12
      const totalPts = nPast + nFwd;

      const histFull = [...active.histRel, ...active.fwdRel];
      const allVals = [...histFull, ...active.curRel];
      const minV = Math.min(...allVals) * 0.96;
      const maxV = Math.max(...allVals) * 1.04;
      const range = Math.max(1, maxV - minV);

      const toX = (i) => padL + (i / (totalPts - 1)) * (W - padL - padR);
      const toY = (v) => padT + (H - padT - padB) - ((v - minV) / range) * (H - padT - padB);

      const splitX = toX(nPast - 1);
      const curPath = active.curRel.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
      const pastMatchPath = active.histRel.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
      const fwdPoints = [active.histRel[nPast - 1], ...active.fwdRel];
      const fwdPath = fwdPoints.map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(nPast - 1 + i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
      const fwdColor = active.ret12 >= 0 ? '#10b981' : '#f43f5e';
      const fwdFill = active.ret12 >= 0 ? 'rgba(16,185,129,0.12)' : 'rgba(244,63,94,0.12)';

      const baseY = toY(100);

      const svgLegMain = isLightMode() ? '#0f172a' : '#f1f5f9';
      const svgLegSub = isLightMode() ? '#334155' : '#cbd5e1';
      const svgGrid = isLightMode() ? '#e2e8f0' : '#1f293d';
      const svgDotBg = isLightMode() ? '#ffffff' : '#0b0f19';

      wrapEl.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" class="w-full h-full">
          <!-- Forward projection zone shading -->
          <rect x="${splitX.toFixed(1)}" y="${padT}" width="${(W - padR - splitX).toFixed(1)}" height="${H - padT - padB}" fill="${fwdFill}"/>
          <line x1="${splitX.toFixed(1)}" y1="${padT}" x2="${splitX.toFixed(1)}" y2="${H - padB}" stroke="#94a3b8" stroke-dasharray="4 3"/>
          <line x1="${padL}" y1="${baseY.toFixed(1)}" x2="${W - padR}" y2="${baseY.toFixed(1)}" stroke="${svgGrid}" stroke-dasharray="2 2"/>

          <!-- Y-axis relative index labels -->
          <text x="4" y="${padT + 4}" fill="#64748b" font-size="9" font-family="JetBrains Mono">${maxV.toFixed(0)}</text>
          <text x="4" y="${baseY + 3}" fill="#64748b" font-size="9" font-family="JetBrains Mono">100</text>
          <text x="4" y="${H - padB}" fill="#64748b" font-size="9" font-family="JetBrains Mono">${minV.toFixed(0)}</text>

          <!-- Curves -->
          <path d="${pastMatchPath}" fill="none" stroke="#06b6d4" stroke-width="2" stroke-dasharray="4 3"/>
          <path d="${curPath}" fill="none" stroke="#f7931a" stroke-width="2.8" stroke-linecap="round"/>
          <path d="${fwdPath}" fill="none" stroke="${fwdColor}" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="${splitX.toFixed(1)}" cy="${baseY.toFixed(1)}" r="4.5" fill="#f7931a" stroke="${svgDotBg}" stroke-width="2"/>

          <!-- Labels -->
          <text x="${padL}" y="${H - 6}" fill="#64748b" font-size="10">-24주 전</text>
          <text x="${splitX.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#f7931a" font-size="10" font-weight="800">현재 시점</text>
          <text x="${W - padR}" y="${H - 6}" text-anchor="end" fill="${fwdColor}" font-size="10" font-weight="800">+12주 이후 경로</text>

          <!-- Legend -->
          <g font-size="10" font-weight="700">
            <rect x="${padL}" y="5" width="12" height="3" fill="#f7931a"/>
            <text x="${padL + 16}" y="10" fill="${svgLegMain}">현재 BTC 흐름</text>
            <rect x="${padL + 110}" y="5" width="12" height="3" fill="#06b6d4"/>
            <text x="${padL + 126}" y="10" fill="${svgLegSub}">과거 프랙탈 (${active.periodLabel})</text>
            <rect x="${padL + 305}" y="5" width="12" height="3" fill="${fwdColor}"/>
            <text x="${padL + 321}" y="10" fill="${fwdColor}">프랙탈 이후 실제 전개</text>
          </g>
        </svg>
      `;
    }

    if (statsEl) {
      const box = (label, ret) => {
        const projUsd = a.price * (1 + ret / 100);
        return `
          <div class="terminal-subcard p-3">
            <div class="text-[10px] font-bold text-slate-400">${label} (과거 실제 수익률)</div>
            <div class="font-mono-num text-base font-black ${ret >= 0 ? 'text-emerald-400' : 'text-rose-400'} mt-0.5">
              ${ret >= 0 ? '+' : ''}${ret}%
            </div>
            <div class="font-mono-num text-[10px] text-slate-400 mt-0.5">대입 시 ${fmtUsd(projUsd)}</div>
          </div>
        `;
      };
      statsEl.innerHTML =
        box('+4주 (1개월 후)', active.ret4) +
        box('+8주 (2개월 후)', active.ret8) +
        box('+12주 (3개월 후)', active.ret12);
    }
  }

  function renderCalculator() {
    const grid = document.getElementById('calc-result-grid');
    if (!grid || !state.analysis) return;

    const capitalKrw = Math.max(100000, Number(document.getElementById('calc-capital')?.value) || 10000000);
    const w1 = Number(document.getElementById('calc-split')?.value) || 0.4;
    const w2 = 1 - w1;

    const lv = state.analysis.levels;
    const e1Krw = usdToKrw(lv.entry1);
    const e2Krw = usdToKrw(lv.entry2);
    const slKrw = usdToKrw(lv.stopLoss);
    const tp1Krw = usdToKrw(lv.tp1);
    const tp2Krw = usdToKrw(lv.tp2);

    const amt1 = capitalKrw * w1;
    const amt2 = capitalKrw * w2;
    const btcQty = amt1 / e1Krw + amt2 / e2Krw;
    const avgKrw = capitalKrw / btcQty;
    const maxLossKrw = btcQty * (slKrw - avgKrw);
    const tp1ProfitKrw = btcQty * (tp1Krw - avgKrw);
    const tp2ProfitKrw = btcQty * (tp2Krw - avgKrw);

    grid.innerHTML = `
      <div class="terminal-subcard p-3.5">
        <div class="text-[10px] font-bold text-slate-400">분할 진입 평균 단가</div>
        <div class="font-mono-num text-sm font-black text-white mt-1">${fmtKrw(avgKrw)}</div>
        <div class="font-mono-num text-[10px] text-slate-400 mt-0.5">예상 수량 ${btcQty.toFixed(5)} BTC</div>
      </div>
      <div class="terminal-subcard p-3.5">
        <div class="text-[10px] font-bold text-rose-400">손절 시 최대 예상 손실</div>
        <div class="font-mono-num text-sm font-black text-rose-400 mt-1">${fmtKrw(maxLossKrw)}</div>
        <div class="font-mono-num text-[10px] text-slate-400 mt-0.5">원금 대비 ${((maxLossKrw / capitalKrw) * 100).toFixed(1)}%</div>
      </div>
      <div class="terminal-subcard p-3.5">
        <div class="text-[10px] font-bold text-cyan-400">1차 익절(TP1) 예상 수익</div>
        <div class="font-mono-num text-sm font-black text-cyan-400 mt-1">+${fmtKrw(Math.max(0, tp1ProfitKrw))}</div>
        <div class="font-mono-num text-[10px] text-slate-400 mt-0.5">수익률 +${Math.max(0, (tp1ProfitKrw / capitalKrw) * 100).toFixed(1)}%</div>
      </div>
      <div class="terminal-subcard p-3.5">
        <div class="text-[10px] font-bold text-emerald-400">2차 익절(TP2) 예상 수익</div>
        <div class="font-mono-num text-sm font-black text-emerald-400 mt-1">+${fmtKrw(Math.max(0, tp2ProfitKrw))}</div>
        <div class="font-mono-num text-[10px] text-slate-400 mt-0.5">수익률 +${Math.max(0, (tp2ProfitKrw / capitalKrw) * 100).toFixed(1)}%</div>
      </div>
    `;
  }

  async function refreshAll(silent = false) {
    const loadingBanner = document.getElementById('loading-banner');
    try {
      const data = await window.BTCApi.fetchAllMarketData(state.interval);
      if (!data.activeCandles || data.activeCandles.length < 30) {
        throw new Error('캔들 데이터를 불러오지 못했습니다.');
      }
      state.marketData = data;
      state.analysis = window.BTCIndicators.runFullQuantAnalysis({
        activeCandles: data.activeCandles,
        dailyCandles: data.dailyCandles,
        weeklyCandles: data.weeklyCandles,
        onchain: data.onchain,
        derivatives: data.derivatives,
        ticker: data.ticker
      });

      if (state.exchange === 'UPBIT') {
        try {
          state.upbitCandles = await fetchUpbitBtcCandles(state.interval);
        } catch (e) {
          state.upbitCandles = buildFallbackKrwCandles();
        }
      }
      if (loadingBanner) loadingBanner.classList.add('hidden');
      renderHeader();
      renderHeroAndTargets();
      renderChart();
      connectBinanceWebSocket();
      renderTechStrategies();
      renderOnChainSection();
      renderFractalSection();
      renderCalculator();
      setTimeout(postEmbedHeight, 80);

      if (!silent) showToast(`실시간 BTC 데이터 및 타점 분석 갱신 완료 (${state.interval.toUpperCase()})`);
    } catch (err) {
      console.error(err);
      if (loadingBanner) {
        loadingBanner.innerHTML = `<div class="text-sm font-bold text-rose-400">실시간 API 연결 오류: ${err.message}. 잠시 후 새로고침 버튼을 눌러주세요.</div>`;
      }
    }
  }

  function bindEvents() {
    document.getElementById('btn-refresh')?.addEventListener('click', () => refreshAll(false));
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      const next = isLightMode() ? 'dark' : 'light';
      applyTheme(next, true);
      showToast(next === 'light' ? '라이트 모드로 전환되었습니다.' : '다크 모드로 전환되었습니다.');
    });

    // Exchange Market Tabs (Binance BTC/USDT vs Upbit KRW-BTC)
    document.querySelectorAll('#exchange-market-tabs [data-market]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mkt = btn.getAttribute('data-market');
        if (mkt) switchExchangeMarket(mkt);
      });
    });

    // Quant Timeframes
    document.querySelectorAll('#tf-selector [data-tf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tf = btn.getAttribute('data-tf');
        if (tf === state.interval) return;
        state.interval = tf;
        state.pendingPoint = null;
        document.querySelectorAll('#tf-selector [data-tf]').forEach((b) => b.classList.toggle('active', b === btn));
        refreshAll(false);
      });
    });

    // Overlay Toggles
    document.querySelectorAll('#overlay-controls [data-overlay]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-overlay');
        state.overlays[key] = !state.overlays[key];
        btn.classList.toggle('active', state.overlays[key]);
        renderChart();
      });
    });

    // Mount Expanded Left Drawing Toolbar
    window.QuantDrawingEngine.mountToolbar(document.getElementById('draw-toolbar'), drawCtrl, {
      showLogToggle: true,
      isLogActive: () => state.logScale,
      onToggleLog: () => {
        state.logScale = !state.logScale;
        renderChart();
        showToast(state.logScale ? '로그(Log) 스케일 적용됨' : '일반 선형 스케일 적용됨');
      }
    });

    // Lower Sub-Pane Switcher (RSI / MACD / Hide)
    document.querySelectorAll('#subpane-tabs [data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = btn.getAttribute('data-sub');
        if (sub === state.subpane) return;
        state.subpane = sub;
        document.querySelectorAll('#subpane-tabs [data-sub]').forEach((b) => b.classList.toggle('active', b === btn));
        if (state.marketData && state.analysis) {
          renderChart();
        }
      });
    });

    // Fullscreen Chart Workstation
    document.getElementById('btn-fullscreen-chart')?.addEventListener('click', () => {
      const ws = document.getElementById('chart-workstation');
      if (!ws) return;
      if (!document.fullscreenElement) {
        ws.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    document.getElementById('calc-capital')?.addEventListener('input', renderCalculator);
    document.getElementById('calc-split')?.addEventListener('change', renderCalculator);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = (() => { try { return localStorage.getItem(THEME_KEY) || 'light'; } catch { return 'light'; } })();
    applyTheme(savedTheme, false);
    bindEvents();
    if (window.lucide) window.lucide.createIcons();
    refreshAll(true);

    // Real-time DB sync for BTC dashboard drawings (both logged-in accounts & device IDs)
    subscribeBtcDrawingsRealtime(initAcc.uid);
    pullQuantDrawingsFromFirestore(initAcc.uid);
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'CRYTOPNL_THEME') {
        applyTheme(e.data.theme, true);
      } else if (e.data && e.data.type === 'CRYTOPNL_REQUEST_HEIGHT') {
        postEmbedHeight();
      } else if (e.data && e.data.type === 'CRYTOPNL_AUTH_CHANGED') {
        reloadQuantDrawingsForAccount();
      }
    });
    window.addEventListener('storage', (e) => {
      if (e.key === THEME_KEY && e.newValue) {
        applyTheme(e.newValue, true);
      } else if (e.key === 'crytopnl_user' || e.key === 'coinhub_user') {
        reloadQuantDrawingsForAccount();
      }
    });
    window.addEventListener('focus', () => {
      reloadQuantDrawingsForAccount();
      flushQuantDrawingsSync();
    });
    window.addEventListener('online', () => flushQuantDrawingsSync());
    window.addEventListener('pagehide', () => flushQuantDrawingsSync());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushQuantDrawingsSync();
    });
    setInterval(flushQuantDrawingsSync, 20000);
    if (window.ResizeObserver && document.body) {
      const bodyRo = new ResizeObserver(() => postEmbedHeight());
      bodyRo.observe(document.body);
    }

    // 1초 단위 봉 마감 카운트다운 및 원화 실시간 시세 펄스
    setInterval(updateMainCandleTimer, 1000);
    setInterval(async () => {
      if (state.exchange !== 'UPBIT') return;
      try {
        const r = await fetch('https://api.bithumb.com/public/ticker/BTC_KRW');
        if (r.ok) {
          const j = await r.json();
          const p = Number(j?.data?.closing_price);
          if (p > 0) applyLiveKrwBtcTick(p);
        }
      } catch (e) {}
    }, 3000);

    // 45초마다 실시간 시세 및 타점 자동 동기화
    setInterval(() => refreshAll(true), 45000);
  });
})();
