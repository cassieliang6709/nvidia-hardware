// Chapter 4 interactive toys, inspector panels, real-scale anchors, and reference drawers.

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

// ---------- Step 1: Physical Interconnect Bandwidth Ladder ----------
function ladderStageHtml(v) {
  const m = ladderMetrics(v.sizeMB, v.chipId);
  const sizePresets = [
    ['4', '4 MB'],
    ['16', '16 MB'],
    ['64', '64 MB'],
  ];

  const barX = 222;
  const barMaxW = 292;
  const rowH = 38;
  const topY = 34;

  const rowsSvg = m.rows
    .map((r, i) => {
      const y = topY + i * rowH;
      const bwW = Math.max(4, (r.timeUs / m.maxTimeUs) * barMaxW);
      const barCls = r.selected
        ? 'bar-selected'
        : r.tier === 'scaleout'
          ? 'bar-scaleout'
          : r.tier === 'host'
            ? 'bar-host'
            : 'bar-scaleup';
      const hiRect = r.selected
        ? `<rect class="row-hi ladder-sel" x="4" y="${y - 4}" width="712" height="${rowH - 4}" rx="6"/>`
        : '';
      const bwSub =
        lang === 'zh'
          ? `${ui('unidirShort')} ${num(r.unidirGBs)} / ${ui('bidirShort')} ${num(r.bidirGBs)} GB/s`
          : `${num(r.unidirGBs)} ${ui('unidirShort')} / ${num(r.bidirGBs)} ${ui('bidirShort')} GB/s`;
      const timeTxt = `${num(r.timeUs, 1)} µs`;
      const spTxt = r.id === 'ib_ndr' ? (lang === 'zh' ? '基线 1.0×' : '1.0× base') : `${num(r.vsNdr, 1)}×`;
      const spCls = r.selected ? 'tag-y' : r.tier === 'scaleout' ? 'tag-x' : 'tag-m';
      return (
        hiRect +
        svgText(12, y + 11, r.selected ? 'zone-bold' : '', r.short[lang]) +
        svgText(12, y + 25, 'zone mono', bwSub) +
        `<rect x="${barX}" y="${y + 6}" width="${barMaxW}" height="16" rx="3" fill="#f1f3f5"/>` +
        `<rect class="${barCls}" x="${barX}" y="${y + 6}" width="${bwW.toFixed(1)}" height="16" rx="3"/>` +
        svgText(barX + barMaxW + 14, y + 18, r.selected ? 'tag-y' : 'mono', timeTxt) +
        svgText(708, y + 18, spCls, spTxt, 'end')
      );
    })
    .join('');

  const headTime = lang === 'zh' ? `单向搬运 ${m.sizeMB} MB 耗时（越短越快）` : `One-way ${m.sizeMB} MB transfer time (shorter = faster)`;
  const headSp = lang === 'zh' ? '相对 IB NDR' : 'vs IB NDR';

  const svg =
    `<svg class="ch4-svg" viewBox="0 0 720 272" role="img" aria-label="${escapeHtml(headTime)}">` +
    svgText(12, 18, 'zone-bold', lang === 'zh' ? '互连链路（单向 / 双向合计）' : 'Interconnect (Unidir / Bidir)') +
    svgText(barX, 18, 'zone-bold', headTime) +
    svgText(708, 18, 'zone-bold', headSp, 'end') +
    `<line class="axis-line" x1="4" y1="26" x2="716" y2="26"/>` +
    rowsSvg +
    `</svg>`;

  const spec = CH4_CHIP_SPECS[v.chipId];
  const upCard =
    `<div class="domain-card up"><b>${ui('scaleUp')} · ${v.chip.name} ${spec.domainName}</b>` +
    `<span>${
      lang === 'zh'
        ? `${spec.nvlinkGen} 单向 ${num(spec.nvlinkUnidirGBs)} GB/s（双向 ${num(spec.nvlinkBidirGBs)} GB/s），域内 ${spec.domainGPUs} 卡经 NVSwitch 全互联——适合强同步 TP 与域内 EP。`
        : `${spec.nvlinkGen} ${num(spec.nvlinkUnidirGBs)} GB/s unidir (${num(spec.nvlinkBidirGBs)} GB/s bidir) across ${spec.domainGPUs} GPUs via NVSwitch—ideal for blocking TP & in-domain EP.`
    }</span></div>`;
  const outCard =
    `<div class="domain-card out"><b>${ui('scaleOut')} · InfiniBand RDMA</b>` +
    `<span>${
      lang === 'zh'
        ? `跨出 ${spec.domainName} 域即落到 IB NDR（50 GB/s 单向）或 XDR（100 GB/s 单向），带宽骤降 ${num(spec.nvlinkUnidirGBs / 50, 0)}×–${num(spec.nvlinkUnidirGBs / 100, 0)}×；Rubin 配套 NIC 细节未公开。`
        : `Stepping outside ${spec.domainName} drops to IB NDR (50 GB/s unidir) or XDR (100 GB/s unidir)—a ${num(spec.nvlinkUnidirGBs / 50, 0)}×–${num(spec.nvlinkUnidirGBs / 100, 0)}× cliff; Rubin NIC specs are undisclosed.`
    }</span></div>`;

  return (
    `<div class="ch4-card">` +
    `<div class="ch4-head">` +
    `<span class="ch4-title">${lang === 'zh' ? '物理互连带宽阶梯（单向搬运耗时按比例绘制）' : 'Physical Interconnect Bandwidth Ladder (Proportional One-Way Time)'}</span>` +
    segButtons('size', lang === 'zh' ? '张量大小' : 'Tensor size', sizePresets, v.sizeMB) +
    `</div>` +
    svg +
    `<div class="domain-strip">${upCard}${outCard}</div>` +
    `</div>`
  );
}

function ladderInspectorHtml(v) {
  const m = ladderMetrics(v.sizeMB, v.chipId);
  const s = m.selectedRow;
  const sizePresets = [
    ['4', '4 MB'],
    ['16', '16 MB'],
    ['64', '64 MB'],
  ];
  return (
    `<div class="calc">` +
    `<label class="slider"><span>${lang === 'zh' ? '单向搬运的激活张量大小' : 'One-way activation tensor size'}</span>` +
    `<output for="size-slider">${m.sizeMB} MB</output>` +
    `<input id="size-slider" type="range" min="4" max="64" step="4" value="${m.sizeMB}"/></label>` +
    `<div class="preset-row">${segButtons('size', lang === 'zh' ? '张量大小预设' : 'Tensor presets', sizePresets, m.sizeMB)}</div>` +
    `<p class="budget mono">t = ${m.sizeMB} MB ÷ ${num(s.unidirGBs)} GB/s = <b>${num(s.timeUs, 2)} µs</b></p>` +
    `<p class="note">${
      lang === 'zh'
        ? '双向合计带宽 = 发送 + 接收总和；单向发送一张激活张量必须用单向带宽计算时间。'
        : 'Aggregate bidirectional bandwidth = TX + RX combined; one-way transfer time uses unidirectional bandwidth.'
    }</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? `${v.chip.name} 相对慢链路的加速倍率` : `${v.chip.name} speedup vs slower links`}</h3>` +
    barRow('IB NDR 400G', 50 / s.unidirGBs, `${num(m.ndrRow.timeUs, 1)} µs`, 'now xbar', 1) +
    barRow('PCIe Gen5 ×16', 64 / s.unidirGBs, `${num(m.pcieRow.timeUs, 1)} µs`, '', 1) +
    barRow(s.short[lang], 1, `${num(s.timeUs, 1)} µs (${num(s.vsNdr, 1)}×)`, 'now tc', 1) +
    `<p class="budget">${
      lang === 'zh'
        ? `单向带宽：<b>${num(s.unidirGBs)} GB/s</b>（双向合计 ${num(s.bidirGBs)} GB/s），域规模 <b>${CH4_CHIP_SPECS[v.chipId].domainGPUs} 卡</b>。`
        : `Unidirectional: <b>${num(s.unidirGBs)} GB/s</b> (${num(s.bidirGBs)} GB/s bidir), domain <b>${CH4_CHIP_SPECS[v.chipId].domainGPUs} GPUs</b>.`
    }</p>` +
    `</div>`
  );
}

