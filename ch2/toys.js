// Chapter 2 interactive SVG toys, inspector panels, real-scale anchors, and reference drawers.

function svgText(x, y, cls, text, anchor = 'start') {
  return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${escapeHtml(text)}</text>`;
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

// ---------- Step 1: SM Floor Plan (1 SM = 4 Sub-cores) ----------
function smUnitRect(v, unitId, x, y, w, h, title, sub, tone) {
  const active = v.unit === unitId ? 'on' : '';
  const aria = `${title} ${sub}`.trim();
  return (
    `<g class="sm-unit ${tone} ${active}" role="button" tabindex="0" data-key="unit-${unitId}-${x}" data-unit="${unitId}" aria-label="${escapeHtml(aria)}">` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>` +
    svgText(x + 10, y + 17, 'u-title', title) +
    (sub ? svgText(x + 10, y + 31, 'u-sub', sub) : '') +
    '</g>'
  );
}

function smSvg(v) {
  const spec = SM_SPECS[v.chipId];
  const frameTitle =
    lang === 'zh'
      ? `${v.chip.full} · 1 个 SM（全卡共 ${v.chip.sms} 个）`
      : `${v.chip.full} · 1 SM (${v.chip.sms} total on chip)`;

  if (!spec.disclosed) {
    // Rubin: honestly mark undisclosed SM internals instead of inventing specs.
    const u = ui('undisclosed');
    let cols = '';
    for (let i = 0; i < 4; i++) {
      const x = 28 + i * 228;
      cols +=
        `<g class="subcore-box dashed">` +
        `<rect x="${x}" y="48" width="214" height="206" rx="6"/>` +
        svgText(x + 107, 136, 'u-title muted', lang === 'zh' ? `Sub-core 结构` : 'Sub-core layout', 'middle') +
        svgText(x + 107, 158, 'u-badge', u, 'middle') +
        svgText(x + 107, 182, 'u-sub', 'CUDA / SFU / RF / TC', 'middle') +
        '</g>';
    }
    const disclosedNote =
      lang === 'zh'
        ? `已公开：${v.chip.sms} SM · ${v.chip.fp8} PFLOPS FP8 稠密 · 延续 TMEM 累加架构`
        : `Disclosed: ${v.chip.sms} SMs · ${v.chip.fp8} PFLOPS FP8 dense · TMEM accumulator arch`;
    return (
      `<svg class="chip ch2-svg" viewBox="0 0 962 368" role="group" aria-label="${escapeHtml(frameTitle)}">` +
      svgText(14, 16, 'zone', frameTitle) +
      '<rect class="sm-outer" x="12" y="24" width="938" height="336" rx="8"/>' +
      cols +
      `<g class="sm-unit dashed" role="button" tabindex="0" data-key="unit-smem-r" data-unit="smem" aria-label="SMEM ${u}">` +
      `<rect x="28" y="272" width="442" height="72" rx="6"/>` +
      svgText(42, 298, 'u-title muted', `SMEM / L1 · ${u}`) +
      svgText(42, 318, 'u-sub', lang === 'zh' ? 'NVIDIA 尚未公布 Rubin 每 SM SRAM 容量' : 'Per-SM SRAM size not yet published by NVIDIA') +
      '</g>' +
      `<g class="sm-unit tone-y ${v.unit === 'tmem' ? 'on' : ''}" role="button" tabindex="0" data-key="unit-tmem-r" data-unit="tmem" aria-label="TMEM ${u}">` +
      `<rect x="484" y="272" width="448" height="72" rx="6"/>` +
      svgText(498, 298, 'u-title', `TMEM · ${u}`) +
      svgText(498, 318, 'u-sub', disclosedNote) +
      '</g>' +
      '</svg>'
    );
  }

  let subcores = '';
  for (let i = 0; i < 4; i++) {
    const x = 28 + i * 228;
    const ix = x + 9;
    const iw = 196;
    subcores +=
      `<g class="subcore-box">` +
      `<rect x="${x}" y="44" width="214" height="222" rx="6"/>` +
      svgText(x + 10, 61, 'sub-head', `Sub-core ${i} (SMSP)`) +
      smUnitRect(v, 'sched', ix, 69, iw, 34, 'Warp Scheduler', lang === 'zh' ? '发射 · 最多 16 Warp' : 'Dispatch · 16 warps max', 'tone-n') +
      smUnitRect(v, 'rf', ix, 108, iw, 36, lang === 'zh' ? '寄存器堆 · 64 KB' : 'Register File · 64 KB', lang === 'zh' ? '16,384 个 32 位寄存器' : '16,384 × 32-bit regs', 'tone-w') +
      smUnitRect(v, 'cuda', ix, 149, iw, 34, `32 × FP32 CUDA Cores`, lang === 'zh' ? '标量 / 逐元素 ALU' : 'Scalar / Elementwise ALU', 'tone-n') +
      smUnitRect(v, 'sfu', ix, 188, iw, 34, `4 × SFU (MUFU.EX2)`, 'exp2 / rsqrt / rcp', 'tone-x') +
      smUnitRect(v, 'tc', ix, 227, iw, 33, `1 × Tensor Core`, `${spec.tcGen} MMA`, 'tone-y') +
      '</g>';
  }

  let pool = '';
  if (spec.tmemKB) {
    pool =
      smUnitRect(v, 'smem', 28, 282, 368, 62, `SMEM / L1 · ${spec.smemPoolKB} KB`, lang === 'zh' ? `最高配 ${spec.smemMaxKB} KB SMEM · 32 Banks` : `Up to ${spec.smemMaxKB} KB SMEM · 32 banks`, 'tone-w') +
      smUnitRect(v, 'tmem', 408, 282, 310, 62, `TMEM · ${spec.tmemKB} KB`, lang === 'zh' ? 'Blackwell 专用累加器（与 256 KB RF 并存）' : 'Blackwell MMA accumulator (alongside 256 KB RF)', 'tone-y') +
      smUnitRect(v, 'tma', 730, 282, 204, 62, 'TMA Engine', lang === 'zh' ? '异步 2D 块搬运 + Swizzle' : 'Async 2D bulk copy + swizzle', 'tone-n');
  } else {
    pool =
      smUnitRect(v, 'smem', 28, 282, 636, 62, lang === 'zh' ? `SMEM / L1 共享池 · ${spec.smemPoolKB} KB` : `SMEM / L1 Shared Pool · ${spec.smemPoolKB} KB`, lang === 'zh' ? `4 个 Sub-core 共享 · 最高配 ${spec.smemMaxKB} KB SMEM · 32 Banks` : `Shared by all 4 sub-cores · up to ${spec.smemMaxKB} KB SMEM · 32 banks`, 'tone-w') +
      smUnitRect(v, 'tma', 678, 282, 256, 62, 'TMA Engine', lang === 'zh' ? '异步 2D 块搬运 + Swizzle' : 'Async 2D bulk copy + swizzle', 'tone-n');
  }

  const rfFoot =
    lang === 'zh'
      ? `整 SM 合计：256 KB 寄存器（65,536 个）· 128 FP32 CUDA · 16 SFU · 4 Tensor Core`
      : `SM Total: 256 KB RF (65,536 regs) · 128 FP32 CUDA · 16 SFU · 4 Tensor Cores`;

  return (
    `<svg class="chip ch2-svg" viewBox="0 0 962 368" role="group" aria-label="${escapeHtml(frameTitle)}">` +
    svgText(14, 16, 'zone', frameTitle) +
    svgText(948, 16, 'zone', rfFoot, 'end') +
    '<rect class="sm-outer" x="12" y="24" width="938" height="336" rx="8"/>' +
    subcores +
    pool +
    '</svg>'
  );
}

// ---------- Step 2: CUDA Core vs Tensor Core (30x Gap) ----------
function raceGridSvg(x, y, step, mode) {
  const cell = 30;
  let html = '';
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const val = raceOutput(r, c);
      let cls = 'rc-pending';
      let shown = '·';
      if (mode === 'tc') {
        if (step >= 1) {
          cls = 'rc-done-y';
          shown = String(val);
        }
      } else {
        if (idx < step - 1) {
          cls = 'rc-done-w';
          shown = String(val);
        } else if (idx === step - 1) {
          cls = 'rc-now-w';
          shown = String(val);
        }
      }
      const cx = x + c * cell;
      const cy = y + r * cell;
      html +=
        `<g class="rc ${cls}">` +
        `<rect x="${cx}" y="${cy}" width="${cell - 2}" height="${cell - 2}" rx="3"/>` +
        svgText(cx + (cell - 2) / 2, cy + 19, 'rc-val', shown, 'middle') +
        '</g>';
    }
  }
  return html;
}

