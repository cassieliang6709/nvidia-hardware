// Chapter 3 data, format specs, and pure math models.
// No DOM, so scripts/check.mjs can load it alongside ../data.js in Node.

// Precision hardware specs per chip. null = undisclosed by NVIDIA (or not natively supported).
const CH3_CHIP_SPECS = {
  h100: {
    bf16Dense: 989, // TFLOPS
    fp8Dense: 1979,
    fp4Dense: null, // No native FP4 Tensor Core on Hopper
    nativeFp4: false,
    hwBlockScale: false,
    fp8AccumBits: 14, // ~14-bit mantissa precision (13 explicit bits) per DeepSeek-V3 §3.3.2
    cudaOpsT: 30.9, // 132 SMs * 128 CUDA cores * 1.83 GHz (~30.9 TOPS scalar INT/FP32 issue)
    hbmUsableGB: 80,
    hbmPhysicalGB: 80,
  },
  b200: {
    bf16Dense: 2250,
    fp8Dense: 4500,
    fp4Dense: 9000,
    nativeFp4: true,
    hwBlockScale: true, // Hardware-fused 1x16 FP8 E4M3 block scaling in tcgen05
    fp8AccumBits: 24, // Full IEEE FP32 accumulation in Blackwell TMEM
    cudaOpsT: 35.0, // 148 SMs * 128 CUDA cores * ~1.85 GHz (illustrative unpack throughput)
    hbmUsableGB: 180,
    hbmPhysicalGB: 192,
  },
  rubin: {
    bf16Dense: null, // Undisclosed by NVIDIA
    fp8Dense: 17500,
    fp4Dense: 35000,
    nativeFp4: true,
    hwBlockScale: true,
    fp8AccumBits: null, // Undisclosed microarchitecture detail
    cudaOpsT: null, // Undisclosed per-SM CUDA Core count & clock
    hbmUsableGB: 288,
    hbmPhysicalGB: 288,
  },
};

// ---------- Step 1: Floating-Point Bit Anatomy ----------
const FLOAT_FORMATS = {
  fp32: {
    id: 'fp32',
    name: 'FP32',
    spec: '1 + 8 + 23',
    total: 32,
    s: 1,
    e: 8,
    m: 23,
    bias: 127,
    hasInf: true,
    nanRule: 'ieee', // e == all 1s, m != 0
    maxFinite: 3.4028234663852886e38,
    minSub: 2 ** -149,
    defaultBits: '00111111101000000000000000000000', // 1.25
    role: {
      zh: '主权重副本、优化器状态与高精度累加器',
      en: 'Master weights, optimizer states & high-precision accumulators',
    },
  },
  bf16: {
    id: 'bf16',
    name: 'BF16',
    spec: '1 + 8 + 7',
    total: 16,
    s: 1,
    e: 8,
    m: 7,
    bias: 127,
    hasInf: true,
    nanRule: 'ieee',
    maxFinite: (2 - 2 ** -7) * 2 ** 127,
    minSub: 2 ** -133,
    defaultBits: '0011111110100000', // 1.25
    role: {
      zh: '与 FP32 同等指数范围，训练默认激活/权重格式（无需 Loss Scaling）',
      en: 'Matches FP32 exponent range; default training format (no loss scaling)',
    },
  },
  fp16: {
    id: 'fp16',
    name: 'FP16',
    spec: '1 + 5 + 10',
    total: 16,
    s: 1,
    e: 5,
    m: 10,
    bias: 15,
    hasInf: true,
    nanRule: 'ieee',
    maxFinite: 65504,
    minSub: 2 ** -24,
    defaultBits: '0011110100000000', // 1.25
    role: {
      zh: '尾数比 BF16 细 8×，但上限仅 65,504，训练易溢出',
      en: '8× finer mantissa than BF16, but caps at 65,504—prone to overflow',
    },
  },
  fp8_e4m3: {
    id: 'fp8_e4m3',
    name: 'FP8 E4M3',
    spec: '1 + 4 + 3',
    total: 8,
    s: 1,
    e: 4,
    m: 3,
    bias: 7,
    hasInf: false,
    nanRule: 'e4m3', // OCP FP8: NO Infinity; only S.1111.111 is NaN; S.1111.110 = ±448
    maxFinite: 448,
    minSub: 2 ** -9,
    defaultBits: '00111010', // 1.25
    role: {
      zh: '放弃 Inf、多留 1 位尾数（上限 448），专用于前向权重与激活',
      en: 'Drops Inf for an extra mantissa bit (max 448); built for weights & activations',
    },
  },
  fp8_e5m2: {
    id: 'fp8_e5m2',
    name: 'FP8 E5M2',
    spec: '1 + 5 + 2',
    total: 8,
    s: 1,
    e: 5,
    m: 2,
    bias: 15,
    hasInf: true,
    nanRule: 'ieee',
    maxFinite: 57344,
    minSub: 2 ** -16,
    defaultBits: '00111101', // 1.25
    role: {
      zh: '沿用 FP16 5 位指数（上限 57,344），动态范围宽，专用于反向梯度',
      en: 'Shares FP16’s 5-bit exponent (max 57,344); wide dynamic range for gradients',
    },
  },
  nvfp4: {
    id: 'nvfp4',
    name: 'NVFP4 E2M1',
    spec: '1 + 2 + 1',
    total: 4,
    s: 1,
    e: 2,
    m: 1,
    bias: 1,
    hasInf: false,
    nanRule: 'none', // All 16 patterns are finite: ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}
    maxFinite: 6,
    minSub: 0.5,
    defaultBits: '0011', // 1.5
    role: {
      zh: '无 Inf/NaN，全部 16 个编码都是有限值 ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}，靠两级缩放撑起动态范围',
      en: 'No Inf/NaN—all 16 codes are finite ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}; relies on 2-level scaling',
    },
  },
};

