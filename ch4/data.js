// Chapter 4 data, interconnect specs, collective simulations, and pure math models.
// No DOM, so scripts/check.mjs can load it alongside ../data.js in Node.

// Interconnect & collective hardware specs per chip (cross-checked with ../data.js).
// null means NVIDIA has not published the microarchitectural detail.
const CH4_CHIP_SPECS = {
  h100: {
    nvlinkGen: 'NVLink 4',
    nvlinkUnidirGBs: 450, // 900 GB/s bidirectional aggregate = 450 GB/s unidirectional
    nvlinkBidirGBs: 900,
    domainName: 'NVL8',
    domainGPUs: 8,
    sharpGen: '3rd-gen NVSwitch (NVLink SHARP)',
    nicModel: 'ConnectX-7 (IB NDR 400G)',
    nicUnidirGBs: 50,
    ibgdaSupported: true,
    defaultNcclSMs: 16,
  },
  b200: {
    nvlinkGen: 'NVLink 5',
    nvlinkUnidirGBs: 900, // 1.8 TB/s bidirectional aggregate = 900 GB/s unidirectional
    nvlinkBidirGBs: 1800,
    domainName: 'NVL72',
    domainGPUs: 72,
    sharpGen: 'NVLink Switch (FP8 SHARP)',
    nicModel: 'ConnectX-7 / ConnectX-8 (400G/800G)',
    nicUnidirGBs: 100,
    ibgdaSupported: true,
    defaultNcclSMs: 16,
  },
  rubin: {
    nvlinkGen: 'NVLink 6',
    nvlinkUnidirGBs: 1800, // 3.6 TB/s bidirectional aggregate = 1,800 GB/s unidirectional
    nvlinkBidirGBs: 3600,
    domainName: 'NVL72',
    domainGPUs: 72,
    sharpGen: null, // Undisclosed microarchitectural generation / SHARP spec
    nicModel: null, // Undisclosed NIC / IBGDA microarchitectural detail
    nicUnidirGBs: null,
    ibgdaSupported: null, // Undisclosed
    defaultNcclSMs: null, // Undisclosed NCCL channel default
  },
};

// ---------- Step 1: Physical Interconnect Bandwidth Ladder (Scale-Up vs Scale-Out) ----------
// All bandwidths use decimal SI GB/s (1 GB/s = 10^9 B/s) matching ../data.js.
// Single-direction tensor transfer time uses UNIDIRECTIONAL bandwidth:
//   time_us = (sizeMB * 1e6) / (unidirGBs * 1e9) * 1e6 = (sizeMB / unidirGBs) * 1000.
const INTERCONNECT_LINKS = [
  {
    id: 'ib_ndr',
    tier: 'scaleout',
    chipId: null,
    name: { zh: 'IB NDR 400G（跨机 Scale-Out）', en: 'IB NDR 400G (Scale-Out)' },
    short: { zh: 'IB NDR 400G', en: 'IB NDR 400G' },
    unidirGBs: 50,
    bidirGBs: 100,
    domain: { zh: '跨机房 / 万卡集群', en: 'Cross-node / Cluster' },
  },
  {
    id: 'pcie5',
    tier: 'host',
    chipId: null,
    name: { zh: 'PCIe Gen5 ×16（主机总线）', en: 'PCIe Gen5 ×16 (Host Bus)' },
    short: { zh: 'PCIe Gen5 ×16', en: 'PCIe Gen5 ×16' },
    unidirGBs: 64,
    bidirGBs: 128,
    domain: { zh: '机内主机总线', en: 'Intra-node Host' },
  },
  {
    id: 'ib_xdr',
    tier: 'scaleout',
    chipId: null,
    name: { zh: 'IB XDR 800G（跨机 Scale-Out）', en: 'IB XDR 800G (Scale-Out)' },
    short: { zh: 'IB XDR 800G', en: 'IB XDR 800G' },
    unidirGBs: 100,
    bidirGBs: 200,
    domain: { zh: '跨机房 / 万卡集群', en: 'Cross-node / Cluster' },
  },
  {
    id: 'nvl4',
    tier: 'scaleup',
    chipId: 'h100',
    name: { zh: 'NVLink 4 · H100 (NVL8)', en: 'NVLink 4 · H100 (NVL8)' },
    short: { zh: 'NVLink 4 (H100)', en: 'NVLink 4 (H100)' },
    unidirGBs: 450,
    bidirGBs: 900,
    domain: { zh: '8 卡全互联域', en: '8-GPU Domain' },
  },
  {
    id: 'nvl5',
    tier: 'scaleup',
    chipId: 'b200',
    name: { zh: 'NVLink 5 · B200 (NVL72)', en: 'NVLink 5 · B200 (NVL72)' },
    short: { zh: 'NVLink 5 (B200)', en: 'NVLink 5 (B200)' },
    unidirGBs: 900,
    bidirGBs: 1800,
    domain: { zh: '72 卡整机柜域', en: '72-GPU Rack Domain' },
  },
  {
    id: 'nvl6',
    tier: 'scaleup',
    chipId: 'rubin',
    name: { zh: 'NVLink 6 · Rubin (NVL72)', en: 'NVLink 6 · Rubin (NVL72)' },
    short: { zh: 'NVLink 6 (Rubin)', en: 'NVLink 6 (Rubin)' },
    unidirGBs: 1800,
    bidirGBs: 3600,
    domain: { zh: '72 卡整机柜域', en: '72-GPU Rack Domain' },
  },
];

