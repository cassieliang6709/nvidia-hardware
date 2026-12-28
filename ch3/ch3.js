// Chapter 3 state, rendering, slider-preset sync, keyboard shortcuts, and URL synchronization.

const $ = (selector) => document.querySelector(selector);

const state = {
  step: 0,
  chipId: 'h100',
  tab: 'pytorch',
  answerOpen: false,
  // Step 1: Bit anatomy
  bitFmt: 'fp8_e4m3',
  bits: bitsFromString(FLOAT_FORMATS.fp8_e4m3.defaultBits),
  // Step 2: Outlier collapse
  outFmt: 'int4',
  outlierVal: 8.0,
  // Step 3: Fine-grained scaling
  scaleScheme: 'per_tensor',
  // Step 4: Decode vs Prefill unpack tax
  regime: 'decode',
  // Step 5: FP32 accumulator swamping & DeepSeek-V3 promotion
  bigSum: 1024,
  smallDelta: 0.0625,
  promoNc: 4096,
  // Step 6: KV Cache VRAM ledger
  kvModel: 'llama70b',
  kvWPrec: 'w4',
  kvPrec: 'fp16',
  seqK: 32,
  batch: 8,
};

function view() {
  return { ...state, step: CH3_STEPS[state.step], chip: CHIPS[state.chipId] };
}

function storedLang() {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return 'zh';
  }
}

function readUrl() {
  const query = new URLSearchParams(location.search);
  lang = (query.get('lang') ?? storedLang() ?? 'zh').toLowerCase().startsWith('en') ? 'en' : 'zh';
  if (Object.hasOwn(CHIPS, query.get('chip'))) state.chipId = query.get('chip');
  const step = Number(query.get('step'));
  if (Number.isInteger(step) && step >= 1 && step <= CH3_STEPS.length) state.step = step - 1;
}

function writeUrl() {
  const query = new URLSearchParams({
    lang,
    chip: state.chipId,
    step: state.step + 1,
  });
  history.replaceState(null, '', '?' + query);
}

function segmented(name, label, options, current) {
  const buttons = options.map(
    ([value, text]) =>
      `<button type="button" data-key="${name}-${value}" data-${name}="${value}" aria-pressed="${value === current}">${text}</button>`,
  );
  return `<span class="seg" role="group" aria-label="${label}">${buttons.join('')}</span>`;
}

function renderHeader() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  document.title = ui('title') + ' · NVIDIA-Hardware';
  $('#brand').textContent = ui('title');
  const languages = [
    ['zh', '中文'],
    ['en', 'EN'],
  ];
  $('#controls').innerHTML =
    segmented('chip', ui('chip'), CHIP_IDS.map((id) => [id, CHIPS[id].name]), state.chipId) +
    segmented('lang', ui('language'), languages, lang);
  const drawers = Object.keys(CH3_DRAWERS).map(
    (name) => `<button type="button" data-key="open-${name}" data-drawer="${name}">${ui(name)}</button>`,
  );
  $('#links').innerHTML = drawers.join('');
}

function renderRail() {
  const stops = CH3_STEPS.map((step, i) => {
    const cls = i < state.step ? 'past' : '';
    const current = i === state.step ? 'aria-current="step"' : '';
    return `<li class="${cls}"><button type="button" data-key="step-${i}" data-step="${i}" ${current}><i>${i + 1}</i><span>${pick(step.name)}</span></button></li>`;
  });
  const last = state.step === CH3_STEPS.length - 1;
  $('#rail').setAttribute('aria-label', ui('steps'));
  $('#rail').innerHTML =
    `<ol>${stops.join('')}</ol>` +
    `<div><button type="button" data-key="back" data-step="${state.step - 1}" ${state.step === 0 ? 'disabled' : ''}>${ui('back')}</button>` +
    `<button type="button" class="primary" data-key="next" data-step="${last ? 0 : state.step + 1}">${ui(last ? 'restart' : 'next')}</button></div>`;
}

function renderLesson(v) {
  const say = (part) => v.step[part][lang](v);
  $('#intro').innerHTML = `<h2>${say('ask')}</h2><p>${say('gist')}</p>`;
  $('#lesson').innerHTML =
    `<button type="button" id="look" data-key="look"><b>${ui('look')}</b><span>${say('look')}</span></button>` +
    `<div class="think"><b>${ui('think')}</b><p>${say('think')}</p>` +
    `<details ${state.answerOpen ? 'open' : ''}><summary data-key="answer">${ui('answer')}</summary><p>${say('answer')}</p></details></div>`;
}