const FLOAT_FORMAT_IDS = Object.keys(FLOAT_FORMATS);

function bitsFromString(str) {
  return [...str].map((ch) => (ch === '1' ? 1 : 0));
}

function bitsToString(arr) {
  return arr.map((b) => (b ? '1' : '0')).join('');
}

function makePresetBits(fmtId, preset) {
  const f = FLOAT_FORMATS[fmtId];
  const eOnes = '1'.repeat(f.e);
  const eZeros = '0'.repeat(f.e);
  const mZeros = '0'.repeat(f.m);
  const mOnes = '1'.repeat(f.m);
  if (preset === 'one') {
    const eStr = f.bias.toString(2).padStart(f.e, '0');
    return bitsFromString('0' + eStr + mZeros);
  }
  if (preset === 'max') {
    if (f.nanRule === 'e4m3') {
      return bitsFromString('0' + eOnes + '1'.repeat(f.m - 1) + '0');
    }
    if (f.nanRule === 'none') {
      return bitsFromString('0' + eOnes + mOnes);
    }
    const eMax = ((1 << f.e) - 2).toString(2).padStart(f.e, '0');
    return bitsFromString('0' + eMax + mOnes);
  }
  if (preset === 'minSub') {
    return bitsFromString('0' + eZeros + '0'.repeat(f.m - 1) + '1');
  }
  // 'special': NaN for IEEE/E4M3 formats; -0.0 for NVFP4 (which has no Inf/NaN!)
  if (f.nanRule === 'none') {
    return bitsFromString('1' + eZeros + mZeros); // -0.0
  }
  if (f.nanRule === 'e4m3') {
    return bitsFromString('0' + eOnes + mOnes); // S.1111.111 = NaN
  }
  return bitsFromString('0' + eOnes + '1' + '0'.repeat(f.m - 1)); // canonical quiet NaN
}

function matchPreset(fmtId, bits) {
  const cur = bitsToString(bits);
  for (const p of ['one', 'max', 'minSub', 'special']) {
    if (bitsToString(makePresetBits(fmtId, p)) === cur) return p;
  }
  return null;
}

