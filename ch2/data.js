// Chapter 2 data, microarchitecture specs, and pure math models.
// No DOM, so scripts/check.mjs can load it alongside ../data.js in Node.

// Per-SM microarchitecture specs. null = NVIDIA has not published the figure.
const SM_SPECS = {
  h100: {
    disclosed: true,
    subcores: 4,
    cudaPerSub: 32,
    cudaPerSm: 128,
    sfuPerSub: 4,
    sfuPerSm: 16,
    tcPerSub: 1,
    tcPerSm: 4,
    tcGen: '4th-Gen',
    rfKB: 256,
    rfRegsPerSm: 65536,
    rfRegsPerSub: 16384,
    smemPoolKB: 256,
    smemMaxKB: 228,
    tmemKB: null,
    tma: true,
    maxWarpsSm: 64,
    maxWarpsSub: 16,
    maxRegsThread: 255,
    regGranularity: 256,
    fp32Tflops: 67,
    bf16DenseTflops: 989,
    bf16SparseTflops: 1979,
    fp8DenseTflops: 1979,
    fp8SparseTflops: 3958,
    smFp32FlopsPerCyc: 256,
    smSfuOpsPerCyc: 16,
    smBf16FlopsPerCyc: 4096,
    smFp8FlopsPerCyc: 8192,
  },
  b200: {
    disclosed: true,
    subcores: 4,
    cudaPerSub: 32,
    cudaPerSm: 128,
    sfuPerSub: 4,
    sfuPerSm: 16,
    tcPerSub: 1,
    tcPerSm: 4,
    tcGen: '5th-Gen',
    rfKB: 256,
    rfRegsPerSm: 65536,
    rfRegsPerSub: 16384,
    smemPoolKB: 256,
    smemMaxKB: 228,
    tmemKB: 256,
    tma: true,
    maxWarpsSm: 64,
    maxWarpsSub: 16,
    maxRegsThread: 255,
    regGranularity: 256,
    fp32Tflops: null,
    bf16DenseTflops: 2250,
    bf16SparseTflops: 4500,
    fp8DenseTflops: 4500,
    fp8SparseTflops: 9000,
    smFp32FlopsPerCyc: 256,
    smSfuOpsPerCyc: 16,
    smBf16FlopsPerCyc: null,
    smFp8FlopsPerCyc: null,
  },
  rubin: {
    disclosed: false,
    subcores: null,
    cudaPerSub: null,
    cudaPerSm: null,
    sfuPerSub: null,
    sfuPerSm: null,
    tcPerSub: null,
    tcPerSm: null,
    tcGen: null,
    rfKB: null,
    rfRegsPerSm: null,
    rfRegsPerSub: null,
    smemPoolKB: null,
    smemMaxKB: null,
    tmemKB: null,
    tma: true,
    maxWarpsSm: null,
    maxWarpsSub: null,
    maxRegsThread: null,
    regGranularity: null,
    fp32Tflops: null,
    bf16DenseTflops: null,
    bf16SparseTflops: null,
    fp8DenseTflops: 17500,
    fp8SparseTflops: null,
    smFp32FlopsPerCyc: null,
    smSfuOpsPerCyc: null,
    smBf16FlopsPerCyc: null,
    smFp8FlopsPerCyc: null,
  },
};