function ladderMetrics(sizeMB, chipId) {
  const rows = INTERCONNECT_LINKS.map((link) => {
    const timeUs = (sizeMB / link.unidirGBs) * 1000;
    const vsPcie = link.unidirGBs / 64;
    const vsNdr = link.unidirGBs / 50;
    return {
      ...link,
      timeUs,
      vsPcie,
      vsNdr,
      selected: link.chipId === chipId,
    };
  });
  const maxTimeUs = Math.max(...rows.map((r) => r.timeUs));
  const selectedRow = rows.find((r) => r.chipId === chipId) || rows[3];
  const pcieRow = rows.find((r) => r.id === 'pcie5');
  const ndrRow = rows.find((r) => r.id === 'ib_ndr');
  return { sizeMB, chipId, rows, maxTimeUs, selectedRow, pcieRow, ndrRow };
}

// ---------- Step 2: Four Collective Primitives Tick-by-Tick (4 GPUs x 4 Shards) ----------
// Small exact integers so learners can verify every sum / gather / transpose by eye.
// Column sums: S0 = 1+2+0+1 = 4, S1 = 2+1+2+0 = 5, S2 = 0+3+1+2 = 6, S3 = 3+1+2+3 = 9.
const COLL_INIT_GRID = [
  [1, 2, 0, 3], // GPU 0
  [2, 1, 3, 1], // GPU 1
  [0, 2, 1, 2], // GPU 2
  [1, 0, 2, 3], // GPU 3
];
const COLL_SUMS = [4, 5, 6, 9];
const COLL_GATHER_INIT = [10, 20, 30, 40];

// Per-GPU single-direction wire traffic multiplier (multiples of tensor size S) for N GPUs.
// For All-Reduce:
//   Ring: each GPU sends 2*(N-1)/N * S bytes and receives 2*(N-1)/N * S bytes.
//         At N=4: 1.5 S send + 1.5 S recv. At N=72: 1.972 S send (~2.0 S asymptotically).
//   Tree (Double Binary Tree): ~2*(N-1)/N * S bandwidth-optimal (2*log2(N) latency steps).
//   NVSwitch SHARP: each GPU sends 1.0 S to switch + receives 1.0 S multicast back.
//         Saves (1 - 1 / 1.5) = 33.3% at N=4 and (1 - 1 / 1.9722) = 49.3% (~50% / 2x) at N=72!
function collectiveTraffic(op, topo, nGPUs = 4) {
  if (op === 'allreduce') {
    const ringSend = (2 * (nGPUs - 1)) / nGPUs;
    if (topo === 'sharp') {
      return {
        sendMult: 1.0,
        recvMult: 1.0,
        steps: 2,
        ringSendRef: ringSend,
        savingsVsRing: 1 - 1.0 / ringSend, // 1/3 at N=4, 35/71 (~49.3%) at N=72, -> 50% as N->inf
      };
    }
    if (topo === 'tree') {
      return {
        sendMult: ringSend,
        recvMult: ringSend,
        steps: 2 * Math.round(Math.log2(nGPUs)),
        ringSendRef: ringSend,
        savingsVsRing: 0,
      };
    }
    return {
      sendMult: ringSend,
      recvMult: ringSend,
      steps: 2 * (nGPUs - 1),
      ringSendRef: ringSend,
      savingsVsRing: 0,
    };
  }
  // All-Gather, Reduce-Scatter, All-to-All: (N-1)/N * S send + (N-1)/N * S recv in N-1 steps.
  const mult = (nGPUs - 1) / nGPUs;
  return {
    sendMult: mult,
    recvMult: mult,
    steps: nGPUs - 1,
    ringSendRef: mult,
    savingsVsRing: 0,
  };
}