// ---------- Step 2: Four Collective Primitives Tick-by-Tick ----------
function collectivesStageHtml(v) {
  const s = collectiveState(v.collOp, v.collTopo, v.collTick);
  const opOpts = [
    ['allreduce', ui('opAllReduce')],
    ['allgather', ui('opAllGather')],
    ['reducescatter', ui('opReduceScatter')],
    ['alltoall', ui('opAllToAll')],
  ];
  const topoOpts = [
    ['ring', ui('topoRing')],
    ['tree', ui('topoTree')],
    ['sharp', ui('topoSharp')],
  ];

  const nativeTopoBadge =
    v.collOp === 'alltoall'
      ? lang === 'zh'
        ? '直连网状 / NVSwitch · 3 拍（矩阵转置）'
        : 'Direct Mesh / NVSwitch · 3 ticks (Transpose)'
      : lang === 'zh'
        ? 'Ring 环形 · 3 拍（SHARP 仅适用于规约类原语）'
        : 'Ring · 3 ticks (SHARP applies to reduction ops)';

  const ctrlBar =
    `<div class="coll-controls">` +
    `<div class="coll-btn-group">` +
    `<button type="button" class="coll-btn primary" data-key="coll-play" data-collact="play">${v.collPlaying ? ui('pause') : ui('play')}</button>` +
    `<button type="button" class="coll-btn" data-key="coll-step" data-collact="step">${ui('stepFwd')}</button>` +
    `<button type="button" class="coll-btn" data-key="coll-reset" data-collact="reset">${ui('reset')}</button>` +
    `</div>` +
    `<span class="coll-badge ${s.tick === s.maxTick ? 'on' : ''}">${lang === 'zh' ? '当前拍' : 'Tick'} ${s.tick} / ${s.maxTick}</span>` +
    (v.collOp === 'allreduce'
      ? segButtons('colltopo', lang === 'zh' ? '拓扑算法' : 'Topology', topoOpts, v.collTopo)
      : `<span class="coll-badge">${nativeTopoBadge}</span>`) +
    `</div>`;

  // Left side: 4 GPUs x 4 Shards live grid
  const gx = 78;
  const gy = 40;
  const cw = 84;
  const ch = 36;
  const gapX = 10;
  const gapY = 10;

  const hitSet = new Set();
  for (const tr of s.transfers) {
    if (typeof tr.to === 'number') {
      if (tr.shard >= 0) hitSet.add(`${tr.to}-${tr.shard}`);
      else for (let k = 0; k < 4; k++) hitSet.add(`${tr.to}-${k}`);
    }
  }

  let gridSvg = '';
  const colHeaders =
    v.collOp === 'alltoall'
      ? ['E0', 'E1', 'E2', 'E3']
      : ['S0', 'S1', 'S2', 'S3'];
  for (let c = 0; c < 4; c++) {
    const cx = gx + c * (cw + gapX) + cw / 2;
    gridSvg += svgText(cx, 24, 'zone-bold mono', colHeaders[c], 'middle');
  }

  for (let g = 0; g < 4; g++) {
    const ry = gy + g * (ch + gapY);
    gridSvg += svgText(12, ry + 22, 'zone-bold mono', `GPU ${g}`);
    for (let c = 0; c < 4; c++) {
      const cell = s.grid[g][c];
      const rx = gx + c * (cw + gapX);
      const cls = `cell-${cell.status}${hitSet.has(`${g}-${c}`) ? ' cell-hit' : ''}`;
      let txt = cell.val === null ? '—' : String(cell.val);
      if (v.collOp === 'alltoall') {
        txt = `${cell.src}→${cell.dst}: ${cell.val}`;
      }
      gridSvg +=
        `<rect class="${cls}" x="${rx}" y="${ry}" width="${cw}" height="${ch}" rx="5"/>` +
        svgText(rx + cw / 2, ry + 22, cell.status === 'done' ? 'tag-y' : cell.status === 'dim' ? 'zone mono' : 'mono', txt, 'middle');
    }
  }

  // Footer phase note under grid
  let phaseLabel = '';
  if (s.tick === 0) {
    phaseLabel = lang === 'zh' ? '第 0 拍：各卡初始本地分片（尚未跨卡传输）' : 'Tick 0: Initial local shards (no wire traffic yet)';
  } else if (v.collOp === 'allreduce' && s.topo === 'ring') {
    phaseLabel =
      s.tick <= 3
        ? lang === 'zh'
          ? `第 ${s.tick}/6 拍 · Reduce-Scatter 阶段：沿环累加分片`
          : `Tick ${s.tick}/6 · Reduce-Scatter phase: summing along ring`
        : s.tick < 6
          ? lang === 'zh'
            ? `第 ${s.tick}/6 拍 · All-Gather 阶段：沿环广播完整和`
            : `Tick ${s.tick}/6 · All-Gather phase: broadcasting full sums`
          : lang === 'zh'
            ? '第 6/6 拍完成：4 张卡全部拿到精确列和 [4, 5, 6, 9]'
            : 'Tick 6/6 done: all 4 GPUs hold exact sums [4, 5, 6, 9]';
  } else if (v.collOp === 'allreduce' && s.topo === 'tree') {
    const mapZh = {
      1: '第 1/4 拍 · 叶子规约：GPU 1→0、GPU 3→2',
      2: '第 2/4 拍 · 根节点规约：GPU 2→0 算出 [4, 5, 6, 9]',
      3: '第 3/4 拍 · 向下广播：GPU 0→2',
      4: '第 4/4 拍完成：GPU 0→1、GPU 2→3，四卡齐备',
    };
    const mapEn = {
      1: 'Tick 1/4 · Leaf reduce: GPU 1→0, GPU 3→2',
      2: 'Tick 2/4 · Root reduce: GPU 2→0 sums [4, 5, 6, 9]',
      3: 'Tick 3/4 · Broadcast down: GPU 0→2',
      4: 'Tick 4/4 done: GPU 0→1, GPU 2→3 complete',
    };
    phaseLabel = (lang === 'zh' ? mapZh : mapEn)[s.tick];
  } else if (v.collOp === 'allreduce' && s.topo === 'sharp') {
    phaseLabel =
      s.tick === 1
        ? lang === 'zh'
          ? '第 1/2 拍 · 4 卡同时发 1.0 S 至 NVSwitch，交换机硅片直接求和'
          : 'Tick 1/2 · All 4 GPUs send 1.0 S to NVSwitch for in-network sum'
        : lang === 'zh'
          ? '第 2/2 拍完成 · NVSwitch 硬件组播 [4, 5, 6, 9]（1.0 S 回传）'
          : 'Tick 2/2 done · NVSwitch multicasts [4, 5, 6, 9] (1.0 S back)';
  } else if (v.collOp === 'reducescatter') {
    phaseLabel =
      s.tick === 3
        ? lang === 'zh'
          ? '第 3/3 拍完成：GPU 0..3 各自独享规约分片 S0=4, S1=5, S2=6, S3=9'
          : 'Tick 3/3 done: GPU 0..3 each own their reduced shard S0=4..S3=9'
        : lang === 'zh'
          ? `第 ${s.tick}/3 拍：沿环送出分片并累加到目标卡`
          : `Tick ${s.tick}/3: forwarding and summing shards around ring`;
  } else if (v.collOp === 'allgather') {
    phaseLabel =
      s.tick === 3
        ? lang === 'zh'
          ? '第 3/3 拍完成：四卡全部拼齐 [10, 20, 30, 40]'
          : 'Tick 3/3 done: all 4 GPUs gathered [10, 20, 30, 40]'
        : lang === 'zh'
          ? `第 ${s.tick}/3 拍：把已有分片沿环传给下一张卡`
          : `Tick ${s.tick}/3: forwarding owned shard to next GPU in ring`;
  } else {
    phaseLabel =
      s.tick === 3
        ? lang === 'zh'
          ? '第 3/3 拍完成：转置完毕，GPU e 收到所有发往专家 e 的 token'
          : 'Tick 3/3 done: transpose complete; GPU e holds all tokens for Expert e'
        : lang === 'zh'
          ? `第 ${s.tick}/3 拍：按偏移 +${s.tick} 跨卡点对点交换专家槽位`
          : `Tick ${s.tick}/3: swapping expert slots at peer offset +${s.tick}`;
  }
  gridSvg += svgText(12, 240, 'zone-bold', phaseLabel);

  // Right side (x = 472..708): Topology schematic showing active edges at current tick
  let topoSvg = `<rect x="472" y="12" width="240" height="206" rx="8" fill="#f8f9fa" stroke="#e2e6ea"/>`;
  if (s.topo === 'sharp') {
    const swActive = s.tick >= 1 ? ' active' : '';
    const swTxt = s.switchVals ? `[${s.switchVals.join(', ')}]` : 'ALU';
    topoSvg +=
      svgText(592, 32, 'zone-bold', 'NVSwitch SHARP', 'middle') +
      `<rect class="switch-box${swActive}" x="522" y="90" width="140" height="44" rx="6"/>` +
      svgText(592, 108, 'zone-bold mono', 'NVSwitch ALU', 'middle') +
      svgText(592, 124, s.switchVals ? 'tag-y' : 'zone mono', swTxt, 'middle');
    const nodes = [
      [512, 54, 'G0'],
      [672, 54, 'G1'],
      [512, 180, 'G2'],
      [672, 180, 'G3'],
    ];
    for (const [nx, ny, lbl] of nodes) {
      const ly = ny < 110 ? 90 : 134;
      const lineCls = s.tick > 0 ? 'flow-arrow' : 'axis-line';
      topoSvg +=
        `<line class="${lineCls}" x1="${nx}" y1="${ny}" x2="${nx > 592 ? 626 : 558}" y2="${ly}"/>` +
        `<circle cx="${nx}" cy="${ny}" r="16" fill="#fff" stroke="${s.tick === 2 ? '#467000' : '#2b5aa5'}" stroke-width="1.6"/>` +
        svgText(nx, ny + 4, 'mono', lbl, 'middle');
    }
    topoSvg += svgText(
      592,
      208,
      'tag-y',
      lang === 'zh' ? '每卡 1.0 S 发 + 1.0 S 收' : '1.0 S send + 1.0 S recv/GPU',
      'middle',
    );
  } else if (s.topo === 'tree') {
    topoSvg += svgText(592, 32, 'zone-bold', lang === 'zh' ? '二叉树拓扑（4 拍）' : 'Binary Tree (4 ticks)', 'middle');
    const coords = {
      0: [592, 66],
      1: [520, 126],
      2: [656, 126],
      3: [656, 182],
    };
    const edges = [
      [1, 0, s.tick === 1 || s.tick === 4],
      [2, 0, s.tick === 2 || s.tick === 3],
      [3, 2, s.tick === 1 || s.tick === 4],
    ];
    for (const [a, b, on] of edges) {
      topoSvg += `<line class="${on ? 'flow-arrow' : 'axis-line'}" x1="${coords[a][0]}" y1="${coords[a][1]}" x2="${coords[b][0]}" y2="${coords[b][1]}"/>`;
    }
    for (const [id, [nx, ny]] of Object.entries(coords)) {
      topoSvg +=
        `<circle cx="${nx}" cy="${ny}" r="16" fill="#fff" stroke="#2b5aa5" stroke-width="1.6"/>` +
        svgText(nx, ny + 4, 'mono', `G${id}`, 'middle');
    }
    topoSvg += svgText(592, 208, 'tag-w', lang === 'zh' ? '2·log₂(N) = 4 拍' : '2·log₂(N) = 4 ticks', 'middle');
  } else if (s.topo === 'mesh') {
    topoSvg += svgText(592, 32, 'zone-bold', lang === 'zh' ? '全互联矩阵转置' : 'All-to-All Mesh', 'middle');
    const pts = [
      [530, 74],
      [654, 74],
      [654, 166],
      [530, 166],
    ];
    const allEdges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 2],
      [1, 3],
    ];
    for (const [a, b] of allEdges) {
      const on = s.transfers.some((t) => (t.from === a && t.to === b) || (t.from === b && t.to === a));
      topoSvg += `<line class="${on ? 'flow-arrow' : 'axis-line'}" x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}"/>`;
    }
    pts.forEach(([nx, ny], i) => {
      topoSvg +=
        `<circle cx="${nx}" cy="${ny}" r="16" fill="#fff" stroke="#467000" stroke-width="1.6"/>` +
        svgText(nx, ny + 4, 'mono', `G${i}`, 'middle');
    });
    topoSvg += svgText(592, 208, 'tag-w', lang === 'zh' ? '每卡 0.75 S 发 + 0.75 S 收' : '0.75 S send + 0.75 S recv', 'middle');
  } else {
    topoSvg += svgText(592, 32, 'zone-bold', lang === 'zh' ? 'Ring 环形拓扑' : 'Ring Topology', 'middle');
    const pts = [
      [532, 74],
      [652, 74],
      [652, 166],
      [532, 166],
    ];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const on = s.tick > 0;
      topoSvg += `<line class="${on ? 'flow-arrow' : 'axis-line'}" x1="${pts[i][0]}" y1="${pts[i][1]}" x2="${pts[j][0]}" y2="${pts[j][1]}"/>`;
    }
    pts.forEach(([nx, ny], i) => {
      topoSvg +=
        `<circle cx="${nx}" cy="${ny}" r="16" fill="#fff" stroke="${s.tick === s.maxTick ? '#467000' : '#2b5aa5'}" stroke-width="1.6"/>` +
        svgText(nx, ny + 4, 'mono', `G${i}`, 'middle');
    });
    topoSvg += svgText(
      592,
      208,
      'tag-m',
      lang === 'zh'
        ? `每卡发 ${num(s.traffic4.sendMult, 2)} S（大 N → ${v.collOp === 'allreduce' ? '2.0' : '1.0'} S）`
        : `${num(s.traffic4.sendMult, 2)} S/GPU (large N → ${v.collOp === 'allreduce' ? '2.0' : '1.0'} S)`,
      'middle',
    );
  }

  const svg =
    `<svg class="ch4-svg coll-grid" viewBox="0 0 720 256" role="img" aria-label="${escapeHtml(phaseLabel)}">` +
    gridSvg +
    topoSvg +
    `</svg>`;

  return (
    `<div class="ch4-card">` +
    `<div class="ch4-head">` +
    `<span class="ch4-title">${lang === 'zh' ? '4 卡 × 4 分片集合通信逐拍演示' : '4 GPUs × 4 Shards Tick-by-Tick Collective'}</span>` +
    segButtons('collop', lang === 'zh' ? '集合通信原语' : 'Collective op', opOpts, v.collOp) +
    `</div>` +
    ctrlBar +
    svg +
    `</div>`
  );
}