// Clickable SM sub-units for Step 1 inspector & code linkage (chip-aware roles).
const SM_UNITS = {
  sched: {
    id: 'sched',
    stepHint: 'warp',
    name: { zh: 'Warp Scheduler + Dispatch', en: 'Warp Scheduler + Dispatch' },
    ptx: 'warp issue / stall',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: '负责每周期从驻留 Warp 中挑一个就绪的 0 开销发射。NVIDIA 尚未公开 Rubin 每 SM 的 Sub-core 与调度器数量。',
            en: 'Issues a ready resident warp each cycle with zero switch overhead. Rubin per-SM sub-core and scheduler counts are undisclosed.',
          }
        : {
            zh: '每 Sub-core 1 个（整 SM 4 个），每周期从最多 16 个驻留 Warp 中挑一个就绪的 0 开销发射，以隐藏访存延迟。',
            en: '1 per sub-core (4 / SM), picking from up to 16 resident warps each cycle with zero switch overhead to hide memory stalls.',
          },
  },
  rf: {
    id: 'rf',
    stepHint: 'regs',
    name: { zh: 'Register File（寄存器堆）', en: 'Register File' },
    ptx: '.reg .f32 %f<32>; setmaxnreg',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: '驻留 Warp 的上下文常驻于片上寄存器堆。NVIDIA 尚未公开 Rubin 每 SM 的寄存器容量。',
            en: 'Resident warp state lives in the on-chip register file so context switches are free. Rubin per-SM register capacity is undisclosed.',
          }
        : {
            zh: '每个 Sub-core 64 KB（整 SM 256 KB = 65,536 个 32 位寄存器）。所有驻留 Warp 上下文常驻于此，所以切换不用存栈。',
            en: '64 KB per sub-core (256 KB / SM = 65,536 × 32-bit regs). Every resident warp keeps its state here so context switches are free.',
          },
  },
  cuda: {
    id: 'cuda',
    stepHint: 'gap',
    name: { zh: 'FP32 CUDA Cores', en: 'FP32 CUDA Cores' },
    ptx: 'fma.rn.f32 / add.f32',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: '负责标量与逐元素 FP32 算术（Add、RMSNorm、SiLU、Softmax 归约）。NVIDIA 尚未公开 Rubin 每 SM 的 FP32 核心数与标称峰值。',
            en: 'Runs scalar and elementwise FP32 math (Add, RMSNorm, SiLU, Softmax reductions). Rubin per-SM FP32 core count and peak are undisclosed.',
          }
        : chipId === 'b200'
          ? {
              zh: '每 Sub-core 32 个（整 SM 128 个），做标量与逐元素 FP32 算术（Add、RMSNorm、SiLU、Softmax 归约）。B200 未单列官方非张量 FP32 峰值。',
              en: '32 per sub-core (128 / SM) for scalar and elementwise FP32 math (Add, RMSNorm, SiLU, Softmax). B200 has no standalone official non-tensor FP32 spec.',
            }
          : {
              zh: '每 Sub-core 32 个（整 SM 128 个），做标量与逐元素 FP32 算术（Add、RMSNorm、SiLU、Softmax 归约）。H100 全卡 67 TFLOPS。',
              en: '32 per sub-core (128 / SM) for scalar and elementwise FP32 math (Add, RMSNorm, SiLU, Softmax reductions). 67 TFLOPS on H100.',
            },
  },
  sfu: {
    id: 'sfu',
    stepHint: 'softmax',
    name: { zh: 'SFU（特殊函数单元）', en: 'SFU (Special Function Units)' },
    ptx: 'ex2.approx.ftz.f32 (MUFU.EX2)',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: '专门算 exp2、rsqrt、rcp 等超越函数，是 Softmax 的主要瓶颈。NVIDIA 尚未公开 Rubin 每 SM 的 SFU 数量。',
            en: 'Computes transcendentals (exp2, rsqrt, rcp) and is a key Softmax bottleneck. Rubin per-SM SFU count is undisclosed.',
          }
        : {
            zh: '每 Sub-core 仅 4 个（整 SM 16 个），负责 exp2、rsqrt、rcp 等超越函数。每周期仅 16 次，是 Softmax 的头号瓶颈。',
            en: 'Only 4 per sub-core (16 / SM) for transcendentals like exp2, rsqrt, and rcp. Just 16 ops/cycle/SM—the #1 Softmax bottleneck.',
          },
  },
  tc: {
    id: 'tc',
    stepHint: 'gap',
    name: { zh: 'Tensor Core', en: 'Tensor Core' },
    ptx: 'wgmma.mma_async / tcgen05.mma',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: '单条指令吃进整个矩阵块。Rubin 全卡（224 SM）FP8 稠密达 17,500 TFLOPS、FP4 稠密达 35,000 TFLOPS；每 SM 内部 Tensor Core 数量尚未公开。',
            en: 'Executes a whole matrix tile per instruction. Rubin reaches 17,500 TFLOPS FP8 dense and 35,000 TFLOPS FP4 dense across 224 SMs; per-SM count is undisclosed.',
          }
        : chipId === 'b200'
          ? {
              zh: '每 Sub-core 1 个（整 SM 4 个，第 5 代），配合 TMEM 执行单线程发射的 tcgen05.mma。B200 稠密 FP8 达 4,500 TFLOPS、FP4 达 9,000 TFLOPS。',
              en: '1 per sub-core (4 / SM, 5th-Gen), running single-thread tcgen05.mma into TMEM. B200 hits 4,500 TFLOPS FP8 dense and 9,000 TFLOPS FP4 dense.',
            }
          : {
              zh: '每 Sub-core 1 个（整 SM 4 个，第 4 代），单条指令吃进整个矩阵块。H100 稠密 FP8 达 1,979 TFLOPS，是 FP32 CUDA Core 的 29.5 倍。',
              en: '1 per sub-core (4 / SM, 4th-Gen), executing a whole matrix tile per instruction. H100 dense FP8 hits 1,979 TFLOPS—29.5× FP32 CUDA Cores.',
            },
  },
  smem: {
    id: 'smem',
    stepHint: 'mem',
    name: { zh: 'SMEM / L1 共享池', en: 'SMEM / L1 Shared Pool' },
    ptx: 'ld.shared / st.shared (32 banks)',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: 'SM 内各 Sub-core 共享的片上高速工作台。NVIDIA 尚未公开 Rubin 每 SM 的 SMEM / L1 容量。',
            en: 'Fast on-chip SRAM workbench shared inside an SM. Rubin per-SM SMEM / L1 capacity is undisclosed.',
          }
        : {
            zh: '每 SM 共 256 KB 片上 SRAM（最多配 228 KB 给 SMEM），切成 32 个 4-byte Bank，供 4 个 Sub-core 共享。',
            en: '256 KB on-chip SRAM per SM (up to 228 KB configurable SMEM), split into 32 4-byte banks shared by all 4 sub-cores.',
          },
  },
  tmem: {
    id: 'tmem',
    stepHint: 'regs',
    name: { zh: 'TMEM（张量内存）', en: 'TMEM (Tensor Memory)' },
    ptx: 'tcgen05.alloc / tcgen05.ld',
    role: (chipId) =>
      chipId === 'rubin'
        ? {
            zh: 'Rubin 延续 Blackwell 的专用张量内存（TMEM）累加架构以释放寄存器压力，但每 SM 具体容量尚未公开。',
            en: 'Rubin continues Blackwell’s dedicated TMEM accumulator architecture to relieve register pressure, while exact per-SM capacity is undisclosed.',
          }
        : chipId === 'h100'
          ? {
              zh: 'H100 没有独立的 TMEM，WGMMA 累加器直接存放在 256 KB 寄存器堆中；Blackwell 起才引入专用 TMEM。',
              en: 'H100 has no separate TMEM—WGMMA accumulators live in the 256 KB register file; dedicated TMEM arrives in Blackwell.',
            }
          : {
              zh: 'Blackwell 新增每 SM 256 KB 专用 2D 片上存储，与 256 KB 寄存器堆并存，接管 tcgen05.mma 累加器，解放寄存器给 Softmax 等操作。',
              en: 'Blackwell adds 256 KB of dedicated 2D on-chip SRAM per SM alongside the 256 KB register file, holding tcgen05.mma accumulators.',
            },
  },
  tma: {
    id: 'tma',
    stepHint: 'pipe',
    name: { zh: 'TMA（张量内存加速器）', en: 'TMA (Tensor Memory Accelerator)' },
    ptx: 'cp.async.bulk.tensor.2d',
    role: () => ({
      zh: '硬件异步搬运引擎：1 个线程发一条描述符指令，就能把 2D/3D 张量块从 HBM 搬进 SMEM 并自动 Swizzle，同时释放计算单元。',
      en: 'Hardware async copy engine: one thread issues a single descriptor to load a 2D/3D tile from HBM into SMEM with hardware swizzle.',
    }),
  },
};

