// State, rendering and events. Everything visible is a function of `state`.

const $ = (selector) => document.querySelector(selector);

const state = {
  step: 0,
  scene: 'decode',
  chipId: 'h100',
  row: 0,
  token: 0,
  sparse: false,
  tokens: 1, // roofline slider; follows the scenario until dragged
  tab: 'pytorch',
  answerOpen: false,
};

const phone = matchMedia('(max-width: 760px)');

function view() {
  const { toyTokens } = SCENES[state.scene];
  return { ...state, step: STEPS[state.step], chip: CHIPS[state.chipId], toyTokens, compact: phone.matches };
}

function storedLang() {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return 'zh'; // storage blocked: default language
  }
}

function readUrl() {
  const query = new URLSearchParams(location.search);
  lang = (query.get('lang') ?? storedLang() ?? 'zh').toLowerCase().startsWith('en') ? 'en' : 'zh';
  if (Object.hasOwn(SCENES, query.get('scene'))) state.scene = query.get('scene');
  if (Object.hasOwn(CHIPS, query.get('chip'))) state.chipId = query.get('chip');
  const step = Number(query.get('step'));
  if (Number.isInteger(step) && step >= 1 && step <= STEPS.length) state.step = step - 1;
  state.tokens = SCENES[state.scene].realTokens;
}

