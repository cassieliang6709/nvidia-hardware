/* Guided 6-step Spotlight Tour inspired by TensorScope's tour.js:
   polygon clip-path cutout, keyboard trap (Esc/Left/Right/Tab), bilingual ZH/EN, localStorage persistence. */
window.NV_TOUR = (() => {
  const STORAGE_KEY = 'nvscope.v3.tourDone';
  const GAP = 12;
  const EDGE = 10;

  const STEPS = [
    {
      sel: ['#core-controls'],
      title: { zh: '1. 切换场景与旗舰芯片', en: '1. Switch Scenario & Chip' },
      body: {
        zh: '在这里随时切换 Decode (B=1) vs Prefill (M=4)，以及 H100 / B200 / Rubin，观察带宽、复用率与瓶颈瞬间变化。',
        en: 'Toggle Decode (B=1) vs Prefill (M=4) and H100 / B200 / Rubin at any time to see reuse, cycles, and bottlenecks react live.',
      },
    },
    {
      sel: ['#rail'],
      title: { zh: '2. 一条连贯的 8 步旅程', en: '2. One Continuous 8-Step Story' },
      body: {
        zh: '追踪同一个 4×4 权重矩阵如何从 HBM → L2 → SMEM/TMA → 寄存器 → Tensor Core → 写回 → Roofline → 真实芯片尺度。',
        en: 'Follow the exact same 4×4 tile from HBM → L2 → SMEM/TMA → Registers → Tensor Core → Writeback → Roofline → Real Scale.',
      },
    },
    {
      sel: ['#datapath-bar'],
      title: { zh: '3. 交互式硬件数据通路', en: '3. Interactive Hardware Datapath' },
      body: {
        zh: '点击任意硬件模块可直接跳转，并与右侧代码行双向高亮联动。',
        en: 'Click any hardware block to jump there and highlight its matching kernel lines on the right.',
      },
    },
    {
      sel: ['#canvas-area'],
      title: { zh: '4. 点数字，5 秒看懂瓶颈', en: '4. Click Any Number to Inspect' },
      body: {
        zh: '点输出矩阵 Y 的任意一格，立即展开精确点积算式，以及「HBM 搬运 ~400 周期 vs Tensor Core 1 周期」的直观对比条。',
        en: 'Click any cell in output Y to expand exact dot-product math plus the visceral ~400-cycle HBM vs. 1-cycle Tensor Core bar.',
      },
    },
    {
      sel: ['#code-panel'],
      title: { zh: '5. Triton / CUDA 双向代码同步', en: '5. Bidirectional Triton / CUDA Code' },
      body: {
        zh: '当前步骤对应的真实 Kernel 代码会自动高亮；点任意代码行也能反向跳到对应的硬件单元。',
        en: 'Real kernel lines highlight for the current step—and clicking any code line jumps straight to that hardware stage.',
      },
    },
    {
      sel: ['#btn-prev', '#btn-next'],
      title: { zh: '6. 开始探索，随时重看', en: '6. Step Through at Your Pace' },
      body: {
        zh: '用这里或键盘 ← → 一步步走完 8 步；顶栏右上角还收起了完整规格表、GPU/TPU/昇腾对照和术语词典。',
        en: 'Use these buttons or ← → keys to walk all 8 steps. Full specs, GPU/TPU/Ascend comparisons, and the glossary sit neatly in the top bar.',
      },
    },
  ];

  let list = [];
  let at = 0;
  let ui = null;
  let lastFocus = null;
  let getLang = () => 'zh';
  const watcher = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => place()) : null;

  function visible(el) {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  }

  function targets(s) {
    return (s.sel || []).map((q) => document.querySelector(q)).filter(visible);
  }

  const narrow = () => window.innerWidth < 640;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));

  function union(nodes) {
    const rs = nodes.map((n) => n.getBoundingClientRect());
    return {
      left: Math.max(0, Math.min(...rs.map((r) => r.left))),
      top: Math.max(0, Math.min(...rs.map((r) => r.top))),
      right: Math.min(window.innerWidth, Math.max(...rs.map((r) => r.right))),
      bottom: Math.min(window.innerHeight, Math.max(...rs.map((r) => r.bottom))),
    };
  }

  function build() {
    const mask = document.createElement('div');
    mask.className = 'tour-mask';
    const spot = document.createElement('div');
    spot.className = 'tour-spot';
    const pop = document.createElement('div');
    pop.className = 'tour-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-modal', 'true');
    pop.setAttribute('aria-labelledby', 'tour-title');
    pop.setAttribute('aria-describedby', 'tour-body');
    pop.innerHTML =
      '<div class="tour-count"></div><h2 id="tour-title"></h2><p id="tour-body"></p>' +
      '<div class="tour-actions">' +
      '<button type="button" class="tour-skip" data-a="skip"></button>' +
      '<span class="spacer"></span>' +
      '<button type="button" data-a="prev"></button>' +
      '<button type="button" class="primary" data-a="next"></button>' +
      '</div>';
    pop.querySelector('[data-a=skip]').onclick = () => end();
    pop.querySelector('[data-a=prev]').onclick = prev;
    pop.querySelector('[data-a=next]').onclick = next;
    mask.onclick = () => end();
    document.body.append(mask, spot, pop);
    return { mask, spot, pop };
  }

  function show(i) {
    at = i;
    const s = list[i];
    const nodes = targets(s);
    if (!nodes.length) {
      list.splice(i, 1);
      if (!list.length) return end();
      return show(Math.min(i, list.length - 1));
    }
    nodes[0].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (watcher) {
      watcher.disconnect();
      [document.documentElement, ...nodes].forEach((n) => watcher.observe(n));
    }
    const lang = getLang();
    const last = i === list.length - 1;
    ui.pop.querySelector('.tour-count').textContent = `${i + 1} / ${list.length}`;
    ui.pop.querySelector('#tour-title').textContent = s.title[lang] || s.title.zh;
    ui.pop.querySelector('#tour-body').textContent = s.body[lang] || s.body.zh;
    ui.pop.querySelector('[data-a=skip]').textContent = lang === 'zh' ? '跳过' : 'Skip';
    ui.pop.querySelector('[data-a=prev]').textContent = lang === 'zh' ? '上一步' : 'Back';
    ui.pop.querySelector('[data-a=prev]').disabled = i === 0;
    ui.pop.querySelector('[data-a=next]').textContent = last
      ? (lang === 'zh' ? '开始探索' : 'Done')
      : (lang === 'zh' ? '下一步' : 'Next');
    place();
    ui.pop.querySelector('[data-a=next]').focus({ preventScroll: true });
  }

  function spotlight(l, t, r, b) {
    Object.assign(ui.spot.style, {
      left: l + 'px',
      top: t + 'px',
      width: Math.max(0, r - l) + 'px',
      height: Math.max(0, b - t) + 'px',
    });
    const hole = [l, t, r, t, r, b, l, b, l, t].map((v) => v + 'px');
    const pts = ['0 0', '0 100%', l + 'px 100%'];
    for (let j = 0; j < hole.length; j += 2) pts.push(hole[j] + ' ' + hole[j + 1]);
    pts.push(l + 'px 100%', '100% 100%', '100% 0');
    ui.mask.style.clipPath = 'polygon(' + pts.join(',') + ')';
  }

  function place() {
    if (!ui || !list[at]) return;
    const nodes = targets(list[at]);
    if (!nodes.length) return;
    const r = union(nodes);
    spotlight(
      Math.max(2, r.left - 4),
      Math.max(2, r.top - 4),
      Math.min(window.innerWidth - 2, r.right + 4),
      Math.min(window.innerHeight - 2, r.bottom + 4)
    );
    if (narrow()) {
      ui.pop.classList.add('sheet');
      ui.pop.style.left = '';
      ui.pop.style.top = '';
      ui.pop.style.bottom = '56px';
      return;
    }
    ui.pop.classList.remove('sheet');
    ui.pop.style.bottom = '';
    const w = ui.pop.offsetWidth;
    const h = ui.pop.offsetHeight;
    const options = [
      { x: r.right + GAP, y: r.top, ok: r.right + GAP + w <= window.innerWidth - EDGE },
      { x: r.left - GAP - w, y: r.top, ok: r.left - GAP - w >= EDGE },
      { x: r.left, y: r.bottom + GAP, ok: r.bottom + GAP + h <= window.innerHeight - EDGE },
      { x: r.left, y: r.top - GAP - h, ok: r.top - GAP - h >= EDGE },
    ];
    const pick = options.find((o) => o.ok) || { x: r.right - w - GAP, y: r.bottom - h - GAP };
    ui.pop.style.left = clamp(pick.x, EDGE, window.innerWidth - w - EDGE) + 'px';
    ui.pop.style.top = clamp(pick.y, EDGE, window.innerHeight - h - EDGE) + 'px';
  }

  function next() {
    if (at === list.length - 1) return end();
    show(at + 1);
  }

  function prev() {
    if (at > 0) show(at - 1);
  }

  function onKey(e) {
    if (!ui) return;
    if (e.key === 'Tab') {
      const buttons = [...ui.pop.querySelectorAll('button:not(:disabled)')];
      const idx = buttons.indexOf(document.activeElement);
      const step = e.shiftKey ? -1 : 1;
      e.preventDefault();
      buttons[(idx + step + buttons.length) % buttons.length].focus();
      return;
    }
    const actions = { Escape: end, ArrowRight: next, ArrowLeft: prev };
    if (actions[e.key]) {
      e.preventDefault();
      e.stopPropagation();
      actions[e.key]();
    }
  }

  function end() {
    if (!ui) return;
    try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
    ui.mask.remove();
    ui.spot.remove();
    ui.pop.remove();
    ui = null;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    if (watcher) watcher.disconnect();
    if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
  }

  function start(langFn) {
    if (langFn) getLang = langFn;
    if (ui) end();
    const drawer = document.getElementById('ref-drawer');
    if (drawer && drawer.open) drawer.close();
    list = STEPS.filter((s) => targets(s).length);
    if (!list.length) return;
    lastFocus = document.activeElement;
    ui = build();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    show(0);
  }

  function maybeAutoStart(langFn) {
    if (langFn) getLang = langFn;
    const q = new URLSearchParams(location.search);
    if (q.get('notour') === '1') return;
    const forced = q.get('tour') === '1';
    let seen = false;
    try { seen = localStorage.getItem(STORAGE_KEY) === '1'; } catch {}
    if (forced || !seen) {
      setTimeout(() => start(langFn), 180);
    }
  }

  function isActive() {
    return !!ui;
  }

  return { start, end, maybeAutoStart, isActive, refresh: () => ui && show(at) };
})();
