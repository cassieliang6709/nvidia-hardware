// Chapter 3 interactive toys, inspector panels, real-scale anchors, and reference drawers.

function svgText(x, y, cls, text, anchor = 'start') {
  return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${escapeHtml(text)}</text>`;
}

function segButtons(attr, label, options, current) {
  const btns = options.map(
    ([val, text]) =>
      `<button type="button" data-key="${attr}-${val}" data-${attr}="${val}" aria-pressed="${String(val) === String(current)}">${text}</button>`,
  );
  return `<span class="seg" role="group" aria-label="${escapeHtml(label)}">${btns.join('')}</span>`;
}

function barRow(label, share, value, cls, whole = share) {
  const wWhole = Math.max(0, Math.min(1, whole)) * 100;
  const wShare = Math.max(0, Math.min(1, share)) * 100;
  return (
    `<div class="bar-row ${cls}"><span>${label}</span>` +
    `<span class="track"><u style="width:${wWhole}%"></u><i style="width:${wShare}%"></i></span>` +
    `<span class="value">${value}</span></div>`
  );
}

// ---------- Step 1: Floating-Point Bit Anatomy ----------
function bitsStageHtml(v) {
  const d = decodeFloatBits(v.bitFmt, v.bits);
  const f = d.fmt;
  const fmtOpts = FLOAT_FORMAT_IDS.map((id) => [id, FLOAT_FORMATS[id].name]);
  const presetOpts = [
    ['one', ui('presetOne')],
    ['max', ui('presetMax')],
    ['minSub', ui('presetMinSub')],
    ['special', f.nanRule === 'none' ? ui('presetNegZero') : ui('presetNan')],
  ];

  const wide = f.total <= 16 ? ' wide' : '';
  const bitBtn = (idx, cls) => {
    const bit = v.bits[idx] ? 1 : 0;
    const pos = f.total - 1 - idx;
    const aria = lang === 'zh' ? `${cls.toUpperCase()} 位 ${pos} = ${bit}` : `${cls.toUpperCase()} bit ${pos} = ${bit}`;
    return (
      `<button type="button" class="bit-btn ${cls}${wide}" data-key="bit-${idx}" data-bit="${idx}" aria-pressed="${bit === 1}" aria-label="${aria}">` +
      `${bit}<small>${pos}</small></button>`
    );
  };

  let sHtml = bitBtn(0, 's');
  let eHtml = '';
  for (let i = 1; i <= f.e; i++) eHtml += bitBtn(i, 'e');
  let mHtml = '';
  for (let i = 1 + f.e; i < f.total; i++) mHtml += bitBtn(i, 'm');

  let formula = '';
  if (d.kind === 'nan') {
    formula =
      f.nanRule === 'e4m3'
        ? lang === 'zh'
          ? 'OCP FP8 E4M3 规则：无 Inf，仅 E=1111 且 M=111 编码为 NaN'
          : 'OCP FP8 E4M3 rule: no Inf; only E=1111 & M=111 encodes NaN'
        : lang === 'zh'
          ? `IEEE 规则：E 全为 1（${d.exp}）且 M ≠ 0 → NaN`
          : `IEEE rule: all-ones E (${d.exp}) with M ≠ 0 → NaN`;
  } else if (d.kind === 'inf') {
    formula =
      lang === 'zh'
        ? `IEEE 规则：S=${d.sign}，E 全为 1（${d.exp}）且 M = 0 → ${d.sign ? '-Infinity' : '+Infinity'}`
        : `IEEE rule: S=${d.sign}, all-ones E (${d.exp}) & M = 0 → ${d.sign ? '-Infinity' : '+Infinity'}`;
  } else if (d.kind === 'zero') {
    formula =
      lang === 'zh'
        ? `(-1)^${d.sign} × 0 = ${d.sign ? '-0.0' : '+0.0'}（E=0, M=0）`
        : `(-1)^${d.sign} × 0 = ${d.sign ? '-0.0' : '+0.0'} (E=0, M=0)`;
  } else if (d.kind === 'subnormal') {
    formula =
      `<span class="s">(-1)^${d.sign}</span> × <span class="e">2^(1−${f.bias})</span> × <span class="m">(0 + ${d.mant}/${1 << f.m})</span>` +
      ` = ${d.sign ? '-' : '+'}2^${d.expPower} × ${num(d.mantFrac, 6)}`;
  } else {
    formula =
      `<span class="s">(-1)^${d.sign}</span> × <span class="e">2^(${d.exp}−${f.bias})</span> × <span class="m">(1 + ${d.mant}/${1 << f.m})</span>` +
      ` = ${d.sign ? '-' : '+'}2^${d.expPower} × ${num(d.effectiveMant, 6)}`;
  }

  const badgeCls = d.kind === 'nan' || d.kind === 'inf' ? 'warn' : d.kind === 'subnormal' ? 'info' : '';
  const valCls = d.kind === 'nan' || d.kind === 'inf' ? ' warn' : '';

  const cmpCards = [
    {
      id: 'fp8_e4m3',
      title: 'FP8 E4M3 (1+4+3)',
      line:
        lang === 'zh'
          ? '上限 448 · 无 Inf · 尾数更细 → 权重与激活'
          : 'Max 448 · No Inf · Finer mantissa → Weights & Acts',
    },
    {
      id: 'fp8_e5m2',
      title: 'FP8 E5M2 (1+5+2)',
      line:
        lang === 'zh'
          ? '上限 57,344 · 含 Inf · 范围宽 → 反向梯度'
          : 'Max 57,344 · Has Inf · Wide range → Gradients',
    },
    {
      id: 'nvfp4',
      title: 'NVFP4 E2M1 (1+2+1)',
      line:
        lang === 'zh'
          ? '上限 6 · 无 Inf/NaN · 16 个有限值 → 两级缩放'
          : 'Max 6 · No Inf/NaN · 16 finite values → 2-level scale',
    },
  ];

  const cmpHtml = cmpCards
    .map(
      (c) =>
        `<div class="fmt-mini ${v.bitFmt === c.id ? 'on' : ''}"><b>${c.title}</b><span>${c.line}</span></div>`,
    )
    .join('');

  return (
    `<div class="ch3-card">` +
    `<div class="ch3-head">` +
    segButtons('bfmt', lang === 'zh' ? '浮点格式' : 'Float format', fmtOpts, v.bitFmt) +
    segButtons('bpreset', lang === 'zh' ? '快捷预设' : 'Presets', presetOpts, d.preset ?? '') +
    `</div>` +
    `<div class="bit-legend">` +
    `<span><i class="bit-dot s"></i>${ui('sign')} (${f.s}b)</span>` +
    `<span><i class="bit-dot e"></i>${ui('exponent')} (${f.e}b · ${lang === 'zh' ? '偏置' : 'bias'}=${f.bias})</span>` +
    `<span><i class="bit-dot m"></i>${ui('mantissa')} (${f.m}b)</span>` +
    `<span class="ch3-sub">${lang === 'zh' ? '点击任意格子翻转 0 ↔ 1' : 'Click any bit to toggle 0 ↔ 1'}</span>` +
    `</div>` +
    `<div class="bit-strip" role="group" aria-label="${f.name} ${lang === 'zh' ? '位布局' : 'bits'}">` +
    `<div class="bit-group">${sHtml}</div><div class="bit-sep"></div>` +
    `<div class="bit-group">${eHtml}</div><div class="bit-sep"></div>` +
    `<div class="bit-group">${mHtml}</div>` +
    `</div>` +
    `<div class="bit-readout">` +
    `<div><div class="bit-val${valCls}">${formatFloatVal(d)}</div><div class="bit-formula">${formula}</div></div>` +
    `<span class="bit-badge ${badgeCls}">${ui(d.kind)}</span>` +
    `</div>` +
    `<div class="fmt-compare">${cmpHtml}</div>` +
    `</div>`
  );
}

function bitsInspectorHtml(v) {
  const d = decodeFloatBits(v.bitFmt, v.bits);
  const f = d.fmt;
  const hwNote =
    v.chipId === 'h100'
      ? lang === 'zh'
        ? 'H100 原生支持 BF16 / FP16 / FP8（E4M3 & E5M2），无原生 NVFP4 Tensor Core。'
        : 'H100 natively accelerates BF16, FP16, and FP8 (E4M3 & E5M2), with no native NVFP4 Tensor Core.'
      : lang === 'zh'
        ? `${v.chip.name} 原生支持 FP8（E4M3 / E5M2）与 NVFP4 E2M1 Tensor Core 硬件计算。`
        : `${v.chip.name} natively accelerates both FP8 (E4M3 / E5M2) and NVFP4 E2M1 in Tensor Cores.`;

  const codebookHtml =
    v.bitFmt === 'nvfp4'
      ? `<p class="budget"><b>${lang === 'zh' ? 'NVFP4 全部 16 个编码：' : 'All 16 NVFP4 values: '}</b>±{0, 0.5, 1, 1.5, 2, 3, 4, 6}</p>`
      : `<p class="budget"><b>${lang === 'zh' ? '典型用途：' : 'Primary role: '}</b>${pick(f.role)}</p>`;

  const maxStr = f.maxFinite > 1e6 ? f.maxFinite.toExponential(2) : num(f.maxFinite);
  const subStr = f.minSub < 1e-3 ? f.minSub.toExponential(2) : String(f.minSub);

  return (
    `<div class="calc">` +
    `<div class="verdict">${f.name} <small>${f.total}-bit (${f.spec}) · bias ${f.bias}</small></div>` +
    codebookHtml +
    `<p class="budget">${hwNote}</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '格式关键参数' : 'Format properties'}</h3>` +
    barRow(lang === 'zh' ? '总位宽' : 'Total bits', f.total / 32, `${f.total} bit`, 'now') +
    barRow(lang === 'zh' ? '指数位 E' : 'Exponent E', f.e / 8, `${f.e} bit`, 'now') +
    barRow(lang === 'zh' ? '尾数位 M' : 'Mantissa M', f.m / 23, `${f.m} bit`, 'now tc') +
    `<p class="note">${lang === 'zh' ? `最大有限值：${maxStr} · 最小次正规数：${subStr} · Inf：${f.hasInf ? '有' : '无'}` : `Max finite: ${maxStr} · Min subnormal: ${subStr} · Inf: ${f.hasInf ? 'Yes' : 'No'}`}</p>` +
    `</div>`
  );
}

// ---------- Step 2: Quantization Math & Outlier Collapse ----------
function outlierStageHtml(v) {
  const m = outlierMetrics(v.outlierVal, v.outFmt);
  const fmtOpts = [
    ['int4', 'INT4 [-7, 7]'],
    ['nvfp4', 'NVFP4 E2M1 [-6, 6]'],
    ['fp8_e4m3', 'FP8 E4M3 [-448, 448]'],
  ];

  // Split-axis SVG: left 7 normal activations on [-1.0, +1.0], right x[7] outlier on [0, 12.5].
  const yZero = 118;
  const hScale = 76; // 1.0 unit -> 76 px
  const colW = 88;
  const startX = 62;
  let bars = '';

  // Left axis ticks (-1.0, -0.5, 0, +0.5, +1.0)
  for (const tick of [-1, -0.5, 0, 0.5, 1]) {
    const ty = yZero - tick * hScale;
    bars += `<line class="${tick === 0 ? 'axis-line' : 'grid-line'}" x1="48" y1="${ty}" x2="682" y2="${ty}"/>`;
    bars += svgText(42, ty + 4, 'zone mono', tick > 0 ? `+${tick.toFixed(1)}` : tick.toFixed(1), 'end');
  }

  for (let i = 0; i < 7; i++) {
    const it = m.items[i];
    const cx = startX + i * colW;
    // Original bar (blue)
    const origH = Math.abs(it.x) * hScale;
    const origY = it.x >= 0 ? yZero - origH : yZero;
    bars += `<rect class="bar-orig" x="${cx}" y="${origY}" width="26" height="${Math.max(2, origH)}" rx="2"/>`;
    // Dequantized bar (green or orange zero marker)
    const qH = Math.abs(it.xHat) * hScale;
    const clampedQH = Math.min(hScale, qH);
    const qY = it.xHat >= 0 ? yZero - clampedQH : yZero;
    if (it.zeroed) {
      bars += `<rect class="bar-quant zero" x="${cx + 30}" y="${yZero - 3}" width="26" height="6" rx="2"/>`;
      bars += svgText(cx + 43, yZero - 9, 'tag-x', '×0', 'middle');
    } else {
      bars += `<rect class="bar-quant" x="${cx + 30}" y="${qY}" width="26" height="${Math.max(2, clampedQH)}" rx="2"/>`;
    }
    bars += svgText(cx + 28, 218, 'tag-m', `x[${i}]`, 'middle');
  }

  // Axis break separator
  bars += `<line stroke="#aab1b7" stroke-dasharray="4 4" x1="704" y1="30" x2="704" y2="220"/>`;
  bars += svgText(718, 24, 'tag-x', lang === 'zh' ? '离群通道（独立刻度 0–12）' : 'Outlier slot (0–12 scale)');

  // Outlier x[7] bar on [0, 12.5] -> 150px tall from y=194 upward
  const outIt = m.items[7];
  const outBase = 194;
  const outScale = 148 / 12.5;
  const outOrigH = outIt.x * outScale;
  const outQH = outIt.xHat * outScale;
  bars += `<line class="axis-line" x1="726" y1="${outBase}" x2="896" y2="${outBase}"/>`;
  bars += `<rect class="bar-orig outlier" x="754" y="${outBase - outOrigH}" width="38" height="${Math.max(3, outOrigH)}" rx="3"/>`;
  bars += `<rect class="bar-quant" x="802" y="${outBase - outQH}" width="38" height="${Math.max(3, outQH)}" rx="3"/>`;
  bars += svgText(773, outBase - outOrigH - 6, 'tag-x', num(outIt.x, 1), 'middle');
  bars += svgText(821, outBase - outQH - 6, 'tag-y', num(outIt.xHat, 2), 'middle');
  bars += svgText(797, 218, 'tag-x', lang === 'zh' ? 'x[7]（离群值）' : 'x[7] (Outlier)', 'middle');

  const legend =
    svgText(48, 24, 'zone-bold', lang === 'zh' ? '7 个正常激活（蓝=原值 x，绿=反量化 x̂，橙=被压成 0）' : '7 normal activations (blue=x, green=x̂, orange=crushed to 0)');

  const rowsHtml = m.items
    .map((it) => {
      const cls = it.isOutlier ? 'is-out' : it.zeroed ? 'is-zero' : '';
      return (
        `<tr class="${cls}"><td>x[${it.idx}]${it.isOutlier ? ' ★' : ''}</td>` +
        `<td>${num(it.x, 2)}</td><td>${num(it.q, 2)}</td><td>${num(it.xHat, 3)}</td><td>${num(it.absErr, 3)}</td></tr>`
      );
    })
    .join('');

  return (
    `<div class="ch3-card">` +
    `<div class="ch3-head">` +
    segButtons('ofmt', lang === 'zh' ? '量化格式' : 'Quant format', fmtOpts, v.outFmt) +
    `<span class="ch3-sub mono">scale = ${num(m.absMax, 2)} / ${m.qMax} = <b>${num(m.scale, 4)}</b></span>` +
    `</div>` +
    `<svg class="ch3-svg outlier-chart" viewBox="0 0 920 228" role="img" aria-label="${lang === 'zh' ? '离群值量化对比图' : 'Outlier quantization chart'}">` +
    legend +
    bars +
    `</svg>` +
    `<table class="q-table"><thead><tr>` +
    `<th>${lang === 'zh' ? '元素' : 'Elem'}</th><th>${lang === 'zh' ? '原值 x' : 'Orig x'}</th>` +
    `<th>${lang === 'zh' ? '量化码 q' : 'Code q'}</th><th>${lang === 'zh' ? '反量化 x̂' : 'Dequant x̂'}</th>` +
    `<th>${lang === 'zh' ? '绝对误差 |x−x̂|' : 'Abs Err |x−x̂|'}</th>` +
    `</tr></thead><tbody>${rowsHtml}</tbody></table>` +
    `</div>`
  );
}

function outlierInspectorHtml(v) {
  const m = outlierMetrics(v.outlierVal, v.outFmt);
  const presets = [
    ['0.8', lang === 'zh' ? '0.8（无离群）' : '0.8 (Clean)'],
    ['4', '4.0'],
    ['8', '8.0'],
    ['12', lang === 'zh' ? '12.0（灾难）' : '12.0 (Collapse)'],
  ];

  return (
    `<div class="calc">` +
    `<label class="slider"><span>${lang === 'zh' ? '拖大离群激活 x[7]' : 'Drag outlier x[7]'}</span>` +
    `<output for="outlier-slider">${num(v.outlierVal, 1)}</output>` +
    `<input id="outlier-slider" type="range" min="0.5" max="12" step="0.1" value="${v.outlierVal}"/></label>` +
    `<div class="preset-row">${segButtons('opreset', lang === 'zh' ? '离群预设' : 'Outlier presets', presets, Number(v.outlierVal))}</div>` +
    `<p class="budget">${lang === 'zh' ? `公式：scale = max(|x|) / q_max = ${num(m.scale, 4)}；步长膨胀后，小于半格的正常值全归零。` : `Formula: scale = max(|x|) / q_max = ${num(m.scale, 4)}; small normal values fall below half a step and collapse to zero.`}</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '实时量化损毁指标' : 'Live quantization damage'}</h3>` +
    barRow(
      lang === 'zh' ? '被压成 0 的正常值' : 'Zeroed normals',
      m.zeroedCount / m.normalTotal,
      `${m.zeroedCount} / ${m.normalTotal}`,
      m.zeroedCount > 0 ? 'now xbar' : 'now tc',
    ) +
    barRow(
      lang === 'zh' ? '正常值 SQNR' : 'Normal SQNR',
      Math.max(0, Math.min(1, m.normalSqnrDb / 45)),
      `${num(m.normalSqnrDb, 1)} dB`,
      m.normalSqnrDb < 8 ? 'now xbar' : 'now tc',
    ) +
    barRow(
      lang === 'zh' ? '全局 SQNR' : 'Overall SQNR',
      Math.max(0, Math.min(1, m.sqnrDb / 45)),
      `${num(m.sqnrDb, 1)} dB`,
      'now',
    ) +
    `<p class="note">${lang === 'zh' ? `最大绝对误差 = ${num(m.maxAbsErr, 3)} · MSE = ${num(m.mse, 4)}` : `Max Abs Err = ${num(m.maxAbsErr, 3)} · MSE = ${num(m.mse, 4)}`}</p>` +
    `</div>`
  );
}

// ---------- Step 3: Fine-Grained Scaling ----------
function scalingStageHtml(v) {
  const m = scalingMetrics(v.scaleScheme);
  const schemeOpts = [
    ['per_tensor', ui('perTensor')],
    ['per_channel', ui('perChannel')],
    ['nvfp4', ui('nvfp4Scale')],
    ['ds_block', ui('dsBlock')],
  ];

  const startX = 28;
  const startY = 48;
  const cellW = 26;
  const cellH = 42;
  const rowGap = 32;

  let cellsSvg = '';
  for (const c of m.cells) {
    const x = startX + c.col * cellW;
    const y = startY + c.row * (cellH + rowGap);
    let cls = 'cell-clean';
    let tCls = 'cell-t';
    if (c.isOutlier) {
      cls = 'cell-out';
      tCls = 'cell-t inv';
    } else if (c.zeroed) {
      cls = 'cell-zero';
      tCls = 'cell-t inv';
    } else if (c.absErr > 0.18) {
      cls = 'cell-warn';
    }
    const valTxt = c.isOutlier ? '11.5' : c.zeroed ? '0' : c.absErr < 0.005 ? '.00' : c.absErr.toFixed(2).replace(/^0/, '');
    cellsSvg +=
      `<g><rect class="${cls}" x="${x}" y="${y}" width="${cellW - 2}" height="${cellH}" rx="3"/>` +
      svgText(x + (cellW - 2) / 2, y + 25, tCls, valTxt, 'middle') +
      `</g>`;
  }

  // Group boundary boxes & scale labels
  let grpSvg = '';
  if (v.scaleScheme === 'per_tensor') {
    grpSvg += `<rect class="tile-grp blast" x="${startX - 4}" y="${startY - 4}" width="${32 * cellW + 6}" height="${cellH * 2 + rowGap + 8}" rx="6"/>`;
    grpSvg += svgText(startX, startY - 11, 'tag-x', lang === 'zh' ? `全局共用 1 个 FP32 Scale = ${num(m.scales[0].scale, 3)}（全 64 格被 11.5 污染）` : `1 shared FP32 scale = ${num(m.scales[0].scale, 3)} (all 64 cells blasted by 11.5)`);
  } else if (v.scaleScheme === 'per_channel') {
    for (let r = 0; r < 2; r++) {
      const y = startY + r * (cellH + rowGap);
      const sc = m.scales[r];
      grpSvg += `<rect class="tile-grp ${sc.affected ? 'blast' : 'clean'}" x="${startX - 4}" y="${y - 4}" width="${32 * cellW + 6}" height="${cellH + 8}" rx="5"/>`;
      const lbl =
        lang === 'zh'
          ? `Row ${r} · FP32 Scale = ${num(sc.scale, 3)}（${sc.affected ? '整行 32 格受污染' : '完全隔离'}）`
          : `Row ${r} · FP32 scale = ${num(sc.scale, 3)} (${sc.affected ? 'all 32 blasted' : 'isolated'})`;
      grpSvg += svgText(startX, y - 9, sc.affected ? 'tag-x' : 'tag-y', lbl);
    }
  } else {
    for (let b = 0; b < 4; b++) {
      const r = Math.floor(b / 2);
      const half = b % 2;
      const x = startX + half * 16 * cellW;
      const y = startY + r * (cellH + rowGap);
      const sc = m.scales[b];
      grpSvg += `<rect class="tile-grp ${sc.affected ? 'blast' : 'clean'}" x="${x - 3}" y="${y - 4}" width="${16 * cellW + 4}" height="${cellH + 8}" rx="5"/>`;
      const lbl =
        v.scaleScheme === 'nvfp4'
          ? lang === 'zh'
            ? `块 ${b} · E4M3=${num(sc.fp8Local, 1)}（等效=${num(sc.scale, 3)}）`
            : `Blk ${b} · E4M3=${num(sc.fp8Local, 1)} (eff=${num(sc.scale, 3)})`
          : lang === 'zh'
            ? `块 ${b} · FP32=${num(sc.scale, 4)}（FP8 E4M3）`
            : `Blk ${b} · FP32=${num(sc.scale, 4)} (FP8 E4M3)`;
      grpSvg += svgText(x, y - 9, sc.affected ? 'tag-x' : 'tag-y', lbl);
    }
  }

  const foot =
    v.scaleScheme === 'nvfp4'
      ? lang === 'zh'
        ? `两级缩放：全局 FP32 = ${m.globalScale.toExponential(2)} × 每 16 格 1 个 FP8 E4M3 Scale（蓝=11.5 离群值，橙=归零，绿=低误差）`
        : `2-level scale: global FP32 = ${m.globalScale.toExponential(2)} × 1×16 FP8 E4M3 local scales (blue=11.5, orange=zeroed, green=clean)`
      : v.scaleScheme === 'ds_block'
        ? lang === 'zh'
          ? '演示用 1×16 展示分块隔离；DeepSeek-V3 生产环境采用 1×128 激活块 + 128×128 权重块（FP8 E4M3 + FP32 Scale）'
          : 'Toy shows 1×16 blocks for isolation; DeepSeek-V3 production uses 1×128 activation tiles & 128×128 weight blocks'
        : lang === 'zh'
          ? '格内数字为绝对误差 |x − x̂|（蓝=11.5 离群值，橙=被压成 0，浅橙=大误差，绿=准确）'
          : 'Cell numbers show |x − x̂| (blue=11.5 outlier, orange=zeroed, peach=high error, green=accurate)';

  return (
    `<div class="ch3-card">` +
    `<div class="ch3-head">` +
    segButtons('scheme', lang === 'zh' ? '缩放方案' : 'Scaling scheme', schemeOpts, v.scaleScheme) +
    `</div>` +
    `<svg class="ch3-svg tile-grid" viewBox="0 0 900 198" role="img" aria-label="${lang === 'zh' ? '分块缩放误差热图' : 'Block scaling error heatmap'}">` +
    cellsSvg +
    grpSvg +
    svgText(28, 184, 'zone', foot) +
    `</svg>` +
    `</div>`
  );
}

function scalingInspectorHtml(v) {
  const m = scalingMetrics(v.scaleScheme);
  const hwNote =
    v.chipId === 'h100'
      ? lang === 'zh'
        ? 'H100 硬件不支持原生块缩放，DeepSeek-V3 需在 CUDA Core 提升循环里软件乘回 FP32 块 Scale。'
        : 'H100 has no native hardware block-scaling; DeepSeek-V3 multiplies FP32 block scales in software during CUDA Core promotion.'
      : lang === 'zh'
        ? `${v.chip.name} 第五代 Tensor Core 硬件原生融合 NVFP4 的 1×16 FP8 E4M3 微块 Scale，免去软件反缩放税。`
        : `${v.chip.name} natively fuses NVFP4 1×16 FP8 E4M3 micro-block scales inside Tensor Core hardware with zero software de-scale overhead.`;

  const weightNote =
    v.scaleScheme === 'ds_block'
      ? lang === 'zh'
        ? '（权重 128×128 块仅 8.002 bits/elem）'
        : ' (128×128 weight blocks = 8.002 bits/elem)'
      : '';

  return (
    `<div class="calc">` +
    `<div class="verdict">${m.scheme.effBitsFormula} <small>bits/elem${weightNote}</small></div>` +
    `<p class="budget"><b>${lang === 'zh' ? '爆炸半径：' : 'Blast radius: '}</b>${m.scheme.blastElems} / 64 ${lang === 'zh' ? '元素' : 'elements'}（${lang === 'zh' ? `${m.zeroed} 个正常值归零` : `${m.zeroed} normals zeroed`}）</p>` +
    `<p class="budget">${hwNote}</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '精度与位宽权衡' : 'Accuracy vs bit-width'}</h3>` +
    barRow('SQNR (dB)', Math.min(1, m.sqnrDb / 45), `${num(m.sqnrDb, 1)} dB`, m.sqnrDb > 18 ? 'now tc' : 'now xbar') +
    barRow(
      lang === 'zh' ? '正常值 SQNR' : 'Normal SQNR',
      Math.min(1, m.normalSqnrDb / 45),
      `${num(m.normalSqnrDb, 1)} dB`,
      m.normalSqnrDb > 9 ? 'now tc' : 'now xbar',
    ) +
    barRow(
      lang === 'zh' ? '相对 L2 误差' : 'Relative L2 Err',
      Math.min(1, m.relL2 / 0.25),
      percent(m.relL2, 2),
      m.relL2 < 0.02 ? 'now tc' : m.relL2 > 0.12 ? 'now xbar' : 'now',
    ) +
    barRow(lang === 'zh' ? '有效位宽' : 'Effective bits', m.effBits / 16, `${num(m.effBits, 2)} bpe`, 'now') +
    `</div>`
  );
}

// ---------- Step 4: W4A16 vs W8A8 vs W4A4 (Decode vs Prefill Unpack Tax) ----------
function regimeStageHtml(v) {
  const m = regimeMetrics(v.chipId, v.regime);
  const modeOpts = [
    ['decode', ui('decodeMode')],
    ['prefill', ui('prefillMode')],
  ];

  const barX = 216;
  const barMaxW = 530;
  const rowH = 52;
  const topY = 44;

  let rowsSvg = '';
  m.rows.forEach((r, idx) => {
    const y = topY + idx * rowH;
    const isWin = m.winner && m.winner.id === r.id;
    rowsSvg += svgText(16, y + 18, isWin ? 'zone-bold' : 'zone', r.name);
    const subTag =
      r.id === 'w4a4' && !r.native
        ? lang === 'zh'
          ? '无原生 FP4（软件解包）'
          : 'No native FP4 (SW unpack)'
        : `${num(r.weightMB, 0)} MB`;
    rowsSvg += svgText(16, y + 34, 'zone mono', subTag);

    if (r.computeUndisclosed) {
      rowsSvg += `<rect class="seg-undisc" x="${barX}" y="${y + 4}" width="370" height="28" rx="4"/>`;
      rowsSvg += svgText(
        barX + 12,
        y + 22,
        'tag-x',
        lang === 'zh'
          ? '未公开（Rubin BF16 峰值与每 SM CUDA Core 数未公布）'
          : 'Undisclosed (Rubin BF16 peak & per-SM CUDA cores)',
      );
      return;
    }

    rowsSvg += `<rect class="seg-track" x="${barX}" y="${y + 4}" width="${barMaxW}" height="28" rx="4"/>`;
    const scale = barMaxW / m.maxUs;

    if (v.regime === 'decode') {
      // HBM weight load dominates; small unpack/TC hides inside HBM bar (shown as bottom overlay strip).
      const wHbm = Math.max(4, r.hbmUs * scale);
      rowsSvg += `<rect class="seg-hbm" x="${barX}" y="${y + 4}" width="${wHbm}" height="28" rx="4"/>`;
      if (r.unpackUs > 0) {
        const wUnp = Math.max(3, Math.min(wHbm, r.unpackUs * scale));
        rowsSvg += `<rect class="seg-unpack" x="${barX}" y="${y + 24}" width="${wUnp}" height="8" rx="2"/>`;
      }
    } else {
      // Prefill: TC compute + additive CUDA Core unpack tax (HBM hides underneath).
      const wTc = Math.max(4, r.tcUs * scale);
      const wUnp = r.unpackUs > 0 ? Math.max(4, r.unpackUs * scale) : 0;
      rowsSvg += `<rect class="seg-tc" x="${barX}" y="${y + 4}" width="${wTc}" height="28" rx="4"/>`;
      if (wUnp > 0) {
        rowsSvg += `<rect class="seg-unpack" x="${barX + wTc}" y="${y + 4}" width="${wUnp}" height="28" rx="4"/>`;
      }
    }

    const totalW = Math.max(4, r.totalUs * scale);
    const valTxt = r.totalUs >= 1000 ? `${num(r.totalUs / 1000, 2)} ms` : `${num(r.totalUs, 1)} µs`;
    rowsSvg += svgText(barX + totalW + 10, y + 22, isWin ? 'tag-y' : 'zone-bold mono', valTxt);
    if (isWin) {
      const px = barX + totalW + 76;
      rowsSvg += `<rect class="win-pill" x="${px}" y="${y + 7}" width="64" height="22" rx="11"/>`;
      rowsSvg += svgText(px + 32, y + 22, 'tag-y', lang === 'zh' ? '最快' : 'Fastest', 'middle');
    }
  });

  const legend =
    `<rect class="seg-hbm" x="16" y="12" width="12" height="10" rx="2"/>` +
    svgText(34, 21, 'zone', ui('hbmLoad')) +
    `<rect class="seg-tc" x="158" y="12" width="12" height="10" rx="2"/>` +
    svgText(176, 21, 'zone', ui('tcCompute')) +
    `<rect class="seg-unpack" x="322" y="12" width="12" height="10" rx="2"/>` +
    svgText(340, 21, 'zone', ui('unpackTax')) +
    svgText(
      896,
      21,
      'zone mono',
      `${v.chip.name} · M=${m.M}, K=${m.K}, N=${m.N}`,
      'end',
    );

  return (
    `<div class="ch3-card">` +
    `<div class="ch3-head">` +
    segButtons('regime', lang === 'zh' ? '推理阶段' : 'Regime', modeOpts, v.regime) +
    `</div>` +
    `<svg class="ch3-svg regime-bars" viewBox="0 0 912 254" role="img" aria-label="${lang === 'zh' ? '推理阶段耗时拆解' : 'Precision latency breakdown'}">` +
    legend +
    rowsSvg +
    `</svg>` +
    `</div>`
  );
}

function regimeInspectorHtml(v) {
  const m = regimeMetrics(v.chipId, v.regime);
  const w4 = m.rows.find((r) => r.id === 'w4a16');
  const bf = m.rows.find((r) => r.id === 'bf16');
  const w8 = m.rows.find((r) => r.id === 'w8a8');

  let explain = '';
  if (v.regime === 'decode') {
    explain =
      lang === 'zh'
        ? `Decode（M=1）总 FLOPs 极小，完全卡在搬运 2.35 亿权重。W4A16 仅搬 ${num(w4.weightMB, 0)} MB（BF16 为 ${num(bf.weightMB, 0)} MB），CUDA Core 解包藏在 HBM 等待里，比 BF16 快 ${(bf.totalUs / w4.totalUs).toFixed(1)}×！`
        : `Decode (M=1) is memory-bound on streaming 235M weights. W4A16 moves just ${num(w4.weightMB, 0)} MB vs ${num(bf.weightMB, 0)} MB for BF16—unpacking hides behind HBM wait for a ${(bf.totalUs / w4.totalUs).toFixed(1)}× speedup.`;
  } else if (v.chipId === 'rubin') {
    explain =
      lang === 'zh'
        ? `Prefill（M=2048）完全卡在算力。Rubin 已公开稠密 FP8（17.5 PFLOPS）与 NVFP4（35 PFLOPS），原生 W4A4 比 W8A8 再快 2×；BF16 与每 SM CUDA Core 参数未公开，故不虚构解包耗时。`
        : `Prefill (M=2048) is compute-bound. Rubin discloses 17.5 PFLOPS FP8 and 35 PFLOPS NVFP4 dense, giving native W4A4 a 2× lead over W8A8; BF16 and per-SM CUDA Core counts are undisclosed.`;
  } else {
    explain =
      lang === 'zh'
        ? `Prefill（M=2048，${m.mTiles} 个 M-tile）卡在算力：W4A16 仍跑在 BF16 Tensor Core（${num(w4.tcUs, 0)} µs）外加 ${num(w4.unpackUs, 0)} µs 的 CUDA Core 重复解包税，总计 ${num(w4.totalUs, 0)} µs，反而输给原版 BF16（${num(bf.totalUs, 0)} µs）和原生 W8A8（${num(w8.totalUs, 0)} µs）！`
        : `Prefill (M=2048, ${m.mTiles} M-tiles) is compute-bound: W4A16 pays BF16 Tensor Core time (${num(w4.tcUs, 0)} µs) plus ${num(w4.unpackUs, 0)} µs of repeated CUDA Core unpack tax (${num(w4.totalUs, 0)} µs total)—slower than plain BF16 (${num(bf.totalUs, 0)} µs) and W8A8 (${num(w8.totalUs, 0)} µs).`;
  }

  const barRows = m.rows
    .map((r) => {
      if (r.computeUndisclosed) return barRow(r.name, 0, ui('undisclosed'), '');
      const isWin = m.winner && m.winner.id === r.id;
      const cls = isWin ? 'now tc' : r.unpackUs > 0 && v.regime === 'prefill' ? 'now xbar' : 'now';
      const val = r.totalUs >= 1000 ? `${num(r.totalUs / 1000, 2)} ms` : `${num(r.totalUs, 1)} µs`;
      return barRow(r.name, r.totalUs / m.maxUs, val, cls);
    })
    .join('');

  return (
    `<div class="calc">` +
    `<div class="verdict"><b class="y">${m.winner.name}</b> <small>${lang === 'zh' ? '当前阶段最优' : 'Best for regime'}</small></div>` +
    `<p class="budget">${explain}</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '单层总耗时对比' : 'Layer wall-clock comparison'}</h3>` +
    barRows +
    `</div>`
  );
}

// ---------- Step 5: FP32 Accumulator & High-Precision Trap (DeepSeek-V3) ----------
function accumStageHtml(v) {
  const sw = swampingMetrics(v.bigSum, v.smallDelta);
  const curve = promotionCurve();
  const activePr = promotionErrorFor(v.promoNc);

  // Part A: 23 explicit mantissa bits strip (bits 22..10 kept by Hopper WGMMA, bits 9..0 truncated)
  let mStrip = '';
  const bx0 = 24;
  const bw = 36;
  for (let i = 0; i < 23; i++) {
    const kept = i < 13;
    const x = bx0 + i * bw;
    mStrip +=
      `<rect class="${kept ? 'mbit-keep' : 'mbit-drop'}" x="${x}" y="42" width="${bw - 3}" height="28" rx="3"/>` +
      svgText(x + (bw - 3) / 2, 60, `mbit-t${kept ? '' : ' drop'}`, `m${22 - i}`, 'middle');
  }
  const partATitle =
    lang === 'zh'
      ? `上半区 · FP32 23 位尾数解剖：Hopper FP8 WGMMA 仅保留前 13 位（约 14-bit），砍掉低 10 位 → 大数吃小数`
      : `Part A · FP32 23 mantissa bits: Hopper FP8 WGMMA keeps top 13 (~14-bit prec) and truncates bottom 10 → Swamping`;
  const partANote =
    lang === 'zh'
      ? `${num(sw.bigSum)} + 256 × ${sw.delta}：真值 = ${num(sw.trueSum, 3)} ｜ FP16 = ${num(sw.fp16.sum, 2)} ｜ Hopper 14-bit = ${num(sw.hopper14.sum, 2)} ｜ 真 FP32 = ${num(sw.fp32.sum, 3)}`
      : `${num(sw.bigSum)} + 256 × ${sw.delta}: True = ${num(sw.trueSum, 3)} | FP16 = ${num(sw.fp16.sum, 2)} | Hopper 14-bit = ${num(sw.hopper14.sum, 2)} | True FP32 = ${num(sw.fp32.sum, 3)}`;

  // Part B: Promotion Interval Curve (K=4096 = 128 WGMMA tiles)
  const gx0 = 104;
  const gx1 = 816;
  const gyTop = 148;
  const gyBot = 252;
  const maxErr = Math.max(...curve.map((p) => p.relErr), 0.012);
  const pts = curve.map((p, i) => {
    const x = gx0 + (i / (curve.length - 1)) * (gx1 - gx0);
    const y = gyBot - (p.relErr / maxErr) * (gyBot - gyTop);
    return { ...p, x, y };
  });

  let curveSvg =
    `<line class="axis-line" x1="${gx0}" y1="${gyBot}" x2="${gx1 + 20}" y2="${gyBot}"/>` +
    `<line class="axis-line" x1="${gx0}" y1="${gyTop - 6}" x2="${gx0}" y2="${gyBot}"/>` +
    `<line class="grid-line" x1="${gx0}" y1="${gyTop}" x2="${gx1 + 20}" y2="${gyTop}"/>` +
    svgText(gx0 - 8, gyTop + 4, 'zone mono', percent(maxErr, 2), 'end') +
    svgText(gx0 - 8, gyBot + 4, 'zone mono', '0.00%', 'end') +
    `<path class="promo-line" d="M ${pts.map((p) => `${p.x} ${p.y}`).join(' L ')}"/>`;

  for (const p of pts) {
    const isSel = p.nc === v.promoNc;
    const dotCls = isSel ? (p.nc === 128 ? 'on' : 'warn') : '';
    const xLbl =
      p.nc === 128
        ? lang === 'zh'
          ? 'N_c=128 (DeepSeek-V3)'
          : 'N_c=128 (DeepSeek-V3)'
        : p.nc === 4096
          ? lang === 'zh'
            ? 'N_c=4096 (无提升)'
            : 'N_c=4096 (No promo)'
          : `N_c=${p.nc} (${p.wgmmaSteps} WGMMA)`;
    curveSvg +=
      `<g role="button" tabindex="0" data-key="promo-pt-${p.nc}" data-promo="${p.nc}" aria-label="N_c=${p.nc}">` +
      `<circle class="promo-dot ${dotCls}" cx="${p.x}" cy="${p.y}" r="${isSel ? 7 : 5}"/>` +
      svgText(p.x, p.y - 12, isSel ? (p.nc === 128 ? 'tag-y' : 'tag-x') : 'tag-m', percent(p.relErr, 3), 'middle') +
      svgText(p.x, gyBot + 18, isSel ? 'zone-bold mono' : 'zone mono', xLbl, 'middle') +
      `</g>`;
  }

  const partBTitle =
    lang === 'zh'
      ? `下半区 · DeepSeek-V3 周期提升修复（K=4096 = 128 次 WGMMA）：当前 N_c=${activePr.nc} → 相对误差 ${percent(activePr.relErr, 3)}`
      : `Part B · DeepSeek-V3 Periodic Promotion (K=4096 = 128 WGMMA): N_c=${activePr.nc} → Rel Err ${percent(activePr.relErr, 3)}`;

  return (
    `<div class="ch3-card">` +
    `<svg class="ch3-svg swamp-stage" viewBox="0 0 900 284" role="img" aria-label="${lang === 'zh' ? 'FP32 累加器截断与周期提升图' : 'FP32 accumulator swamping and promotion'}">` +
    svgText(24, 24, 'zone-bold', partATitle) +
    mStrip +
    svgText(24, 92, sw.hopper14.swamped ? 'tag-x' : 'tag-y', partANote) +
    `<line class="axis-line" x1="20" y1="108" x2="880" y2="108"/>` +
    svgText(24, 130, 'zone-bold', partBTitle) +
    curveSvg +
    `</svg>` +
    `</div>`
  );
}

function accumInspectorHtml(v) {
  const sw = swampingMetrics(v.bigSum, v.smallDelta);
  const pr = promotionErrorFor(v.promoNc);
  const bigPresets = [
    ['64', '64'],
    ['512', '512'],
    ['1024', '1024'],
    ['4096', '4096'],
  ];
  const promoOpts = [
    ['128', '128 (4 WGMMA)'],
    ['512', '512'],
    ['2048', '2048'],
    ['4096', lang === 'zh' ? '4096 (不提升)' : '4096 (None)'],
  ];

  const chipNote =
    v.chipId === 'h100'
      ? lang === 'zh'
        ? 'H100 FP8 WGMMA 仅 ~14-bit 内部累加，必须靠软件每 N_c=128 提升到 CUDA Core 真 FP32。'
        : 'H100 FP8 WGMMA uses ~14-bit internal accumulation, requiring software promotion to CUDA Core FP32 every N_c=128.'
      : v.chipId === 'b200'
        ? lang === 'zh'
          ? 'B200 已在 TMEM 上支持完整 24-bit IEEE FP32 硬件累加，消除了 Hopper 的低位截断陷阱。'
          : 'B200 supports full 24-bit IEEE FP32 accumulation in TMEM, eliminating Hopper’s truncation trap.'
        : lang === 'zh'
          ? 'Rubin 延续 TMEM 架构，但内部累加器位宽尚未公开，图中演示 Hopper 截断与修复机制。'
          : 'Rubin continues TMEM accumulation, though exact internal accumulator width is undisclosed; chart illustrates the Hopper trap & fix.';

  return (
    `<div class="calc">` +
    `<label class="slider"><span>${lang === 'zh' ? '当前累加和（大数）' : 'Running sum (big)'}</span>` +
    `<output for="big-slider">${num(v.bigSum)}</output>` +
    `<input id="big-slider" type="range" min="64" max="4096" step="64" value="${v.bigSum}"/></label>` +
    `<div class="preset-row">${segButtons('big', lang === 'zh' ? '大数预设' : 'Big sum presets', bigPresets, v.bigSum)}</div>` +
    `<label class="slider" style="margin-top:8px"><span>${lang === 'zh' ? '每次累加小数 delta（×256 次）' : 'Small term delta (×256 adds)'}</span>` +
    `<output for="delta-slider">${v.smallDelta}</output>` +
    `<input id="delta-slider" type="range" min="0.01" max="0.25" step="0.0025" value="${v.smallDelta}"/></label>` +
    `<div class="ctrl-row" style="margin-top:8px"><span class="ctrl-lbl">${lang === 'zh' ? '提升间隔 N_c' : 'Promotion N_c'}</span>` +
    segButtons('promo', lang === 'zh' ? '提升间隔' : 'Promotion interval', promoOpts, v.promoNc) +
    `</div>` +
    `<p class="budget">${chipNote}</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '256 次累加的增量留存率' : 'Increment retained (256 adds)'}</h3>` +
    barRow('FP16 (11-bit)', 1 - sw.fp16.lossShare, `${num(sw.fp16.sum, 2)} (ULP=${num(sw.ulpFp16, 3)})`, sw.fp16.lossShare > 0.2 ? 'now xbar' : 'now') +
    barRow('Hopper WGMMA (~14b)', 1 - sw.hopper14.lossShare, `${num(sw.hopper14.sum, 2)} (ULP=${num(sw.ulpHopper, 4)})`, sw.hopper14.lossShare > 0.2 ? 'now xbar' : 'now tc') +
    barRow(lang === 'zh' ? '真 IEEE FP32 (24-bit)' : 'True FP32 (24-bit)', 1 - sw.fp32.lossShare, `${num(sw.fp32.sum, 3)} (ULP=${sw.ulpFp32.toExponential(1)})`, 'now tc') +
    `<p class="note">${lang === 'zh' ? `K=4096 提升 ${pr.promotions} 次（N_c=${pr.nc}）→ 相对误差 ${percent(pr.relErr, 3)}` : `K=4096 with ${pr.promotions} promotions (N_c=${pr.nc}) → rel err ${percent(pr.relErr, 3)}`}</p>` +
    `</div>`
  );
}

// ---------- Step 6: KV Cache Quantization & VRAM Ledger ----------
function kvStageHtml(v) {
  const m = kvLedgerMetrics(v.chipId, v.kvModel, v.kvWPrec, v.kvPrec, v.seqK, v.batch);
  const modelOpts = [
    ['llama70b', 'Llama-3 70B'],
    ['llama8b', 'Llama-3 8B'],
  ];
  const wOpts = [
    ['bf16', lang === 'zh' ? '权重: BF16' : 'W: BF16'],
    ['fp8', lang === 'zh' ? '权重: FP8' : 'W: FP8'],
    ['w4', lang === 'zh' ? '权重: 4-bit' : 'W: 4-bit'],
  ];
  const kvOpts = [
    ['fp16', 'KV: FP16'],
    ['fp8', 'KV: FP8'],
    ['int4', 'KV: INT4'],
  ];

  // Stacked VRAM bar plotted against HBM red OOM line.
  const barX = 24;
  const barW = 840;
  const barY = 50;
  const barH = 38;
  const maxGB = Math.max(m.hbmGB * 1.18, m.totalGB * 1.06);
  const px = (gb) => (gb / maxGB) * barW;

  const wW = px(m.weightGB);
  const rW = px(m.reserveGB);
  const kvW = px(m.kvGB);
  const oomX = barX + px(m.hbmGB);

  // Max batch comparison across FP16 / FP8 / INT4 KV at current seqK
  const maxB = Math.max(m.maxBatchInt4, 1);
  const bRow = (y, label, count, active) => {
    const bw = Math.max(4, (count / maxB) * 520);
    return (
      svgText(24, y + 14, active ? 'zone-bold' : 'zone', label) +
      `<rect class="seg-track" x="180" y="${y + 2}" width="520" height="16" rx="3"/>` +
      `<rect class="${active ? 'kv-c ok' : 'kv-w'}" x="180" y="${y + 2}" width="${count > 0 ? bw : 0}" height="16" rx="3"/>` +
      svgText(712, y + 14, active ? 'tag-y' : 'zone mono', lang === 'zh' ? `最多 ${count} 并发请求` : `up to ${count} concurrent reqs`)
    );
  };

  return (
    `<div class="ch3-card kv-bar-wrap">` +
    `<div class="ch3-head">` +
    segButtons('kvmodel', lang === 'zh' ? '模型' : 'Model', modelOpts, v.kvModel) +
    segButtons('kvw', lang === 'zh' ? '权重精度' : 'Weight precision', wOpts, v.kvWPrec) +
    segButtons('kvp', lang === 'zh' ? 'KV 精度' : 'KV precision', kvOpts, v.kvPrec) +
    `</div>` +
    `<svg class="ch3-svg" viewBox="0 0 900 218" role="img" aria-label="${lang === 'zh' ? 'KV Cache 显存账本图' : 'KV Cache VRAM ledger'}">` +
    svgText(24, 24, 'zone-bold', `${v.chip.full} (${m.hbmGB} GB ${v.chip.hbmType}) · ${m.model.name} · ${m.seqK}K × B=${m.batch}`) +
    svgText(
      864,
      24,
      m.oom ? 'oom-txt' : 'tag-y',
      `${num(m.totalGB, 1)} / ${m.hbmGB} GB · ${m.oom ? ui('oomTag') : ui('fitsTag')}`,
      'end',
    ) +
    `<rect class="seg-track" x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5"/>` +
    `<rect class="kv-w" x="${barX}" y="${barY}" width="${wW}" height="${barH}" rx="4"/>` +
    `<rect class="kv-r" x="${barX + wW}" y="${barY}" width="${rW}" height="${barH}"/>` +
    `<rect class="kv-c ${m.oom ? '' : 'ok'}" x="${barX + wW + rW}" y="${barY}" width="${kvW}" height="${barH}" rx="4"/>` +
    `<line class="oom-line" x1="${oomX}" y1="${barY - 12}" x2="${oomX}" y2="${barY + barH + 14}"/>` +
    svgText(Math.min(oomX, 790), barY - 15, 'oom-txt', `HBM ${m.hbmGB} GB`, 'middle') +
    // Legend under bar
    `<rect class="kv-w" x="24" y="102" width="11" height="10" rx="2"/>` +
    svgText(40, 111, 'zone mono', `${ui('weightsLbl')} ${num(m.weightGB, 1)} GB`) +
    `<rect class="kv-r" x="210" y="102" width="11" height="10" rx="2"/>` +
    svgText(226, 111, 'zone mono', `${ui('reserveLbl')} ${num(m.reserveGB, 1)} GB`) +
    `<rect class="kv-c ${m.oom ? '' : 'ok'}" x="408" y="102" width="11" height="10" rx="2"/>` +
    svgText(424, 111, 'zone mono', `${ui('kvLbl')} (${m.kvPrec.label}) ${num(m.kvGB, 1)} GB`) +
    svgText(
      24,
      138,
      'zone-bold',
      lang === 'zh'
        ? `在 ${m.seqK}K 上下文下，三种 KV 精度的最大安全并发（Batch）：`
        : `Max safe batch size at ${m.seqK}K context by KV precision:`,
    ) +
    bRow(148, 'FP16 / BF16 KV (2B)', m.maxBatchFp16, v.kvPrec === 'fp16') +
    bRow(172, 'FP8 KV (1B · 2×)', m.maxBatchFp8, v.kvPrec === 'fp8') +
    bRow(196, 'INT4 KV (0.5B · 4×)', m.maxBatchInt4, v.kvPrec === 'int4') +
    `</svg>` +
    `</div>`
  );
}