function gapSvg(v) {
  const cudaDone = v.raceStep; // 0..16 cells (64 FMAs)
  const tcDone = v.raceStep >= 1 ? 16 : 0;
  const cudaLabel = lang === 'zh' ? 'CUDA Core · 标量逐格 FMA' : 'CUDA Core · Scalar FMA cell-by-cell';
  const tcLabel = lang === 'zh' ? 'Tensor Core · 单条 Warp MMA 指令' : 'Tensor Core · Single Warp MMA Tile';
  const cudaStat =
    lang === 'zh'
      ? `已完成 ${cudaDone}/16 格（${cudaDone * 4}/64 次 FMA）`
      : `${cudaDone}/16 cells (${cudaDone * 4}/64 FMAs)`;
  const tcStat =
    tcDone === 16
      ? lang === 'zh'
        ? '1 拍吞完 16 格（64/64 FMA 完成！）'
        : 'All 16 cells done in 1 burst (64/64 FMAs)!'
      : lang === 'zh'
        ? '等待发射 1 条 4×4 MMA'
        : 'Ready for 1 matrix MMA op';

  const barLeft = 220;
  const barWidth = 430;
  const maxTflops = 1979;
  const bars = GAP_BARS.map((b, i) => {
    const by = 256 + i * 32;
    const w = Math.max(4, (b.dense / maxTflops) * barWidth);
    const ratioStr = b.ratio === 1 ? '1.0×' : `${num(b.ratio, 1)}×`;
    const sparseNote =
      b.sparse === null
        ? ''
        : lang === 'zh'
          ? `  (2:4 稀疏 ${num(b.sparse)})`
          : `  (2:4 sparse ${num(b.sparse)})`;
    return (
      svgText(barLeft - 12, by + 14, 'g-label', pick(b.label), 'end') +
      `<rect class="g-track" x="${barLeft}" y="${by + 2}" width="${barWidth}" height="16" rx="3"/>` +
      `<rect class="g-fill-${b.color}" x="${barLeft}" y="${by + 2}" width="${w}" height="16" rx="3"/>` +
      svgText(barLeft + w + 10, by + 14, 'g-val', `${num(b.dense)} TFLOPS · ${ratioStr}${sparseNote}`)
    );
  }).join('');

  const barTitle =
    lang === 'zh'
      ? 'H100 SXM5 官方稠密算力等比例对比（实心条为稠密，括号为 2:4 稀疏标称值）'
      : 'H100 SXM5 official dense throughput to scale (solid = dense; parentheses = 2:4 sparse)';

  return (
    `<svg class="chip ch2-svg" viewBox="0 0 962 364" role="group" aria-label="CUDA Core vs Tensor Core">` +
    // Left arena: CUDA Core
    `<g class="race-box race-cuda">` +
    `<rect x="12" y="10" width="454" height="206" rx="8"/>` +
    svgText(28, 34, 'r-title', cudaLabel) +
    svgText(28, 52, 'r-sub', 'for k in 0..3: acc += A[r,k] * B[k,c]  // FFMA') +
    raceGridSvg(28, 66, cudaDone, 'cuda') +
    svgText(176, 102, 'r-metric', `${cudaDone * 4} / 64 FMA`) +
    svgText(176, 124, 'r-sub', cudaStat) +
    `<rect class="g-track" x="176" y="140" width="268" height="10" rx="3"/>` +
    `<rect class="g-fill-w" x="176" y="140" width="${(cudaDone / 16) * 268}" height="10" rx="3"/>` +
    svgText(176, 174, 'r-note', lang === 'zh' ? '每步取指 + 读 RF + 写回：128 FP32 核/SM' : 'Scalar issue + RF traffic every step · 128 FP32/SM') +
    '</g>' +
    // Right arena: Tensor Core
    `<g class="race-box race-tc ${tcDone === 16 ? 'done' : ''}">` +
    `<rect x="496" y="10" width="454" height="206" rx="8"/>` +
    svgText(512, 34, 'r-title y', tcLabel) +
    svgText(512, 52, 'r-sub', 'wgmma.mma_async / tcgen05.mma  // whole tile') +
    raceGridSvg(512, 66, cudaDone, 'tc') +
    svgText(660, 102, 'r-metric y', tcDone === 16 ? '64 / 64 FMA ✓' : '0 / 64 FMA') +
    svgText(660, 124, 'r-sub', tcStat) +
    `<rect class="g-track" x="660" y="140" width="268" height="10" rx="3"/>` +
    `<rect class="g-fill-y" x="660" y="140" width="${(tcDone / 16) * 268}" height="10" rx="3"/>` +
    svgText(660, 174, 'r-note', lang === 'zh' ? '1 个 H100 SM 每周期 4,096 次 FP8 乘加' : '1 H100 SM issues 4,096 FP8 MACs / cycle') +
    '</g>' +
    // Throughput bars
    svgText(14, 240, 'zone', barTitle) +
    bars +
    '</svg>'
  );
}

// ---------- Step 3: FlashAttention Non-GEMM Tax ----------
function softmaxSvg(v) {
  const m = flashAttentionMetrics(v.headDim, v.prec);
  const left = 24;
  const width = 914;

  // Bar 1: FLOPs share
  const fQkW = width * m.qkFlopShare;
  const fSmW = Math.max(8, width * m.smFlopShare);
  const fPvW = width - fQkW - fSmW;

  // Bar 2: Cycle share
  const cQkW = width * m.qkCycShare;
  const cSmW = width * m.smCycShare;
  const cPvW = width - cQkW - cSmW;
  const cSfuW = cSmW * (m.sfuCyc / m.smCyc);

  const flopHead =
    lang === 'zh'
      ? `1. 计算量占比（FLOPs） · Tile 128×128, d=${m.headDim}, ${m.prec.toUpperCase()} · Softmax 仅占 ${percent(m.smFlopShare)}`
      : `1. Share of FLOPs · Tile 128×128, d=${m.headDim}, ${m.prec.toUpperCase()} · Softmax is only ${percent(m.smFlopShare)}`;
  const cycHead =
    lang === 'zh'
      ? `2. 实际 SM 时钟周期占比 · 总计 ${num(m.totalCyc)} 周期 · Softmax 暴涨至 ${percent(m.smCycShare)}！`
      : `2. Actual SM Cycle Share · ${num(m.totalCyc)} cycles total · Softmax swells to ${percent(m.smCycShare)}!`;

  return (
    `<svg class="chip ch2-svg" viewBox="0 0 962 356" role="group" aria-label="FlashAttention Softmax bottleneck">` +
    svgText(left, 26, 'zone-bold', flopHead) +
    `<g class="stack-bar">` +
    `<rect class="sb-y" x="${left}" y="38" width="${fQkW}" height="44" rx="4"/>` +
    svgText(left + fQkW / 2, 65, 'sb-txt', `Q·Kᵀ (${percent(m.qkFlopShare)})`, 'middle') +
    `<rect class="sb-x" x="${left + fQkW}" y="38" width="${fSmW}" height="44"/>` +
    `<rect class="sb-y2" x="${left + fQkW + fSmW}" y="38" width="${fPvW}" height="44" rx="4"/>` +
    svgText(left + fQkW + fSmW + fPvW / 2, 65, 'sb-txt', `P·V (${percent(m.qkFlopShare)})`, 'middle') +
    `<path class="callout-line" d="M${left + fQkW + fSmW / 2} 84V104"/>` +
    svgText(left + fQkW + fSmW / 2, 118, 'callout-x', `Softmax: ${percent(m.smFlopShare)} FLOPs (${num(m.smFlops)} ops)`, 'middle') +
    '</g>' +

    svgText(left, 152, 'zone-bold', cycHead) +
    `<g class="stack-bar">` +
    `<rect class="sb-y" x="${left}" y="164" width="${cQkW}" height="52" rx="4"/>` +
    svgText(left + cQkW / 2, 195, 'sb-txt', `Q·Kᵀ · ${num(m.qkCyc)}c`, 'middle') +
    `<g class="bar-softmax-cyc">` +
    `<rect class="sb-x" x="${left + cQkW}" y="164" width="${cSfuW}" height="52"/>` +
    `<rect class="sb-x2" x="${left + cQkW + cSfuW}" y="164" width="${cSmW - cSfuW}" height="52"/>` +
    svgText(left + cQkW + cSfuW / 2, 187, 'sb-txt-w', `SFU MUFU.EX2`, 'middle') +
    svgText(left + cQkW + cSfuW / 2, 205, 'sb-txt-w', `${num(m.sfuCyc)}c`, 'middle') +
    svgText(left + cQkW + cSfuW + (cSmW - cSfuW) / 2, 187, 'sb-txt', `FP32`, 'middle') +
    svgText(left + cQkW + cSfuW + (cSmW - cSfuW) / 2, 205, 'sb-txt', `${num(m.fp32Cyc)}c`, 'middle') +
    '</g>' +
    `<rect class="sb-y2" x="${left + cQkW + cSmW}" y="164" width="${cPvW}" height="52" rx="4"/>` +
    svgText(left + cQkW + cSmW + cPvW / 2, 195, 'sb-txt', `P·V · ${num(m.pvCyc)}c`, 'middle') +
    '</g>' +

    // 3 Hardware rate cards below
    `<g class="rate-card">` +
    `<rect x="24" y="246" width="294" height="92" rx="6"/>` +
    svgText(40, 270, 'u-title y', `Tensor Core (${m.prec.toUpperCase()})`) +
    svgText(40, 298, 'rc-big y', `${num(m.tcRate)} FLOPs/cyc`) +
    svgText(40, 322, 'u-sub', `Q·Kᵀ ${num(m.qkCyc)}c + P·V ${num(m.pvCyc)}c`) +
    '</g>' +
    `<g class="rate-card">` +
    `<rect x="334" y="246" width="294" height="92" rx="6"/>` +
    svgText(350, 270, 'u-title', `FP32 CUDA Cores (128 / SM)`) +
    svgText(350, 298, 'rc-big', `128 ALU ops/cyc`) +
    svgText(350, 322, 'u-sub', `max / sub / sum / rescale = ${num(m.fp32Cyc)}c`) +
    '</g>' +
    `<g class="rate-card warn">` +
    `<rect x="644" y="246" width="294" height="92" rx="6"/>` +
    svgText(660, 270, 'u-title x', `SFU · MUFU.EX2 (16 / SM)`) +
    svgText(660, 298, 'rc-big x', `16 exp2 ops/cyc`) +
    svgText(660, 322, 'u-sub', lang === 'zh' ? `比 ${m.prec.toUpperCase()} TC 慢 ${num(m.tcRate / 16)}× · 独占 ${num(m.sfuCyc)}c` : `${num(m.tcRate / 16)}× fewer ops/cyc than ${m.prec.toUpperCase()} TC · ${num(m.sfuCyc)}c`) +
    '</g>' +
    '</svg>'
  );
}