function collectiveMaxTick(op, topo) {
  if (op === 'allreduce') {
    if (topo === 'sharp') return 2;
    if (topo === 'tree') return 4;
    return 6;
  }
  return 3;
}

// Simulate exact 4x4 grid state at any tick (0 .. maxTick) with active transfer metadata.
function collectiveState(op, topo, rawTick) {
  const maxTick = collectiveMaxTick(op, topo);
  const tick = Math.max(0, Math.min(maxTick, rawTick));
  const effTopo = op === 'allreduce' ? topo : op === 'alltoall' ? 'mesh' : 'ring';

  // Cell shape: { val: number|null, status: 'init'|'partial'|'done'|'empty'|'active', tag?: string }
  let grid = [];
  let transfers = []; // [{ from, to, shard, label }]
  let switchVals = null; // used in SHARP mode
  let phase = 'init';

  if (op === 'allreduce' && effTopo === 'ring') {
    grid = COLL_INIT_GRID.map((row) => row.map((v) => ({ val: v, status: 'init' })));
    for (let t = 1; t <= tick; t++) {
      transfers = [];
      if (t <= 3) {
        phase = 'rs';
        const prev = grid.map((row) => row.map((c) => c.val));
        for (let g = 0; g < 4; g++) {
          const s = (g - t + 4) % 4;
          const dst = (g + 1) % 4;
          grid[dst][s].val = prev[dst][s] + prev[g][s];
          grid[dst][s].status = t === 3 ? 'done' : 'partial';
          if (t === tick) transfers.push({ from: g, to: dst, shard: s, val: prev[g][s] });
        }
      } else {
        phase = 'ag';
        const k = t - 4;
        const prev = grid.map((row) => row.map((c) => c.val));
        for (let g = 0; g < 4; g++) {
          const s = (g - k + 4) % 4;
          const dst = (g + 1) % 4;
          grid[dst][s].val = prev[g][s];
          grid[dst][s].status = 'done';
          if (t === tick) transfers.push({ from: g, to: dst, shard: s, val: prev[g][s] });
        }
      }
    }
    if (tick === 0) phase = 'init';
    if (tick === maxTick) phase = 'done';
  } else if (op === 'allreduce' && effTopo === 'tree') {
    grid = COLL_INIT_GRID.map((row) => row.map((v) => ({ val: v, status: 'init' })));
    const p01 = COLL_INIT_GRID[0].map((v, s) => v + COLL_INIT_GRID[1][s]); // [3, 3, 3, 4]
    const p23 = COLL_INIT_GRID[2].map((v, s) => v + COLL_INIT_GRID[3][s]); // [1, 2, 3, 5]
    if (tick >= 1) {
      for (let s = 0; s < 4; s++) {
        grid[0][s] = { val: p01[s], status: 'partial' };
        grid[2][s] = { val: p23[s], status: 'partial' };
      }
      if (tick === 1) {
        phase = 'tree_r1';
        transfers = [
          { from: 1, to: 0, shard: -1, val: null },
          { from: 3, to: 2, shard: -1, val: null },
        ];
      }
    }
    if (tick >= 2) {
      for (let s = 0; s < 4; s++) grid[0][s] = { val: COLL_SUMS[s], status: 'done' };
      if (tick === 2) {
        phase = 'tree_r2';
        transfers = [{ from: 2, to: 0, shard: -1, val: null }];
      }
    }
    if (tick >= 3) {
      for (let s = 0; s < 4; s++) grid[2][s] = { val: COLL_SUMS[s], status: 'done' };
      if (tick === 3) {
        phase = 'tree_b1';
        transfers = [{ from: 0, to: 2, shard: -1, val: null }];
      }
    }
    if (tick >= 4) {
      for (let s = 0; s < 4; s++) {
        grid[1][s] = { val: COLL_SUMS[s], status: 'done' };
        grid[3][s] = { val: COLL_SUMS[s], status: 'done' };
      }
      phase = 'done';
      transfers = [
        { from: 0, to: 1, shard: -1, val: null },
        { from: 2, to: 3, shard: -1, val: null },
      ];
    }
  } else if (op === 'allreduce' && effTopo === 'sharp') {
    grid = COLL_INIT_GRID.map((row) => row.map((v) => ({ val: v, status: 'init' })));
    switchVals = null;
    if (tick === 1) {
      phase = 'sharp_reduce';
      switchVals = [...COLL_SUMS];
      transfers = [0, 1, 2, 3].map((g) => ({ from: g, to: 'switch', shard: -1, val: null }));
    } else if (tick >= 2) {
      phase = 'done';
      switchVals = [...COLL_SUMS];
      grid = [0, 1, 2, 3].map(() => COLL_SUMS.map((v) => ({ val: v, status: 'done' })));
      transfers = [0, 1, 2, 3].map((g) => ({ from: 'switch', to: g, shard: -1, val: null }));
    }
  } else if (op === 'reducescatter') {
    grid = COLL_INIT_GRID.map((row) => row.map((v) => ({ val: v, status: 'init' })));
    for (let t = 1; t <= tick; t++) {
      transfers = [];
      phase = 'rs';
      const prev = grid.map((row) => row.map((c) => c.val));
      for (let g = 0; g < 4; g++) {
        const s = (g - t + 4) % 4;
        const dst = (g + 1) % 4;
        grid[dst][s].val = prev[dst][s] + prev[g][s];
        grid[dst][s].status = t === 3 ? 'done' : 'partial';
        if (t === tick) transfers.push({ from: g, to: dst, shard: s, val: prev[g][s] });
      }
    }
    if (tick === maxTick) {
      phase = 'done';
      // Each GPU g keeps its own reduced shard S_g cleanly highlighted; others marked dimmed.
      for (let g = 0; g < 4; g++) {
        for (let s = 0; s < 4; s++) {
          if (s !== g) grid[g][s].status = 'dim';
        }
      }
    }
  } else if (op === 'allgather') {
    grid = [0, 1, 2, 3].map((g) =>
      [0, 1, 2, 3].map((s) => (s === g ? { val: COLL_GATHER_INIT[g], status: 'done' } : { val: null, status: 'empty' })),
    );
    for (let t = 1; t <= tick; t++) {
      transfers = [];
      phase = 'ag';
      const k = t - 1;
      for (let g = 0; g < 4; g++) {
        const s = (g - k + 4) % 4;
        const dst = (g + 1) % 4;
        grid[dst][s] = { val: COLL_GATHER_INIT[s], status: 'done' };
        if (t === tick) transfers.push({ from: g, to: dst, shard: s, val: COLL_GATHER_INIT[s] });
      }
    }
    if (tick === maxTick) phase = 'done';
  } else {
    // All-to-All: matrix transpose of 4x4 grid!
    // Initially GPU g holds tokens destined for GPU/Expert e in slot e: tag "g→e".
    grid = COLL_INIT_GRID.map((row, g) =>
      row.map((v, e) => ({
        val: v,
        src: g,
        dst: e,
        status: g === e ? 'done' : 'init',
      })),
    );
    for (let d = 1; d <= tick; d++) {
      transfers = [];
      phase = 'a2a';
      for (let g = 0; g < 4; g++) {
        const dst = (g + d) % 4;
        // GPU g sends its slot dst (orig value COLL_INIT_GRID[g][dst]) to GPU dst's slot g
        grid[dst][g] = {
          val: COLL_INIT_GRID[g][dst],
          src: g,
          dst,
          status: 'done',
        };
        if (d === tick) transfers.push({ from: g, to: dst, shard: g, val: COLL_INIT_GRID[g][dst] });
      }
    }
    if (tick === maxTick) phase = 'done';
  }

  const traffic4 = collectiveTraffic(op, effTopo, 4);
  const traffic72 = collectiveTraffic(op, effTopo, 72);
  return {
    op,
    topo: effTopo,
    tick,
    maxTick,
    phase,
    grid,
    transfers,
    switchVals,
    traffic4,
    traffic72,
  };
}