function kvInspectorHtml(v) {
  const m = kvLedgerMetrics(v.chipId, v.kvModel, v.kvWPrec, v.kvPrec, v.seqK, v.batch);
  const seqPresets = [
    ['4', '4K'],
    ['16', '16K'],
    ['32', '32K'],
    ['128', '128K'],
  ];
  const batchPresets = [
    ['1', '1'],
    ['8', '8'],
    ['32', '32'],
    ['128', '128'],
  ];

  const formulaTxt =
    `KV = 2 × ${m.model.layers} × ${m.model.nKvHeads} × ${m.model.dHead} × ${m.kvPrec.bpe}B` +
    ` = ${num(m.bytesPerToken / 1024, 0)} KiB/tok`;

  return (
    `<div class="calc">` +
    `<label class="slider"><span>${lang === 'zh' ? '上下文长度（Context Length）' : 'Context Length'}</span>` +
    `<output for="seq-slider">${m.seqK}K (${num(m.seqLen)})</output>` +
    `<input id="seq-slider" type="range" min="4" max="128" step="4" value="${v.seqK}"/></label>` +
    `<div class="preset-row">${segButtons('seq', lang === 'zh' ? '上下文预设' : 'Context presets', seqPresets, v.seqK)}</div>` +
    `<label class="slider" style="margin-top:8px"><span>${lang === 'zh' ? '并发数（Batch Size）' : 'Batch Size'}</span>` +
    `<output for="batch-slider">${v.batch}</output>` +
    `<input id="batch-slider" type="range" min="1" max="128" step="1" value="${v.batch}"/></label>` +
    `<div class="preset-row">${segButtons('batch', lang === 'zh' ? 'Batch 预设' : 'Batch presets', batchPresets, v.batch)}</div>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '显存账本明细' : 'VRAM ledger breakdown'}</h3>` +
    barRow(ui('weightsLbl'), m.weightGB / m.hbmGB, `${num(m.weightGB, 1)} GB`, 'now') +
    barRow(ui('kvLbl'), m.kvGB / m.hbmGB, `${num(m.kvGB, 1)} GB`, m.oom ? 'now xbar' : 'now tc') +
    barRow(ui('reserveLbl'), m.reserveGB / m.hbmGB, `${num(m.reserveGB, 1)} GB`, '') +
    `<p class="budget mono">${formulaTxt} · ${num(m.kvPerReqGB, 2)} GB/${lang === 'zh' ? '请求' : 'req'}</p>` +
    `<p class="note">${
      m.oom
        ? lang === 'zh'
          ? `超出 ${num(-m.headroomGB, 1)} GB！当前配置最多放 ${m.maxBatch} 个并发请求。`
          : `Over by ${num(-m.headroomGB, 1)} GB! Current config fits at most ${m.maxBatch} concurrent requests.`
        : lang === 'zh'
          ? `剩余 ${num(m.headroomGB, 1)} GB 余量（当前上限 ${m.maxBatch} 并发；DeepSeek-V3 MLA 还可先做低秩潜向量压缩）。`
          : `${num(m.headroomGB, 1)} GB headroom left (max ${m.maxBatch} reqs; DeepSeek-V3 MLA compresses KV further via low-rank latents).`
    }</p>` +
    `</div>`
  );
}