// ---------- Step 4: Warp Latency Hiding & Branch Divergence ----------
function warpSvg(v) {
  const m = warpHidingMetrics(v.warpsPerSub, v.divergent);
  const tlLeft = 110;
  const tlW = 824;
  const scale = tlW / m.windowCyc;

  // Warp 0 row: 44c math + 646c HBM stall
  const w0MathW = WARP_MATH_CYC * scale;
  const w0StallW = m.hbm * scale;

  // Issue bus: W warps filling slots of 44c each
  let slots = '';
  for (let i = 0; i < m.warpsPerSub; i++) {
    const start = i * WARP_MATH_CYC;
    if (start >= m.windowCyc) break;
    const len = Math.min(WARP_MATH_CYC, m.windowCyc - start);
    const sx = tlLeft + start * scale;
    const sw = Math.max(2, len * scale - 2);
    const cls = i === 0 ? 'slot-w0' : 'slot-wi';
    slots +=
      `<rect class="${cls}" x="${sx}" y="114" width="${sw}" height="34" rx="3"/>` +
      (sw >= 28 ? svgText(sx + sw / 2, 135, 'slot-txt', `W${i}`, 'middle') : '');
  }
  const idleX = tlLeft + m.busyCyc * scale;
  const idleW = Math.max(0, m.idleCyc * scale);

  // Bottom 32-lane SIMT bar
  const laneX0 = 110;
  const lanePitch = 25.5;
  let pass1 = '';
  let pass2 = '';
  for (let lane = 0; lane < 32; lane++) {
    const lx = laneX0 + lane * lanePitch;
    const isEven = lane % 2 === 0;
    const p1On = !v.divergent || isEven;
    pass1 +=
      `<rect class="lane ${p1On ? 'on-y' : 'off'}" x="${lx}" y="250" width="22" height="26" rx="3"/>` +
      svgText(lx + 11, 267, p1On ? 'lane-t on' : 'lane-t', p1On ? String(lane) : '×', 'middle');
    if (v.divergent) {
      const p2On = !isEven;
      pass2 +=
        `<rect class="lane ${p2On ? 'on-x' : 'off'}" x="${lx}" y="288" width="22" height="26" rx="3"/>` +
        svgText(lx + 11, 305, p2On ? 'lane-t on' : 'lane-t', p2On ? String(lane) : '×', 'middle');
    }
  }

  const headTop =
    lang === 'zh'
      ? `1. Warp 调度器 0 周期切换（1 个 Sub-core · HBM 延迟 ${m.hbm} 周期，arXiv:2608.15764）`
      : `1. Zero-overhead Warp Switching (1 Sub-core · ${m.hbm}-cycle HBM stall, arXiv:2608.15764)`;
  const headBot =
    lang === 'zh'
      ? `2. SIMT 32 线程锁步执行（${v.divergent ? 'if/else 分叉：2 趟串行，50% 通道空转' : '无分叉：32 条通道 100% 并行'}）`
      : `2. 32-Thread SIMT Lockstep (${v.divergent ? 'Divergent if/else: 2 serial passes, 50% masked off' : 'Uniform: all 32 lanes active in 1 pass'})`;

  return (
    `<svg class="chip ch2-svg" viewBox="0 0 962 360" role="group" aria-label="Warp latency hiding and divergence">` +
    `<g class="warp-timeline">` +
    svgText(14, 22, 'zone-bold', headTop) +
    // Warp 0
    svgText(14, 69, 'g-label', 'Warp 0') +
    `<rect class="slot-w0" x="${tlLeft}" y="48" width="${w0MathW - 2}" height="32" rx="3"/>` +
    svgText(tlLeft + w0MathW / 2, 68, 'slot-txt', '44c', 'middle') +
    `<rect class="stall-box" x="${tlLeft + w0MathW}" y="48" width="${w0StallW}" height="32" rx="3"/>` +
    svgText(tlLeft + w0MathW + w0StallW / 2, 68, 'stall-txt', lang === 'zh' ? `等待 HBM 返回（${m.hbm} 周期）` : `Waiting for HBM load (${m.hbm} cycles)`, 'middle') +
    // Issue Bus
    svgText(14, 135, 'g-label', lang === 'zh' ? '发射流水线' : 'SM Issue Bus') +
    `<rect class="idle-box" x="${tlLeft}" y="114" width="${tlW}" height="34" rx="3"/>` +
    slots +
    (idleW > 70
      ? svgText(idleX + idleW / 2, 135, 'stall-txt', lang === 'zh' ? `空闲气泡 ${m.idleCyc}c` : `Idle bubble ${m.idleCyc}c`, 'middle')
      : '') +
    svgText(tlLeft, 170, 'axis', '0c') +
    svgText(tlLeft + w0MathW, 170, 'axis', '44c', 'middle') +
    svgText(tlLeft + tlW, 170, 'axis', `${m.windowCyc}c`, 'end') +
    svgText(
      tlLeft + tlW / 2,
      170,
      'u-title y',
      lang === 'zh'
        ? `当前驻留 ${m.warpsPerSub} Warp/Sub-core（${m.warpsSm}/SM）→ 活跃占比 ${percent(m.activeShare)}`
        : `${m.warpsPerSub} warps/sub-core (${m.warpsSm}/SM) → ${percent(m.activeShare)} active`,
      'middle',
    ) +
    '</g>' +

    // Divider
    '<path class="rule" d="M14 196H948"/>' +
    // SIMT lanes
    svgText(14, 224, 'zone-bold', headBot) +
    svgText(14, 267, 'g-label', v.divergent ? (lang === 'zh' ? '第 1 趟 (if)' : 'Pass 1 (if)') : (lang === 'zh' ? '第 1 趟 (全部)' : 'Pass 1 (all)')) +
    pass1 +
    (v.divergent
      ? svgText(14, 305, 'g-label', lang === 'zh' ? '第 2 趟 (else)' : 'Pass 2 (else)') + pass2
      : svgText(laneX0, 308, 'u-sub', lang === 'zh' ? '所有 32 个线程执行同一条指令，无需遮蔽（1× 周期，100% 通道效率）' : 'All 32 lanes follow the same instruction with no masking (1× cycles, 100% lane efficiency)')) +
    (v.divergent
      ? svgText(laneX0, 340, 'callout-x', lang === 'zh' ? '结果：同一段代码跑了 2 趟（2× 周期），每趟 16 个线程被硬件掩码关掉！' : 'Result: 2 serial passes (2× cycles), with 16 lanes predicated off on each pass!')
      : '') +
    '</svg>'
  );
}