// Step 2: 4x4 x 4x4 toy matrices (exact small integers) and H100 SXM5 dense specs.
const RACE_A = [
  [1, 2, 0, 1],
  [2, 0, 1, 1],
  [0, 1, 2, 1],
  [1, 1, 1, 0],
];
const RACE_B = [
  [2, 0, 1, 1],
  [1, 2, 0, 1],
  [0, 1, 2, 0],
  [1, 0, 1, 2],
];

function raceOutput(r, c) {
  let sum = 0;
  for (let k = 0; k < 4; k++) sum += RACE_A[r][k] * RACE_B[k][c];
  return sum;
}

const GAP_BARS = [
  {
    id: 'fp32',
    label: { zh: 'FP32 CUDA Core', en: 'FP32 CUDA Core' },
    dense: 67,
    sparse: null,
    ratio: 1,
    color: 'w',
  },
  {
    id: 'bf16',
    label: { zh: 'BF16 Tensor Core（稠密）', en: 'BF16 Tensor Core (dense)' },
    dense: 989,
    sparse: 1979,
    ratio: 989 / 67,
    color: 'x',
  },
  {
    id: 'fp8',
    label: { zh: 'FP8 Tensor Core（稠密）', en: 'FP8 Tensor Core (dense)' },
    dense: 1979,
    sparse: 3958,
    ratio: 1979 / 67,
    color: 'y',
  },
];