function collectivesInspectorHtml(v) {
  const s = collectiveState(v.collOp, v.collTopo, v.collTick);
  const t4 = s.traffic4;
  const t72 = s.traffic72;
  const formula =
    v.collOp === 'allreduce' && s.topo === 'sharp'
      ? lang === 'zh'
        ? 'SHARP：每卡 1.0·S 发 + 1.0·S 收（网内求和）'
        : 'SHARP: 1.0·S send + 1.0·S recv (in-switch sum)'
      : v.collOp === 'allreduce'
        ? `Ring/Tree: 2·(N−1)/N·S = ${num(t4.sendMult, 2)}·S (N=4) → ${num(t72.sendMult, 2)}·S (N=72)`
        : `(N−1)/N·S = ${num(t4.sendMult, 2)}·S (N=4) → ${num(t72.sendMult, 2)}·S (N=72)`;

  return (
    `<div class="calc">` +
    `<p class="formula"><span class="w">${escapeHtml(formula)}</span></p>` +
    `<p class="budget">${
      v.collOp === 'allreduce' && s.topo === 'sharp'
        ? lang === 'zh'
          ? `对比 Ring 线缆流量：N=4 省 <b>${percent(t4.savingsVsRing, 1)}</b>（1.0 S vs 1.5 S），到 NVL72（N=72）省 <b>${percent(t72.savingsVsRing, 1)}（近 50% 流量减半）</b>！`
          : `Wire traffic saved vs Ring: <b>${percent(t4.savingsVsRing, 1)}</b> at N=4 (1.0 S vs 1.5 S), reaching <b>${percent(t72.savingsVsRing, 1)} (~50% / 2×)</b> at NVL72!`
        : lang === 'zh'
          ? `N=4 总步数 <b>${t4.steps} 拍</b>；单向每卡发送 <b>${num(t4.sendMult, 2)} S</b> + 接收 <b>${num(t4.recvMult, 2)} S</b>。`
          : `Steps at N=4: <b>${t4.steps} ticks</b>; per-GPU traffic: <b>${num(t4.sendMult, 2)} S</b> send + <b>${num(t4.recvMult, 2)} S</b> recv.`
    }</p>` +
    `<p class="note">${
      lang === 'zh'
        ? '注意：Ring All-Reduce 正好等于先跑一遍 Reduce-Scatter（3 拍），再跑一遍 All-Gather（3 拍）。'
        : 'Notice: Ring All-Reduce is literally Reduce-Scatter (3 ticks) followed by All-Gather (3 ticks).'
    }</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '每卡单向发送量对比（以 2.0 S 为满格）' : 'Per-GPU send volume (out of 2.0 S)'}</h3>` +
    barRow(lang === 'zh' ? '当前配置 (N=4)' : 'Current (N=4)', t4.sendMult / 2, `${num(t4.sendMult, 2)} S`, 'now tc', 1) +
    barRow(lang === 'zh' ? '当前配置 (N=72)' : 'Current (N=72)', t72.sendMult / 2, `${num(t72.sendMult, 2)} S`, 'now', 1) +
    barRow(lang === 'zh' ? 'Ring All-Reduce (N=72)' : 'Ring All-Reduce (N=72)', (2 * 71) / 72 / 2, '1.97 S', '', 1) +
    `</div>`
  );
}