function codeLineHtml([text, owners], stepId, i) {
  const on = owners.includes(stepId) ? 'on' : '';
  const badges = owners.map((id) => CH3_STEPS.findIndex((s) => s.id === id) + 1).join(' ');
  const body = `<code>${highlightCode(text) || ' '}</code><small>${badges}</small>`;
  if (owners.length === 0) return `<div class="line">${body}</div>`;
  return `<button type="button" class="line ${on}" data-key="line-${i}" data-owners="${owners.join(' ')}">${body}</button>`;
}

function renderCode(v) {
  const tabs = Object.entries(CH3_CODE_TABS).map(([id, tab]) => [id, tab.name]);
  const lines = CH3_CODE_TABS[state.tab].lines(v.chip);
  $('#code').innerHTML =
    `<div class="code-head">${segmented('tab', ui('code'), tabs, state.tab)}</div>` +
    `<div class="lines">${lines.map((line, i) => codeLineHtml(line, v.step.id, i)).join('')}</div>`;
}

function focusedKey() {
  return document.activeElement?.closest?.('[data-key]')?.dataset.key;
}

function restoreFocus(key) {
  if (!key || focusedKey() === key) return;
  document.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

function render() {
  const key = focusedKey();
  const stageScroll = $('#stage').scrollLeft;
  const v = view();
  renderHeader();
  renderRail();
  renderLesson(v);
  $('#stage').innerHTML = stageHtml(v);
  $('#stage').scrollLeft = stageScroll;
  $('#inspector').innerHTML = inspectorHtml(v);
  $('#anchor').innerHTML = anchorHtml(v);
  renderCode(v);
  if (typeof renderChapters === 'function') {
    renderChapters('ch3', lang, state.chipId, state.step === CH3_STEPS.length - 1);
  }
  writeUrl();
  restoreFocus(key);
}

function revealActive() {
  const pairs = [
    ['#rail ol', '[aria-current]'],
    ['#code .lines', '.line.on'],
  ];
  for (const [box, item] of pairs) {
    const outer = $(box);
    const inner = outer?.querySelector(item);
    if (!inner) continue;
    const a = outer.getBoundingClientRect();
    const b = inner.getBoundingClientRect();
    if (box === '#code .lines') outer.scrollTop += b.top - a.top - 24;
    else outer.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }
}

function goTo(step) {
  if (step < 0 || step >= CH3_STEPS.length) return;
  state.step = step;
  state.answerOpen = false;
  render();
  revealActive();
}

function goToId(id) {
  const idx = CH3_STEPS.findIndex((s) => s.id === id);
  if (idx >= 0) goTo(idx);
}

function setLang(next) {
  lang = next;
  try {
    localStorage.setItem(LANG_KEY, next);
  } catch (error) {
    console.info('Language not saved:', error.message);
  }
  render();
}

function flash(selector) {
  const target = $('#stage').querySelector(selector);
  if (!target) return;
  target.classList.remove('flash');
  target.getBoundingClientRect();
  target.classList.add('flash');
  $('#stage').scrollIntoView({ block: 'nearest' });
}

function openDrawer(name) {
  const drawer = $('#drawer');
  drawer.innerHTML = drawerHtml(name, state.chipId);
  drawer.showModal();
}

// Smooth slider updates without destroying slider focus, while syncing paired preset buttons' aria-pressed!
function patchSlider(sliderId) {
  const v = view();
  const stageScroll = $('#stage').scrollLeft;
  $('#stage').innerHTML = stageHtml(v);
  $('#stage').scrollLeft = stageScroll;
  renderLesson(v);

  const fresh = document.createElement('div');
  fresh.innerHTML = inspectorHtml(v);

  // Sync every <output for="..."> in #inspector
  fresh.querySelectorAll('output[for]').forEach((newOut) => {
    const curOut = $(`#inspector output[for="${newOut.getAttribute('for')}"]`);
    if (curOut) curOut.innerHTML = newOut.innerHTML;
  });

  // Sync the right-hand .bars readout
  const newBars = fresh.querySelector('.bars');
  const curBars = $('#inspector .bars');
  if (newBars && curBars) curBars.innerHTML = newBars.innerHTML;

  // Sync any formula/budget paragraphs in .calc without touching slider inputs
  const newBudgets = [...fresh.querySelectorAll('.calc .budget')];
  const curBudgets = [...document.querySelectorAll('#inspector .calc .budget')];
  newBudgets.forEach((nb, i) => {
    if (curBudgets[i]) curBudgets[i].innerHTML = nb.innerHTML;
  });

  // Sync paired preset buttons' aria-pressed dynamically on drag
  if (sliderId === 'outlier-slider') {
    document.querySelectorAll('#inspector [data-opreset]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Math.abs(Number(btn.dataset.opreset) - state.outlierVal) < 1e-6));
    });
  } else if (sliderId === 'big-slider') {
    document.querySelectorAll('#inspector [data-big]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.big) === state.bigSum));
    });
  } else if (sliderId === 'seq-slider') {
    document.querySelectorAll('#inspector [data-seq]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.seq) === state.seqK));
    });
  } else if (sliderId === 'batch-slider') {
    document.querySelectorAll('#inspector [data-batch]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.batch) === state.batch));
    });
  }

  const slider = document.getElementById(sliderId);
  if (slider) slider.setAttribute('aria-valuetext', slider.value);
}