// ---------- Dispatchers ----------
function stageHtml(v) {
  switch (v.step.id) {
    case 'bits':
      return bitsStageHtml(v);
    case 'outlier':
      return outlierStageHtml(v);
    case 'scaling':
      return scalingStageHtml(v);
    case 'regime':
      return regimeStageHtml(v);
    case 'accum':
      return accumStageHtml(v);
    case 'kvcache':
      return kvStageHtml(v);
    default:
      return '';
  }
}

function inspectorHtml(v) {
  switch (v.step.id) {
    case 'bits':
      return bitsInspectorHtml(v);
    case 'outlier':
      return outlierInspectorHtml(v);
    case 'scaling':
      return scalingInspectorHtml(v);
    case 'regime':
      return regimeInspectorHtml(v);
    case 'accum':
      return accumInspectorHtml(v);
    case 'kvcache':
      return kvInspectorHtml(v);
    default:
      return '';
  }
}

// ---------- Real-Scale Anchor Strip ----------
function anchorHtml(v) {
  const cols = CH3_ANCHORS[v.step.id];
  const peaks = cols.map((col) => Math.max(...CHIP_IDS.map((c) => col.value(c) ?? 0)));
  const rows = CHIP_IDS.map((chipId) => {
    const chip = CHIPS[chipId];
    const mine = chipId === v.chipId;
    const cells = cols.map((col, i) => {
      const value = col.value(chipId);
      if (value === null) {
        const label =
          v.step.id === 'bits' || v.step.id === 'scaling'
            ? chipId === 'h100'
              ? ui('none')
              : ui('undisclosed')
            : ui('undisclosed');
        return `<td class="missing">${label}</td>`;
      }
      const text = col.text(value, chipId);
      if (!peaks[i]) return `<td>${text}</td>`;
      const width = (value / peaks[i]) * 100;
      return `<td><div><span>${text}</span><u><i style="width:${width}%"></i></u></div></td>`;
    });
    const current = mine ? ' aria-current="true"' : '';
    return (
      `<tr class="${mine ? 'mine' : ''}" data-chip="${chipId}">` +
      `<th scope="row"><button type="button" data-key="anchor-${chipId}" data-chip="${chipId}"${current}>${chip.name}</button></th>` +
      `${cells.join('')}</tr>`
    );
  });
  const head = cols.map((col) => `<th scope="col">${pick(col.label)}</th>`).join('');
  return (
    `<table><thead><tr><th scope="col">${ui('realScale')}</th>${head}</tr></thead>` +
    `<tbody>${rows.join('')}</tbody></table>` +
    `<p class="note">${pick(CH3_ANCHOR_NOTES[v.step.id])}</p>`
  );
}

