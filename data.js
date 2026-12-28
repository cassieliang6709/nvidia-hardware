/* Core hardware data, hand-checkable 4x4 toy math, cycle & Roofline models, and reference tables. */
window.NV_DATA = (() => {
  const UI = {
    zh: {
      brandSub: 'NVIDIA 硬件调试器',
      railTitle: '1 个 Token 的芯片旅程',
      navSpecs: '规格表',
      navCompare: 'GPU·TPU·昇腾',
      navGlossary: '词典',
      navTour: '引导',
      prev: '上一步',
      nextPrefix: '下一步：',
      finishStep: '回到第 1 步',
      lookLabel: '看这里',
      lookPulseTip: '点击高亮',
      thinkLabel: '想一想',
      thinkOpen: '展开答案',
      thinkClose: '收起',
      anchorTitle: '真实旗舰尺度锚点',
      anchorClickHint: '点击任意芯片切换全局视角',
      codeHintTriton: '点任意代码行跳到对应硬件步骤；点左图硬件模块反查代码行',
      codeHintCuda: 'CUDA / PTX 指令级对照：点击代码行与硬件模块双向高亮',
      footerKeys: '<kbd>←</kbd><kbd>→</kbd> 切换步骤 · 点矩阵数字拆解算式与周期对比',
      scenarioDecode: 'Decode (B=1)',
      scenarioPrefill: 'Prefill (M=4)',
      memBound: '显存带宽受限 · Memory-Bound',
      computeBound: '算力受限 · Compute-Bound',
      clickCellHint: '点击输出 Y 的任意一格，查看精确点积与访存/计算周期对比',
      precisionLabel: '数值精度',
      sparsityLabel: '结构化稀疏',
      denseOpt: 'Dense 稠密',
      sparseOpt: '2:4 稀疏 (2×)',
      batchSliderLabel: '真实 Batch / Token 数',
      drawerSpecsNote: '以下为各代 NVIDIA 数据中心 GPU 核心规格对照（单卡 SXM / Superchip 形态）。Rubin 细项依据 NVIDIA 官方架构披露，未公布片上 SRAM 精确字节数以最终白皮书为准。',
      drawerCompareNote: '按计算核心、片上存储与集群互联三个维度，对齐 NVIDIA GPU、Google TPU 与华为昇腾（Ascend）的心智模型。',
      drawerGlossaryPlaceholder: '搜索术语（如 HBM、TMA、TMEM、Roofline、2:4）...',
      searchEmpty: '没有匹配的术语。',
      noFp4Note: 'H100 无原生 FP4 乘法电路（只能软件反量化到 FP16/BF16）；切到 B200 / Rubin 体验原生 NVFP4 2× 算力。',
    },
    en: {
      brandSub: 'NVIDIA Hardware Debugger',
      railTitle: 'Journey of 1 Token',
      navSpecs: 'Specs',
      navCompare: 'GPU·TPU·Ascend',
      navGlossary: 'Glossary',
      navTour: 'Tour',
      prev: 'Back',
      nextPrefix: 'Next: ',
      finishStep: 'Restart Step 1',
      lookLabel: 'Look here',
      lookPulseTip: 'Click to highlight',
      thinkLabel: 'Think',
      thinkOpen: 'Show answer',
      thinkClose: 'Hide',
      anchorTitle: 'Real Flagship Scale Anchor',
      anchorClickHint: 'Click any chip to switch globally',
      codeHintTriton: 'Click any code line to jump to its hardware step; click diagram blocks to highlight code',
      codeHintCuda: 'CUDA / PTX view: bidirectional sync between kernel lines and hardware units',
      footerKeys: '<kbd>←</kbd><kbd>→</kbd> step · Click any matrix cell for dot-product & cycle breakdown',
      scenarioDecode: 'Decode (B=1)',
      scenarioPrefill: 'Prefill (M=4)',
      memBound: 'Memory-Bound',
      computeBound: 'Compute-Bound',
      clickCellHint: 'Click any output cell in Y to inspect exact arithmetic and memory vs. compute cycles',
      precisionLabel: 'Precision',
      sparsityLabel: 'Sparsity',
      denseOpt: 'Dense',
      sparseOpt: '2:4 Sparse (2×)',
      batchSliderLabel: 'Effective Batch / Tokens',
      drawerSpecsNote: 'Verified datacenter GPU specifications (SXM / Superchip class). Rubin specifications reflect NVIDIA official architecture disclosures; unannounced per-SM SRAM capacities remain pending the final whitepaper.',
      drawerCompareNote: 'Side-by-side mental model mapping NVIDIA GPU, Google TPU, and Huawei Ascend across compute cores, on-chip SRAM, and scale-up fabric.',
      drawerGlossaryPlaceholder: 'Filter terms (e.g., HBM, TMA, TMEM, Roofline, 2:4)...',
      searchEmpty: 'No matching terms.',
      noFp4Note: 'H100 lacks native FP4 silicon (requires software dequantization to BF16/FP16); switch to B200 or Rubin for native NVFP4 2× throughput.',
    },
  };

  // Verified flagship chip specifications (aligned with main branch nvidia.js + NVIDIA official disclosures)
  const CHIPS = {
    h100: {
      id: 'h100',
      name: 'H100 SXM5',
      short: 'H100',
      arch: 'Hopper',
      year: '2023',
      dies: 1,
      sms: 132,
      hbmCap: '80 GB HBM3',
      hbmCapGb: 80,
      hbmBwTbs: 3.35,
      hbmBwLabel: '3.35 TB/s',
      l2Label: '50 MB',
      smemLabel: '256 KB / SM (SMEM ≤ 228 KB)',
      rfLabel: '256 KB RF / SM',
      tmemLabel: null,
      tmemShort: { zh: '无独立 TMEM（累加占 RF）', en: 'No TMEM (accum in RF)' },
      tcGen: '4th-Gen (WGMMA)',
      bf16Tf: 989,
      fp8Tf: 1979,
      fp4Tf: null, // No native FP4
      nvlinkPerGpu: '900 GB/s (NVLink 4)',
      nvlinkDomain: { zh: '8 卡 NVSwitch 域', en: '8-GPU NVSwitch domain' },
      tdp: '700 W',
      cycles: { hbm: 420, l2: 190, smem: 28, rf: 1, mma: 1 },
      disclosureNote: null,
    },
    b200: {
      id: 'b200',
      name: 'B200 SXM / GB200',
      short: 'B200',
      arch: 'Blackwell',
      year: '2025',
      dies: 2,
      sms: 148,
      hbmCap: '192 GB HBM3e',
      hbmCapGb: 192,
      hbmBwTbs: 8.0,
      hbmBwLabel: '~8.0 TB/s',
      l2Label: { zh: '统一大 L2（双 Die 一致）', en: 'Unified Large L2 (Dual-Die)' },
      smemLabel: '256 KB / SM (SMEM ≤ 228 KB)',
      rfLabel: '256 KB RF + 256 KB TMEM',
      tmemLabel: '256 KB TMEM / SM',
      tmemShort: { zh: '256 KB 专用 TMEM 承载累加', en: '256 KB TMEM for accumulators' },
      tcGen: '5th-Gen (tcgen05)',
      bf16Tf: 2250,
      fp8Tf: 4500,
      fp4Tf: 9000,
      nvlinkPerGpu: '1.8 TB/s (NVLink 5)',
      nvlinkDomain: { zh: '72 卡 NVL72 域（130 TB/s）', en: '72-GPU NVL72 (130 TB/s)' },
      tdp: '1,000 W',
      cycles: { hbm: 380, l2: 175, smem: 26, rf: 1, mma: 1 },
      disclosureNote: null,
    },
    rubin: {
      id: 'rubin',
      name: 'Rubin R200 / VR200',
      short: 'Rubin',
      arch: 'Rubin',
      year: '2026',
      dies: 2,
      sms: 224,
      hbmCap: '288 GB HBM4',
      hbmCapGb: 288,
      hbmBwTbs: 22.0,
      hbmBwLabel: '~22 TB/s',
      l2Label: { zh: '集中式大 L2（白皮书待定）', en: 'Centralized Large L2 (TBD)' },
      smemLabel: { zh: '延续 TMA / SMEM（精确容量待白皮书）', en: 'Continues TMA / SMEM (KB TBD)' },
      rfLabel: { zh: '延续 RF + TMEM（精确容量待白皮书）', en: 'Continues RF + TMEM (KB TBD)' },
      tmemLabel: { zh: '延续 TMEM 路径（待白皮书）', en: 'Continues TMEM (TBD)' },
      tmemShort: { zh: '延续专用 TMEM（待白皮书）', en: 'Continues TMEM (whitepaper TBD)' },
      tcGen: '6th-Gen (NVFP4)',
      // NVIDIA official disclosure: 50 PFLOPS NVFP4 sparse => 25,000 TFLOPS dense NVFP4 equivalent
      bf16Tf: 6250,
      fp8Tf: 12500,
      fp4Tf: 25000,
      nvlinkPerGpu: '3.6 TB/s (NVLink 6)',
      nvlinkDomain: { zh: '72 卡 VR200 NVL72（260 TB/s）', en: '72-GPU VR200 NVL72 (260 TB/s)' },
      tdp: 'TBD',
      cycles: { hbm: 340, l2: 165, smem: 24, rf: 1, mma: 1 },
      disclosureNote: {
        zh: 'Rubin 规格基于 NVIDIA 官方架构披露（288 GB HBM4 · 22 TB/s · NVLink 6 · 50 PFLOPS NVFP4 稀疏）；单 SM 内部 SRAM 字节数待最终白皮书。',
        en: 'Rubin specs reflect NVIDIA official architecture disclosures (288 GB HBM4 · 22 TB/s · NVLink 6 · 50 PFLOPS sparse NVFP4); exact per-SM SRAM sizes pending whitepaper.',
      },
    },
  };

  // Hand-computable 4x4 toy matrices.
  // Prefill has 4 tokens (rows 0..3). Decode has 1 token = row 3 ("AI") so the numbers stay continuous!
  const TOKENS_ZH = ['我', '爱', 'AI', '芯片'];
  const TOKENS_EN = ['I', 'love', 'AI', 'chips'];

  const X_PREFILL = [
    [1, 2, -1, 1],
    [0, -1, 2, 2],
    [3, 1, 0, -2],
    [2, -1, 3, 1],
  ];

  // W (4x4): Every column has 2 larger magnitudes and 2 small values for crisp 2:4 Sparsity!
  const W_DENSE = [
    [3, 1, -2, 0],
    [0, -3, 1, 2],
    [-2, 0, 3, -1],
    [1, 2, 0, 3],
  ];

  // For each column j, which two k-indices survive 2:4 structured pruning (top-2 by magnitude)
  const SPARSE_KEEP = [
    [true, false, true, false], // col 0: keep k=0 (3) and k=2 (-2)
    [false, true, false, true], // col 1: keep k=1 (-3) and k=3 (2)
    [true, false, true, false], // col 2: keep k=0 (-2) and k=2 (3)
    [false, true, false, true], // col 3: keep k=1 (2) and k=3 (3)
  ];

  const PRECISION_META = {
    bf16: { id: 'bf16', label: 'BF16', bytes: 2, bits: 16 },
    fp8: { id: 'fp8', label: 'FP8', bytes: 1, bits: 8 },
    nvfp4: { id: 'nvfp4', label: 'NVFP4', bytes: 0.5625, bits: 4.5 }, // 4-bit + 1 FP8 scale per 16 values
  };

  function getActiveX(scenario) {
    return scenario === 'decode' ? [X_PREFILL[3]] : X_PREFILL;
  }

  function getEffectiveW(sparse24) {
    return W_DENSE.map((row, k) =>
      row.map((val, j) => (sparse24 && !SPARSE_KEEP[j][k] ? 0 : val))
    );
  }

  function computeY(scenario, sparse24) {
    const X = getActiveX(scenario);
    const W = getEffectiveW(sparse24);
    return X.map((xRow) =>
      [0, 1, 2, 3].map((j) => {
        let sum = 0;
        for (let k = 0; k < 4; k++) sum += xRow[k] * W[k][j];
        return sum;
      })
    );
  }

  function getDotBreakdown(scenario, rowIdx, colIdx, sparse24) {
    const X = getActiveX(scenario);
    const r = Math.min(rowIdx, X.length - 1);
    const xRow = X[r];
    const terms = [];
    let running = 0;
    for (let k = 0; k < 4; k++) {
      const kept = !sparse24 || SPARSE_KEEP[colIdx][k];
      const wOrig = W_DENSE[k][colIdx];
      const wEff = kept ? wOrig : 0;
      const prod = xRow[k] * wEff;
      running += prod;
      terms.push({ k, x: xRow[k], wOrig, wEff, kept, prod, running });
    }
    return { row: r, col: colIdx, total: running, terms };
  }

  function getChipPeakTflops(chipId, precision, sparse24) {
    const chip = CHIPS[chipId];
    let base = chip.bf16Tf;
    let effectivePrec = precision;
    let fallback = false;
    if (precision === 'fp8') {
      base = chip.fp8Tf;
    } else if (precision === 'nvfp4') {
      if (chip.fp4Tf) {
        base = chip.fp4Tf;
      } else {
        base = chip.bf16Tf;
        effectivePrec = 'bf16';
        fallback = true;
      }
    }
    const mult = sparse24 ? 2 : 1;
    return {
      tflops: base * mult,
      denseTflops: base,
      effectivePrec,
      fallback,
      isDisclosed: chipId === 'rubin',
    };
  }

  // Roofline math for a linear projection (K=8192, N=8192 real LLM layer) at effective batch M
  function calcRoofline(chipId, precision, sparse24, batchM) {
    const chip = CHIPS[chipId];
    const peak = getChipPeakTflops(chipId, precision, sparse24);
    const bw = chip.hbmBwTbs; // TB/s = TBytes/s
    const bytesPerWeight = PRECISION_META[precision].bytes;
    // In a real large projection (K=8192, N=8192), Weight bytes dominate for small M:
    // FLOPs = 2 * M * K * N; Bytes = (K*N + M*K + M*N) * bytesPerWeight
    const K = 8192;
    const N = 8192;
    const flops = 2 * batchM * K * N;
    const bytes = (K * N + batchM * K + batchM * N) * bytesPerWeight;
    const ai = flops / bytes; // FLOPs / Byte
    const ridge = peak.tflops / bw; // FLOPs / Byte
    const achieved = Math.min(peak.tflops, bw * ai);
    const utilPct = (achieved / peak.tflops) * 100;
    return {
      ai,
      ridge,
      peakTflops: peak.tflops,
      bwTbs: bw,
      achievedTflops: achieved,
      utilPct,
      memBound: ai < ridge,
      fallback: peak.fallback,
      isDisclosed: peak.isDisclosed,
    };
  }

  // Full reference specs table (for Specs Drawer)
  const FULL_SPECS = [
    {
      gpu: 'V100 SXM2', arch: 'Volta', year: '2017', sms: '80',
      hbm: '32 GB HBM2', bw: '0.90 TB/s', l2: '6 MB', bf16: '125 (FP16)', fp8: '—', fp4: '—', nvlink: '300 GB/s (NV2)', tdp: '300 W',
    },
    {
      gpu: 'A100 SXM4', arch: 'Ampere', year: '2020', sms: '108',
      hbm: '80 GB HBM2e', bw: '2.04 TB/s', l2: '40 MB', bf16: '312', fp8: '—', fp4: '—', nvlink: '600 GB/s (NV3)', tdp: '400 W',
    },
    {
      gpu: 'H100 SXM5', arch: 'Hopper', year: '2023', sms: '132',
      hbm: '80 GB HBM3', bw: '3.35 TB/s', l2: '50 MB', bf16: '989', fp8: '1,979', fp4: '—', nvlink: '900 GB/s (NV4)', tdp: '700 W',
    },
    {
      gpu: 'H200 SXM', arch: 'Hopper', year: '2024', sms: '132',
      hbm: '141 GB HBM3e', bw: '4.80 TB/s', l2: '50 MB', bf16: '989', fp8: '1,979', fp4: '—', nvlink: '900 GB/s (NV4)', tdp: '700 W',
    },
    {
      gpu: 'B200 / GB200', arch: 'Blackwell', year: '2025', sms: '148 (2-Die)',
      hbm: '192 GB HBM3e', bw: '~8.0 TB/s', l2: 'Unified Large', bf16: '2,250', fp8: '4,500', fp4: '9,000', nvlink: '1.8 TB/s (NV5)', tdp: '1,000 W',
    },
    {
      gpu: 'B300 / GB300', arch: 'Blackwell Ultra', year: '2025–26', sms: '160 (2-Die)',
      hbm: '288 GB HBM3e', bw: '~8.0 TB/s', l2: 'Unified Large', bf16: '2,250', fp8: '4,500', fp4: '14,000*', nvlink: '1.8 TB/s (NV5)', tdp: '1,400 W',
    },
    {
      gpu: 'Rubin R200*', arch: 'Rubin', year: '2026', sms: '224 (2-Die)',
      hbm: '288 GB HBM4', bw: '~22 TB/s', l2: 'Centralized (TBD)', bf16: 'TBD', fp8: 'TBD', fp4: '50 PF (2:4)*', nvlink: '3.6 TB/s (NV6)', tdp: 'TBD',
    },
  ];

  // NVIDIA vs Google TPU vs Huawei Ascend comparison table
  const ARCH_COMPARE = [
    {
      dim: { zh: '并行核心组织', en: 'Core Organization' },
      nv: { zh: '100+ 同构 SM（每 SM 4 Sub-core + 硬件 Warp 调度）', en: '100+ homogeneous SMs (4 sub-cores + hardware warp scheduling)' },
      tpu: { zh: '1–2 个超大 TensorCore（省掉大量动态调度电路）', en: '1–2 giant TensorCores (minimal dynamic scheduling silicon)' },
      ascend: { zh: 'AI Core 分离架构：1 AIC 矩阵核 + 2 AIV 向量核（910B+）', en: 'Decoupled AI Core: 1 Cube core (AIC) + 2 Vector cores (AIV)' },
    },
    {
      dim: { zh: '矩阵乘引擎', en: 'Matrix Engine' },
      nv: { zh: 'Tensor Core（WGMMA / tcgen05 · 小 tile 异步执行）', en: 'Tensor Cores (WGMMA / tcgen05 async tile MMA)' },
      tpu: { zh: 'MXU 脉动阵列（128×128 → v6e/v7 256×256 节拍流水）', en: 'MXU Systolic Array (128×128 → 256×256 rhythmic dataflow)' },
      ascend: { zh: 'AIC Cube 阵列（16×16 矩阵乘加单元）', en: 'AIC Cube Unit (16×16 dedicated matrix MAC array)' },
    },
    {
      dim: { zh: '片上高速存储', en: 'On-Chip SRAM' },
      nv: { zh: 'L1 / Shared Memory 共享池（256 KB）+ 共享 L2 + Blackwell TMEM', en: 'Unified L1/SMEM (256 KB) + Shared L2 + Blackwell 256 KB TMEM' },
      tpu: { zh: '无硬件隐式 Cache；全显式软件管理 VMEM（XLA 静态编排）', en: 'No implicit hardware cache; software-managed VMEM via XLA DMA' },
      ascend: { zh: '显式拆分：向量侧 UB + 矩阵侧 L1 / L0A / L0B + 累加 L0C', en: 'Explicitly split: Vector UB + Matrix L1/L0A/L0B + Accumulator L0C' },
    },
    {
      dim: { zh: '异步搬运引擎', en: 'Async Data Mover' },
      nv: { zh: 'TMA 硬件张量引擎（绕过寄存器直写 SMEM）', en: 'TMA hardware tensor engine (HBM/L2 directly to SMEM)' },
      tpu: { zh: 'XLA 静态编译的显式 DMA 通道', en: 'Explicit DMA channels statically scheduled by XLA' },
      ascend: { zh: 'MTE2 / MTE3 异步搬运引擎（与 Cube/Vector 流水重叠）', en: 'MTE2 / MTE3 async DMA engines overlapped with Cube/Vector' },
    },
    {
      dim: { zh: 'Scale-Up 互联', en: 'Scale-Up Fabric' },
      nv: { zh: 'NVLink + NVSwitch 电交换（NVL72 单域 72 卡）', en: 'NVLink + NVSwitch electrical switch (72-GPU NVL72 domain)' },
      tpu: { zh: 'ICI 邻居直连 2D/3D Torus + OCS 光交换（最高 9,216 芯）', en: 'ICI direct 2D/3D Torus + optical OCS (up to 9,216 chips)' },
      ascend: { zh: 'HCCS / 灵衢 UnifiedBus（UB 超节点大互联域）', en: 'HCCS / UnifiedBus (UB supernode rack fabric)' },
    },
    {
      dim: { zh: '软件栈哲学', en: 'Software Stack' },
      nv: { zh: 'CUDA / PTX / Triton / CUTLASS（动态灵活 + 手写极限优化）', en: 'CUDA / PTX / Triton / CUTLASS (flexible eager + hand-tuned kernels)' },
      tpu: { zh: 'XLA / JAX / Pallas（静态图全编译融合，形状固定能效极高）', en: 'XLA / JAX / Pallas (ahead-of-time static fusion for pod efficiency)' },
      ascend: { zh: 'CANN / Ascend C / Triton-Ascend（显式多级流水编程）', en: 'CANN / Ascend C / Triton-Ascend (explicit multi-stage pipeline)' },
    },
  ];

  // Curated plain-language bilingual glossary
  const GLOSSARY = [
    {
      term: 'HBM (HBM3 / HBM3e / HBM4)',
      zh: '高带宽显存。把多层 DRAM 芯片垂直堆叠并紧贴 GPU 封装，决定大模型 Decode 阶段的生成速度上限（H100 3.35 TB/s → B200 8 TB/s → Rubin 22 TB/s）。',
      en: 'High Bandwidth Memory: vertically stacked DRAM next to the GPU die. Sets the token-generation speed ceiling during LLM Decode (3.35 → 8 → 22 TB/s).',
    },
    {
      term: 'L2 Cache',
      zh: '所有 SM 共享的片上二级缓存（H100 为 50 MB）。命中 L2 约 180 周期，比去片外 HBM（~400 周期）快一倍以上，也能吸收跨 SM 的重复读取。',
      en: 'On-die cache shared by all SMs (50 MB on H100). An L2 hit (~180 cycles) avoids a ~400-cycle HBM trip and absorbs cross-SM reuse.',
    },
    {
      term: 'Shared Memory (SMEM)',
      zh: '每个 SM 内部可由程序显式控制的高速 SRAM（Hopper/Blackwell 最高 228 KB/SM）。把权重 tile 搬进 SMEM 后，同一线程块内上百个线程可反复复用，成倍减少 HBM 访问。',
      en: 'Software-managed on-chip SRAM inside each SM (up to 228 KB on Hopper/Blackwell). Staging a tile in SMEM lets threads reuse it repeatedly, slashing HBM traffic.',
    },
    {
      term: 'TMA (Tensor Memory Accelerator)',
      zh: 'Hopper 起引入的硬件异步搬运引擎。只需 1 个线程发一条命令，硬件自动计算多维张量地址，把数据从 HBM/L2 直接送进 SMEM，彻底绕过寄存器堆。',
      en: 'Hardware async copy engine introduced in Hopper. A single thread issues one descriptor and TMA transfers multi-dimensional tiles from HBM/L2 directly into SMEM, bypassing registers.',
    },
    {
      term: 'Register File (RF) & TMEM',
      zh: 'Register File 是 SM 里最快（1 周期）的私有存储（256 KB/SM）。Blackwell 新增 256 KB 专用 Tensor Memory（TMEM）存放矩阵乘累加结果，避免寄存器爆炸导致并发 Warp 下降。',
      en: 'The Register File is the fastest 1-cycle per-SM storage (256 KB). Blackwell adds 256 KB dedicated Tensor Memory (TMEM) to hold matrix accumulators without starving registers.',
    },
    {
      term: 'Tensor Core (WGMMA / tcgen05)',
      zh: 'GPU 专门做小矩阵乘加（D = A × B + C）的硬件阵列。单条指令即可完成成百上千次乘加，贡献了 AI 芯片 90% 以上的峰值算力。',
      en: 'Dedicated silicon arrays that execute tile matrix multiply-accumulate (D = A × B + C) in a single instruction, delivering 90%+ of AI compute throughput.',
    },
    {
      term: '2:4 Structured Sparsity',
      zh: '每连续 4 个权重里强制剪掉 2 个（保留 2 个非零值 + 2 bit 位置索引）。物理乘法器数量没翻倍，但数据压缩了一半，同一批乘法器用一半周期算完，实现 2× 有效算力。',
      en: 'Prunes 2 of every 4 weights, storing 2 non-zeros plus 2-bit indices. Physical multipliers do not double—skipping zeros lets the same hardware finish in half the cycles (2× effective TFLOPS).',
    },
    {
      term: 'FP8 & NVFP4',
      zh: '低精度浮点格式。FP8 占 1 字节，比 BF16 省一半显存并让算力翻倍；Blackwell/Rubin 原生 NVFP4 每 16 个 4 位数配 1 个 FP8 块缩放因子，在可控精度下再翻倍算力。',
      en: 'Low-precision float formats. FP8 (1 byte) halves memory and doubles TFLOPS vs. BF16. Blackwell/Rubin native NVFP4 pairs every 16 4-bit values with an FP8 micro-block scale for another 2× leap.',
    },
    {
      term: 'Roofline & Ridge Point',
      zh: '屋顶线模型：横轴是算术强度（每搬 1 字节数据做多少次浮点运算，FLOPs/Byte），纵轴是实际算力。拐点（Ridge Point = 峰值算力 ÷ 显存带宽）左侧受显存带宽限制，右侧受算力限制。',
      en: 'Performance ceiling model plotting achieved TFLOPS vs. Arithmetic Intensity (FLOPs/Byte). Left of the Ridge Point (Peak TFLOPS / HBM BW) is Memory-Bound; right is Compute-Bound.',
    },
    {
      term: 'Decode vs. Prefill',
      zh: '大模型推理的两个阶段：Prefill 一次处理整段提示词（矩阵 × 矩阵，权重复用高 → 算力受限）；Decode 逐个吐词（向量 × 矩阵，每次重读整套权重 → 显存带宽受限）。',
      en: 'Two phases of LLM inference: Prefill processes the full prompt in parallel (matrix × matrix, high weight reuse → Compute-Bound); Decode emits one token at a time (vector × matrix → Memory-Bound).',
    },
    {
      term: 'NV-HBI & NVLink / NVL72',
      zh: 'NV-HBI 是 Blackwell/Rubin 封装内连接双 Die 的 10 TB/s 超高速桥接；NVLink + NVSwitch 把 72 块 GPU 互联成统一显存域（NVL72），让超大模型能跨卡低延迟协作。',
      en: 'NV-HBI bridges two silicon dies at 10 TB/s inside one Blackwell/Rubin package. NVLink + NVSwitch joins 72 GPUs into a single NVL72 rack domain for massive models.',
    },
    {
      term: 'Warp & Occupancy',
      zh: 'NVIDIA GPU 调度最小单位是 32 个线程组成的 Warp。一个 SM 需要同时驻留足够多活跃 Warp（高 Occupancy），才能在某个 Warp 等内存时瞬间切换另一个 Warp 隐藏延迟。',
      en: 'A Warp is 32 threads scheduled together. High Occupancy (many resident warps per SM) lets the scheduler instantly switch warps to hide memory latency.',
    },
  ];

  return {
    UI,
    CHIPS,
    TOKENS_ZH,
    TOKENS_EN,
    X_PREFILL,
    W_DENSE,
    SPARSE_KEEP,
    PRECISION_META,
    FULL_SPECS,
    ARCH_COMPARE,
    GLOSSARY,
    getActiveX,
    getEffectiveW,
    computeY,
    getDotBreakdown,
    getChipPeakTflops,
    calcRoofline,
  };
})();
