// The strip under the picture: the arithmetic of the selected cell, and what it costs in time.

function formulaHtml(v) {
  const computed = STEP_INDEX[v.step.id] >= STEP_INDEX.tc;
  const parts = rowTerms(v.row, v.token, v.sparse).map(
    (t) =>
      `<span class="${t.kept ? '' : 'cut'}"><b class="w">${t.w}</b>·<b class="x">${t.x}</b></span>`,
  );
  const result = computed ? outputValue(v.row, v.token, v.sparse) : '?';
  return `<p class="formula" aria-live="polite">${outputName(v)} = ${parts.join(' + ')} = <b class="y">${result}</b></p>`;
}

function sparseToggle(v) {
  const option = (on, key) =>
    `<button type="button" data-key="sparse-${key}" data-sparse="${on}" aria-pressed="${v.sparse === on}">${ui(key)}</button>`;
  return `<span class="seg">${option(false, 'dense')}${option(true, 'sparse')}</span>`;
}

function bar(label, share, value, cls, whole = share) {
  return (
    `<div class="bar-row ${cls}"><span>${label}</span>` +
    `<span class="track"><u style="width:${whole * 100}%"></u><i style="width:${share * 100}%"></i></span>` +
    `<span class="value">${value}</span></div>`
  );
}

// Prefill splits one fetch across its tokens; the pale part is what the others cover.
function latencyBars(v) {
  const rows = [
    ['hbm', ui('hbm')],
    ['l2', ui('l2')],
    ['smem', ui('smem')],
    ['tc', ui('computeBar')],
  ];
  return rows
    .map(([id, label]) => {
      const now = id === v.step.id ? 'now' : '';
      const shared = id === 'tc' ? 1 : v.toyTokens;
      const cycles = Math.round(LATENCY[id] / shared);
      const unit = lang === 'en' && cycles === 1 ? 'cycle' : ui('cycles');
      const whole = LATENCY[id] / LATENCY.hbm;
      return bar(label, whole / shared, `${cycles} ${unit}`, `${now} ${id}`, whole);
    })
    .join('');
}

function budgetText(v) {
  const budget = num(macBudget(v.chip, 4));
  const real = num(4 * SCENES.prefill.realTokens);
  if (v.scene === 'decode') {
    return pick({
      zh: `HBM 送来这 4 个字节的时间，整颗 ${v.chip.name} 能做 <b>${budget}</b> 次乘加。Decode 只用到 <b>4</b> 次。`,
      en: `While HBM delivers these 4 bytes, the whole ${v.chip.name} could do <b>${budget}</b> multiply-adds. Decode uses <b>4</b>.`,
    });
  }
  return pick({
    zh: `HBM 送来这 4 个字节的时间，整颗 ${v.chip.name} 能做 <b>${budget}</b> 次乘加。图里 4 个 token 用 16 次；真实的 2,048 个 token 要用 <b>${real}</b> 次，这回轮到内存等算力。`,
    en: `While HBM delivers these 4 bytes, the whole ${v.chip.name} could do <b>${budget}</b> multiply-adds. The 4 tokens shown use 16. A real 2,048-token prompt uses <b>${real}</b>, so now memory waits for compute.`,
  });
}

function sparseText(v) {
  const { fmt, dense, sparse } = v.chip.sparse;
  const gain = sparse / dense;
  const text = pick({
    zh: `4 个权重只留 2 个，真正做的乘加从 4 次变成 <b>2</b> 次。${v.chip.name} 标称峰值：稠密 ${num(dense, 2)}，稀疏 <b>${num(sparse, 2)}</b> PFLOPS（${fmt}）。`,
    en: `Only 2 of 4 weights stay, so 4 multiply-adds become <b>2</b>. Rated peak of ${v.chip.name}: ${num(dense, 2)} dense, <b>${num(sparse, 2)}</b> PFLOPS sparse (${fmt}).`,
  });
  if (gain >= 1.9) return text;
  return (
    text +
    pick({
      zh: `约 ${num(gain, 2)} 倍，不是 2 倍：NVIDIA 给的 ${dense} 是稠密训练规格，${sparse} 是 Transformer Engine 推理规格，口径不同。`,
      en: ` That is ~${num(gain, 2)}×, not 2×: NVIDIA quotes ${dense} as dense training and ${sparse} as Transformer Engine inference, two different measures.`,
    })
  );
}

function usedBar(v) {
  const share = utilization(v.chip, SCENES[v.scene].realTokens);
  const label = ui(share < 1 ? 'memoryBound' : 'computeBound');
  return `<div class="used">${bar(label, share, `${ui('used')} ${percent(share)}`, 'now tc', 1)}</div>`;
}

function cellInspector(v) {
  return (
    `<div class="calc"><div class="formula-row">${formulaHtml(v)}${v.step.id === 'tc' ? sparseToggle(v) : ''}</div>` +
    `<p class="budget">${v.sparse ? sparseText(v) : budgetText(v)}</p>${v.sparse ? '' : usedBar(v)}</div>` +
    `<div class="bars"><h3>${ui(v.scene === 'decode' ? 'fetchTitle' : 'fetchShared')}</h3>${latencyBars(v)}` +
    (v.scene === 'prefill' ? `<p class="note">${ui('sharedLegend')}</p>` : '') +
    `<p class="note">${pick({
      zh: '延迟为 H100 实测（1.83 GHz）' + (v.chipId === 'h100' ? '' : `，没查到 ${v.chip.name} 的公开实测`),
      en: 'Measured on H100 at 1.83 GHz' + (v.chipId === 'h100' ? '' : `; no public ${v.chip.name} figure found`),
    })}</p></div>`
  );
}