function decodeFloatBits(fmtId, bits) {
  const f = FLOAT_FORMATS[fmtId];
  const sign = bits[0] ? 1 : 0;
  let exp = 0;
  for (let i = 0; i < f.e; i++) exp = (exp << 1) | (bits[1 + i] ? 1 : 0);
  let mant = 0;
  for (let i = 0; i < f.m; i++) mant = (mant << 1) | (bits[1 + f.e + i] ? 1 : 0);

  const maxE = (1 << f.e) - 1;
  const maxM = (1 << f.m) - 1;
  const mantDenom = 1 << f.m;
  const mantFrac = mant / mantDenom;
  const signVal = sign ? -1 : 1;

  if (f.nanRule === 'ieee' && exp === maxE) {
    if (mant === 0) {
      return {
        fmt: f,
        sign,
        exp,
        mant,
        mantFrac,
        kind: 'inf',
        value: sign ? -Infinity : Infinity,
        expPower: null,
        effectiveMant: null,
        preset: matchPreset(fmtId, bits),
      };
    }
    return {
      fmt: f,
      sign,
      exp,
      mant,
      mantFrac,
      kind: 'nan',
      value: NaN,
      expPower: null,
      effectiveMant: null,
      preset: matchPreset(fmtId, bits),
    };
  }

  if (f.nanRule === 'e4m3' && exp === maxE && mant === maxM) {
    return {
      fmt: f,
      sign,
      exp,
      mant,
      mantFrac,
      kind: 'nan',
      value: NaN,
      expPower: null,
      effectiveMant: null,
      preset: matchPreset(fmtId, bits),
    };
  }

  if (exp === 0) {
    if (mant === 0) {
      return {
        fmt: f,
        sign,
        exp,
        mant,
        mantFrac: 0,
        kind: 'zero',
        value: sign ? -0 : 0,
        expPower: 1 - f.bias,
        effectiveMant: 0,
        preset: matchPreset(fmtId, bits),
      };
    }
    const expPower = 1 - f.bias;
    const value = signVal * 2 ** expPower * mantFrac;
    return {
      fmt: f,
      sign,
      exp,
      mant,
      mantFrac,
      kind: 'subnormal',
      value,
      expPower,
      effectiveMant: mantFrac,
      preset: matchPreset(fmtId, bits),
    };
  }

  const expPower = exp - f.bias;
  const effectiveMant = 1 + mantFrac;
  const value = signVal * 2 ** expPower * effectiveMant;
  return {
    fmt: f,
    sign,
    exp,
    mant,
    mantFrac,
    kind: 'normal',
    value,
    expPower,
    effectiveMant,
    preset: matchPreset(fmtId, bits),
  };
}

// Precompute exact sorted finite value codebooks for NVFP4 E2M1 and FP8 E4M3.
function buildFiniteCodebook(fmtId) {
  const f = FLOAT_FORMATS[fmtId];
  const n = 1 << f.total;
  const vals = new Set();
  for (let code = 0; code < n; code++) {
    const bits = [];
    for (let b = f.total - 1; b >= 0; b--) bits.push((code >> b) & 1);
    const d = decodeFloatBits(fmtId, bits);
    if (d.kind === 'zero' || d.kind === 'subnormal' || d.kind === 'normal') {
      vals.add(d.value === 0 ? 0 : d.value);
    }
  }
  return [...vals].sort((a, b) => a - b);
}

const NVFP4_CODEBOOK = buildFiniteCodebook('nvfp4'); // 15 distinct values: -6..+6
const E4M3_CODEBOOK = buildFiniteCodebook('fp8_e4m3'); // 239 distinct finite values: -448..+448
const E4M3_POS_CODEBOOK = E4M3_CODEBOOK.filter((v) => v > 0); // positive scales for NVFP4 2-level scaling

function nearestInTable(value, table) {
  let lo = 0;
  let hi = table.length - 1;
  if (value <= table[0]) return table[0];
  if (value >= table[hi]) return table[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (table[mid] <= value) lo = mid;
    else hi = mid;
  }
  const dLo = Math.abs(value - table[lo]);
  const dHi = Math.abs(table[hi] - value);
  return dLo <= dHi ? table[lo] : table[hi];
}

// ---------- Step 2: Quantization Math & Outlier Collapse ----------
// 7 realistic small activations + 1 user-controlled outlier slot (0.5 .. 12.0).
const OUTLIER_NORMAL = [0.45, -0.78, 0.18, 0.82, -0.35, 0.62, -0.24];

function quantizeSingle(x, scale, fmtId) {
  if (scale === 0) return { q: 0, xHat: 0 };
  const norm = x / scale;
  let q;
  if (fmtId === 'int4') {
    const rounded = norm >= 0 ? Math.floor(norm + 0.5) : -Math.floor(-norm + 0.5);
    q = Math.max(-7, Math.min(7, rounded));
  } else if (fmtId === 'nvfp4') {
    q = nearestInTable(norm, NVFP4_CODEBOOK);
  } else {
    q = nearestInTable(norm, E4M3_CODEBOOK);
  }
  const cleanQ = q === 0 ? 0 : q;
  const xHat = cleanQ * scale;
  return { q: cleanQ, xHat: xHat === 0 ? 0 : xHat };
}

