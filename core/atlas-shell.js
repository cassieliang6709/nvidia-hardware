/* NVIDIA-Hardware v2 Shell & Module Registry (zero-build, file:// & HTTP compatible).
 * Coordinates the top-level #mode-bar, module lifecycle, bilingual state sync with nvidia.js,
 * full URL deep-link sharing, 2.5D diagram registry, and shared lightweight UI helpers. */
(() => {
  'use strict';

  const LANG_KEY = 'nvidia-hardware.lang';
  const CLASSIC_PARAMS = ['m', 'gpu', 'core', 'topic', 'focus'];

  const BUILTIN_TABS = [
    { id: 'atlas', order: 0, label: { zh: '硬件图鉴', en: 'Hardware Atlas' } },
    { id: 'evolution', order: 1, label: { zh: '六代演进', en: '6-Gen Evolution' } },
    { id: 'precision', order: 2, label: { zh: '精度与 FP4', en: 'Precision & FP4' } },
    { id: 'roofline', order: 3, label: { zh: '推理经济学', en: 'Roofline & Econ' } },
    { id: 'scaleup', order: 4, label: { zh: 'Scale-Up 与 MoE', en: 'Scale-Up & MoE' } },
    { id: 'compare', order: 5, label: { zh: '三家对照与自检', en: '3-Way & Quiz' } }
  ];

  const DIAGRAM_LABELS = {
    'iso-dual-die': { zh: 'Blackwell / Rubin 双 Die + CoWoS + HBM 剖面', en: 'Blackwell / Rubin Dual-Die + CoWoS + HBM Cutaway' },
    'iso-nvl72-rack': { zh: 'NVL72 机柜纵剖（18 计算 + 9 交换托盘）', en: 'NVL72 Rack Cutaway (18 Compute + 9 Switch Trays)' },
    'iso-tpu-torus': { zh: 'TPU Pod 3D Torus + OCS 光开关绕行', en: 'TPU Pod 3D Torus + Optical OCS Bypass' }
  };

  const modules = new Map();
  const diagrams = new Map();
  const langListeners = new Set();
  const themeListeners = new Set();

  let classicBridge = null;
  let booted = false;
  let activeView = 'atlas';
  let mountedModuleId = null;

  function parseLang(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toLowerCase();
    if (s.startsWith('en')) return 'en';
    if (s.startsWith('zh')) return 'zh';
    return null;
  }

  function resolveLang() {
    if (classicBridge?.getLang) return classicBridge.getLang();
    const docLang = parseLang(document.documentElement.dataset.lang || document.documentElement.lang);
    if (docLang) return docLang;
    const urlLang = parseLang(new URLSearchParams(location.search).get('lang'));
    if (urlLang) return urlLang;
    try {
      const stored = parseLang(localStorage.getItem(LANG_KEY));
      if (stored) return stored;
    } catch { /* Optional storage. */ }
    return 'zh';
  }

  function getLang() {
    return resolveLang();
  }

  function t(zhOrObj, en) {
    const lang = getLang();
    if (zhOrObj === null || zhOrObj === undefined) return '';
    if (typeof zhOrObj === 'object') {
      return zhOrObj[lang] ?? zhOrObj.zh ?? zhOrObj.en ?? '';
    }
    if (en !== undefined) return lang === 'en' ? String(en) : String(zhOrObj);
    return String(zhOrObj);
  }

  function getTheme() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const content = meta ? meta.content.trim() : 'light dark';
    if (content === 'dark') return 'dark';
    if (content === 'light') return 'light';
    return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function getParams() {
    const out = {};
    for (const [k, v] of new URLSearchParams(location.search).entries()) {
      out[k] = v;
    }
    return out;
  }

  function buildSearch(patch = {}) {
    const params = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === undefined || v === '') params.delete(k);
      else params.set(k, String(v));
    }
    return params.toString();
  }

  function setParams(patch = {}, { replace = true } = {}) {
    const qs = buildSearch(patch);
    const next = location.pathname + (qs ? '?' + qs : '') + location.hash;
    if (replace) history.replaceState(null, '', next);
    else history.pushState(null, '', next);
    return getParams();
  }

  function shareUrl(extraPatch = {}) {
    const merged = { lang: getLang(), ...extraPatch };
    if (activeView !== 'atlas') merged.view = activeView;
    const qs = buildSearch(merged);
    const base = location.origin && location.origin !== 'null'
      ? location.origin + location.pathname
      : location.href.split('?')[0].split('#')[0];
    return base + (qs ? '?' + qs : '');
  }

  async function copyShareUrl(btnEl, extraPatch = {}) {
    const url = shareUrl(extraPatch);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch { /* Fallback below. */ }
    if (!copied) {
      const tmp = document.createElement('textarea');
      tmp.value = url;
      tmp.setAttribute('readonly', '');
      tmp.style.position = 'fixed';
      tmp.style.opacity = '0';
      document.body.append(tmp);
      tmp.select();
      try { copied = document.execCommand('copy'); } catch { copied = false; }
      tmp.remove();
    }
    if (btnEl) {
      const labelEl = btnEl.querySelector('[data-copy-label]') || btnEl;
      const prev = labelEl.textContent;
      labelEl.textContent = copied ? t('已复制直链', 'Link copied') : t('已生成链接', 'URL ready');
      btnEl.dataset.copied = 'true';
      setTimeout(() => {
        labelEl.textContent = prev;
        delete btnEl.dataset.copied;
      }, 1600);
    }
    return { url, copied };
  }

  function sisterUrl(opts = {}) {
    const params = new URLSearchParams();
    params.set('lang', opts.lang || getLang());
    if (opts.m !== undefined && opts.m !== null) params.set('m', String(opts.m));
    if (opts.chip) params.set('chip', String(opts.chip));
    if (opts.core) params.set('core', String(opts.core));
    if (opts.topic) params.set('topic', String(opts.topic));
    if (opts.focus) params.set('focus', String(opts.focus));
    return 'https://tpu-hardware.vercel.app/?' + params.toString();
  }

  function setLang(nextLang, { persist = true, syncUrl = true } = {}) {
    const normalized = nextLang === 'en' ? 'en' : 'zh';
    if (classicBridge?.setLang) {
      classicBridge.setLang(normalized, { persist, syncUrl });
      return;
    }
    document.documentElement.lang = normalized === 'en' ? 'en' : 'zh-CN';
    document.documentElement.dataset.lang = normalized;
    if (persist) {
      try { localStorage.setItem(LANG_KEY, normalized); } catch { /* Optional. */ }
    }
    if (syncUrl) setParams({ lang: normalized });
    notifyLangChange(normalized);
  }

  function onLangChange(cb) {
    if (typeof cb !== 'function') return () => {};
    langListeners.add(cb);
    return () => langListeners.delete(cb);
  }

  function onThemeChange(cb) {
    if (typeof cb !== 'function') return () => {};
    themeListeners.add(cb);
    return () => themeListeners.delete(cb);
  }

  function notifyLangChange(lang) {
    renderModeBar();
    updateActiveModule();
    for (const cb of langListeners) {
      try { cb(lang); } catch (err) { console.error('[NVAtlas] lang listener failed:', err); }
    }
  }

  function notifyThemeChange() {
    const theme = getTheme();
    for (const cb of themeListeners) {
      try { cb(theme); } catch (err) { console.error('[NVAtlas] theme listener failed:', err); }
    }
  }

  function registerModule(idOrDef, maybeDef) {
    const def = typeof idOrDef === 'string' ? { ...maybeDef, id: idOrDef } : { ...idOrDef };
    if (!def.id) throw new Error('NVAtlas.registerModule requires an id');
    const prev = modules.get(def.id);
    if (prev && prev.stub === false && def.stub === true) return;
    modules.set(def.id, {
      order: 99,
      params: [],
      stub: false,
      ...def
    });
    if (booted) {
      renderModeBar();
      if (activeView === def.id) mountModuleView(def.id);
    }
  }

  function registerDiagram(id, renderFn) {
    if (!id || typeof renderFn !== 'function') return;
    diagrams.set(id, renderFn);
  }

  function renderDiagram(id, container, opts = {}) {
    const fn = diagrams.get(id);
    if (fn) return fn(container, opts);
    const meta = DIAGRAM_LABELS[id] || { zh: id, en: id };
    const box = document.createElement('div');
    box.className = 'v2-diagram-stub';
    box.innerHTML =
      '<div class="v2-badge v2-badge-blue">2.5D Isometric SVG</div>' +
      '<strong>' + esc(t(meta)) + '</strong>' +
      '<p class="v2-muted">' + esc(t(
        '该等轴测交互图由 W3 模块（modules/iso-diagrams.js）注入后自动启用。',
        'This interactive 2.5D isometric diagram activates automatically once W3 (modules/iso-diagrams.js) registers it.'
      )) + '</p>';
    if (container) container.replaceChildren(box);
    return box;
  }

  function getOrderedTabs() {
    const byId = new Map();
    for (const tab of BUILTIN_TABS) byId.set(tab.id, { ...tab });
    for (const [id, mod] of modules.entries()) {
      const base = byId.get(id) || { id, order: mod.order ?? 99, label: mod.label || { zh: id, en: id } };
      byId.set(id, {
        ...base,
        order: mod.order ?? base.order,
        label: mod.label || base.label
      });
    }
    return [...byId.values()].sort((a, b) => a.order - b.order);
  }

  function createContext() {
    return {
      atlas: window.NVAtlas,
      iso: window.NVIso,
      lang: getLang(),
      theme: getTheme(),
      params: getParams(),
      t,
      esc,
      setParams,
      shareUrl,
      copyShareUrl,
      sisterUrl,
      openAtlas,
      hardware: window.NVAtlas.data.hardware
    };
  }

  function renderModeBar() {
    const bar = document.getElementById('mode-bar');
    if (!bar) return;
    bar.setAttribute('aria-label', t('功能模块切换', 'Atlas modules'));
    const tabs = getOrderedTabs();

    const list = document.createElement('div');
    list.className = 'mode-tabs';
    list.setAttribute('role', 'tablist');

    for (const tab of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mode-tab';
      btn.dataset.view = tab.id;
      btn.setAttribute('role', 'tab');
      const selected = activeView === tab.id;
      btn.setAttribute('aria-selected', String(selected));
      btn.textContent = t(tab.label);
      btn.addEventListener('click', () => setView(tab.id));
      list.append(btn);
    }

    const actions = document.createElement('div');
    actions.className = 'mode-actions';
    const sister = document.createElement('a');
    sister.className = 'mode-sister';
    sister.href = sisterUrl();
    sister.target = '_blank';
    sister.rel = 'noopener';
    sister.textContent = t('TPU 姐妹站 ↗', 'TPU Sister Atlas ↗');
    actions.append(sister);

    bar.replaceChildren(list, actions);
    const activeBtn = list.querySelector('.mode-tab[aria-selected="true"]');
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }

  function unmountActiveModule() {
    const root = document.getElementById('module-root');
    if (!mountedModuleId || !root) return;
    const mod = modules.get(mountedModuleId);
    if (mod?.unmount) {
      try { mod.unmount(root); } catch (err) { console.error('[NVAtlas] unmount error:', err); }
    }
    root.replaceChildren();
    mountedModuleId = null;
  }

  function renderDefaultStub(root, viewId, mod) {
    const title = mod?.label ? t(mod.label) : viewId;
    const subtitle = mod?.subtitle ? t(mod.subtitle) : t(
      '该交互模块脚手架已就绪，等待对应并行分支接入内容。',
      'Module scaffold is wired and ready for its parallel implementation branch.'
    );
    const wrap = document.createElement('section');
    wrap.className = 'v2-shell-card v2-stub-card';
    wrap.append(
      ui.header({ title, subtitle }),
      (() => {
        const meta = document.createElement('div');
        meta.className = 'v2-stub-grid';
        meta.append(
          ui.kpi({
            label: t('模块 ID', 'Module ID'),
            value: viewId,
            sub: t('已接入 URL 直链与双语同步', 'URL deep-link & bilingual sync active'),
            tone: 'green'
          }),
          ui.kpi({
            label: t('当前语言 / 主题', 'Lang / Theme'),
            value: getLang().toUpperCase() + ' · ' + getTheme(),
            sub: t('切顶栏按钮即时生效', 'Live sync with header controls'),
            tone: 'blue'
          }),
          ui.kpi({
            label: t('共享硬件库', 'Shared Hardware Data'),
            value: String(window.NVAtlas.data.hardware?.products?.length || 0) + ' ' + t('款整机', 'systems'),
            sub: t('与经典 4 层图鉴同源', 'Shared single source of truth'),
            tone: 'purple'
          })
        );
        return meta;
      })()
    );
    root.replaceChildren(wrap);
  }

  function mountModuleView(viewId) {
    const root = document.getElementById('module-root');
    if (!root) return;
    unmountActiveModule();
    const mod = modules.get(viewId);
    const ctx = createContext();
    mountedModuleId = viewId;
    if (mod && typeof mod.mount === 'function') {
      mod.mount(root, ctx);
    } else if (mod && typeof mod.render === 'function') {
      mod.render(root, ctx);
    } else {
      renderDefaultStub(root, viewId, mod);
    }
  }

  function updateActiveModule() {
    if (activeView === 'atlas' || !mountedModuleId) return;
    const root = document.getElementById('module-root');
    const mod = modules.get(mountedModuleId);
    if (!root) return;
    const ctx = createContext();
    if (mod && typeof mod.update === 'function') {
      mod.update(root, ctx);
    } else if (mod && typeof mod.render === 'function') {
      mod.render(root, ctx);
    } else if (mod && typeof mod.mount === 'function') {
      mountModuleView(mountedModuleId);
    } else {
      renderDefaultStub(root, mountedModuleId, mod);
    }
  }

  function setView(nextView, patchParams = {}, { syncUrl = true } = {}) {
    const validIds = new Set(getOrderedTabs().map((tab) => tab.id));
    const target = validIds.has(nextView) ? nextView : 'atlas';
    const prev = activeView;
    activeView = target;

    const isAtlas = target === 'atlas';
    document.body.dataset.view = isAtlas ? 'atlas' : 'module';
    document.body.dataset.module = isAtlas ? '' : target;

    const moduleRoot = document.getElementById('module-root');
    if (moduleRoot) moduleRoot.hidden = isAtlas;

    if (syncUrl) {
      const nextPatch = {};
      if (prev && prev !== target) {
        const prevMod = modules.get(prev);
        for (const k of (prevMod?.params || [])) nextPatch[k] = null;
      }
      Object.assign(nextPatch, patchParams);
      if (isAtlas) {
        nextPatch.view = null;
      } else {
        nextPatch.view = target;
        nextPatch.lang = getLang();
        for (const k of CLASSIC_PARAMS) {
          if (!(k in nextPatch)) nextPatch[k] = null;
        }
      }
      setParams(nextPatch);
    }

    if (isAtlas) {
      unmountActiveModule();
      if (prev !== 'atlas') classicBridge?.onShow?.();
    } else {
      classicBridge?.clearFocus?.();
      mountModuleView(target);
      window.scrollTo(0, 0);
    }
    renderModeBar();
  }

  function openAtlas(atlasParams = {}) {
    setView('atlas', atlasParams, { syncUrl: true });
    classicBridge?.applyAtlasParams?.(atlasParams);
  }

  /* -------------------- Shared Lightweight UI Helpers -------------------- */
  const fmt = {
    num(val, digits = 0) {
      if (val === null || val === undefined || Number.isNaN(Number(val))) return '—';
      return Number(val).toLocaleString(getLang() === 'en' ? 'en-US' : 'zh-CN', {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits > 0 ? Math.min(digits, 1) : 0
      });
    },
    bw(tbs) {
      if (tbs === null || tbs === undefined) return '—';
      return tbs >= 1 ? Number(tbs).toFixed(tbs >= 10 ? 1 : 2) + ' TB/s' : Math.round(tbs * 1000) + ' GB/s';
    },
    flops(tflops) {
      if (tflops === null || tflops === undefined) return '—';
      return tflops >= 10000
        ? (tflops / 1000).toFixed(1) + ' PFLOPS'
        : Math.round(tflops).toLocaleString('en-US') + ' TFLOPS';
    },
    mem(gb) {
      if (gb === null || gb === undefined) return '—';
      return gb >= 1000 ? (gb / 1000).toFixed(gb >= 10000 ? 1 : 2) + ' TB' : (gb >= 100 ? Math.round(gb) : Number(gb).toFixed(1)) + ' GB';
    },
    ms(val) {
      if (val === null || val === undefined) return '—';
      return val < 1 ? (val * 1000).toFixed(0) + ' µs' : val < 100 ? Number(val).toFixed(1) + ' ms' : Math.round(val) + ' ms';
    }
  };

  const ui = {
    badge(text, tone = 'neutral') {
      const span = document.createElement('span');
      span.className = 'v2-badge v2-badge-' + tone;
      span.textContent = t(text);
      return span;
    },
    shareButton(extraPatch) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v2-btn v2-share-btn';
      btn.innerHTML =
        '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8.5 11.5 11.5 8.5M6.8 9.2l-1.5 1.5a3 3 0 0 0 4.2 4.2l1.5-1.5M13.2 10.8l1.5-1.5a3 3 0 0 0-4.2-4.2L9 6.6"/></svg>' +
        '<span data-copy-label>' + esc(t('复制直链', 'Copy Link')) + '</span>';
      btn.addEventListener('click', () => copyShareUrl(btn, extraPatch));
      return btn;
    },
    header({ title, subtitle, badge, actions = [] }) {
      const head = document.createElement('div');
      head.className = 'v2-mod-head';
      const left = document.createElement('div');
      left.className = 'v2-mod-title';
      const h2 = document.createElement('h2');
      h2.textContent = t(title);
      if (badge) left.append(ui.badge(badge.text || badge, badge.tone || 'green'));
      left.append(h2);
      if (subtitle) {
        const p = document.createElement('p');
        p.className = 'v2-mod-sub';
        p.textContent = t(subtitle);
        left.append(p);
      }
      const right = document.createElement('div');
      right.className = 'v2-mod-actions';
      for (const act of actions) right.append(act);
      right.append(ui.shareButton());
      head.append(left, right);
      return head;
    },
    card({ title, badge, body, tone = '', className = '' }) {
      const el = document.createElement('article');
      el.className = ['v2-card', tone ? 'v2-tone-' + tone : '', className].filter(Boolean).join(' ');
      if (title || badge) {
        const hd = document.createElement('div');
        hd.className = 'v2-card-head';
        if (title) {
          const h3 = document.createElement('h3');
          h3.textContent = t(title);
          hd.append(h3);
        }
        if (badge) hd.append(ui.badge(badge.text || badge, badge.tone || tone || 'neutral'));
        el.append(hd);
      }
      if (body) {
        if (typeof body === 'string') {
          const d = document.createElement('div');
          d.className = 'v2-card-body';
          d.innerHTML = body;
          el.append(d);
        } else {
          el.append(body);
        }
      }
      return el;
    },
    kpi({ label, value, sub, tone = '' }) {
      const box = document.createElement('div');
      box.className = ['v2-kpi', tone ? 'v2-kpi-' + tone : ''].filter(Boolean).join(' ');
      box.innerHTML =
        '<div class="v2-kpi-label">' + esc(t(label)) + '</div>' +
        '<div class="v2-kpi-val tabular-nums">' + esc(t(value)) + '</div>' +
        (sub ? '<div class="v2-kpi-sub">' + esc(t(sub)) + '</div>' : '');
      return box;
    },
    pills({ items, active, onSelect, ariaLabel }) {
      const wrap = document.createElement('div');
      wrap.className = 'v2-pills';
      wrap.setAttribute('role', 'tablist');
      if (ariaLabel) wrap.setAttribute('aria-label', t(ariaLabel));
      for (const item of items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v2-pill';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(item.id === active));
        btn.dataset.id = item.id;
        btn.textContent = t(item.label);
        btn.addEventListener('click', () => onSelect?.(item.id));
        wrap.append(btn);
      }
      return wrap;
    },
    slider({ id, label, min, max, step = 1, value, formatValue, onInput }) {
      const wrap = document.createElement('label');
      wrap.className = 'v2-slider';
      const top = document.createElement('div');
      top.className = 'v2-slider-top';
      const lbl = document.createElement('span');
      lbl.textContent = t(label);
      const out = document.createElement('output');
      out.className = 'tabular-nums';
      out.textContent = formatValue ? formatValue(value) : String(value);
      top.append(lbl, out);

      const input = document.createElement('input');
      input.type = 'range';
      if (id) input.id = id;
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.addEventListener('input', () => {
        const num = Number(input.value);
        out.textContent = formatValue ? formatValue(num) : String(num);
        onInput?.(num, input, out);
      });
      wrap.append(top, input);
      return wrap;
    },
    formula(textOrHtml, caption) {
      const box = document.createElement('div');
      box.className = 'v2-formula';
      const expr = document.createElement('div');
      expr.className = 'v2-formula-expr tabular-nums';
      expr.innerHTML = textOrHtml;
      box.append(expr);
      if (caption) {
        const cap = document.createElement('div');
        cap.className = 'v2-formula-cap';
        cap.textContent = t(caption);
        box.append(cap);
      }
      return box;
    }
  };

  function boot() {
    if (booted) return;
    booted = true;

    const schemeMeta = document.querySelector('meta[name="color-scheme"]');
    if (schemeMeta) {
      new MutationObserver(notifyThemeChange).observe(schemeMeta, {
        attributes: true,
        attributeFilter: ['content']
      });
    }
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', notifyThemeChange);
    window.addEventListener('popstate', () => {
      const view = new URLSearchParams(location.search).get('view') || 'atlas';
      setView(view, {}, { syncUrl: false });
    });

    const initialView = new URLSearchParams(location.search).get('view') || 'atlas';
    setView(initialView, {}, { syncUrl: false });
  }

  window.NVAtlas = {
    version: '2.0.0',
    iso: window.NVIso,
    data: { hardware: null },
    registerModule,
    registerDiagram,
    renderDiagram,
    getLang,
    setLang,
    onLangChange,
    t,
    getTheme,
    onThemeChange,
    getView: () => activeView,
    setView,
    navigate: setView,
    getParams,
    setParams,
    shareUrl,
    copyShareUrl,
    sisterUrl,
    openAtlas,
    esc,
    fmt,
    ui,
    _bindClassicAtlas(bridge) {
      classicBridge = bridge;
      if (bridge?.getHardwareData) {
        window.NVAtlas.data.hardware = bridge.getHardwareData();
      }
    },
    _onClassicLangChange(lang) {
      notifyLangChange(lang);
    },
    _isClassicActive() {
      return activeView === 'atlas';
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