// ---------- Step 3: TP / PP / EP Parallelism & Communication Hotspots ----------
function parallelMetrics(mode, chipId, ppMicrobatches, epSkew) {
  const chip = CHIPS[chipId];
  const spec = CH4_CHIP_SPECS[chipId];
  const p = 4; // 4 GPUs in toy slice

  // TP: 1 Transformer layer, B*S = 2048 tokens, H = 8192, BF16 (2 B) => activation S = 33.554 MB
  const tpTensorMB = (2048 * 8192 * 2) / 1e6; // 33.554432 MB
  const tpRingSendMB = tpTensorMB * 1.5; // N=4 Ring All-Reduce send = 2*(3/4)*S = 1.5 S
  const tpNvlinkOneUs = (tpRingSendMB / spec.nvlinkUnidirGBs) * 1000;
  const tpNvlinkLayerUs = tpNvlinkOneUs * 2; // 2 All-Reduces per layer (Attn O + FFN Down)
  const tpNdrLayerUs = ((tpRingSendMB / 50) * 1000) * 2; // Over IB NDR 50 GB/s unidir
  const tpSlowdownRatio = tpNdrLayerUs / tpNvlinkLayerUs;

  // PP: 1F1B steady-state pipeline bubble = (p - 1) / (m + p - 1)
  const m = ppMicrobatches;
  const ppBubble = (p - 1) / (m + p - 1);
  const ppActive = 1 - ppBubble;
  const ppBaseBubble = (p - 1) / (4 + p - 1); // 3/7 = 42.86% at m=4

  // EP: 16 tokens dispatched to 4 experts (E0..E3 on GPU 0..3)
  const epBalanced = [4, 4, 4, 4];
  const epSkewed = [2, 10, 2, 2]; // GPU 1 gets 10/16 = 62.5% tokens
  const epCounts = epSkew === 'skewed' ? epSkewed : epBalanced;
  const epTotal = 16;
  const epAvg = epTotal / p; // 4
  const epMax = Math.max(...epCounts); // 4 or 10
  const epStragglerMult = epMax / epAvg; // 1.0x or 2.5x
  const epUtil = epTotal / (p * epMax); // 100% or 40%
  const epIdleShare = 1 - epUtil; // 0% or 60%

  return {
    mode,
    chipId,
    chip,
    spec,
    p,
    tpTensorMB,
    tpRingSendMB,
    tpNvlinkOneUs,
    tpNvlinkLayerUs,
    tpNdrLayerUs,
    tpSlowdownRatio,
    ppMicrobatches: m,
    ppBubble,
    ppActive,
    ppBaseBubble,
    epSkew,
    epCounts,
    epAvg,
    epMax,
    epStragglerMult,
    epUtil,
    epIdleShare,
  };
}

