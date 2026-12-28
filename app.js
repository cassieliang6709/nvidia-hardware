/* Main application controller for GPU Scope (nvidia-hardware v3). */
(() => {
  const D = window.NV_DATA;
  const STORY = window.NV_STORY;
  const CODE = window.NV_CODE;
  const DIAG = window.NV_DIAGRAMS;
  const TOUR = window.NV_TOUR;

  const BATCH_STEPS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];

  function initialLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'zh') return q;
    try {
      const saved = localStorage.getItem('nvscope.v3.lang');
      if (saved === 'en' || saved === 'zh') return saved;
    } catch {}
    return 'zh';
  }

  const state = {
    lang: initialLang(),
    scenario: 'decode', // 'decode' | 'prefill'
    chip: 'h100',       // 'h100' | 'b200' | 'rubin'
    step: 0,            // 0..7
    selRow: 0,
    selCol: 1,
    precision: 'bf16',  // 'bf16' | 'fp8' | 'nvfp4'
    sparse24: false,
    rooflineBatch: 1,
    dialect: 'triton',  // 'triton' | 'cuda'
    hoverHw: null,
    drawerTab: 'specs',
    glossaryFilter: '',
  };

  const els = {
    stepList: document.getElementById('step-list'),
    intro: document.getElementById('intro'),
    datapathBar: document.getElementById('datapath-bar'),
    canvasArea: document.getElementById('canvas-area'),
    anchorArea: document.getElementById('anchor-area'),
    thinkArea: document.getElementById('think-area'),
    codeFilename: document.getElementById('code-filename'),
    codeHint: document.getElementById('code-hint'),
    codeLines: document.getElementById('code-lines'),
    stepCount: document.getElementById('step-count'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    nextLabel: document.getElementById('next-label'),
    footerKeys: document.getElementById('footer-keys'),
    drawer: document.getElementById('ref-drawer'),
    drawerBody: document.getElementById('drawer-body'),
  };

  function bi(v) {
    if (v == null) return '';
    if (typeof v === 'string' || typeof v === 'number') return String(v);
    return v[state.lang] ?? v.zh ?? '';
  }

  function updateStaticI18n() {
    const dict = D.UI[state.lang];
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    document.documentElement.dataset.lang = state.lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    els.footerKeys.innerHTML = dict.footerKeys;
    // Toggle segmented button states
    document.querySelectorAll('#scenario-seg button').forEach((b) => b.classList.toggle('on', b.dataset.scenario === state.scenario));
    document.querySelectorAll('#chip-seg button').forEach((b) => b.classList.toggle('on', b.dataset.chip === state.chip));
    document.querySelectorAll('#lang-seg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === state.lang));
    document.querySelectorAll('#code-mode-seg button').forEach((b) => b.classList.toggle('on', b.dataset.dialect === state.dialect));
  }

  function renderRail() {
    let lastGroup = '';
    const html = STORY.map((s, idx) => {
      const grp = bi(s.group);
      const grpHtml = grp !== lastGroup ? `<div class="rail-group-label">${grp}</div>` : '';
      lastGroup = grp;
      const cls = ['step-node', idx === state.step ? 'on' : '', idx < state.step ? 'passed' : ''].filter(Boolean).join(' ');
      const conn = idx < STORY.length - 1 ? '<div class="rail-connector" aria-hidden="true"></div>' : '';
      return `
        ${grpHtml}
        <button type="button" class="${cls}" data-step="${idx}">
          <span class="step-num">${s.num}</span>
          <span class="step-copy">
            <span class="step-name">${bi(s.shortTitle)}</span>
            <span class="step-tag">${bi(s.latencyTag)}</span>
          </span>
        </button>${conn}`;
    }).join('');
    els.stepList.innerHTML = html;
    const activeNode = els.stepList.querySelector('.step-node.on');
    if (activeNode && window.innerWidth <= 960) {
      activeNode.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }

  function renderIntro() {
    const s = STORY[state.step];
    const dict = D.UI[state.lang];
    const isMem = s.id === 'roofline'
      ? D.calcRoofline(state.chip, state.precision, state.sparse24, state.rooflineBatch).memBound
      : state.scenario === 'decode';
    const badgeClass = isMem ? 'mem-bound' : 'compute-bound';
    const verdict = isMem ? dict.memBound : dict.computeBound;

    els.intro.innerHTML = `
      <div class="step-meta">
        <span class="step-badge">STEP ${s.num} / 08</span>
        <span class="scenario-pill ${badgeClass}">${verdict}</span>
        <span class="scenario-pill">${D.CHIPS[state.chip].name}</span>
      </div>
      <h1>${bi(s.title)}</h1>
      <p class="ask">${bi(s.ask)}</p>
      <p class="gist">${bi(s.gist)}</p>`;
  }

  function renderCanvasAndLook() {
    const s = STORY[state.step];
    const dict = D.UI[state.lang];
    const lookHtml = `
      <div class="look-bar" id="look-trigger" role="button" tabindex="0" data-target="${s.lookTarget}">
        <b>${dict.lookLabel}</b>
        <span>${bi(s.look)}</span>
        <span class="look-hint-ico">◎ ${dict.lookPulseTip}</span>
      </div>`;
    els.canvasArea.innerHTML = lookHtml + DIAG.renderCanvas(state);
  }

  function renderAnchorStrip() {
    const s = STORY[state.step];
    const dict = D.UI[state.lang];
    const cards = ['h100', 'b200', 'rubin'].map((id) => {
      const chip = D.CHIPS[id];
      const a = s.anchors[id];
      const on = id === state.chip ? ' on' : '';
      return `
        <button type="button" class="anchor-card${on}" data-chip-pick="${id}">
          <span class="anchor-chip">
            <span>${chip.short}</span>
            <span class="yr">${chip.arch} · ${chip.year}</span>
          </span>
          <span class="anchor-metric">${bi(a.metric)}</span>
          <span class="anchor-detail">${bi(a.detail)}</span>
        </button>`;
    }).join('');

    const rubinFootnote = state.chip === 'rubin'
      ? `<p class="anchor-note" style="margin:7px 0 0;">* ${bi(D.CHIPS.rubin.disclosureNote)}</p>`
      : '';

    els.anchorArea.innerHTML = `
      <div class="anchor-inner">
        <div class="anchor-head">
          <h3>${dict.anchorTitle}</h3>
          <span class="anchor-note">${dict.anchorClickHint}</span>
        </div>
        <div class="anchor-grid">${cards}</div>
        ${rubinFootnote}
      </div>`;
  }

  function renderThink() {
    const s = STORY[state.step];
    const dict = D.UI[state.lang];
    els.thinkArea.innerHTML = `
      <details class="think" id="think-box">
        <summary>
          <b>${dict.thinkLabel}</b>
          <span>${bi(s.think)}</span>
          <span class="think-toggle" data-open="${dict.thinkOpen}" data-close="${dict.thinkClose}">${dict.thinkOpen}</span>
        </summary>
        <p>${bi(s.answer)}</p>
      </details>`;

    const box = document.getElementById('think-box');
    const tog = box.querySelector('.think-toggle');
    box.addEventListener('toggle', () => {
      tog.textContent = box.open ? dict.thinkClose : dict.thinkOpen;
    });
  }

  function renderCode() {
    const dialect = CODE.DIALECTS[state.dialect];
    const dict = D.UI[state.lang];
    els.codeFilename.textContent = dialect.filename;
    els.codeHint.textContent = state.dialect === 'triton' ? dict.codeHintTriton : dict.codeHintCuda;

    let firstActiveIdx = -1;
    const html = dialect.lines.map((line, i) => {
      const isStep = line.step === state.step;
      if (isStep && firstActiveIdx === -1) firstActiveIdx = i;
      const isHwHl = state.hoverHw && line.hw === state.hoverHw && !isStep;
      const cls = [
        'code-line',
        line.step !== null ? 'mapped' : '',
        isStep ? 'on' : '',
        isHwHl ? 'hw-hl' : '',
      ].filter(Boolean).join(' ');
      const attrs = line.step !== null ? `data-code-step="${line.step}" data-code-hw="${line.hw}"` : '';
      return `<button type="button" class="${cls}" ${attrs}><span class="ln">${i + 1}</span><span>${CODE.highlightLine(line.text, state.dialect)}</span></button>`;
    }).join('');
    els.codeLines.innerHTML = html;

    if (firstActiveIdx >= 0) {
      const node = els.codeLines.children[firstActiveIdx];
      if (node) node.scrollIntoView({ block: 'nearest' });
    }
  }

  function renderFooter() {
    const dict = D.UI[state.lang];
    els.stepCount.textContent = `${STORY[state.step].num} / 08`;
    els.btnPrev.disabled = state.step === 0;
    if (state.step < STORY.length - 1) {
      const nextStep = STORY[state.step + 1];
      els.nextLabel.textContent = dict.nextPrefix + bi(nextStep.shortTitle);
    } else {
      els.nextLabel.textContent = dict.finishStep;
    }
  }

  function renderDatapathOnly() {
    els.datapathBar.innerHTML = DIAG.renderDatapath(state);
  }

  function renderAll() {
    updateStaticI18n();
    renderRail();
    renderIntro();
    renderDatapathOnly();
    renderCanvasAndLook();
    renderAnchorStrip();
    renderThink();
    renderCode();
    renderFooter();
    if (els.drawer.open) renderDrawerBody();
  }

  function pulseLookTarget() {
    const targetName = STORY[state.step].lookTarget;
    const el = document.querySelector(`[data-look-target="${targetName}"]`) || els.datapathBar.querySelector('.dp-node.active');
    if (!el) return;
    el.classList.remove('look-pulse');
    void el.offsetWidth;
    el.classList.add('look-pulse');
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function goStep(idx) {
    const clamped = Math.max(0, Math.min(STORY.length - 1, idx));
    state.step = clamped;
    renderAll();
    document.getElementById('stage').scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setScenario(sc) {
    state.scenario = sc;
    state.selRow = 0;
    state.rooflineBatch = sc === 'decode' ? 1 : 512;
    renderAll();
  }

  function setChip(chipId) {
    state.chip = chipId;
    renderAll();
  }

  function setLang(l) {
    state.lang = l;
    try { localStorage.setItem('nvscope.v3.lang', l); } catch {}
    renderAll();
    TOUR.refresh();
  }

  // Reference Drawer rendering (Specs / GPU·TPU·Ascend / Glossary)
  function renderDrawerBody() {
    const dict = D.UI[state.lang];
    document.querySelectorAll('.drawer-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === state.drawerTab));

    if (state.drawerTab === 'specs') {
      const headers = state.lang === 'zh'
        ? ['GPU', '架构', '年份', 'SM', '显存', '带宽', 'L2', 'BF16 (TF)', 'FP8 (TF)', 'NVFP4 (TF)', 'NVLink', 'TDP']
        : ['GPU', 'Arch', 'Year', 'SMs', 'HBM', 'BW', 'L2', 'BF16 (TF)', 'FP8 (TF)', 'NVFP4 (TF)', 'NVLink', 'TDP'];
      const rows = D.FULL_SPECS.map((r) => `
        <tr>
          <td class="mono-col"><strong>${r.gpu}</strong></td>
          <td>${r.arch}</td>
          <td class="mono-col">${r.year}</td>
          <td class="mono-col">${r.sms}</td>
          <td class="mono-col">${r.hbm}</td>
          <td class="mono-col">${r.bw}</td>
          <td class="mono-col">${r.l2}</td>
          <td class="mono-col">${r.bf16}</td>
          <td class="mono-col">${r.fp8}</td>
          <td class="mono-col">${r.fp4}</td>
          <td class="mono-col">${r.nvlink}</td>
          <td class="mono-col">${r.tdp}</td>
        </tr>`).join('');
      els.drawerBody.innerHTML = `
        <p class="ref-note">${dict.drawerSpecsNote}</p>
        <div class="ref-table-wrap">
          <table class="ref-table">
            <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
      return;
    }

    if (state.drawerTab === 'compare') {
      const headers = state.lang === 'zh'
        ? ['对比维度', 'NVIDIA GPU (Hopper / Blackwell / Rubin)', 'Google TPU (v5p / v6e / v7)', '华为昇腾 Ascend (910B / 910C / 950)']
        : ['Dimension', 'NVIDIA GPU (Hopper / Blackwell / Rubin)', 'Google TPU (v5p / v6e / v7)', 'Huawei Ascend (910B / 910C / 950)'];
      const rows = D.ARCH_COMPARE.map((r) => `
        <tr>
          <td><strong>${bi(r.dim)}</strong></td>
          <td>${bi(r.nv)}</td>
          <td>${bi(r.tpu)}</td>
          <td>${bi(r.ascend)}</td>
        </tr>`).join('');
      els.drawerBody.innerHTML = `
        <p class="ref-note">${dict.drawerCompareNote}</p>
        <div class="ref-table-wrap">
          <table class="ref-table">
            <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
      return;
    }

    // Glossary tab
    const q = state.glossaryFilter.trim().toLowerCase();
    const items = D.GLOSSARY.filter((g) => {
      if (!q) return true;
      return g.term.toLowerCase().includes(q) || g.zh.toLowerCase().includes(q) || g.en.toLowerCase().includes(q);
    });
    const listHtml = items.length
      ? `<div class="glossary-grid">${items.map((g) => `
          <div class="glossary-item">
            <div class="glossary-term">${g.term}</div>
            <p class="glossary-def">${state.lang === 'zh' ? g.zh : g.en}</p>
          </div>`).join('')}</div>`
      : `<p class="ref-note">${dict.searchEmpty}</p>`;

    els.drawerBody.innerHTML = `
      <input type="search" id="glossary-input" class="glossary-search" value="${state.glossaryFilter.replace(/"/g, '&quot;')}" placeholder="${dict.drawerGlossaryPlaceholder}" />
      ${listHtml}`;

    const inp = document.getElementById('glossary-input');
    inp.addEventListener('input', (e) => {
      state.glossaryFilter = e.target.value;
      const curPos = e.target.selectionStart;
      renderDrawerBody();
      const nextInp = document.getElementById('glossary-input');
      nextInp.focus();
      nextInp.setSelectionRange(curPos, curPos);
    });
  }

  function openDrawer(tab) {
    state.drawerTab = tab;
    renderDrawerBody();
    if (!els.drawer.open) els.drawer.showModal();
  }

  // Event Wiring
  document.getElementById('scenario-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-scenario]');
    if (btn) setScenario(btn.dataset.scenario);
  });

  document.getElementById('chip-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-chip]');
    if (btn) setChip(btn.dataset.chip);
  });

  document.getElementById('lang-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-lang]');
    if (btn) setLang(btn.dataset.lang);
  });

  document.getElementById('code-mode-seg').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-dialect]');
    if (!btn) return;
    state.dialect = btn.dataset.dialect;
    updateStaticI18n();
    renderCode();
  });

  els.stepList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-step]');
    if (btn) goStep(Number(btn.dataset.step));
  });

  // Datapath interactive click & hover sync with Code
  els.datapathBar.addEventListener('click', (e) => {
    const node = e.target.closest('[data-step-jump]');
    if (!node) return;
    goStep(Number(node.dataset.stepJump));
  });
  els.datapathBar.addEventListener('mouseover', (e) => {
    const node = e.target.closest('[data-hw-block]');
    const nextHw = node ? node.dataset.hwBlock : null;
    if (nextHw !== state.hoverHw) {
      state.hoverHw = nextHw;
      renderCode();
    }
  });
  els.datapathBar.addEventListener('mouseleave', () => {
    if (state.hoverHw) {
      state.hoverHw = null;
      renderCode();
    }
  });

  // Code lines interactive click & hover sync with Hardware Datapath
  els.codeLines.addEventListener('click', (e) => {
    const line = e.target.closest('[data-code-step]');
    if (!line) return;
    goStep(Number(line.dataset.codeStep));
  });
  els.codeLines.addEventListener('mouseover', (e) => {
    const line = e.target.closest('[data-code-hw]');
    const nextHw = line ? line.dataset.codeHw : null;
    if (nextHw !== state.hoverHw) {
      state.hoverHw = nextHw;
      renderDatapathOnly();
    }
  });
  els.codeLines.addEventListener('mouseleave', () => {
    if (state.hoverHw) {
      state.hoverHw = null;
      renderDatapathOnly();
    }
  });

  // Canvas interactive delegation (matrix cells, look pulse, precision/sparsity, batch slider, chip cards)
  els.canvasArea.addEventListener('click', (e) => {
    const cell = e.target.closest('button[data-cell-r]');
    if (cell) {
      state.selRow = Number(cell.dataset.cellR);
      state.selCol = Number(cell.dataset.cellC);
      renderCanvasAndLook();
      return;
    }
    const lane = e.target.closest('[data-lane-k]');
    if (lane) {
      state.selCol = Number(lane.dataset.laneK);
      renderCanvasAndLook();
      return;
    }
    const batchPin = e.target.closest('[data-set-batch]');
    if (batchPin) {
      state.rooflineBatch = Number(batchPin.dataset.setBatch);
      renderCanvasAndLook();
      return;
    }
    const look = e.target.closest('#look-trigger');
    if (look) {
      pulseLookTarget();
      return;
    }
    const prec = e.target.closest('button[data-prec]');
    if (prec) {
      state.precision = prec.dataset.prec;
      renderIntro();
      renderCanvasAndLook();
      return;
    }
    const sp = e.target.closest('button[data-sparse]');
    if (sp) {
      state.sparse24 = sp.dataset.sparse === '1';
      renderIntro();
      renderCanvasAndLook();
      return;
    }
    const chipPick = e.target.closest('[data-chip-pick]');
    if (chipPick) {
      setChip(chipPick.dataset.chipPick);
    }
  });

  els.canvasArea.addEventListener('mouseover', (e) => {
    const look = e.target.closest('#look-trigger');
    if (look && !look.dataset.hovered) {
      look.dataset.hovered = '1';
      pulseLookTarget();
    }
  });
  els.canvasArea.addEventListener('mouseout', (e) => {
    const look = e.target.closest('#look-trigger');
    if (look && !look.contains(e.relatedTarget)) {
      delete look.dataset.hovered;
    }
  });

  els.canvasArea.addEventListener('input', (e) => {
    if (e.target.id === 'roofline-slider') {
      state.rooflineBatch = BATCH_STEPS[Number(e.target.value)] || 1;
      renderIntro();
      renderCanvasAndLook();
    }
  });

  // Anchor strip click switches chip globally
  els.anchorArea.addEventListener('click', (e) => {
    const card = e.target.closest('[data-chip-pick]');
    if (card) setChip(card.dataset.chipPick);
  });

  // Footer navigation
  document.getElementById('btn-restart').addEventListener('click', () => goStep(0));
  els.btnPrev.addEventListener('click', () => goStep(state.step - 1));
  els.btnNext.addEventListener('click', () => goStep(state.step < STORY.length - 1 ? state.step + 1 : 0));

  // Drawer & Tour triggers
  document.querySelectorAll('[data-drawer]').forEach((b) => {
    b.addEventListener('click', () => openDrawer(b.dataset.drawer));
  });
  document.querySelectorAll('.drawer-tabs button').forEach((b) => {
    b.addEventListener('click', () => {
      state.drawerTab = b.dataset.tab;
      renderDrawerBody();
    });
  });
  document.getElementById('drawer-close').addEventListener('click', () => els.drawer.close());
  els.drawer.addEventListener('click', (e) => {
    if (e.target === els.drawer) els.drawer.close();
  });
  document.getElementById('btn-tour').addEventListener('click', () => TOUR.start(() => state.lang));

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (TOUR.isActive() || els.drawer.open) return;
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (state.step < STORY.length - 1) goStep(state.step + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (state.step > 0) goStep(state.step - 1);
    }
  });

  // Initial render + Spotlight Tour on first visit
  renderAll();
  TOUR.maybeAutoStart(() => state.lang);
})();