// Step 3: FlashAttention tile cycle model on 1 H100 SM.
// Tile Br x Bc = 128 x 128, head dim d in {64, 128}, precision in {'bf16', 'fp8'}.
// H100 SM rates: BF16 TC = 4096 FLOPs/cyc, FP8 TC = 8192 FLOPs/cyc,
// SFU (MUFU.EX2) = 16 ops/cyc, FP32 non-FMA ALU = 128 ops/cyc.
function flashAttentionMetrics(headDim, prec) {
  const br = 128;
  const bc = 128;
  const nElem = br * bc; // 16,384 scores per tile
  const tcRate = prec === 'fp8' ? 8192 : 4096;
  const qkFlops = 2 * br * bc * headDim;
  const pvFlops = 2 * br * bc * headDim;
  const sfuOps = nElem; // exp2 per score
  const fp32Ops = 4 * nElem + br * headDim; // max, sub, sum, scale + online O rescale
  const smFlops = sfuOps + fp32Ops;

  const qkCyc = qkFlops / tcRate;
  const pvCyc = pvFlops / tcRate;
  const sfuCyc = sfuOps / 16;
  const fp32Cyc = fp32Ops / 128;
  const smCyc = sfuCyc + fp32Cyc;

  const totalFlops = qkFlops + pvFlops + smFlops;
  const totalCyc = qkCyc + pvCyc + smCyc;
  return {
    br,
    bc,
    headDim,
    prec,
    tcRate,
    qkFlops,
    pvFlops,
    smFlops,
    totalFlops,
    qkCyc,
    pvCyc,
    sfuCyc,
    fp32Cyc,
    smCyc,
    totalCyc,
    smFlopShare: smFlops / totalFlops,
    smCycShare: smCyc / totalCyc,
    qkFlopShare: qkFlops / totalFlops,
    qkCycShare: qkCyc / totalCyc,
    pvCycShare: pvCyc / totalCyc,
  };
}

// Step 4: Warp latency hiding (HBM latency = 646 cycles from Ch1 arXiv:2608.15764).
// Toy model: each warp executes 44 cycles of independent math before stalling 646 cycles on HBM.
const WARP_MATH_CYC = 44;

function warpHidingMetrics(warpsPerSub, divergent) {
  const hbm = LATENCY.hbm; // 646
  const windowCyc = WARP_MATH_CYC + hbm; // 690
  const busyCyc = Math.min(windowCyc, warpsPerSub * WARP_MATH_CYC);
  const idleCyc = windowCyc - busyCyc;
  const activeShare = busyCyc / windowCyc;
  const warpsSm = warpsPerSub * 4;
  const laneEff = divergent ? 0.5 : 1.0;
  const branchMult = divergent ? 2 : 1;
  return {
    warpsPerSub,
    warpsSm,
    hbm,
    windowCyc,
    busyCyc,
    idleCyc,
    activeShare,
    laneEff,
    branchMult,
  };
}