// ---------- Step 4: SM Contention (Why Communication Steals Compute) ----------
function smContentionMetrics(chipId, strategy, ncclSMs) {
  const chip = CHIPS[chipId];
  const spec = CH4_CHIP_SPECS[chipId];
  const totalSMs = chip.sms; // H100: 132, B200: 148, Rubin: 224
  const peakFp8Tflops = chip.fp8 * 1000; // 1979, 4500, 17500

  let commSMs = ncclSMs;
  let launchJitterUs = 24; // Traditional CPU-proxy RDMA doorbell latency
  let offloadDesc = null;

  if (strategy === 'nccl_sm') {
    commSMs = Math.max(4, Math.min(32, ncclSMs));
    launchJitterUs = 24;
  } else if (strategy === 'ce_sharp') {
    // Copy Engine DMA + NVSwitch SHARP reduction: 0-2 SMs for coordination (model 2 SMs).
    commSMs = 2;
    launchJitterUs = 14;
  } else {
    // DeepEP / NVSHMEM IBGDA: GPU warps ring NIC doorbells directly (~2 lightweight SMs),
    // eliminating CPU-proxy launch jitter for low-latency MoE All-to-All decode.
    commSMs = 2;
    launchJitterUs = 6;
  }

  const gemmSMs = totalSMs - commSMs;
  const smLossShare = commSMs / totalSMs;
  const gemmShare = gemmSMs / totalSMs;
  const effFp8Tflops = peakFp8Tflops * gemmShare;
  const lostFp8Tflops = peakFp8Tflops - effFp8Tflops;

  // Baseline comparison vs 16-SM NCCL
  const baseLossShare = 16 / totalSMs;
  const reclaimedSMs = Math.max(0, 16 - commSMs);

  return {
    chipId,
    chip,
    spec,
    strategy,
    totalSMs,
    commSMs,
    gemmSMs,
    smLossShare,
    gemmShare,
    peakFp8Tflops,
    effFp8Tflops,
    lostFp8Tflops,
    launchJitterUs,
    baseLossShare,
    reclaimedSMs,
    rubinUndisclosed: chipId === 'rubin',
    offloadDesc,
  };
}