// ---------- Step 5: Register Budget & Occupancy Cliff ----------
function regsSvg(v) {
  const m = occupancyMetrics(v.regs);
  const pts = occupancyCurvePoints();

  // Left chart geometry
  const cl = 58;
  const cr = 564;
  const ct = 32;
  const cb = 304;
  const xOf = (r) => cl + ((r - 16) / (288 - 16)) * (cr - cl);
  const yOf = (occ) => cb - occ * (cb - ct);

  const pathD = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.r).toFixed(1)} ${yOf(p.occ).toFixed(1)}`)
    .join('');

  const xTicks = [16, 32, 64, 96, 128, 192, 255, 288];
  const yTicks = [0, 0.25, 0.5, 0.75, 1.0];
  const spillX = xOf(255);

  const dotX = xOf(v.regs);
  const dotY = yOf(m.occupancy);

  // Right panel: 4 Sub-core RF partitions (16,384 regs each)
  const rx0 = 606;
  const rw = 336;
  let rfBars = '';
  for (let s = 0; s < 4; s++) {
    const ry = 56 + s * 46;
    const usedRatio = (m.warpsPerSub * m.regsPerWarp) / 16384;
    const usedW = usedRatio * (rw - 80);
    // Draw warp separators inside the used bar
    let segs = '';
    const slotW = usedW / Math.max(1, m.warpsPerSub);
    for (let w = 0; w < m.warpsPerSub; w++) {
      segs += `<rect class="rf-slot" x="${rx0 + 74 + w * slotW}" y="${ry}" width="${Math.max(1, slotW - 1.5)}" height="24" rx="2"/>`;
    }
    rfBars +=
      svgText(rx0, ry + 16, 'u-sub', `Sub-core ${s}`) +
      `<rect class="rf-waste" x="${rx0 + 74}" y="${ry}" width="${rw - 80}" height="24" rx="3"/>` +
      segs;
  }

  const spillBox =
    m.spillRegs > 0
      ? `<g class="spill-pipe">` +
        `<rect x="${rx0}" y="256" width="${rw}" height="74" rx="6"/>` +
        svgText(rx0 + 14, 280, 'u-title x', lang === 'zh' ? `⚠ 触发 Register Spill！` : `⚠ Register Spill Triggered!`) +
        svgText(
          rx0 + 14,
          300,
          'u-sub',
          lang === 'zh'
            ? `超出 255 上限 ${m.spillRegs} reg/thr（${m.spillBytes} B）→ 漏往 Local Memory`
            : `${m.spillRegs} regs/thr (${m.spillBytes} B) overflow 255 cap → Local Memory`,
        ) +
        svgText(rx0 + 14, 318, 'u-sub', lang === 'zh' ? '落入 L1/L2/HBM，性能暴跌' : 'Spills hit L1/L2/HBM and crush throughput') +
        '</g>'
      : `<g class="rf-ok">` +
        `<rect x="${rx0}" y="256" width="${rw}" height="74" rx="6"/>` +
        svgText(rx0 + 14, 280, 'u-title y', lang === 'zh' ? `0 Spill · 全部留在片上 RF` : `0 Spill · Fully On-Chip in RF`) +
        svgText(
          rx0 + 14,
          300,
          'u-sub',
          lang === 'zh'
            ? `每 Warp 占用 ${num(m.regsPerWarp)} regs · 活跃 ${m.activeWarps}/64 Warps`
            : `${num(m.regsPerWarp)} regs/warp · ${m.activeWarps}/64 active warps`,
        ) +
        svgText(
          rx0 + 14,
          318,
          'u-sub',
          lang === 'zh'
            ? `碎片浪费：${num(m.wastedRegs)} / 65,536 regs（${percent(m.wastedRegs / 65536)}）`
            : `Fragmentation: ${num(m.wastedRegs)} / 65,536 regs (${percent(m.wastedRegs / 65536)})`,
        ) +
        '</g>';

  const cliffHead =
    v.chipId === 'rubin'
      ? lang === 'zh'
        ? 'Occupancy 阶梯悬崖（256 KB 示意模型 · Rubin RF 未公开）'
        : 'Occupancy Cliff (256 KB model · Rubin RF undisclosed)'
      : lang === 'zh'
        ? 'Occupancy 阶梯悬崖（H100 / B200 · 256 KB RF）'
        : 'Occupancy Cliff Step Function (H100 / B200 · 256 KB RF)';

  return (
    `<svg class="chip ch2-svg" viewBox="0 0 962 356" role="group" aria-label="Register Occupancy Cliff">` +
    svgText(cl, 18, 'zone-bold', cliffHead) +
    // Spill zone shading
    `<rect class="spill-zone" x="${spillX}" y="${ct}" width="${cr - spillX}" height="${cb - ct}"/>` +
    svgText(spillX + (cr - spillX) / 2, ct + 18, 'callout-x', lang === 'zh' ? '溢出区' : 'Spill', 'middle') +
    // Grid ticks
    yTicks
      .map(
        (t) =>
          `<path class="tick" d="M${cl} ${yOf(t)}H${cr}"/>` +
          svgText(cl - 8, yOf(t) + 4, 'axis', `${Math.round(t * 100)}%`, 'end'),
      )
      .join('') +
    xTicks
      .map(
        (t) =>
          `<path class="tick" d="M${xOf(t)} ${ct}V${cb}"/>` +
          svgText(xOf(t), cb + 16, 'axis', String(t), 'middle'),
      )
      .join('') +
    svgText(cr, cb + 36, 'axis', lang === 'zh' ? '每线程寄存器数（regs / thread）' : 'Registers per thread', 'end') +
    // Cliff annotations
    svgText(xOf(33) + 6, yOf(0.87), 'u-sub', '32→33: 100%→75%') +
    svgText(xOf(65) + 6, yOf(0.54), 'u-sub', '64→65: 50%→44%') +
    // Curve + live dot
    `<path class="cliff-line" d="${pathD}"/>` +
    `<path class="drop" d="M${dotX} ${dotY}V${cb}"/>` +
    `<circle class="cliff-dot ${m.spillRegs > 0 ? 'warn' : ''}" cx="${dotX}" cy="${dotY}" r="7"/>` +
    svgText(
      dotX + (v.regs > 180 ? -12 : 12),
      Math.max(ct + 18, dotY - 10),
      m.spillRegs > 0 ? 'callout-x' : 'dot-label',
      `${v.regs} regs · ${m.activeWarps}W (${percent(m.occupancy)})`,
      v.regs > 180 ? 'end' : 'start',
    ) +
    // Right panel
    svgText(rx0, 18, 'zone-bold', lang === 'zh' ? '256 KB 寄存器堆切分（4 × 16,384）' : '256 KB Register File (4 × 16,384)') +
    svgText(rx0, 38, 'u-sub', lang === 'zh' ? '绿 = 已分配 Warp · 灰 = 放不下下一个 Warp 的碎片' : 'Green = active warps · Grey = unusable fragmentation') +
    rfBars +
    spillBox +
    '</svg>'
  );
}

// ---------- Step 6: Global Coalescing + SMEM Bank Conflict & XOR Swizzle ----------
function memSvg(v) {
  const coal = coalescingMetrics(v.stride);
  const bank = smemBankMetrics(v.swizzle);

  // Upper panel: 32 threads -> cache lines
  const tLeft = 24;
  const tPitch = 28.8;
  const shownLines = Math.min(8, coal.tx);
  const lineW = (914 - (shownLines - 1) * 10) / shownLines;

  let tBoxes = '';
  let wires = '';
  for (let tid = 0; tid < 32; tid++) {
    const tx = tLeft + tid * tPitch;
    const lineIdx = Math.min(shownLines - 1, Math.floor((tid * shownLines) / 32));
    const targetX = tLeft + lineIdx * (lineW + 10) + lineW / 2;
    const isGood = coal.tx === 1;
    tBoxes +=
      `<rect class="t-mini ${isGood ? 'y' : 'x'}" x="${tx}" y="38" width="24" height="20" rx="2"/>` +
      svgText(tx + 12, 52, 't-mini-txt', `T${tid}`, 'middle');
    if (tid % 2 === 0 || coal.tx === 1) {
      wires += `<path class="coal-wire ${isGood ? 'y' : 'x'}" d="M${tx + 12} 58L${targetX} 92"/>`;
    }
  }

  let cacheLines = '';
  for (let i = 0; i < shownLines; i++) {
    const lx = tLeft + i * (lineW + 10);
    const label =
      coal.tx === 1
        ? lang === 'zh'
          ? '1 × 128B 缓存行（全部 32 线程命中同一行 · 100% 有效带宽）'
          : '1 × 128B cache line (all 32 threads coalesce · 100% bus efficiency)'
        : i === shownLines - 1 && coal.tx > shownLines
          ? lang === 'zh'
            ? `…（共 ${coal.tx} 行）`
            : `… (${coal.tx} lines)`
          : lang === 'zh'
            ? `缓存行 ${i}`
            : `Line ${i}`;
    cacheLines +=
      `<rect class="cl-box ${coal.tx === 1 ? 'y' : 'x'}" x="${lx}" y="92" width="${lineW}" height="28" rx="4"/>` +
      svgText(lx + lineW / 2, 110, 'cl-txt', label, 'middle');
  }

  // Lower panel: 32 SMEM banks (B0..B31)
  const bLeft = 24;
  const bPitch = 28.8;
  const baseLine = 330;
  const unitH = 14;
  let bankCols = '';
  for (let b = 0; b < 32; b++) {
    const bx = bLeft + b * bPitch;
    const c = bank.counts[b];
    const isJam = c > 1;
    // Draw stacked blocks for each thread hitting this bank
    let stack = '';
    for (let k = 0; k < c; k++) {
      const by = baseLine - (k + 1) * unitH;
      stack += `<rect class="bk-cell ${isJam ? 'jam' : 'ok'}" x="${bx}" y="${by}" width="24" height="${unitH - 2}" rx="2"/>`;
    }
    if (c === 0) {
      stack = `<rect class="bk-empty" x="${bx}" y="${baseLine - unitH}" width="24" height="${unitH - 2}" rx="2"/>`;
    }
    bankCols +=
      stack +
      svgText(bx + 12, baseLine + 14, 'bk-id', `B${b}`, 'middle') +
      (c > 0 ? svgText(bx + 12, baseLine - c * unitH - 4, isJam ? 'bk-cnt jam' : 'bk-cnt ok', `${c}×`, 'middle') : '');
  }

  const topHead =
    lang === 'zh'
      ? `1. 全局显存合并访存（1 Warp = 32 × 4B = 128B · Stride=${coal.stride} → ${coal.tx} 次 128B 事务，效率 ${percent(coal.efficiency)}）`
      : `1. Global Memory Coalescing (1 Warp = 128B · Stride=${coal.stride} → ${coal.tx} × 128B tx, ${percent(coal.efficiency)} efficiency)`;
  const botHead =
    lang === 'zh'
      ? `2. SMEM 32 Banks（bank = (addr/4) % 32 · 列读 8 行 × 4 列 = 32 线程）→ ${bank.swizzled ? 'XOR Swizzle (col ^ r)：0 冲突，1 拍直通' : '行优先：8-way Bank Conflict，串行 8 拍堵车！'}`
      : `2. 32 SMEM Banks (bank = (addr/4) % 32 · 32-thread column read) → ${bank.swizzled ? 'XOR Swizzle (col ^ r): 0 conflicts, 1 wave!' : 'Row-major: 8-way Bank Conflict, 8 serial waves!'}`;

  return (
    `<svg class="chip ch2-svg" viewBox="0 0 962 364" role="group" aria-label="Coalescing and SMEM Bank Swizzle">` +
    svgText(24, 22, 'zone-bold', topHead) +
    wires +
    tBoxes +
    cacheLines +
    '<path class="rule" d="M24 142H938"/>' +
    `<g class="bank-bars">` +
    svgText(24, 168, 'zone-bold', botHead) +
    svgText(
      24,
      188,
      bank.swizzled ? 'u-title y' : 'callout-x',
      bank.swizzled
        ? lang === 'zh'
          ? '32 个 Bank 全部命中 1 次：行写 0 冲突，列读也 0 冲突（0 字节额外开销）'
          : 'All 32 banks hit once each: 0 conflicts on both row writes and column reads (0 extra bytes)'
        : lang === 'zh'
          ? '每行 128B = 32 Bank，列读让 8 行全撞在 B0 / B8 / B16 / B24 上，其余 28 个 Bank 空转'
          : '128B row = 32 banks: column read piles 8 rows onto B0, B8, B16, B24 while 28 banks sit empty',
    ) +
    bankCols +
    '</g>' +
    '</svg>'
  );
}

// ---------- Step 7: Async Double Buffering & Warp Specialization ----------
function pipeSvg(v) {
  const m = pipelineMetrics(v.pipeMode);
  const gLeft = 148;
  const gW = 790;
  const scale = gW / m.maxScale;

  const laneSpecs = [
    { key: 'tma', y: 58, cls: 'gn-w', label: { zh: 'TMA / Load', en: 'TMA / Load' } },
    { key: 'tc', y: 122, cls: 'gn-y', label: { zh: 'Tensor Core (MMA)', en: 'Tensor Core (MMA)' } },
    { key: 'sfu', y: 186, cls: 'gn-x', label: { zh: 'CUDA + SFU (Soft)', en: 'CUDA + SFU (Soft)' } },
  ];

  let rows = '';
  for (const lane of laneSpecs) {
    rows +=
      svgText(14, lane.y + 25, 'g-label', pick(lane.label)) +
      `<rect class="gn-track" x="${gLeft}" y="${lane.y}" width="${gW}" height="40" rx="4"/>`;
    for (const seg of m.lanes[lane.key]) {
      const sx = gLeft + seg.start * scale;
      const sw = seg.len * scale - 2;
      rows +=
        `<rect class="${lane.cls}" x="${sx}" y="${lane.y + 2}" width="${sw}" height="36" rx="4"/>` +
        svgText(sx + sw / 2, lane.y + 24, 'gn-txt', seg.label, 'middle');
    }
  }

  const endX = gLeft + m.total * scale;
  const ticks = [0, 8, 16, 23, 32, 44];
  const tickHtml = ticks
    .map(
      (t) =>
        `<path class="tick" d="M${gLeft + t * scale} 48V238"/>` +
        svgText(gLeft + t * scale, 254, 'axis', `${t}`, 'middle'),
    )
    .join('');

  const footerBox =
    m.mode === 'sync'
      ? {
          cls: 'tone-n',
          title: lang === 'zh' ? '同步串行：Load → MMA → Softmax 逐段死等' : 'Synchronous: Load → MMA → Softmax wait in line',
          sub: lang === 'zh' ? '4 个 Tile 花 44 拍，Tensor Core 63.6% 的时间在空等搬运与 Softmax。' : '4 tiles take 44 ticks; Tensor Core sits idle 63.6% of the time.',
        }
      : m.mode === 'dbuf'
        ? {
            cls: 'tone-w',
            title: lang === 'zh' ? 'cp.async / TMA 双缓冲（Buf A / Buf B 乒乓）' : 'cp.async / TMA Software Double Buffering (Ping-Pong Buf A/B)',
            sub: lang === 'zh' ? '搬运隐藏到计算背后（44→32 拍，1.38×），但同一组 Warp 仍串行执行 MMA 与 Softmax。' : 'Loads overlap with compute (44→32 ticks, 1.38×), yet MMA and Softmax still serialize.',
          }
        : {
            cls: 'tone-y',
            title: lang === 'zh' ? 'Warp Specialization：Producer (40 reg) + Consumer WG0/WG1 (232 reg)' : 'Warp Specialization: Producer (40 regs) + Consumer WG0/WG1 (232 regs)',
            sub: lang === 'zh' ? 'Producer 专职 TMA + mbarrier，两个 Consumer 交替跑 WGMMA/tcgen05 与 Softmax，三线重叠压到 23 拍（1.91×）！' : 'Producer handles TMA + mbarrier while two Consumers alternate MMA and Softmax—3-way overlap cuts runtime to 23 ticks (1.91×)!',
          };

  const title =
    lang === 'zh'
      ? `4 个 Tile 流水线甘特图（统一时间轴 0–44 拍）· 当前总耗时 ${m.total} 拍（${num(m.speedup, 2)}×）`
      : `4-Tile Pipeline Gantt (shared 0–44 tick axis) · Total ${m.total} ticks (${num(m.speedup, 2)}×)`;

  return (
    `<svg class="chip ch2-svg gantt-stage" viewBox="0 0 962 356" role="group" aria-label="Async pipeline and Warp Specialization">` +
    svgText(14, 24, 'zone-bold', title) +
    tickHtml +
    rows +
    `<path class="end-line" d="M${endX} 44V242"/>` +
    svgText(endX + (m.total > 38 ? -8 : 8), 44, 'callout-y', `${m.total} ${ui('ticks')}`, m.total > 38 ? 'end' : 'start') +
    `<g class="pipe-note ${footerBox.cls}">` +
    `<rect x="14" y="274" width="924" height="66" rx="6"/>` +
    svgText(30, 300, 'u-title', footerBox.title) +
    svgText(30, 322, 'u-sub', footerBox.sub) +
    '</g>' +
    '</svg>'
  );
}

// ---------- Step 8: Kernel Fusion ----------
function fuseSvg(v) {
  const m = fusionMetrics(v.fuseRows, v.chip);
  const dimUnfused = v.fuseView === 'fused' ? 'dim' : '';
  const dimFused = v.fuseView === 'unfused' ? 'dim' : '';

  const ops = ['MatMul', 'Add', 'RMSNorm', 'SiLU'];

  // Left side: 4 Unfused Kernels
  let unfusedBoxes = '';
  for (let i = 0; i < 4; i++) {
    const bx = 28 + i * 108;
    unfusedBoxes +=
      `<rect class="fk-box w" x="${bx}" y="52" width="94" height="46" rx="5"/>` +
      svgText(bx + 47, 72, 'u-title', ops[i], 'middle') +
      svgText(bx + 47, 88, 'u-sub', `Kernel ${i + 1}`, 'middle') +
      // Read arrow up from HBM
      `<path class="fw-w" d="M${bx + 28} 152V104" marker-end="url(#ch2-arr-w)"/>` +
      // Write arrow down to HBM
      `<path class="fw-w" d="M${bx + 66} 98V146" marker-end="url(#ch2-arr-w)"/>`;
  }
  const hbmLabels = ['A / T1', 'T1 / T2', 'T2 / T3', 'T3 / Y'];
  const unfusedTags = hbmLabels
    .map((lbl, i) => svgText(75 + i * 108, 174, 'u-sub', `${lbl} (${m.tensorMiB * 2} MiB)`, 'middle'))
    .join('');

  // Right side: 1 Fused Kernel
  let fusedOps = '';
  for (let i = 0; i < 4; i++) {
    const bx = 514 + i * 106;
    fusedOps +=
      `<rect class="fk-box y" x="${bx}" y="58" width="90" height="42" rx="4"/>` +
      svgText(bx + 45, 83, 'u-title y', ops[i], 'middle') +
      (i < 3 ? `<path class="fw-y" d="M${bx + 90} 79H${bx + 104}" marker-end="url(#ch2-arr-y)"/>` : '');
  }

  // Bottom mini Roofline shift bar (log scale 100 .. 4000 FLOP/Byte)
  const rl = 36;
  const rr = 926;
  const rMin = 100;
  const rMax = 4000;
  const rx = (ai) => rl + (Math.log(Math.max(rMin, Math.min(rMax, ai)) / rMin) / Math.log(rMax / rMin)) * (rr - rl);
  const kX = rx(m.knee);
  const uX = rx(m.aiUnfused);
  const fX = rx(m.aiFused);

  return (
    `<svg class="chip ch2-svg fuse-compare" viewBox="0 0 962 364" role="group" aria-label="Kernel Fusion comparison">` +
    `<defs>` +
    `<marker id="ch2-arr-w" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path fill="#2b5aa5" d="M0 0L8 4L0 8Z"/></marker>` +
    `<marker id="ch2-arr-y" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path fill="#467000" d="M0 0L8 4L0 8Z"/></marker>` +
    `</defs>` +

    // Left: 4 Unfused Kernels
    `<g class="fuse-panel ${dimUnfused}">` +
    `<rect class="panel-bg" x="12" y="10" width="454" height="222" rx="8"/>` +
    svgText(28, 34, 'r-title', lang === 'zh' ? `4 个独立 Kernel · 4 趟 HBM 往返` : `4 Unfused Kernels · 4 HBM Round-Trips`) +
    unfusedBoxes +
    `<rect class="hbm-strip w" x="28" y="152" width="420" height="34" rx="4"/>` +
    unfusedTags +
    svgText(28, 214, 'r-metric w', `${num(m.unfusedActMiB)} MiB`, 'start') +
    svgText(448, 214, 'u-sub', lang === 'zh' ? `激活流量（含 16 MiB FP8 权重共 ${num(m.unfusedTotalMiB)} MiB）` : `activation traffic (${num(m.unfusedTotalMiB)} MiB incl. 16 MiB W)`, 'end') +
    '</g>' +

    // Right: 1 Fused Kernel
    `<g class="fuse-panel ${dimFused}">` +
    `<rect class="panel-bg fused-bg" x="496" y="10" width="454" height="222" rx="8"/>` +
    svgText(512, 34, 'r-title y', lang === 'zh' ? `1 个融合 Kernel · 中间值留在 RF / SMEM` : `1 Fused Kernel · Intermediates Stay in RF / SMEM`) +
    `<rect class="sm-chip-wrap" x="506" y="46" width="434" height="68" rx="6"/>` +
    fusedOps +
    svgText(723, 128, 'u-sub y', lang === 'zh' ? 'T1、T2、T3 全程不落地 HBM（0 额外显存流量）' : 'T1, T2, T3 never touch HBM (0 intermediate traffic)', 'middle') +
    `<path class="fw-y" d="M559 152V116" marker-end="url(#ch2-arr-y)"/>` +
    `<path class="fw-y" d="M877 114V146" marker-end="url(#ch2-arr-y)"/>` +
    `<rect class="hbm-strip y" x="512" y="152" width="420" height="34" rx="4"/>` +
    svgText(559, 174, 'u-sub', lang === 'zh' ? `读 A (${m.tensorMiB} MiB)` : `Read A (${m.tensorMiB} MiB)`, 'middle') +
    svgText(722, 174, 'u-title y', '−75% HBM', 'middle') +
    svgText(877, 174, 'u-sub', lang === 'zh' ? `写 Y (${m.tensorMiB} MiB)` : `Write Y (${m.tensorMiB} MiB)`, 'middle') +
    svgText(512, 214, 'r-metric y', `${num(m.fusedActMiB)} MiB (−75%)`, 'start') +
    svgText(932, 214, 'u-sub', lang === 'zh' ? `含 16 MiB 权重共 ${num(m.fusedTotalMiB)} MiB` : `${num(m.fusedTotalMiB)} MiB incl. 16 MiB W`, 'end') +
    '</g>' +

    // Bottom Roofline AI shift bar
    svgText(rl, 256, 'zone-bold', lang === 'zh' ? `与第一章 Roofline 联动：算术强度右移跨过 ${v.chip.name} 拐点（${num(m.knee)} FLOP/Byte）` : `Back to Chapter 1 Roofline: Arithmetic Intensity shifts past ${v.chip.name} knee (${num(m.knee)} FLOP/Byte)`) +
    `<rect class="zone-mem" x="${rl}" y="274" width="${Math.max(0, kX - rl)}" height="42" rx="4"/>` +
    `<rect class="zone-comp" x="${kX}" y="274" width="${Math.max(0, rr - kX)}" height="42" rx="4"/>` +
    `<path class="knee" d="M${kX} 266V322"/>` +
    svgText(kX + 6, 288, 'axis', `${v.chip.name} ${lang === 'zh' ? '拐点' : 'knee'} ${num(m.knee)}`) +
    svgText(rl + 8, 288, 'axis', ui('memoryBound')) +
    svgText(rr - 8, 288, 'axis', ui('computeBound'), 'end') +
    `<path class="fw-y" d="M${uX + 8} 304H${fX - 10}" marker-end="url(#ch2-arr-y)"/>` +
    `<circle class="ai-dot w" cx="${uX}" cy="304" r="7"/>` +
    svgText(uX - 4, 340, 'u-sub', `${lang === 'zh' ? '独立' : 'Unfused'} ${num(m.aiUnfused)} FLOP/B`, 'end') +
    `<circle class="ai-dot y" cx="${fX}" cy="304" r="7"/>` +
    svgText(fX, 340, 'u-title y', `${lang === 'zh' ? '融合' : 'Fused'} ${num(m.aiFused)} FLOP/B`, 'middle') +
    '</svg>'
  );
}

function stageHtml(v) {
  const map = {
    sm: smSvg,
    gap: gapSvg,
    softmax: softmaxSvg,
    warp: warpSvg,
    regs: regsSvg,
    mem: memSvg,
    pipe: pipeSvg,
    fuse: fuseSvg,
  };
  return map[v.step.id](v);
}

// ---------- Inspector Panels (paired with each toy) ----------
function smInspector(v) {
  const u = SM_UNITS[v.unit] || SM_UNITS.tc;
  const spec = SM_SPECS[v.chipId];
  const unitButtons = ['sched', 'rf', 'cuda', 'sfu', 'tc', 'smem', ...(v.chipId !== 'h100' ? ['tmem'] : []), 'tma'];
  const pills = unitButtons
    .map(
      (id) =>
        `<button type="button" data-key="pick-unit-${id}" data-unit="${id}" aria-pressed="${v.unit === id}">${id.toUpperCase()}</button>`,
    )
    .join('');

  return (
    `<div class="calc">` +
    `<div class="formula-row"><span class="u-pick-title">${pick(u.name)}</span><span class="seg">${pills}</span></div>` +
    `<p class="budget">${pick(u.role(v.chipId))}</p>` +
    `<p class="note">PTX / CUDA: <code>${escapeHtml(u.ptx)}</code></p>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: `${v.chip.name} 单个 SM 配额`, en: `${v.chip.name} per-SM budget` })}</h3>` +
    barRow(
      'Register File',
      spec.rfKB ? 1 : 0,
      spec.rfKB ? `${spec.rfKB} KB` : ui('undisclosed'),
      'now w',
    ) +
    barRow(
      'SMEM / L1',
      spec.smemPoolKB ? 1 : 0,
      spec.smemPoolKB ? `${spec.smemPoolKB} KB (≤${spec.smemMaxKB})` : ui('undisclosed'),
      'now w',
    ) +
    barRow(
      'TMEM',
      spec.tmemKB ? 1 : 0,
      v.chipId === 'h100' ? ui('absent') : spec.tmemKB ? `${spec.tmemKB} KB` : ui('undisclosed'),
      spec.tmemKB ? 'now tc' : '',
    ) +
    `</div>`
  );
}

function gapInspector(v) {
  return (
    `<div class="calc">` +
    `<div class="formula-row">` +
    `<span class="seg">` +
    `<button type="button" data-key="race-play" data-race="play" aria-pressed="${v.racePlaying}">${ui(v.racePlaying ? 'pause' : 'play')}</button>` +
    `<button type="button" data-key="race-step" data-race="step">${ui('stepRace')}</button>` +
    `<button type="button" data-key="race-reset" data-race="reset">${ui('reset')}</button>` +
    `</span>` +
    `<span class="formula">4×4×4 = <b class="y">64</b> FMA (128 FLOPs)</span>` +
    `</div>` +
    `<p class="budget">${pick({
      zh: 'H100 稠密峰值：FP8 Tensor Core <b>1,979</b> vs FP32 CUDA Core <b>67</b> TFLOPS（<b>29.5×</b>）；BF16 稠密 <b>989</b> TFLOPS（<b>14.8×</b>）。',
      en: 'H100 dense peaks: FP8 Tensor Core <b>1,979</b> vs FP32 CUDA Core <b>67</b> TFLOPS (<b>29.5×</b>); BF16 dense <b>989</b> TFLOPS (<b>14.8×</b>).',
    })}</p>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '单 SM 每周期乘加吞吐（H100）', en: 'H100 per-SM issue throughput' })}</h3>` +
    barRow('FP32 CUDA', 128 / 4096, '128 FMA/cyc', 'now w', 1) +
    barRow('BF16 TC', 2048 / 4096, '2,048 MAC/cyc', 'now', 1) +
    barRow('FP8 TC', 1, '4,096 MAC/cyc', 'now tc', 1) +
    `</div>`
  );
}

function softmaxInspector(v) {
  const m = flashAttentionMetrics(v.headDim, v.prec);
  const segDim =
    `<span class="seg" role="group" aria-label="Head dim">` +
    [64, 128]
      .map((d) => `<button type="button" data-key="dim-${d}" data-dim="${d}" aria-pressed="${v.headDim === d}">d = ${d}</button>`)
      .join('') +
    `</span>`;
  const segPrec =
    `<span class="seg" role="group" aria-label="Precision">` +
    ['bf16', 'fp8']
      .map((p) => `<button type="button" data-key="prec-${p}" data-prec="${p}" aria-pressed="${v.prec === p}">${p.toUpperCase()}</button>`)
      .join('') +
    `</span>`;

  return (
    `<div class="calc">` +
    `<div class="formula-row">${segDim}${segPrec}</div>` +
    `<p class="verdict">Softmax: <b class="x">${percent(m.smCycShare)}</b> ${ui('cycles')}<small>${percent(m.smFlopShare)} FLOPs</small></p>` +
    `<p class="budget">${pick({
      zh: `仅 16,384 次 exp2 在 16 个 SFU 上就要跑 <b>${num(m.sfuCyc)}</b> 周期，FP8 把 GEMM 砍半后非 GEMM 税更刺眼。`,
      en: `Just 16,384 exp2 ops on 16 SFUs take <b>${num(m.sfuCyc)}</b> cycles; halving GEMM time in FP8 exposes the non-GEMM tax even more.`,
    })}</p>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '单 Tile 时钟周期拆解（H100 1 SM）', en: 'Per-tile SM cycle breakdown (H100)' })}</h3>` +
    barRow('Q·Kᵀ (TC)', m.qkCyc / m.totalCyc, `${num(m.qkCyc)} ${ui('cycles')}`, 'now tc', 1) +
    barRow('Softmax (SFU+FP32)', m.smCyc / m.totalCyc, `${num(m.smCyc)} ${ui('cycles')}`, 'now xbar', 1) +
    barRow('P·V (TC)', m.pvCyc / m.totalCyc, `${num(m.pvCyc)} ${ui('cycles')}`, 'now tc', 1) +
    `</div>`
  );
}

function warpInspector(v) {
  const m = warpHidingMetrics(v.warpsPerSub, v.divergent);
  const divSeg =
    `<span class="seg" role="group" aria-label="Divergence">` +
    `<button type="button" data-key="div-0" data-div="false" aria-pressed="${!v.divergent}">${ui('uniform')}</button>` +
    `<button type="button" data-key="div-1" data-div="true" aria-pressed="${v.divergent}">${ui('divergent')}</button>` +
    `</span>`;
  return (
    `<div class="calc">` +
    `<label class="slider"><span>${pick({ zh: '每 Sub-core 驻留 Warp 数', en: 'Resident warps per sub-core' })}</span>` +
    `<output>${m.warpsPerSub} / Sub-core (${m.warpsSm} / SM)</output>` +
    `<input type="range" id="warps-slider" data-key="warps-slider" min="1" max="16" step="1" value="${m.warpsPerSub}" aria-valuetext="${m.warpsPerSub}"></label>` +
    `<div class="formula-row">${divSeg}<span class="note">${pick({ zh: `有效通道效率 ${percent(m.laneEff)} · ${m.branchMult}× 周期`, en: `${percent(m.laneEff)} lane efficiency · ${m.branchMult}× cycles` })}</span></div>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '646 周期 HBM 等待掩盖效果', en: 'Hiding a 646-cycle HBM stall' })}</h3>` +
    barRow(pick({ zh: '活跃计算', en: 'Active math' }), m.activeShare, `${m.busyCyc} / ${m.windowCyc}c`, 'now tc', 1) +
    barRow(pick({ zh: '空闲气泡', en: 'Idle bubble' }), 1 - m.activeShare, `${m.idleCyc}c`, 'now', 1) +
    barRow(pick({ zh: 'SIMT 通道', en: 'SIMT lanes' }), m.laneEff, `${v.divergent ? 16 : 32} / 32`, v.divergent ? 'now xbar' : 'now tc', 1) +
    `</div>`
  );
}

function regsInspector(v) {
  const m = occupancyMetrics(v.regs);
  const presets = [32, 33, 64, 128, 255, 272];
  const presetSeg =
    `<span class="seg" role="group" aria-label="Register presets">` +
    presets
      .map((r) => `<button type="button" data-key="reg-${r}" data-reg="${r}" aria-pressed="${v.regs === r}">${r}</button>`)
      .join('') +
    `</span>`;
  return (
    `<div class="calc">` +
    `<label class="slider"><span>${pick({ zh: '每线程寄存器数（regs / thread）', en: 'Registers per thread' })}</span>` +
    `<output>${v.regs} ${lang === 'zh' ? '个' : 'regs'}${m.spillRegs > 0 ? (lang === 'zh' ? '（溢出！）' : ' (Spill!)') : ''}</output>` +
    `<input type="range" id="regs-slider" data-key="regs-slider" min="16" max="288" step="1" value="${v.regs}" aria-valuetext="${v.regs}"></label>` +
    `<div class="formula-row">${presetSeg}</div>` +
    (m.spillRegs > 0 ? `<p class="budget warn-txt"><b>${ui('spillWarn')}</b></p>` : '') +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '256 KB RF 实算结果', en: 'Exact 256 KB RF calculation' })}</h3>` +
    barRow('Occupancy', m.occupancy, `${m.activeWarps} / 64 (${percent(m.occupancy)})`, m.spillRegs > 0 ? 'now xbar' : 'now tc', 1) +
    barRow(pick({ zh: '每 Warp 对齐', en: 'Regs / warp' }), m.regsPerWarp / 8192, `${num(m.regsPerWarp)} ${lang === 'zh' ? '个' : 'regs'}`, 'now w', 1) +
    barRow(pick({ zh: 'RF 碎片浪费', en: 'Fragmentation' }), m.wastedRegs / 65536, `${num(m.wastedRegs)} ${lang === 'zh' ? '个' : 'regs'}`, 'now', 1) +
    `</div>`
  );
}