function writeUrl() {
  const query = new URLSearchParams({
    lang,
    scene: state.scene,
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
  const scenes = [
    ['decode', 'Decode<small> (Batch=1)</small>'],
    ['prefill', 'Prefill<small> (Prompt)</small>'],
  ];
  const languages = [
    ['zh', '中文'],
    ['en', 'EN'],
  ];
  $('#controls').innerHTML =
    segmented('scene', ui('scene'), scenes, state.scene) +
    segmented('chip', ui('chip'), CHIP_IDS.map((id) => [id, CHIPS[id].name]), state.chipId) +
    segmented('lang', ui('language'), languages, lang);
  const drawers = Object.keys(DRAWERS).map(
    (name) => `<button type="button" data-key="open-${name}" data-drawer="${name}">${ui(name)}</button>`,
  );
  $('#links').innerHTML =
    drawers.join('') + `<button type="button" data-key="tour" data-tour-start>${ui('tour')}</button>`;
}

function renderRail() {
  const stops = STEPS.map((step, i) => {
    const cls = i < state.step ? 'past' : '';
    const current = i === state.step ? 'aria-current="step"' : '';
    return `<li class="${cls}"><button type="button" data-key="step-${i}" data-step="${i}" ${current}><i>${i + 1}</i><span>${pick(step.name)}</span></button></li>`;
  });
  const last = state.step === STEPS.length - 1;
  $('#rail').setAttribute('aria-label', ui('steps'));
  $('#rail').innerHTML =
    `<ol>${stops.join('')}</ol>` +
    `<div><button type="button" data-key="back" data-step="${state.step - 1}" ${state.step === 0 ? 'disabled' : ''}>${ui('back')}</button>` +
    `<button type="button" class="primary" data-key="next" data-step="${last ? 0 : state.step + 1}">${ui(last ? 'restart' : 'next')}</button></div>`;
}

function stageHtml(v) {
  if (v.step.id === 'roof') return rooflineSvg(v);
  if (v.step.id === 'scale') return scaleSvg(v);
  return pipelineSvg(v);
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
  const badges = owners.map((id) => STEPS.findIndex((s) => s.id === id) + 1).join(' ');
  const body = `<code>${highlightCode(text) || ' '}</code><small>${badges}</small>`;
  if (owners.length === 0) return `<div class="line">${body}</div>`;
  return `<button type="button" class="line ${on}" data-key="line-${i}" data-owners="${owners.join(' ')}">${body}</button>`;
}

function renderCode(v) {
  const tabs = Object.entries(CODE_TABS).map(([id, tab]) => [id, tab.name]);
  const lines = CODE_TABS[state.tab].lines(v.chip);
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
    renderChapters('ch1', lang, state.chipId, state.step === STEPS.length - 1);
  }
  writeUrl();
  restoreFocus(key);
}

// On narrow screens the diagram and rail scroll sideways; keep the active part in view.
function revealActive() {
  const pairs = [
    ['#stage', '.block.active, .pack.mine, .roof-dot'],
    ['#rail ol', '[aria-current]'],
    ['#code .lines', '.line.on'],
  ];
  for (const [box, item] of pairs) {
    const outer = $(box);
    const inner = outer.querySelector(item);
    if (!inner) continue;
    const a = outer.getBoundingClientRect();
    const b = inner.getBoundingClientRect();
    if (box === '#code .lines') outer.scrollTop += b.top - a.top - 24;
    else outer.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }
}

function goTo(step) {
  if (step < 0 || step >= STEPS.length) return;
  state.step = step;
  state.answerOpen = false;
  if (STEPS[step].id !== 'tc') state.sparse = false;
  render();
  revealActive();
}

function goToId(id) {
  goTo(STEPS.findIndex((step) => step.id === id));
}

function setScene(scene) {
  state.scene = scene;
  state.token = 0;
  state.tokens = SCENES[scene].realTokens;
  render();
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

function selectCell({ cell: kind, r, c }) {
  if (kind !== 'x') state.row = Number(r);
  if (kind !== 'w') state.token = Number(c);
  render();
}

function flash(selector) {
  const target = $('#stage').querySelector(selector);
  if (!target) return;
  target.classList.remove('flash');
  target.getBoundingClientRect(); // restart the animation
  target.classList.add('flash');
  $('#stage').scrollIntoView({ block: 'nearest' });
}

function clickBlock(id) {
  const stepId = STEPS[state.step].id;
  // HBM is also where write-back lands, so clicking it there keeps the current step.
  if (blockOfStep(stepId) !== id) goToId(id);
  flash(`[data-block="${id}"]`);
  $('#code .line.on')?.classList.add('flash');
}

function openDrawer(name) {
  const drawer = $('#drawer');
  drawer.innerHTML = drawerHtml(name, state.chipId);
  drawer.showModal();
}

// [selector, handler], first match wins. Cells sit above blocks, so they come first.
const CLICKS = [
  ['[data-cell]', (el) => selectCell(el.dataset)],
  ['.block', (el) => clickBlock(el.dataset.block)],
  ['[data-chip]', (el) => ((state.chipId = el.dataset.chip), render())],
  ['[data-step]', (el) => goTo(Number(el.dataset.step))],
  ['[data-scene]', (el) => setScene(el.dataset.scene)],
  ['[data-lang]', (el) => setLang(el.dataset.lang)],
  ['[data-tab]', (el) => ((state.tab = el.dataset.tab), render())],
  ['[data-sparse]', (el) => ((state.sparse = el.dataset.sparse === 'true'), render())],
  ['[data-owners]', (el) => goToId(nextStepForLine(el.dataset.owners.split(' '), STEPS[state.step].id))],
  ['#look', () => flash(STEPS[state.step].target)],
  ['[data-drawer]', (el) => openDrawer(el.dataset.drawer)],
  ['[data-tour-start]', () => startTour()],
  ['[data-close]', () => $('#drawer').close()],
];

document.addEventListener('click', (event) => {
  if (event.target === $('#drawer')) return $('#drawer').close(); // backdrop
  for (const [selector, handle] of CLICKS) {
    const el = event.target.closest(selector);
    if (el) return handle(el);
  }
});

document.addEventListener('keydown', (event) => {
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
});

document.addEventListener('input', (event) => {
  if (event.target.id !== 'tokens') return;
  state.tokens = Math.round(2 ** Number(event.target.value));
  renderRoofOnly();
});

// Replacing the slider mid-drag would drop the pointer, so patch around it.
function renderRoofOnly() {
  const v = view();
  $('#stage').innerHTML = stageHtml(v);
  const fresh = document.createElement('div');
  fresh.innerHTML = inspectorHtml(v);
  for (const part of ['output', '.verdict', '.bars']) {
    $('#inspector ' + part).innerHTML = fresh.querySelector(part).innerHTML;
  }
  $('#tokens').setAttribute('aria-valuetext', String(v.tokens));
}

document.addEventListener(
  'toggle',
  (event) => {
    if (event.target.matches('.think details')) state.answerOpen = event.target.open;
  },
  true,
);

phone.addEventListener('change', render);

readUrl();
render();
revealActive();
if (!tourSeen()) startTour();
