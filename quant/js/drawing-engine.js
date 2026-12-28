/**
 * CrytoPnL Native HTML5 Canvas Chart Drawing Engine (100% Original Implementation)
 * Uses open-source Lucide icon names and pure 2D Canvas math synchronized with Lightweight Charts.
 * Zero third-party proprietary widget code or assets.
 */

window.QuantDrawingEngine = (function () {
  const TOOL_GROUPS = [
    {
      id: 'cursor_group',
      tools: [
        { id: 'cursor', label: '선택 / 이동 (우클릭 삭제)', icon: 'mouse-pointer-2', pts: 0, desc: '작도 클릭 선택 · 드래그 이동 · 우클릭 즉시 삭제' }
      ]
    },
    {
      id: 'lines_group',
      tools: [
        { id: 'trendline', label: '추세선', icon: 'trending-up', pts: 2, defaultColor: '#facc15', desc: '두 지점을 잇는 기본 추세선' },
        { id: 'ray', label: '반직선 (우측 연장)', icon: 'move-up-right', pts: 2, defaultColor: '#38bdf8', desc: '시작점에서 우측으로 무한 연장' },
        { id: 'extended', label: '양방향 연장선', icon: 'maximize-2', pts: 2, defaultColor: '#38bdf8', desc: '좌·우 양방향 무한 연장 추세선' },
        { id: 'arrow', label: '화살표 지시선', icon: 'arrow-up-right', pts: 2, defaultColor: '#22d3ee', desc: '방향·목표 타점 화살표' },
        { id: 'hline', label: '수평 지지·저항선', icon: 'minus', pts: 1, defaultColor: '#38bdf8', desc: '전체 구간 수평 가격선' },
        { id: 'hray', label: '수평 반직선 (우측)', icon: 'arrow-right-from-line', pts: 1, defaultColor: '#10b981', desc: '클릭 지점부터 우측 연장 수평선' },
        { id: 'vline', label: '수직 시간 기준선', icon: 'separator-vertical', pts: 1, defaultColor: '#94a3b8', desc: '변곡점 날짜·시간 수직선' },
        { id: 'channel', label: '평행 채널 (3점)', icon: 'columns-3', pts: 3, defaultColor: '#06b6d4', desc: '기준선 2점 + 채널 폭 1점 클릭' }
      ]
    },
    {
      id: 'shapes_group',
      tools: [
        { id: 'rect', label: '사각형 매물대 박스', icon: 'square', pts: 2, defaultColor: '#06b6d4', desc: '지지·저항·오더블록 구간 박스' },
        { id: 'ellipse', label: '원 · 타원 강조', icon: 'circle', pts: 2, defaultColor: '#f59e0b', desc: '핵심 변곡점 원형 강조' },
        { id: 'triangle', label: '삼각형 수렴 패턴', icon: 'triangle', pts: 3, defaultColor: '#a855f7', desc: '3점 클릭 삼각수렴 구간 표시' },
        { id: 'brush', label: '자유 브러시 (펜)', icon: 'pencil', pts: -1, defaultColor: '#f472b6', desc: '마우스 드래그로 자유 곡선 그리기' }
      ]
    },
    {
      id: 'fib_wave_group',
      tools: [
        { id: 'fib', label: '피보나치 되돌림', icon: 'sliders-horizontal', pts: 2, defaultColor: '#f59e0b', desc: '0 ~ 100% 주요 되돌림 비율 및 구간' },
        { id: 'fibext', label: '추세 피보나치 확장 (3점)', icon: 'git-branch', pts: 3, defaultColor: '#a855f7', desc: 'A-B-C 3점 기준 목표 확장가 (1.618 등)' },
        { id: 'elliott5', label: '엘리엇 추진 5파 (0~5)', icon: 'activity', pts: 6, defaultColor: '#22d3ee', desc: '(0)→①→②→③→④→⑤ 6점 연속 클릭' },
        { id: 'elliott3', label: '엘리엇 조정 3파 (A-B-C)', icon: 'waypoints', pts: 4, defaultColor: '#fb7185', desc: '(0)→A→B→C 4점 연속 클릭' }
      ]
    },
    {
      id: 'measure_pos_group',
      tools: [
        { id: 'longpos', label: '롱(Long) 손익비 박스', icon: 'trending-up', pts: 1, defaultColor: '#10b981', desc: '진입 클릭 후 TP·SL 핸들 드래그 조절' },
        { id: 'shortpos', label: '숏(Short) 손익비 박스', icon: 'trending-down', pts: 1, defaultColor: '#f43f5e', desc: '진입 클릭 후 TP·SL 핸들 드래그 조절' },
        { id: 'ruler', label: '가격 · 봉수 · 기간 측정 자', icon: 'ruler', pts: 2, defaultColor: '#38bdf8', desc: '두 지점 간 변동률(%) · 봉 개수 · 기간 측정' },
        { id: 'text', label: '차트 텍스트 메모', icon: 'type', pts: 1, defaultColor: '#facc15', desc: '차트 위 원하는 위치에 전략 메모 기록' }
      ]
    }
  ];

  const PALETTE_COLORS = ['#06b6d4', '#facc15', '#10b981', '#f43f5e', '#a855f7', '#3b82f6', '#f97316', '#e2e8f0'];

  const TOOL_MAP = {};
  TOOL_GROUPS.forEach((g) => {
    g.tools.forEach((t) => {
      TOOL_MAP[t.id] = t;
    });
  });
  TOOL_MAP.eraser = { id: 'eraser', label: '지우개 (클릭 개별 삭제)', icon: 'eraser', pts: 0, desc: '삭제할 선·도형 클릭' };

  function uid() {
    return 'd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || '#06b6d4').replace('#', '');
    if (clean.length !== 6) return `rgba(6, 182, 212, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function distToRay(px, py, x1, y1, x2, y2, bothSides) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    if (!bothSides) t = Math.max(0, t);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  /**
   * Normalize / migrate legacy drawing structures ({ hlines, vlines, trendlines, fibs, positions })
   * into unified { objects: [...] } format without losing any previously saved user lines.
   */
  function normalizeDrawingStore(raw, candles) {
    if (!raw || typeof raw !== 'object') return { objects: [] };
    if (Array.isArray(raw.objects)) {
      return { objects: JSON.parse(JSON.stringify(raw.objects)) };
    }
    const objects = [];
    const fallbackT1 = candles && candles.length > 20 ? candles[candles.length - 20].time : Math.floor(Date.now() / 1000) - 86400 * 10;
    const fallbackT2 = candles && candles.length > 0 ? candles[candles.length - 1].time : Math.floor(Date.now() / 1000);

    if (Array.isArray(raw.hlines)) {
      raw.hlines.forEach((price) => {
        if (typeof price === 'number' && !isNaN(price)) {
          objects.push({ id: uid(), type: 'hline', color: '#38bdf8', width: 1.5, dash: false, points: [{ time: fallbackT2, price }] });
        }
      });
    }
    if (Array.isArray(raw.vlines)) {
      raw.vlines.forEach((time) => {
        if (time) {
          objects.push({ id: uid(), type: 'vline', color: '#94a3b8', width: 1.5, dash: true, points: [{ time, price: 0 }] });
        }
      });
    }
    if (Array.isArray(raw.trendlines)) {
      raw.trendlines.forEach((tl) => {
        if (tl && tl.p1 && tl.p2) {
          objects.push({ id: uid(), type: 'trendline', color: '#facc15', width: 2, dash: false, points: [{ ...tl.p1 }, { ...tl.p2 }] });
        }
      });
    }
    if (Array.isArray(raw.fibs)) {
      raw.fibs.forEach((fb) => {
        if (fb && typeof fb.p1 === 'number' && typeof fb.p2 === 'number') {
          objects.push({
            id: uid(),
            type: 'fib',
            color: '#f59e0b',
            width: 1.5,
            dash: false,
            points: [
              { time: fallbackT1, price: fb.p1 },
              { time: fallbackT2, price: fb.p2 }
            ]
          });
        }
      });
    }
    if (Array.isArray(raw.positions)) {
      raw.positions.forEach((pos) => {
        if (pos && typeof pos.entry === 'number') {
          objects.push({
            id: uid(),
            type: pos.side === 'short' ? 'shortpos' : 'longpos',
            color: pos.side === 'short' ? '#f43f5e' : '#10b981',
            width: 1.5,
            dash: false,
            points: [
              { time: fallbackT1, price: pos.entry },
              { time: fallbackT2, price: pos.tp || pos.entry * 1.05 },
              { time: fallbackT2, price: pos.sl || pos.entry * 0.975 }
            ]
          });
        }
      });
    }
    return { objects };
  }

  /**
   * Build Left Drawing Toolbar UI with Expandable Category Flyouts
   */
  function mountToolbar(toolbarEl, controller, opts = {}) {
    if (!toolbarEl) return;
    const activeGroupSel = {};
    TOOL_GROUPS.forEach((g) => {
      activeGroupSel[g.id] = g.tools[0].id;
    });

    let openGroupId = null;

    function closeAllFlyouts() {
      openGroupId = null;
      document.querySelectorAll('.qd-flyout-menu').forEach((el) => el.remove());
    }

    function render() {
      const st = controller.getState();
      // Keep activeGroupSel synced if activeTool belongs to a group
      TOOL_GROUPS.forEach((g) => {
        if (g.tools.some((t) => t.id === st.activeTool)) {
          activeGroupSel[g.id] = st.activeTool;
        }
      });

      let html = '';
      TOOL_GROUPS.forEach((g) => {
        const curToolId = activeGroupSel[g.id] || g.tools[0].id;
        const curTool = TOOL_MAP[curToolId] || g.tools[0];
        const isGroupActive = g.tools.some((t) => t.id === st.activeTool);
        const hasSub = g.tools.length > 1;
        html += `
          <div class="qd-group-wrap relative flex items-center justify-center" data-gid="${g.id}">
            <button type="button" class="qd-tool-btn ${isGroupActive ? 'active' : ''}" data-picktool="${curTool.id}" data-group="${g.id}" title="${curTool.label}${hasSub ? ' (우측 화살표/우클릭으로 하위 도구 열기)' : ''}">
              <i data-lucide="${curTool.icon}" class="w-4 h-4"></i>
              ${hasSub ? '<span class="qd-sub-caret"></span>' : ''}
            </button>
          </div>
        `;
      });

      html += `<div class="qd-divider"></div>`;

      html += `
        <button type="button" class="qd-tool-btn ${st.magnet ? 'active' : ''}" data-act="magnet" title="자석 스냅 (캔들 시가·고가·저가·종가 자동 흡착)">
          <i data-lucide="magnet" class="w-4 h-4"></i>
        </button>
        <button type="button" class="qd-tool-btn ${st.stayInDrawingMode ? 'active' : ''}" data-act="stay" title="연속 작도 모드 유지">
          <i data-lucide="pin" class="w-4 h-4"></i>
        </button>
        <button type="button" class="qd-tool-btn ${st.locked ? 'active' : ''}" data-act="lock" title="작도 위치 잠금">
          <i data-lucide="${st.locked ? 'lock' : 'unlock'}" class="w-4 h-4"></i>
        </button>
        <button type="button" class="qd-tool-btn ${st.hidden ? 'active' : ''}" data-act="hide" title="작도 일시 숨기기 / 표시">
          <i data-lucide="${st.hidden ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>
        </button>
        <button type="button" class="qd-tool-btn" data-act="undo" title="실행 취소 (Ctrl + Z)">
          <i data-lucide="undo-2" class="w-4 h-4"></i>
        </button>
      `;

      if (opts.showLogToggle) {
        html += `
          <button type="button" class="qd-tool-btn font-mono-num text-[10px] font-extrabold ${opts.isLogActive && opts.isLogActive() ? 'active' : ''}" data-act="log" title="로그(Log) 스케일 전환">
            LOG
          </button>
        `;
      }

      html += `
        <button type="button" class="qd-tool-btn ${st.activeTool === 'eraser' ? 'active text-rose-400' : ''}" data-act="eraser" title="지우개 (그려진 선·도형 클릭 개별 삭제 / 선택 도형 즉시 삭제)">
          <i data-lucide="eraser" class="w-4 h-4"></i>
        </button>
        <button type="button" class="qd-tool-btn hover:text-rose-400" data-act="clear" title="현재 차트 작도 전체 삭제">
          <i data-lucide="trash-2" class="w-4 h-4"></i>
        </button>
      `;

      toolbarEl.innerHTML = html;
      if (window.lucide) window.lucide.createIcons();

      toolbarEl.querySelectorAll('[data-picktool]').forEach((btn) => {
        const gid = btn.getAttribute('data-group');
        const tid = btn.getAttribute('data-picktool');
        const groupObj = TOOL_GROUPS.find((x) => x.id === gid);

        const openFlyout = (rect) => {
          closeAllFlyouts();
          if (!groupObj || groupObj.tools.length <= 1) return;
          openGroupId = gid;
          const menu = document.createElement('div');
          menu.className = 'qd-flyout-menu';
          const isHorizBar = toolbarEl.clientWidth > toolbarEl.clientHeight * 1.5;
          const menuW = Math.min(238, window.innerWidth - 16);
          menu.style.width = `${menuW}px`;
          if (isHorizBar) {
            const spaceBelow = window.innerHeight - rect.bottom;
            const topPos = spaceBelow >= 240 ? rect.bottom + 6 : Math.max(8, rect.top - 250);
            const leftPos = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.left));
            menu.style.top = `${topPos}px`;
            menu.style.left = `${leftPos}px`;
          } else {
            const maxTop = Math.max(12, window.innerHeight - 290);
            const leftPos = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.right + 8));
            menu.style.top = `${Math.min(maxTop, Math.max(8, rect.top))}px`;
            menu.style.left = `${leftPos}px`;
          }
          menu.innerHTML = groupObj.tools
            .map((t) => {
              const act = controller.getState().activeTool === t.id;
              return `
                <button type="button" class="qd-flyout-item ${act ? 'active' : ''}" data-flypick="${t.id}">
                  <i data-lucide="${t.icon}" class="w-4 h-4 shrink-0"></i>
                  <div class="text-left min-w-0">
                    <div class="text-xs font-extrabold leading-tight">${t.label}</div>
                    <div class="text-[10px] opacity-70 truncate">${t.desc}</div>
                  </div>
                </button>
              `;
            })
            .join('');
          document.body.appendChild(menu);
          if (window.lucide) window.lucide.createIcons();

          menu.querySelectorAll('[data-flypick]').forEach((item) => {
            item.addEventListener('mousedown', (ev) => ev.stopPropagation());
            item.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const chosen = item.getAttribute('data-flypick');
              activeGroupSel[gid] = chosen;
              closeAllFlyouts();
              controller.setTool(chosen);
            });
          });
        };

        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!groupObj || groupObj.tools.length <= 1) {
            closeAllFlyouts();
            controller.setTool(tid);
            return;
          }
          const wasOpen = openGroupId === gid;
          if (wasOpen) {
            closeAllFlyouts();
            return;
          }
          controller.setTool(tid);
          const freshBtn = toolbarEl.querySelector(`[data-group="${gid}"]`) || btn;
          openFlyout(freshBtn.getBoundingClientRect());
        });

        btn.addEventListener('contextmenu', (e) => {
          if (groupObj && groupObj.tools.length > 1) {
            e.preventDefault();
            e.stopPropagation();
            openFlyout(btn.getBoundingClientRect());
          }
        });
      });

      toolbarEl.querySelectorAll('[data-act]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          closeAllFlyouts();
          const act = btn.getAttribute('data-act');
          if (act === 'magnet') controller.toggleMagnet();
          else if (act === 'stay') controller.toggleStay();
          else if (act === 'lock') controller.toggleLock();
          else if (act === 'hide') controller.toggleHide();
          else if (act === 'undo') controller.undo();
          else if (act === 'eraser') controller.triggerEraser();
          else if (act === 'clear') controller.clearActive();
          else if (act === 'log' && opts.onToggleLog) {
            opts.onToggleLog();
            render();
          }
        });
      });
    }

    document.addEventListener('click', () => closeAllFlyouts());
    controller.onUiChange(render);
    render();
    return { refresh: render };
  }

  /**
   * Create a Shared Drawing Controller that manages 1 or more Chart Panes
   */
  function createController(options = {}) {
    const state = {
      activeTool: 'cursor',
      magnet: false,
      stayInDrawingMode: false,
      locked: false,
      hidden: false,
      strokeColor: '#06b6d4',
      strokeWidth: 2,
      strokeDash: false
    };

    const uiListeners = [];
    const attachments = new Set();

    function notifyUi() {
      uiListeners.forEach((fn) => {
        try { fn(state); } catch (e) {}
      });
      attachments.forEach((att) => att.requestDraw());
    }

    function handleGlobalDrawKey(key, ctrlOrMeta) {
      if (key === 'Escape') {
        let handled = false;
        attachments.forEach((att) => {
          if (att.cancelDraftOrSelection()) handled = true;
        });
        if (state.activeTool !== 'cursor') {
          state.activeTool = 'cursor';
          handled = true;
        }
        if (handled) notifyUi();
        return handled;
      }
      if (key === 'Delete' || key === 'Backspace') {
        let deleted = false;
        attachments.forEach((att) => {
          if (att.deleteSelected()) deleted = true;
        });
        return deleted;
      }
      if (ctrlOrMeta && String(key).toLowerCase() === 'z') {
        const activeAtt = getFocusedAttachment();
        if (activeAtt) activeAtt.undo();
        return true;
      }
      return false;
    }

    // Global keyboard shortcuts (ESC to cancel/cursor, Delete/Backspace to remove selected, Ctrl+Z undo)
    window.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;

      if (e.key === 'Delete' || e.key === 'Backspace' || e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z')) {
        const didHandle = handleGlobalDrawKey(e.key, Boolean(e.ctrlKey || e.metaKey));
        if (didHandle) e.preventDefault();
      }
    });

    // Receive forwarded Delete/Backspace/Escape/Ctrl+Z keys from parent CrytoPnL frame
    window.addEventListener('message', (e) => {
      if (e.data && e.data.type === 'CRYTOPNL_DRAW_KEY') {
        handleGlobalDrawKey(e.data.key, Boolean(e.data.ctrlKey));
      }
    });

    function getFocusedAttachment() {
      let withSelection = null;
      let active = null;
      attachments.forEach((att) => {
        if (!withSelection && att.hasSelection && att.hasSelection()) withSelection = att;
        if (!active && att.isActivePane && att.isActivePane()) active = att;
      });
      return withSelection || active || Array.from(attachments)[0] || null;
    }

    /**
     * Attach interactive HTML5 Canvas overlay to a single LightweightCharts pane
     */
    function attachPane(cfg) {
      const {
        containerEl,
        chart,
        series,
        getCandles,
        getStore,
        onSave,
        formatPrice,
        isLightMode,
        isActivePane = () => true,
        onToast
      } = cfg;

      if (!containerEl || !chart || !series) return null;
      if (getComputedStyle(containerEl).position === 'static') {
        containerEl.style.position = 'relative';
      }
      const outerEl = containerEl.parentElement && getComputedStyle(containerEl.parentElement).position !== 'static'
        ? containerEl.parentElement
        : containerEl;
      if (!outerEl.hasAttribute('tabindex')) {
        outerEl.setAttribute('tabindex', '-1');
        outerEl.style.outline = 'none';
      }

      const canvas = document.createElement('canvas');
      canvas.className = 'qd-overlay-canvas';
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:8;';
      containerEl.appendChild(canvas);

      // Mount Floating Selection Style Bar & Hint Pill on outerEl so LightweightCharts never swallows clicks
      const styleBar = document.createElement('div');
      styleBar.className = 'qd-floating-stylebar hidden';
      styleBar.style.display = 'none';
      ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach((evName) => {
        styleBar.addEventListener(evName, (ev) => ev.stopPropagation());
      });
      outerEl.appendChild(styleBar);

      const hintEl = document.createElement('div');
      hintEl.className = 'qd-hint-pill hidden';
      hintEl.style.display = 'none';
      outerEl.appendChild(hintEl);

      const undoStack = [];
      let selectedId = null;
      let draft = null; // In-progress object being created
      let cursorPt = null; // Current mouse { time, price, x, y }
      let dragState = null; // { mode: 'handle'|'move'|'brush', objId, handleIdx, startPt, origPoints }
      let rafId = null;

      function pushUndo() {
        const store = getStore();
        if (!store || !Array.isArray(store.objects)) return;
        undoStack.push(JSON.parse(JSON.stringify(store.objects)));
        if (undoStack.length > 35) undoStack.shift();
      }

      function saveNow(msg) {
        if (onSave) onSave(getStore());
        if (msg && onToast) onToast(msg);
      }

      function getAvgInterval(candles) {
        if (!candles || candles.length < 2) return 86400;
        const n = candles.length;
        const diffs = [];
        for (let i = Math.max(1, n - 10); i < n; i++) {
          const d = candles[i].time - candles[i - 1].time;
          if (d > 0) diffs.push(d);
        }
        return diffs.length > 0 ? Math.min(...diffs) : 86400;
      }

      function xyToPoint(x, y, skipMagnet = false) {
        const candles = getCandles() || [];
        const dt = getAvgInterval(candles);
        let price = series.coordinateToPrice(y);
        if (price === null || isNaN(price)) price = candles[candles.length - 1]?.close || 0;

        let time = null;
        const logical = chart.timeScale().coordinateToLogical(x);
        if (logical !== null && candles.length > 0) {
          const idx = Math.round(logical);
          if (idx >= 0 && idx < candles.length) {
            time = candles[idx].time;
            if (state.magnet && !skipMagnet) {
              const c = candles[idx];
              const candidates = [c.open, c.high, c.low, c.close];
              let best = c.close;
              let bestDist = Infinity;
              candidates.forEach((v) => {
                const cy = series.priceToCoordinate(v);
                if (cy !== null && Math.abs(cy - y) < bestDist) {
                  bestDist = Math.abs(cy - y);
                  best = v;
                }
              });
              price = best;
            }
          } else if (idx >= candles.length) {
            time = candles[candles.length - 1].time + (idx - (candles.length - 1)) * dt;
          } else {
            time = candles[0].time + idx * dt;
          }
        } else {
          const tDirect = chart.timeScale().coordinateToTime(x);
          time = typeof tDirect === 'number' ? tDirect : candles[candles.length - 1]?.time || Math.floor(Date.now() / 1000);
        }
        return { time, price };
      }

      function pointToXY(pt) {
        if (!pt) return null;
        const y = series.priceToCoordinate(pt.price);
        if (y === null || isNaN(y)) return null;

        let x = chart.timeScale().timeToCoordinate(pt.time);
        if (x === null) {
          const candles = getCandles() || [];
          if (candles.length > 0) {
            const dt = getAvgInterval(candles);
            const n = candles.length;
            let logical;
            if (pt.time > candles[n - 1].time) {
              logical = n - 1 + (pt.time - candles[n - 1].time) / dt;
            } else if (pt.time < candles[0].time) {
              logical = (pt.time - candles[0].time) / dt;
            } else {
              // Binary search nearest candle
              let lo = 0, hi = n - 1;
              while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (candles[mid].time < pt.time) lo = mid + 1;
                else hi = mid;
              }
              logical = lo;
            }
            x = chart.timeScale().logicalToCoordinate(logical);
          }
        }
        if (x === null || isNaN(x)) return null;
        return { x, y };
      }

      function getPriceAreaWidth() {
        try {
          const psWidth = series.priceScale && series.priceScale().width ? series.priceScale().width() : 64;
          return Math.max(40, canvas.clientWidth - (psWidth || 64));
        } catch (e) {
          return Math.max(40, canvas.clientWidth - 64);
        }
      }

      function updateHintPill() {
        if (!isActivePane() || state.activeTool === 'cursor') {
          hintEl.classList.add('hidden');
          hintEl.style.display = 'none';
          return;
        }
        const def = TOOL_MAP[state.activeTool];
        if (!def) {
          hintEl.classList.add('hidden');
          hintEl.style.display = 'none';
          return;
        }
        const curPts = draft ? draft.points.length : 0;
        let msg = `${def.label}: `;
        if (state.activeTool === 'eraser') msg = '지우개 모드: 삭제할 선이나 도형을 클릭하세요 (ESC 종료)';
        else if (def.pts === -1) msg += '마우스를 누른 채 드래그하여 그리세요 (ESC 취소)';
        else if (def.pts === 1) msg += '차트에서 원하는 위치를 클릭하세요';
        else msg += `${curPts + 1}번째 지점을 클릭하세요 (${curPts}/${def.pts}) · ESC 취소`;
        hintEl.textContent = msg;
        hintEl.classList.remove('hidden');
        hintEl.style.display = 'block';
      }

      function deleteSelectedObject() {
        if (!selectedId) return false;
        const store = getStore();
        if (!store || !Array.isArray(store.objects)) return false;
        const idx = store.objects.findIndex((o) => o.id === selectedId);
        if (idx < 0) {
          selectedId = null;
          updateFloatingStyleBar();
          return false;
        }
        pushUndo();
        store.objects.splice(idx, 1);
        selectedId = null;
        dragState = null;
        updateFloatingStyleBar();
        saveNow('선택한 작도가 삭제되었습니다 (Ctrl+Z 실행 취소)');
        requestDraw();
        return true;
      }

      function updateFloatingStyleBar() {
        const store = getStore();
        const obj = store && Array.isArray(store.objects) ? store.objects.find((o) => o.id === selectedId) : null;
        if (!obj || state.hidden) {
          styleBar.classList.add('hidden');
          styleBar.style.display = 'none';
          styleBar.innerHTML = '';
          return;
        }
        styleBar.classList.remove('hidden');
        styleBar.style.display = 'flex';
        styleBar.innerHTML = `
          <div class="flex items-center gap-1">
            ${PALETTE_COLORS.map(
              (c) => `<button type="button" data-scol="${c}" class="qd-color-dot ${obj.color === c ? 'ring-2 ring-white scale-110' : ''}" style="background:${c}"></button>`
            ).join('')}
          </div>
          <div class="qd-bar-sep"></div>
          <div class="flex items-center gap-0.5">
            ${[1.5, 2.5, 3.5]
              .map(
                (w, idx) =>
                  `<button type="button" data-swid="${w}" class="qd-mini-btn ${Math.abs((obj.width || 2) - w) < 0.4 ? 'active' : ''}">${idx + 1}px</button>`
              )
              .join('')}
          </div>
          <button type="button" data-sdash="1" class="qd-mini-btn ${obj.dash ? 'active' : ''}" title="점선 / 실선 전환">점선</button>
          ${obj.type === 'text' ? `<button type="button" data-sedit="1" class="qd-mini-btn" title="텍스트 내용 수정">수정</button>` : ''}
          <div class="qd-bar-sep"></div>
          <button type="button" data-sdel="1" class="qd-mini-btn text-rose-400 hover:text-rose-300 font-extrabold cursor-pointer" title="선택 작도 즉시 삭제 (Delete / 우클릭)">✕ 삭제</button>
        `;

        const bindBtn = (el, fn) => {
          if (!el) return;
          let lastFire = 0;
          const handler = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            const now = Date.now();
            if (now - lastFire < 180) return;
            lastFire = now;
            fn();
          };
          el.addEventListener('pointerdown', handler);
          el.addEventListener('mousedown', handler);
          el.addEventListener('click', handler);
          el.addEventListener('touchstart', handler, { passive: false });
        };

        styleBar.querySelectorAll('[data-scol]').forEach((b) => {
          bindBtn(b, () => {
            pushUndo();
            obj.color = b.getAttribute('data-scol');
            state.strokeColor = obj.color;
            saveNow();
            updateFloatingStyleBar();
            requestDraw();
          });
        });

        styleBar.querySelectorAll('[data-swid]').forEach((b) => {
          bindBtn(b, () => {
            pushUndo();
            obj.width = parseFloat(b.getAttribute('data-swid'));
            state.strokeWidth = obj.width;
            saveNow();
            updateFloatingStyleBar();
            requestDraw();
          });
        });

        bindBtn(styleBar.querySelector('[data-sdash]'), () => {
          pushUndo();
          obj.dash = !obj.dash;
          saveNow();
          updateFloatingStyleBar();
          requestDraw();
        });

        bindBtn(styleBar.querySelector('[data-sedit]'), () => {
          const nextTxt = window.prompt('차트 메모 내용을 입력하세요:', obj.text || '');
          if (nextTxt !== null && nextTxt.trim()) {
            pushUndo();
            obj.text = nextTxt.trim();
            saveNow();
            requestDraw();
          }
        });

        bindBtn(styleBar.querySelector('[data-sdel]'), () => {
          deleteSelectedObject();
        });
      }

      function getObjectScreenHandles(obj, plotW) {
        const coords = (obj.points || []).map(pointToXY);
        if (coords.some((c) => !c)) return [];
        if (obj.type === 'hline' && coords[0]) {
          return [{ x: Math.min(plotW - 30, Math.max(40, plotW * 0.5)), y: coords[0].y, idx: 0 }];
        }
        if (obj.type === 'vline' && coords[0]) {
          return [{ x: coords[0].x, y: Math.max(40, canvas.clientHeight * 0.5), idx: 0 }];
        }
        if ((obj.type === 'longpos' || obj.type === 'shortpos') && coords.length >= 3) {
          const x1 = coords[0].x;
          const x2 = Math.max(x1 + 50, coords[1].x);
          const midX = (x1 + x2) / 2;
          return [
            { x: x1, y: coords[0].y, idx: 0 }, // Entry left
            { x: midX, y: coords[1].y, idx: 1 }, // TP top/bottom
            { x: midX, y: coords[2].y, idx: 2 }, // SL bottom/top
            { x: x2, y: coords[0].y, idx: 3 } // Width right handle
          ];
        }
        return coords.map((c, idx) => ({ x: c.x, y: c.y, idx }));
      }

      function hitTest(mx, my, customTol) {
        if (state.hidden) return null;
        const store = getStore();
        const list = (store && store.objects) || [];
        const plotW = getPriceAreaWidth();
        const baseTol = customTol || 13;

        // 1. Check handles of currently selected object first
        if (selectedId && !state.locked) {
          const selObj = list.find((o) => o.id === selectedId);
          if (selObj) {
            const handles = getObjectScreenHandles(selObj, plotW);
            const handleTol = customTol ? Math.max(16, customTol) : 10;
            for (const h of handles) {
              if (Math.hypot(mx - h.x, my - h.y) <= handleTol) {
                return { mode: 'handle', obj: selObj, handleIdx: h.idx };
              }
            }
          }
        }

        // 2. Check object bodies in reverse draw order (topmost first)
        for (let i = list.length - 1; i >= 0; i--) {
          const obj = list[i];
          const pts = (obj.points || []).map(pointToXY);
          if (pts.some((p) => !p)) continue;

          const tol = baseTol;
          // Direct hit on any anchor vertex of the object
          for (let ap = 0; ap < pts.length; ap++) {
            if (Math.hypot(mx - pts[ap].x, my - pts[ap].y) <= tol) return { mode: 'move', obj };
          }
          if (obj.type === 'hline') {
            if (mx <= plotW && Math.abs(my - pts[0].y) <= tol + 3) return { mode: 'move', obj };
          } else if (obj.type === 'hray') {
            if (mx >= pts[0].x - tol && mx <= plotW && Math.abs(my - pts[0].y) <= tol + 3) return { mode: 'move', obj };
          } else if (obj.type === 'vline') {
            if (Math.abs(mx - pts[0].x) <= tol) return { mode: 'move', obj };
          } else if (obj.type === 'trendline' || obj.type === 'arrow' || obj.type === 'ruler') {
            if (pts.length >= 2 && distToSegment(mx, my, pts[0].x, pts[0].y, pts[1].x, pts[1].y) <= tol) return { mode: 'move', obj };
            if (obj.type === 'ruler' && pts.length >= 2) {
              const minX = Math.min(pts[0].x, pts[1].x), maxX = Math.max(pts[0].x, pts[1].x);
              const minY = Math.min(pts[0].y, pts[1].y), maxY = Math.max(pts[0].y, pts[1].y);
              if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) return { mode: 'move', obj };
            }
          } else if (obj.type === 'ray' || obj.type === 'extended') {
            if (pts.length >= 2 && distToRay(mx, my, pts[0].x, pts[0].y, pts[1].x, pts[1].y, obj.type === 'extended') <= tol) {
              return { mode: 'move', obj };
            }
          } else if (obj.type === 'channel' && pts.length >= 3) {
            const dy = pts[2].y - (pts[0].y + (pts[1].y - pts[0].y) * ((pts[2].x - pts[0].x) / ((pts[1].x - pts[0].x) || 1)));
            if (
              distToSegment(mx, my, pts[0].x, pts[0].y, pts[1].x, pts[1].y) <= tol ||
              distToSegment(mx, my, pts[0].x, pts[0].y + dy, pts[1].x, pts[1].y + dy) <= tol ||
              distToSegment(mx, my, pts[0].x, pts[0].y + dy / 2, pts[1].x, pts[1].y + dy / 2) <= tol
            ) {
              return { mode: 'move', obj };
            }
          } else if (obj.type === 'rect' && pts.length >= 2) {
            const minX = Math.min(pts[0].x, pts[1].x), maxX = Math.max(pts[0].x, pts[1].x);
            const minY = Math.min(pts[0].y, pts[1].y), maxY = Math.max(pts[0].y, pts[1].y);
            if (mx >= minX - tol && mx <= maxX + tol && my >= minY - tol && my <= maxY + tol) return { mode: 'move', obj };
          } else if (obj.type === 'ellipse' && pts.length >= 2) {
            const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
            const rx = Math.max(8, Math.abs(pts[1].x - pts[0].x) / 2), ry = Math.max(8, Math.abs(pts[1].y - pts[0].y) / 2);
            const norm = ((mx - cx) * (mx - cx)) / (rx * rx) + ((my - cy) * (my - cy)) / (ry * ry);
            if (norm <= 1.18) return { mode: 'move', obj };
          } else if ((obj.type === 'triangle' || obj.type === 'elliott5' || obj.type === 'elliott3' || obj.type === 'brush') && pts.length >= 2) {
            for (let k = 0; k < pts.length - 1; k++) {
              if (distToSegment(mx, my, pts[k].x, pts[k].y, pts[k + 1].x, pts[k + 1].y) <= tol + 2) return { mode: 'move', obj };
            }
            if (obj.type === 'triangle' && pts.length >= 3 && distToSegment(mx, my, pts[2].x, pts[2].y, pts[0].x, pts[0].y) <= tol) {
              return { mode: 'move', obj };
            }
          } else if ((obj.type === 'fib' || obj.type === 'fibext') && pts.length >= 2) {
            const xStart = Math.min(pts[0].x, pts[1].x);
            const maxX = obj.type === 'fib'
              ? Math.max(pts[0].x, pts[1].x, xStart + 120) + tol
              : Math.min(plotW, Math.max(pts[pts.length - 1].x + 160, pts[1].x + 100)) + tol;
            const minX = Math.min(...pts.map((p) => p.x)) - tol;
            const ys = pts.map((p) => p.y);
            if (obj.type === 'fibext' && obj.points && obj.points.length >= 3) {
              const extPr = obj.points[2].price + (obj.points[1].price - obj.points[0].price) * 2.618;
              const extY = series.priceToCoordinate(extPr);
              if (extY !== null && !isNaN(extY)) ys.push(extY);
            }
            const minY = Math.min(...ys) - 20, maxY = Math.max(...ys) + 20;
            if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) return { mode: 'move', obj };
          } else if ((obj.type === 'longpos' || obj.type === 'shortpos') && pts.length >= 3) {
            const x1 = pts[0].x, x2 = Math.max(x1 + 50, pts[1].x);
            const minY = Math.min(pts[0].y, pts[1].y, pts[2].y), maxY = Math.max(pts[0].y, pts[1].y, pts[2].y);
            if (mx >= x1 - tol && mx <= x2 + tol && my >= minY - tol && my <= maxY + tol) return { mode: 'move', obj };
          } else if (obj.type === 'text' && pts.length >= 1) {
            const w = Math.max(60, ((obj.text || '메모').length + 2) * 11);
            if (mx >= pts[0].x - 6 && mx <= pts[0].x + w && my >= pts[0].y - 26 && my <= pts[0].y + 8) return { mode: 'move', obj };
          }
        }
        return null;
      }

      function drawPillLabel(ctx, text, x, y, bgColor, textColor = '#ffffff', align = 'left') {
        ctx.save();
        ctx.font = '700 11px "JetBrains Mono", "Inter", sans-serif';
        const padX = 6;
        const tw = ctx.measureText(text).width;
        const bw = tw + padX * 2;
        const bh = 19;
        let rx = x;
        if (align === 'right') rx = x - bw;
        else if (align === 'center') rx = x - bw / 2;
        const ry = y - bh / 2;

        ctx.fillStyle = bgColor;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(rx, ry, bw, bh, 4);
        else ctx.rect(rx, ry, bw, bh);
        ctx.fill();

        ctx.fillStyle = textColor;
        ctx.textBaseline = 'middle';
        ctx.fillText(text, rx + padX, y + 0.5);
        ctx.restore();
      }

      function renderSingleObject(ctx, obj, plotW, plotH, isSelected, isDraft) {
        const rawPts = isDraft && cursorPt && obj.type !== 'brush' ? [...obj.points, cursorPt] : obj.points;
        if (!rawPts || rawPts.length === 0) return;
        const pts = rawPts.map(pointToXY);
        if (pts.some((p) => !p)) return;

        const col = obj.color || '#06b6d4';
        const lw = obj.width || 2;
        const fmtP = (v) => (formatPrice ? formatPrice(v) : Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 }));

        ctx.save();
        // Clip strictly to plot area so lines don't bleed over right price axis
        ctx.beginPath();
        ctx.rect(0, 0, plotW, plotH);
        ctx.clip();

        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.setLineDash(obj.dash ? [6, 4] : []);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const t = obj.type;

        if (t === 'hline') {
          ctx.beginPath();
          ctx.moveTo(0, pts[0].y);
          ctx.lineTo(plotW, pts[0].y);
          ctx.stroke();
          drawPillLabel(ctx, fmtP(rawPts[0].price), plotW - 6, pts[0].y - 11, hexToRgba(col, 0.9), '#07090e', 'right');
        } else if (t === 'hray') {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(plotW, pts[0].y);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, 3.5, 0, Math.PI * 2);
          ctx.fill();
          drawPillLabel(ctx, fmtP(rawPts[0].price), plotW - 6, pts[0].y - 11, hexToRgba(col, 0.9), '#07090e', 'right');
        } else if (t === 'vline') {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, 0);
          ctx.lineTo(pts[0].x, plotH);
          ctx.stroke();
          const dtStr = new Date(rawPts[0].time * 1000).toISOString().slice(0, 10);
          drawPillLabel(ctx, dtStr, pts[0].x, 16, hexToRgba(col, 0.85), '#07090e', 'center');
        } else if ((t === 'trendline' || t === 'ray' || t === 'extended' || t === 'arrow') && pts.length >= 2) {
          let x1 = pts[0].x, y1 = pts[0].y, x2 = pts[1].x, y2 = pts[1].y;
          const dx = x2 - x1, dy = y2 - y1;
          if ((t === 'ray' || t === 'extended') && (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1)) {
            const scaleFwd = 4000 / Math.max(1, Math.hypot(dx, dy));
            x2 = pts[0].x + dx * scaleFwd;
            y2 = pts[0].y + dy * scaleFwd;
            if (t === 'extended') {
              x1 = pts[0].x - dx * scaleFwd;
              y1 = pts[0].y - dy * scaleFwd;
            }
          }
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          if (t === 'arrow') {
            const ang = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x);
            const head = 11;
            ctx.setLineDash([]);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(pts[1].x, pts[1].y);
            ctx.lineTo(pts[1].x - head * Math.cos(ang - Math.PI / 6), pts[1].y - head * Math.sin(ang - Math.PI / 6));
            ctx.lineTo(pts[1].x - head * Math.cos(ang + Math.PI / 6), pts[1].y - head * Math.sin(ang + Math.PI / 6));
            ctx.closePath();
            ctx.fill();
          }
        } else if (t === 'channel' && pts.length >= 2) {
          const p0 = pts[0], p1 = pts[1];
          let dy = -45;
          if (pts.length >= 3) {
            const baseAtP2 = p0.y + (p1.y - p0.y) * ((pts[2].x - p0.x) / ((p1.x - p0.x) || 1));
            dy = pts[2].y - baseAtP2;
          }
          ctx.fillStyle = hexToRgba(col, 0.11);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p1.x, p1.y + dy);
          ctx.lineTo(p0.x, p0.y + dy);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.moveTo(p0.x, p0.y + dy);
          ctx.lineTo(p1.x, p1.y + dy);
          ctx.stroke();

          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y + dy / 2);
          ctx.lineTo(p1.x, p1.y + dy / 2);
          ctx.stroke();
        } else if (t === 'rect' && pts.length >= 2) {
          const rx = Math.min(pts[0].x, pts[1].x);
          const ry = Math.min(pts[0].y, pts[1].y);
          const rw = Math.abs(pts[1].x - pts[0].x);
          const rh = Math.abs(pts[1].y - pts[0].y);
          ctx.fillStyle = hexToRgba(col, 0.14);
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeRect(rx, ry, rw, rh);
        } else if (t === 'ellipse' && pts.length >= 2) {
          const cx = (pts[0].x + pts[1].x) / 2;
          const cy = (pts[0].y + pts[1].y) / 2;
          const rx = Math.max(4, Math.abs(pts[1].x - pts[0].x) / 2);
          const ry = Math.max(4, Math.abs(pts[1].y - pts[0].y) / 2);
          ctx.fillStyle = hexToRgba(col, 0.13);
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (t === 'triangle' && pts.length >= 2) {
          ctx.fillStyle = hexToRgba(col, 0.13);
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          if (pts.length >= 3) {
            ctx.lineTo(pts[2].x, pts[2].y);
            ctx.closePath();
            ctx.fill();
          }
          ctx.stroke();
        } else if (t === 'brush' && pts.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
        } else if (t === 'fib' && pts.length >= 2) {
          const pA = rawPts[0].price;
          const pB = rawPts[1].price;
          const xStart = Math.min(pts[0].x, pts[1].x);
          const xEnd = Math.max(pts[0].x, pts[1].x, xStart + 120);
          const levels = [
            { r: 0, c: '#94a3b8' },
            { r: 0.236, c: '#38bdf8' },
            { r: 0.382, c: '#10b981' },
            { r: 0.5, c: '#facc15' },
            { r: 0.618, c: '#f97316' },
            { r: 0.786, c: '#fb7185' },
            { r: 1, c: '#94a3b8' }
          ];
          const ys = levels.map((lv) => {
            const pr = pB + (pA - pB) * lv.r;
            return { ...lv, pr, y: series.priceToCoordinate(pr) };
          });

          for (let i = 0; i < ys.length - 1; i++) {
            if (ys[i].y !== null && ys[i + 1].y !== null) {
              ctx.fillStyle = hexToRgba(ys[i + 1].c, 0.08);
              ctx.fillRect(xStart, Math.min(ys[i].y, ys[i + 1].y), xEnd - xStart, Math.abs(ys[i + 1].y - ys[i].y));
            }
          }
          // Anchor diagonal dashed guide
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = hexToRgba(col, 0.6);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.font = '700 10.5px "JetBrains Mono", sans-serif';
          ys.forEach((lv) => {
            if (lv.y === null) return;
            ctx.strokeStyle = lv.c;
            ctx.lineWidth = lv.r === 0.618 || lv.r === 0.5 ? 1.7 : 1.1;
            ctx.beginPath();
            ctx.moveTo(xStart, lv.y);
            ctx.lineTo(xEnd, lv.y);
            ctx.stroke();
            ctx.fillStyle = lv.c;
            ctx.fillText(`${(lv.r * 100).toFixed(1)}% (${fmtP(lv.pr)})`, xStart + 6, lv.y - 4);
          });
        } else if (t === 'fibext' && pts.length >= 2) {
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          if (pts.length >= 3) ctx.lineTo(pts[2].x, pts[2].y);
          ctx.stroke();

          if (pts.length >= 3) {
            const pA = rawPts[0].price, pB = rawPts[1].price, pC = rawPts[2].price;
            const move = pB - pA;
            const xStart = pts[2].x;
            const xEnd = Math.min(plotW - 4, Math.max(pts[2].x + 160, pts[1].x + 100));
            const extLv = [
              { r: 0.618, c: '#38bdf8' },
              { r: 1.0, c: '#10b981' },
              { r: 1.272, c: '#facc15' },
              { r: 1.618, c: '#f97316' },
              { r: 2.618, c: '#a855f7' }
            ];
            ctx.setLineDash([]);
            ctx.font = '700 10.5px "JetBrains Mono", sans-serif';
            extLv.forEach((lv) => {
              const pr = pC + move * lv.r;
              const ly = series.priceToCoordinate(pr);
              if (ly === null) return;
              ctx.strokeStyle = lv.c;
              ctx.lineWidth = lv.r === 1.618 ? 1.8 : 1.2;
              ctx.beginPath();
              ctx.moveTo(xStart, ly);
              ctx.lineTo(xEnd, ly);
              ctx.stroke();
              ctx.fillStyle = lv.c;
              ctx.fillText(`Ext ${lv.r} (${fmtP(pr)})`, xStart + 6, ly - 4);
            });
          }
        } else if ((t === 'elliott5' || t === 'elliott3') && pts.length >= 1) {
          const labels = t === 'elliott5' ? ['(0)', '①', '②', '③', '④', '⑤'] : ['(0)', 'A', 'B', 'C'];
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();

          pts.forEach((p, idx) => {
            const isPeak = idx > 0 ? p.y < pts[idx - 1].y : true;
            const ly = p.y + (isPeak ? -14 : 15);
            drawPillLabel(ctx, labels[idx] || String(idx), p.x, ly, hexToRgba(col, 0.92), '#07090e', 'center');
          });
        } else if ((t === 'longpos' || t === 'shortpos') && pts.length >= 3) {
          const isLong = t === 'longpos';
          const x1 = pts[0].x;
          const x2 = Math.max(x1 + 80, pts[1].x);
          const yEntry = pts[0].y;
          const yTp = pts[1].y;
          const ySl = pts[2].y;

          // Profit Zone (Green)
          ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
          ctx.fillRect(x1, Math.min(yEntry, yTp), x2 - x1, Math.abs(yTp - yEntry));
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([]);
          ctx.strokeRect(x1, Math.min(yEntry, yTp), x2 - x1, Math.abs(yTp - yEntry));

          // Stop-Loss Zone (Red)
          ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
          ctx.fillRect(x1, Math.min(yEntry, ySl), x2 - x1, Math.abs(ySl - yEntry));
          ctx.strokeStyle = '#f43f5e';
          ctx.strokeRect(x1, Math.min(yEntry, ySl), x2 - x1, Math.abs(ySl - yEntry));

          // Entry Line
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x1, yEntry);
          ctx.lineTo(x2, yEntry);
          ctx.stroke();

          const pEntry = rawPts[0].price;
          const pTp = rawPts[1].price;
          const pSl = rawPts[2].price;
          const reward = Math.abs(pTp - pEntry);
          const risk = Math.max(1e-9, Math.abs(pEntry - pSl));
          const rr = (reward / risk).toFixed(2);
          const tpPct = (((pTp - pEntry) / pEntry) * 100).toFixed(2);
          const slPct = (((pSl - pEntry) / pEntry) * 100).toFixed(2);

          const midX = (x1 + x2) / 2;
          drawPillLabel(ctx, `익절 ${fmtP(pTp)} (${tpPct >= 0 ? '+' : ''}${tpPct}%)`, midX, yTp + (isLong ? -11 : 11), 'rgba(16,185,129,0.92)', '#07090e', 'center');
          drawPillLabel(ctx, `${isLong ? 'LONG' : 'SHORT'} ${fmtP(pEntry)} · 손익비 1 : ${rr}`, midX, yEntry, 'rgba(15,23,42,0.92)', '#facc15', 'center');
          drawPillLabel(ctx, `손절 ${fmtP(pSl)} (${slPct >= 0 ? '+' : ''}${slPct}%)`, midX, ySl + (isLong ? 11 : -11), 'rgba(244,63,94,0.92)', '#ffffff', 'center');
        } else if (t === 'ruler' && pts.length >= 2) {
          const rx = Math.min(pts[0].x, pts[1].x);
          const ry = Math.min(pts[0].y, pts[1].y);
          const rw = Math.abs(pts[1].x - pts[0].x);
          const rh = Math.abs(pts[1].y - pts[0].y);
          const p1 = rawPts[0].price, p2 = rawPts[1].price;
          const diff = p2 - p1;
          const pct = p1 !== 0 ? (diff / p1) * 100 : 0;
          const isUp = diff >= 0;
          const rCol = isUp ? '#10b981' : '#f43f5e';

          ctx.fillStyle = isUp ? 'rgba(16,185,129,0.15)' : 'rgba(244,63,94,0.15)';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeStyle = rCol;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(rx, ry, rw, rh);

          // Cross arrows inside ruler
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(rx + rw / 2, pts[0].y);
          ctx.lineTo(rx + rw / 2, pts[1].y);
          ctx.moveTo(pts[0].x, ry + rh / 2);
          ctx.lineTo(pts[1].x, ry + rh / 2);
          ctx.stroke();

          const candles = getCandles() || [];
          const dt = getAvgInterval(candles);
          const secDiff = Math.abs(rawPts[1].time - rawPts[0].time);
          const bars = Math.round(secDiff / Math.max(1, dt));
          const days = (secDiff / 86400).toFixed(1);
          const label = `${diff >= 0 ? '+' : ''}${pct.toFixed(2)}% (${diff >= 0 ? '+' : '-'}${fmtP(Math.abs(diff))}) · ${bars}봉 (${days}일)`;
          drawPillLabel(ctx, label, rx + rw / 2, ry - 13 < 14 ? ry + rh + 14 : ry - 13, isUp ? '#059669' : '#e11d48', '#ffffff', 'center');
        } else if (t === 'text' && pts.length >= 1) {
          const txt = obj.text || '전략 메모';
          drawPillLabel(ctx, `📝 ${txt}`, pts[0].x, pts[0].y - 10, hexToRgba(col, 0.92), '#07090e', 'left');
        }

        // Draw white/cyan anchor handles when selected
        if (isSelected && !state.locked) {
          ctx.setLineDash([]);
          const handles = getObjectScreenHandles(obj, plotW);
          handles.forEach((h) => {
            ctx.fillStyle = isLightMode && isLightMode() ? '#ffffff' : '#0b0f19';
            ctx.strokeStyle = col;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(h.x, h.y, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
        }

        ctx.restore();
      }

      function drawAll() {
        rafId = null;
        const dpr = window.devicePixelRatio || 1;
        const w = containerEl.clientWidth;
        const h = containerEl.clientHeight;
        if (w <= 0 || h <= 0) return;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        updateHintPill();
        if (state.hidden) return;

        const plotW = getPriceAreaWidth();
        const plotH = Math.max(30, h - 26);
        const store = getStore();
        const list = (store && store.objects) || [];

        list.forEach((obj) => {
          renderSingleObject(ctx, obj, plotW, plotH, obj.id === selectedId, false);
        });

        if (draft) {
          renderSingleObject(ctx, draft, plotW, plotH, true, true);
        }
      }

      function requestDraw() {
        if (!rafId) rafId = requestAnimationFrame(drawAll);
      }

      function getLocalMouse(e) {
        const rect = containerEl.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }

      let draftDownXY = null;
      let lastTouchTs = 0;

      // Mouse Interaction (Capture phase on outerEl so our handler runs BEFORE Lightweight Charts!)
      function onMouseDown(e) {
        if (!e._fromTouch && Date.now() - lastTouchTs < 450) return;
        if (e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('.qd-floating-stylebar')) return;

        const { x, y } = getLocalMouse(e);
        if (x < 0 || y < 0 || x > containerEl.clientWidth || y > containerEl.clientHeight) return;
        try { outerEl.focus({ preventScroll: true }); } catch (err) {}
        const plotW = getPriceAreaWidth();
        if (x > plotW || y > containerEl.clientHeight - 24) return; // Allow native axis scale dragging!

        const hitTol = e._touchTol || undefined;
        const pt = xyToPoint(x, y);
        cursorPt = pt;

        // 0. Eraser Mode: Click any drawn object to delete it immediately
        if (state.activeTool === 'eraser') {
          const hit = hitTest(x, y, hitTol);
          if (hit) {
            e.stopPropagation();
            e.preventDefault();
            const store = getStore();
            const idx = store && Array.isArray(store.objects) ? store.objects.findIndex((o) => o.id === hit.obj.id) : -1;
            if (idx >= 0) {
              pushUndo();
              store.objects.splice(idx, 1);
              if (selectedId === hit.obj.id) selectedId = null;
              updateFloatingStyleBar();
              saveNow('작도가 삭제되었습니다 (Ctrl+Z 실행 취소)');
              requestDraw();
            }
          }
          return;
        }

        // 1. Cursor Mode: Hit-test handles / objects for selection & dragging
        if (state.activeTool === 'cursor') {
          const hit = hitTest(x, y, hitTol);
          if (hit) {
            e.stopPropagation();
            e.preventDefault();
            selectedId = hit.obj.id;
            updateFloatingStyleBar();
            if (!state.locked) {
              const storeSnap = JSON.parse(JSON.stringify((getStore() && getStore().objects) || []));
              dragState = {
                mode: hit.mode,
                obj: hit.obj,
                handleIdx: hit.handleIdx,
                startPt: pt,
                startXY: { x, y },
                origPoints: JSON.parse(JSON.stringify(hit.obj.points)),
                origStoreSnap: storeSnap,
                moved: false
              };
            }
            requestDraw();
          } else if (selectedId) {
            selectedId = null;
            updateFloatingStyleBar();
            requestDraw();
          }
          return;
        }

        // 2. Active Drawing Tool Mode
        e.stopPropagation();
        e.preventDefault();

        const toolDef = TOOL_MAP[state.activeTool];
        if (!toolDef) return;
        const store = getStore();
        if (!store.objects) store.objects = [];
        const defCol = toolDef.defaultColor || state.strokeColor;

        // Freehand Brush
        if (toolDef.id === 'brush') {
          pushUndo();
          const brushObj = { id: uid(), type: 'brush', color: defCol, width: 2.2, dash: false, points: [pt] };
          store.objects.push(brushObj);
          selectedId = brushObj.id;
          dragState = { mode: 'brush', obj: brushObj };
          requestDraw();
          return;
        }

        // 1-Click Tools: hline, hray, vline, longpos, shortpos, text
        if (toolDef.pts === 1) {
          if (toolDef.id === 'text') {
            const memo = window.prompt('차트에 표시할 메모를 입력하세요:', '매수 근거 / 주요 변곡점');
            if (!memo || !memo.trim()) return;
            pushUndo();
            const tObj = { id: uid(), type: 'text', color: defCol, width: 2, dash: false, text: memo.trim(), points: [pt] };
            store.objects.push(tObj);
            selectedId = tObj.id;
          } else if (toolDef.id === 'longpos' || toolDef.id === 'shortpos') {
            const candles = getCandles() || [];
            const dt = getAvgInterval(candles);
            const isLong = toolDef.id === 'longpos';
            const endTime = pt.time + dt * 18;
            pushUndo();
            const pObj = {
              id: uid(),
              type: toolDef.id,
              color: defCol,
              width: 2,
              dash: false,
              points: [
                { time: pt.time, price: pt.price }, // Entry
                { time: endTime, price: isLong ? pt.price * 1.05 : pt.price * 0.95 }, // TP
                { time: endTime, price: isLong ? pt.price * 0.975 : pt.price * 1.025 } // SL
              ]
            };
            store.objects.push(pObj);
            selectedId = pObj.id;
          } else {
            pushUndo();
            const sObj = { id: uid(), type: toolDef.id, color: defCol, width: 1.8, dash: toolDef.id === 'vline', points: [pt] };
            store.objects.push(sObj);
            selectedId = sObj.id;
          }

          saveNow(`${toolDef.label} 추가됨`);
          if (!state.stayInDrawingMode) {
            state.activeTool = 'cursor';
            notifyUi();
          }
          updateFloatingStyleBar();
          requestDraw();
          return;
        }

        // Multi-Point Tools (2-point, 3-point, 4-point, 6-point)
        if (!draft || draft.type !== toolDef.id) {
          draft = { id: uid(), type: toolDef.id, color: defCol, width: 2, dash: false, points: [pt] };
          draftDownXY = { x, y };
        } else {
          draft.points.push(pt);
          draftDownXY = null;
        }

        if (draft.points.length >= toolDef.pts) {
          pushUndo();
          store.objects.push(draft);
          selectedId = draft.id;
          draft = null;
          draftDownXY = null;
          saveNow(`${toolDef.label} 작도 완료`);
          if (!state.stayInDrawingMode) {
            state.activeTool = 'cursor';
            notifyUi();
          }
          updateFloatingStyleBar();
        }
        requestDraw();
      }

      function onMouseMove(e) {
        if (!e._fromTouch && Date.now() - lastTouchTs < 450) return;
        const { x, y } = getLocalMouse(e);
        if (!dragState && (x < 0 || y < 0 || x > containerEl.clientWidth || y > containerEl.clientHeight)) return;
        cursorPt = xyToPoint(x, y, dragState && dragState.mode === 'move');

        if (dragState) {
          e.stopPropagation();
          e.preventDefault();
          if (dragState.mode !== 'brush' && !dragState.moved) {
            if (Math.hypot(x - dragState.startXY.x, y - dragState.startXY.y) < 2.5) return;
            dragState.moved = true;
            if (dragState.origStoreSnap) {
              undoStack.push(dragState.origStoreSnap);
              if (undoStack.length > 35) undoStack.shift();
              dragState.origStoreSnap = null;
            }
          }
          if (dragState.mode === 'brush') {
            dragState.obj.points.push(cursorPt);
          } else if (dragState.mode === 'handle') {
            const obj = dragState.obj;
            if ((obj.type === 'longpos' || obj.type === 'shortpos') && dragState.handleIdx === 3) {
              obj.points[1].time = cursorPt.time;
              obj.points[2].time = cursorPt.time;
            } else if ((obj.type === 'longpos' || obj.type === 'shortpos') && (dragState.handleIdx === 1 || dragState.handleIdx === 2)) {
              obj.points[dragState.handleIdx].price = cursorPt.price;
            } else if (obj.points[dragState.handleIdx]) {
              obj.points[dragState.handleIdx] = { ...cursorPt };
            }
          } else if (dragState.mode === 'move') {
            const dx = x - dragState.startXY.x;
            const dy = y - dragState.startXY.y;
            const moved = dragState.origPoints.map((op) => {
              const oxy = pointToXY(op);
              if (!oxy) return op;
              return xyToPoint(oxy.x + dx, oxy.y + dy, true);
            });
            dragState.obj.points = moved;
          }
          requestDraw();
          return;
        }

        if (draft) {
          requestDraw();
          containerEl.style.cursor = 'crosshair';
        } else if (state.activeTool === 'eraser') {
          const hit = hitTest(x, y);
          containerEl.style.cursor = hit ? 'pointer' : 'not-allowed';
        } else if (state.activeTool !== 'cursor') {
          containerEl.style.cursor = 'crosshair';
        } else {
          const hit = hitTest(x, y);
          containerEl.style.cursor = hit ? (hit.mode === 'handle' ? 'nwse-resize' : 'move') : '';
        }
      }

      function onMouseUp(e) {
        if (e && !e._fromTouch && Date.now() - lastTouchTs < 450) return;
        if (dragState) {
          const finishBrush = dragState.mode === 'brush';
          const didMove = Boolean(dragState.moved);
          dragState = null;
          if (finishBrush || didMove) {
            saveNow(finishBrush ? '브러시 작도 저장됨' : undefined);
          }
          if (finishBrush && !state.stayInDrawingMode) {
            state.activeTool = 'cursor';
            notifyUi();
          }
          updateFloatingStyleBar();
          requestDraw();
          return;
        }

        // Support Click-Drag-Release for 2-point tools (e.g. drag a box, trendline, fib, ruler in one motion!)
        if (draft && draftDownXY && e) {
          const toolDef = TOOL_MAP[draft.type];
          const { x, y } = getLocalMouse(e);
          if (toolDef && toolDef.pts === 2 && draft.points.length === 1 && Math.hypot(x - draftDownXY.x, y - draftDownXY.y) >= 14) {
            const pt2 = xyToPoint(x, y);
            draft.points.push(pt2);
            const store = getStore();
            if (!store.objects) store.objects = [];
            pushUndo();
            store.objects.push(draft);
            selectedId = draft.id;
            draft = null;
            draftDownXY = null;
            saveNow(`${toolDef.label} 작도 완료`);
            if (!state.stayInDrawingMode) {
              state.activeTool = 'cursor';
              notifyUi();
            }
            updateFloatingStyleBar();
            requestDraw();
            return;
          }
          draftDownXY = null;
        }
      }

      function onDblClick(e) {
        const { x, y } = getLocalMouse(e);
        const hit = hitTest(x, y);
        if (hit && hit.obj.type === 'text') {
          e.stopPropagation();
          const nextTxt = window.prompt('차트 메모 수정:', hit.obj.text || '');
          if (nextTxt !== null && nextTxt.trim()) {
            pushUndo();
            hit.obj.text = nextTxt.trim();
            saveNow('메모 수정됨');
            requestDraw();
          }
        }
      }

      function onContextMenu(e) {
        const { x, y } = getLocalMouse(e);
        if (x < 0 || y < 0 || x > containerEl.clientWidth || y > containerEl.clientHeight) return;
        if (draft) {
          e.preventDefault();
          e.stopPropagation();
          draft = null;
          requestDraw();
          return;
        }
        const hit = hitTest(x, y);
        if (hit) {
          e.preventDefault();
          e.stopPropagation();
          const store = getStore();
          const idx = store && Array.isArray(store.objects) ? store.objects.findIndex((o) => o.id === hit.obj.id) : -1;
          if (idx >= 0) {
            pushUndo();
            store.objects.splice(idx, 1);
            if (selectedId === hit.obj.id) selectedId = null;
            updateFloatingStyleBar();
            saveNow('우클릭: 작도가 삭제되었습니다 (Ctrl+Z 실행 취소)');
            requestDraw();
          }
        }
      }

      function makeSynthTouchEvent(touch, origEvent) {
        return {
          _fromTouch: true,
          _touchTol: 22,
          button: 0,
          clientX: touch.clientX,
          clientY: touch.clientY,
          target: origEvent.target,
          preventDefault() {
            if (origEvent.cancelable) origEvent.preventDefault();
          },
          stopPropagation() {
            origEvent.stopPropagation();
          }
        };
      }

      let tapCandidate = null;
      let touchPanAssist = null;

      function onTouchStart(e) {
        lastTouchTs = Date.now();
        if (!e.touches || e.touches.length !== 1) {
          // Allow native 2-finger pinch-zoom on Lightweight Charts!
          if (dragState) dragState = null;
          tapCandidate = null;
          touchPanAssist = null;
          return;
        }
        if (e.target && e.target.closest && (e.target.closest('.qd-floating-stylebar') || e.target.closest('.qd-reset-view-btn'))) return;
        const t = e.touches[0];
        const rect = containerEl.getBoundingClientRect();
        const x = t.clientX - rect.left;
        const y = t.clientY - rect.top;
        if (x < 0 || y < 0 || x > containerEl.clientWidth || y > containerEl.clientHeight) return;
        const plotW = getPriceAreaWidth();
        if (x > plotW || y > containerEl.clientHeight - 24) return;

        if (state.activeTool === 'cursor') {
          const hit = hitTest(x, y, 20);
          // ONLY intercept 1-finger drag if touching an ALREADY-SELECTED object (and not locked).
          // Otherwise let Lightweight Charts receive touchstart natively so 1-finger swipes ALWAYS pan the chart!
          if (selectedId && !state.locked && hit && hit.obj.id === selectedId) {
            tapCandidate = null;
            touchPanAssist = null;
            onMouseDown(makeSynthTouchEvent(t, e));
            return;
          }

          tapCandidate = {
            hit,
            startX: t.clientX,
            startY: t.clientY,
            startTs: Date.now(),
            moved: false
          };

          const startRange = chart.timeScale().getVisibleLogicalRange();
          touchPanAssist = startRange
            ? {
                startX: t.clientX,
                startY: t.clientY,
                startTs: Date.now(),
                startRange: { from: startRange.from, to: startRange.to },
                nativeClaimed: false,
                assistActive: false
              }
            : null;
          return;
        }

        // Active drawing tool or Eraser: capture touch for drawing/erasing
        tapCandidate = null;
        touchPanAssist = null;
        onMouseDown(makeSynthTouchEvent(t, e));
      }

      function onTouchMove(e) {
        if (!e.touches || e.touches.length !== 1) {
          tapCandidate = null;
          touchPanAssist = null;
          return;
        }
        const t = e.touches[0];

        if (tapCandidate) {
          if (Math.hypot(t.clientX - tapCandidate.startX, t.clientY - tapCandidate.startY) > 9) {
            tapCandidate.moved = true;
          }
        }

        // Pan Assist: if user rested thumb >= 230ms before sliding (where Lightweight Charts' 240ms long-press
        // timer blocks native panning), seamlessly pan visibleLogicalRange 1:1 with finger movement!
        if (touchPanAssist && state.activeTool === 'cursor' && !dragState) {
          const dx = t.clientX - touchPanAssist.startX;
          const dy = t.clientY - touchPanAssist.startY;
          const absDist = Math.abs(dx) + Math.abs(dy);
          const elapsed = Date.now() - touchPanAssist.startTs;

          if (!touchPanAssist.nativeClaimed && !touchPanAssist.assistActive) {
            if (absDist >= 6 && elapsed < 225) {
              // Native Lightweight Charts kinetic panner claimed this swipe in time!
              touchPanAssist.nativeClaimed = true;
            } else if (elapsed >= 225 && Math.abs(dx) >= 10 && Math.abs(dx) >= Math.abs(dy) * 0.7) {
              touchPanAssist.assistActive = true;
            }
          }

          if (touchPanAssist.assistActive) {
            const plotW = Math.max(80, getPriceAreaWidth());
            const span = touchPanAssist.startRange.to - touchPanAssist.startRange.from;
            if (span > 1) {
              const deltaBars = (dx / plotW) * span;
              try {
                chart.timeScale().setVisibleLogicalRange({
                  from: touchPanAssist.startRange.from - deltaBars,
                  to: touchPanAssist.startRange.to - deltaBars
                });
              } catch (err) {}
              if (e.cancelable) e.preventDefault();
            }
            return;
          }
        }

        if (!dragState && !draft && state.activeTool === 'cursor') return;
        lastTouchTs = Date.now();
        onMouseMove(makeSynthTouchEvent(t, e));
      }

      function onTouchEnd(e) {
        touchPanAssist = null;
        if (tapCandidate && state.activeTool === 'cursor' && !dragState) {
          const cand = tapCandidate;
          tapCandidate = null;
          if (!cand.moved && Date.now() - cand.startTs < 340) {
            if (cand.hit) {
              selectedId = cand.hit.obj.id;
              updateFloatingStyleBar();
              requestDraw();
            } else if (selectedId) {
              selectedId = null;
              updateFloatingStyleBar();
              requestDraw();
            }
          }
          return;
        }
        tapCandidate = null;
        if (!dragState && !draft) return;
        lastTouchTs = Date.now();
        const t = (e.changedTouches && e.changedTouches[0]) || null;
        if (t) onMouseUp(makeSynthTouchEvent(t, e));
        else onMouseUp({ _fromTouch: true });
      }

      outerEl.addEventListener('mousedown', onMouseDown, true);
      window.addEventListener('mousemove', onMouseMove, true);
      outerEl.addEventListener('contextmenu', onContextMenu, true);
      window.addEventListener('mouseup', onMouseUp);
      outerEl.addEventListener('dblclick', onDblClick, true);
      outerEl.addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
      window.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
      window.addEventListener('touchend', onTouchEnd, { capture: false, passive: false });

      // Re-draw synchronously whenever Lightweight Charts pans, zooms, or resizes
      chart.timeScale().subscribeVisibleLogicalRangeChange(requestDraw);
      chart.subscribeCrosshairMove(requestDraw);
      const ro = new ResizeObserver(requestDraw);
      ro.observe(containerEl);

      const api = {
        requestDraw,
        isActivePane,
        hasSelection: () => Boolean(selectedId),
        cancelDraftOrSelection() {
          if (draft) {
            draft = null;
            requestDraw();
            return true;
          }
          if (selectedId) {
            selectedId = null;
            updateFloatingStyleBar();
            requestDraw();
            return true;
          }
          return false;
        },
        deleteSelected() {
          return deleteSelectedObject();
        },
        undo() {
          if (!isActivePane() || undoStack.length === 0) {
            if (isActivePane() && onToast) onToast('되돌릴 작도 내역이 없습니다.');
            return;
          }
          const store = getStore();
          store.objects = undoStack.pop();
          selectedId = null;
          updateFloatingStyleBar();
          saveNow('이전 작도 상태로 되돌렸습니다.');
          requestDraw();
        },
        clearAll() {
          const store = getStore();
          if (!store) return;
          pushUndo();
          store.objects = [];
          draft = null;
          selectedId = null;
          updateFloatingStyleBar();
          saveNow('현재 차트의 모든 작도가 삭제되었습니다.');
          requestDraw();
        },
        destroy() {
          outerEl.removeEventListener('mousedown', onMouseDown, true);
          window.removeEventListener('mousemove', onMouseMove, true);
          outerEl.removeEventListener('contextmenu', onContextMenu, true);
          window.removeEventListener('mouseup', onMouseUp);
          outerEl.removeEventListener('dblclick', onDblClick, true);
          outerEl.removeEventListener('touchstart', onTouchStart, true);
          window.removeEventListener('touchmove', onTouchMove, true);
          window.removeEventListener('touchend', onTouchEnd, false);
          ro.disconnect();
          canvas.remove();
          styleBar.remove();
          hintEl.remove();
          attachments.delete(api);
        }
      };

      attachments.add(api);
      requestDraw();
      return api;
    }

    return {
      getState: () => state,
      onUiChange: (fn) => uiListeners.push(fn),
      setTool(toolId) {
        state.activeTool = TOOL_MAP[toolId] ? toolId : 'cursor';
        attachments.forEach((att) => att.cancelDraftOrSelection());
        notifyUi();
      },
      toggleMagnet() {
        state.magnet = !state.magnet;
        if (options.onToast) options.onToast(state.magnet ? '자석 모드(시가·고가·저가·종가 자동 스냅) ON' : '자석 모드 OFF');
        notifyUi();
      },
      toggleStay() {
        state.stayInDrawingMode = !state.stayInDrawingMode;
        if (options.onToast) options.onToast(state.stayInDrawingMode ? '연속 작도 모드 ON' : '1회 작도 후 선택 커서 복귀');
        notifyUi();
      },
      toggleLock() {
        state.locked = !state.locked;
        if (options.onToast) options.onToast(state.locked ? '작도 위치 잠금 ON' : '작도 위치 잠금 해제');
        notifyUi();
      },
      toggleHide() {
        state.hidden = !state.hidden;
        if (options.onToast) options.onToast(state.hidden ? '작도 일시 숨김' : '작도 다시 표시');
        notifyUi();
      },
      undo() {
        const att = getFocusedAttachment();
        if (att) att.undo();
      },
      triggerEraser() {
        const att = getFocusedAttachment();
        if (att && att.hasSelection && att.hasSelection()) {
          att.deleteSelected();
          return;
        }
        state.activeTool = state.activeTool === 'eraser' ? 'cursor' : 'eraser';
        attachments.forEach((a) => a.cancelDraftOrSelection());
        if (options.onToast) {
          options.onToast(state.activeTool === 'eraser' ? '지우개 모드: 삭제할 선·도형을 클릭하세요' : '지우개 모드 종료');
        }
        notifyUi();
      },
      clearActive() {
        const att = getFocusedAttachment();
        if (att) att.clearAll();
        if (state.activeTool !== 'cursor') {
          state.activeTool = 'cursor';
          notifyUi();
        }
      },
      attachPane
    };
  }

  return {
    TOOL_GROUPS,
    TOOL_MAP,
    normalizeDrawingStore,
    mountToolbar,
    createController
  };
})();