function outlierMetrics(outlierVal, fmtId) {
  const xs = [...OUTLIER_NORMAL, outlierVal];
  const qMax = fmtId === 'int4' ? 7 : fmtId === 'nvfp4' ? 6 : 448;
  const absMax = Math.max(...xs.map(Math.abs));
  const scale = absMax / qMax;

  let err2 = 0;
  let sig2 = 0;
  let normErr2 = 0;
  let normSig2 = 0;
  let maxAbsErr = 0;
  let zeroedCount = 0;

  const items = xs.map((x, idx) => {
    const isOutlier = idx === 7;
    const { q, xHat } = quantizeSingle(x, scale, fmtId);
    const absErr = Math.abs(x - xHat);
    const zeroed = !isOutlier && x !== 0 && xHat === 0;
    if (zeroed) zeroedCount += 1;
    if (absErr > maxAbsErr) maxAbsErr = absErr;
    err2 += absErr * absErr;
    sig2 += x * x;
    if (!isOutlier) {
      normErr2 += absErr * absErr;
      normSig2 += x * x;
    }
    return { idx, x, q, xHat, absErr, zeroed, isOutlier };
  });

  const mse = err2 / xs.length;
  const sqnrDb = err2 > 1e-18 ? 10 * Math.log10(sig2 / err2) : 99.9;
  const normalSqnrDb = normErr2 > 1e-18 ? 10 * Math.log10(normSig2 / normErr2) : 99.9;

  return {
    fmtId,
    outlierVal,
    qMax,
    absMax,
    scale,
    items,
    zeroedCount,
    normalTotal: OUTLIER_NORMAL.length,
    maxAbsErr,
    mse,
    sqnrDb,
    normalSqnrDb,
  };
}

// ---------- Step 3: Fine-Grained Scaling (Per-Tensor -> Per-Channel -> NVFP4 2-Level -> DeepSeek-V3 FP8 Block) ----------
// 2 rows (channels) x 32 cols = 64 elements; sharp outlier 11.50 at (row 0, col 2) inside Block 0.
const SCALING_TILE = [
  0.42, -0.61, 11.5, 0.28, -0.74, 0.53, -0.19, 0.67,
  -0.48, 0.35, -0.81, 0.22, 0.59, -0.33, 0.76, -0.44,
  0.51, -0.29, 0.64, -0.72, 0.38, -0.55, 0.83, -0.17,
  0.46, -0.68, 0.31, -0.52, 0.79, -0.26, 0.41, -0.63,
  -0.37, 0.71, -0.24, 0.58, -0.82, 0.44, -0.66, 0.29,
  0.75, -0.51, 0.33, -0.77, 0.49, -0.18, 0.62, -0.43,
  0.27, -0.69, 0.54, -0.36, 0.81, -0.47, 0.39, -0.62,
  0.68, -0.21, -0.58, 0.45, -0.34, 0.32, -0.73, 0.5,
];
const SCALING_OUTLIER_IDX = 2;

const SCALING_SCHEMES = {
  per_tensor: {
    id: 'per_tensor',
    elemBits: 4,
    effBitsProd: 4.0, // + negligible 1 FP32 per tensor
    effBitsFormula: '4 + 32/N ≈ 4.00',
    numGroupsToy: 1,
    blastElems: 64,
    scaleType: { zh: '1 个全局 FP32 Scale', en: '1 global FP32 scale' },
  },
  per_channel: {
    id: 'per_channel',
    elemBits: 4,
    effBitsProd: 4 + 32 / 4096,
    effBitsFormula: '4 + 32/4096 ≈ 4.01',
    numGroupsToy: 2,
    blastElems: 32,
    scaleType: { zh: '每行（Channel）1 个 FP32 Scale', en: '1 FP32 scale per row/channel' },
  },
  nvfp4: {
    id: 'nvfp4',
    elemBits: 4,
    effBitsProd: 4 + 8 / 16, // exact 4.5 bits/elem (+ negligible global FP32)
    effBitsFormula: '4 + 8/16 = 4.50',
    numGroupsToy: 4,
    blastElems: 16,
    scaleType: {
      zh: '1×16 微块 FP8 E4M3 Scale + 全局 FP32 Scale（Blackwell 硬件融合）',
      en: '1×16 micro-block FP8 E4M3 scale + global FP32 scale (Blackwell HW-fused)',
    },
  },
  ds_block: {
    id: 'ds_block',
    elemBits: 8,
    effBitsProd: 8 + 32 / 128, // 8.25 bits/elem for 1x128 activation tiles (weights: 8 + 32/16384 = 8.002)
    effBitsWeight: 8 + 32 / (128 * 128),
    effBitsFormula: '8 + 32/128 = 8.25',
    numGroupsToy: 4,
    blastElems: 16,
    scaleType: {
      zh: 'FP8 E4M3 分块 + FP32 Scale（生产：1×128 激活 / 128×128 权重）',
      en: 'FP8 E4M3 blocks + FP32 scale (prod: 1×128 act / 128×128 weight)',
    },
  },
};