// ---------- Step 5: Compute-Communication Overlap & DualPipe ----------
// Exact piecewise timeline simulation so drawn SVG boxes match makespan to 0.00 us.
const OVERLAP_COMP_US = 240; // Reference Transformer layer GEMM compute (us)
const OVERLAP_COMM_US = 160; // Reference collective communication (us)
const OVERLAP_LAUNCH_EPS_US = 4; // Per-extra-chunk launch/sync gap (us)

function overlapMetrics(schedMode, chunks) {
  const tComp = OVERLAP_COMP_US;
  const tComm = OVERLAP_COMM_US;
  const eps = OVERLAP_LAUNCH_EPS_US;
  const serialUs = tComp + tComm; // 400 us

  if (schedMode === 'dualpipe') {
    // DeepSeek-V3 DualPipe steady-state bidirectional window:
    // Compute blocks sum to EXACTLY 240 us (54 + 64 + 58 + 64 = 240 us, ending at 240 us).
    // Comm blocks sum to EXACTLY 160 us (4 x 40 us), ending at 252 us.
    // All metrics are derived directly from compBlocks and commBlocks so visual & math never drift!
    const compBlocks = [
      { id: 'attn_f', start: 0, end: 54, kind: 'fwd', label: 'Attn F' },
      { id: 'mlp_f', start: 54, end: 118, kind: 'fwd', label: 'MLP F' },
      { id: 'attn_b', start: 118, end: 176, kind: 'bwd', label: 'Attn B' },
      { id: 'mlp_b', start: 176, end: 240, kind: 'bwd', label: 'MLP B' },
    ];
    const commBlocks = [
      { id: 'disp_f', start: 10, end: 50, kind: 'comm_f', label: 'Disp F' },
      { id: 'comb_f', start: 68, end: 108, kind: 'comm_f', label: 'Comb F' },
      { id: 'disp_b', start: 126, end: 166, kind: 'comm_b', label: 'Disp B' },
      { id: 'comb_b', start: 212, end: 252, kind: 'comm_b', label: 'Comb B' },
    ];
    const compSumUs = compBlocks.reduce((acc, b) => acc + (b.end - b.start), 0); // exact 240 us
    const commSumUs = commBlocks.reduce((acc, b) => acc + (b.end - b.start), 0); // exact 160 us
    const compEndUs = Math.max(...compBlocks.map((b) => b.end)); // exact 240 us
    const commEndUs = Math.max(...commBlocks.map((b) => b.end)); // exact 252 us
    const makespanUs = Math.max(compEndUs, commEndUs); // exact 252 us
    const exposedUs = Math.max(0, makespanUs - compEndUs); // exact 12 us past compute
    const exposedShare = exposedUs / commSumUs; // exact 12/160 = 7.5%
    const hiddenShare = 1 - exposedShare; // exact 92.5%
    const speedup = serialUs / makespanUs; // 400 / 252 = 1.5873x
    return {
      schedMode,
      chunks: 4,
      tComp: compSumUs,
      tComm: commSumUs,
      serialUs,
      makespanUs,
      exposedUs,
      exposedShare,
      hiddenShare,
      speedup,
      launchOverheadUs: 0,
      compBlocks,
      commBlocks,
    };
  }

  // Chunked GEMM + Reduce-Scatter exact pipeline simulation
  const k = Math.max(1, Math.min(8, Math.round(chunks)));
  const cDur = tComp / k;
  const mDur = tComm / k;
  const compBlocks = [];
  const commBlocks = [];

  for (let i = 0; i < k; i++) {
    const cStart = i === 0 ? 0 : compBlocks[i - 1].end + eps;
    const cEnd = cStart + cDur;
    compBlocks.push({ id: `c${i}`, idx: i, start: cStart, end: cEnd, kind: 'comp', label: `C${i}` });

    const mStart = i === 0 ? cEnd : Math.max(cEnd, commBlocks[i - 1].end);
    const mEnd = mStart + mDur;
    commBlocks.push({ id: `m${i}`, idx: i, start: mStart, end: mEnd, kind: 'comm', label: `R${i}` });
  }

  const makespanUs = commBlocks[k - 1].end;
  const launchOverheadUs = (k - 1) * eps;
  const exposedUs = Math.max(0, makespanUs - tComp);
  const exposedShare = Math.min(1, exposedUs / tComm);
  const hiddenShare = 1 - exposedShare;
  const speedup = serialUs / makespanUs;

  return {
    schedMode,
    chunks: k,
    tComp,
    tComm,
    serialUs,
    makespanUs,
    exposedUs,
    exposedShare,
    hiddenShare,
    speedup,
    launchOverheadUs,
    compBlocks,
    commBlocks,
  };
}

