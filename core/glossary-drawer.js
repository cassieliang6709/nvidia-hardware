/* Reusable MECE Glossary UI:
 * 1. NVAtlas.ui.termChips(termIds, opts) — inline clickable chips under any official diagram
 *    that reveal a crisp 3-line MECE card (What / Where / Code Mapping) without obscuring the diagram.
 * 2. NVAtlas.ui.openGlossary(termIdOrCategory) — global top-bar searchable MECE glossary drawer. */
(() => {
  'use strict';

  const A = window.NVAtlas;
  const G = window.NVGlossary;
  if (!A || !G) return;

  let drawerEl = null;
  let activeCat = 'all';
  let searchQuery = '';
  let highlightId = null;

  function renderMeceCard(term, { showAllBtn = true } = {}) {
    const t = A.t;
    const card = document.createElement('div');
    card.className = 'gl-mece-card';
    card.dataset.termId = term.id;

    const head = document.createElement('div');
    head.className = 'gl-mece-head';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'gl-mece-title';
    const strong = document.createElement('strong');
    strong.textContent = term.term;
    const sub = document.createElement('span');
    sub.className = 'gl-mece-full';
    sub.textContent = t(term.full);
    titleWrap.append(strong, sub);

    head.append(titleWrap);
    if (showAllBtn) {
      const openAll = document.createElement('button');
      openAll.type = 'button';
      openAll.className = 'gl-open-all';
      openAll.textContent = t('术语表 →', 'Full Glossary →');
      openAll.addEventListener('click', () => openGlossary({ termId: term.id }));
      head.append(openAll);
    }

    const dl = document.createElement('dl');
    dl.className = 'gl-mece-dl';
    const rows = [
      { k: t('是什么', 'What'), v: t(term.what) },
      { k: t('在哪层', 'Layer'), v: t(term.where) },
      { k: t('代码映射', 'In Code'), v: t(term.code) }
    ];
    for (const r of rows) {
      const dt = document.createElement('dt');
      dt.textContent = r.k;
      const dd = document.createElement('dd');
      dd.textContent = r.v;
      dl.append(dt, dd);
    }

    card.append(head, dl);
    return card;
  }

  /**
   * Compact clickable term chips mounted directly below an official architecture diagram.
   * Supports progressive disclosure via `maxVisible`: shows priority terms first with a
   * "+ N more" toggle to keep cognitive load comfortable on first glance.
   */
  function termChips(termIds = [], { defaultOpen = null, maxVisible = Infinity, label = null } = {}) {
    const resolved = termIds.map((id) => G.get(id)).filter(Boolean);
    if (!resolved.length) return document.createDocumentFragment();

    const t = A.t;
    const box = document.createElement('div');
    box.className = 'gl-chip-strip';

    const header = document.createElement('div');
    header.className = 'gl-strip-head';
    const lbl = document.createElement('span');
    lbl.className = 'gl-strip-label';
    lbl.textContent = label ? t(label) : t('本图核心术语（点击释义）', 'Key Diagram Terms (Click to Inspect)');
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'gl-open-all';
    allBtn.textContent = t('全部术语 ↗', 'All Terms ↗');
    allBtn.addEventListener('click', () => openGlossary());
    header.append(lbl, allBtn);

    const row = document.createElement('div');
    row.className = 'gl-chip-row';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', t('点击查看术语解释', 'Inspect diagram terms'));

    const detailSlot = document.createElement('div');
    detailSlot.className = 'gl-chip-detail';
    detailSlot.hidden = true;

    let selectedId = defaultOpen && resolved.some((x) => x.id === defaultOpen) ? defaultOpen : null;
    let expandedAll = resolved.length <= maxVisible;

    function syncDetail() {
      for (const btn of row.querySelectorAll('.gl-chip[data-term-id]')) {
        const isSel = btn.dataset.termId === selectedId;
        btn.setAttribute('aria-pressed', String(isSel));
      }
      if (!selectedId) {
        detailSlot.hidden = true;
        detailSlot.replaceChildren();
        return;
      }
      const term = G.get(selectedId);
      if (!term) return;
      detailSlot.hidden = false;
      detailSlot.replaceChildren(renderMeceCard(term, { showAllBtn: false }));
    }

    function renderChips() {
      row.replaceChildren();
      const visible = expandedAll ? resolved : resolved.slice(0, maxVisible);
      for (const term of visible) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gl-chip';
        btn.dataset.termId = term.id;
        btn.setAttribute('aria-pressed', String(selectedId === term.id));
        btn.textContent = term.term;
        btn.addEventListener('click', () => {
          selectedId = selectedId === term.id ? null : term.id;
          syncDetail();
        });
        row.append(btn);
      }
      const hiddenCount = resolved.length - visible.length;
      if (hiddenCount > 0) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'gl-chip gl-chip-more';
        moreBtn.textContent = t(`+ 更多术语 (${hiddenCount})`, `+ ${hiddenCount} more`);
        moreBtn.addEventListener('click', () => {
          expandedAll = true;
          renderChips();
        });
        row.append(moreBtn);
      }
    }

    renderChips();
    syncDetail();
    box.append(header, row, detailSlot);
    return box;
  }

  /* ==================== GLOBAL SEARCHABLE GLOSSARY DRAWER ==================== */
  function ensureDrawer() {
    if (drawerEl) return drawerEl;
    const dlg = document.createElement('dialog');
    dlg.id = 'glossary-dialog';
    dlg.className = 'gl-drawer';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-labelledby', 'gl-drawer-title');
    dlg.innerHTML =
      '<div class="gl-drawer-head">' +
        '<div class="gl-drawer-title-wrap">' +
          '<h2 id="gl-drawer-title"></h2>' +
          '<span id="gl-drawer-count" class="v2-badge v2-badge-green"></span>' +
        '</div>' +
        '<button type="button" class="gl-drawer-close" id="gl-drawer-close">' +
          '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="gl-drawer-controls">' +
        '<input type="search" id="gl-search" class="gl-search" autocomplete="off">' +
        '<div id="gl-cat-pills" class="v2-pills" role="tablist"></div>' +
      '</div>' +
      '<div id="gl-list" class="gl-list" tabindex="0"></div>';

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.querySelector('#gl-drawer-close').addEventListener('click', () => dlg.close());
    dlg.querySelector('#gl-search').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      highlightId = null;
      renderDrawerList();
    });
    document.body.append(dlg);
    drawerEl = dlg;
    return dlg;
  }

  function renderDrawerChrome() {
    if (!drawerEl) return;
    const t = A.t;
    drawerEl.querySelector('#gl-drawer-title').textContent = t('AI 硬件术语表（MECE 三行速查）', 'AI Hardware Glossary (3-Line MECE)');
    drawerEl.querySelector('#gl-drawer-close').setAttribute('aria-label', t('关闭术语表', 'Close glossary'));
    const input = drawerEl.querySelector('#gl-search');
    input.placeholder = t('搜缩写或关键词：GPC、TPC、TMEM、UB、OCS、NVFP4…', 'Search terms: GPC, TPC, TMEM, UB, OCS, NVFP4…');
    input.value = searchQuery;

    const pillHost = drawerEl.querySelector('#gl-cat-pills');
    const items = [
      { id: 'all', label: { zh: '全部', en: 'All' } },
      ...G.categories.map((c) => ({ id: c.id, label: c.label }))
    ];
    pillHost.replaceChildren();
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'v2-pill';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(activeCat === item.id));
      btn.textContent = t(item.label);
      btn.addEventListener('click', () => {
        activeCat = item.id;
        highlightId = null;
        renderDrawerChrome();
        renderDrawerList();
      });
      pillHost.append(btn);
    }
  }

  function renderDrawerList() {
    if (!drawerEl) return;
    const t = A.t;
    const items = G.search(searchQuery, activeCat);
    drawerEl.querySelector('#gl-drawer-count').textContent =
      t(`${items.length} / ${G.terms.length} 条`, `${items.length} / ${G.terms.length}`);

    const list = drawerEl.querySelector('#gl-list');
    list.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'v2-muted gl-empty';
      empty.textContent = t('未匹配到术语，可尝试搜索缩写如 GPC、TMEM、UB、OCS。', 'No matching terms. Try acronyms like GPC, TMEM, UB, or OCS.');
      list.append(empty);
      return;
    }

    const catMap = new Map(G.categories.map((c) => [c.id, c]));
    let targetEl = null;
    for (const term of items) {
      const card = renderMeceCard(term, { showAllBtn: false });
      const cat = catMap.get(term.category);
      if (cat) {
        card.querySelector('.gl-mece-head').append(A.ui.badge(cat.label, cat.tone));
      }
      if (highlightId && term.id === highlightId) {
        card.classList.add('is-highlighted');
        targetEl = card;
      }
      list.append(card);
    }
    if (targetEl) {
      requestAnimationFrame(() => targetEl.scrollIntoView({ block: 'center' }));
    }
  }

  function openGlossary({ category = 'all', termId = null, query = '' } = {}) {
    const dlg = ensureDrawer();
    activeCat = category || 'all';
    searchQuery = query || '';
    highlightId = termId || null;
    if (termId) {
      const found = G.get(termId);
      if (found) activeCat = 'all';
    }
    renderDrawerChrome();
    renderDrawerList();
    if (!dlg.open) dlg.showModal();
  }

  function bindHeaderButton() {
    const btn = document.getElementById('glossary-open');
    if (!btn) return;
    const syncBtn = () => {
      const lbl = A.t('术语表', 'Glossary');
      btn.title = lbl;
      btn.setAttribute('aria-label', lbl);
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = lbl;
    };
    syncBtn();
    btn.addEventListener('click', () => openGlossary());
    A.onLangChange(() => {
      syncBtn();
      if (drawerEl?.open) {
        renderDrawerChrome();
        renderDrawerList();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindHeaderButton);
  } else {
    bindHeaderButton();
  }

  A.ui.termChips = termChips;
  A.ui.openGlossary = openGlossary;
})();
