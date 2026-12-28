// Chapter 4 state, rendering, animation timer, slider-preset sync, keyboard shortcuts, and URL synchronization.

const $ = (selector) => document.querySelector(selector);

const state = {
  step: 0,
  chipId: 'h100',
  tab: 'pytorch',
  answerOpen: false,
  // Step 1: Bandwidth ladder
  sizeMB: 16,
  // Step 2: Collective primitives tick-by-tick
  collOp: 'allreduce',
  collTopo: 'ring',
  collTick: 0,
  collPlaying: false,
  // Step 3: TP / PP / EP
  parMode: 'tp',
  ppMicrobatches: 4,
  epSkew: 'balanced',
  // Step 4: SM Contention
  smStrat: 'nccl_sm',
  ncclSMs: 16,
  // Step 5: Overlap & DualPipe
  ovMode: 'chunked',
  ovChunks: 4,
  // Step 6: PD Disaggregation
  pdMode: 'colocated',
  pdSeqK: 32,
  pdKvPrec: 'fp16',
  pdFabric: 'ib_ndr',
};

let collTimer = null;

function stopCollAnim() {
  if (collTimer) {
    clearInterval(collTimer);
    collTimer = null;
  }
  state.collPlaying = false;
}

function startCollAnim() {
  stopCollAnim();
  const maxT = collectiveMaxTick(state.collOp, state.collTopo);
  if (state.collTick >= maxT) state.collTick = 0;
  state.collPlaying = true;
  render();
  collTimer = setInterval(() => {
    const limit = collectiveMaxTick(state.collOp, state.collTopo);
    if (state.collTick >= limit) {
      stopCollAnim();
      render();
      return;
    }
    state.collTick += 1;
    const v = view();
    const stageScroll = $('#stage').scrollLeft;
    $('#stage').innerHTML = stageHtml(v);
    $('#stage').scrollLeft = stageScroll;
    $('#inspector').innerHTML = inspectorHtml(v);
    renderLesson(v);
  }, 750);
}

function view() {
  return { ...state, step: CH4_STEPS[state.step], chip: CHIPS[state.chipId] };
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
  if (Number.isInteger(step) && step >= 1 && step <= CH4_STEPS.length) state.step = step - 1;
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
  const drawers = Object.keys(CH4_DRAWERS).map(
    (name) => `<button type="button" data-key="open-${name}" data-drawer="${name}">${ui(name)}</button>`,
  );
  $('#links').innerHTML = drawers.join('');
}

function renderRail() {
  const stops = CH4_STEPS.map((step, i) => {
    const cls = i < state.step ? 'past' : '';
    const current = i === state.step ? 'aria-current="step"' : '';
    return `<li class="${cls}"><button type="button" data-key="step-${i}" data-step="${i}" ${current}><i>${i + 1}</i><span>${pick(step.name)}</span></button></li>`;
  });
  const last = state.step === CH4_STEPS.length - 1;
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
  const badges = owners.map((id) => CH4_STEPS.findIndex((s) => s.id === id) + 1).join(' ');
  const body = `<code>${highlightCode(text) || ' '}</code><small>${badges}</small>`;
  if (owners.length === 0) return `<div class="line">${body}</div>`;
  return `<button type="button" class="line ${on}" data-key="line-${i}" data-owners="${owners.join(' ')}">${body}</button>`;
}

function renderCode(v) {
  const tabs = Object.entries(CH4_CODE_TABS).map(([id, tab]) => [id, tab.name]);
  const lines = CH4_CODE_TABS[state.tab].lines(v.chip);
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
    renderChapters('ch4', lang, state.chipId, state.step === CH4_STEPS.length - 1);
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
  if (step < 0 || step >= CH4_STEPS.length) return;
  stopCollAnim();
  state.step = step;
  state.answerOpen = false;
  render();
  revealActive();
}