function scalingMetrics(schemeId) {
  const scheme = SCALING_SCHEMES[schemeId];
  const n = SCALING_TILE.length; // 64
  const xHat = new Array(n);
  const scales = [];
  let globalScale = null;

  if (schemeId === 'per_tensor') {
    const s = Math.max(...SCALING_TILE.map(Math.abs)) / 6;
    scales.push({ group: 0, scale: s, affected: true });
    for (let i = 0; i < n; i++) {
      xHat[i] = nearestInTable(SCALING_TILE[i] / s, NVFP4_CODEBOOK) * s;
    }
  } else if (schemeId === 'per_channel') {
    for (let r = 0; r < 2; r++) {
      const start = r * 32;
      const slice = SCALING_TILE.slice(start, start + 32);
      const sr = Math.max(...slice.map(Math.abs)) / 6;
      scales.push({ group: r, scale: sr, affected: r === 0 });
      for (let c = 0; c < 32; c++) {
        xHat[start + c] = nearestInTable(slice[c] / sr, NVFP4_CODEBOOK) * sr;
      }
    }
  } else if (schemeId === 'nvfp4') {
    // Blackwell NVFP4 Two-Level Scaling: global FP32 scale + 1x16 local FP8 E4M3 scale.
    const tensorMax = Math.max(...SCALING_TILE.map(Math.abs));
    globalScale = tensorMax / (6 * 448);
    for (let b = 0; b < 4; b++) {
      const start = b * 16;
      const slice = SCALING_TILE.slice(start, start + 16);
      const blkMax = Math.max(...slice.map(Math.abs));
      const idealLocal = blkMax / 6 / globalScale;
      const fp8Local = nearestInTable(idealLocal, E4M3_POS_CODEBOOK);
      const effScale = globalScale * fp8Local;
      scales.push({ group: b, scale: effScale, fp8Local, affected: b === 0 });
      for (let j = 0; j < 16; j++) {
        xHat[start + j] = nearestInTable(slice[j] / effScale, NVFP4_CODEBOOK) * effScale;
      }
    }
  } else {
    // DeepSeek-V3 FP8 E4M3 block scaling (toy illustrates 1x16 blocks; prod is 1x128 act / 128x128 weight).
    for (let b = 0; b < 4; b++) {
      const start = b * 16;
      const slice = SCALING_TILE.slice(start, start + 16);
      const sb = Math.max(...slice.map(Math.abs)) / 448;
      scales.push({ group: b, scale: sb, affected: b === 0 });
      for (let j = 0; j < 16; j++) {
        xHat[start + j] = nearestInTable(slice[j] / sb, E4M3_CODEBOOK) * sb;
      }
    }
  }

  let err2 = 0;
  let sig2 = 0;
  let normErr2 = 0;
  let normSig2 = 0;
  let zeroed = 0;
  const cells = SCALING_TILE.map((x, i) => {
    const absErr = Math.abs(x - xHat[i]);
    const isOutlier = i === SCALING_OUTLIER_IDX;
    err2 += absErr * absErr;
    sig2 += x * x;
    if (!isOutlier) {
      normErr2 += absErr * absErr;
      normSig2 += x * x;
      if (xHat[i] === 0 && x !== 0) zeroed += 1;
    }
    const group =
      schemeId === 'per_tensor' ? 0 : schemeId === 'per_channel' ? Math.floor(i / 32) : Math.floor(i / 16);
    const affected = scales[group].affected;
    return { idx: i, row: Math.floor(i / 32), col: i % 32, group, x, xHat: xHat[i], absErr, isOutlier, affected, zeroed: !isOutlier && xHat[i] === 0 };
  });

  const sqnrDb = 10 * Math.log10(sig2 / err2);
  const normalSqnrDb = 10 * Math.log10(normSig2 / normErr2);
  const relL2 = Math.sqrt(err2 / sig2);

  return {
    schemeId,
    scheme,
    globalScale,
    scales,
    cells,
    sqnrDb,
    normalSqnrDb,
    relL2,
    zeroed,
    normalTotal: n - 1,
    effBits: scheme.effBitsProd,
  };
}