// ---------- Step 6: Series Synthesis — Prefill-Decode (PD) Disaggregation ----------
// Matches Ch3 Step 6 Llama-3 70B GQA exact KV Cache formula:
//   bytesPerToken = 2 * 80 layers * 8 kv_heads * 128 d_head * bpe
//   FP16 (2B) = 327,680 B/tok; FP8 (1B) = 163,840 B/tok.
const PD_MODEL = {
  name: 'Llama-3 70B (TP8 · FP8 Weights)',
  paramsB: 70,
  layers: 80,
  nKvHeads: 8,
  dHead: 128,
  tp: 8,
  activeDecodeBatch: 16,
  itlSloMs: 50,
};

function pdFabricSpec(chipId, fabricId) {
  if (fabricId === 'ib_ndr') {
    return {
      id: 'ib_ndr',
      name: { zh: 'IB NDR 400G', en: 'IB NDR 400G' },
      unidirGBs: 50,
      bidirGBs: 100,
      tier: 'scaleout',
      inDomainPd: false,
    };
  }
  if (fabricId === 'ib_xdr') {
    return {
      id: 'ib_xdr',
      name: { zh: 'IB XDR 800G', en: 'IB XDR 800G' },
      unidirGBs: 100,
      bidirGBs: 200,
      tier: 'scaleout',
      inDomainPd: false,
    };
  }
  // Chip-aware NVLink option: H100 NVLink 4 (NVL8), B200 NVLink 5 (NVL72), Rubin NVLink 6 (NVL72)
  const spec = CH4_CHIP_SPECS[chipId];
  return {
    id: 'nvlink',
    name: {
      zh: `${spec.nvlinkGen} (${spec.domainName})`,
      en: `${spec.nvlinkGen} (${spec.domainName})`,
    },
    unidirGBs: spec.nvlinkUnidirGBs,
    bidirGBs: spec.nvlinkBidirGBs,
    tier: 'scaleup',
    inDomainPd: spec.domainGPUs >= PD_MODEL.tp * 2, // True on NVL72 (72 >= 16); false for 2xTP8 on NVL8 (8 GPUs total)
  };
}

