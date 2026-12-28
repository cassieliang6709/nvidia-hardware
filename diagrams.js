/* Inline SVG datapath strip, 8 step-specific micro-canvases, clickable 4x4 matrix workbench,
   visceral cycle comparison bar, and interactive Log-Log Roofline chart. */
window.NV_DIAGRAMS = (() => {
  const D = window.NV_DATA;

  function bi(obj, lang) {
    if (obj == null) return '';
    if (typeof obj === 'string' || typeof obj === 'number') return String(obj);
    return obj[lang] ?? obj.zh ?? '';
  }

  // 1. Always-visible Interactive GPU Hardware Datapath Strip (syncs bidirectionally with Code & Steps)
  function renderDatapath(state) {
    const { lang, step, chip, hoverHw } = state;
    const chipSpec = D.CHIPS[chip];
    const blocks = [
      { id: 'hbm', step: 0, label: 'HBM', sub: chipSpec.hbmBwLabel, x: 8, w: 102 },
      { id: 'l2', step: 1, label: 'L2 Cache', sub: chip === 'h100' ? '50 MB' : (lang === 'zh' ? '统一大 L2' : 'Unified L2'), x: 130, w: 102 },
      { id: 'smem', step: 2, label: 'SMEM · TMA', sub: chip === 'rubin' ? 'TMA (TBD)' : '228 KB/SM', x: 252, w: 112 },
      { id: 'rf', step: 3, label: chip === 'h100' ? 'Register File' : 'RF + TMEM', sub: '1 cyc', x: 384, w: 112 },
      { id: 'tc', step: 4, label: 'Tensor Core', sub: chipSpec.tcGen.split(' ')[0], x: 516, w: 114 },
      { id: 'wb', step: 5, label: lang === 'zh' ? '写回 / 缩放' : 'Writeback', sub: 'FP32 → Out', x: 650, w: 102 },
    ];
    const activeBlock = window.NV_STORY[step].hwBlock;

    const arrows = [110, 232, 364, 496, 630].map((ax, idx) => {
      const lit = step >= idx + 1 && step <= 5;
      return `<path d="M${ax + 2} 28 H${ax + 16} M${ax + 12} 24 L${ax + 17} 28 L${ax + 12} 32" fill="none" stroke="${lit ? '#1a73e8' : '#bdc1c6'}" stroke-width="${lit ? 2 : 1.4}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }).join('');

    const nodes = blocks.map((b) => {
      const isAct = activeBlock === b.id || (step === 6 && (b.id === 'hbm' || b.id === 'tc')) || (step === 7 && b.id === 'wb');
      const isCodeHl = hoverHw === b.id;
      const cls = ['dp-node', isAct ? 'active' : '', isCodeHl ? 'code-hl' : ''].filter(Boolean).join(' ');
      const cx = b.x + b.w / 2;
      return `
        <g class="${cls}" data-hw-block="${b.id}" data-step-jump="${b.step}" role="button" tabindex="0" aria-label="${b.label}">
          <rect x="${b.x}" y="6" width="${b.w}" height="44" rx="5" fill="#ffffff" stroke="#dadce0" stroke-width="1.2"/>
          <text x="${cx}" y="25" text-anchor="middle" font-size="11.5" font-weight="600" font-family="var(--mono)" fill="#202124">${b.label}</text>
          <text x="${cx}" y="40" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="${isAct ? '#d2e3fc' : '#80868b'}">${b.sub}</text>
        </g>`;
    }).join('');

    return `
      <svg class="datapath-svg" viewBox="0 0 760 56" role="group" aria-label="GPU Hardware Datapath">
        ${arrows}
        ${nodes}
      </svg>`;
  }

  // Reusable Clickable Matrix + Cell Arithmetic + Visceral Cycle Ratio Inspector
  function renderMatrixWorkbench(state, opts = {}) {
    const { lang, scenario, chip, selRow, selCol, precision, sparse24 } = state;
    const useSparse = opts.allowSparse ? sparse24 : false;
    const X = D.getActiveX(scenario);
    const W = D.getEffectiveW(useSparse);
    const Y = D.computeY(scenario, useSparse);
    const r = Math.min(selRow, X.length - 1);
    const c = Math.min(selCol, 3);
    const tokLabels = lang === 'zh' ? D.TOKENS_ZH : D.TOKENS_EN;
    const rowTok = scenario === 'decode' ? tokLabels[3] : tokLabels[r];

    const xCells = X.map((row, ri) =>
      row.map((v, k) => {
        const hl = ri === r ? ' row-hl' : '';
        return `<div class="cell${hl}" title="x[${ri},${k}]=${v}">${v}</div>`;
      }).join('')
    ).join('');

    const wCells = D.W_DENSE.map((row, k) =>
      row.map((v, j) => {
        const pruned = useSparse && !D.SPARSE_KEEP[j][k];
        const hl = j === c && !pruned ? ' col-hl' : '';
        const pCls = pruned ? ' pruned' : '';
        return `<div class="cell${hl}${pCls}" title="W[${k},${j}]=${pruned ? '0 (pruned)' : v}">${pruned ? '0' : v}</div>`;
      }).join('')
    ).join('');

    const yCells = Y.map((row, ri) =>
      row.map((v, j) => {
        const sel = ri === r && j === c ? ' sel' : '';
        return `<button type="button" class="cell clickable${sel}" data-cell-r="${ri}" data-cell-c="${j}" aria-label="Y[${ri},${j}] = ${v}">${v}</button>`;
      }).join('')
    ).join('');

    const breakdown = D.getDotBreakdown(scenario, r, c, useSparse);
    const termHtml = breakdown.terms.map((t) => {
      if (!t.kept) {
        return `<span class="term-pruned">(${t.x}×0)</span>`;
      }
      return `(<span class="term-x">${t.x}</span>×<span class="term-w">${t.wEff}</span>)`;
    }).join(' + ');

    const productsHtml = breakdown.terms
      .filter((t) => t.kept)
      .map((t) => (t.prod < 0 ? `(${t.prod})` : String(t.prod)))
      .join(' + ');

    // Visceral Memory-Fetch vs Compute Cycle comparison
    const chipSpec = D.CHIPS[chip];
    const reuse = scenario === 'decode' ? 1 : 4;
    const hbmCyc = chipSpec.cycles.hbm;
    const effMemCyc = Math.round(hbmCyc / reuse);
    const computeCyc = useSparse ? 0.5 : chipSpec.cycles.mma;
    const maxCyc = hbmCyc;
    const memPct = Math.max(4, Math.min(100, (effMemCyc / maxCyc) * 100));
    const compPct = Math.max(1.2, Math.min(100, (computeCyc / maxCyc) * 100));
    const ratio = Math.round(effMemCyc / computeCyc);

    const verdictZh = scenario === 'decode'
      ? `<strong>Memory-Bound（带宽卡死）</strong>：取这列权重花约 <strong>${hbmCyc} 周期</strong>，Tensor Core 算完仅需 <strong>${computeCyc} 周期</strong>（相差 ~${ratio}×）——算力单元 99%+ 时间在等显存！`
      : `<strong>权重复用 4×</strong>：同一份 4×4 权重搬一次供 4 个 token 共享，均摊访存降为 ~${effMemCyc} 周期/词；真实 Prefill（M=512）均摊不到 1 周期，彻底喂饱 Tensor Core！`;
    const verdictEn = scenario === 'decode'
      ? `<strong>Memory-Bound</strong>: Fetching this weight column from HBM takes ~<strong>${hbmCyc} cycles</strong> while Tensor Core finishes the dot product in <strong>${computeCyc} cycle${computeCyc === 1 ? '' : 's'}</strong> (~${ratio}× gap)—compute sits idle >99% of the time!`
      : `<strong>4× Weight Reuse</strong>: One HBM fetch of W serves all 4 tokens (~${effMemCyc} amortized cyc/token); at real Prefill length (M=512), amortized fetch drops below 1 cycle and saturates Tensor Cores!`;

    const precLabel = D.PRECISION_META[precision].label;
    const shapeX = scenario === 'decode' ? '1×4' : '4×4';
    const shapeY = scenario === 'decode' ? '1×4' : '4×4';

    return `
      <div class="matmul-row" data-look-target="${opts.lookTarget || 'tc-output-matrix'}">
        <div class="mat-card">
          <div class="mat-label">${scenario === 'decode' ? 'x' : 'X'} <span class="mat-sub">(${shapeX})</span></div>
          <div class="matrix" style="--cols:4">${xCells}</div>
        </div>
        <div class="mat-op">×</div>
        <div class="mat-card">
          <div class="mat-label">W <span class="mat-sub">(4×4${useSparse ? ' · 2:4' : ''})</span></div>
          <div class="matrix" style="--cols:4">${wCells}</div>
        </div>
        <div class="mat-op">=</div>
        <div class="mat-card">
          <div class="mat-label">Y <span class="mat-sub">(${shapeY} · ${lang === 'zh' ? '可点击' : 'click'})</span></div>
          <div class="matrix" style="--cols:4">${yCells}</div>
        </div>
      </div>

      <div class="inspector-card">
        <div class="inspector-head">
          <span class="inspector-title">Y[${r}, ${c}] · ${lang === 'zh' ? `词「${rowTok}」第 ${c + 1} 维` : `Token "${rowTok}", dim ${c}`} (${precLabel}${useSparse ? ' · 2:4' : ''})</span>
          <span class="inspector-tip">${D.UI[lang].clickCellHint}</span>
        </div>
        <div class="arith-line">
          Y[${r},${c}] = ${termHtml} = ${productsHtml} = <span class="term-res">${breakdown.total}</span>
        </div>
        <div class="cycle-compare">
          <div class="cycle-row">
            <span class="cycle-label">${lang === 'zh' ? (scenario === 'decode' ? 'HBM 搬运权重' : '均摊 HBM 搬运') : (scenario === 'decode' ? 'HBM Weight Fetch' : 'Amortized HBM Fetch')}</span>
            <div class="cycle-track"><div class="cycle-fill mem" style="width:${memPct.toFixed(1)}%"></div></div>
            <span class="cycle-val">~${effMemCyc} cyc</span>
          </div>
          <div class="cycle-row">
            <span class="cycle-label">${lang === 'zh' ? 'Tensor Core 乘加' : 'Tensor Core MMA'}</span>
            <div class="cycle-track"><div class="cycle-fill compute" style="width:${compPct.toFixed(1)}%"></div></div>
            <span class="cycle-val">${computeCyc} cyc</span>
          </div>
          <p class="cycle-verdict">${lang === 'zh' ? verdictZh : verdictEn}</p>
        </div>
      </div>`;
  }

  // Step 1: HBM Global Memory SVG + Matrix Workbench
  function renderStepHbm(state) {
    const { lang, scenario, chip, precision } = state;
    const spec = D.CHIPS[chip];
    const bpe = D.PRECISION_META[precision].bytes;
    const wBytes = Math.round(16 * bpe);
    const xCount = scenario === 'decode' ? 4 : 16;
    const xBytes = Math.round(xCount * bpe);
    const reuse = scenario === 'decode' ? '1×' : '4×';
    const stacks = chip === 'h100' ? 5 : 8;
    const busW = chip === 'h100' ? 4 : chip === 'b200' ? 6.5 : 9.5;

    const stackRects = Array.from({ length: stacks }, (_, i) => {
      const y = 26 + i * (112 / stacks);
      const h = Math.max(9, (112 / stacks) - 4);
      return `<rect x="24" y="${y.toFixed(1)}" width="128" height="${h.toFixed(1)}" rx="2.5" fill="#fef7e0" stroke="#e37400" stroke-width="1"/>`;
    }).join('');

    const svg = `
      <div class="micro-svg-wrap" data-look-target="hbm-bus">
        <svg viewBox="0 0 720 162" role="img" aria-label="HBM to GPU Compute Die">
          <rect x="14" y="10" width="148" height="142" rx="6" fill="#fff" stroke="#dadce0"/>
          <text x="88" y="22" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--mono)" fill="#b06000">${spec.hbmCap}</text>
          ${stackRects}
          <text x="88" y="147" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="#5f6368">${stacks} DRAM Stacks</text>

          <g>
            <line x1="168" y1="74" x2="434" y2="74" stroke="#d93025" stroke-width="${busW}" stroke-dasharray="10 5" stroke-linecap="round"/>
            <polygon points="434,66 448,74 434,82" fill="#d93025"/>
            <rect x="206" y="24" width="194" height="36" rx="4" fill="#fce8e6" stroke="#f6aea9"/>
            <text x="303" y="40" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#c5221f">${spec.hbmBwLabel} · ~${spec.cycles.hbm} cyc</text>
            <text x="303" y="54" text-anchor="middle" font-size="10" font-family="var(--sans)" fill="#5f6368">${lang === 'zh' ? `搬 W (${wBytes}B) + X (${xBytes}B)` : `Haul W (${wBytes}B) + X (${xBytes}B)`}</text>

            <rect x="206" y="92" width="194" height="44" rx="4" fill="${scenario === 'decode' ? '#fef7e0' : '#e6f4ea'}" stroke="${scenario === 'decode' ? '#f6d58b' : '#a8dab5'}"/>
            <text x="303" y="110" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="${scenario === 'decode' ? '#b06000' : '#137333'}">${lang === 'zh' ? `权重复用率: ${reuse}` : `Weight Reuse: ${reuse}`}</text>
            <text x="303" y="126" text-anchor="middle" font-size="10" font-family="var(--sans)" fill="#5f6368">${scenario === 'decode' ? (lang === 'zh' ? '16 个权重只算 1 个词' : '16 weights for 1 token') : (lang === 'zh' ? '16 个权重共享给 4 个词' : '16 weights shared by 4 tokens')}</text>
          </g>

          <rect x="454" y="10" width="252" height="142" rx="6" fill="#f8f9fa" stroke="#202124" stroke-width="1.3"/>
          <text x="580" y="30" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="#202124">${spec.name}</text>
          <text x="580" y="47" text-anchor="middle" font-size="10.5" font-family="var(--mono)" fill="#5f6368">${spec.sms} SMs · ${spec.arch}</text>
          <rect x="476" y="62" width="208" height="34" rx="4" fill="#e8f0fe" stroke="#aecbfa"/>
          <text x="580" y="83" text-anchor="middle" font-size="11" font-weight="600" font-family="var(--mono)" fill="#1a73e8">${lang === 'zh' ? '片上 L2 → SMEM → Tensor Core' : 'On-Die L2 → SMEM → Tensor Core'}</text>
          <text x="580" y="122" text-anchor="middle" font-size="10.5" font-family="var(--sans)" fill="#5f6368">${lang === 'zh' ? '算力在片内，权重在片外' : 'Compute is on-die; weights live off-die'}</text>
          <text x="580" y="138" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="#80868b">${lang === 'zh' ? `HBM 延迟 ≈ ${spec.cycles.hbm}× 计算周期` : `HBM latency ≈ ${spec.cycles.hbm}× compute cycle`}</text>
        </svg>
      </div>`;

    return `<div class="visual-shell">${svg}${renderMatrixWorkbench(state, { lookTarget: 'hbm-matrix' })}</div>`;
  }

  // Step 2: Shared L2 Cache Hit/Miss Simulator
  function renderStepL2(state) {
    const { lang, scenario, chip } = state;
    const spec = D.CHIPS[chip];
    const isPrefill = scenario === 'prefill';
    const hitRate = isPrefill ? '75% (3/4 tokens)' : '0% (Cold Miss)';

    const linesSvg = [0, 1, 2, 3].map((row) => {
      const y = 38 + row * 28;
      const vals = D.W_DENSE[row].map((v) => String(v).padStart(2, ' ')).join('  ');
      const statusColor = isPrefill ? '#137333' : '#b06000';
      const statusBg = isPrefill ? '#e6f4ea' : '#fef7e0';
      const statusTxt = isPrefill
        ? (lang === 'zh' ? 'T0 Miss → T1–T3 L2 命中 (~180 cyc)' : 'T0 Miss → T1–T3 L2 Hit (~180 cyc)')
        : (lang === 'zh' ? '冷未命中 → 回源 HBM (~400 cyc)' : 'Cold Miss → Fetch HBM (~400 cyc)');
      return `
        <g>
          <rect x="20" y="${y}" width="210" height="22" rx="3" fill="#fff" stroke="#dadce0"/>
          <text x="30" y="${y + 15}" font-size="10.5" font-family="var(--mono)" fill="#5f6368">Line ${row} (128B):</text>
          <text x="128" y="${y + 15}" font-size="11" font-weight="600" font-family="var(--mono)" fill="#202124">[${vals}]</text>
          <rect x="242" y="${y}" width="268" height="22" rx="3" fill="${statusBg}" stroke="${statusColor}" stroke-opacity="0.35"/>
          <text x="376" y="${y + 15}" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--sans)" fill="${statusColor}">${statusTxt}</text>
        </g>`;
    }).join('');

    const svg = `
      <div class="micro-svg-wrap" data-look-target="l2-grid">
        <svg viewBox="0 0 720 162" role="img" aria-label="Shared L2 Cache Hit and Miss Grid">
          <text x="20" y="22" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#202124">${lang === 'zh' ? '共享 L2 Cache 缓存行视图' : 'Shared L2 Cache-Line View'} · ${bi(spec.l2Label, lang)}</text>
          ${linesSvg}
          <rect x="528" y="36" width="174" height="108" rx="6" fill="#f8f9fa" stroke="#dadce0"/>
          <text x="615" y="60" text-anchor="middle" font-size="11" font-weight="600" font-family="var(--sans)" fill="#5f6368">${lang === 'zh' ? '本轮 L2 命中率' : 'L2 Hit Rate'}</text>
          <text x="615" y="88" text-anchor="middle" font-size="18" font-weight="700" font-family="var(--mono)" fill="${isPrefill ? '#137333' : '#b06000'}">${isPrefill ? '75%' : '0%'}</text>
          <text x="615" y="108" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="#5f6368">${hitRate}</text>
          <text x="615" y="128" text-anchor="middle" font-size="10" font-family="var(--sans)" fill="#80868b">HBM ${spec.cycles.hbm}c vs L2 ${spec.cycles.l2}c</text>
        </svg>
      </div>`;

    return `<div class="visual-shell">${svg}${renderMatrixWorkbench(state, { lookTarget: 'l2-matrix' })}</div>`;
  }

  // Step 3: Shared Memory & TMA Async Bypass SVG
  function renderStepSmem(state) {
    const { lang, scenario, chip } = state;
    const spec = D.CHIPS[chip];
    const svg = `
      <div class="micro-svg-wrap" data-look-target="tma-pipe">
        <svg viewBox="0 0 720 170" role="img" aria-label="TMA Async Copy and Double-Buffered Shared Memory">
          <rect x="14" y="22" width="122" height="126" rx="6" fill="#fef7e0" stroke="#e37400"/>
          <text x="75" y="74" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="#b06000">HBM / L2</text>
          <text x="75" y="92" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="#5f6368">W tile (4×4)</text>
          <text x="75" y="110" text-anchor="middle" font-size="9.5" font-family="var(--sans)" fill="#80868b">${lang === 'zh' ? '单线程发 1 条描述符' : '1-thread descriptor'}</text>

          <!-- TMA Direct Bypass Arrow -->
          <rect x="158" y="34" width="144" height="44" rx="5" fill="#e6f4ea" stroke="#137333" stroke-width="1.5"/>
          <text x="230" y="54" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#137333">TMA HW Engine</text>
          <text x="230" y="70" text-anchor="middle" font-size="9.5" font-family="var(--sans)" fill="#137333">${lang === 'zh' ? '绕过寄存器 · 异步直写' : 'Bypasses RF · Async'}</text>
          <path d="M136 56 H154 M302 56 H326" stroke="#137333" stroke-width="2.2" marker-end="none"/>
          <polygon points="326,50 336,56 326,62" fill="#137333"/>

          <!-- Old Path crossed out -->
          <rect x="158" y="102" width="144" height="36" rx="4" fill="#f8f9fa" stroke="#dadce0" stroke-dasharray="4 3"/>
          <text x="230" y="124" text-anchor="middle" font-size="10" font-family="var(--sans)" fill="#80868b" text-decoration="line-through">${lang === 'zh' ? '旧架构：经寄存器中转' : 'Legacy: via Register File'}</text>

          <!-- Shared Memory Double Buffer -->
          <rect x="340" y="14" width="218" height="142" rx="6" fill="#e8f0fe" stroke="#1a73e8" stroke-width="1.4"/>
          <text x="449" y="32" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#1a73e8">Shared Memory (~${spec.cycles.smem} cyc)</text>
          <text x="449" y="46" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="#5f6368">32 Banks · ${chip === 'rubin' ? 'TBD (Rubin)' : '≤ 228 KB / SM'}</text>

          <rect x="354" y="56" width="190" height="40" rx="4" fill="#ffffff" stroke="#1a73e8"/>
          <text x="449" y="73" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--mono)" fill="#202124">Stage 0 · ${lang === 'zh' ? '正在喂 Tensor Core' : 'Feeding Tensor Core'}</text>
          <text x="449" y="88" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="#5f6368">x_tile (${scenario === 'decode' ? '1×4' : '4×4'}) + w_tile (4×4)</text>

          <rect x="354" y="104" width="190" height="40" rx="4" fill="#f1f3f4" stroke="#9aa0a6" stroke-dasharray="4 2"/>
          <text x="449" y="121" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--mono)" fill="#5f6368">Stage 1 · ${lang === 'zh' ? 'TMA 后台预取下一块' : 'TMA Prefetching Next'}</text>
          <text x="449" y="136" text-anchor="middle" font-size="9.5" font-family="var(--sans)" fill="#80868b">${lang === 'zh' ? '双缓冲：搬运藏在计算后面' : 'Double buffer hides latency'}</text>

          <!-- Arrow to Sub-core -->
          <path d="M558 76 H584" stroke="#202124" stroke-width="2"/>
          <polygon points="584,70 594,76 584,82" fill="#202124"/>
          <rect x="598" y="42" width="108" height="84" rx="6" fill="#202124"/>
          <text x="652" y="76" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--mono)" fill="#fff">SM Sub-core</text>
          <text x="652" y="95" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="#bdc1c6">RF → MMA</text>
          <text x="652" y="112" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="#81c995">1 cycle</text>
        </svg>
      </div>`;

    return `<div class="visual-shell">${svg}${renderMatrixWorkbench(state, { lookTarget: 'smem-matrix' })}</div>`;
  }

  // Step 4: Register File & Blackwell/Rubin TMEM
  function renderStepRf(state) {
    const { lang, scenario, chip, selRow, selCol } = state;
    const X = D.getActiveX(scenario);
    const r = Math.min(selRow, X.length - 1);
    const c = Math.min(selCol, 3);
    const hasTmem = chip !== 'h100';

    const lanes = [0, 1, 2, 3].map((k) => {
      const y = 42 + k * 28;
      const xVal = X[r][k];
      const wVal = D.W_DENSE[k][c];
      return `
        <g data-lane-k="${k}" role="button" tabindex="0" style="cursor:pointer;">
          <rect x="20" y="${y}" width="378" height="23" rx="3" fill="${k === c ? '#e8f0fe' : '#fff'}" stroke="${k === c ? '#1a73e8' : '#dadce0'}" stroke-width="${k === c ? 1.5 : 1}"/>
          <text x="32" y="${y + 15}" font-size="10.5" font-weight="700" font-family="var(--mono)" fill="#202124">Lane ${k}</text>
          <text x="98" y="${y + 15}" font-size="10.5" font-family="var(--mono)" fill="#1a73e8">regA = x[${r},${k}] = ${xVal}</text>
          <text x="242" y="${y + 15}" font-size="10.5" font-family="var(--mono)" fill="#137333">regB = W[${k},${c}] = ${wVal}</text>
        </g>`;
    }).join('');

    const rightBox = hasTmem
      ? `
        <rect x="424" y="18" width="278" height="136" rx="6" fill="#f3e8fd" stroke="#7627bb" stroke-width="1.5"/>
        <text x="563" y="42" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="#7627bb">${chip === 'b200' ? 'TMEM · 256 KB / SM' : 'TMEM · Rubin (TBD)'}</text>
        <text x="563" y="62" text-anchor="middle" font-size="10.5" font-family="var(--sans)" fill="#5f6368">${lang === 'zh' ? '专用张量内存 · 承载 FP32 累加器' : 'Dedicated Tensor Memory for FP32 Accum'}</text>
        <rect x="446" y="76" width="234" height="32" rx="4" fill="#fff" stroke="#c58af9"/>
        <text x="563" y="96" text-anchor="middle" font-size="11" font-weight="600" font-family="var(--mono)" fill="#7627bb">acc[Y[${r},${c}]] lives in TMEM</text>
        <text x="563" y="132" text-anchor="middle" font-size="10" font-family="var(--sans)" fill="#137333">${lang === 'zh' ? '✓ 通用寄存器不被撑爆，Warp 并发度更高' : '✓ Frees general registers for higher occupancy'}</text>`
      : `
        <rect x="424" y="18" width="278" height="136" rx="6" fill="#fef7e0" stroke="#e37400" stroke-width="1.3"/>
        <text x="563" y="42" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="#b06000">H100 · No Dedicated TMEM</text>
        <text x="563" y="62" text-anchor="middle" font-size="10.5" font-family="var(--sans)" fill="#5f6368">${lang === 'zh' ? '累加器与操作数共挤 256 KB 寄存器堆' : 'Accumulators share the 256 KB Register File'}</text>
        <rect x="446" y="76" width="234" height="32" rx="4" fill="#fff" stroke="#f6d58b"/>
        <text x="563" y="96" text-anchor="middle" font-size="11" font-weight="600" font-family="var(--mono)" fill="#b06000">acc[Y[${r},${c}]] occupies RF</text>
        <text x="563" y="132" text-anchor="middle" font-size="10" font-family="var(--sans)" fill="#b06000">${lang === 'zh' ? '→ 切换顶部 B200 查看专用 256 KB TMEM' : '→ Switch to B200 above to see dedicated TMEM'}</text>`;

    const svg = `
      <div class="micro-svg-wrap" data-look-target="rf-lanes">
        <svg viewBox="0 0 720 166" role="img" aria-label="Warp Register File and Tensor Memory">
          <text x="20" y="25" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#202124">Register File · 256 KB/SM (1 cycle) · Warp (32 Threads)</text>
          ${lanes}
          ${rightBox}
        </svg>
      </div>`;

    return `<div class="visual-shell">${svg}${renderMatrixWorkbench(state, { lookTarget: 'rf-matrix' })}</div>`;
  }

  // Step 5: Tensor Core (MMA / FP8-FP4 / 2:4 Sparsity)
  function renderStepTc(state) {
    const { lang, chip, precision, sparse24, selCol } = state;
    const peak = D.getChipPeakTflops(chip, precision, sparse24);
    const c = Math.min(selCol, 3);

    const subCtrls = `
      <div class="sub-controls">
        <div>
          <span class="sub-ctrl-label">${D.UI[lang].precisionLabel}</span>
          <div class="seg" role="group" aria-label="Precision">
            <button type="button" data-prec="bf16" class="${precision === 'bf16' ? 'on' : ''}">BF16 (2B)</button>
            <button type="button" data-prec="fp8" class="${precision === 'fp8' ? 'on' : ''}">FP8 (1B)</button>
            <button type="button" data-prec="nvfp4" class="${precision === 'nvfp4' ? 'on' : ''}">NVFP4 (~0.56B)</button>
          </div>
        </div>
        <div>
          <span class="sub-ctrl-label">${D.UI[lang].sparsityLabel}</span>
          <div class="seg" role="group" aria-label="Sparsity">
            <button type="button" data-sparse="0" class="${!sparse24 ? 'on' : ''}">${D.UI[lang].denseOpt}</button>
            <button type="button" data-sparse="1" class="${sparse24 ? 'on' : ''}">${D.UI[lang].sparseOpt}</button>
          </div>
        </div>
      </div>`;

    const fallbackWarn = peak.fallback
      ? `<p class="ref-note" style="color:var(--amber);text-align:center;margin-bottom:8px;">⚠ ${D.UI[lang].noFp4Note}</p>`
      : '';

    // Compact 2:4 Compression / Multiplier Array visual
    const keptVals = [0, 1, 2, 3].filter((k) => D.SPARSE_KEEP[c][k]).map((k) => `W[${k},${c}]=${D.W_DENSE[k][c]}`);
    const maskBits = D.SPARSE_KEEP[c].map((b) => (b ? '1' : '0')).join('');
    const sparseBanner = sparse24
      ? `
        <div class="micro-svg-wrap" style="padding:8px 12px;background:#e6f4ea;border-color:#a8dab5;">
          <svg viewBox="0 0 720 62" role="img" aria-label="2:4 Structured Sparsity Hardware Compression">
            <text x="12" y="22" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#137333">2:4 Structured Sparsity Active · Col ${c} Mask [${maskBits}]</text>
            <text x="12" y="44" font-size="11" font-family="var(--sans)" fill="#202124">${lang === 'zh'
              ? `4 个权重压缩成 2 个非零值 (${keptVals.join(', ')}) + 2-bit 索引 → 硬件跳过 2 个 0，同一批乘法器用 0.5 周期算完（${Math.round(peak.tflops).toLocaleString()} TFLOPS）`
              : `4 weights compressed to 2 non-zeros (${keptVals.join(', ')}) + 2-bit mask → Hardware mux skips zeros, same multipliers finish in 0.5× cycles (${Math.round(peak.tflops).toLocaleString()} TFLOPS)`}</text>
          </svg>
        </div>`
      : '';

    return `<div class="visual-shell">${subCtrls}${fallbackWarn}${sparseBanner}${renderMatrixWorkbench(state, { allowSparse: true, lookTarget: 'tc-output-matrix' })}</div>`;
  }

  // Step 6: Accumulate & Writeback
  function renderStepWb(state) {
    const { lang, scenario, chip, selRow, selCol, precision } = state;
    const breakdown = D.getDotBreakdown(scenario, selRow, selCol, false);
    const bpe = D.PRECISION_META[precision].bytes;
    const readWBytes = Math.round(16 * bpe);
    const writeYBytes = Math.round((scenario === 'decode' ? 4 : 16) * bpe);
    const accLoc = chip === 'h100' ? 'Register File (FP32)' : 'TMEM (FP32)';

    const stepsSvg = breakdown.terms.map((t, idx) => {
      const x = 18 + idx * 126;
      const sign = t.prod >= 0 ? `+${t.prod}` : `${t.prod}`;
      return `
        <g>
          <rect x="${x}" y="38" width="110" height="58" rx="5" fill="#fff" stroke="${idx === 3 ? '#1a73e8' : '#dadce0'}" stroke-width="${idx === 3 ? 1.6 : 1}"/>
          <text x="${x + 55}" y="55" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="#5f6368">k=${idx}: ${t.x}×${t.wEff} (${sign})</text>
          <text x="${x + 55}" y="79" text-anchor="middle" font-size="14" font-weight="700" font-family="var(--mono)" fill="#202124">acc = ${t.running}.0</text>
          ${idx < 3 ? `<path d="M${x + 112} 67 H${x + 123}" stroke="#9aa0a6" stroke-width="1.5"/>` : ''}
        </g>`;
    }).join('');

    const svg = `
      <div class="micro-svg-wrap" data-look-target="wb-accum">
        <svg viewBox="0 0 720 156" role="img" aria-label="FP32 Accumulation and Epilogue Writeback">
          <text x="18" y="22" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="#202124">${lang === 'zh' ? `FP32 精确累加流水线 (${accLoc})` : `FP32 Running Accumulator (${accLoc})`} · Y[${breakdown.row},${breakdown.col}]</text>
          ${stepsSvg}
          <path d="M522 67 H544" stroke="#1a73e8" stroke-width="2"/>
          <polygon points="544,62 553,67 544,72" fill="#1a73e8"/>
          <rect x="556" y="34" width="148" height="66" rx="6" fill="#e6f4ea" stroke="#137333" stroke-width="1.4"/>
          <text x="630" y="56" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--mono)" fill="#137333">Cast → ${D.PRECISION_META[precision].label}</text>
          <text x="630" y="75" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="#202124">Y[${breakdown.row},${breakdown.col}] = ${breakdown.total}</text>
          <text x="630" y="92" text-anchor="middle" font-size="9.5" font-family="var(--sans)" fill="#5f6368">Write → L2 / HBM</text>

          <rect x="18" y="112" width="686" height="32" rx="4" fill="#f8f9fa" stroke="#ebedf0"/>
          <text x="361" y="132" text-anchor="middle" font-size="11" font-family="var(--mono)" fill="#5f6368">${lang === 'zh'
            ? `本轮读权重 W: ${readWBytes} B   vs   写回输出 Y: ${writeYBytes} B   (${scenario === 'decode' ? '写回流量仅占读权重的 1/4，写回不是瓶颈' : 'Prefill 下读写比例更均衡'})`
            : `Read W: ${readWBytes} B   vs   Write Y: ${writeYBytes} B   (${scenario === 'decode' ? 'Writeback is 4× smaller than weight reads—never the bottleneck' : 'Prefill balances read & write traffic'})`}</text>
        </svg>
      </div>`;

    return `<div class="visual-shell">${svg}${renderMatrixWorkbench(state, { lookTarget: 'wb-matrix' })}</div>`;
  }

  // Step 7: Interactive Log-Log Roofline Bottleneck Reveal
  function renderStepRoofline(state) {
    const { lang, chip, precision, sparse24, rooflineBatch } = state;
    const rf = D.calcRoofline(chip, precision, sparse24, rooflineBatch);
    const decodeRef = D.calcRoofline(chip, precision, sparse24, 1);
    const prefillRef = D.calcRoofline(chip, precision, sparse24, 512);
    const spec = D.CHIPS[chip];

    // Log-log mapping: X in [0.5 .. 4096] FLOPs/Byte, Y in [1 .. 100000] TFLOPS
    const padL = 62, padR = 24, padT = 24, padB = 42;
    const W = 720, H = 266;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minX = Math.log10(0.5), maxX = Math.log10(4096);
    const minY = Math.log10(1), maxY = Math.log10(100000);
    const mapX = (ai) => padL + ((Math.log10(Math.max(0.5, Math.min(4096, ai))) - minX) / (maxX - minX)) * plotW;
    const mapY = (tf) => padT + plotH - ((Math.log10(Math.max(1, Math.min(100000, tf))) - minY) / (maxY - minY)) * plotH;

    const x0 = mapX(0.5);
    const y0 = mapY(rf.bwTbs * 0.5);
    const xKnee = mapX(rf.ridge);
    const yRoof = mapY(rf.peakTflops);
    const xEnd = mapX(4096);

    const curX = mapX(rf.ai);
    const curY = mapY(rf.achievedTflops);
    const decX = mapX(decodeRef.ai);
    const decY = mapY(decodeRef.achievedTflops);
    const preX = mapX(prefillRef.ai);
    const preY = mapY(prefillRef.achievedTflops);

    const xTicks = [1, 10, 100, 1000].map((v) => {
      const px = mapX(v);
      return `<line x1="${px}" y1="${padT}" x2="${px}" y2="${padT + plotH}" stroke="#f1f3f4"/>
              <text x="${px}" y="${padT + plotH + 16}" text-anchor="middle" font-size="10" font-family="var(--mono)" fill="#5f6368">${v}</text>`;
    }).join('');

    const yTicks = [10, 100, 1000, 10000].map((v) => {
      const py = mapY(v);
      const lbl = v >= 1000 ? `${v / 1000}k` : String(v);
      return `<line x1="${padL}" y1="${py}" x2="${padL + plotW}" y2="${py}" stroke="#f1f3f4"/>
              <text x="${padL - 8}" y="${py + 3}" text-anchor="end" font-size="10" font-family="var(--mono)" fill="#5f6368">${lbl}</text>`;
    }).join('');

    const batchSteps = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
    const sliderIdx = Math.max(0, batchSteps.indexOf(rooflineBatch));

    const controls = `
      <div class="sub-controls">
        <div class="seg" role="group" aria-label="Roofline Precision">
          <button type="button" data-prec="bf16" class="${precision === 'bf16' ? 'on' : ''}">BF16</button>
          <button type="button" data-prec="fp8" class="${precision === 'fp8' ? 'on' : ''}">FP8</button>
          <button type="button" data-prec="nvfp4" class="${precision === 'nvfp4' ? 'on' : ''}">NVFP4</button>
        </div>
        <div class="seg" role="group" aria-label="Roofline Sparsity">
          <button type="button" data-sparse="0" class="${!sparse24 ? 'on' : ''}">${D.UI[lang].denseOpt}</button>
          <button type="button" data-sparse="1" class="${sparse24 ? 'on' : ''}">${D.UI[lang].sparseOpt}</button>
        </div>
      </div>
      <div class="slider-row">
        <span>${D.UI[lang].batchSliderLabel}:</span>
        <input type="range" id="roofline-slider" min="0" max="${batchSteps.length - 1}" step="1" value="${sliderIdx}" aria-label="Batch size" />
        <span class="slider-readout">M = ${rooflineBatch}</span>
        <span class="scenario-pill ${rf.memBound ? 'mem-bound' : 'compute-bound'}">${rf.memBound ? D.UI[lang].memBound : D.UI[lang].computeBound}</span>
      </div>`;

    const svg = `
      <div class="micro-svg-wrap" data-look-target="roofline-chart">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Interactive Roofline Chart">
          ${xTicks}
          ${yTicks}
          <!-- Memory-Bound & Compute-Bound shaded regions -->
          <rect x="${padL}" y="${padT}" width="${Math.max(0, xKnee - padL)}" height="${plotH}" fill="#fef7e0" fill-opacity="0.32"/>
          <rect x="${xKnee}" y="${padT}" width="${Math.max(0, xEnd - xKnee)}" height="${plotH}" fill="#e6f4ea" fill-opacity="0.32"/>

          <!-- Axes -->
          <path d="M${padL} ${padT} V${padT + plotH} H${padL + plotW}" fill="none" stroke="#80868b" stroke-width="1.2"/>

          <!-- Roofline Path -->
          <polyline points="${x0},${y0} ${xKnee},${yRoof} ${xEnd},${yRoof}" fill="none" stroke="#202124" stroke-width="2.4" stroke-linejoin="round"/>
          <!-- Ridge vertical line -->
          <line x1="${xKnee}" y1="${yRoof}" x2="${xKnee}" y2="${padT + plotH}" stroke="#b06000" stroke-width="1.2" stroke-dasharray="4 3"/>
          <circle cx="${xKnee}" cy="${yRoof}" r="4" fill="#b06000"/>
          <text x="${xKnee > W - 235 ? xKnee - 8 : xKnee + 8}" y="${Math.max(yRoof - 7, 16)}" text-anchor="${xKnee > W - 235 ? 'end' : 'start'}" font-size="10.5" font-weight="700" font-family="var(--mono)" fill="#b06000">Ridge: ${Math.round(rf.ridge)} FLOPs/B · ${Math.round(rf.peakTflops).toLocaleString()} TF${rf.isDisclosed ? '*' : ''}</text>

          <!-- Reference pins: Decode B=1 and Prefill M=512 -->
          <g data-set-batch="1" role="button" tabindex="0" style="cursor:pointer;">
            <circle cx="${decX}" cy="${decY}" r="5.5" fill="#fff" stroke="#d93025" stroke-width="2"/>
            <text x="${decX + 9}" y="${Math.min(decY + 14, padT + plotH - 6)}" font-size="10" font-weight="600" font-family="var(--mono)" fill="#c5221f">Decode B=1</text>
          </g>

          <g data-set-batch="512" role="button" tabindex="0" style="cursor:pointer;">
            <circle cx="${preX}" cy="${preY}" r="5.5" fill="#fff" stroke="#137333" stroke-width="2"/>
            <text x="${Math.min(preX + 9, W - 115)}" y="${Math.min(preY + 15, padT + plotH - 6)}" font-size="10" font-weight="600" font-family="var(--mono)" fill="#137333">Prefill M=512</text>
          </g>

          <!-- Active operating dot -->
          <circle cx="${curX}" cy="${curY}" r="7.5" fill="#1a73e8" fill-opacity="0.22"/>
          <circle cx="${curX}" cy="${curY}" r="4.5" fill="#1a73e8" stroke="#fff" stroke-width="1.5"/>

          <!-- Axis Labels -->
          <text x="${padL + plotW / 2}" y="${H - 6}" text-anchor="middle" font-size="10.5" font-family="var(--sans)" fill="#5f6368">${lang === 'zh' ? '算术强度 Arithmetic Intensity (FLOPs / Byte, 对数轴)' : 'Arithmetic Intensity (FLOPs / Byte, log scale)'}</text>
          <text x="15" y="${padT + plotH / 2}" text-anchor="middle" font-size="10.5" font-family="var(--sans)" fill="#5f6368" transform="rotate(-90 15 ${padT + plotH / 2})">TFLOPS (log)</text>

          <!-- Bandwidth Slope Label -->
          <text x="${padL + 10}" y="${padT + 15}" font-size="10" font-family="var(--mono)" fill="#b06000">${spec.short} HBM: ${spec.hbmBwLabel}</text>
        </svg>
      </div>`;

    const readout = `
      <div class="inspector-card" style="margin-top:0;">
        <div class="cycle-compare">
          <div class="cycle-row">
            <span class="cycle-label">${lang === 'zh' ? '当前算术强度 (AI)' : 'Arithmetic Intensity'}</span>
            <div class="cycle-track"><div class="cycle-fill smem" style="width:${Math.min(100, (rf.ai / rf.ridge) * 100).toFixed(1)}%"></div></div>
            <span class="cycle-val">${rf.ai.toFixed(1)} F/B</span>
          </div>
          <div class="cycle-row">
            <span class="cycle-label">${lang === 'zh' ? '实际算力利用率' : 'Compute Utilization'}</span>
            <div class="cycle-track"><div class="cycle-fill ${rf.memBound ? 'mem' : 'compute'}" style="width:${Math.max(1.5, Math.min(100, rf.utilPct)).toFixed(1)}%"></div></div>
            <span class="cycle-val">${rf.utilPct.toFixed(1)}%</span>
          </div>
          <p class="cycle-verdict">${lang === 'zh'
            ? `在 <strong>${spec.name}</strong>（${D.PRECISION_META[precision].label}）上跑 8192×8192 线性层，M=${rooflineBatch} 时实测理论上限为 <strong>${rf.achievedTflops.toFixed(1)} TFLOPS</strong>（峰值 ${Math.round(rf.peakTflops).toLocaleString()} TFLOPS${rf.isDisclosed ? '*' : ''}）。`
            : `On <strong>${spec.name}</strong> (${D.PRECISION_META[precision].label}) for an 8192×8192 linear layer at M=${rooflineBatch}, roofline ceiling is <strong>${rf.achievedTflops.toFixed(1)} TFLOPS</strong> (peak ${Math.round(rf.peakTflops).toLocaleString()} TFLOPS${rf.isDisclosed ? '*' : ''}).`}</p>
        </div>
      </div>`;

    return `<div class="visual-shell">${controls}${svg}${readout}</div>`;
  }

  // Step 8: Real Chip Scale (H100 / B200 / Rubin + 70B LLM Decode Ceiling)
  function renderStepScale(state) {
    const { lang, chip, precision } = state;
    const bpe = D.PRECISION_META[precision].bytes;
    const weightGb70B = 70 * bpe; // 70B params * bytes/param

    const cards = ['h100', 'b200', 'rubin'].map((id, idx) => {
      const s = D.CHIPS[id];
      const active = id === chip;
      const x = 14 + idx * 236;
      const fitsOne = s.hbmCapGb >= weightGb70B + 8; // leave ~8GB headroom for KV/activations
      const tokPerSec = Math.round((s.hbmBwTbs * 1000) / weightGb70B);
      const dieVisual = s.dies === 1
        ? `<rect x="${x + 30}" y="50" width="160" height="46" rx="5" fill="${active ? '#e8f0fe' : '#f8f9fa'}" stroke="${active ? '#1a73e8' : '#9aa0a6'}" stroke-width="1.4"/>
           <text x="${x + 110}" y="71" text-anchor="middle" font-size="11" font-weight="700" font-family="var(--mono)" fill="#202124">1 Die · ${s.sms} SMs</text>
           <text x="${x + 110}" y="87" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="#5f6368">${s.hbmCap}</text>
           <text x="${x + 110}" y="112" text-anchor="middle" font-size="9.5" font-family="var(--mono)" fill="#80868b">Monolithic Reticle</text>`
        : `<rect x="${x + 22}" y="50" width="80" height="46" rx="4" fill="${active ? '#e8f0fe' : '#f8f9fa'}" stroke="${active ? '#1a73e8' : '#9aa0a6'}" stroke-width="1.3"/>
           <rect x="${x + 118}" y="50" width="80" height="46" rx="4" fill="${active ? '#e8f0fe' : '#f8f9fa'}" stroke="${active ? '#1a73e8' : '#9aa0a6'}" stroke-width="1.3"/>
           <line x1="${x + 102}" y1="73" x2="${x + 118}" y2="73" stroke="#137333" stroke-width="3.5"/>
           <text x="${x + 62}" y="77" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--mono)" fill="#202124">Die 0</text>
           <text x="${x + 158}" y="77" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--mono)" fill="#202124">Die 1</text>
           <text x="${x + 110}" y="112" text-anchor="middle" font-size="9.5" font-weight="600" font-family="var(--mono)" fill="#137333">NV-HBI · ${s.sms} SMs · ${s.hbmCap.split(' ')[0]}GB</text>`;

      return `
        <g data-chip-pick="${id}" role="button" tabindex="0" style="cursor:pointer;">
          <rect x="${x}" y="12" width="220" height="190" rx="6" fill="#fff" stroke="${active ? '#202124' : '#dadce0'}" stroke-width="${active ? 2 : 1}"/>
          <text x="${x + 14}" y="34" font-size="13" font-weight="700" font-family="var(--mono)" fill="#202124">${s.short}${id === 'rubin' ? '*' : ''}</text>
          <text x="${x + 206}" y="34" text-anchor="end" font-size="10.5" font-family="var(--mono)" fill="#80868b">${s.arch} · ${s.year}</text>
          ${dieVisual}
          <text x="${x + 14}" y="132" font-size="10.5" font-family="var(--mono)" fill="#5f6368">HBM: ${s.hbmBwLabel}</text>
          <text x="${x + 14}" y="150" font-size="10.5" font-family="var(--mono)" fill="#5f6368">NVLink: ${s.nvlinkPerGpu.split(' ')[0]} ${s.nvlinkPerGpu.split(' ')[1]}</text>
          <rect x="${x + 12}" y="162" width="196" height="28" rx="4" fill="${fitsOne ? '#e6f4ea' : '#fef7e0'}"/>
          <text x="${x + 110}" y="180" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--mono)" fill="${fitsOne ? '#137333' : '#b06000'}">${fitsOne
            ? `70B Decode ≤ ${tokPerSec} tok/s`
            : (lang === 'zh' ? '70B 需 2 卡 (单卡装不下)' : 'Needs 2 GPUs (OOM on 1)')}</text>
        </g>`;
    }).join('');

    const subCtrls = `
      <div class="sub-controls">
        <span class="sub-ctrl-label">${lang === 'zh' ? '70B 大模型权重量化' : '70B LLM Weight Precision'}:</span>
        <div class="seg" role="group">
          <button type="button" data-prec="bf16" class="${precision === 'bf16' ? 'on' : ''}">BF16 (~140 GB)</button>
          <button type="button" data-prec="fp8" class="${precision === 'fp8' ? 'on' : ''}">FP8 (~70 GB)</button>
          <button type="button" data-prec="nvfp4" class="${precision === 'nvfp4' ? 'on' : ''}">NVFP4 (~39 GB)</button>
        </div>
      </div>`;

    const svg = `
      <div class="micro-svg-wrap" data-look-target="scale-compare">
        <svg viewBox="0 0 720 214" role="img" aria-label="H100 vs B200 vs Rubin Real Scale Comparison">
          ${cards}
        </svg>
      </div>`;

    const note = `<p class="ref-note" style="margin:6px 0 0;">${lang === 'zh'
      ? `换算公式：单卡 Batch=1 理论 Decode 上限 ≈ HBM 带宽 ÷ 模型权重总字节数（70B ${D.PRECISION_META[precision].label} ≈ ${weightGb70B.toFixed(0)} GB）。*Rubin 数据依据 NVIDIA 官方架构披露（288 GB HBM4 · 22 TB/s · NVLink 6 260 TB/s 域）。`
      : `Formula: Single-GPU Batch=1 theoretical Decode ceiling ≈ HBM Bandwidth ÷ Total Weight Bytes (70B ${D.PRECISION_META[precision].label} ≈ ${weightGb70B.toFixed(0)} GB). *Rubin specs reflect NVIDIA official architecture disclosures (288 GB HBM4 · 22 TB/s · NVLink 6 260 TB/s domain).`}</p>`;

    return `<div class="visual-shell">${subCtrls}${svg}${note}</div>`;
  }

  function renderCanvas(state) {
    const stepId = window.NV_STORY[state.step].id;
    switch (stepId) {
      case 'hbm': return renderStepHbm(state);
      case 'l2': return renderStepL2(state);
      case 'smem': return renderStepSmem(state);
      case 'rf': return renderStepRf(state);
      case 'tc': return renderStepTc(state);
      case 'wb': return renderStepWb(state);
      case 'roofline': return renderStepRoofline(state);
      case 'scale': return renderStepScale(state);
      default: return renderStepHbm(state);
    }
  }

  return { renderDatapath, renderCanvas };
})();