function memInspector(v) {
  const coal = coalescingMetrics(v.stride);
  const bank = smemBankMetrics(v.swizzle);
  const strideSeg =
    `<span class="seg" role="group" aria-label="Global stride">` +
    [1, 2, 8, 32]
      .map((s) => `<button type="button" data-key="stride-${s}" data-stride="${s}" aria-pressed="${v.stride === s}">Stride ${s}</button>`)
      .join('') +
    `</span>`;
  const swizSeg =
    `<span class="seg" role="group" aria-label="SMEM layout">` +
    `<button type="button" data-key="swiz-0" data-swizzle="false" aria-pressed="${!v.swizzle}">${ui('plain')}</button>` +
    `<button type="button" data-key="swiz-1" data-swizzle="true" aria-pressed="${v.swizzle}">${ui('swizzle')}</button>` +
    `</span>`;
  return (
    `<div class="calc">` +
    `<div class="formula-row">${strideSeg}</div>` +
    `<div class="formula-row" style="margin-top:8px">${swizSeg}</div>` +
    `<p class="budget">${pick({
      zh: `全局访存读 128B 有效数据实际搬了 <b>${num(coal.bytesFetched)} B</b>（${coal.tx}×）；SMEM 列读需 <b>${bank.maxWaves}</b> 拍（命中 ${bank.activeBanks}/32 个 Bank）。`,
      en: `Global load moves <b>${num(coal.bytesFetched)} B</b> for 128 B useful (${coal.tx}×); SMEM column read takes <b>${bank.maxWaves}</b> wave${bank.maxWaves > 1 ? 's' : ''} (${bank.activeBanks}/32 banks active).`,
    })}</p>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '带宽与 Bank 利用率', en: 'Bus & SMEM bank efficiency' })}</h3>` +
    barRow(pick({ zh: '全局合并效率', en: 'Coalescing eff.' }), coal.efficiency, lang === 'zh' ? `${percent(coal.efficiency)}（${coal.tx} 次）` : `${percent(coal.efficiency)} (${coal.tx} tx)`, coal.tx === 1 ? 'now tc' : 'now xbar', 1) +
    barRow(pick({ zh: 'SMEM 并发度', en: 'SMEM bank util' }), bank.activeBanks / 32, lang === 'zh' ? `${bank.activeBanks}/32 Bank（${bank.maxWaves} 拍）` : `${bank.activeBanks}/32 banks (${bank.maxWaves}w)`, bank.maxWaves === 1 ? 'now tc' : 'now xbar', 1) +
    `</div>`
  );
}