function milliseconds(ms) {
  return num(ms, ms < 1 ? 3 : 1) + ' ms';
}

function roofInspector(v) {
  const time = passTimes(v.chip, v.tokens);
  const longest = Math.max(time.memoryMs, time.computeMs);
  const bound = time.memoryMs > time.computeMs ? 'memoryBound' : 'computeBound';
  return (
    `<div class="calc"><label class="slider"><span>${ui('shareSlider')}</span>` +
    `<output>${num(v.tokens)} ${lang === 'en' && v.tokens === 1 ? 'token' : ui('tokensUnit')}</output>` +
    `<input type="range" id="tokens" data-key="tokens" min="0" max="12" step="0.25" value="${Math.log2(v.tokens)}" aria-valuetext="${v.tokens}"></label>` +
    `<p class="verdict">${ui(bound)}<small>${ui('utilization')} ${percent(utilization(v.chip, v.tokens))}</small></p></div>` +
    `<div class="bars"><h3>${pick({ zh: '70B 模型跑一遍', en: 'One pass of a 70B model' })}</h3>` +
    bar(ui('memoryTime'), time.memoryMs / longest, milliseconds(time.memoryMs), 'hbm now') +
    bar(ui('computeTime'), time.computeMs / longest, milliseconds(time.computeMs), 'tc now') +
    `<p class="note">${pick({
      zh: '按 FP8、满带宽和满算力估算，不含 KV cache 和其他开销',
      en: 'FP8 at full bandwidth and full compute, without KV cache or overhead',
    })}</p></div>`
  );
}

function scaleInspector(v) {
  const { chip } = v;
  return (
    `<div class="calc"><p class="formula">${num(chip.bwTBs * 1000)} GB/s ÷ 70 GB = <b class="y">${num(decodeCeiling(chip))}</b> ${ui('ceilingUnit')}</p>` +
    `<p class="budget">${pick({
      zh: '每生成 1 个 token，都要把 70 GB 权重从 HBM 读一遍。',
      en: 'Every new token reads all 70 GB of weights from HBM once.',
    })}${
      chip.hbmGB < 100
        ? pick({
            zh: ' 80 GB 显存放下权重后只剩 10 GB 给 KV cache。',
            en: ' On 80 GB of HBM that leaves 10 GB for the KV cache.',
          })
        : ''
    }</p></div>` +
    `<div class="bars"><h3>${ui('decodeCeiling')}</h3>${CHIP_IDS.map((id) =>
      bar(
        CHIPS[id].name,
        CHIPS[id].bwTBs / CHIPS.rubin.bwTBs,
        `${num(decodeCeiling(CHIPS[id]))} ${ui('ceilingUnit')}`,
        id === v.chipId ? 'now tc' : 'tc',
      ),
    ).join('')}</div>`
  );
}

function inspectorHtml(v) {
  if (v.step.id === 'roof') return roofInspector(v);
  if (v.step.id === 'scale') return scaleInspector(v);
  return cellInspector(v);
}

function anchorCell(metric, chip, max) {
  const value = metric.value(chip);
  if (value === null) return `<td><span class="missing">${ui('unknown')}</span></td>`;
  const mark = max > 0 ? `<u><i style="width:${(value / max) * 100}%"></i></u>` : '';
  return `<td><div><span>${metric.text(value, chip)}</span>${mark}</div></td>`;
}

function anchorHtml(v) {
  const metrics = ANCHORS[v.step.id];
  const head = metrics.map((m) => `<th scope="col">${pick(m.label)}</th>`).join('');
  const columnMax = (m) => Math.max(...CHIP_IDS.map((id) => m.value(CHIPS[id]) ?? 0));
  const sharedMax = Math.max(0, ...metrics.filter((m) => m.sharedScale).map(columnMax));
  const maxima = metrics.map((m) => (m.sharedScale ? sharedMax : columnMax(m)));
  const rows = CHIP_IDS.map((id) => {
    const cells = metrics.map((m, i) => anchorCell(m, CHIPS[id], maxima[i])).join('');
    const mine = id === v.chipId;
    const button = `<button type="button" data-key="anchor-${id}" aria-pressed="${mine}">${CHIPS[id].name}</button>`;
    return `<tr class="${mine ? 'mine' : ''}" data-chip="${id}"><th scope="row">${button}</th>${cells}</tr>`;
  }).join('');
  const note = ANCHOR_NOTES[v.step.id];
  return (
    `<table><thead><tr><th scope="col">${pick({ zh: '真实规模', en: 'Real scale' })}</th>${head}</tr></thead><tbody>${rows}</tbody></table>` +
    (note ? `<p class="note">${pick(note)}</p>` : '')
  );
}