function goToId(id) {
  const idx = CH4_STEPS.findIndex((s) => s.id === id);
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

// Smooth slider updates without destroying slider focus, syncing paired preset buttons' aria-pressed!
function patchSlider(sliderId) {
  const v = view();
  const stageScroll = $('#stage').scrollLeft;
  $('#stage').innerHTML = stageHtml(v);
  $('#stage').scrollLeft = stageScroll;
  renderLesson(v);

  const fresh = document.createElement('div');
  fresh.innerHTML = inspectorHtml(v);

  fresh.querySelectorAll('output[for]').forEach((newOut) => {
    const curOut = $(`#inspector output[for="${newOut.getAttribute('for')}"]`);
    if (curOut) curOut.innerHTML = newOut.innerHTML;
  });

  const newBars = fresh.querySelector('.bars');
  const curBars = $('#inspector .bars');
  if (newBars && curBars) curBars.innerHTML = newBars.innerHTML;

  const newBudgets = [...fresh.querySelectorAll('.calc .budget')];
  const curBudgets = [...document.querySelectorAll('#inspector .calc .budget')];
  newBudgets.forEach((nb, i) => {
    if (curBudgets[i]) curBudgets[i].innerHTML = nb.innerHTML;
  });

  // Sync paired preset buttons' aria-pressed dynamically on drag
  if (sliderId === 'size-slider') {
    document.querySelectorAll('#inspector [data-size]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.size) === state.sizeMB));
    });
  } else if (sliderId === 'nccl-sm-slider') {
    document.querySelectorAll('#inspector [data-ncclsm]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.ncclsm) === state.ncclSMs));
    });
  } else if (sliderId === 'chunks-slider') {
    document.querySelectorAll('#inspector [data-chunks]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.chunks) === state.ovChunks));
    });
  }

  const slider = document.getElementById(sliderId);
  if (slider) slider.setAttribute('aria-valuetext', slider.value);
}

const CLICKS = [
  ['[data-size]', (el) => ((state.sizeMB = Number(el.dataset.size)), render())],
  [
    '[data-collop]',
    (el) => {
      stopCollAnim();
      state.collOp = el.dataset.collop;
      state.collTick = 0;
      render();
    },
  ],
  [
    '[data-colltopo]',
    (el) => {
      stopCollAnim();
      state.collTopo = el.dataset.colltopo;
      state.collTick = 0;
      render();
    },
  ],
  [
    '[data-collact]',
    (el) => {
      const act = el.dataset.collact;
      const maxT = collectiveMaxTick(state.collOp, state.collTopo);
      if (act === 'play') {
        if (state.collPlaying) {
          stopCollAnim();
          render();
        } else {
          startCollAnim();
        }
      } else if (act === 'step') {
        stopCollAnim();
        state.collTick = state.collTick >= maxT ? 0 : state.collTick + 1;
        render();
      } else if (act === 'reset') {
        stopCollAnim();
        state.collTick = 0;
        render();
      }
    },
  ],
  ['[data-parmode]', (el) => ((state.parMode = el.dataset.parmode), render())],
  ['[data-ppmb]', (el) => ((state.ppMicrobatches = Number(el.dataset.ppmb)), render())],
  ['[data-epskew]', (el) => ((state.epSkew = el.dataset.epskew), render())],
  ['[data-smstrat]', (el) => ((state.smStrat = el.dataset.smstrat), render())],
  ['[data-ncclsm]', (el) => ((state.ncclSMs = Number(el.dataset.ncclsm)), render())],
  ['[data-ovmode]', (el) => ((state.ovMode = el.dataset.ovmode), render())],
  ['[data-chunks]', (el) => ((state.ovChunks = Number(el.dataset.chunks)), render())],
  ['[data-pdmode]', (el) => ((state.pdMode = el.dataset.pdmode), render())],
  ['[data-pdseq]', (el) => ((state.pdSeqK = Number(el.dataset.pdseq)), render())],
  ['[data-pdkv]', (el) => ((state.pdKvPrec = el.dataset.pdkv), render())],
  ['[data-pdfab]', (el) => ((state.pdFabric = el.dataset.pdfab), render())],
  ['[data-chip]', (el) => ((state.chipId = el.dataset.chip), render())],
  ['[data-step]', (el) => goTo(Number(el.dataset.step))],
  ['[data-lang]', (el) => setLang(el.dataset.lang)],
  ['[data-tab]', (el) => ((state.tab = el.dataset.tab), render())],
  ['[data-owners]', (el) => goToId(nextStepForLine(el.dataset.owners.split(' '), CH4_STEPS[state.step].id))],
  ['#look', () => flash(CH4_STEPS[state.step].target)],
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
  if (el.matches?.('input')) return;
  if (event.key === 'ArrowRight') goTo(state.step + 1);
  if (event.key === 'ArrowLeft') goTo(state.step - 1);
  if (/^[1-6]$/.test(event.key)) goTo(Number(event.key) - 1);
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'size-slider') {
    state.sizeMB = Number(event.target.value);
    patchSlider('size-slider');
  } else if (event.target.id === 'nccl-sm-slider') {
    state.ncclSMs = Number(event.target.value);
    patchSlider('nccl-sm-slider');
  } else if (event.target.id === 'chunks-slider') {
    state.ovChunks = Number(event.target.value);
    patchSlider('chunks-slider');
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
