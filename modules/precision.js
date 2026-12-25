/* W1 Exclusive: Module B — Full-Precision Bit-Width Dissector & NVFP4 vs MXFP4 Block-Scaling Sandbox.
 * Zero-build, bilingual (ZH/EN), URL-synced (?fmt=&seg=&val=&outlier=&cmp=), light/dark native. */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const FORMATS = [
    {
      id: 'fp32',
      name: 'FP32',
      subtitle: { zh: 'IEEE 754 单精度基准', en: 'IEEE 754 Single Precision' },
      bits: 32,
      effBits: 32.0,
      bytes: 4.0,
      savingVsFp32: '1.0×',
      multArea: '16.0×',
      sign: 1,
      exp: 8,
      mant: 23,
      blockScale: null,
      tensorScale: null,
      range: { zh: '±1.18×10⁻³⁸ ~ ±3.40×10³⁸', en: '±1.18×10⁻³⁸ to ±3.40×10³⁸' },
      ulp: { zh: '2⁻²³ ≈ 1.19×10⁻⁷（约 7 位十进制有效数字）', en: '2⁻²³ ≈ 1.19×10⁻⁷ (~7 decimal digits)' },
      stage: { zh: '主权重（Master Weights）、累加器、Optimizer States', en: 'Master weights, MMA accumulators, optimizer states' },
      hw: { zh: '全代 CUDA Core 原生支持；面积与显存带宽开销最高', en: 'Native on all CUDA Cores; highest silicon area & bandwidth cost' },
      segNotes: {
        sign: { zh: '1 位符号决定正负（0 正 / 1 负）。', en: '1 sign bit sets polarity (0 positive, 1 negative).' },
        exp: { zh: '8 位指数（偏置 127），横跨近 77 个数量级，几乎不溢出。', en: '8-bit exponent (bias 127) spans ~77 orders of magnitude.' },
        mant: { zh: '23 位尾数提供极密刻度，但乘法器面积按位宽平方膨胀（24×24）。', en: '23-bit mantissa yields fine resolution but quadratic 24×24 multiplier area.' }
      }
    },
    {
      id: 'tf32',
      name: 'TF32',
      subtitle: { zh: 'TensorFloat-32（19-bit 计算）', en: 'TensorFloat-32 (19-bit compute)' },
      bits: 19,
      effBits: 32.0,
      bytes: 4.0,
      savingVsFp32: '1.0× (VRAM)',
      multArea: '3.5×',
      sign: 1,
      exp: 8,
      mant: 10,
      blockScale: null,
      tensorScale: null,
      range: { zh: '±1.18×10⁻³⁸ ~ ±3.40×10³⁸（与 FP32 同范围）', en: '±1.18×10⁻³⁸ to ±3.40×10³⁸ (FP32 range)' },
      ulp: { zh: '2⁻¹⁰ ≈ 9.77×10⁻⁴（与 FP16 同精度）', en: '2⁻¹⁰ ≈ 9.77×10⁻⁴ (FP16 mantissa)' },
      stage: { zh: 'FP32 存显存、Tensor Core 自动截断计算（零代码改动提速）', en: 'Stored as FP32, rounded inside Tensor Cores for zero-code speedup' },
      hw: { zh: 'Ampere (A100) 及后续全代默认开启，不省显存但大幅省乘法面积', en: 'Enabled by default on Ampere (A100)+; saves compute area, not VRAM' },
      segNotes: {
        sign: { zh: '1 位符号，沿用 FP32 内存布局。', en: '1 sign bit, keeping FP32 storage layout.' },
        exp: { zh: '保留 FP32 完整 8 位指数，避免范围缩小导致发散。', en: 'Preserves full 8-bit FP32 exponent so dynamic range never shrinks.' },
        mant: { zh: '将 23 位尾数截短到 10 位，仅保留低 13 位截断，乘法器缩小 ~4.5×。', en: 'Truncates 23-bit mantissa to 10 bits, cutting multiplier area ~4.5×.' }
      }
    },
    {
      id: 'bf16',
      name: 'BF16',
      subtitle: { zh: 'Brain Float 16（LLM 训练主力）', en: 'Brain Float 16 (LLM Training Default)' },
      bits: 16,
      effBits: 16.0,
      bytes: 2.0,
      savingVsFp32: '2.0×',
      multArea: '1.0× (Ref)',
      sign: 1,
      exp: 8,
      mant: 7,
      blockScale: null,
      tensorScale: null,
      range: { zh: '±1.18×10⁻³⁸ ~ ±3.39×10³⁸（保范围、不溢出）', en: '±1.18×10⁻³⁸ to ±3.39×10³⁸ (range-preserving)' },
      ulp: { zh: '2⁻⁷ ≈ 7.81×10⁻³（约 2–3 位有效数字）', en: '2⁻⁷ ≈ 7.81×10⁻³ (~2–3 decimal digits)' },
      stage: { zh: 'LLM 预训练前向/反向、KV Cache、敏感层回退精度', en: 'LLM pretraining fwd/bwd, KV cache, sensitive-layer fallback' },
      hw: { zh: 'Ampere / Hopper / Blackwell / Rubin 全系原生 Tensor Core', en: 'Native Tensor Core support on Ampere / Hopper / Blackwell / Rubin' },
      segNotes: {
        sign: { zh: '1 位符号。', en: '1 sign bit.' },
        exp: { zh: '完整保留 FP32 的 8 位指数：离群值与极小梯度都能装下，无需 GradScaler。', en: 'Keeps FP32’s 8-bit exponent: fits both outliers and tiny gradients without GradScaler.' },
        mant: { zh: '仅 7 位尾数（精度略粗），换取显存与带宽直接减半。', en: '7-bit mantissa trades fine digits to halve VRAM and bandwidth.' }
      }
    },
    {
      id: 'fp16',
      name: 'FP16',
      subtitle: { zh: 'IEEE 半精度（高精度、窄范围）', en: 'IEEE Half Precision (Fine, Narrow Range)' },
      bits: 16,
      effBits: 16.0,
      bytes: 2.0,
      savingVsFp32: '2.0×',
      multArea: '1.7×',
      sign: 1,
      exp: 5,
      mant: 10,
      blockScale: null,
      tensorScale: null,
      range: { zh: '正规格 6.1×10⁻⁵ ~ 65,504（>65,504 直接溢出 Inf）', en: 'Normal 6.1×10⁻⁵ to 65,504 (>65,504 overflows to Inf)' },
      ulp: { zh: '2⁻¹⁰ ≈ 9.77×10⁻⁴（比 BF16 细 8 倍）', en: '2⁻¹⁰ ≈ 9.77×10⁻⁴ (8× finer than BF16)' },
      stage: { zh: '推理权重、CV/扩散模型；LLM 训练需配合 Loss Scaling', en: 'Inference weights, vision/diffusion; LLM training needs Loss Scaling' },
      hw: { zh: 'Volta (V100) 起全代支持，也是早期 AMP 混合精度基石', en: 'Supported since Volta (V100); foundation of early AMP training' },
      segNotes: {
        sign: { zh: '1 位符号。', en: '1 sign bit.' },
        exp: { zh: '仅 5 位指数（偏置 15），最大仅 65,504；大模型激活/梯度极易溢出或下溢归零。', en: '5-bit exponent (bias 15) caps max at 65,504; LLM activations/gradients easily overflow or underflow.' },
        mant: { zh: '10 位尾数比 BF16 更细腻，适合推理或动态范围可控的场景。', en: '10-bit mantissa gives finer precision than BF16 when range stays bounded.' }
      }
    },
    {
      id: 'fp8e4m3',
      name: 'FP8 E4M3',
      subtitle: { zh: '前向激活与权重首选 FP8', en: 'Forward Activations & Weights FP8' },
      bits: 8,
      effBits: 8.0,
      bytes: 1.0,
      savingVsFp32: '4.0×',
      multArea: '0.35×',
      sign: 1,
      exp: 4,
      mant: 3,
      blockScale: null,
      tensorScale: null,
      range: { zh: '正规格 0.0156 ~ 448（无 Inf，仅保留 1 个 NaN 编码）', en: 'Normal 0.0156 to 448 (no Inf; maximizes finite range)' },
      ulp: { zh: '2⁻³ = 0.125（偏重精度）', en: '2⁻³ = 0.125 (precision-biased)' },
      stage: { zh: '前向传播 Weights / Activations、FP8 推理 KV Cache', en: 'Forward weights & activations, FP8 inference KV cache' },
      hw: { zh: 'Hopper / Ada (4090) / Blackwell 原生 2× BF16 吞吐', en: 'Native 2× BF16 throughput on Hopper / Ada (4090) / Blackwell' },
      segNotes: {
        sign: { zh: '1 位符号。', en: '1 sign bit.' },
        exp: { zh: '4 位指数（偏置 7），上限仅 448；需 Transformer Engine 动态缩放保护，1e-4 微小梯度会下溢归零。', en: '4-bit exponent (bias 7) caps at 448; relies on Transformer Engine scaling and underflows 1e-4 gradients to 0.' },
        mant: { zh: '3 位尾数（每档 8 个刻度），在前向矩阵乘里保住权重分布细节。', en: '3-bit mantissa (8 steps/binade) preserves forward weight fidelity.' }
      }
    },
    {
      id: 'fp8e5m2',
      name: 'FP8 E5M2',
      subtitle: { zh: '反向梯度首选 FP8', en: 'Backward Gradients FP8' },
      bits: 8,
      effBits: 8.0,
      bytes: 1.0,
      savingVsFp32: '4.0×',
      multArea: '0.25×',
      sign: 1,
      exp: 5,
      mant: 2,
      blockScale: null,
      tensorScale: null,
      range: { zh: '正规格 6.1×10⁻⁵ ~ 57,344（与 FP16 同指数宽度）', en: 'Normal 6.1×10⁻⁵ to 57,344 (matches FP16 exponent)' },
      ulp: { zh: '2⁻² = 0.25（每档仅 4 个刻度）', en: '2⁻² = 0.25 (only 4 steps/binade)' },
      stage: { zh: '反向传播 Gradients（动态范围跨度大、对精度相对宽容）', en: 'Backward gradients (wide dynamic range, higher noise tolerance)' },
      hw: { zh: 'Hopper / Ada / Blackwell 原生支持，与 E4M3 混配成混合 FP8', en: 'Native on Hopper / Ada / Blackwell; pairs with E4M3 in hybrid FP8' },
      segNotes: {
        sign: { zh: '1 位符号。', en: '1 sign bit.' },
        exp: { zh: '5 位指数（偏置 15），范围扩大 128× 至 57,344，能接住 1e-4 级微小梯度。', en: '5-bit exponent (bias 15) extends range 128× to 57,344, capturing 1e-4 gradients.' },
        mant: { zh: '2 位尾数较粗糙（步长 25%），因此不用于权重存储，专供反向梯度。', en: '2-bit mantissa (25% step) is coarse, suited for gradients rather than weights.' }
      }
    },
    {
      id: 'mxfp4',
      name: 'MXFP4',
      subtitle: { zh: 'OCP 开放块浮点（32 元素共享 E8M0）', en: 'OCP Microscaling FP4 (E8M0 / 32 elems)' },
      bits: 4,
      effBits: 4.25,
      bytes: 0.53125,
      savingVsFp32: '7.53×',
      multArea: '0.14×',
      sign: 1,
      exp: 2,
      mant: 1,
      blockScale: { fmt: 'E8M0', bits: 8, group: 32 },
      tensorScale: null,
      range: { zh: '元素 E2M1 (±0..±6) × 块缩放 E8M0 (2⁻¹²⁷..2¹²⁷)', en: 'E2M1 (±0..±6) × E8M0 power-of-2 scale (2⁻¹²⁷..2¹²⁷)' },
      ulp: { zh: '每 32 元素仅靠 2^k 粗缩放；遇离群值易浪费最多 2× 动态范围', en: 'Power-of-2 scale per 32 elems; up to 2× dynamic-range waste on outliers' },
      stage: { zh: '跨厂商推理部署（OCP MX 联盟：NVIDIA/AMD/Intel/Arm）', en: 'Cross-vendor inference (OCP MX Alliance: NVIDIA/AMD/Intel/Arm)' },
      hw: { zh: '硬件仅需指数加减实现简单；但 32 元素粒度偏粗，预训练误差明显高于 NVFP4', en: 'Simple exponent-add silicon; coarser 32-elem block hurts pretraining accuracy vs. NVFP4' },
      segNotes: {
        sign: { zh: '1 位符号，配合 E2M1 共表达 16 个离散值（±0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6）。', en: '1 sign bit with E2M1 spans 16 discrete values (±0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6).' },
        exp: { zh: '仅 2 位指数，单看元素范围极窄（0.5..6），必须依赖块缩放才能表达真实张量。', en: '2-bit exponent gives tiny raw range (0.5–6); block scaling is mandatory.' },
        mant: { zh: '1 位尾数（如 1.0→1.5, 2.0→3.0, 4.0→6.0）。', en: '1-bit mantissa produces steps 1.0→1.5, 2.0→3.0, 4.0→6.0.' },
        bscale: { zh: '每 32 个元素共享 1 个 E8M0（纯 2 的幂次 2^k），均摊 +0.25 bit/elem（合计 4.25 bit）。', en: '1 E8M0 power-of-2 scale shared per 32 elements (+0.25 bit/elem → 4.25 bits/elem).' }
      }
    },
    {
      id: 'nvfp4',
      name: 'NVFP4',
      subtitle: { zh: 'Blackwell 两级块浮点（16 元素 E4M3 + FP32）', en: 'Blackwell 2-Level FP4 (E4M3/16 + FP32)' },
      bits: 4,
      effBits: 4.5,
      bytes: 0.5625,
      savingVsFp32: '7.11×',
      multArea: '0.16×',
      sign: 1,
      exp: 2,
      mant: 1,
      blockScale: { fmt: 'FP8 E4M3', bits: 8, group: 16 },
      tensorScale: { fmt: 'FP32', bits: 32 },
      range: { zh: 'E2M1 (±6) × 局部 E4M3 (×448) × 全局 FP32（两级缩放）', en: 'E2M1 (±6) × local E4M3 (448) × global FP32 (2-level)' },
      ulp: { zh: '16 元素细粒度 + 非 2 的幂尾数缩放，显著保住信噪比', en: '16-elem micro-blocks + non-power-of-2 E4M3 scales preserve SNR' },
      stage: { zh: 'Blackwell LLM 原生预训练（权重/激活/梯度）与极致推理', en: 'Blackwell native LLM pretraining (W/A/G) & high-throughput serving' },
      hw: { zh: 'B200 / GB200 / RTX 5090 硅片内建 E2M1 + 缩放口直连累加（RTX 4090 无此硬件，仅省显存不倍增算力）', en: 'B200 / GB200 / RTX 5090 fuse E2M1 + block-scale ports in MMA (RTX 4090 lacks silicon, saving VRAM only)' },
      segNotes: {
        sign: { zh: '1 位符号，元素仍为紧凑的 4-bit E2M1（16 个离散值）。', en: '1 sign bit; each element stays compact 4-bit E2M1 (16 values).' },
        exp: { zh: '2 位局部指数，动态范围由两级缩放因子共同承接。', en: '2-bit local exponent; dynamic range is carried by two-level scaling.' },
        mant: { zh: '1 位元素尾数，由每 16 元素的 E4M3 3-bit 尾数补足精细缩放。', en: '1-bit element mantissa complemented by the 3-bit mantissa inside each E4M3 block scale.' },
        bscale: { zh: '每 16 个元素共享 1 个 FP8 E4M3 缩放因子（带 3 位尾数，非 2^k 也能精确贴合最大值），仅比 MXFP4 多 0.25 bit（合计 4.50 bit）。', en: '1 FP8 E4M3 scale (with 3-bit mantissa) per 16 elements: tight non-power-of-2 fit for just +0.25 bit over MXFP4 (4.50 bits/elem).' },
        tscale: { zh: '整张量共享 1 个 FP32 全局缩放因子（Hierarchical Scaling），把整体幅度拉进 E4M3 最佳区间，防局部 scale 溢出/下溢。', en: '1 FP32 tensor-level scale keeps local E4M3 block scales inside their sweet spot without overflow or underflow.' }
      }
    }
  ];

  const FORMAT_MAP = new Map(FORMATS.map((f) => [f.id, f]));

  // E2M1 positive representable magnitudes: 0, 0.5, 1, 1.5, 2, 3, 4, 6
  const E2M1_POS = [0, 0.5, 1, 1.5, 2, 3, 4, 6];

  const VAL_PRESETS = [
    { val: 3.14159, label: { zh: '3.14159 (常规)', en: '3.14159 (Normal)' } },
    { val: 6.5, label: { zh: '6.5 (FP4 离群)', en: '6.5 (FP4 Outlier)' } },
    { val: 70000, label: { zh: '70,000 (FP16 溢出)', en: '70,000 (FP16 Overflow)' } },
    { val: 0.0001, label: { zh: '1e-4 (微小梯度)', en: '1e-4 (Tiny Grad)' } },
    { val: 500, label: { zh: '500 (E4M3 溢出)', en: '500 (E4M3 Overflow)' } }
  ];

  // Deterministic 32-element base activation/weight vector (typical LLM hidden channel distribution)
  const BASE_VEC_32 = [
    0.42, -0.88, 0.27, 1.00, -0.51, 0.74, -0.19, 1.15,
    -0.63, 0.34, 0.92, -0.25, 0.48, -1.04, 0.16, -0.71,
    0.58, -0.39, 0.85, -0.22, 1.18, -0.46, 0.31, -0.95,
    0.66, -0.18, 0.79, -0.54, 0.28, -0.82, 0.44, -0.33
  ];

  // Deterministic RHT diagonal signs for 16-element blocks
  const RHT_SIGNS_16 = [1, -1, 1, 1, -1, 1, -1, -1, 1, 1, -1, 1, -1, -1, 1, -1];

  function svgEl(tag, attrs = {}, text) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /* ==================== EXACT IEEE / OCP / NVIDIA QUANTIZERS ==================== */
  function quantizeFloat(x, expBits, mantBits, { maxFinite = null, hasInf = true } = {}) {
    if (x === 0) return { q: 0, status: 'ok', bits: '0'.repeat(1 + expBits + mantBits) };
    const sign = x < 0 ? 1 : 0;
    const ax = Math.abs(x);
    const bias = (1 << (expBits - 1)) - 1;
    const maxExpUnbiased = hasInf ? ((1 << expBits) - 2 - bias) : ((1 << expBits) - 1 - bias);
    const computedMax = maxFinite !== null ? maxFinite : Math.pow(2, maxExpUnbiased) * (2 - Math.pow(2, -mantBits));
    const minNormal = Math.pow(2, 1 - bias);
    const minSubnormal = Math.pow(2, 1 - bias - mantBits);

    if (ax > computedMax) {
      if (hasInf) {
        return {
          q: sign ? -Infinity : Infinity,
          status: 'overflow',
          bits: `${sign} ${'1'.repeat(expBits)} ${'0'.repeat(mantBits)}`
        };
      }
      return {
        q: sign ? -computedMax : computedMax,
        status: 'saturate',
        bits: `${sign} ${'1'.repeat(expBits)} ${'1'.repeat(mantBits - 1)}0`
      };
    }

    if (ax < minNormal) {
      const k = Math.round(ax / minSubnormal);
      if (k === 0) {
        return {
          q: 0,
          status: 'underflow',
          bits: `${sign} ${'0'.repeat(expBits)} ${'0'.repeat(mantBits)}`
        };
      }
      const q = (sign ? -1 : 1) * k * minSubnormal;
      const mStr = Math.min(k, (1 << mantBits) - 1).toString(2).padStart(mantBits, '0');
      return {
        q,
        status: 'subnormal',
        bits: `${sign} ${'0'.repeat(expBits)} ${mStr}`
      };
    }

    let e = Math.floor(Math.log2(ax));
    let frac = ax / Math.pow(2, e) - 1;
    let mInt = Math.round(frac * (1 << mantBits));
    if (mInt === (1 << mantBits)) {
      mInt = 0;
      e += 1;
    }
    const qMag = Math.pow(2, e) * (1 + mInt / (1 << mantBits));
    if (qMag > computedMax) {
      return hasInf
        ? { q: sign ? -Infinity : Infinity, status: 'overflow', bits: `${sign} ${'1'.repeat(expBits)} ${'0'.repeat(mantBits)}` }
        : { q: sign ? -computedMax : computedMax, status: 'saturate', bits: `${sign} ${'1'.repeat(expBits)} ${'1'.repeat(mantBits - 1)}0` };
    }
    const eStored = e + bias;
    const eStr = eStored.toString(2).padStart(expBits, '0');
    const mStr = mInt.toString(2).padStart(mantBits, '0');
    const relErr = Math.abs(qMag - ax) / ax;
    return {
      q: sign ? -qMag : qMag,
      status: relErr > 0.02 ? 'rounded' : 'ok',
      bits: `${sign} ${eStr} ${mStr}`
    };
  }

  function quantizeE2M1Scalar(val) {
    const sign = val < 0 ? -1 : 1;
    const a = Math.abs(val);
    let best = 0;
    let bestDiff = Infinity;
    for (const c of E2M1_POS) {
      const d = Math.abs(a - c);
      if (d < bestDiff) {
        bestDiff = d;
        best = c;
      }
    }
    return sign * best;
  }

  function quantizeE4M3Positive(val) {
    if (val <= 0) return Math.pow(2, -9);
    const res = quantizeFloat(val, 4, 3, { maxFinite: 448, hasInf: false });
    return Math.max(Math.pow(2, -9), Math.abs(res.q));
  }

  function quantizeSingleAcrossFormats(x) {
    const fp32 = quantizeFloat(x, 8, 23);
    const tf32 = quantizeFloat(x, 8, 10);
    const bf16 = quantizeFloat(x, 8, 7);
    const fp16 = quantizeFloat(x, 5, 10);
    const e4m3 = quantizeFloat(x, 4, 3, { maxFinite: 448, hasInf: false });
    const e5m2 = quantizeFloat(x, 5, 2, { maxFinite: 57344, hasInf: true });

    // Raw E2M1 vs Block-Scaled MXFP4 & NVFP4
    const ax = Math.abs(x);
    const rawE2M1 = quantizeE2M1Scalar(x);

    // MXFP4: E8M0 scale = 2^ceil(log2(ax / 6))
    const mxExp = ax > 0 ? Math.ceil(Math.log2(ax / 6)) : 0;
    const mxScale = Math.pow(2, mxExp);
    const mxCode = quantizeE2M1Scalar(x / mxScale);
    const mxVal = mxCode * mxScale;

    // NVFP4: FP32 tensor scale pulls ax into E4M3 sweet spot, then E4M3 block scale fits tightly
    const nvTensorScale = ax > 0 ? ax / 60 : 1; // target ~60 inside E4M3
    const nvLocalIdeal = ax > 0 ? (ax / nvTensorScale) / 6 : 1;
    const nvLocalScale = quantizeE4M3Positive(nvLocalIdeal);
    const nvCombinedScale = nvTensorScale * nvLocalScale;
    const nvCode = quantizeE2M1Scalar(x / nvCombinedScale);
    const nvVal = nvCode * nvCombinedScale;

    return [
      { id: 'fp32', ...fp32 },
      { id: 'tf32', ...tf32 },
      { id: 'bf16', ...bf16 },
      { id: 'fp16', ...fp16 },
      { id: 'fp8e4m3', ...e4m3 },
      { id: 'fp8e5m2', ...e5m2 },
      {
        id: 'mxfp4',
        q: mxVal,
        rawQ: rawE2M1,
        scaleNote: `E2M1(${mxCode}) × 2^${mxExp}`,
        status: ax > 6 ? 'scaled' : (Math.abs(mxVal - x) / Math.max(ax, 1e-12) > 0.05 ? 'rounded' : 'ok')
      },
      {
        id: 'nvfp4',
        q: nvVal,
        rawQ: rawE2M1,
        scaleNote: `E2M1(${nvCode}) × E4M3(${nvLocalScale.toPrecision(3)}) × FP32`,
        status: ax > 6 || ax < 0.25 ? 'scaled' : 'ok'
      }
    ];
  }

  /* ==================== 16-POINT WALSH-HADAMARD TRANSFORM (RHT) ==================== */
  function fwht16(arr) {
    const out = arr.slice();
    for (let len = 1; len < 16; len <<= 1) {
      for (let i = 0; i < 16; i += len << 1) {
        for (let j = 0; j < len; j++) {
          const u = out[i + j];
          const v = out[i + j + len];
          out[i + j] = u + v;
          out[i + j + len] = u - v;
        }
      }
    }
    const invSqrt16 = 0.25;
    for (let i = 0; i < 16; i++) out[i] *= invSqrt16;
    return out;
  }

  function applyRhtBlock16(block) {
    const signed = block.map((v, i) => v * RHT_SIGNS_16[i]);
    return fwht16(signed);
  }

  function invertRhtBlock16(block) {
    const inv = fwht16(block);
    return inv.map((v, i) => v * RHT_SIGNS_16[i]);
  }

  /* ==================== MXFP4 vs NVFP4 32-ELEMENT SANDBOX ENGINE ==================== */
  function runBlockSandbox(outlierMag, useRht) {
    const orig = BASE_VEC_32.slice();
    orig[3] = outlierMag; // Inject positive outlier at index #3

    let work = orig.slice();
    if (useRht) {
      work = [
        ...applyRhtBlock16(orig.slice(0, 16)),
        ...applyRhtBlock16(orig.slice(16, 32))
      ];
    }

    // --- MXFP4: 1 block of 32 elements, E8M0 pure power-of-2 scale ---
    const mxAbsMax = Math.max(...work.map(Math.abs), 1e-6);
    const mxExp = Math.ceil(Math.log2(mxAbsMax / 6));
    const mxScale = Math.pow(2, mxExp);
    const mxQWork = work.map((v) => quantizeE2M1Scalar(v / mxScale) * mxScale);
    const mxQ = useRht
      ? [...invertRhtBlock16(mxQWork.slice(0, 16)), ...invertRhtBlock16(mxQWork.slice(16, 32))]
      : mxQWork;

    // --- NVFP4: 2 blocks of 16 elements, E4M3 local scale + FP32 tensor scale ---
    const tensorMax = Math.max(...work.map(Math.abs), 1e-6);
    // Global FP32 scale aligns tensor max to E4M3*E2M1 ceiling (448 * 6) -> choose comfortable target ~384 * 6
    const nvTensorScale = tensorMax / (384 * 6);
    const nvBlocks = [work.slice(0, 16), work.slice(16, 32)];
    const nvLocalScales = [];
    const nvEffScales = [];
    const nvQWork = [];

    for (const blk of nvBlocks) {
      const bMax = Math.max(...blk.map(Math.abs), 1e-6);
      const localIdeal = (bMax / nvTensorScale) / 6;
      const localE4M3 = quantizeE4M3Positive(localIdeal);
      const effScale = localE4M3 * nvTensorScale;
      nvLocalScales.push(localE4M3);
      nvEffScales.push(effScale);
      for (const v of blk) {
        nvQWork.push(quantizeE2M1Scalar(v / effScale) * effScale);
      }
    }
    const nvQ = useRht
      ? [...invertRhtBlock16(nvQWork.slice(0, 16)), ...invertRhtBlock16(nvQWork.slice(16, 32))]
      : nvQWork;

    function calcStats(qVec, rawQWork) {
      let sqErr = 0;
      let sqSig = 0;
      let crushed = 0;
      for (let i = 0; i < orig.length; i++) {
        const diff = orig[i] - qVec[i];
        sqErr += diff * diff;
        sqSig += orig[i] * orig[i];
        if (!useRht && Math.abs(orig[i]) > 0.05 && Math.abs(rawQWork[i]) === 0) crushed += 1;
        if (useRht && Math.abs(work[i]) > 0.05 && Math.abs(rawQWork[i]) === 0) crushed += 1;
      }
      const relRmse = Math.sqrt(sqErr / Math.max(sqSig, 1e-12)) * 100;
      const sqnr = 10 * Math.log10(Math.max(sqSig, 1e-12) / Math.max(sqErr, 1e-12));
      return { relRmse, sqnr, crushed };
    }

    return {
      orig,
      work,
      mx: {
        q: mxQ,
        qWork: mxQWork,
        exp: mxExp,
        scale: mxScale,
        stats: calcStats(mxQ, mxQWork)
      },
      nv: {
        q: nvQ,
        qWork: nvQWork,
        tensorScale: nvTensorScale,
        localScales: nvLocalScales,
        effScales: nvEffScales,
        stats: calcStats(nvQ, nvQWork)
      }
    };
  }

  function formatCompactVal(v) {
    if (!Number.isFinite(v)) return v > 0 ? '+Inf' : '-Inf';
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 10000 || a < 0.001) return v.toExponential(3);
    if (a >= 100) return v.toFixed(2);
    return Number(v.toPrecision(5)).toString();
  }

  function renderBlockChartSvg(kind, sim, useRht, ctx) {
    const t = ctx.t;
    const isNv = kind === 'nv';
    const orig = sim.orig;
    const q = isNv ? sim.nv.q : sim.mx.q;
    const qWork = isNv ? sim.nv.qWork : sim.mx.qWork;

    const w = 520;
    const h = 216;
    const padL = 38;
    const padR = 16;
    const padT = 34;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const zeroY = padT + plotH * 0.62;
    const maxPos = Math.max(...orig, 2.2);
    const maxNeg = Math.max(...orig.map((v) => Math.max(0, -v)), 1.4);
    const upScale = (zeroY - padT - 4) / maxPos;
    const dnScale = (padT + plotH - zeroY - 4) / maxNeg;

    const svg = svgEl('svg', {
      class: 'mod-prec-svg tabular-nums',
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': isNv
        ? t('NVFP4 两块 16 元素量化结果对比图', 'NVFP4 two 16-element blocks quantization chart')
        : t('MXFP4 单块 32 元素量化结果对比图', 'MXFP4 single 32-element block quantization chart')
    });

    // Block background bands
    const colW = plotW / 32;
    if (isNv) {
      svg.append(svgEl('rect', { x: padL, y: padT - 4, width: plotW / 2 - 2, height: plotH + 8, rx: 6, class: 'mod-prec-blk-bg mod-prec-blk-0' }));
      svg.append(svgEl('rect', { x: padL + plotW / 2 + 2, y: padT - 4, width: plotW / 2 - 2, height: plotH + 8, rx: 6, class: 'mod-prec-blk-bg mod-prec-blk-1' }));
      svg.append(svgEl('line', { x1: padL + plotW / 2, y1: padT - 6, x2: padL + plotW / 2, y2: padT + plotH + 6, class: 'mod-prec-blk-split' }));
      const fmtE4 = (v) => (v >= 10 ? String(Math.round(v)) : v.toFixed(1));
      svg.append(svgEl('text', { x: padL + plotW * 0.25, y: 18, 'text-anchor': 'middle', class: 'mod-prec-blk-lbl mod-prec-lbl-green' },
        `Block 0 (0–15) · E4M3=${fmtE4(sim.nv.localScales[0])}`));
      svg.append(svgEl('text', { x: padL + plotW * 0.75, y: 18, 'text-anchor': 'middle', class: 'mod-prec-blk-lbl mod-prec-lbl-blue' },
        t(`Block 1 (16–31) · E4M3=${fmtE4(sim.nv.localScales[1])} 隔离`, `Block 1 (16–31) · E4M3=${fmtE4(sim.nv.localScales[1])} Isolated`)));
    } else {
      svg.append(svgEl('rect', { x: padL, y: padT - 4, width: plotW, height: plotH + 8, rx: 6, class: 'mod-prec-blk-bg mod-prec-blk-mx' }));
      svg.append(svgEl('text', { x: padL + plotW * 0.5, y: 18, 'text-anchor': 'middle', class: 'mod-prec-blk-lbl mod-prec-lbl-orange' },
        t(`单一 32 元素块 (0–31) · 共享 E8M0 = 2^${sim.mx.exp} (${sim.mx.scale.toFixed(2)})`, `Single 32-elem Block (0–31) · Shared E8M0 = 2^${sim.mx.exp} (${sim.mx.scale.toFixed(2)})`)));
    }

    // Zero baseline
    svg.append(svgEl('line', { x1: padL, y1: zeroY, x2: w - padR, y2: zeroY, class: 'mod-prec-zero-line' }));
    svg.append(svgEl('text', { x: padL - 5, y: zeroY + 3, 'text-anchor': 'end', class: 'mod-prec-axis-lbl' }, '0'));
    svg.append(svgEl('text', { x: padL - 5, y: padT + 6, 'text-anchor': 'end', class: 'mod-prec-axis-lbl' }, maxPos.toFixed(0)));

    // Bars
    for (let i = 0; i < 32; i++) {
      const cx = padL + i * colW;
      const bw = Math.max(4, colW - 4);
      const ov = orig[i];
      const qv = q[i];
      const crushed = !useRht && Math.abs(ov) > 0.05 && Math.abs(qWork[i]) === 0;

      // Original ghost bar
      const oTop = ov >= 0 ? zeroY - ov * upScale : zeroY;
      const oH = Math.max(1.5, Math.abs(ov) * (ov >= 0 ? upScale : dnScale));
      svg.append(svgEl('rect', {
        x: cx + 1.5,
        y: oTop,
        width: bw,
        height: oH,
        rx: 1.5,
        class: 'mod-prec-bar-orig' + (i === 3 ? ' is-outlier' : '')
      }));

      // Quantized solid bar
      if (crushed) {
        svg.append(svgEl('circle', {
          cx: cx + 1.5 + bw / 2,
          cy: zeroY,
          r: 2.8,
          class: 'mod-prec-dot-crushed'
        }));
      } else {
        const qTop = qv >= 0 ? zeroY - qv * upScale : zeroY;
        const qH = Math.max(1.5, Math.abs(qv) * (qv >= 0 ? upScale : dnScale));
        svg.append(svgEl('rect', {
          x: cx + 2.5,
          y: qTop,
          width: Math.max(2.5, bw - 2),
          height: qH,
          rx: 1.5,
          class: isNv ? 'mod-prec-bar-nv' : 'mod-prec-bar-mx'
        }));
      }

      if (i === 0 || i === 3 || i === 15 || i === 16 || i === 31) {
        const dx = i === 15 ? -6 : (i === 16 ? 6 : 0);
        svg.append(svgEl('text', {
          x: cx + bw / 2 + 1.5 + dx,
          y: h - 22,
          'text-anchor': 'middle',
          class: 'mod-prec-idx-lbl' + (i === 3 ? ' is-outlier' : '')
        }, i === 3 ? '#3*' : `#${i}`));
      }
    }

    // Legend footer
    svg.append(svgEl('text', { x: padL, y: h - 5, class: 'mod-prec-legend-txt' },
      useRht
        ? t('灰框=原始值 · 实心=经 RHT 旋转后量化还原', 'Ghost=Original · Solid=RHT-rotated & quantized')
        : t('灰框=原始值 · 实心=量化结果 · 红点=被压成 0', 'Ghost=Original · Solid=Quantized · Red dot=Crushed to 0')));

    return svg;
  }

  function mountOfficialNvfp4Slot(container, ctx) {
    const t = ctx.t;
    const officialFn = ctx.atlas?.ui?.officialFigure;
    if (typeof officialFn === 'function') {
      const figChoices = [
        { id: 'nvidia-nvfp4-scaling', label: { zh: 'E8M0 vs E4M3 缩放精度', en: 'E8M0 vs. E4M3 Precision' } },
        { id: 'nvidia-nvfp4-vs-mxfp4', label: { zh: '16 vs 32 块结构动图', en: '16 vs. 32 Block Structure (GIF)' } },
        { id: 'nvidia-nvfp4-two-level', label: { zh: 'NVFP4 两级缩放动图', en: 'Two-Level Scaling (GIF)' } }
      ];
      let activeFig = figChoices[0].id;
      const wrap = document.createElement('div');
      wrap.className = 'mod-prec-official-gallery';
      const figHost = document.createElement('div');
      const renderSelected = () => {
        const node = officialFn(activeFig, { lang: ctx.lang, theme: ctx.theme });
        if (node instanceof Node) figHost.replaceChildren(node);
      };
      const pills = ctx.atlas.ui.pills({
        items: figChoices,
        active: activeFig,
        ariaLabel: { zh: '切换 NVFP4 官方原图', en: 'Switch official NVFP4 diagrams' },
        onSelect: (id) => {
          activeFig = id;
          for (const b of pills.querySelectorAll('.v2-pill')) {
            b.setAttribute('aria-selected', String(b.dataset.id === id));
          }
          renderSelected();
        }
      });
      renderSelected();
      wrap.append(pills, figHost);
      container.replaceChildren(wrap);
      return;
    }

    const box = document.createElement('div');
    box.className = 'mod-prec-official-card';
    box.dataset.officialFig = 'nvfp4-scaling';
    box.innerHTML =
      `<div class="mod-prec-official-head">` +
        `<strong>${ctx.esc(t('NVFP4 两级缩放与预训练官方参考', 'NVFP4 Two-Level Scaling & Pretraining Reference'))}</strong>` +
        `<span class="v2-badge v2-badge-green">fig: nvfp4-scaling</span>` +
      `</div>` +
      `<dl class="mod-prec-official-dl">` +
        `<div><dt>${ctx.esc(t('块粒度与格式', 'Block Layout'))}</dt><dd>${ctx.esc(t('激活/梯度 1×16 · 权重 16×16 2D 块，每块共享 1 个 FP8 E4M3 缩放 + 整张量 FP32 全局缩放', 'Activations/Grads 1×16 · Weights 16×16 2D blocks; 1 FP8 E4M3 local scale/block + 1 FP32 tensor scale'))}</dd></div>` +
        `<div><dt>${ctx.esc(t('硅片硬件门槛', 'Silicon Path'))}</dt><dd>${ctx.esc(t('Blackwell (B200/RTX 5090) 在 MMA 流水线内建 E2M1 + 块缩放乘法口；Ada (RTX 4090) 无此电路仅省显存', 'Blackwell (B200/RTX 5090) fuses E2M1 + scale ports in MMA; Ada (RTX 4090) lacks silicon, saving VRAM only'))}</dd></div>` +
      `</dl>` +
      `<div class="mod-prec-official-links">` +
        `<a class="v2-btn" href="https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/" target="_blank" rel="noopener">${ctx.esc(t('NVFP4 官方博客 ↗', 'NVIDIA NVFP4 Blog ↗'))}</a>` +
        `<a class="v2-btn" href="https://developer.nvidia.com/blog/nvfp4-trains-with-precision-of-16-bit-and-speed-and-efficiency-of-4-bit/" target="_blank" rel="noopener">${ctx.esc(t('NVFP4 预训练博客 ↗', 'NVFP4 Pretraining Blog ↗'))}</a>` +
        `<a class="v2-btn" href="https://arxiv.org/abs/2509.25149" target="_blank" rel="noopener">${ctx.esc(t('预训练论文 arXiv ↗', 'Pretraining Paper (arXiv) ↗'))}</a>` +
      `</div>`;
    container.replaceChildren(box);
  }

  function buildPrecisionModule() {
    let state = {
      fmt: 'nvfp4',
      seg: 'bscale',
      val: 6.5,
      outlier: 12,
      cmp: 'side',
      rht: false
    };
    let currentRoot = null;
    let currentCtx = null;

    function syncFromParams(params) {
      if (params?.fmt && FORMAT_MAP.has(params.fmt)) state.fmt = params.fmt;
      if (params?.seg) state.seg = params.seg;
      if (params?.val !== undefined) {
        const n = Number(params.val);
        if (Number.isFinite(n)) state.val = n;
      }
      if (params?.outlier !== undefined) {
        const o = Number(params.outlier);
        if (Number.isFinite(o) && o >= 1 && o <= 24) state.outlier = o;
      }
      if (params?.cmp === 'side' || params?.cmp === 'mxfp4' || params?.cmp === 'nvfp4') {
        state.cmp = params.cmp;
      }
    }

    function pushUrl() {
      currentCtx?.setParams({
        fmt: state.fmt,
        seg: state.seg,
        val: state.val,
        outlier: state.outlier,
        cmp: state.cmp
      });
    }

    function validSegFor(fmt, desired) {
      if (desired === 'bscale' && fmt.blockScale) return 'bscale';
      if (desired === 'tscale' && fmt.tensorScale) return 'tscale';
      if (desired === 'sign' || desired === 'exp' || desired === 'mant') return desired;
      return fmt.blockScale ? 'bscale' : 'exp';
    }

    function render() {
      if (!currentRoot || !currentCtx) return;
      const ctx = currentCtx;
      const t = ctx.t;
      const ui = ctx.atlas.ui;
      const activeFmt = FORMAT_MAP.get(state.fmt) || FORMATS[7];
      state.seg = validSegFor(activeFmt, state.seg);

      const wrap = document.createElement('div');
      wrap.className = 'mod-prec';

      // 1. Header
      wrap.append(ui.header({
        title: {
          zh: '全精度位宽与 NVFP4 / MXFP4 拆解',
          en: 'Precision Bit-Width & NVFP4 vs. MXFP4 Dissector'
        },
        badge: {
          text: `${activeFmt.name} · ${activeFmt.effBits} bit/elem`,
          tone: 'green'
        }
      }));

      // 2. Section B1: Interactive Full-Precision Bit-Width Strip + Segment Inspector
      const b1 = document.createElement('section');
      b1.className = 'v2-card mod-prec-bit-card';

      const b1Head = document.createElement('div');
      b1Head.className = 'v2-card-head';
      const b1Title = document.createElement('h3');
      b1Title.textContent = t('全精度位宽交互条（FP32 → NVFP4）', 'Full-Precision Bit-Width Strip (FP32 → NVFP4)');
      const legend = document.createElement('div');
      legend.className = 'mod-prec-seg-legend';
      legend.innerHTML =
        `<span><i class="seg-dot seg-sign"></i>${ctx.esc(t('符号 S', 'Sign S'))}</span>` +
        `<span><i class="seg-dot seg-exp"></i>${ctx.esc(t('指数 E', 'Exp E'))}</span>` +
        `<span><i class="seg-dot seg-mant"></i>${ctx.esc(t('尾数 M', 'Mant M'))}</span>` +
        `<span><i class="seg-dot seg-bscale"></i>${ctx.esc(t('块缩放', 'Block Scale'))}</span>` +
        `<span><i class="seg-dot seg-tscale"></i>${ctx.esc(t('张量缩放', 'Tensor Scale'))}</span>`;
      b1Head.append(b1Title, legend);
      b1.append(b1Head);

      // Overview rows (all 8 formats aligned to 32-bit width)
      const stripList = document.createElement('div');
      stripList.className = 'mod-prec-strip-list';
      stripList.setAttribute('role', 'tablist');
      stripList.setAttribute('aria-label', t('选择浮点格式', 'Select numeric precision format'));

      FORMATS.forEach((f) => {
        const isSel = f.id === activeFmt.id;
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'mod-prec-strip-row';
        row.setAttribute('role', 'tab');
        row.setAttribute('aria-selected', String(isSel));
        row.dataset.fmt = f.id;

        const nameCol = document.createElement('span');
        nameCol.className = 'mod-prec-row-name';
        nameCol.innerHTML = `<strong>${ctx.esc(f.name)}</strong><span class="tabular-nums">${f.effBits}b</span>`;

        const barCol = document.createElement('span');
        barCol.className = 'mod-prec-row-bar';
        // Render proportional segments on a 32-bit track
        const sW = (f.sign / 32) * 100;
        const eW = (f.exp / 32) * 100;
        const mW = (f.mant / 32) * 100;
        let barHtml =
          `<span class="seg-blk seg-sign" style="width:${Math.max(sW, 3.2)}%">S${f.sign}</span>` +
          `<span class="seg-blk seg-exp" style="width:${Math.max(eW, 6.2)}%">E${f.exp}</span>` +
          `<span class="seg-blk seg-mant" style="width:${Math.max(mW, 5.2)}%">M${f.mant}</span>`;
        if (f.blockScale) {
          barHtml += `<span class="seg-blk seg-bscale">+ ${ctx.esc(f.blockScale.fmt)}/${f.blockScale.group}</span>`;
        }
        if (f.tensorScale) {
          barHtml += `<span class="seg-blk seg-tscale">+ FP32</span>`;
        }
        barCol.innerHTML = barHtml;

        const saveCol = document.createElement('span');
        saveCol.className = 'mod-prec-row-save tabular-nums';
        saveCol.textContent = f.savingVsFp32;

        row.append(nameCol, barCol, saveCol);
        row.addEventListener('click', () => {
          state.fmt = f.id;
          state.seg = validSegFor(f, state.seg);
          pushUrl();
          render();
        });
        stripList.append(row);
      });
      b1.append(stripList);

      // Zoomed Interactive Bit-Field Inspector for active format
      const inspector = document.createElement('div');
      inspector.className = 'mod-prec-inspector';

      const segButtons = document.createElement('div');
      segButtons.className = 'mod-prec-bit-cells';
      const segDefs = [
        { id: 'sign', cls: 'seg-sign', label: t(`符号位 (${activeFmt.sign}b)`, `Sign (${activeFmt.sign}b)`), count: activeFmt.sign },
        { id: 'exp', cls: 'seg-exp', label: t(`指数位 (${activeFmt.exp}b)`, `Exponent (${activeFmt.exp}b)`), count: activeFmt.exp },
        { id: 'mant', cls: 'seg-mant', label: t(`尾数位 (${activeFmt.mant}b)`, `Mantissa (${activeFmt.mant}b)`), count: activeFmt.mant }
      ];
      if (activeFmt.blockScale) {
        segDefs.push({
          id: 'bscale',
          cls: 'seg-bscale',
          label: t(`块缩放 ${activeFmt.blockScale.fmt} / ${activeFmt.blockScale.group} 元素`, `Block Scale ${activeFmt.blockScale.fmt} / ${activeFmt.blockScale.group} elems`),
          count: 8
        });
      }
      if (activeFmt.tensorScale) {
        segDefs.push({
          id: 'tscale',
          cls: 'seg-tscale',
          label: t('张量级 FP32 缩放', 'Tensor-Level FP32 Scale'),
          count: 4
        });
      }

      segDefs.forEach((sg) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mod-prec-seg-btn ${sg.cls}` + (state.seg === sg.id ? ' is-active' : '');
        btn.setAttribute('aria-pressed', String(state.seg === sg.id));
        const cells = Array.from({ length: Math.min(sg.count, 10) }, () => '<i class="bit-pip"></i>').join('') +
          (sg.count > 10 ? `<span class="bit-more">+${sg.count - 10}</span>` : '');
        btn.innerHTML = `<span class="mod-prec-seg-lbl">${ctx.esc(sg.label)}</span><span class="mod-prec-pips">${cells}</span>`;
        btn.addEventListener('click', () => {
          state.seg = sg.id;
          pushUrl();
          render();
        });
        segButtons.append(btn);
      });

      const segExplain = document.createElement('div');
      segExplain.className = 'mod-prec-seg-explain';
      segExplain.textContent = t(activeFmt.segNotes[state.seg] || activeFmt.segNotes.exp);

      const metaGrid = document.createElement('div');
      metaGrid.className = 'mod-prec-meta-grid';
      metaGrid.append(
        ui.kpi({ label: { zh: '动态范围', en: 'Dynamic Range' }, value: activeFmt.range, tone: 'blue' }),
        ui.kpi({ label: { zh: '精度步长 (ULP)', en: 'Precision Step (ULP)' }, value: activeFmt.ulp, tone: 'orange' }),
        ui.kpi({
          label: { zh: '显存节省 / 乘法器面积', en: 'VRAM Saving / Mult Area' },
          value: `${activeFmt.savingVsFp32} · ${activeFmt.multArea}`,
          sub: { zh: 'Dadda 乘法器面积近似按位宽平方缩减', en: 'Multiplier silicon scales quadratically with bit width' },
          tone: 'green'
        }),
        ui.kpi({
          label: { zh: '适用阶段与硬件', en: 'Stage & Silicon Support' },
          value: activeFmt.stage,
          sub: activeFmt.hw,
          tone: 'purple'
        })
      );

      inspector.append(segButtons, segExplain, metaGrid);
      b1.append(inspector);
      wrap.append(b1);

      // 3. Section B2: Real-Time Single-Value Quantization Error Simulator
      const b2 = document.createElement('section');
      b2.className = 'v2-card mod-prec-sim-card';

      const b2Head = document.createElement('div');
      b2Head.className = 'v2-card-head';
      const b2Title = document.createElement('h3');
      b2Title.textContent = t('实时量化误差模拟器（同一数值塞进 8 种格式）', 'Live Quantization Error Simulator (1 Value Across 8 Formats)');
      const presetBar = document.createElement('div');
      presetBar.className = 'v2-pills';
      VAL_PRESETS.forEach((p) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v2-pill';
        btn.setAttribute('aria-selected', String(Math.abs(state.val - p.val) < 1e-9));
        btn.textContent = t(p.label);
        btn.addEventListener('click', () => {
          state.val = p.val;
          pushUrl();
          render();
        });
        presetBar.append(btn);
      });
      b2Head.append(b2Title, presetBar);
      b2.append(b2Head);

      // Custom input + log-ish slider
      const ctrlRow = document.createElement('div');
      ctrlRow.className = 'mod-prec-val-controls';

      const numWrap = document.createElement('label');
      numWrap.className = 'mod-prec-num-input';
      numWrap.innerHTML = `<span>${ctx.esc(t('输入真实数值', 'Test Value'))}</span>`;
      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.step = 'any';
      numInput.value = String(state.val);
      numInput.setAttribute('aria-label', t('输入测试浮点数值', 'Enter numeric test value'));
      numInput.addEventListener('change', () => {
        const parsed = Number(numInput.value);
        if (Number.isFinite(parsed)) {
          state.val = parsed;
          pushUrl();
          render();
        }
      });
      numWrap.append(numInput);

      // Fine range slider around typical magnitudes (-10 .. 10)
      const valSlider = ui.slider({
        id: 'mod-prec-val-range',
        label: { zh: '快速微调（-12 ~ +12）', en: 'Quick Sweep (-12 to +12)' },
        min: -12,
        max: 12,
        step: 0.05,
        value: Math.max(-12, Math.min(12, state.val)),
        formatValue: (v) => v.toFixed(2),
        onInput: (v) => {
          state.val = Number(v.toFixed(2));
          pushUrl();
          updateSimTableOnly(b2, state.val, ctx);
          numInput.value = String(state.val);
        }
      });

      ctrlRow.append(numWrap, valSlider);
      b2.append(ctrlRow);

      const simTableWrap = document.createElement('div');
      simTableWrap.className = 'v2-table-wrap mod-prec-sim-table-wrap';
      b2.append(simTableWrap);
      updateSimTableOnly(b2, state.val, ctx);
      wrap.append(b2);

      // 4. Section B3: NVFP4 vs MXFP4 Deep Block-Scaling Comparison
      const b3 = document.createElement('section');
      b3.className = 'v2-card mod-prec-cmp-card';

      const b3Head = document.createElement('div');
      b3Head.className = 'v2-card-head';
      const b3Title = document.createElement('h3');
      b3Title.textContent = t('NVFP4 vs MXFP4 块级浮点深度拆解', 'NVFP4 vs. MXFP4 Block-Scaling Dissector');

      const cmpControls = document.createElement('div');
      cmpControls.className = 'mod-prec-cmp-head-ctrls';
      const cmpPills = ui.pills({
        items: [
          { id: 'side', label: { zh: '并排对比', en: 'Side-by-Side' } },
          { id: 'mxfp4', label: { zh: '聚焦 MXFP4', en: 'Focus MXFP4' } },
          { id: 'nvfp4', label: { zh: '聚焦 NVFP4', en: 'Focus NVFP4' } }
        ],
        active: state.cmp,
        onSelect: (id) => {
          state.cmp = id;
          pushUrl();
          render();
        },
        ariaLabel: { zh: '切换块对比视图', en: 'Switch block comparison view' }
      });

      const rhtBtn = document.createElement('button');
      rhtBtn.type = 'button';
      rhtBtn.className = 'v2-btn' + (state.rht ? ' v2-btn-primary' : '');
      rhtBtn.setAttribute('aria-pressed', String(state.rht));
      rhtBtn.textContent = state.rht
        ? t('RHT 随机哈达玛旋转：已开启', 'RHT Rotation: ON')
        : t('启用 RHT 压平离群值', 'Apply RHT Outlier Smoothing');
      rhtBtn.addEventListener('click', () => {
        state.rht = !state.rht;
        render();
      });

      cmpControls.append(cmpPills, rhtBtn);
      b3Head.append(b3Title, cmpControls);
      b3.append(b3Head);

      // Outlier Magnitude Slider
      const outSlider = ui.slider({
        id: 'mod-prec-outlier',
        label: { zh: '注入离群值幅度（元素 #3）', en: 'Injected Outlier Magnitude (Elem #3)' },
        min: 1,
        max: 24,
        step: 1,
        value: state.outlier,
        formatValue: (v) => `${v.toFixed(0)}×`,
        onInput: (v) => {
          state.outlier = v;
          pushUrl();
          updateSandboxPanels(b3, state, ctx);
        }
      });
      b3.append(outSlider);

      const sandboxGrid = document.createElement('div');
      sandboxGrid.className = `mod-prec-sandbox-grid mode-${state.cmp}`;
      b3.append(sandboxGrid);
      updateSandboxPanels(b3, state, ctx);

      // Bit-Overhead Bar Comparison (4.25 vs 4.50 bits/elem)
      const overheadBox = document.createElement('div');
      overheadBox.className = 'mod-prec-overhead';
      overheadBox.innerHTML =
        `<div class="mod-prec-oh-head"><strong>${ctx.esc(t('每元素等效位宽实算开销', 'Effective Bits per Element Overhead'))}</strong>` +
        `<span class="v2-badge v2-badge-green">${ctx.esc(t('NVFP4 仅多 +0.25 bit/elem，换取 16 元素细粒度 + E4M3 尾数缩放', 'Only +0.25 bits/elem over MXFP4 for 16-elem granularity + E4M3 mantissa scale'))}</span></div>` +
        `<div class="mod-prec-oh-bars">` +
          `<div class="mod-prec-oh-row"><span>BF16 / FP16</span><div class="mod-prec-oh-track"><div class="mod-prec-oh-fill oh-bf16" style="width:100%">16.00 b</div></div></div>` +
          `<div class="mod-prec-oh-row"><span>FP8 (E4M3/E5M2)</span><div class="mod-prec-oh-track"><div class="mod-prec-oh-fill oh-fp8" style="width:50%">8.00 b</div></div></div>` +
          `<div class="mod-prec-oh-row"><span>NVFP4 (4 + 8/16)</span><div class="mod-prec-oh-track"><div class="mod-prec-oh-fill oh-nv" style="width:28.1%">4.50 b</div></div></div>` +
          `<div class="mod-prec-oh-row"><span>MXFP4 (4 + 8/32)</span><div class="mod-prec-oh-track"><div class="mod-prec-oh-fill oh-mx" style="width:26.6%">4.25 b</div></div></div>` +
        `</div>`;
      b3.append(overheadBox);

      // 4 Engineering Pillars of NVFP4 Pretraining + 2D Block Scaling Diagram
      const pillarsWrap = document.createElement('div');
      pillarsWrap.className = 'mod-prec-pillars-layout';

      const pillars = [
        {
          tag: 'RHT',
          title: { zh: '随机哈达玛变换（Random Hadamard Transform）', en: 'Random Hadamard Transform (RHT)' },
          body: {
            zh: '在量化前乘以正交旋转矩阵 H·D，把单个通道上的尖峰离群值均摊到 16 个维度里（可在上方按钮实测压平效果），大幅缓解 FP4 截断误差。',
            en: 'Applies orthogonal H·D rotation before quantization to spread channel spikes across all 16 elements (toggle above to test live), slashing clipping error.'
          }
        },
        {
          tag: 'SR',
          title: { zh: '随机舍入（Stochastic Rounding）', en: 'Stochastic Rounding (SR)' },
          body: {
            zh: '反向梯度更新常远小于 E2M1 步长；确定性就近舍入会导致系统性归零，而按距离概率向上/下舍入保证期望无偏，守住预训练收敛。',
            en: 'Small backward gradients fall below E2M1 steps and vanish under round-to-nearest; probabilistic rounding stays unbiased in expectation for pretraining convergence.'
          }
        },
        {
          tag: '2D 16×16',
          title: { zh: '权重 2D 块缩放（16×16）对齐前反向', en: '2D Block Scaling (16×16 Weights)' },
          body: {
            zh: '权重按 16×16 共享 E4M3 缩放、激活与梯度按 1×16 缩放，保证前向 W 与反向转置 Wᵀ 使用同一套量化表示，避免链式法则失配。',
            en: 'Weights use 16×16 blocks while activations/gradients use 1×16, keeping forward W and transposed backward Wᵀ identically quantized.'
          }
        },
        {
          tag: 'Fallback',
          title: { zh: '敏感层回退 BF16 / FP8', en: 'Sensitive-Layer BF16 / FP8 Fallback' },
          body: {
            zh: 'Embedding、最终 LM Head、Attention 核心投影与 MoE Router 占比极小但对量化敏感，保留在 BF16/FP8 即可几乎零精度损失跑通万亿 Token 预训练。',
            en: 'Embeddings, LM head, critical attention ops, and MoE routers stay in BF16/FP8—tiny FLOP share, decisive stability.'
          }
        }
      ];

      const pGrid = document.createElement('div');
      pGrid.className = 'mod-prec-pillars-grid';
      pillars.forEach((p) => {
        const card = document.createElement('div');
        card.className = 'mod-prec-pillar';
        card.innerHTML =
          `<div class="mod-prec-pillar-head"><span class="v2-badge v2-badge-purple">${ctx.esc(p.tag)}</span><strong>${ctx.esc(t(p.title))}</strong></div>` +
          `<p>${ctx.esc(t(p.body))}</p>`;
        pGrid.append(card);
      });

      const officialBox = document.createElement('div');
      officialBox.className = 'mod-prec-official-slot';
      mountOfficialNvfp4Slot(officialBox, ctx);

      pillarsWrap.append(pGrid, officialBox);
      b3.append(pillarsWrap);
      wrap.append(b3);

      currentRoot.replaceChildren(wrap);
    }

    function updateSimTableOnly(cardEl, val, ctx) {
      const t = ctx.t;
      const host = cardEl.querySelector('.mod-prec-sim-table-wrap');
      if (!host) return;
      const rows = quantizeSingleAcrossFormats(val);
      const ax = Math.abs(val);

      const statusLabel = (st) => {
        const map = {
          ok: { cls: 'v2-badge-green', txt: t('精确 / 正常', 'Exact / OK') },
          rounded: { cls: 'v2-badge-blue', txt: t('精度截断', 'Rounded') },
          subnormal: { cls: 'v2-badge-orange', txt: t('次正规降精', 'Subnormal') },
          underflow: { cls: 'v2-badge-orange', txt: t('下溢归零', 'Underflow → 0') },
          overflow: { cls: 'v2-badge-orange', txt: t('溢出 Inf', 'Overflow → Inf') },
          saturate: { cls: 'v2-badge-orange', txt: t('饱和截顶', 'Saturated') },
          scaled: { cls: 'v2-badge-purple', txt: t('靠块缩放存活', 'Saved by Scale') }
        };
        const m = map[st] || map.ok;
        return `<span class="v2-badge ${m.cls}">${ctx.esc(m.txt)}</span>`;
      };

      let html =
        `<table class="tabular-nums"><thead><tr>` +
        `<th>${ctx.esc(t('格式', 'Format'))}</th>` +
        `<th>${ctx.esc(t('量化输出', 'Quantized'))}</th>` +
        `<th>${ctx.esc(t('相对误差', 'Rel. Error'))}</th>` +
        `<th>${ctx.esc(t('状态', 'Status'))}</th>` +
        `<th>${ctx.esc(t('编码 / 块缩放说明', 'Bits / Block-Scale Note'))}</th>` +
        `</tr></thead><tbody>`;

      rows.forEach((r) => {
        const fmtMeta = FORMAT_MAP.get(r.id);
        const rel = !Number.isFinite(r.q)
          ? '∞'
          : (ax === 0 ? '0%' : `${((Math.abs(r.q - val) / ax) * 100).toFixed(2)}%`);
        const note = r.scaleNote
          ? `${r.scaleNote} (${t('裸 E2M1 仅得', 'raw E2M1')}: ${formatCompactVal(r.rawQ)})`
          : r.bits;
        html +=
          `<tr class="${r.id === state.fmt ? 'is-active-fmt' : ''}">` +
          `<td><strong>${ctx.esc(fmtMeta.name)}</strong></td>` +
          `<td><code>${ctx.esc(formatCompactVal(r.q))}</code></td>` +
          `<td>${ctx.esc(rel)}</td>` +
          `<td>${statusLabel(r.status)}</td>` +
          `<td class="mod-prec-bits-col"><code>${ctx.esc(note)}</code></td>` +
          `</tr>`;
      });
      html += '</tbody></table>';
      host.innerHTML = html;
    }

    function updateSandboxPanels(cardEl, st, ctx) {
      const t = ctx.t;
      const host = cardEl.querySelector('.mod-prec-sandbox-grid');
      if (!host) return;
      host.className = `mod-prec-sandbox-grid mode-${st.cmp}`;
      const sim = runBlockSandbox(st.outlier, st.rht);

      const mxPanel = document.createElement('div');
      mxPanel.className = 'mod-prec-sb-panel mod-prec-sb-mx';
      mxPanel.innerHTML =
        `<div class="mod-prec-sb-head">` +
          `<div><strong>MXFP4 (OCP)</strong><span class="mod-prec-sb-sub">${ctx.esc(t('32 元素共享 1 个 E8M0 (2^k) · 4.25 b/elem', '32 elems / 1 E8M0 (2^k) · 4.25 b/elem'))}</span></div>` +
          `<span class="v2-badge v2-badge-orange tabular-nums">RMSE ${sim.mx.stats.relRmse.toFixed(1)}%</span>` +
        `</div>`;
      mxPanel.append(renderBlockChartSvg('mx', sim, st.rht, ctx));
      const mxMetrics = document.createElement('div');
      mxMetrics.className = 'mod-prec-sb-metrics tabular-nums';
      mxMetrics.innerHTML =
        `<div><span>${ctx.esc(t('块缩放因子', 'Block Scale'))}</span><strong>2^${sim.mx.exp} = ${sim.mx.scale.toFixed(2)}</strong></div>` +
        `<div><span>${ctx.esc(t('归零元素数', 'Crushed to 0'))}</span><strong class="${sim.mx.stats.crushed > 0 ? 'is-warn' : ''}">${sim.mx.stats.crushed} / 32</strong></div>` +
        `<div><span>SQNR</span><strong>${sim.mx.stats.sqnr.toFixed(1)} dB</strong></div>`;
      mxPanel.append(mxMetrics);

      const nvPanel = document.createElement('div');
      nvPanel.className = 'mod-prec-sb-panel mod-prec-sb-nv';
      nvPanel.innerHTML =
        `<div class="mod-prec-sb-head">` +
          `<div><strong>NVFP4 (Blackwell)</strong><span class="mod-prec-sb-sub">${ctx.esc(t('16 元素共享 FP8 E4M3 + FP32 张量缩放 · 4.50 b/elem', '16 elems / FP8 E4M3 + FP32 tensor scale · 4.50 b/elem'))}</span></div>` +
          `<span class="v2-badge v2-badge-green tabular-nums">RMSE ${sim.nv.stats.relRmse.toFixed(1)}%</span>` +
        `</div>`;
      nvPanel.append(renderBlockChartSvg('nv', sim, st.rht, ctx));
      const nvMetrics = document.createElement('div');
      nvMetrics.className = 'mod-prec-sb-metrics tabular-nums';
      nvMetrics.innerHTML =
        `<div><span>${ctx.esc(t('两块有效缩放', 'Effective Scales'))}</span><strong>${sim.nv.effScales[0].toFixed(2)} / ${sim.nv.effScales[1].toFixed(2)}</strong></div>` +
        `<div><span>${ctx.esc(t('归零元素数', 'Crushed to 0'))}</span><strong>${sim.nv.stats.crushed} / 32</strong></div>` +
        `<div><span>SQNR</span><strong class="is-good">${sim.nv.stats.sqnr.toFixed(1)} dB</strong></div>`;
      nvPanel.append(nvMetrics);

      if (st.cmp === 'mxfp4') host.replaceChildren(mxPanel);
      else if (st.cmp === 'nvfp4') host.replaceChildren(nvPanel);
      else host.replaceChildren(mxPanel, nvPanel);
    }

    return {
      order: 2,
      stub: false,
      label: { zh: '精度与 FP4', en: 'Precision & FP4' },
      subtitle: {
        zh: 'FP32 / TF32 / BF16 / FP16 / FP8 / MXFP4 / NVFP4 位宽交互条与块级离群值量化沙盒。',
        en: 'Interactive bit-field bar across FP32 to NVFP4 plus live MXFP4 vs. NVFP4 outlier quantization sandbox.'
      },
      params: ['fmt', 'seg', 'val', 'outlier', 'cmp'],
      mount(root, ctx) {
        currentRoot = root;
        currentCtx = ctx;
        syncFromParams(ctx.params);
        render();
      },
      update(root, ctx) {
        currentRoot = root;
        currentCtx = ctx;
        syncFromParams(ctx.params);
        render();
      },
      unmount() {
        currentRoot = null;
        currentCtx = null;
      }
    };
  }

  window.NVAtlas?.registerModule('precision', buildPrecisionModule());
})();