function pipeInspector(v) {
  const m = pipelineMetrics(v.pipeMode);
  const modes = [
    ['sync', ui('syncMode')],
    ['dbuf', ui('dbufMode')],
    ['wspec', ui('wspecMode')],
  ];
  const modeSeg =
    `<span class="seg" role="group" aria-label="Pipeline mode">` +
    modes
      .map(([id, lbl]) => `<button type="button" data-key="pipe-${id}" data-pipe="${id}" aria-pressed="${v.pipeMode === id}">${lbl}</button>`)
      .join('') +
    `</span>`;
  return (
    `<div class="calc">` +
    `<div class="formula-row">${modeSeg}</div>` +
    `<p class="verdict">${m.total} ${ui('ticks')}<small>${lang === 'zh' ? `相对串行 ${num(m.speedup, 2)}× · TC ${percent(m.tcUtil)}` : `${num(m.speedup, 2)}× vs Sync · TC ${percent(m.tcUtil)}`}</small></p>` +
    `<p class="budget">${pick({
      zh: '同步串行让 Tensor Core 空等；双缓冲藏起搬运；Warp Specialization 让 TMA、MMA、Softmax 三线并行。',
      en: 'Sync leaves Tensor Cores idle; double buffering hides loads; Warp Specialization overlaps TMA, MMA, and Softmax together.',
    })}</p>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '三种流水总耗时对比（4 个 Tile）', en: '4-tile total runtime comparison' })}</h3>` +
    barRow(ui('syncMode'), 44 / 44, `44 ${ui('ticks')} (1.00×)`, m.mode === 'sync' ? 'now xbar' : '', 1) +
    barRow(ui('dbufMode'), 32 / 44, `32 ${ui('ticks')} (1.38×)`, m.mode === 'dbuf' ? 'now w' : '', 1) +
    barRow(ui('wspecMode'), 23 / 44, `23 ${ui('ticks')} (1.91×)`, m.mode === 'wspec' ? 'now tc' : '', 1) +
    `</div>`
  );
}