// ---------- Step 4: W4A16 vs W8A8 vs W4A4 (Decode vs Prefill & Unpack Tax) ----------
// Representative Llama-3 70B FFN projection: K = 8192, N = 28672 (234.88M weights).
const REGIME_LAYER = { K: 8192, N: 28672 };
const REGIME_MODES = {
  decode: { id: 'decode', M: 1 },
  prefill: { id: 'prefill', M: 2048 },
};

function regimeMetrics(chipId, regimeId) {
  const chip = CHIPS[chipId];
  const spec = CH3_CHIP_SPECS[chipId];
  const M = REGIME_MODES[regimeId].M;
  const { K, N } = REGIME_LAYER;
  const wElems = K * N; // 234,881,024
  const flops = 2 * M * K * N;
  const bwBs = chip.bwTBs * 1e12;
  // Number of M-tiles that must reload/re-unpack weights in a tiled GEMM (BM = 128).
  const mTiles = Math.max(1, Math.ceil(M / 128));
  // Fast Marlin-style LOP3+FP16 unpack costs ~1.5 scalar CUDA Core ops per weight per M-tile.
  const unpackOpsPerTile = wElems * 1.5;

  const formats = [
    {
      id: 'bf16',
      name: 'BF16 (W16A16)',
      wBytesPerElem: 2.0,
      aBytesPerElem: 2.0,
      tcTflops: spec.bf16Dense,
      needsUnpack: false,
      native: true,
    },
    {
      id: 'w4a16',
      name: 'W4A16',
      wBytesPerElem: 0.5 + 2 / 128, // 4-bit weight + group-128 FP16 scale
      aBytesPerElem: 2.0,
      tcTflops: spec.bf16Dense, // Dequants to BF16 -> runs on BF16 Tensor Core!
      needsUnpack: true,
      native: true,
    },
    {
      id: 'w8a8',
      name: 'W8A8 (FP8)',
      wBytesPerElem: 1.0 + 4 / (128 * 128), // FP8 + 128x128 FP32 scale
      aBytesPerElem: 1.0,
      tcTflops: spec.fp8Dense,
      needsUnpack: false,
      native: true,
    },
    {
      id: 'w4a4',
      name: 'W4A4 (NVFP4)',
      wBytesPerElem: 4.5 / 8, // 4-bit + 1x16 FP8 E4M3 scale = 4.5 bits/elem
      aBytesPerElem: 4.5 / 8,
      tcTflops: spec.nativeFp4 ? spec.fp4Dense : spec.fp8Dense, // H100 lacks native FP4 TC -> software unpack to FP8
      needsUnpack: !spec.nativeFp4,
      native: spec.nativeFp4,
    },
  ];

  const rows = formats.map((f) => {
    const weightBytes = wElems * f.wBytesPerElem;
    const actBytes = (M * K + M * N) * f.aBytesPerElem;
    const hbmUs = ((weightBytes + actBytes) / bwBs) * 1e6;

    // On Rubin, BF16 TC peak and per-SM CUDA Core count are undisclosed -> mark Prefill BF16/W4A16 compute honestly.
    const computeUndisclosed = f.tcTflops === null || (f.needsUnpack && spec.cudaOpsT === null);
    let tcUs = null;
    let unpackUs = 0;
    let totalUs = null;

    if (!computeUndisclosed) {
      tcUs = (flops / (f.tcTflops * 1e12)) * 1e6;
      unpackUs = f.needsUnpack ? ((unpackOpsPerTile * mTiles) / (spec.cudaOpsT * 1e12)) * 1e6 : 0;
      if (regimeId === 'decode') {
        // Memory-bound Decode: unpack & tiny TC overlap behind HBM weight streaming.
        totalUs = Math.max(hbmUs, tcUs + unpackUs);
      } else {
        // Compute-bound Prefill: HBM hides behind compute, while CUDA Core unpack competes with
        // Tensor Core warp issue slots & register file, adding directly to wall-clock time.
        totalUs = Math.max(hbmUs, tcUs + unpackUs);
      }
    } else if (regimeId === 'decode') {
      // In M=1 Decode, Rubin HBM4 bandwidth IS disclosed (22 TB/s) and completely dominates latency.
      tcUs = 0;
      unpackUs = 0;
      totalUs = hbmUs;
    }

    return {
      ...f,
      weightMB: weightBytes / 1e6,
      hbmUs,
      tcUs,
      unpackUs,
      totalUs,
      computeUndisclosed: computeUndisclosed && regimeId === 'prefill',
    };
  });

  const validTotals = rows.filter((r) => r.totalUs !== null).map((r) => r.totalUs);
  const maxUs = Math.max(...validTotals, 1);
  const minUs = Math.min(...validTotals);
  const winner = rows.find((r) => r.totalUs === minUs);

  return { chipId, regimeId, M, K, N, mTiles, rows, maxUs, winner };
}

