// The chip diagram for steps 1–6: one row of data moving left to right, then back.

const CELL = 25;
const W_TOP = 98;
const X_TOP = 232;
const BLOCKS = [
  { id: 'hbm', x: 0, w: 146, h: 322 },
  { id: 'l2', x: 190, w: 146, h: 322 },
  { id: 'smem', x: 396, w: 146, h: 322 },
  { id: 'rf', x: 582, w: 146, h: 190 },
  { id: 'tc', x: 768, w: 174, h: 322 },
];
const BLOCK_TOP = 34;
// From Blackwell on, the register block gains a TMEM compartment below it, which holds y.
const TMEM = { split: 76, gridTop: 132, blockHeight: 220 };
const STEP_INDEX = { hbm: 0, l2: 1, smem: 2, rf: 3, tc: 4, wb: 5 };

// Block that lights up for each step; write-back ends where the story began.
function blockOfStep(stepId) {
  return stepId === 'wb' ? 'hbm' : stepId;
}

function svgText(x, y, cls, text, anchor = 'start') {
  return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${escapeHtml(text)}</text>`;
}

function cell(x, y, kind, value, attrs, cls = '') {
  return (
    `<g class="cell ${kind} ${cls}" ${attrs}>` +
    `<rect x="${x}" y="${y}" width="${CELL - 1}" height="${CELL - 1}"/>` +
    svgText(x + (CELL - 1) / 2, y + 16.5, '', String(value), 'middle') +
    '</g>'
  );
}

function cellButton(kind, r, c, label) {
  return `role="button" tabindex="0" data-key="${label}" data-cell="${kind}" data-r="${r}" data-c="${c}" aria-label="${label}"`;
}

function gridW(v, x, where) {
  let html = '';
  TOY.W.forEach((row, r) => {
    const mask = keepMask(row);
    row.forEach((value, c) => {
      const cls = [r === v.row ? 'on' : '', v.sparse && !mask[c] ? 'cut' : ''].join(' ');
      const attrs = cellButton('w', r, c, `${where} W[${r}][${c}] = ${value}`);
      html += cell(x + c * CELL, W_TOP + r * CELL, 'w', value, attrs, cls);
    });
  });
  return `<g class="grid-w">${html}</g>`;
}

// Columns with no token stay as dashed outlines: seats Decode leaves empty.
function emptySeats(x, top, from) {
  let html = '';
  for (let c = from; c < 4; c++) {
    html += `<rect class="seat" x="${x + c * CELL}" y="${top}" width="${CELL - 1}" height="${CELL * 4 - 1}"/>`;
  }
  return html;
}

function gridX(v, x, where) {
  let html = emptySeats(x, X_TOP, v.toyTokens);
  for (let t = 0; t < v.toyTokens; t++) {
    TOY.X[t].forEach((value, r) => {
      const attrs = cellButton('x', r, t, `${where} x${t}[${r}] = ${value}`);
      html += cell(x + t * CELL, X_TOP + r * CELL, 'x', value, attrs, t === v.token ? 'on' : '');
    });
  }
  return `<g class="grid-x">${html}</g>`;
}

function gridY(v, x, top, where, started) {
  let html = emptySeats(x, top, v.toyTokens);
  for (let t = 0; t < v.toyTokens; t++) {
    for (let r = 0; r < 4; r++) {
      const value = started ? outputValue(r, t, v.sparse) : 0;
      const attrs = cellButton('y', r, t, `${where} y${t}[${r}] = ${value}`);
      const cls = r === v.row && t === v.token ? 'on' : '';
      html += cell(x + t * CELL, top + r * CELL, 'y', value, attrs, cls);
    }
  }
  return `<g class="grid-y">${html}</g>`;
}

function capacityText(v, id) {
  const { chip } = v;
  const kb = (n) => (n === null ? ui('unknown') : n + ' KB / SM');
  const table = {
    hbm: () => chip.hbmGB + ' GB ' + chip.hbmType,
    l2: () => (chip.l2MB === null ? ui('unknown') : chip.l2MB + ' MB'),
    smem: () => kb(chip.smemKB),
    rf: () => kb(chip.rfKB),
    tmem: () => kb(chip.tmemKB),
    tc: () => '4 / SM',
  };
  return table[id]();
}

function operandData(v, block) {
  const x = block.x + (block.w - CELL * 4) / 2;
  const inputLabel = v.scene === 'decode' ? 'inputDecode' : 'inputPrefill';
  return (
    svgText(x, W_TOP - 8, 'label w', ui('weights')) +
    gridW(v, x, block.id) +
    svgText(x, X_TOP - 8, 'label x', ui(inputLabel)) +
    gridX(v, x, block.id)
  );
}

function hbmAfterWriteBack(v, block) {
  const x = block.x + (block.w - CELL * 4) / 2;
  return (
    svgText(x, W_TOP - 8, 'label w', ui('weights')) +
    gridW(v, x, block.id) +
    svgText(x, X_TOP - 8, 'label y', ui('output')) +
    gridY(v, x, X_TOP, block.id, true)
  );
}

function outputName(v) {
  return v.scene === 'prefill' ? `y[${v.row},${v.token}]` : `y[${v.row}]`;
}

function tensorCoreData(v, block, computing) {
  const x = block.x + 18;
  let html = '';
  rowTerms(v.row, v.token, v.sparse).forEach((term, i) => {
    const y = W_TOP + i * 36;
    const shown = computing ? term : { w: '·', x: '·', kept: true };
    const product = computing && term.kept ? term.w * term.x : '·';
    html +=
      `<g class="mac ${shown.kept ? '' : 'cut'} ${computing ? '' : 'idle'}">` +
      cell(x, y, 'w', shown.w, '') +
      svgText(x + 36, y + 17, 'op', '×', 'middle') +
      cell(x + 48, y, 'x', shown.x, '') +
      svgText(x + 86, y + 17, 'op', '=', 'middle') +
      svgText(x + 116, y + 17, 'product', String(product), 'middle') +
      '</g>';
  });
  const sumY = W_TOP + 4 * 36 + 8;
  const total = computing ? outputValue(v.row, v.token, v.sparse) : '·';
  return (
    html +
    `<path class="rule" d="M${x} ${sumY - 6}h138"/>` +
    svgText(x, sumY + 20, 'op', outputName(v)) +
    svgText(x + 116, sumY + 21, 'total', String(total), 'middle')
  );
}

function blockFoot(id) {
  if (id === 'tc') return '';
  if (id === 'rf') return ui('noWait');
  return `${ui('loadFrom')} ≈ ${LATENCY[id]} ${ui('cycles')}`;
}

function blockData(v, block, at) {
  const reached = STEP_INDEX[block.id] <= at;
  if (block.id === 'tc') return tensorCoreData(v, block, at >= STEP_INDEX.tc);
  if (!reached) return '';
  if (block.id === 'rf') {
    const x = block.x + (block.w - CELL * 4) / 2;
    const top = v.chip.accumulator === 'tmem' ? TMEM.gridTop : W_TOP;
    return (
      svgText(x, top - 8, 'label y', ui('accumulating')) +
      gridY(v, x, top, block.id, at >= STEP_INDEX.tc)
    );
  }
  if (block.id === 'hbm' && at === STEP_INDEX.wb) return hbmAfterWriteBack(v, block);
  return operandData(v, block);
}

function tmemCompartment(v, block) {
  const { split } = TMEM;
  return (
    `<path class="split" d="M${block.x} ${split}h${block.w}"/>` +
    svgText(block.x + 12, split + 18, 'name', ui('tmem')) +
    svgText(block.x + 12, split + 32, 'cap', capacityText(v, 'tmem'))
  );
}

function drawBlock(v, place, at) {
  const withTmem = place.id === 'rf' && v.chip.accumulator === 'tmem';
  const block = withTmem ? { ...place, h: TMEM.blockHeight } : place;
  const active = blockOfStep(v.step.id) === block.id;
  const label = withTmem ? `${ui('rf')} + ${ui('tmem')}` : ui(block.id);
  const state = [active ? 'active' : '', STEP_INDEX[block.id] <= at ? 'reached' : ''].join(' ');
  return (
    `<g class="block ${state}" data-block="${block.id}">` +
    `<g class="block-hit" role="button" tabindex="0" data-key="block-${block.id}" aria-label="${label}">` +
    `<rect class="body" x="${block.x + 0.5}" y="${BLOCK_TOP + 0.5}" width="${block.w - 1}" height="${block.h}"/>` +
    svgText(block.x + 12, BLOCK_TOP + 20, 'name', ui(block.id)) +
    svgText(block.x + 12, BLOCK_TOP + 35, 'cap', capacityText(v, block.id)) +
    (withTmem ? tmemCompartment(v, block) : '') +
    svgText(block.x + block.w / 2, BLOCK_TOP + block.h - 8, 'foot', blockFoot(block.id), 'middle') +
    '</g>' +
    blockData(v, block, at) +
    '</g>'
  );
}

const WIRES = [
  { step: 'l2', d: 'M146 180H184' },
  { step: 'smem', d: 'M336 180H390' },
  { step: 'tc', d: 'M542 276H762' },
  { step: 'tc', d: 'M768 130H734', back: true },
  { step: 'wb', d: 'M714 224V374H263V362', back: true },
  { step: 'wb', d: 'M190 300H152', back: true },
];

function drawWires(v, at) {
  return WIRES.map((wire) => {
    const now = wire.step === v.step.id;
    const past = STEP_INDEX[wire.step] <= at;
    const cls = ['wire', now ? 'now' : '', past ? 'past' : '', wire.back ? 'back' : ''].join(' ');
    const head = wire.back ? 'arrow-y' : 'arrow-w';
    return `<path class="${cls}" d="${wire.d}" marker-end="url(#${past ? head : 'arrow-idle'})"/>`;
  }).join('');
}

function arrowHead(id) {
  return `<marker id="${id}" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L8 4L0 8Z"/></marker>`;
}

function pipelineSvg(v) {
  const at = STEP_INDEX[v.step.id];
  const smLabel = lang === 'zh' ? `${v.chip.sms} 个 SM 之一` : `One of ${v.chip.sms} SMs`;
  return (
    `<svg class="chip" viewBox="0 0 962 384" role="group" aria-label="${v.chip.name}">` +
    `<defs>${['arrow-w', 'arrow-y', 'arrow-idle'].map(arrowHead).join('')}</defs>` +
    svgText(0, 14, 'zone', ui('zoneOff')) +
    svgText(190, 14, 'zone', ui('zoneShared')) +
    svgText(384, 14, 'zone', smLabel) +
    '<rect class="sm-frame" x="380.5" y="22.5" width="576" height="341" />' +
    drawWires(v, at) +
    svgText(628, 268, 'wire-note', ui('direct'), 'middle') +
    BLOCKS.map((block) => drawBlock(v, block, at)).join('') +
    '</svg>'
  );
}