// ---------- Reference Drawers ----------
const CH3_TERMS = [
  ['Subnormal', '次正规数（指数全 0 且尾数非 0）：隐含前导位由 1 变为 0，用来平滑填补最小规格化数到 0 之间的空隙。', 'Subnormal number (E=0, M≠0): drops the implicit leading 1 to smoothly bridge the gap down to zero.'],
  ['FP8 E4M3 vs E5M2', 'E4M3 放弃 Inf、仅 S.1111.111 为 NaN（上限 448），尾数更细适合权重/激活；E5M2 保留 Inf 与 5 位指数（上限 57,344），适合梯度。', 'E4M3 drops Inf (only S.1111.111 is NaN, max 448) for weights/activations; E5M2 keeps Inf and a 5-bit exponent (max 57,344) for gradients.'],
  ['NVFP4 E2M1', 'NVIDIA Blackwell 4 位浮点格式，无 Inf/NaN，全部 16 个编码为有限值 ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}，搭配 1×16 FP8 E4M3 + 全局 FP32 两级缩放。', 'NVIDIA Blackwell 4-bit float with no Inf/NaN—all 16 codes are finite ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}, paired with 1×16 FP8 E4M3 + global FP32 two-level scaling.'],
  ['SQNR', '信号量化噪声比 10·log10(Σx² / Σ(x−x̂)²)，单位 dB，每多 1 bit 均匀精度约提升 6 dB。', 'Signal-to-Quantization-Noise Ratio: 10·log10(Σx² / Σ(x−x̂)²) in dB; each extra uniform bit adds ~6 dB.'],
  ['Unpack Tax', 'W4A16 推理时把 4-bit 权重用标量 CUDA Core 位运算解包回 BF16 的开销：Decode 藏在 HBM 后面，Prefill 暴露在关键路径。', 'Scalar CUDA Core overhead of bit-unpacking 4-bit weights to BF16 in W4A16: hidden behind HBM in Decode, exposed on the critical path in Prefill.'],
  ['Swamping', '大数吃小数：当累加和很大时，新加入的小数低于当前指数的半个 ULP，被截断吞噬成 0。', 'When a running sum grows large, small increments fall below half an ULP and get truncated to zero.'],
  ['Promotion (N_c=128)', 'DeepSeek-V3 在 H100 上每做 4 次 FP8 WGMMA（128 个元素）就把部分和提升到 CUDA Core 真 24-bit FP32 寄存器并乘回块 Scale。', 'DeepSeek-V3’s H100 fix: every 4 FP8 WGMMA tiles (128 elements), promote partial sums to true 24-bit CUDA Core FP32 registers and apply block scales.'],
  ['KV Cache & MLA', 'GQA 显存按 2×L×n_kv×d_head×bytes×seq×batch 增长；FP8/INT4 量化可减半或减至 1/4，DeepSeek-V3 MLA 则在量化前先用低秩潜向量压缩。', 'GQA KV memory scales as 2×L×n_kv×d_head×bytes×seq×batch; FP8/INT4 cuts it 2×/4×, while DeepSeek-V3 MLA compresses via low-rank latents before quantization.'],
];