// ---------- Step 5: FP32 Accumulator & High-Precision Trap (DeepSeek-V3) ----------
// Truncation (round-toward-zero) to `explicitBits` mantissa bits (Hopper FP8 WGMMA drops low bits).
function truncMantissa(val, explicitBits) {
  if (val === 0) return 0;
  const sign = val < 0 ? -1 : 1;
  const av = Math.abs(val);
  const exp = Math.floor(Math.log2(av));
  if (exp < -126) return 0;
  const step = 2 ** (exp - explicitBits);
  return sign * Math.floor(av / step) * step;
}

function swampingMetrics(bigSum, delta) {
  const nAdds = 256;
  let fp16 = bigSum;
  let hopper14 = bigSum;
  let fp32 = bigSum;

  for (let i = 0; i < nAdds; i++) {
    fp16 = truncMantissa(fp16 + delta, 10); // FP16: 10 explicit mantissa bits (11-bit precision)
    hopper14 = truncMantissa(hopper14 + delta, 13); // Hopper FP8 WGMMA: ~14-bit precision (13 explicit)
    fp32 = truncMantissa(fp32 + delta, 23); // IEEE FP32: 23 explicit mantissa bits (24-bit precision)
  }

  const trueSum = bigSum + nAdds * delta;
  const trueInc = nAdds * delta;
  const exp = Math.floor(Math.log2(Math.max(bigSum, 1e-6)));
  const ulpFp16 = 2 ** (exp - 10);
  const ulpHopper = 2 ** (exp - 13);
  const ulpFp32 = 2 ** (exp - 23);

  const lossShare = (acc) => Math.min(1, Math.max(0, 1 - (acc - bigSum) / trueInc));

  return {
    bigSum,
    delta,
    nAdds,
    trueSum,
    trueInc,
    ulpFp16,
    ulpHopper,
    ulpFp32,
    fp16: { sum: fp16, lost: trueSum - fp16, lossShare: lossShare(fp16), swamped: delta < ulpFp16 },
    hopper14: { sum: hopper14, lost: trueSum - hopper14, lossShare: lossShare(hopper14), swamped: delta < ulpHopper },
    fp32: { sum: fp32, lost: trueSum - fp32, lossShare: lossShare(fp32), swamped: delta < ulpFp32 },
  };
}

// Part B: DeepSeek-V3 periodic promotion to CUDA Core FP32 every N_c elements (K = 4096 = 128 WGMMA k32 tiles).
const PROMO_TILES = Array.from(
  { length: 128 },
  (_, t) => 0.25 + 6.0 * Math.sin(t * 0.095) + 1.8 * Math.cos(t * 0.71),
);
const PROMO_TRUE_SUM = PROMO_TILES.reduce((a, b) => a + b, 0);
const PROMO_INTERVALS = [128, 512, 2048, 4096];

