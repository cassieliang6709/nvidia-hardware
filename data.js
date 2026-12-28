// Numbers and arithmetic only. No DOM, so scripts/check.mjs can load it in Node.

// Toy matmul: 4 output rows, 4 inputs, up to 4 tokens. Every value is exact in FP8 and FP4.
const TOY = {
  W: [
    [3, 1, 0, 2],
    [0, 4, 1, 0],
    [2, 0, 3, 1],
    [1, 2, 0, 4],
  ],
  // One row per token. Token 0 is the one the whole story follows.
  X: [
    [1, 2, 3, 1],
    [2, 0, 1, 1],
    [0, 1, 1, 2],
    [1, 1, 0, 1],
  ],
};

const SCENES = {
  decode: { toyTokens: 1, realTokens: 1 },
  prefill: { toyTokens: 4, realTokens: 2048 },
};

// Load-to-use latency on H100 at 1.83 GHz, from the ns figures in arXiv 2608.15764:
// L1 17 ns, L2 145 ns, HBM 353 ns. No comparable B200 or Rubin measurement was found.
const LATENCY = { hbm: 646, l2: 265, smem: 31, tc: 1 };

const MODEL_BYTES = 70e9; // a 70B model at FP8

// null means NVIDIA has not published the figure (or we could not find it).
const CHIPS = {
  h100: {
    name: 'H100',
    full: 'H100 SXM5',
    arch: 'Hopper',
    year: 2022,
    hbmGB: 80,
    hbmType: 'HBM3',
    stacks: 5,
    bwTBs: 3.35,
    l2MB: 50,
    sms: 132,
    dies: 1,
    smemKB: 256,
    rfKB: 256,
    accumulator: 'rf',
    tmemKB: null,
    fp8: 1.979,
    fp4: null,
    sparse: { fmt: 'FP8', dense: 1.979, sparse: 3.958 },
    linkTBs: 0.9,
    domain: 8,
    tdpW: 700,
  },
  b200: {
    name: 'B200',
    full: 'B200 SXM',
    arch: 'Blackwell',
    year: 2024,
    hbmGB: 180,
    hbmType: 'HBM3e',
    stacks: 8,
    bwTBs: 8,
    l2MB: null,
    sms: 148,
    dies: 2,
    smemKB: 256,
    rfKB: 256,
    accumulator: 'tmem',
    tmemKB: 256,
    fp8: 4.5,
    fp4: 9,
    sparse: { fmt: 'FP4', dense: 9, sparse: 18 },
    linkTBs: 1.8,
    domain: 72,
    tdpW: 1000,
  },
  rubin: {
    name: 'Rubin',
    full: 'Rubin GPU',
    arch: 'Rubin',
    year: 2026,
    hbmGB: 288,
    hbmType: 'HBM4',
    stacks: 8,
    bwTBs: 22,
    l2MB: null,
    sms: 224,
    dies: 2,
    smemKB: null,
    rfKB: null,
    accumulator: 'tmem',
    tmemKB: null,
    fp8: 17.5,
    fp4: 35,
    sparse: { fmt: 'NVFP4', dense: 35, sparse: 50 },
    linkTBs: 3.6,
    domain: 72,
    tdpW: null,
  },
};
const CHIP_IDS = Object.keys(CHIPS);

// 2:4 sparsity keeps the two largest weights in every group of four.
function keepMask(row) {
  const kept = row
    .map((value, i) => ({ size: Math.abs(value), i }))
    .sort((a, b) => b.size - a.size || a.i - b.i)
    .slice(0, 2)
    .map((entry) => entry.i);
  return row.map((_, i) => kept.includes(i));
}

function rowTerms(r, token, sparse) {
  const mask = keepMask(TOY.W[r]);
  return TOY.W[r].map((w, i) => ({
    w,
    x: TOY.X[token][i],
    kept: !sparse || mask[i],
  }));
}

function outputValue(r, token, sparse) {
  return rowTerms(r, token, sparse).reduce((sum, t) => sum + (t.kept ? t.w * t.x : 0), 0);
}

// FLOP per byte at which compute time equals memory time.
function kneeOf(chip) {
  return (chip.fp8 * 1000) / chip.bwTBs;
}

// Each 1-byte FP8 weight is used once per token: one multiply plus one add.
function intensityOf(tokens) {
  return 2 * tokens;
}

function breakEvenTokens(chip) {
  return Math.ceil(kneeOf(chip) / 2);
}

function utilization(chip, tokens) {
  return Math.min(1, intensityOf(tokens) / kneeOf(chip));
}

// Multiply-adds the whole chip could finish while HBM streams `bytes`.
function macBudget(chip, bytes) {
  return Math.round((bytes * kneeOf(chip)) / 2);
}

// One forward pass of the 70B model, counting weight reads only (no KV cache, no overhead).
function passTimes(chip, tokens) {
  return {
    memoryMs: (MODEL_BYTES / (chip.bwTBs * 1e12)) * 1e3,
    computeMs: ((2 * MODEL_BYTES * tokens) / (chip.fp8 * 1e15)) * 1e3,
  };
}

function decodeCeiling(chip) {
  return (chip.bwTBs * 1e12) / MODEL_BYTES;
}