function fuseInspector(v) {
  const m = fusionMetrics(v.fuseRows, v.chip);
  const viewSeg =
    `<span class="seg" role="group" aria-label="Fusion view">` +
    [
      ['both', ui('compareBoth')],
      ['unfused', ui('unfused')],
      ['fused', ui('fused')],
    ]
      .map(([id, lbl]) => `<button type="button" data-key="fview-${id}" data-fview="${id}" aria-pressed="${v.fuseView === id}">${lbl}</button>`)
      .join('') +
    `</span>`;
  const shapeSeg =
    `<span class="seg" role="group" aria-label="Tensor shape">` +
    [1024, 4096]
      .map((r) => `<button type="button" data-key="frows-${r}" data-frows="${r}" aria-pressed="${v.fuseRows === r}">[${r}×4096]</button>`)
      .join('') +
    `</span>`;
  return (
    `<div class="calc">` +
    `<div class="formula-row">${viewSeg}${shapeSeg}</div>` +
    `<p class="budget">${pick({
      zh: `BF16 张量 [${m.rows}×4096] = <b>${m.tensorMiB} MiB</b>。激活流量 <b>${num(m.unfusedActMiB)} → ${num(m.fusedActMiB)} MiB（−75%）</b>；单算后三步 Epilogue 独立跑时 AI 仅 <b>1.0 FLOP/Byte</b>，融合后 0 额外 HBM 字节。`,
      en: `BF16 [${m.rows}×4096] = <b>${m.tensorMiB} MiB</b>. Activation HBM traffic drops <b>${num(m.unfusedActMiB)} → ${num(m.fusedActMiB)} MiB (−75%)</b>; unfused epilogue ops sit at <b>1.0 FLOP/Byte</b> vs 0 extra HBM bytes when fused.`,
    })}</p>` +
    `</div>` +
    `<div class="bars"><h3>${pick({ zh: '激活 HBM 流量对比', en: 'Activation HBM traffic' })}</h3>` +
    barRow(ui('unfused'), 1, lang === 'zh' ? `${num(m.unfusedActMiB)} MiB（4 趟）` : `${num(m.unfusedActMiB)} MiB (4 trips)`, 'now w', 1) +
    barRow(ui('fused'), 0.25, `${num(m.fusedActMiB)} MiB (−75%)`, 'now tc', 1) +
    barRow(
      `${v.chip.name} AI`,
      Math.min(1, m.aiFused / (m.knee * 2.5)),
      `${num(m.aiUnfused)} → ${num(m.aiFused)}`,
      m.fusedBound === 'compute' ? 'now tc' : 'now xbar',
      1,
    ) +
    `</div>`
  );
}

function inspectorHtml(v) {
  const map = {
    sm: smInspector,
    gap: gapInspector,
    softmax: softmaxInspector,
    warp: warpInspector,
    regs: regsInspector,
    mem: memInspector,
    pipe: pipeInspector,
    fuse: fuseInspector,
  };
  return map[v.step.id](v);
}

// ---------- Real-Scale Anchor Table ----------
function anchorCell(metric, chipId, max) {
  const value = metric.value(chipId);
  if (value === null || value === undefined) return `<td><span class="missing">${ui('undisclosed')}</span></td>`;
  const mark = max > 0 ? `<u><i style="width:${(value / max) * 100}%"></i></u>` : '';
  return `<td><div><span>${metric.text(value, chipId)}</span>${mark}</div></td>`;
}

function anchorHtml(v) {
  const metrics = CH2_ANCHORS[v.step.id];
  const head = metrics.map((m) => `<th scope="col">${pick(m.label)}</th>`).join('');
  const maxima = metrics.map((m) => Math.max(0, ...CHIP_IDS.map((id) => m.value(id) ?? 0)));
  const rows = CHIP_IDS.map((id) => {
    const cells = metrics.map((m, i) => anchorCell(m, id, maxima[i])).join('');
    const mine = id === v.chipId;
    const button = `<button type="button" data-key="anchor-${id}" aria-pressed="${mine}">${CHIPS[id].name}</button>`;
    return `<tr class="${mine ? 'mine' : ''}" data-chip="${id}"><th scope="row">${button}</th>${cells}</tr>`;
  }).join('');
  const note = CH2_ANCHOR_NOTES[v.step.id];
  return (
    `<table><thead><tr><th scope="col">${ui('realScale')}</th>${head}</tr></thead><tbody>${rows}</tbody></table>` +
    (note ? `<p class="note">${pick(note)}</p>` : '')
  );
}