const CLICKS = [
  [
    '[data-bfmt]',
    (el) => {
      state.bitFmt = el.dataset.bfmt;
      state.bits = bitsFromString(FLOAT_FORMATS[state.bitFmt].defaultBits);
      render();
    },
  ],
  [
    '[data-bpreset]',
    (el) => {
      state.bits = makePresetBits(state.bitFmt, el.dataset.bpreset);
      render();
    },
  ],
  [
    '[data-bit]',
    (el) => {
      const idx = Number(el.dataset.bit);
      state.bits[idx] = state.bits[idx] ? 0 : 1;
      render();
    },
  ],
  ['[data-ofmt]', (el) => ((state.outFmt = el.dataset.ofmt), render())],
  ['[data-opreset]', (el) => ((state.outlierVal = Number(el.dataset.opreset)), render())],
  ['[data-scheme]', (el) => ((state.scaleScheme = el.dataset.scheme), render())],
  ['[data-regime]', (el) => ((state.regime = el.dataset.regime), render())],
  ['[data-big]', (el) => ((state.bigSum = Number(el.dataset.big)), render())],
  ['[data-promo]', (el) => ((state.promoNc = Number(el.dataset.promo)), render())],
  ['[data-kvmodel]', (el) => ((state.kvModel = el.dataset.kvmodel), render())],
  ['[data-kvw]', (el) => ((state.kvWPrec = el.dataset.kvw), render())],
  ['[data-kvp]', (el) => ((state.kvPrec = el.dataset.kvp), render())],
  ['[data-seq]', (el) => ((state.seqK = Number(el.dataset.seq)), render())],
  ['[data-batch]', (el) => ((state.batch = Number(el.dataset.batch)), render())],
  ['[data-chip]', (el) => ((state.chipId = el.dataset.chip), render())],
  ['[data-step]', (el) => goTo(Number(el.dataset.step))],
  ['[data-lang]', (el) => setLang(el.dataset.lang)],
  ['[data-tab]', (el) => ((state.tab = el.dataset.tab), render())],
  ['[data-owners]', (el) => goToId(nextStepForLine(el.dataset.owners.split(' '), CH3_STEPS[state.step].id))],
  ['#look', () => flash(CH3_STEPS[state.step].target)],
  ['[data-drawer]', (el) => openDrawer(el.dataset.drawer)],
  ['[data-close]', () => $('#drawer').close()],
];

document.addEventListener('click', (event) => {
  if (event.target === $('#drawer')) return $('#drawer').close();
  for (const [selector, handle] of CLICKS) {
    const el = event.target.closest(selector);
    if (el) return handle(el);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && $('#drawer').open) {
    $('#drawer').close();
    return;
  }
  if ($('#drawer').open || event.metaKey || event.ctrlKey || event.altKey) return;
  const el = event.target;
  if ((event.key === 'Enter' || event.key === ' ') && el.closest?.('svg [role="button"]')) {
    event.preventDefault();
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    return;
  }
  if (el.matches?.('input')) return;
  if (event.key === 'ArrowRight') goTo(state.step + 1);
  if (event.key === 'ArrowLeft') goTo(state.step - 1);
  if (/^[1-6]$/.test(event.key)) goTo(Number(event.key) - 1);
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'outlier-slider') {
    state.outlierVal = Number(event.target.value);
    patchSlider('outlier-slider');
  } else if (event.target.id === 'big-slider') {
    state.bigSum = Number(event.target.value);
    patchSlider('big-slider');
  } else if (event.target.id === 'delta-slider') {
    state.smallDelta = Number(event.target.value);
    patchSlider('delta-slider');
  } else if (event.target.id === 'seq-slider') {
    state.seqK = Number(event.target.value);
    patchSlider('seq-slider');
  } else if (event.target.id === 'batch-slider') {
    state.batch = Number(event.target.value);
    patchSlider('batch-slider');
  }
});

document.addEventListener(
  'toggle',
  (event) => {
    if (event.target.matches('.think details')) state.answerOpen = event.target.open;
  },
  true,
);

readUrl();
render();
revealActive();