// Step 5: Exact H100/B200 256 KB Register File occupancy cliff & spilling model.
// 65,536 x 32-bit regs / SM = 16,384 regs / sub-core.
// Warp allocation unit = 256 regs/warp (8 regs/thread x 32 threads). Max 255 regs/thread, 64 warps/SM.
function occupancyMetrics(regsPerThread) {
  const rfPerSub = 16384;
  const rfPerSm = 65536;
  const maxWarpsSub = 16;
  const maxWarpsSm = 64;
  const maxRegs = 255;
  const spillRegs = Math.max(0, regsPerThread - maxRegs);
  const effRegs = Math.min(regsPerThread, maxRegs);
  const regsPerWarp = Math.ceil((effRegs * 32) / 256) * 256;
  const warpsPerSub = Math.min(maxWarpsSub, Math.floor(rfPerSub / regsPerWarp));
  const activeWarps = warpsPerSub * 4;
  const occupancy = activeWarps / maxWarpsSm;
  const usedRegs = activeWarps * regsPerWarp;
  const wastedRegs = rfPerSm - usedRegs;
  const spillBytes = spillRegs * 4;
  return {
    regsPerThread,
    effRegs,
    regsPerWarp,
    warpsPerSub,
    activeWarps,
    maxWarpsSm,
    occupancy,
    usedRegs,
    wastedRegs,
    spillRegs,
    spillBytes,
  };
}

function occupancyCurvePoints() {
  const pts = [];
  for (let r = 16; r <= 288; r++) {
    pts.push({ r, occ: occupancyMetrics(r).occupancy, warps: occupancyMetrics(r).activeWarps });
  }
  return pts;
}

// Step 6: Global Memory Coalescing + 32 SMEM Banks & XOR Swizzle.
// Global: 1 warp (32 threads) loads 32 x 4B FP32 = 128B useful; 128B cache line = 32 floats.
function coalescingMetrics(stride) {
  const lines = new Set();
  const threadLines = [];
  for (let tid = 0; tid < 32; tid++) {
    const line = Math.floor((tid * stride) / 32);
    lines.add(line);
    threadLines.push(line);
  }
  const tx = lines.size;
  const bytesUseful = 128;
  const bytesFetched = tx * 128;
  const efficiency = bytesUseful / bytesFetched;
  return { stride, tx, bytesUseful, bytesFetched, efficiency, threadLines };
}

// SMEM: 32 banks, bank = (byteAddr / 4) % 32.
// 8 rows x 32 bank-words (128B per row). 1 warp reads 4 columns c in {0, 8, 16, 24} across rows r in 0..7.
// Plain: physCol = col -> bank = col (8-way conflict on 4 banks).
// XOR Swizzle: physCol = col ^ r -> all 32 banks hit once (0 conflict, 1 wave), and row reads stay 0-conflict.
function smemBankMetrics(swizzled) {
  const counts = new Array(32).fill(0);
  const accesses = [];
  for (let r = 0; r < 8; r++) {
    for (let g = 0; g < 4; g++) {
      const col = g * 8;
      const physCol = swizzled ? col ^ r : col;
      const bank = (r * 32 + physCol) % 32;
      counts[bank]++;
      accesses.push({ r, g, col, physCol, bank });
    }
  }
  const maxWaves = Math.max(...counts);
  const activeBanks = counts.filter((c) => c > 0).length;
  return { swizzled, counts, accesses, maxWaves, activeBanks };
}