const CH3_CHEAT = [
  [{ zh: '业务场景', en: 'Workload' }, { zh: '推荐精度', en: 'Recommended Format' }, { zh: '底层硬件原因', en: 'Hardware Rationale' }],
  [{ zh: '大模型训练（前向 / 反向）', en: 'LLM Training (Fwd / Bwd)' }, { zh: '前向 FP8 E4M3 + 反向 E5M2（或 BF16）', en: 'Fwd FP8 E4M3 + Bwd E5M2 (or BF16)' }, { zh: 'E4M3 保尾数精度，E5M2 兜梯度动态范围；H100 需 N_c=128 FP32 提升', en: 'E4M3 preserves precision; E5M2 holds gradient range; promote every N_c=128 on H100' }],
  [{ zh: '低 Batch Decode（带宽受限）', en: 'Low-batch Decode (Mem-bound)' }, { zh: 'H100 选 W4A16；B200/Rubin 选 W4A4 NVFP4', en: 'H100: W4A16; B200/Rubin: W4A4 NVFP4' }, { zh: '权重流量砍 4× 直接提速，解包可隐藏在 HBM 等待背后', en: '4× less weight HBM traffic drives speedup; unpack hides behind HBM wait' }],
  [{ zh: '高并发 / 长 Prefill（算力受限）', en: 'High-batch / Prefill (Compute-bound)' }, { zh: 'H100 选 W8A8 FP8；B200/Rubin 选 W4A4 NVFP4', en: 'H100: W8A8 FP8; B200/Rubin: W4A4 NVFP4' }, { zh: '避免 W4A16 CUDA Core 解包税，跑满原生低精度 Tensor Core', en: 'Avoid W4A16 CUDA Core unpack tax; saturate native low-precision Tensor Cores' }],
  [{ zh: '长上下文高并发 OOM', en: 'Long-context Serving OOM' }, { zh: 'FP8 / INT4 KV Cache + PagedAttention', en: 'FP8 / INT4 KV Cache + PagedAttention' }, { zh: 'KV 显存与 Attention 读带宽同步降 2×/4×，并发翻倍', en: 'Cuts KV footprint & Attention HBM reads 2×/4×, multiplying batch capacity' }],
];

