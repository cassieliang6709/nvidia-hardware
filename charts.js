// Pictures for the last two steps: the roofline, and the three chips at relative scale.

const ROOF = { left: 58, right: 930, top: 20, bottom: 322, minX: 1, maxX: 16384, minY: 1, maxY: 40000, titleGap: 34 };

// Phones get a narrower plot so the knee stays on screen without scrolling.
function sizeRoof(compact) {
  ROOF.right = compact ? 500 : 930;
  ROOF.titleGap = compact ? 52 : 34; // phone text is larger, so the title sits lower
}
function roofX(intensity) {
  const t = Math.log(intensity / ROOF.minX) / Math.log(ROOF.maxX / ROOF.minX);
  return ROOF.left + t * (ROOF.right - ROOF.left);
}
function roofY(tflops) {
  const t = Math.log(tflops / ROOF.minY) / Math.log(ROOF.maxY / ROOF.minY);
  return ROOF.bottom - t * (ROOF.bottom - ROOF.top);
}

function roofPath(chip) {
  const peak = chip.fp8 * 1000;
  const knee = kneeOf(chip);
  return (
    `M${roofX(1)} ${roofY(chip.bwTBs)}` +
    `L${roofX(knee)} ${roofY(peak)}L${ROOF.right} ${roofY(peak)}`
  );
}

function roofAxes() {
  const xs = [1, 10, 100, 1000, 10000];
  const ys = [1, 10, 100, 1000, 10000];
  return (
    xs
      .map(
        (x) =>
          `<path class="tick" d="M${roofX(x)} ${ROOF.top}V${ROOF.bottom}"/>` +
          svgText(roofX(x), ROOF.bottom + 16, 'axis', num(x), 'middle'),
      )
      .join('') +
    ys
      .map(
        (y) =>
          `<path class="tick" d="M${ROOF.left} ${roofY(y)}H${ROOF.right}"/>` +
          svgText(ROOF.left - 8, roofY(y) + 4, 'axis', num(y), 'end'),
      )
      .join('') +
    svgText(ROOF.right, ROOF.bottom + ROOF.titleGap, 'axis', ui('axisX'), 'end') +
    svgText(ROOF.left, 10, 'axis', ui('axisY'))
  );
}

function roofLine(v, id) {
  const chip = CHIPS[id];
  const mine = id === v.chipId;
  const label = svgText(ROOF.right - 4, roofY(chip.fp8 * 1000) - 7, 'roof-name', chip.name, 'end');
  return `<g class="roof ${mine ? 'mine' : ''}" data-chip="${id}"><path class="hit" d="${roofPath(chip)}"/><path class="line" d="${roofPath(chip)}"/>${label}</g>`;
}

function rooflineSvg(v) {
  sizeRoof(v.compact);
  const knee = kneeOf(v.chip);
  const peak = v.chip.fp8 * 1000;
  const intensity = intensityOf(v.tokens);
  const reach = Math.min(peak, v.chip.bwTBs * intensity);
  const x = roofX(intensity);
  const y = roofY(reach);
  const others = CHIP_IDS.filter((id) => id !== v.chipId);
  const bound = intensity < knee ? 'memoryBound' : 'computeBound';
  const flip = x > (ROOF.left + ROOF.right) / 2; // keep the label inside the plot
  return (
    `<svg class="chip roofline" viewBox="0 -6 ${ROOF.right + 32} ${ROOF.bottom + ROOF.titleGap + 16}" role="img" aria-label="Roofline">` +
    `<rect class="zone-mem" x="${ROOF.left}" y="${ROOF.top}" width="${roofX(knee) - ROOF.left}" height="${ROOF.bottom - ROOF.top}"/>` +
    roofAxes() +
    others.map((id) => roofLine(v, id)).join('') +
    roofLine(v, v.chipId) +
    `<path class="knee" d="M${roofX(knee)} ${roofY(peak)}V${ROOF.bottom}"/>` +
    svgText(roofX(knee) + 7, ROOF.bottom - 9, 'knee-label', `${num(knee)} FLOP/Byte`) +
    `<path class="drop" d="M${x} ${y}V${ROOF.bottom}"/>` +
    `<circle class="roof-dot" cx="${x}" cy="${y}" r="8"/>` +
    svgText(
      x + (flip ? -14 : 14),
      flip ? (y + ROOF.bottom) / 2 : y + 26,
      'dot-label',
      `${ui(bound)} · ${num(reach, reach < 100 ? 1 : 0)} TFLOPS`,
      flip ? 'end' : 'start',
    ) +
    '</svg>'
  );
}

const SM_PITCH = 10;

function dieSquares(count, columns, x, y, markFirst) {
  let html = '';
  for (let i = 0; i < count; i++) {
    const px = x + (i % columns) * SM_PITCH;
    const py = y + Math.floor(i / columns) * SM_PITCH;
    const cls = markFirst && i === 0 ? 'sm sm-toy' : 'sm';
    html += `<rect class="${cls}" x="${px}" y="${py}" width="8" height="8"/>`;
  }
  return html;
}

// Same SM square size everywhere, so package area compares fairly by SM count.
function packageDrawing(chip, centre) {
  const perDie = chip.sms / chip.dies;
  const columns = chip.dies === 1 ? 12 : 8;
  const rows = Math.ceil(perDie / columns);
  const dieW = columns * SM_PITCH + 14;
  const dieH = rows * SM_PITCH + 14;
  const totalW = chip.dies * dieW + (chip.dies - 1) * 6;
  const left = centre - totalW / 2;
  const top = 128 - dieH / 2;
  let html = '';
  for (let d = 0; d < chip.dies; d++) {
    const x = left + d * (dieW + 6);
    html += `<rect class="die" x="${x}" y="${top}" width="${dieW}" height="${dieH}"/>`;
    html += dieSquares(perDie, columns, x + 8, top + 8, d === 0);
  }
  const leftStacks = Math.floor(chip.stacks / 2);
  for (let i = 0; i < chip.stacks; i++) {
    const onLeft = i < leftStacks;
    const n = onLeft ? leftStacks : chip.stacks - leftStacks;
    const k = onLeft ? i : i - leftStacks;
    const x = onLeft ? left - 32 : left + totalW + 6;
    html += `<rect class="stack" x="${x}" y="${128 - (n * 32) / 2 + k * 32 + 2}" width="26" height="28"/>`;
  }
  return html;
}

function scaleSvg(v) {
  const columns = CHIP_IDS.map((id, i) => {
    const chip = CHIPS[id];
    const centre = 160 + i * 320;
    const mine = id === v.chipId ? 'mine' : '';
    return (
      `<g class="pack ${mine}" role="button" tabindex="0" data-key="pack-${id}" data-chip="${id}" aria-label="${chip.name}">` +
      `<rect class="pack-hit" x="${i * 320 + 4}" y="4" width="312" height="352"/>` +
      packageDrawing(chip, centre) +
      svgText(centre, 246, 'pack-name', chip.full, 'middle') +
      svgText(centre, 263, 'cap', `${chip.sms} SM · ${chip.stacks} × ${chip.hbmType}`, 'middle') +
      svgText(centre, 311, 'big', num(decodeCeiling(chip)), 'middle') +
      svgText(centre, 331, 'cap', ui('ceilingUnit'), 'middle') +
      '</g>'
    );
  }).join('');
  return `<svg class="chip scale" viewBox="0 0 962 360" role="group" aria-label="${ui('decodeCeiling')}">${columns}</svg>`;
}