// ---------- Reference Drawers (SM Specs, Terms, Kernel Cheat Sheet) ----------
function orUndisclosed(val, suffix = '') {
  return val === null || val === undefined ? ui('undisclosed') : `${num(val)}${suffix}`;
}

const CH2_SPEC_ROWS = [
  [{ zh: '架构', en: 'Architecture' }, (id) => `${CHIPS[id].arch} · ${CHIPS[id].year}`],
  [{ zh: 'SM 数量', en: 'SMs' }, (id) => num(CHIPS[id].sms)],
  [{ zh: 'Sub-core / SM', en: 'Sub-cores / SM' }, (id) => orUndisclosed(SM_SPECS[id].subcores)],
  [{ zh: 'FP32 CUDA Core / SM', en: 'FP32 CUDA Cores / SM' }, (id) => orUndisclosed(SM_SPECS[id].cudaPerSm)],
  [{ zh: 'SFU / SM', en: 'SFUs / SM' }, (id) => orUndisclosed(SM_SPECS[id].sfuPerSm)],
  [{ zh: 'Tensor Core / SM', en: 'Tensor Cores / SM' }, (id) => (SM_SPECS[id].tcPerSm ? `${SM_SPECS[id].tcPerSm} (${SM_SPECS[id].tcGen})` : ui('undisclosed'))],
  [{ zh: 'Register File / SM', en: 'Register File / SM' }, (id) => (SM_SPECS[id].rfKB ? `${SM_SPECS[id].rfKB} KB (65,536 × 32b)` : ui('undisclosed'))],
  [{ zh: 'SMEM + L1 / SM', en: 'SMEM + L1 / SM' }, (id) => (SM_SPECS[id].smemPoolKB ? `${SM_SPECS[id].smemPoolKB} KB (≤${SM_SPECS[id].smemMaxKB} KB SMEM)` : ui('undisclosed'))],
  [{ zh: 'TMEM / SM', en: 'TMEM / SM' }, (id) => (id === 'h100' ? ui('absent') : orUndisclosed(SM_SPECS[id].tmemKB, ' KB'))],
  [{ zh: '最大驻留 Warp / SM', en: 'Max Warps / SM' }, (id) => orUndisclosed(SM_SPECS[id].maxWarpsSm)],
  [{ zh: 'FP32 稠密', en: 'FP32 dense' }, (id) => (SM_SPECS[id].fp32Tflops ? `${num(SM_SPECS[id].fp32Tflops)} TFLOPS` : ui('unknown'))],
  [{ zh: 'FP8 稠密', en: 'FP8 dense' }, (id) => `${num(SM_SPECS[id].fp8DenseTflops)} TFLOPS`],
];

const CH2_TERMS = [
  ['SMSP / Sub-core', 'SM 内部的 4 个独立处理分区，各自带 1 个 Warp 调度器、64 KB 寄存器堆、32 个 FP32 核、4 个 SFU 和 1 个 Tensor Core。', 'One of 4 partitions inside an SM, each with its own warp scheduler, 64 KB register slice, 32 FP32 cores, 4 SFUs, and 1 Tensor Core.'],
  ['Warp', '32 个线程组成的最小硬件调度单位，共享 1 个程序计数器（SIMT 锁步执行）。', 'The 32-thread hardware scheduling unit executing in SIMT lockstep under one program counter.'],
  ['SFU (MUFU.EX2)', 'Special Function Unit，专门算 exp2、rsqrt、rcp 等超越函数。H100 每 SM 仅 16 个，是 FlashAttention Softmax 的头号瓶颈。', 'Special Function Unit for exp2, rsqrt, and rcp. Only 16 per H100 SM, making it the primary Softmax bottleneck in FlashAttention.'],
  ['Occupancy', 'SM 当前驻留的活跃 Warp 数占硬件上限（64）的比例，受寄存器、SMEM 和 Block 大小三重约束。', 'Ratio of active resident warps to the SM maximum (64), bounded by registers, SMEM, and block size.'],
  ['Register Spill', '线程所需寄存器超过 255 上限时，编译器把多余变量溢出到 Local Memory（落入 L1/L2/HBM），大幅拖慢延迟。', 'When a thread needs more than 255 registers, excess values overflow to Local Memory (L1/L2/HBM), hurting latency.'],
  ['Coalescing', '全局合并访存：同一 Warp 的 32 个线程访问连续 128B 对齐地址，硬件合并成 1 次内存事务。', 'Global memory coalescing: 32 warp threads access contiguous 128-byte aligned addresses, merging into a single transaction.'],
  ['Bank Conflict', '同一 Warp 多个线程同时访问 SMEM 同一个 4-byte Bank 的不同地址，硬件只能串行分拍服务。', 'Multiple threads in a warp hitting different addresses in the same 4-byte SMEM bank, forcing serialized waves.'],
  ['XOR Swizzle', '把共享内存列号映射为 col ^ row，0 字节额外开销即可让行写与列读同时 0 Bank Conflict。', 'Remapping SMEM column indices via col ^ row so both row writes and column reads are conflict-free at zero byte overhead.'],
  ['Warp Specialization', '把同一 CTA 里的 Warpgroup 分工为 Producer（专管 TMA）与 Consumer（专管 MMA/Softmax），配合 setmaxnreg 动态挪寄存器。', 'Splitting warpgroups into TMA Producer and MMA/Softmax Consumers with setmaxnreg reallocating registers between them.'],
  ['Kernel Fusion', '把多个连续算子合进 1 个 Kernel，中间结果全程留在寄存器/SMEM，消灭多余的 HBM 读写往返。', 'Combining consecutive ops into one kernel so intermediates stay in registers/SMEM instead of round-tripping through HBM.'],
];

const CH2_CHEAT = [
  [{ zh: '症状', en: 'Symptom' }, { zh: '常见元凶', en: 'Likely Culprit' }, { zh: '排查与解法', en: 'Fix' }],
  [{ zh: 'FP8 Attention 加速不到 2×', en: 'FP8 Attention < 2× faster' }, { zh: 'SFU MUFU.EX2 占满周期', en: 'SFU MUFU.EX2 bottleneck' }, { zh: 'Warp Specialization 重叠 Softmax 与 WGMMA', en: 'Overlap Softmax with WGMMA via Warp Spec' }],
  [{ zh: '改 1 行代码速度掉 25%', en: '1 line edit drops perf 25%' }, { zh: '跨过 32→33 或 64→65 寄存器悬崖', en: 'Crossed 32→33 or 64→65 reg cliff' }, { zh: '查 ptxas --verbose，调 __launch_bounds__', en: 'Inspect ptxas --verbose; tune __launch_bounds__' }],
  [{ zh: '带宽实测只有理论的 1/8', en: '1/8 of peak HBM bandwidth' }, { zh: '跨步非合并访存（Stride > 1）', en: 'Uncoalesced strided global loads' }, { zh: '让相邻 threadIdx.x 读连续地址，用 float4', en: 'Map adjacent threadIdx.x to contiguous addresses' }],
  [{ zh: 'SMEM 读取带宽远低于预期', en: 'Low SMEM load throughput' }, { zh: '32-Bank 冲突（如 128B 行列读）', en: '32-bank conflict on column reads' }, { zh: '使用 XOR Swizzle（CuTe Swizzle / TMA Swizzle）', en: 'Apply XOR Swizzle (CuTe / TMA swizzle)' }],
  [{ zh: 'nsys 看到大量细碎小 Kernel', en: 'Many tiny kernels in nsys' }, { zh: '未融合的 Add/Norm/SiLU 往返 HBM', en: 'Unfused epilogue HBM round-trips' }, { zh: '用 Triton / torch.compile / CUTLASS Epilogue 融合', en: 'Fuse via Triton, torch.compile, or CUTLASS epilogue' }],
];

function smSpecsDrawer(chipId) {
  const mine = (id) => (id === chipId ? ' class="mine"' : '');
  const head = CHIP_IDS.map((id) => `<th scope="col"${mine(id)}>${CHIPS[id].full}</th>`).join('');
  const rows = CH2_SPEC_ROWS.map(([label, read]) => {
    const cells = CHIP_IDS.map((id) => `<td${mine(id)}>${read(id)}</td>`).join('');
    return `<tr><th scope="row">${pick(label)}</th>${cells}</tr>`;
  }).join('');
  return `<div class="scroll"><table><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div><p>${pick({
    zh: '所有未公开的 Rubin SM 微架构参数均如实标注“未公开”，绝不猜测或虚构。H100 访存延迟（646/265/31 周期）沿用第一章 arXiv:2608.15764 实测。',
    en: 'Undisclosed Rubin SM internals are marked honestly as Undisclosed. H100 latencies (646/265/31 cycles) match Chapter 1 (arXiv:2608.15764).',
  })}</p>`;
}

function termsDrawer() {
  return `<dl>${CH2_TERMS.map(([t, zh, en]) => `<dt>${t}</dt><dd>${pick({ zh, en })}</dd>`).join('')}</dl>`;
}

function cheatsheetDrawer() {
  const [h, ...body] = CH2_CHEAT;
  const thead = `<tr>${h.map((c) => `<th scope="col">${pick(c)}</th>`).join('')}</tr>`;
  const tbody = body
    .map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th scope="row">${pick(c)}</th>` : `<td>${pick(c)}</td>`)).join('')}</tr>`)
    .join('');
  return `<div class="scroll"><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></div>`;
}

const CH2_DRAWERS = {
  smSpecs: smSpecsDrawer,
  terms: termsDrawer,
  cheatsheet: cheatsheetDrawer,
};

function drawerHtml(name, chipId) {
  return (
    `<header><h2 id="drawer-title">${ui(name)}</h2>` +
    `<button type="button" data-close>${ui('close')}</button></header>` +
    `<div class="drawer-body ${name}">${CH2_DRAWERS[name](chipId)}</div>`
  );
}