// Step 7: 3-mode async pipeline & Warp Specialization schedule for 4 tiles (T0..T3).
// Durations (scaled ticks): Load = 4, WGMMA = 4, Softmax = 3.
function pipelineMetrics(mode) {
  const tiles = 4;
  const dLoad = 4;
  const dMma = 4;
  const dSm = 3;
  const lanes = { tma: [], tc: [], sfu: [] };

  if (mode === 'sync') {
    let t = 0;
    for (let i = 0; i < tiles; i++) {
      lanes.tma.push({ tile: i, start: t, len: dLoad, buf: 'A', label: `Load T${i}` });
      t += dLoad;
      lanes.tc.push({ tile: i, start: t, len: dMma, wg: 'All', label: `MMA T${i}` });
      t += dMma;
      lanes.sfu.push({ tile: i, start: t, len: dSm, wg: 'All', label: `Soft T${i}` });
      t += dSm;
    }
    const total = t; // 44
    return { mode, total, maxScale: 44, tcBusy: tiles * dMma, tcUtil: (tiles * dMma) / total, speedup: 1, lanes };
  }

  if (mode === 'dbuf') {
    // Double buffer (Buf A / Buf B): TMA prefetches T_{i+1} while MMA+Softmax runs on T_i.
    const stride = Math.max(dLoad, dMma + dSm); // 7
    for (let i = 0; i < tiles; i++) {
      const buf = i % 2 === 0 ? 'A' : 'B';
      const loadStart = i === 0 ? 0 : dLoad + (i - 1) * stride;
      const compStart = dLoad + i * stride;
      lanes.tma.push({ tile: i, start: loadStart, len: dLoad, buf, label: `T${i} (${buf})` });
      lanes.tc.push({ tile: i, start: compStart, len: dMma, wg: 'All', label: `MMA T${i}` });
      lanes.sfu.push({ tile: i, start: compStart + dMma, len: dSm, wg: 'All', label: `Soft T${i}` });
    }
    const total = dLoad + tiles * stride; // 32
    return { mode, total, maxScale: 44, tcBusy: tiles * dMma, tcUtil: (tiles * dMma) / total, speedup: 44 / total, lanes };
  }

  // Warp Specialization: Producer WG runs TMA async loads; Consumer WG0 & WG1 ping-pong MMA & Softmax.
  for (let i = 0; i < tiles; i++) {
    const stage = i % 3;
    const loadStart = i * dLoad;
    const mmaStart = dLoad + i * dMma;
    const smStart = mmaStart + dMma;
    const wg = i % 2 === 0 ? 'WG0' : 'WG1';
    lanes.tma.push({ tile: i, start: loadStart, len: dLoad, buf: `S${stage}`, label: `P·T${i}` });
    lanes.tc.push({ tile: i, start: mmaStart, len: dMma, wg, label: `${wg} T${i}` });
    lanes.sfu.push({ tile: i, start: smStart, len: dSm, wg, label: `${wg} T${i}` });
  }
  const total = dLoad + tiles * dMma + dSm; // 23
  return { mode, total, maxScale: 44, tcBusy: tiles * dMma, tcUtil: (tiles * dMma) / total, speedup: 44 / total, lanes };
}

// Step 8: Kernel Fusion (MatMul -> Add -> RMSNorm -> SiLU).
// Activations are [rows, 4096] BF16 (2 bytes/elem); Weights W are [4096, 4096] FP8 (16 MiB).
// Unfused = 4 activation HBM round-trips (Read + Write each); Fused = 1 round-trip (-75% activation HBM traffic).
function fusionMetrics(rows, chip) {
  const cols = 4096;
  const actBpe = 2; // BF16 activations
  const tensorBytes = rows * cols * actBpe;
  const tensorMiB = tensorBytes / (1024 * 1024);
  const unfusedActMiB = 4 * (2 * tensorMiB); // 4 kernels x (Read + Write)
  const fusedActMiB = 1 * (2 * tensorMiB); // 1 kernel: Read A + Write Y
  const actReduction = 1 - fusedActMiB / unfusedActMiB; // exact 0.75

  const wBytes = cols * cols * 1; // FP8 4096x4096 = 16 MiB
  const wMiB = wBytes / (1024 * 1024);
  const unfusedTotalBytes = unfusedActMiB * 1024 * 1024 + wBytes;
  const fusedTotalBytes = fusedActMiB * 1024 * 1024 + wBytes;
  const unfusedTotalMiB = unfusedActMiB + wMiB;
  const fusedTotalMiB = fusedActMiB + wMiB;

  const matmulFlops = 2 * rows * cols * cols;
  const epilogueFlops = 12 * rows * cols; // Add(1) + RMSNorm(~6) + SiLU(~5)
  const totalFlops = matmulFlops + epilogueFlops;

  const aiUnfused = totalFlops / unfusedTotalBytes;
  const aiFused = totalFlops / fusedTotalBytes;
  const knee = kneeOf(chip);
  const epilogueAiUnfused = epilogueFlops / (3 * 2 * tensorBytes); // 3 unfused epilogue round-trips = 1.0 FLOP/B

  return {
    rows,
    cols,
    tensorMiB,
    wMiB,
    unfusedActMiB,
    fusedActMiB,
    actReduction,
    unfusedTotalMiB,
    fusedTotalMiB,
    totalReduction: 1 - fusedTotalMiB / unfusedTotalMiB,
    aiUnfused,
    aiFused,
    knee,
    epilogueAiUnfused,
    unfusedBound: aiUnfused < knee ? 'memory' : 'compute',
    fusedBound: aiFused < knee ? 'memory' : 'compute',
  };
}