function formatsDrawer() {
  const rows = FLOAT_FORMAT_IDS.map((id) => {
    const f = FLOAT_FORMATS[id];
    const maxS = f.maxFinite > 1e6 ? f.maxFinite.toExponential(2) : num(f.maxFinite);
    const minS = f.minSub < 1e-3 ? f.minSub.toExponential(2) : String(f.minSub);
    const sp = f.nanRule === 'none' ? (lang === 'zh' ? '无 Inf/NaN' : 'No Inf/NaN') : f.hasInf ? (lang === 'zh' ? '有 Inf 与 NaN' : 'Inf + NaN') : lang === 'zh' ? '无 Inf，仅 1111.111=NaN' : 'No Inf, 1111.111=NaN';
    return `<tr><th scope="row">${f.name}</th><td>${f.spec}</td><td>${f.bias}</td><td>${maxS}</td><td>${minS}</td><td>${sp}</td></tr>`;
  }).join('');
  return (
    `<div class="scroll"><table><thead><tr>` +
    `<th>${lang === 'zh' ? '格式' : 'Format'}</th><th>${lang === 'zh' ? '符号+指数+尾数' : 'S+E+M'}</th><th>${lang === 'zh' ? '偏置' : 'Bias'}</th>` +
    `<th>${lang === 'zh' ? '最大有限值' : 'Max Finite'}</th><th>${lang === 'zh' ? '最小次正规' : 'Min Sub'}</th><th>${lang === 'zh' ? '特殊编码' : 'Specials'}</th>` +
    `</tr></thead><tbody>${rows}</tbody></table></div>`
  );
}

function termsDrawer() {
  return `<dl>${CH3_TERMS.map(([t, zh, en]) => `<dt>${t}</dt><dd>${pick({ zh, en })}</dd>`).join('')}</dl>`;
}

function cheatsheetDrawer() {
  const [h, ...body] = CH3_CHEAT;
  const thead = `<tr>${h.map((c) => `<th scope="col">${pick(c)}</th>`).join('')}</tr>`;
  const tbody = body
    .map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th scope="row">${pick(c)}</th>` : `<td>${pick(c)}</td>`)).join('')}</tr>`)
    .join('');
  return `<div class="scroll"><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></div>`;
}

const CH3_DRAWERS = {
  formats: formatsDrawer,
  terms: termsDrawer,
  cheatsheet: cheatsheetDrawer,
};

function drawerHtml(name, chipId) {
  return (
    `<header><h2 id="drawer-title">${ui(name)}</h2>` +
    `<button type="button" data-close>${ui('close')}</button></header>` +
    `<div class="drawer-body ${name}">${CH3_DRAWERS[name](chipId)}</div>`
  );
}