function pdMetrics(chipId, pdMode, seqK, kvPrec, fabricId) {
  const chip = CHIPS[chipId];
  const fabric = pdFabricSpec(chipId, fabricId);
  const bpe = kvPrec === 'fp8' ? 1.0 : 2.0;
  const seqLen = seqK * 1024;
  const rails = PD_MODEL.tp; // TP=8: each GPU holds 1/8 KV shard (1 KV head) and ships over its own rail in parallel

  // Exact KV Cache bytes for 1 request (consistent with Ch3 Step 6)
  const bytesPerToken = 2 * PD_MODEL.layers * PD_MODEL.nKvHeads * PD_MODEL.dHead * bpe;
  const kvBytes = bytesPerToken * seqLen;
  const kvGB = kvBytes / 1e9; // decimal GB total across 8 GPUs
  const perGpuKvBytes = kvBytes / rails;
  const perGpuKvGB = perGpuKvBytes / 1e9;
  const aggUnidirGBs = fabric.unidirGBs * rails; // 8 parallel rails (1 per TP GPU)

  // Parallel 8-rail single-direction KV transfer time across chosen fabric (ms):
  //   time = perGpuKvBytes / (unidirGBs_per_gpu) = kvBytes / (8 * unidirGBs_per_gpu)
  const rawTransferMs = (perGpuKvBytes / (fabric.unidirGBs * 1e9)) * 1e3;
  const kvTransferMs = pdMode === 'disagg' ? rawTransferMs : 0;

  // Prefill linear-layer FLOPs (2 * P * tokens, excluding quadratic attention FLOPs) on 8-GPU TP8 at 60% MFU (ms)
  const prefillFlops = 2 * PD_MODEL.paramsB * 1e9 * seqLen;
  const effClusterFlopsPerSec = PD_MODEL.tp * chip.fp8 * 1e15 * 0.6;
  const prefillComputeMs = (prefillFlops / effClusterFlopsPerSec) * 1e3;

  // Steady-state Decode ITL on 8-GPU TP8 node (bandwidth-bound, Ch1!):
  // Each GPU reads 70B/8 = 8.75 GB weights + (batch * kvGB / 8) KV cache at 70% effective HBM bw + 4 ms TP sync.
  const weightsPerGpuGB = PD_MODEL.paramsB / PD_MODEL.tp; // 8.75 GB
  const kvBatchPerGpuGB = (kvGB * PD_MODEL.activeDecodeBatch) / PD_MODEL.tp;
  const effHbmGBs = chip.bwTBs * 1000 * 0.7;
  const baseItlMs = ((weightsPerGpuGB + kvBatchPerGpuGB) / effHbmGBs) * 1000 + 4.0;

  // In Colocated mode, an incoming Prefill hijacks compute and stalls active Decode users!
  const colocatedItlP99Ms = baseItlMs + prefillComputeMs;
  const itlP99Ms = pdMode === 'colocated' ? colocatedItlP99Ms : baseItlMs;
  const ttftMs = pdMode === 'colocated' ? prefillComputeMs + baseItlMs : prefillComputeMs + kvTransferMs;
  const sloViolated = itlP99Ms > PD_MODEL.itlSloMs;

  // Compare FP16 vs FP8 KV transfer on same 8-rail fabric for clear Ch3 callback
  const fp16PerGpuBytes = (2 * PD_MODEL.layers * PD_MODEL.nKvHeads * PD_MODEL.dHead * 2.0 * seqLen) / rails;
  const fp16TransferMs = (fp16PerGpuBytes / (fabric.unidirGBs * 1e9)) * 1e3;
  const fp8TransferMs = fp16TransferMs / 2;

  return {
    chipId,
    chip,
    pdMode,
    seqK,
    seqLen,
    kvPrec,
    bpe,
    fabricId: fabric.id,
    fabric,
    rails,
    aggUnidirGBs,
    bytesPerToken,
    kvBytes,
    kvGB,
    perGpuKvBytes,
    perGpuKvGB,
    rawTransferMs,
    kvTransferMs,
    prefillComputeMs,
    baseItlMs,
    colocatedItlP99Ms,
    itlP99Ms,
    ttftMs,
    itlSloMs: PD_MODEL.itlSloMs,
    sloViolated,
    fp16TransferMs,
    fp8TransferMs,
  };
}
