// Chapter 2 state, rendering, animations, keyboard shortcuts, and URL synchronization.

const $ = (selector) => document.querySelector(selector);

const state = {
  step: 0,
  chipId: 'h100',
  tab: 'pytorch',
  answerOpen: false,
  // Interactive toy states
  unit: 'tc',
  raceStep: 4,
  racePlaying: false,
  headDim: 128,
  prec: 'bf16',
  warpsPerSub: 4,
  divergent: false,
  regs: 32,
  stride: 1,
  swizzle: false,
  pipeMode: 'sync',
  fuseView: 'both',
  fuseRows: 4096,
};

let raceTimer = null;

function stopRace() {
  if (raceTimer) {
    clearInterval(raceTimer);
    raceTimer = null;
  }
  state.racePlaying = false;
}

function startRace() {
  stopRace();
  if (state.raceStep >= 16) state.raceStep = 0;
  state.racePlaying = true;
  render();
  raceTimer = setInterval(() => {
    if (state.raceStep >= 16) {
      stopRace();
      render();
      return;
    }
    state.raceStep += 1;
    renderStageAndInspector();
  }, 220);
}

function view() {
  return { ...state, step: CH2_STEPS[state.step], chip: CHIPS[state.chipId] };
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
  if (Number.isInteger(step) && step >= 1 && step <= CH2_STEPS.length) state.step = step - 1;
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
  const drawers = Object.keys(CH2_DRAWERS).map(
    (name) => `<button type="button" data-key="open-${name}" data-drawer="${name}">${ui(name)}</button>`,
  );
  $('#links').innerHTML = drawers.join('');
}

function renderRail() {
  const stops = CH2_STEPS.map((step, i) => {
    const cls = i < state.step ? 'past' : '';
    const current = i === state.step ? 'aria-current="step"' : '';
    return `<li class="${cls}"><button type="button" data-key="step-${i}" data-step="${i}" ${current}><i>${i + 1}</i><span>${pick(step.name)}</span></button></li>`;
  });
  const last = state.step === CH2_STEPS.length - 1;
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
  const badges = owners.map((id) => CH2_STEPS.findIndex((s) => s.id === id) + 1).join(' ');
  const body = `<code>${highlightCode(text) || ' '}</code><small>${badges}</small>`;
  if (owners.length === 0) return `<div class="line">${body}</div>`;
  return `<button type="button" class="line ${on}" data-key="line-${i}" data-owners="${owners.join(' ')}">${body}</button>`;
}

function renderCode(v) {
  const tabs = Object.entries(CH2_CODE_TABS).map(([id, tab]) => [id, tab.name]);
  const lines = CH2_CODE_TABS[state.tab].lines(v.chip);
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

function renderStageAndInspector() {
  const v = view();
  const stageScroll = $('#stage').scrollLeft;
  $('#stage').innerHTML = stageHtml(v);
  $('#stage').scrollLeft = stageScroll;
  $('#inspector').innerHTML = inspectorHtml(v);
  renderLesson(v);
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
    renderChapters('ch2', lang, state.chipId, state.step === CH2_STEPS.length - 1);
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
  if (step < 0 || step >= CH2_STEPS.length) return;
  stopRace();
  state.step = step;
  state.answerOpen = false;
  render();
  revealActive();
}

function goToId(id) {
  const idx = CH2_STEPS.findIndex((s) => s.id === id);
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

function patchSliderOnly(sliderId) {
  const v = view();
  $('#stage').innerHTML = stageHtml(v);
  renderLesson(v);
  const fresh = document.createElement('div');
  fresh.innerHTML = inspectorHtml(v);
  const out = fresh.querySelector('.slider output');
  if (out) $('#inspector .slider output').innerHTML = out.innerHTML;
  const bars = fresh.querySelector('.bars');
  if (bars) $('#inspector .bars').innerHTML = bars.innerHTML;
  const warn = fresh.querySelector('.warn-txt');
  const oldWarn = $('#inspector .warn-txt');
  if (warn && !oldWarn) $('#inspector .calc').appendChild(warn);
  if (!warn && oldWarn) oldWarn.remove();
  if (sliderId === 'regs-slider') {
    document.querySelectorAll('#inspector [data-reg]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.reg) === state.regs));
    });
  }
  const slider = document.getElementById(sliderId);
  if (slider) slider.setAttribute('aria-valuetext', slider.value);
}

const CLICKS = [
  [
    '[data-unit]',
    (el) => {
      state.unit = el.dataset.unit;
      render();
      flash(`[data-unit="${state.unit}"]`);
      $('#code .line.on')?.classList.add('flash');
    },
  ],
  [
    '[data-race]',
    (el) => {
      const act = el.dataset.race;
      if (act === 'play') return state.racePlaying ? (stopRace(), render()) : startRace();
      stopRace();
      if (act === 'step') state.raceStep = state.raceStep >= 16 ? 1 : state.raceStep + 1;
      if (act === 'reset') state.raceStep = 0;
      render();
    },
  ],
  ['[data-dim]', (el) => ((state.headDim = Number(el.dataset.dim)), render())],
  ['[data-prec]', (el) => ((state.prec = el.dataset.prec), render())],
  ['[data-div]', (el) => ((state.divergent = el.dataset.div === 'true'), render())],
  ['[data-reg]', (el) => ((state.regs = Number(el.dataset.reg)), render())],
  ['[data-stride]', (el) => ((state.stride = Number(el.dataset.stride)), render())],
  ['[data-swizzle]', (el) => ((state.swizzle = el.dataset.swizzle === 'true'), render())],
  ['[data-pipe]', (el) => ((state.pipeMode = el.dataset.pipe), render())],
  ['[data-fview]', (el) => ((state.fuseView = el.dataset.fview), render())],
  ['[data-frows]', (el) => ((state.fuseRows = Number(el.dataset.frows)), render())],
  ['[data-chip]', (el) => ((state.chipId = el.dataset.chip), render())],
  ['[data-step]', (el) => goTo(Number(el.dataset.step))],
  ['[data-lang]', (el) => setLang(el.dataset.lang)],
  ['[data-tab]', (el) => ((state.tab = el.dataset.tab), render())],
  ['[data-owners]', (el) => goToId(nextStepForLine(el.dataset.owners.split(' '), CH2_STEPS[state.step].id))],
  ['#look', () => flash(CH2_STEPS[state.step].target)],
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
  if (/^[1-8]$/.test(event.key)) goTo(Number(event.key) - 1);
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'warps-slider') {
    state.warpsPerSub = Number(event.target.value);
    patchSliderOnly('warps-slider');
  } else if (event.target.id === 'regs-slider') {
    state.regs = Number(event.target.value);
    patchSliderOnly('regs-slider');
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
