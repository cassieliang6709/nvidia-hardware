// Spotlight tour: dims the page, cuts a hole around one element, explains it in two lines.

const TOUR_KEY = 'nvidia-hardware.v3.tour';
const TOUR_STEPS = [
  {
    at: '#rail',
    title: { zh: '一条线，8 步', en: 'One line, 8 steps' },
    text: {
      zh: '同一份数据从 HBM 出发，走完整颗 GPU。点任意一站，或用键盘 ← →。',
      en: 'The same data leaves HBM and crosses the whole GPU. Click any stop, or use ← →.',
    },
  },
  {
    at: '#stage',
    title: { zh: '数据走到哪，哪里亮', en: 'The active unit lights up' },
    text: {
      zh: '蓝色是权重，橙色是输入，绿色是输出。每个数和每个硬件块都能点。',
      en: 'Blue is weights, orange is input, green is output. Every number and every block is clickable.',
    },
  },
  {
    at: '#inspector',
    title: { zh: '算式和等待时间', en: 'The math and the wait' },
    text: {
      zh: '选中哪个数，这里就列出它的算式，再比较取数和计算各花多久。',
      en: 'Pick a number to see its arithmetic here, and how long fetching takes next to computing.',
    },
  },
  {
    at: '#code',
    title: { zh: '代码对着硬件看', en: 'Code matched to hardware' },
    text: {
      zh: '点一行代码，跳到执行它的硬件。点硬件块，对应的代码行会高亮。',
      en: 'Click a line to jump to the unit that runs it. Click a unit to highlight its lines.',
    },
  },
  {
    at: '#controls',
    title: { zh: '换场景，换芯片', en: 'Switch scenario or chip' },
    text: {
      zh: '切到 Prefill，看瓶颈怎么从内存变成算力。换芯片，数字跟着变。',
      en: 'Switch to Prefill and the bottleneck moves from memory to compute. Change the chip and the numbers follow.',
    },
  },
  {
    at: '#lesson',
    title: { zh: '每步想一个问题', en: 'One question per step' },
    text: {
      zh: '点「看这里」会圈出图上的位置。想好了再看答案。',
      en: 'Look here points at the spot on the diagram. Answer the question first, then open it.',
    },
  },
];

const tour = { index: -1, spot: null, card: null, returnTo: null };

function tourSeen() {
  try {
    return localStorage.getItem(TOUR_KEY) === '1';
  } catch {
    return true; // storage blocked: never auto-open on every visit
  }
}

function rememberTour() {
  try {
    localStorage.setItem(TOUR_KEY, '1');
  } catch (error) {
    console.info('Tour state not saved:', error.message);
  }
}

function startTour() {
  if (tour.spot) return;
  tour.returnTo = document.activeElement;
  tour.spot = document.createElement('div');
  tour.spot.className = 'tour-spot';
  tour.card = document.createElement('div');
  tour.card.className = 'tour-card';
  tour.card.setAttribute('role', 'dialog');
  tour.card.setAttribute('aria-modal', 'true');
  tour.card.setAttribute('aria-labelledby', 'tour-title');
  tour.card.addEventListener('click', onTourClick);
  document.body.append(tour.spot, tour.card);
  document.querySelectorAll('body > header, body > main, body > nav').forEach((el) => (el.inert = true));
  addEventListener('keydown', onTourKey, true);
  addEventListener('resize', placeTour);
  addEventListener('scroll', placeTour, { passive: true });
  showTour(0);
}

function endTour() {
  tour.spot.remove();
  tour.card.remove();
  tour.spot = null;
  tour.card = null;
  document.querySelectorAll('[inert]').forEach((el) => (el.inert = false));
  removeEventListener('keydown', onTourKey, true);
  removeEventListener('resize', placeTour);
  removeEventListener('scroll', placeTour);
  rememberTour();
  scrollTo({ top: 0 });
  tour.returnTo?.focus?.({ preventScroll: true });
}

function showTour(index) {
  tour.index = index;
  const step = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  tour.card.innerHTML =
    `<h2 id="tour-title">${pick(step.title)}</h2><p>${pick(step.text)}</p>` +
    `<div><span>${index + 1} / ${TOUR_STEPS.length}</span>` +
    (last ? '' : `<button type="button" data-tour="skip">${ui('skip')}</button>`) +
    (index > 0 ? `<button type="button" data-tour="back">${ui('back')}</button>` : '') +
    `<button type="button" class="primary" data-tour="next">${ui(last ? 'done' : 'next')}</button></div>`;
  document.querySelector(step.at).scrollIntoView({ block: 'center' });
  placeTour();
  tour.card.querySelector('.primary').focus({ preventScroll: true });
}

function moveTour(delta) {
  const index = tour.index + delta;
  if (index >= TOUR_STEPS.length) return endTour();
  if (index >= 0) showTour(index);
}

function onTourClick(event) {
  const action = event.target.closest('[data-tour]')?.dataset.tour;
  if (action === 'skip') endTour();
  if (action === 'next') moveTour(1);
  if (action === 'back') moveTour(-1);
}

function onTourKey(event) {
  const actions = { Escape: endTour, ArrowRight: () => moveTour(1), ArrowLeft: () => moveTour(-1) };
  const action = actions[event.key];
  if (!action) return;
  event.preventDefault();
  event.stopPropagation();
  action();
}

// First side with room wins: below, above, left, right; otherwise overlap the bottom edge.
function cardPosition(hole, card) {
  const gap = 14;
  const edge = 12;
  const clampX = (x) => Math.max(edge, Math.min(x, innerWidth - card.width - edge));
  const clampY = (y) => Math.max(edge, Math.min(y, innerHeight - card.height - edge));
  if (hole.bottom + gap + card.height < innerHeight) return [clampX(hole.left), hole.bottom + gap];
  if (hole.top - gap - card.height > 0) return [clampX(hole.left), hole.top - gap - card.height];
  if (hole.left - gap - card.width > 0) return [hole.left - gap - card.width, clampY(hole.top)];
  if (hole.right + gap + card.width < innerWidth) return [hole.right + gap, clampY(hole.top)];
  return [clampX(hole.left), innerHeight - card.height - edge];
}

function placeTour() {
  const target = document.querySelector(TOUR_STEPS[tour.index].at).getBoundingClientRect();
  const pad = 6;
  const hole = {
    left: Math.max(4, target.left - pad),
    top: Math.max(4, target.top - pad),
    right: Math.min(innerWidth - 4, target.right + pad),
    bottom: Math.min(innerHeight - 4, target.bottom + pad),
  };
  Object.assign(tour.spot.style, {
    left: hole.left + 'px',
    top: hole.top + 'px',
    width: hole.right - hole.left + 'px',
    height: hole.bottom - hole.top + 'px',
  });
  const [x, y] = cardPosition(hole, tour.card.getBoundingClientRect());
  tour.card.style.left = x + 'px';
  tour.card.style.top = y + 'px';
}