function promotionErrorFor(nc) {
  const stepTiles = Math.max(1, Math.round(nc / 32));
  let outer = 0;
  for (let start = 0; start < PROMO_TILES.length; start += stepTiles) {
    let inner = 0;
    const end = Math.min(PROMO_TILES.length, start + stepTiles);
    for (let t = start; t < end; t++) {
      inner = truncMantissa(inner + PROMO_TILES[t], 13);
    }
    outer = truncMantissa(outer + inner, 23);
  }
  const absErr = Math.abs(outer - PROMO_TRUE_SUM);
  const relErr = absErr / Math.abs(PROMO_TRUE_SUM);
  return { nc, wgmmaSteps: stepTiles, promotions: Math.ceil(128 / stepTiles), acc: outer, trueSum: PROMO_TRUE_SUM, absErr, relErr };
}

function promotionCurve() {
  return PROMO_INTERVALS.map((nc) => promotionErrorFor(nc));
}

// ---------- Step 6: KV Cache Quantization & VRAM Ledger ----------
const KV_MODELS = {
  llama70b: {
    id: 'llama70b',
    name: 'Llama-3 70B (GQA)',
    paramsB: 70,
    layers: 80,
    nKvHeads: 8,
    dHead: 128,
    reserveGB: 4.0, // Activations + CUDA/framework workspace
  },
  llama8b: {
    id: 'llama8b',
    name: 'Llama-3 8B (GQA)',
    paramsB: 8,
    layers: 32,
    nKvHeads: 8,
    dHead: 128,
    reserveGB: 2.0,
  },
};

const WEIGHT_PRECS = {
  bf16: { id: 'bf16', label: 'BF16 (2B)', bpe: 2.0 },
  fp8: { id: 'fp8', label: 'FP8 (1B)', bpe: 1.0 },
  w4: { id: 'w4', label: '4-bit (0.56B)', bpe: 4.5 / 8 },
};

const KV_PRECS = {
  fp16: { id: 'fp16', label: 'FP16/BF16', bpe: 2.0 },
  fp8: { id: 'fp8', label: 'FP8', bpe: 1.0 },
  int4: { id: 'int4', label: 'INT4', bpe: 0.5 },
};

// Uses decimal GB (10^9 bytes) to match Chapter 1 data.js (hbmGB: 80 / 180 / 288, MODEL_BYTES: 70e9).
function kvLedgerMetrics(chipId, modelId, wPrecId, kvPrecId, seqK, batch) {
  const chip = CHIPS[chipId];
  const model = KV_MODELS[modelId];
  const wPrec = WEIGHT_PRECS[wPrecId];
  const kvPrec = KV_PRECS[kvPrecId];

  const seqLen = seqK * 1024;
  const hbmGB = chip.hbmGB; // 80 (H100), 180 (B200 usable), 288 (Rubin)
  const weightGB = model.paramsB * wPrec.bpe; // paramsB * 1e9 * bpe / 1e9
  const reserveGB = model.reserveGB;

  // Exact formula: 2 (K+V) * L * n_kv * d_head * bytes_per_elem * seq_len * batch
  const bytesPerToken = 2 * model.layers * model.nKvHeads * model.dHead * kvPrec.bpe;
  const kvPerReqGB = (bytesPerToken * seqLen) / 1e9;
  const kvGB = kvPerReqGB * batch;
  const totalGB = weightGB + reserveGB + kvGB;
  const freeForKvGB = Math.max(0, hbmGB - weightGB - reserveGB);
  const oom = totalGB > hbmGB;
  const headroomGB = hbmGB - totalGB;

  const maxBatchFor = (precId) => {
    const bpt = 2 * model.layers * model.nKvHeads * model.dHead * KV_PRECS[precId].bpe;
    const perReq = (bpt * seqLen) / 1e9;
    return freeForKvGB <= 0 ? 0 : Math.floor(freeForKvGB / perReq);
  };

  return {
    chipId,
    model,
    wPrec,
    kvPrec,
    seqK,
    seqLen,
    batch,
    hbmGB,
    weightGB,
    reserveGB,
    bytesPerToken,
    kvPerReqGB,
    kvGB,
    totalGB,
    freeForKvGB,
    oom,
    headroomGB,
    maxBatch: maxBatchFor(kvPrecId),
    maxBatchFp16: maxBatchFor('fp16'),
    maxBatchFp8: maxBatchFor('fp8'),
    maxBatchInt4: maxBatchFor('int4'),
  };
}