// ---------- Step 3: TP / PP / EP Parallelism & Hotspots ----------
function parallelStageHtml(v) {
  const m = parallelMetrics(v.parMode, v.chipId, v.ppMicrobatches, v.epSkew);
  const modeOpts = [
    ['tp', ui('modeTP')],
    ['pp', ui('modePP')],
    ['ep', ui('modeEP')],
  ];

  let subCtrl = '';
  if (v.parMode === 'pp') {
    subCtrl =
      `<div class="coll-controls"><span class="ctrl-lbl">${lang === 'zh' ? '微批次数 m（p = 4 阶段）：' : 'Microbatches m (p = 4 stages):'}</span>` +
      segButtons('ppmb', lang === 'zh' ? '微批次数' : 'Microbatches', [['4', 'm = 4'], ['8', 'm = 8'], ['16', 'm = 16']], v.ppMicrobatches) +
      `</div>`;
  } else if (v.parMode === 'ep') {
    subCtrl =
      `<div class="coll-controls"><span class="ctrl-lbl">${lang === 'zh' ? 'MoE 路由分布：' : 'MoE Routing Load:'}</span>` +
      segButtons('epskew', lang === 'zh' ? '专家负载' : 'Expert load', [['balanced', ui('epBalanced')], ['skewed', ui('epSkewed')]], v.epSkew) +
      `</div>`;
  }

  let svg = '';
  if (v.parMode === 'tp') {
    let lanes = '';
    for (let g = 0; g < 4; g++) {
      const y = 38 + g * 46;
      lanes +=
        svgText(10, y + 20, 'zone-bold mono', `GPU ${g}`) +
        `<rect class="blk-comp" x="68" y="${y}" width="102" height="32" rx="5"/>` +
        svgText(119, y + 20, 'mono', 'QKV (Col)', 'middle') +
        `<rect class="blk-comp" x="180" y="${y}" width="92" height="32" rx="5"/>` +
        svgText(226, y + 20, 'mono', 'Attn + O', 'middle') +
        `<rect class="blk-comp" x="394" y="${y}" width="106" height="32" rx="5"/>` +
        svgText(447, y + 20, 'mono', 'FFN Up/SiLU', 'middle') +
        `<rect class="blk-comp" x="510" y="${y}" width="84" height="32" rx="5"/>` +
        svgText(552, y + 20, 'mono', 'Down', 'middle');
    }
    // Two vertical blocking All-Reduce sync pillars across all 4 GPUs
    const ar1 =
      `<rect class="blk-comm par-hotspot" x="284" y="34" width="98" height="178" rx="6"/>` +
      svgText(333, 112, 'tag-x', 'All-Reduce #1', 'middle') +
      svgText(333, 130, 'zone mono', `${num(m.tpNvlinkOneUs, 1)} µs`, 'middle');
    const ar2 =
      `<rect class="blk-comm" x="606" y="34" width="104" height="178" rx="6"/>` +
      svgText(658, 112, 'tag-x', 'All-Reduce #2', 'middle') +
      svgText(658, 130, 'zone mono', `${num(m.tpNvlinkOneUs, 1)} µs`, 'middle');

    svg =
      `<svg class="ch4-svg" viewBox="0 0 720 244" role="img" aria-label="${lang === 'zh' ? 'TP 四卡切分图' : 'TP 4-GPU slice'}">` +
      svgText(68, 22, 'zone-bold', lang === 'zh' ? '单层 Transformer TP=4 切分：每层 2 次强同步 All-Reduce 卡在关键路径' : 'Single Transformer layer (TP=4): 2 blocking All-Reduces on critical path') +
      lanes +
      ar1 +
      ar2 +
      svgText(68, 232, 'zone', lang === 'zh' ? `2048 tokens × H=8192 BF16 (33.55 MB)：${v.chip.name} ${m.spec.nvlinkGen} = ${num(m.tpNvlinkLayerUs, 1)} µs/层，对比 IB NDR = ${num(m.tpNdrLayerUs, 0)} µs/层` : `2048 tok × H=8192 BF16 (33.55 MB): ${v.chip.name} ${m.spec.nvlinkGen} = ${num(m.tpNvlinkLayerUs, 1)} µs/layer vs IB NDR = ${num(m.tpNdrLayerUs, 0)} µs/layer`) +
      `</svg>`;
  } else if (v.parMode === 'pp') {
    // Clean 1F1B timeline for p=4 stages, total logical slots = m + (p - 1) for Fwd+Bwd simplified pair view
    // Exact 1F1B steady-state schedule slots: total time slots = 2 * (m + p - 1), each stage active 2*m slots and idle 2*(p-1) slots!
    // Bubble ratio = (2*(p-1)) / (2*(m+p-1)) = (p-1)/(m+p-1)!
    const p = 4;
    const nM = m.ppMicrobatches;
    const totalSlots = 2 * (nM + p - 1);
    const startX = 96;
    const availW = 608;
    const slotW = availW / totalSlots;
    let body = '';

    for (let st = 0; st < p; st++) {
      const y = 40 + st * 44;
      const stageLbl = `GPU ${st} (S${st})`;
      body += svgText(10, y + 20, 'zone-bold mono', stageLbl);
      // Warmup Fwd starts at t = st; Cooldown Bwd ends at totalSlots - st
      // Active slots for stage st: `nM` Fwd + `nM` Bwd = 2*nM slots inside [st, totalSlots - st)
      // Specifically: slots [0 .. st-1] are warmup bubbles; slots [totalSlots - st .. totalSlots-1] are cooldown bubbles;
      // Middle [st .. totalSlots - st - 1] has length 2*(nM + p - 1 - st): contains 2*nM active + 2*(p-1-st) center bubbles before first Bwd!
      const warmupBubble = st;
      const centerBubble = 2 * (p - 1 - st);
      const warmupFwds = Math.min(nM, p - st);
      let cursor = 0;

      // 1. Warmup bubble
      for (let k = 0; k < warmupBubble; k++) {
        body += `<rect class="blk-bubble${st === 3 && k === 0 ? ' par-hotspot' : ''}" x="${(startX + cursor * slotW + 1).toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        cursor++;
      }
      // 2. Warmup forwards
      for (let k = 0; k < warmupFwds; k++) {
        const x = startX + cursor * slotW + 1;
        body += `<rect class="blk-fwd" x="${x.toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        if (slotW >= 22) body += svgText(x + (slotW - 2) / 2, y + 19, 'mono', 'F', 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:10px"');
        cursor++;
      }
      // 3. Center bubble (waiting for backward wave to return)
      for (let k = 0; k < centerBubble; k++) {
        body += `<rect class="blk-bubble${st === 0 && k === 0 ? ' par-hotspot' : ''}" x="${(startX + cursor * slotW + 1).toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        cursor++;
      }
      // 4. Steady 1F1B alternating B, F
      const remFwds = nM - warmupFwds;
      let remBwds = nM;
      for (let k = 0; k < remFwds; k++) {
        // Bwd
        let x = startX + cursor * slotW + 1;
        body += `<rect class="blk-bwd" x="${x.toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        if (slotW >= 22) body += svgText(x + (slotW - 2) / 2, y + 19, 'mono', 'B', 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:10px"');
        cursor++;
        remBwds--;
        // Fwd
        x = startX + cursor * slotW + 1;
        body += `<rect class="blk-fwd" x="${x.toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        if (slotW >= 22) body += svgText(x + (slotW - 2) / 2, y + 19, 'mono', 'F', 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:10px"');
        cursor++;
      }
      // 5. Cooldown backwards
      for (let k = 0; k < remBwds; k++) {
        const x = startX + cursor * slotW + 1;
        body += `<rect class="blk-bwd" x="${x.toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        if (slotW >= 22) body += svgText(x + (slotW - 2) / 2, y + 19, 'mono', 'B', 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:10px"');
        cursor++;
      }
      // 6. Cooldown bubble
      while (cursor < totalSlots) {
        body += `<rect class="blk-bubble" x="${(startX + cursor * slotW + 1).toFixed(1)}" y="${y}" width="${Math.max(2, slotW - 2).toFixed(1)}" height="30" rx="3"/>`;
        cursor++;
      }
    }

    svg =
      `<svg class="ch4-svg" viewBox="0 0 720 244" role="img" aria-label="${lang === 'zh' ? '1F1B 流水线气泡调度图' : '1F1B Pipeline Bubble'}">` +
      svgText(96, 22, 'zone-bold', lang === 'zh' ? `1F1B 流水线调度（p=4, m=${nM}）：蓝色前向 F · 绿色反向 B · 灰虚线气泡 = ${percent(m.ppBubble, 1)}` : `1F1B Pipeline Schedule (p=4, m=${nM}): Blue Fwd · Green Bwd · Gray Bubble = ${percent(m.ppBubble, 1)}`) +
      body +
      svgText(96, 232, 'zone mono', `${lang === 'zh' ? '气泡占比' : 'Bubble'} = (p − 1) / (m + p − 1) = 3 / ${nM + 3} = ${percent(m.ppBubble, 1)}`) +
      `</svg>`;
  } else {
    // EP: All-to-All Dispatch -> Expert Compute (Balanced vs Skewed) -> Combine Barrier
    const maxTok = 10; // scale axis to 10 tokens so Balanced (4) vs Skewed (10) shows exact 2.5x stretch!
    const dispX = 76;
    const dispW = 72;
    const compX = 160;
    const compScale = 40; // 10 tokens = 400 px
    const barrierX = compX + m.epMax * compScale;

    let rows = '';
    for (let g = 0; g < 4; g++) {
      const y = 40 + g * 44;
      const cnt = m.epCounts[g];
      const isHot = v.epSkew === 'skewed' && cnt === m.epMax;
      const w = cnt * compScale;
      const waitW = Math.max(0, barrierX - (compX + w));
      rows +=
        svgText(10, y + 20, 'zone-bold mono', `GPU ${g}`) +
        `<rect class="blk-comm" x="${dispX}" y="${y}" width="${dispW}" height="30" rx="4"/>` +
        svgText(dispX + dispW / 2, y + 19, 'tag-x', 'A2A', 'middle') +
        `<rect class="${isHot ? 'blk-hot par-hotspot' : 'blk-ok'}" x="${compX}" y="${y}" width="${w}" height="30" rx="4"/>` +
        svgText(compX + w / 2, y + 19, 'mono', `E${g}: ${cnt} tok`, 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:11px;font-weight:600"');

      if (waitW > 4) {
        rows +=
          `<rect class="blk-wait" x="${compX + w + 2}" y="${y}" width="${waitW - 4}" height="30" rx="4"/>` +
          svgText(compX + w + waitW / 2, y + 19, 'tag-x', lang === 'zh' ? '干等栅栏' : 'Barrier stall', 'middle');
      }
      // Combine block after barrier
      rows +=
        `<rect class="blk-comm" x="${barrierX + 10}" y="${y}" width="78" height="30" rx="4"/>` +
        svgText(barrierX + 49, y + 19, 'tag-x', 'Combine', 'middle');
    }

    svg =
      `<svg class="ch4-svg" viewBox="0 0 720 244" role="img" aria-label="${lang === 'zh' ? 'EP 专家并行与热点倾斜图' : 'EP All-to-All and Straggler'}">` +
      svgText(76, 22, 'zone-bold', lang === 'zh' ? 'MoE 专家并行（16 个 token 分发给 E0..E3）：最快卡必须等最慢热点卡' : 'MoE Expert Parallelism (16 tokens → E0..E3): fast GPUs stall at Combine barrier') +
      rows +
      `<line class="slo-line" x1="${barrierX + 4}" y1="34" x2="${barrierX + 4}" y2="212"/>` +
      svgText(barrierX + 4, 232, v.epSkew === 'skewed' ? 'tag-x' : 'tag-y', lang === 'zh' ? `栅栏同步点（耗时 ${num(m.epStragglerMult, 1)}×）` : `Combine barrier (${num(m.epStragglerMult, 1)}× time)`, 'middle') +
      `</svg>`;
  }

  return (
    `<div class="ch4-card">` +
    `<div class="ch4-head">` +
    `<span class="ch4-title">${lang === 'zh' ? 'Transformer + MoE 四卡并行切分对比' : '4-GPU Transformer + MoE Parallelism Hotspots'}</span>` +
    segButtons('parmode', lang === 'zh' ? '并行策略' : 'Parallelism mode', modeOpts, v.parMode) +
    `</div>` +
    subCtrl +
    svg +
    `</div>`
  );
}

function parallelInspectorHtml(v) {
  const m = parallelMetrics(v.parMode, v.chipId, v.ppMicrobatches, v.epSkew);
  if (v.parMode === 'tp') {
    return (
      `<div class="calc">` +
      `<p class="formula"><span class="x">${lang === 'zh' ? '每层 2 次同步 All-Reduce' : '2 × All-Reduce / Layer'}</span></p>` +
      `<p class="budget">${
        lang === 'zh'
          ? `每层 2 次同步规约（33.55 MB 激活，N=4 Ring 每卡发 50.3 MB）：${v.chip.name} ${m.spec.nvlinkGen} 需 <b>${num(m.tpNvlinkLayerUs, 1)} µs</b>，跨机 IB NDR 暴涨到 <b>${num(m.tpNdrLayerUs, 0)} µs</b>（慢 ${num(m.tpSlowdownRatio, 1)}×）。`
          : `2 blocking All-Reduces per layer (33.55 MB act, 50.3 MB/GPU Ring send): <b>${num(m.tpNvlinkLayerUs, 1)} µs</b> on ${v.chip.name} ${m.spec.nvlinkGen} vs <b>${num(m.tpNdrLayerUs, 0)} µs</b> on IB NDR (${num(m.tpSlowdownRatio, 1)}× slower).`
      }</p>` +
      `</div>` +
      `<div class="bars">` +
      `<h3>${lang === 'zh' ? '单层 TP=4 通信耗时对比' : 'Per-layer TP=4 comm latency'}</h3>` +
      barRow(`${v.chip.name} ${m.spec.nvlinkGen}`, m.tpNvlinkLayerUs / m.tpNdrLayerUs, `${num(m.tpNvlinkLayerUs, 1)} µs`, 'now tc', 1) +
      barRow('IB NDR 400G', 1, `${num(m.tpNdrLayerUs, 0)} µs`, 'now xbar', 1) +
      `</div>`
    );
  }
  if (v.parMode === 'pp') {
    return (
      `<div class="calc">` +
      `<p class="formula"><span class="w">${lang === 'zh' ? '气泡' : 'Bubble'} = (p−1)/(m+p−1) = 3/${m.ppMicrobatches + 3} = ${percent(m.ppBubble, 1)}</span></p>` +
      `<p class="budget">${
        lang === 'zh'
          ? `卡间仅需轻量 P2P 传激活，适合跨机扩展；增大微批次 m 可压缩 1F1B 气泡（m=4: 42.9% → m=8: 27.3% → m=16: 15.8%）。`
          : `Only light P2P activation handoffs cross links—great across nodes; raising m shrinks the 1F1B bubble (m=4: 42.9% → m=8: 27.3% → m=16: 15.8%).`
      }</p>` +
      `</div>` +
      `<div class="bars">` +
      `<h3>${lang === 'zh' ? '1F1B 流水线时间占比' : '1F1B pipeline time breakdown'}</h3>` +
      barRow(lang === 'zh' ? '有效计算时间' : 'Active compute', m.ppActive, percent(m.ppActive, 1), 'now tc', 1) +
      barRow(lang === 'zh' ? '流水线气泡' : 'Pipeline bubble', m.ppBubble, percent(m.ppBubble, 1), 'now xbar', 1) +
      `</div>`
    );
  }
  return (
    `<div class="calc">` +
    `<p class="formula"><span class="${v.epSkew === 'skewed' ? 'x' : 'y'}">${lang === 'zh' ? '最大/均值' : 'Max/Avg'} = ${m.epMax}/${m.epAvg} = ${num(m.epStragglerMult, 1)}×</span></p>` +
    `<p class="budget">${
      v.epSkew === 'balanced'
        ? lang === 'zh'
          ? '4 个专家各分到 4 个 token：无慢卡拖尾，Combine 栅栏零等待（有效利用率 100%）。'
          : 'All 4 experts receive 4 tokens each: zero straggler stall at Combine barrier (100% utilization).'
        : lang === 'zh'
          ? `热点专家 E1 涌入 10 个 token，拖慢整组至 ${num(m.epStragglerMult, 1)}×；其余 3 张卡空转浪费 ${percent(m.epIdleShare, 1)} 算力！`
          : `Hot expert E1 receives 10 tokens, slowing the whole batch by ${num(m.epStragglerMult, 1)}× and wasting ${percent(m.epIdleShare, 1)} of cluster compute!`
    }</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '四卡 MoE 有效利用率' : '4-GPU MoE compute utilization'}</h3>` +
    barRow(lang === 'zh' ? '有效专家计算' : 'Active expert compute', m.epUtil, percent(m.epUtil, 1), 'now tc', 1) +
    barRow(lang === 'zh' ? '慢卡栅栏空转' : 'Straggler barrier idle', m.epIdleShare, percent(m.epIdleShare, 1), m.epIdleShare > 0 ? 'now xbar' : '', 1) +
    `</div>`
  );
}

// ---------- Step 4: SM Contention (Why Comm Steals Compute) ----------
function smContentionStageHtml(v) {
  const m = smContentionMetrics(v.chipId, v.smStrat, v.ncclSMs);
  const stratOpts = [
    ['nccl_sm', ui('stratNccl')],
    ['ce_sharp', ui('stratCeSharp')],
    ['ibgda', ui('stratIbgda')],
  ];

  // Chip-accurate SM grid layout: H100 132 (12x11), B200 148 (14x11), Rubin 224 (16x14)
  const cols = v.chipId === 'rubin' ? 16 : v.chipId === 'b200' ? 14 : 12;
  const rows = Math.ceil(m.totalSMs / cols);
  const padX = 14;
  const padY = 36;
  const boxW = 384;
  const boxH = 194;
  const stepX = boxW / cols;
  const stepY = boxH / rows;
  const sqW = Math.min(25, stepX - 4);
  const sqH = Math.min(14, stepY - 3);

  let tiles = '';
  const commCls = v.smStrat === 'ibgda' ? 'sm-ibgda' : 'sm-comm';
  for (let i = 0; i < m.totalSMs; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = padX + c * stepX + (stepX - sqW) / 2;
    const y = padY + r * stepY + (stepY - sqH) / 2;
    const isComm = i < m.commSMs;
    tiles += `<rect class="${isComm ? commCls : 'sm-gemm'}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sqW.toFixed(1)}" height="${sqH.toFixed(1)}" rx="2"/>`;
  }

  // Right side (x = 420..708, 288 px wide, inner text width = 264 px): guaranteed inside viewBox 720!
  const rx = 420;
  const rw = 288;
  const meterW = rw - 24;
  const gemmW = meterW * m.gemmShare;
  const commW = meterW * m.smLossShare;

  const pathTitle =
    v.smStrat === 'nccl_sm'
      ? lang === 'zh'
        ? '路径：SM Warp 搬运 + 规约'
        : 'Path: SM Warps Copy + Reduce'
      : v.smStrat === 'ce_sharp'
        ? lang === 'zh'
          ? '路径：Copy Engine + SHARP'
          : 'Path: Copy Engine + SHARP'
        : lang === 'zh'
          ? '路径：GPU 直驱 RDMA (IBGDA)'
          : 'Path: GPU-Initiated RDMA (IBGDA)';

  const pathDetail1 =
    v.smStrat === 'nccl_sm'
      ? lang === 'zh'
        ? `占用 ${m.commSMs} 颗 SM → 挤压并发 GEMM 波次`
        : `Claims ${m.commSMs} SMs → starves GEMM waves`
      : v.smStrat === 'ce_sharp'
        ? lang === 'zh'
          ? 'DMA 归 Copy Engine，加法归交换机'
          : 'DMA on CE; sum in switch silicon'
        : lang === 'zh'
          ? '绕过 CPU 代理，消除 MoE 尾延迟抖动'
          : 'Bypasses CPU proxy for MoE decode';

  const pathDetail2a = m.rubinUndisclosed
    ? lang === 'zh'
      ? 'Rubin NIC / SHARP / 通道数：'
      : 'Rubin NIC / SHARP / channels:'
    : lang === 'zh'
      ? `RDMA 抖动（示意模型）：~${m.launchJitterUs} µs`
      : `RDMA jitter (model): ~${m.launchJitterUs} µs`;

  const pathDetail2b = m.rubinUndisclosed
    ? lang === 'zh'
      ? '未公开（按 224 SM 示意建模）'
      : 'Undisclosed (224 SMs modeled)'
    : lang === 'zh'
      ? `留给并发 GEMM：${m.gemmSMs} / ${m.totalSMs} SMs`
      : `Free for GEMM: ${m.gemmSMs} / ${m.totalSMs} SMs`;

  const rightPanel =
    `<rect x="${rx}" y="34" width="${rw}" height="202" rx="8" fill="#f8f9fa" stroke="#dfe2e5"/>` +
    svgText(rx + 12, 54, 'zone-bold', lang === 'zh' ? `${v.chip.name} 并发 FP8 GEMM 有效算力` : `${v.chip.name} Concurrent FP8 GEMM`) +
    svgText(rx + 12, 78, 'tag-y', `${num(m.effFp8Tflops, 0)} TFLOPS`) +
    svgText(rx + rw - 12, 78, 'zone mono', `/ ${num(m.peakFp8Tflops, 0)}`, 'end') +
    `<rect x="${rx + 12}" y="90" width="${gemmW.toFixed(1)}" height="16" rx="3" fill="#467000"/>` +
    `<rect x="${(rx + 12 + gemmW).toFixed(1)}" y="90" width="${Math.max(2, commW).toFixed(1)}" height="16" rx="3" fill="${v.smStrat === 'ibgda' ? '#2b5aa5' : '#a8540c'}"/>` +
    svgText(rx + 12, 122, 'tag-y', `${lang === 'zh' ? 'GEMM 保有' : 'GEMM kept'} ${percent(m.gemmShare, 1)}`) +
    svgText(rx + rw - 12, 122, v.smStrat === 'ibgda' ? 'tag-w' : 'tag-x', `${lang === 'zh' ? '通信占' : 'Comm'} ${percent(m.smLossShare, 1)}`, 'end') +
    `<line class="axis-line" x1="${rx + 12}" y1="134" x2="${rx + rw - 12}" y2="134"/>` +
    svgText(rx + 12, 154, 'zone-bold', pathTitle) +
    svgText(rx + 12, 174, 'zone', pathDetail1) +
    svgText(rx + 12, 196, m.rubinUndisclosed ? 'tag-x' : 'zone mono', pathDetail2a) +
    svgText(rx + 12, 216, m.rubinUndisclosed ? 'tag-x' : 'zone mono', pathDetail2b);

  const svg =
    `<svg class="ch4-svg sm-grid-box" viewBox="0 0 720 248" role="img" aria-label="${escapeHtml(v.chip.name)} SM grid">` +
    svgText(14, 22, 'zone-bold', lang === 'zh' ? `${v.chip.name} 整片 ${m.totalSMs} 颗 SM 实时分配（绿 = GEMM，橙/蓝 = 通信占格）` : `${v.chip.name} ${m.totalSMs}-SM Allocation (Green = GEMM, Orange/Blue = Comm)`) +
    tiles +
    rightPanel +
    `</svg>`;

  return (
    `<div class="ch4-card">` +
    `<div class="ch4-head">` +
    `<span class="ch4-title">${lang === 'zh' ? '通信卸载策略与 SM 占用真相' : 'Communication Offload & SM Contention'}</span>` +
    segButtons('smstrat', lang === 'zh' ? '通信卸载策略' : 'Offload strategy', stratOpts, v.smStrat) +
    `</div>` +
    svg +
    `</div>`
  );
}

function smContentionInspectorHtml(v) {
  const m = smContentionMetrics(v.chipId, v.smStrat, v.ncclSMs);
  const smPresets = [
    ['8', '8 SMs'],
    ['16', '16 SMs'],
    ['24', '24 SMs'],
  ];

  const leftHtml =
    v.smStrat === 'nccl_sm'
      ? `<label class="slider"><span>${lang === 'zh' ? 'NCCL 常驻通信 SM 数（Channel 数）' : 'NCCL Persistent Comm SMs (Channels)'}</span>` +
        `<output for="nccl-sm-slider">${m.commSMs} / ${m.totalSMs} SMs</output>` +
        `<input id="nccl-sm-slider" type="range" min="4" max="32" step="2" value="${m.commSMs}"/></label>` +
        `<div class="preset-row">${segButtons('ncclsm', lang === 'zh' ? 'NCCL SM 预设' : 'NCCL SM presets', smPresets, m.commSMs)}</div>` +
        `<p class="budget mono">${lang === 'zh' ? 'SM 占比' : 'SM share'} = ${m.commSMs} / ${m.totalSMs} = <b>${percent(m.smLossShare, 1)}</b> (−${num(m.lostFp8Tflops, 0)} TFLOPS)</p>`
      : `<p class="verdict"><b class="y">${m.commSMs} / ${m.totalSMs} SMs</b><small>${
          v.smStrat === 'ce_sharp'
            ? lang === 'zh'
              ? `相比 16-SM NCCL 抢回 ${m.reclaimedSMs} 颗 SM`
              : `Reclaims ${m.reclaimedSMs} SMs vs 16-SM NCCL`
            : lang === 'zh'
              ? `GPU 直驱 RDMA，启动抖动 ~${m.launchJitterUs} µs`
              : `GPU-initiated RDMA, ~${m.launchJitterUs} µs jitter`
        }</small></p>` +
        `<p class="budget">${
          v.smStrat === 'ce_sharp'
            ? lang === 'zh'
              ? 'Copy Engine 负责点对点 DMA（0 SM），NVSwitch SHARP 负责网内加法（0–2 SM 协调），几乎 100% 释放 Tensor Core。'
              : 'Copy Engines handle P2P DMA (0 SMs) and NVSwitch SHARP runs reductions in switch silicon (0–2 SMs), freeing nearly 100% of Tensor Cores.'
            : lang === 'zh'
              ? 'DeepEP / NVSHMEM IBGDA 把网卡门铃映射到 GPU 地址空间，消除 CPU 代理启动抖动，特别适合低延迟 MoE Decode All-to-All。'
              : 'DeepEP / NVSHMEM IBGDA maps NIC doorbells into GPU memory, cutting CPU proxy jitter for low-latency MoE Decode All-to-All.'
        }</p>`;

  return (
    `<div class="calc">${leftHtml}</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? 'SM 算力与延迟对比' : 'SM share & launch latency'}</h3>` +
    barRow(lang === 'zh' ? 'GEMM 可用 SM' : 'GEMM-available SMs', m.gemmShare, `${m.gemmSMs} SMs (${percent(m.gemmShare, 1)})`, 'now tc', 1) +
    barRow(lang === 'zh' ? '通信占用 SM' : 'Comm-occupied SMs', m.smLossShare, `${m.commSMs} SMs (${percent(m.smLossShare, 1)})`, v.smStrat === 'nccl_sm' ? 'now xbar' : 'now', 1) +
    barRow(lang === 'zh' ? 'RDMA 抖动 (示意)' : 'RDMA jitter (model)', m.launchJitterUs / 24, `~${m.launchJitterUs} µs`, m.launchJitterUs <= 6 ? 'now tc' : '', 1) +
    `</div>`
  );
}

// ---------- Step 5: Compute-Communication Overlap & DualPipe ----------
function overlapStageHtml(v) {
  const m = overlapMetrics(v.ovMode, v.ovChunks);
  const modeOpts = [
    ['chunked', ui('schedChunked')],
    ['dualpipe', ui('schedDualpipe')],
  ];

  const axisX = 114;
  const axisW = 576; // 0 .. 400 us -> 1.44 px/us
  const maxUs = m.serialUs; // 400 us
  const toX = (t) => axisX + (t / maxUs) * axisW;

  let gridLines = '';
  for (let t = 0; t <= maxUs; t += 80) {
    const x = toX(t);
    gridLines +=
      `<line class="grid-line" x1="${x.toFixed(1)}" y1="46" x2="${x.toFixed(1)}" y2="204"/>` +
      svgText(x, 222, 'zone mono', `${t} µs`, 'middle');
  }

  // Compute lane boxes (y = 60..102); add subtle 1px white stroke so zero-gap DualPipe tiles stay crisp
  const compBoxes = m.compBlocks
    .map((b) => {
      const x1 = toX(b.start);
      const w = Math.max(4, toX(b.end) - x1);
      const cls = b.kind === 'bwd' ? 'ov-bwd' : 'ov-comp';
      const showLbl = w >= 26;
      return (
        `<rect class="${cls}" x="${x1.toFixed(1)}" y="62" width="${w.toFixed(1)}" height="42" rx="4" stroke="#fff" stroke-width="1"/>` +
        (showLbl ? `<text x="${(x1 + w / 2).toFixed(1)}" y="87" class="mono" text-anchor="middle" style="fill:#fff;font-size:11px;font-weight:600">${escapeHtml(b.label)}</text>` : '')
      );
    })
    .join('');

  // Comm lane boxes (y = 134..176)
  const commBoxes = m.commBlocks
    .map((b) => {
      const x1 = toX(b.start);
      const w = Math.max(4, toX(b.end) - x1);
      const cls = b.kind === 'comm_b' ? 'ov-comm-b' : 'ov-comm';
      const showLbl = w >= 26;
      return (
        `<rect class="${cls}" x="${x1.toFixed(1)}" y="136" width="${w.toFixed(1)}" height="42" rx="4" stroke="#fff" stroke-width="1"/>` +
        (showLbl ? `<text x="${(x1 + w / 2).toFixed(1)}" y="161" class="mono" text-anchor="middle" style="fill:#fff;font-size:10.5px;font-weight:600">${escapeHtml(b.label)}</text>` : '')
      );
    })
    .join('');

  const endX = toX(m.makespanUs);
  const serX = toX(m.serialUs);
  const endLbl = `${num(m.makespanUs, 0)} µs (${num(m.speedup, 2)}×)`;

  const svg =
    `<svg class="ch4-svg ov-timeline" viewBox="0 0 720 242" role="img" aria-label="${lang === 'zh' ? '计算与通信双流重叠时间轴' : 'Compute-Communication Overlap Timeline'}">` +
    svgText(10, 16, 'zone-bold', lang === 'zh' ? '双流执行时间轴（计算 240 µs + 通信 160 µs；串行基线 = 400 µs）' : 'Two-Stream Timeline (240 µs Compute + 160 µs Comm; Serial = 400 µs)') +
    gridLines +
    `<rect class="lane-bg" x="${axisX}" y="54" width="${axisW}" height="58" rx="6"/>` +
    `<rect class="lane-bg" x="${axisX}" y="128" width="${axisW}" height="58" rx="6"/>` +
    svgText(10, 82, 'zone-bold', lang === 'zh' ? '计算流' : 'Compute') +
    svgText(10, 98, 'zone mono', 'Stream 0') +
    svgText(10, 156, 'zone-bold', lang === 'zh' ? '通信流' : 'Comm') +
    svgText(10, 172, 'zone mono', 'Stream 1') +
    compBoxes +
    commBoxes +
    `<line class="ov-serial-mark" x1="${serX.toFixed(1)}" y1="46" x2="${serX.toFixed(1)}" y2="204"/>` +
    `<line class="ov-end-mark" x1="${endX.toFixed(1)}" y1="44" x2="${endX.toFixed(1)}" y2="204"/>` +
    svgText(Math.min(endX, 628), 38, 'tag-y', endLbl, 'middle') +
    `</svg>`;

  return (
    `<div class="ch4-card">` +
    `<div class="ch4-head">` +
    `<span class="ch4-title">${lang === 'zh' ? '计算-通信双流重叠模拟器' : 'Compute-Communication Overlap Simulator'}</span>` +
    segButtons('ovmode', lang === 'zh' ? '调度模式' : 'Schedule mode', modeOpts, v.ovMode) +
    `</div>` +
    svg +
    `</div>`
  );
}

function overlapInspectorHtml(v) {
  const m = overlapMetrics(v.ovMode, v.ovChunks);
  const chunkPresets = [
    ['1', lang === 'zh' ? '1 块 (串行)' : '1 (Serial)'],
    ['2', lang === 'zh' ? '2 块' : '2'],
    ['4', lang === 'zh' ? '4 块' : '4'],
    ['8', lang === 'zh' ? '8 块' : '8'],
  ];

  const leftHtml =
    v.ovMode === 'chunked'
      ? `<label class="slider"><span>${lang === 'zh' ? '张量切块数 K（每增 1 块含 +4 µs 启动同步开销）' : 'Chunk count K (+4 µs launch/sync per extra chunk)'}</span>` +
        `<output for="chunks-slider">K = ${m.chunks}</output>` +
        `<input id="chunks-slider" type="range" min="1" max="8" step="1" value="${m.chunks}"/></label>` +
        `<div class="preset-row">${segButtons('chunks', lang === 'zh' ? '切块预设' : 'Chunk presets', chunkPresets, m.chunks)}</div>` +
        `<p class="budget mono">T = 240 + 160/${m.chunks} + (${m.chunks}−1)×4 = <b>${num(m.makespanUs, 0)} µs</b></p>`
      : `<p class="verdict"><b class="y">${m.makespanUs} µs</b><small>${lang === 'zh' ? `隐藏 ${percent(m.hiddenShare, 1)} 跨机 All-to-All` : `Hides ${percent(m.hiddenShare, 1)} of cross-node All-to-All`}</small></p>` +
        `<p class="budget">${
          lang === 'zh'
            ? 'DualPipe 让前向微批次与反向微批次双向推进：Attention/MLP 计算直接覆盖 Dispatch/Combine，避免把单个 GEMM 切得过碎。'
            : 'DualPipe advances forward and backward microbatches in opposite directions so Attention/MLP blocks hide Dispatch/Combine without over-slicing GEMMs.'
        }</p>`;

  return (
    `<div class="calc">${leftHtml}</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '总耗时与通信暴露率' : 'Makespan & exposed comm'}</h3>` +
    barRow(lang === 'zh' ? '串行基线 (K=1)' : 'Serial baseline', 1, `${m.serialUs} µs`, '', 1) +
    barRow(lang === 'zh' ? '当前调度总耗时' : 'Current makespan', m.makespanUs / m.serialUs, `${num(m.makespanUs, 0)} µs (${num(m.speedup, 2)}×)`, 'now tc', 1) +
    barRow(lang === 'zh' ? '暴露通信占比' : 'Exposed comm %', m.exposedShare, `${num(m.exposedUs, 0)} µs (${percent(m.exposedShare, 1)})`, m.exposedShare > 0.5 ? 'now xbar' : 'now', 1) +
    `</div>`
  );
}

// ---------- Step 6: Series Synthesis — Prefill-Decode (PD) Disaggregation ----------
function pdStageHtml(v) {
  const m = pdMetrics(v.chipId, v.pdMode, v.pdSeqK, v.pdKvPrec, v.pdFabric);
  const modeOpts = [
    ['colocated', ui('pdColocated')],
    ['disagg', ui('pdDisagg')],
  ];
  const kvOpts = [
    ['fp16', 'KV: FP16 (2B)'],
    ['fp8', 'KV: FP8 (1B)'],
  ];

  // Top architecture diagram (y = 14..116)
  let archSvg = '';
  if (v.pdMode === 'colocated') {
    archSvg =
      `<rect class="pool-mix" x="36" y="16" width="648" height="96" rx="8"/>` +
      svgText(360, 42, 'zone-bold', lang === 'zh' ? `混部同卡 GPU 池（${v.chip.name} TP8）：Prefill 与 Decode 争抢同一组卡` : `Colocated GPU Pool (${v.chip.name} TP8): Prefill & Decode compete on same GPUs`, 'middle') +
      `<rect x="64" y="56" width="268" height="42" rx="5" fill="#2b5aa5"/>` +
      svgText(198, 81, 'mono', lang === 'zh' ? `新请求 Prefill (${m.seqK}K · 算力打满)` : `New Prefill (${m.seqK}K · Compute-bound)`, 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:11px;font-weight:600"') +
      svgText(360, 81, 'tag-x', lang === 'zh' ? '抢占!' : 'Stalls!', 'middle') +
      `<rect x="388" y="56" width="268" height="42" rx="5" fill="#a8540c"/>` +
      svgText(522, 81, 'mono', lang === 'zh' ? `在线 Decode 被迫停顿 (ITL 尖峰!)` : `Active Decode stalled (ITL spike!)`, 'middle').replace('class="mono"', 'class="mono" style="fill:#fff;font-size:11px;font-weight:600"');
  } else {
    const kvLbl = `${num(m.perGpuKvGB, 2)} GB/${lang === 'zh' ? '卡' : 'GPU'} × 8 (${num(m.kvGB, 2)} GB)`;
    const txLbl = `8× ${m.fabric.name[lang]} · ${num(m.kvTransferMs, 2)} ms`;
    archSvg =
      `<rect class="pool-p" x="20" y="16" width="220" height="96" rx="8"/>` +
      svgText(130, 42, 'zone-bold', lang === 'zh' ? 'Prefill 计算池 (TP8)' : 'Prefill Compute Pool (TP8)', 'middle') +
      svgText(130, 66, 'tag-w', lang === 'zh' ? 'Ch1 算力受限 · 跑满 TC' : 'Ch1 Compute-bound · Peak TC', 'middle') +
      svgText(130, 88, 'zone mono', `${lang === 'zh' ? '线性层估算' : 'Linear est.'} = ${num(m.prefillComputeMs, 1)} ms`, 'middle') +
      // Arrow in middle (x = 244..476)
      `<line class="flow-arrow" x1="248" y1="64" x2="466" y2="64"/>` +
      `<polygon points="472,64 462,58 462,70" fill="#a8540c"/>` +
      svgText(360, 48, 'tag-x', kvLbl, 'middle') +
      svgText(360, 86, 'zone mono', txLbl, 'middle') +
      `<rect class="pool-d" x="480" y="16" width="220" height="96" rx="8"/>` +
      svgText(590, 42, 'zone-bold', lang === 'zh' ? 'Decode 带宽池 (TP8)' : 'Decode Bandwidth Pool (TP8)', 'middle') +
      svgText(590, 66, 'tag-y', lang === 'zh' ? 'Ch1 HBM 带宽受限 · 零抢占' : 'Ch1 HBM-bound · Isolated', 'middle') +
      svgText(590, 88, 'tag-y', `P99 ITL = ${num(m.itlP99Ms, 1)} ms`, 'middle');
  }

  // Bottom Latency Bars (y = 136..238) with 50 ms ITL SLO marker
  const barX = 166;
  const barW = 414;
  const maxBarMs = Math.max(m.colocatedItlP99Ms, m.ttftMs, 120);
  const toW = (ms) => Math.max(ms > 0 ? 4 : 0, (ms / maxBarMs) * barW);
  const sloX = barX + (m.itlSloMs / maxBarMs) * barW;

  const latBars =
    svgText(12, 146, 'zone-bold', lang === 'zh' ? '端到端延迟拆解（Llama-3 70B TP8 · 与 Ch3 第 6 步 KV 公式一致）' : 'End-to-End Latency Breakdown (Llama-3 70B TP8 · Matches Ch3 Step 6 KV Math)') +
    // Row 1: Prefill TTFT
    svgText(12, 174, '', lang === 'zh' ? '首字延迟 (TTFT)' : 'Time to First Token') +
    `<rect x="${barX}" y="162" width="${barW}" height="16" rx="3" fill="#f1f3f5"/>` +
    `<rect x="${barX}" y="162" width="${toW(m.prefillComputeMs).toFixed(1)}" height="16" rx="3" fill="#2b5aa5"/>` +
    (m.kvTransferMs > 0
      ? `<rect x="${(barX + toW(m.prefillComputeMs)).toFixed(1)}" y="162" width="${toW(m.kvTransferMs).toFixed(1)}" height="16" rx="3" fill="#a8540c"/>`
      : '') +
    svgText(barX + barW + 14, 174, 'mono', `${num(m.ttftMs, 1)} ms`) +
    // Row 2: KV Cache Transfer
    svgText(12, 202, '', lang === 'zh' ? 'KV Cache 传输' : 'KV Cache Transfer') +
    `<rect x="${barX}" y="190" width="${barW}" height="16" rx="3" fill="#f1f3f5"/>` +
    `<rect x="${barX}" y="190" width="${toW(m.kvTransferMs).toFixed(1)}" height="16" rx="3" fill="#a8540c"/>` +
    svgText(barX + barW + 14, 202, m.kvTransferMs > 0 ? 'tag-x' : 'zone mono', `${num(m.kvTransferMs, 2)} ms`) +
    // Row 3: Decode P99 ITL
    svgText(12, 230, 'zone-bold', lang === 'zh' ? 'Decode P99 ITL' : 'Decode P99 ITL') +
    `<rect x="${barX}" y="218" width="${barW}" height="16" rx="3" fill="#f1f3f5"/>` +
    `<rect x="${barX}" y="218" width="${toW(m.itlP99Ms).toFixed(1)}" height="16" rx="3" fill="${m.sloViolated ? '#c62828' : '#467000'}"/>` +
    svgText(barX + barW + 14, 230, m.sloViolated ? 'slo-txt' : 'tag-y', `${num(m.itlP99Ms, 1)} ms`) +
    // Red 50 ms ITL SLO line
    `<line class="slo-line" x1="${sloX.toFixed(1)}" y1="156" x2="${sloX.toFixed(1)}" y2="244"/>` +
    svgText(Math.min(sloX + 4, barX + barW - 72), 252, 'slo-txt', `SLO ${m.itlSloMs} ms`);

  const svg =
    `<svg class="ch4-svg pd-stage-box" viewBox="0 0 720 260" role="img" aria-label="${lang === 'zh' ? 'PD 分离推理架构图' : 'PD Disaggregation'}">${archSvg}${latBars}</svg>`;

  // 4-Chapter Full-Series Synthesis Strip
  const synthCards = [
    {
      t: lang === 'zh' ? 'Ch1 · 屋顶线' : 'Ch1 · Roofline',
      d: lang === 'zh' ? 'Prefill 算力受限、Decode 带宽受限——PD 分离的物理根因' : 'Prefill is compute-bound, Decode is HBM-bound—why split P & D',
      now: false,
    },
    {
      t: lang === 'zh' ? 'Ch2 · SM 与 Warp' : 'Ch2 · SM & Warps',
      d: lang === 'zh' ? 'Tensor Core、寄存器悬崖与融合——压榨每个池子的单卡效率' : 'Tensor Cores, occupancy & fusion—saturate each pool per GPU',
      now: false,
    },
    {
      t: lang === 'zh' ? 'Ch3 · 量化与 KV' : 'Ch3 · Quant & KV',
      d: lang === 'zh' ? 'FP8/NVFP4 提算力，FP8 KV 直接把跨池 KV 传输耗时砍半' : 'FP8/NVFP4 boosts FLOPS; FP8 KV halves cross-pool KV transfer',
      now: false,
    },
    {
      t: lang === 'zh' ? 'Ch4 · 多卡与 PD' : 'Ch4 · Comm & PD',
      d: lang === 'zh' ? 'NVLink/NVL72、SHARP、DualPipe 与 PD 分离收束现代推理栈' : 'NVLink/NVL72, SHARP, DualPipe & PD complete the serving stack',
      now: true,
    },
  ];
  const synthHtml =
    `<div class="synth-strip">` +
    synthCards.map((c) => `<div class="synth-card ${c.now ? 'now' : ''}"><b>${c.t}</b><span>${c.d}</span></div>`).join('') +
    `</div>`;

  const nvlSpec = CH4_CHIP_SPECS[v.chipId];
  const nvlBtnLbl = `${nvlSpec.nvlinkGen} (${nvlSpec.domainName} · ${num(nvlSpec.nvlinkUnidirGBs)} GB/s)`;

  return (
    `<div class="ch4-card">` +
    `<div class="ch4-head">` +
    `<span class="ch4-title">${lang === 'zh' ? '全站收束：混部同卡 vs PD 分离推理架构' : 'Series Synthesis: Colocated vs PD Disaggregated Serving'}</span>` +
    segButtons('pdmode', lang === 'zh' ? '部署模式' : 'Serving mode', modeOpts, v.pdMode) +
    `</div>` +
    `<div class="coll-controls">` +
    segButtons('pdseq', lang === 'zh' ? '上下文长度' : 'Context length', [['4', '4K'], ['16', '16K'], ['32', '32K'], ['64', '64K']], v.pdSeqK) +
    segButtons('pdkv', lang === 'zh' ? 'KV 精度' : 'KV precision', kvOpts, v.pdKvPrec) +
    segButtons(
      'pdfab',
      lang === 'zh' ? 'KV 传输互连' : 'KV transfer fabric',
      [
        ['ib_ndr', '8× IB NDR (50 GB/s)'],
        ['ib_xdr', '8× IB XDR (100 GB/s)'],
        ['nvlink', nvlBtnLbl],
      ],
      m.fabricId,
    ) +
    `</div>` +
    svg +
    synthHtml +
    `</div>`
  );
}

function pdInspectorHtml(v) {
  const m = pdMetrics(v.chipId, v.pdMode, v.pdSeqK, v.pdKvPrec, v.pdFabric);
  const sloBadge = `<span class="pill-badge ${m.sloViolated ? 'warn' : ''}">${m.sloViolated ? ui('sloFail') : ui('sloPass')}</span>`;
  const colocatedDesc = m.sloViolated
    ? lang === 'zh'
      ? `混部同卡虽省了跨池 KV 搬运（0 ms），但 1 条 ${m.seqK}K Prefill 会把在线 Decode 从 ${num(m.baseItlMs, 1)} ms 顶到 <b>${num(m.itlP99Ms, 1)} ms</b>（超过 ${m.itlSloMs} ms SLO；即使启用分块 Prefill 仍有尾延迟抖动）。`
      : `Colocated avoids KV transfer (0 ms), but a single ${m.seqK}K Prefill spikes active Decode from ${num(m.baseItlMs, 1)} ms to <b>${num(m.itlP99Ms, 1)} ms</b> (breaching the ${m.itlSloMs} ms SLO).`
    : lang === 'zh'
      ? `混部同卡在短上下文 ${m.seqK}K 下暂未击穿 ${m.itlSloMs} ms SLO，但并发 Prefill 仍把 Decode 延迟从 ${num(m.baseItlMs, 1)} ms 拉高到 <b>${num(m.itlP99Ms, 1)} ms</b>——切到 32K/64K 即可看到 SLO 击穿！`
      : `At short ${m.seqK}K context, Colocated stays under the ${m.itlSloMs} ms SLO, but concurrent Prefill still spikes Decode from ${num(m.baseItlMs, 1)} ms to <b>${num(m.itlP99Ms, 1)} ms</b>—raise context to 32K/64K to breach SLO!`;

  const disaggDesc =
    lang === 'zh'
      ? `TP8 下每卡并行经独立链路发 1/8 分片（${num(m.perGpuKvGB, 2)} GB ÷ ${num(m.fabric.unidirGBs)} GB/s = <b>${num(m.kvTransferMs, 2)} ms</b>；8 路合计 ${num(m.aggUnidirGBs)} GB/s；FP16: ${num(m.fp16TransferMs, 2)} ms → FP8: ${num(m.fp8TransferMs, 2)} ms）。`
      : `Each TP8 GPU ships its 1/8 shard in parallel (${num(m.perGpuKvGB, 2)} GB ÷ ${num(m.fabric.unidirGBs)} GB/s = <b>${num(m.kvTransferMs, 2)} ms</b>; ${num(m.aggUnidirGBs)} GB/s across 8 rails; FP16: ${num(m.fp16TransferMs, 2)} ms → FP8: ${num(m.fp8TransferMs, 2)} ms).`;

  return (
    `<div class="calc">` +
    `<div class="formula-row"><p class="verdict"><b class="${m.sloViolated ? 'x' : 'y'}">${num(m.itlP99Ms, 1)} ms</b><small>P99 ITL</small></p>${sloBadge}</div>` +
    `<p class="budget mono">KV = ${num(m.kvGB, 2)} GB (${num(m.perGpuKvGB, 2)} GB/GPU × 8) · ${num(m.aggUnidirGBs)} GB/s</p>` +
    `<p class="budget">${v.pdMode === 'colocated' ? colocatedDesc : disaggDesc}</p>` +
    `</div>` +
    `<div class="bars">` +
    `<h3>${lang === 'zh' ? '关键指标对比' : 'Key serving metrics'}</h3>` +
    barRow(lang === 'zh' ? 'Prefill 计算耗时' : 'Prefill compute', m.prefillComputeMs / Math.max(m.colocatedItlP99Ms, 100), `${num(m.prefillComputeMs, 1)} ms`, 'now', 1) +
    barRow(lang === 'zh' ? '跨池 KV 传输耗时' : 'KV transfer time', m.kvTransferMs / Math.max(m.colocatedItlP99Ms, 100), `${num(m.kvTransferMs, 2)} ms`, m.kvTransferMs > 0 ? 'now xbar' : '', 1) +
    barRow('Decode P99 ITL', m.itlP99Ms / Math.max(m.colocatedItlP99Ms, 100), `${num(m.itlP99Ms, 1)} ms`, m.sloViolated ? 'now xbar' : 'now tc', 1) +
    `</div>`
  );
}

// ---------- Dispatchers ----------
function stageHtml(v) {
  switch (v.step.id) {
    case 'ladder':
      return ladderStageHtml(v);
    case 'collectives':
      return collectivesStageHtml(v);
    case 'parallel':
      return parallelStageHtml(v);
    case 'smcontention':
      return smContentionStageHtml(v);
    case 'overlap':
      return overlapStageHtml(v);
    case 'pd':
      return pdStageHtml(v);
    default:
      return '';
  }
}

function inspectorHtml(v) {
  switch (v.step.id) {
    case 'ladder':
      return ladderInspectorHtml(v);
    case 'collectives':
      return collectivesInspectorHtml(v);
    case 'parallel':
      return parallelInspectorHtml(v);
    case 'smcontention':
      return smContentionInspectorHtml(v);
    case 'overlap':
      return overlapInspectorHtml(v);
    case 'pd':
      return pdInspectorHtml(v);
    default:
      return '';
  }
}

// ---------- Real-Scale Anchor Strip ----------
function anchorHtml(v) {
  const cols = CH4_ANCHORS[v.step.id];
  const peaks = cols.map((col) => Math.max(...CHIP_IDS.map((c) => col.value(c) ?? 0)));
  const rows = CHIP_IDS.map((chipId) => {
    const chip = CHIPS[chipId];
    const mine = chipId === v.chipId;
    const cells = cols.map((col, i) => {
      const value = col.value(chipId);
      if (value === null) {
        return `<td class="missing">${ui('undisclosed')}</td>`;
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
    `<p class="note">${pick(CH4_ANCHOR_NOTES[v.step.id])}</p>`
  );
}

// ---------- Reference Drawers ----------
const CH4_TERMS = [
  ['Scale-Up vs Scale-Out', 'Scale-Up 是单机/整机柜内由 NVLink + NVSwitch 组成的高速全互联域（NVL8 / NVL72）；Scale-Out 是跨机柜由 InfiniBand / RoCE 网卡组成的集群网络。', 'Scale-Up is the high-speed intra-node/rack NVLink + NVSwitch fabric (NVL8 / NVL72); Scale-Out is the cross-node InfiniBand / RoCE network.'],
  ['Unidir vs Bidir BW', '官方标称的 NVLink 900 / 1,800 / 3,600 GB/s 是发送 + 接收双向合计带宽；单向发送一个张量耗时必须用一半的单向带宽（450 / 900 / 1,800 GB/s）计算。', 'Spec-sheet NVLink numbers (900 / 1,800 / 3,600 GB/s) sum TX + RX bidirectionally; one-way tensor transfer uses half (450 / 900 / 1,800 GB/s).'],
  ['NVSwitch SHARP', '交换机硅片内置的网内规约（In-Network Reduction）硬件：每卡只需发 1.0 S 上行并收 1.0 S 组播，在 NVL72 下比 Ring 节省近 50% 链路流量。', 'In-network reduction inside NVSwitch silicon: each GPU sends 1.0 S up and receives 1.0 S multicast back—cutting wire traffic nearly 50% vs Ring at NVL72.'],
  ['1F1B Bubble', '流水线并行（PP）中冷启动与收尾产生的空闲气泡，占比 (p−1)/(m+p−1)，需增大微批次数 m 或改用双向 DualPipe 压缩。', 'Idle warmup/cooldown fraction in Pipeline Parallelism: (p−1)/(m+p−1), reduced by raising microbatches m or using bidirectional DualPipe.'],
  ['IBGDA', 'InfiniBand GPUDirect Async：让 GPU Warp 直接写网卡门铃寄存器发起 RDMA，绕过 CPU 代理线程，显著降低 MoE Decode All-to-All 尾延迟。', 'InfiniBand GPUDirect Async: lets GPU warps ring NIC doorbells directly without a CPU proxy, slashing MoE Decode All-to-All tail latency.'],
  ['DualPipe', 'DeepSeek-V3 提出的双向流水线重叠调度，同时推进前向与反向微批次，用 Attention/MLP 计算几乎完全掩盖跨机 MoE All-to-All 通信。', 'DeepSeek-V3’s bidirectional pipeline schedule overlapping forward & backward Attention/MLP compute against cross-node MoE All-to-All.'],
  ['PD Disaggregation', '把算力受限的 Prefill 与 HBM 带宽受限的 Decode 拆到独立 GPU 池，通过高速 RDMA 或 NVLink 传递（最好是 FP8 量化的）KV Cache，消除 ITL 尖峰。', 'Separating compute-bound Prefill and HBM-bound Decode onto dedicated GPU pools, shipping (ideally FP8) KV Cache over RDMA or NVLink to eliminate ITL spikes.'],
];

const CH4_CHEAT = [
  [{ zh: '并行 / 架构维度', en: 'Dimension' }, { zh: '优先互连域', en: 'Preferred Fabric' }, { zh: '关键工程解法', en: 'Key Engineering Lever' }],
  [{ zh: 'TP（张量并行）', en: 'Tensor Parallelism (TP)' }, { zh: '必须留在 NVLink Scale-Up 域内', en: 'Must stay inside NVLink Scale-Up' }, { zh: '每层 2 次同步 All-Reduce；用 SHARP + 分块重叠', en: '2 blocking All-Reduces/layer; use SHARP + chunked overlap' }],
  [{ zh: 'PP（流水线并行）', en: 'Pipeline Parallelism (PP)' }, { zh: '跨机 IB NDR / XDR 均可', en: 'Cross-node IB NDR / XDR' }, { zh: '提高微批次数 m 或采用 DualPipe 压扁气泡', en: 'Increase microbatches m or use DualPipe to cut bubbles' }],
  [{ zh: 'EP（MoE 专家并行）', en: 'Expert Parallelism (EP)' }, { zh: '优先 NVL72；跨机配 IBGDA', en: 'NVL72 preferred; IBGDA across nodes' }, { zh: '严格负载均衡防热点倾斜 + DeepEP 异步重叠', en: 'Load balancing against hot experts + DeepEP overlap' }],
  [{ zh: 'PD 分离在线推理', en: 'PD Disaggregated Serving' }, { zh: 'IB XDR 或 NVL72 域内直传', en: 'IB XDR or intra-rack NVL72' }, { zh: '搭配 Ch3 FP8 KV Cache 传输耗时再砍半，稳守 ITL SLO', en: 'Pair with Ch3 FP8 KV Cache to halve TX time and protect ITL SLO' }],
];

function fabricsDrawer() {
  const rows = INTERCONNECT_LINKS.map((l) => {
    const t16 = (16 / l.unidirGBs) * 1000;
    return `<tr><th scope="row">${l.short[lang]}</th><td>${num(l.unidirGBs)} GB/s</td><td>${num(l.bidirGBs)} GB/s</td><td>${num(t16, 1)} µs</td><td>${l.domain[lang]}</td></tr>`;
  }).join('');
  return (
    `<div class="scroll"><table><thead><tr>` +
    `<th>${lang === 'zh' ? '互连' : 'Link'}</th><th>${ui('unidirShort')}</th><th>${ui('bidirShort')}</th>` +
    `<th>${lang === 'zh' ? '16 MB 单向耗时' : '16 MB One-Way'}</th><th>${lang === 'zh' ? '互联域' : 'Domain'}</th>` +
    `</tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p>${lang === 'zh' ? '注：Rubin 配套 NIC、SHARP 具体代际与 IBGDA 微架构细节未公开。' : 'Note: Rubin NIC, SHARP generation, and IBGDA microarchitectural details are undisclosed.'}</p>`
  );
}

function termsDrawer() {
  return `<dl>${CH4_TERMS.map(([t, zh, en]) => `<dt>${t}</dt><dd>${pick({ zh, en })}</dd>`).join('')}</dl>`;
}

function cheatsheetDrawer() {
  const [h, ...body] = CH4_CHEAT;
  const thead = `<tr>${h.map((c) => `<th scope="col">${pick(c)}</th>`).join('')}</tr>`;
  const tbody = body
    .map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th scope="row">${pick(c)}</th>` : `<td>${pick(c)}</td>`)).join('')}</tr>`)
    .join('');
  return `<div class="scroll"><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></div>`;
}

const CH4_DRAWERS = {
  fabrics: fabricsDrawer,
  terms: termsDrawer,
  cheatsheet: cheatsheetDrawer,
};

function drawerHtml(name, chipId) {
  return (
    `<header><h2 id="drawer-title">${ui(name)}</h2>` +
    `<button type="button" data-close>${ui('close')}</button></header>` +
    `<div class="drawer-body ${name}">${CH4_DRAWERS[name](chipId)}</div>`
  );
}
