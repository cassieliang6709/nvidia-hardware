/* W2 Exclusive: Module C — 3-Vendor Interactive Roofline + 2:4 Sparsity Truth + Inference Economics.
 * Zero-build, pure vanilla JS + inline SVG, bilingual ZH/EN, full URL deep-link state sync. */
(() => {
  'use strict';

  const ATLAS = window.NVAtlas;
  if (!ATLAS) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ==================== VERIFIED 3-VENDOR CHIP DATASET ==================== */
  const VENDORS = [
    { id: 'nv', label: { zh: 'NVIDIA GPU', en: 'NVIDIA GPU' }, tone: 'green' },
    { id: 'tpu', label: { zh: 'Google TPU', en: 'Google TPU' }, tone: 'blue' },
    { id: 'ascend', label: { zh: '华为昇腾 Ascend', en: 'Huawei Ascend' }, tone: 'purple' }
  ];

  // All FLOPS values are REAL Dense (non-sparse) TFLOPS.
  // 2:4 structured sparsity applies a 2x multiplier ONLY on supported NVIDIA GPUs when user toggles it on.
  const CHIPS = [
    {
      id: 'a100-sxm',
      vendor: 'nv',
      short: 'A100 SXM',
      name: { zh: 'A100 SXM4 (80GB)', en: 'A100 SXM4 (80GB)' },
      memGb: 80,
      bwTbs: 2.04,
      bf16: 312,
      fp8: null,
      fp4: null,
      hasSparse24: true,
      memLabel: '80 GB HBM2e',
      atlas: { m: 2, gpu: 'A100-0', core: 'ampere' },
      note: {
        zh: 'Ampere 80GB SXM4 · 原生 BF16/TF32，无原生 FP8/FP4 Tensor Core',
        en: 'Ampere 80GB SXM4 · Native BF16/TF32; no native FP8/FP4 Tensor Core'
      }
    },
    {
      id: 'h100-sxm',
      vendor: 'nv',
      short: 'H100 SXM',
      name: { zh: 'H100 SXM5 (80GB)', en: 'H100 SXM5 (80GB)' },
      memGb: 80,
      bwTbs: 3.35,
      bf16: 989.5,
      fp8: 1979,
      fp4: null,
      hasSparse24: true,
      memLabel: '80 GB HBM3',
      atlas: { m: 4, gpu: 'H100-0', core: 'hopper' },
      note: {
        zh: 'Hopper 基准卡 · 宣传册 BF16 1,979* 含 2:4 稀疏，真实 Dense 为 989.5 TFLOPS',
        en: 'Hopper reference · Brochure 1,979* BF16 assumes 2:4 sparsity; real Dense is 989.5 TFLOPS'
      }
    },
    {
      id: 'h200-sxm',
      vendor: 'nv',
      short: 'H200 SXM',
      name: { zh: 'H200 SXM (141GB)', en: 'H200 SXM (141GB)' },
      memGb: 141,
      bwTbs: 4.80,
      bf16: 989.5,
      fp8: 1979,
      fp4: null,
      hasSparse24: true,
      memLabel: '141 GB HBM3e',
      atlas: { m: 7, gpu: 'H200-0', core: 'hopper' },
      note: {
        zh: '同算力、带宽 +43%（4.8 TB/s），拐点下移至 206 FLOP/B，长上下文 Decode 更宽松',
        en: 'Same compute, +43% HBM3e BW (4.8 TB/s); Ridge drops to 206 FLOP/B for easier decode'
      }
    },
    {
      id: 'b200-sxm',
      vendor: 'nv',
      short: 'B200 SXM',
      name: { zh: 'B200 SXM (192GB)', en: 'B200 SXM (192GB)' },
      memGb: 192,
      bwTbs: 8.00,
      bf16: 2250,
      fp8: 4500,
      fp4: 9000,
      hasSparse24: true,
      memLabel: '192 GB HBM3e',
      atlas: { m: 11, gpu: 'B200-0', core: 'blackwell' },
      note: {
        zh: 'Blackwell 1000W 风冷/液冷 SXM · 首次落地原生块缩放 NVFP4（9,000 TFLOPS Dense）',
        en: 'Blackwell 1000W SXM · First native block-scaled NVFP4 (9,000 TFLOPS Dense)'
      }
    },
    {
      id: 'gb200-nvl72',
      vendor: 'nv',
      short: 'GB200 (per GPU)',
      name: { zh: 'GB200 NVL72 (单 GPU)', en: 'GB200 NVL72 (per GPU)' },
      memGb: 192,
      bwTbs: 8.00,
      bf16: 2500,
      fp8: 5000,
      fp4: 10000,
      hasSparse24: true,
      memLabel: '192 GB HBM3e / GPU',
      atlas: { m: 12, gpu: 'B200-0', core: 'blackwell' },
      note: {
        zh: 'GB200 1200W 液冷单卡口径（整柜 72 卡 13.8 TB HBM · 130 TB/s NVLink 5 域）',
        en: 'GB200 1200W liquid-cooled per-GPU spec (72-GPU rack: 13.8 TB HBM, 130 TB/s NVLink 5)'
      }
    },
    {
      id: 'rubin-r200',
      vendor: 'nv',
      short: 'Rubin R200',
      name: { zh: 'Rubin R200 (路线图)', en: 'Rubin R200 (Roadmap)' },
      memGb: 288,
      bwTbs: 22.0,
      bf16: 6250,
      fp8: 12500,
      fp4: 25000,
      hasSparse24: true,
      roadmap: true,
      memLabel: '288 GB HBM4 (est.)',
      atlas: { m: 14, gpu: 'R200-0', core: 'rubin' },
      note: {
        zh: '路线图估算口径（以最终白皮书为准）：HBM4 22 TB/s 将整卡扫盘压至 13.1 ms',
        en: 'Roadmap estimate (final whitepaper TBD): 22 TB/s HBM4 cuts full-HBM drain to 13.1 ms'
      }
    },
    {
      id: 'tpu-v5p',
      vendor: 'tpu',
      short: 'TPU v5p',
      name: { zh: 'TPU v5p (95 GiB)', en: 'TPU v5p (95 GiB)' },
      memGb: 95,
      bwTbs: 2.765,
      bf16: 459,
      fp8: 459,
      fp8BwOnly: true,
      fp4: null,
      hasSparse24: false,
      memLabel: '95 GiB HBM2e',
      tpuPodM: 2,
      note: {
        zh: '双核 MegaCore (128×128 MXU) · FP8 算力与 BF16 同为 459 TFLOPS（主要省带宽与显存）',
        en: 'Dual-TC MegaCore (128×128 MXU) · FP8 runs at BF16 compute rate (459 TFLOPS; saves BW/VRAM)'
      }
    },
    {
      id: 'tpu-v6e',
      vendor: 'tpu',
      short: 'TPU v6e',
      name: { zh: 'TPU v6e Trillium (32 GiB)', en: 'TPU v6e Trillium (32 GiB)' },
      memGb: 32,
      bwTbs: 1.638,
      bf16: 918,
      fp8: 918,
      fp8BwOnly: true,
      fp4: null,
      hasSparse24: false,
      memLabel: '32 GiB HBM3',
      tpuPodM: 3,
      note: {
        zh: '256×256 超大 MXU · 高拐点（560 FLOP/B）偏向大 Batch / 计算密集推理，扫盘仅 19.5 ms',
        en: '256×256 giant MXU · High Ridge (560 FLOP/B) favors larger batches; 19.5 ms full-HBM drain'
      }
    },
    {
      id: 'tpu-v7',
      vendor: 'tpu',
      short: 'TPU v7',
      name: { zh: 'TPU v7 Ironwood (192 GiB)', en: 'TPU v7 Ironwood (192 GiB)' },
      memGb: 192,
      bwTbs: 7.38,
      bf16: 2307,
      fp8: 4614,
      fp4: null,
      hasSparse24: false,
      memLabel: '192 GiB HBM3e',
      tpuPodM: 4,
      note: {
        zh: '双 Chiplet · 首次引入原生 2× FP8（4,614 TFLOPS），192 GiB / 7.38 TB/s 直面 B200 级 MoE 推理',
        en: 'Dual-chiplet · First native 2× FP8 TPU (4,614 TFLOPS), 192 GiB / 7.38 TB/s targeting B200 MoE serving'
      }
    },
    {
      id: 'ascend-910b',
      vendor: 'ascend',
      short: 'Ascend 910B',
      name: { zh: 'Ascend 910B2 (Atlas A2 · 64GB)', en: 'Ascend 910B2 (Atlas A2 · 64GB)' },
      memGb: 64,
      bwTbs: 1.60,
      bf16: 354,
      fp8: null,
      fp4: null,
      hasSparse24: false,
      memLabel: '64 GB HBM2e',
      note: {
        zh: '24 AIC (16×16 Cube) + 48 AIV · 标称 354 TFLOPS BF16/FP16（INT8 708 TOPS，无原生 FP8）',
        en: '24 AIC (16×16 Cube) + 48 AIV · 354 TFLOPS BF16/FP16 nominal (INT8 708 TOPS; no native FP8)'
      }
    },
    {
      id: 'ascend-910c',
      vendor: 'ascend',
      short: 'Ascend 910C (1-Die)',
      name: { zh: 'Ascend 910C (Atlas A3 · 单 Die)', en: 'Ascend 910C (Atlas A3 · 1-Die)' },
      memGb: 64,
      bwTbs: 1.60,
      bf16: 376,
      fp8: null,
      fp4: null,
      hasSparse24: false,
      measured: {
        low: 232,
        mid: 240,
        high: 248,
        h3Gemm: 236.7,
        effBwTbs: 1.27,
        nomRange: '270–390'
      },
      memLabel: '64 GB HBM2e / Die',
      note: {
        zh: '双 Die 封装 (Ascend910_9362) · 单 Die 估算 ~376 TFLOPS，真机实测 BF16 GEMM 封顶 232–248 TFLOPS（向量有效带宽 ~1.27 TB/s）',
        en: 'Dual-die (Ascend910_9362) · 1-Die nominal est. ~376 TFLOPS; measured BF16 GEMM ceiling 232–248 TFLOPS (~1.27 TB/s vector BW)'
      }
    }
  ];

  const CHIP_MAP = new Map(CHIPS.map((c) => [c.id, c]));

  const PRECISIONS = [
    { id: 'bf16', label: { zh: 'BF16 / FP16', en: 'BF16 / FP16' }, wBytes: 2.0, kvBytes: 2.0 },
    { id: 'fp8', label: { zh: 'FP8', en: 'FP8' }, wBytes: 1.0, kvBytes: 1.0 },
    { id: 'fp4', label: { zh: 'NVFP4 / FP4', en: 'NVFP4 / FP4' }, wBytes: 0.5, kvBytes: 1.0 }
  ];
  const PREC_MAP = new Map(PRECISIONS.map((p) => [p.id, p]));

  const WORKLOAD_PRESETS = [
    {
      id: 'llama70b',
      label: { zh: 'Llama-3 70B Decode', en: 'Llama-3 70B Decode' },
      chip: 'h100-sxm',
      bs: 64,
      ctx: 8192,
      moe: 1,
      prec: 'bf16',
      wfrac: 45,
      kvBaseKB: 40,
      desc: {
        zh: 'Dense 70B (GQA 单卡 40 KB/tok) · 观察权重搬运如何随 Batch 跨过拐点',
        en: 'Dense 70B (GQA 40 KB/tok/GPU) · Watch weight reads cross the Ridge with Batch'
      }
    },
    {
      id: 'deepseek-v3',
      label: { zh: 'DeepSeek-V3 MoE Decode', en: 'DeepSeek-V3 MoE Decode' },
      chip: 'h200-sxm',
      bs: 512,
      ctx: 16384,
      moe: 18,
      prec: 'fp8',
      wfrac: 55,
      kvBaseKB: 8,
      desc: {
        zh: '671B/37B (~18× 稀疏) + MLA 压缩 KV · 极高稀疏度把最优拐点推到数千 Batch',
        en: '671B/37B (~18× sparsity) + MLA compact KV · High sparsity pushes optimal Batch into the thousands'
      }
    },
    {
      id: 'longctx-128k',
      label: { zh: '128K 长上下文对比', en: '128K Long-Context' },
      chip: 'b200-sxm',
      bs: 32,
      ctx: 131072,
      moe: 1,
      prec: 'fp8',
      wfrac: 40,
      kvBaseKB: 32,
      desc: {
        zh: 'Prefill 稳居算力平顶，Decode 因 128K KV 搬运被死死拽回 Memory-Bound 斜坡',
        en: 'Prefill sits on the compute roof while 128K KV reads drag Decode deep into the Memory-Bound slope'
      }
    },
    {
      id: 'reiner-econ',
      label: { zh: 'Reiner Pope 推理经济学', en: 'Reiner Pope Economics' },
      chip: 'gb200-nvl72',
      bs: 256,
      ctx: 32768,
      moe: 8,
      prec: 'fp4',
      wfrac: 50,
      kvBaseKB: 2,
      desc: {
        zh: '8× MoE + NVFP4 + 全局共享 KV (~2 KB/tok) · 复现 B* ≈ 300×Sparsity 与 Fast/Slow Mode 曲线',
        en: '8× MoE + NVFP4 + global KV (~2 KB/tok) · Reproduces B* ≈ 300×Sparsity & Fast/Slow Mode curves'
      }
    }
  ];
  const PRESET_MAP = new Map(WORKLOAD_PRESETS.map((p) => [p.id, p]));

  /* ==================== HELPERS ==================== */
  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, String(v));
    }
    for (const ch of children) {
      if (ch !== null && ch !== undefined && ch !== false) node.append(ch);
    }
    return node;
  }

  function svgEl(tag, attrs = {}, children = []) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'text') node.textContent = String(v);
      else node.setAttribute(k, String(v));
    }
    for (const ch of children) {
      if (ch) node.append(ch);
    }
    return node;
  }

  // Logarithmic slider mappings: Batch 1..2048, Context 512..131072
  function bsToSlider(bs) {
    return Math.round((Math.log2(clamp(bs, 1, 2048)) / 11) * 1000);
  }
  function sliderToBs(val) {
    const raw = Math.pow(2, (clamp(val, 0, 1000) / 1000) * 11);
    if (raw < 16) return Math.round(raw);
    if (raw < 128) return Math.round(raw / 2) * 2;
    if (raw < 512) return Math.round(raw / 8) * 8;
    return Math.round(raw / 16) * 16;
  }
  function ctxToSlider(ctx) {
    return Math.round(((Math.log2(clamp(ctx, 512, 131072)) - 9) / 8) * 1000);
  }
  function sliderToCtx(val) {
    const raw = Math.pow(2, 9 + (clamp(val, 0, 1000) / 1000) * 8);
    if (raw < 2048) return Math.round(raw / 128) * 128;
    if (raw < 16384) return Math.round(raw / 512) * 512;
    return Math.round(raw / 2048) * 2048;
  }

  function fmtCtx(ctx) {
    if (ctx >= 1024) {
      const k = ctx / 1024;
      return (Number.isInteger(k) ? k : k.toFixed(1)) + 'K';
    }
    return String(ctx);
  }

  function fmtTflops(v) {
    if (v >= 10000) return (v / 1000).toFixed(1) + ' PFLOPS';
    if (v >= 1000) return Math.round(v).toLocaleString('en-US') + ' TFLOPS';
    return (v >= 100 ? Math.round(v) : Number(v).toFixed(1)) + ' TFLOPS';
  }

  function fmtMs(ms) {
    if (ms < 0.1) return (ms * 1000).toFixed(0) + ' µs';
    if (ms < 10) return ms.toFixed(2) + ' ms';
    if (ms < 100) return ms.toFixed(1) + ' ms';
    return Math.round(ms).toLocaleString('en-US') + ' ms';
  }

  function fmtToks(v) {
    if (v >= 100000) return (v / 1000).toFixed(0) + 'k tok/s';
    if (v >= 1000) return (v / 1000).toFixed(1) + 'k tok/s';
    return Math.round(v) + ' tok/s';
  }

  /* ==================== PHYSICS & ECONOMICS ENGINE ==================== */
  function resolveChipCompute(chip, precId, sparseOn) {
    let densePeak = chip.bf16;
    let nativeNote = null;

    if (precId === 'fp8') {
      if (chip.fp8) {
        densePeak = chip.fp8;
        if (chip.fp8BwOnly) {
          nativeNote = {
            zh: chip.short + ' 的 FP8 与 BF16 同算力（' + fmtTflops(chip.fp8) + '），主要省带宽与显存',
            en: chip.short + ' runs FP8 at BF16 compute (' + fmtTflops(chip.fp8) + '), saving BW & VRAM only'
          };
        }
      } else {
        densePeak = chip.bf16;
        nativeNote = {
          zh: chip.short + ' 无原生 FP8 Tensor Core：仅省搬运字节，算力按 BF16（' + fmtTflops(chip.bf16) + '）计',
          en: chip.short + ' lacks native FP8 compute: saves BW bytes only; compute stays at BF16 (' + fmtTflops(chip.bf16) + ')'
        };
      }
    } else if (precId === 'fp4') {
      if (chip.fp4) {
        densePeak = chip.fp4;
      } else if (chip.fp8) {
        densePeak = chip.fp8;
        nativeNote = {
          zh: chip.short + ' 无原生 FP4 硬件：权重量化省显存与带宽，片上反量化按 FP8（' + fmtTflops(chip.fp8) + '）计',
          en: chip.short + ' lacks native FP4 silicon: W4 weight compression saves BW; compute caps at FP8 (' + fmtTflops(chip.fp8) + ')'
        };
      } else {
        densePeak = chip.bf16;
        nativeNote = {
          zh: chip.short + ' 无原生 FP4 硬件：权重量化省显存与带宽，片上反量化按 BF16（' + fmtTflops(chip.bf16) + '）计',
          en: chip.short + ' lacks native FP4 silicon: W4 weight compression saves BW; compute caps at BF16 (' + fmtTflops(chip.bf16) + ')'
        };
      }
    }

    const sparseApplied = Boolean(sparseOn && chip.hasSparse24);
    const effPeak = densePeak * (sparseApplied ? 2 : 1);
    const ridgeDense = densePeak / chip.bwTbs;
    const ridgeEff = effPeak / chip.bwTbs;

    return {
      densePeak,
      effPeak,
      sparseApplied,
      ridgeDense,
      ridgeEff,
      nativeNote
    };
  }

  function evaluateChip(chip, st) {
    const prec = PREC_MAP.get(st.prec) || PRECISIONS[0];
    const comp = resolveChipCompute(chip, prec.id, st.sparse);
    const bwTbs = chip.bwTbs; // TB/s = 1e12 B/s
    const bwBytesPerSec = bwTbs * 1e12;
    const peakFlopsSec = comp.effPeak * 1e12;
    const denseFlopsSec = comp.densePeak * 1e12;

    const wFrac = clamp(st.wfrac, 15, 85) / 100;
    const wBytes = chip.memGb * 1e9 * wFrac; // Single-chip weight footprint
    const nTotal = wBytes / prec.wBytes; // Total params resident on this chip
    const sparsity = clamp(st.moe, 1, 18);
    const nActive = nTotal / sparsity;

    const kvBytesPerTok = st.kvBaseKB * 1024 * (prec.kvBytes / 2.0);
    const kvBudgetBytes = chip.memGb * 1e9 * (1 - wFrac) * 0.90;
    const maxBatchVram = Math.max(1, Math.floor(kvBudgetBytes / (st.ctx * kvBytesPerTok)));

    // 1. Decode operating point at current Batch B
    const B = st.bs;
    const L = st.ctx;
    const decFlops = 2 * B * nActive;
    const decKvBytes = B * L * kvBytesPerTok;
    const decTotalBytes = wBytes + decKvBytes;
    const decAi = decFlops / decTotalBytes;
    const decWeightOnlyAi = (2 * B * nActive) / wBytes; // = 2*B / (wBytes_per_param * sparsity)
    const decAttnAi = (2 * 8) / prec.kvBytes; // GQA g=8: independent of Batch Size B!

    const decAttainable = Math.min(comp.effPeak, bwTbs * decAi);
    const decAttainableDense = Math.min(comp.densePeak, bwTbs * decAi);
    const isDecComputeBound = decAi >= comp.ridgeEff;
    const decMfu = clamp((decAttainable / comp.effPeak) * 100, 0, 100);
    const decMbu = clamp(((decAttainable / Math.max(decAi, 1e-9)) / bwTbs) * 100, 0, 100);

    // Measured Ascend 910C check
    let measuredAttainable = null;
    let measuredRidge = null;
    if (chip.measured) {
      measuredRidge = chip.measured.mid / chip.measured.effBwTbs;
      measuredAttainable = Math.min(chip.measured.mid, chip.measured.effBwTbs * decAi);
    }

    // 2. Prefill operating point (full prompt L, with realistic activation/tile ceiling)
    const dModelEff = 4096;
    const preFlops = 2 * L * nActive;
    const preActBytes = L * dModelEff * prec.wBytes * 5 * (nActive / 1e10);
    const preBytes = wBytes + L * kvBytesPerTok + preActBytes;
    const preAi = clamp(preFlops / Math.max(preBytes, 1), 1, 9000);
    const preAttainable = Math.min(comp.effPeak, bwTbs * preAi);
    const isPreComputeBound = preAi >= comp.ridgeEff;
    const preMfu = clamp((preAttainable / comp.effPeak) * 100, 0, 100);

    // 3. Reiner Pope Decode Latency & Cost model as a function of B
    function stepMetrics(batchVal) {
      const tCompMs = ((2 * batchVal * nActive) / peakFlopsSec) * 1000;
      const tWeightsMs = (wBytes / bwBytesPerSec) * 1000;
      const tKvMs = ((batchVal * L * kvBytesPerTok) / bwBytesPerSec) * 1000;
      const tMemMs = tWeightsMs + tKvMs;
      const tStepMs = Math.max(tCompMs, tMemMs);
      const tCompDenseMs = ((2 * batchVal * nActive) / denseFlopsSec) * 1000;
      const tStepDenseMs = Math.max(tCompDenseMs, tMemMs);
      const tokPerSec = batchVal / (tStepMs / 1000);
      const costPerTokMs = tStepMs / batchVal; // chip-ms per generated token
      return { tCompMs, tWeightsMs, tKvMs, tMemMs, tStepMs, tStepDenseMs, tokPerSec, costPerTokMs };
    }

    const curStep = stepMetrics(B);
    // Asymptotic large-B cost floor = max(2*N_active/Peak, L*kvBytesPerTok/BW) in ms/tok
    const compFloorMs = ((2 * nActive) / peakFlopsSec) * 1000;
    const kvFloorMs = ((L * kvBytesPerTok) / bwBytesPerSec) * 1000;
    const costFloorMs = Math.max(compFloorMs, kvFloorMs);
    const relCost = curStep.costPerTokMs / Math.max(costFloorMs, 1e-9);

    // Optimal Batch B* (Ideal weight-only = (Ridge * wBytes_per_param / 2) * Sparsity)
    const bStarIdeal = (comp.ridgeEff * prec.wBytes / 2) * sparsity;
    const bStarDenseIdeal = (comp.ridgeDense * prec.wBytes / 2) * sparsity;
    const kvDominatesCompute = kvFloorMs >= compFloorMs;
    const bStarWithKv = kvDominatesCompute
      ? null
      : (wBytes / bwBytesPerSec) / (((2 * nActive) / peakFlopsSec) - ((L * kvBytesPerTok) / bwBytesPerSec));

    // HBM Drain Cycle ("15-20ms Train")
    const hbmDrainMs = (chip.memGb * 1e9 / bwBytesPerSec) * 1000;
    const weightScanMs = hbmDrainMs * wFrac;
    const seatFillPct = clamp((B / Math.max(bStarIdeal, 1)) * 100, 0, 100);
    const kvShareOfMemPct = (curStep.tKvMs / Math.max(curStep.tMemMs, 1e-9)) * 100;

    // Regime classification for Fast / Optimal / Slow mode
    const ratioToKnee = B / Math.max(bStarIdeal, 1);
    let econRegime = 'optimal';
    if (ratioToKnee < 0.45) econRegime = 'fast';
    else if (ratioToKnee > 1.8) econRegime = 'slow';

    // Sparsity real speedup at current Decode point
    const sparseSpeedup = curStep.tStepDenseMs / Math.max(curStep.tStepMs, 1e-9);

    return {
      chip,
      prec,
      ...comp,
      wFrac,
      wBytes,
      nTotal,
      nActive,
      sparsity,
      kvBytesPerTok,
      maxBatchVram,
      decAi,
      decWeightOnlyAi,
      decAttnAi,
      decAttainable,
      decAttainableDense,
      isDecComputeBound,
      decMfu,
      decMbu,
      measuredAttainable,
      measuredRidge,
      preAi,
      preAttainable,
      isPreComputeBound,
      preMfu,
      curStep,
      costFloorMs,
      relCost,
      bStarIdeal,
      bStarDenseIdeal,
      bStarWithKv,
      kvDominatesCompute,
      hbmDrainMs,
      weightScanMs,
      seatFillPct,
      kvShareOfMemPct,
      econRegime,
      sparseSpeedup,
      stepMetrics
    };
  }

  /* ==================== URL STATE MANAGEMENT ==================== */
  function readInitialState(params) {
    const presetId = PRESET_MAP.has(params.preset) ? params.preset : '';
    const preset = presetId ? PRESET_MAP.get(presetId) : null;

    let chipId = CHIP_MAP.has(params.chip) ? params.chip : (preset ? preset.chip : 'h100-sxm');
    let vendor = VENDORS.some((v) => v.id === params.vendor)
      ? params.vendor
      : CHIP_MAP.get(chipId).vendor;
    // Ensure chip matches vendor if vendor was passed without chip
    if (!params.chip && params.vendor && CHIP_MAP.get(chipId).vendor !== vendor) {
      const first = CHIPS.find((c) => c.vendor === vendor);
      if (first) chipId = first.id;
    } else {
      vendor = CHIP_MAP.get(chipId).vendor;
    }

    const cmpId = params.cmp && CHIP_MAP.has(params.cmp) && params.cmp !== chipId ? params.cmp : 'none';
    const bs = clamp(Math.round(Number(params.bs) || (preset ? preset.bs : 64)), 1, 2048);
    const ctx = clamp(Math.round(Number(params.ctx) || (preset ? preset.ctx : 8192)), 512, 131072);
    const moe = clamp(Math.round(Number(params.moe) || (preset ? preset.moe : 1)), 1, 18);
    const prec = PREC_MAP.has(params.prec) ? params.prec : (preset ? preset.prec : 'bf16');
    const sparse = params.sparse === '1' || params.sparse === 'true';
    const wfrac = clamp(Math.round(Number(params.wfrac) || (preset ? preset.wfrac : 50)), 15, 85);
    const kvBaseKB = preset ? preset.kvBaseKB : 16;

    return {
      vendor,
      chip: chipId,
      cmp: cmpId,
      bs,
      ctx,
      moe,
      prec,
      sparse,
      wfrac,
      kvBaseKB,
      preset: presetId,
      animStep: 0,
      animPlaying: !matchMedia('(prefers-reduced-motion: reduce)').matches
    };
  }

  function syncStateToUrl(st) {
    ATLAS.setParams({
      vendor: st.vendor,
      chip: st.chip,
      cmp: st.cmp === 'none' ? null : st.cmp,
      bs: st.bs,
      ctx: st.ctx,
      moe: st.moe,
      prec: st.prec,
      sparse: st.sparse ? '1' : '0',
      wfrac: st.wfrac,
      preset: st.preset || null
    }, { replace: true });
  }

  /* ==================== SVG LABEL DE-CONFLICTION HELPER ==================== */
  function estimateTextWidth(text, size) {
    let w = 0;
    for (const ch of String(text)) {
      w += ch.charCodeAt(0) > 255 ? size * 1.02 : size * 0.62;
    }
    return w;
  }

  function layoutSvgLabels(specs, bounds) {
    // Greedy deterministic non-overlapping placement inside bounds { xMin, xMax, yMin, yMax }.
    const placed = [];
    const sorted = [...specs].sort((a, b) => (b.priority || 0) - (a.priority || 0));

    function makeBox(x, y, w, h, anchor) {
      let x1 = anchor === 'end' ? x - w : (anchor === 'middle' ? x - w / 2 : x);
      let x2 = x1 + w;
      if (x1 < bounds.xMin) {
        x1 = bounds.xMin;
        x2 = x1 + w;
      }
      if (x2 > bounds.xMax) {
        x2 = bounds.xMax;
        x1 = Math.max(bounds.xMin, x2 - w);
      }
      const clampedY = clamp(y, bounds.yMin + h, bounds.yMax);
      return {
        x1, x2, y1: clampedY - h, y2: clampedY + 2,
        drawX: anchor === 'end' ? x2 : (anchor === 'middle' ? (x1 + x2) / 2 : x1),
        drawY: clampedY
      };
    }

    function collides(box, pad = 4) {
      for (const p of placed) {
        const ox = Math.min(box.x2, p.x2) - Math.max(box.x1, p.x1);
        const oy = Math.min(box.y2, p.y2) - Math.max(box.y1, p.y1);
        if (ox > -pad && oy > -pad) return true;
      }
      return false;
    }

    const out = [];
    for (const s of sorted) {
      const size = s.size || 11;
      const w = estimateTextWidth(s.text, size) + 6;
      const h = size + 4;
      const dyList = s.dyCandidates || [0, -16, 16, -32, 32, -48, 48, -64, 64];
      const anchorList = s.altAnchor ? [s.anchor, s.altAnchor] : [s.anchor];

      let best = null;
      for (const anc of anchorList) {
        const baseX = anc === s.anchor ? s.x : (s.altX !== undefined ? s.altX : s.x);
        for (const dy of dyList) {
          const cand = makeBox(baseX, s.y + dy, w, h, anc);
          if (!collides(cand)) {
            best = { ...s, anchor: anc, ...cand };
            break;
          }
        }
        if (best) break;
      }
      if (!best) {
        // Fallback: pick candidate with minimal overlap area
        let minArea = Infinity;
        for (const anc of anchorList) {
          const baseX = anc === s.anchor ? s.x : (s.altX !== undefined ? s.altX : s.x);
          for (const dy of dyList) {
            const cand = makeBox(baseX, s.y + dy, w, h, anc);
            let area = 0;
            for (const p of placed) {
              const ox = Math.max(0, Math.min(cand.x2, p.x2) - Math.max(cand.x1, p.x1) + 4);
              const oy = Math.max(0, Math.min(cand.y2, p.y2) - Math.max(cand.y1, p.y1) + 4);
              area += ox * oy;
            }
            if (area < minArea) {
              minArea = area;
              best = { ...s, anchor: anc, ...cand };
            }
          }
        }
      }
      placed.push(best);
      out.push(best);
    }
    return out;
  }

  /* ==================== SVG 1: LOG-LOG ROOFLINE CHART ==================== */
  function buildRooflineSvg(primary, compare, st) {
    const t = ATLAS.t;
    const W = 680, H = 432;
    const padL = 62, padR = 24, padT = 40, padB = 54;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minX = 0.5, maxX = 10000;
    const logMinX = Math.log10(minX), logMaxX = Math.log10(maxX);

    // Ensure comfortable headroom above the highest ceiling line
    const peaks = [primary.effPeak, primary.densePeak * (primary.chip.hasSparse24 ? 2 : 1)];
    if (compare) peaks.push(compare.effPeak, compare.densePeak);
    const topPeak = Math.max(...peaks, 1000);
    const maxY = Math.pow(10, Math.ceil(Math.log10(topPeak * 2.1)));
    const minY = 1;
    const logMinY = Math.log10(minY), logMaxY = Math.log10(maxY);

    const sx = (ai) => padL + ((Math.log10(clamp(ai, minX, maxX)) - logMinX) / (logMaxX - logMinX)) * plotW;
    const sy = (tf) => padT + plotH - ((Math.log10(clamp(tf, minY, maxY)) - logMinY) / (logMaxY - logMinY)) * plotH;

    const svg = svgEl('svg', {
      class: 'mod-roof-svg',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': t('三家芯片实时对数 Roofline 性能图', 'Real-time log-log Roofline chart across NVIDIA, TPU, and Ascend')
    });

    // Subtle background zones (Memory-Bound left of Ridge, Compute-Bound right of Ridge)
    const ridgeX = sx(primary.ridgeEff);
    svg.append(
      svgEl('rect', {
        x: padL, y: padT, width: Math.max(0, ridgeX - padL), height: plotH,
        fill: 'var(--orange)', 'fill-opacity': '0.045'
      }),
      svgEl('rect', {
        x: ridgeX, y: padT, width: Math.max(0, padL + plotW - ridgeX), height: plotH,
        fill: 'var(--green)', 'fill-opacity': '0.045'
      })
    );

    // Dedicated top header band ABOVE padT (zero overlap with ceiling curves!)
    const memWidth = ridgeX - padL;
    const compWidth = padL + plotW - ridgeX;
    if (memWidth > 76) {
      svg.append(svgEl('text', {
        x: padL + memWidth / 2, y: 24, 'text-anchor': 'middle',
        fill: 'var(--orange)', 'font-size': '11', 'font-weight': '650', opacity: '0.92',
        text: memWidth > 175
          ? t('Memory-Bound（显存带宽受限）', 'Memory-Bound (HBM BW)')
          : 'Memory-Bound'
      }));
    }
    if (compWidth > 76) {
      svg.append(svgEl('text', {
        x: ridgeX + compWidth / 2, y: 24, 'text-anchor': 'middle',
        fill: 'var(--green)', 'font-size': '11', 'font-weight': '650', opacity: '0.92',
        text: compWidth > 175
          ? t('Compute-Bound（算力平顶）', 'Compute-Bound (Peak FLOPS)')
          : 'Compute-Bound'
      }));
    }

    // Grid lines (X: powers of 10)
    const xTicks = [1, 10, 100, 1000, 10000];
    for (const v of xTicks) {
      const gx = sx(v);
      svg.append(
        svgEl('line', {
          x1: gx, y1: padT, x2: gx, y2: padT + plotH,
          stroke: 'var(--divider)', 'stroke-width': '1'
        }),
        svgEl('text', {
          x: gx, y: padT + plotH + 17, 'text-anchor': 'middle',
          fill: 'var(--subtle)', 'font-size': '11', class: 'mod-roof-mono',
          text: v >= 1000 ? (v / 1000) + 'k' : String(v)
        })
      );
    }

    // Grid lines (Y: powers of 10)
    const maxExpY = Math.round(logMaxY);
    for (let e = 0; e <= maxExpY; e++) {
      const v = Math.pow(10, e);
      const gy = sy(v);
      svg.append(
        svgEl('line', {
          x1: padL, y1: gy, x2: padL + plotW, y2: gy,
          stroke: 'var(--divider)', 'stroke-width': '1'
        }),
        svgEl('text', {
          x: padL - 8, y: gy + 4, 'text-anchor': 'end',
          fill: 'var(--subtle)', 'font-size': '11', class: 'mod-roof-mono',
          text: v >= 1000 ? (v / 1000) + 'k' : String(v)
        })
      );
    }

    // Axes frame
    svg.append(
      svgEl('line', { x1: padL, y1: padT, x2: padL, y2: padT + plotH, stroke: 'var(--outline)', 'stroke-width': '1.2' }),
      svgEl('line', { x1: padL, y1: padT + plotH, x2: padL + plotW, y2: padT + plotH, stroke: 'var(--outline)', 'stroke-width': '1.2' }),
      svgEl('text', {
        x: padL + plotW / 2, y: H - 10, 'text-anchor': 'middle',
        fill: 'var(--foreground)', 'font-size': '12', 'font-weight': '600',
        text: t('算术强度 Arithmetic Intensity (FLOP / Byte · 对数刻度)', 'Arithmetic Intensity (FLOP / Byte · log scale)')
      }),
      svgEl('text', {
        x: 15, y: padT + plotH / 2, 'text-anchor': 'middle',
        transform: `rotate(-90 15 ${padT + plotH / 2})`,
        fill: 'var(--foreground)', 'font-size': '12', 'font-weight': '600',
        text: t('可达算力 Attainable TFLOPS（对数）', 'Attainable TFLOPS (log)')
      })
    );

    function roofPoints(bwTbs, peakTflops) {
      const r = peakTflops / bwTbs;
      const yAtMin = bwTbs * minX;
      const pts = [];
      if (yAtMin >= minY) {
        pts.push([sx(minX), sy(Math.min(peakTflops, yAtMin))]);
      } else {
        const xStart = minY / bwTbs;
        pts.push([sx(xStart), sy(minY)]);
      }
      if (r > minX && r < maxX) {
        pts.push([sx(r), sy(peakTflops)]);
      }
      pts.push([sx(maxX), sy(peakTflops)]);
      return pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    }

    const labelSpecs = [];

    // Optional Compare Chip Roofline (purple)
    if (compare) {
      svg.append(svgEl('polyline', {
        points: roofPoints(compare.chip.bwTbs, compare.effPeak),
        fill: 'none',
        stroke: 'var(--purple)',
        'stroke-width': '2.3',
        'stroke-dasharray': '7 4',
        opacity: '0.9'
      }));
      const cmpRx = sx(compare.ridgeEff);
      const cmpRy = sy(compare.effPeak);
      svg.append(svgEl('circle', {
        cx: cmpRx, cy: cmpRy, r: '4',
        fill: 'var(--purple)', stroke: 'var(--background)', 'stroke-width': '1.5'
      }));
      labelSpecs.push({
        x: padL + plotW - 6, y: cmpRy - 6, anchor: 'end',
        color: 'var(--purple)', size: 11, weight: '650', mono: true, priority: 70,
        text: `${compare.chip.short} · ${fmtTflops(compare.effPeak)}${compare.sparseApplied ? '*' : ''}`
      });
    }

    // Ascend 910C Measured Single-Die Roofline Band & Dashed Line
    if (primary.chip.measured) {
      const m = primary.chip.measured;
      const yLow = sy(m.low);
      const yHigh = sy(m.high);
      const rHigh = m.high / m.effBwTbs;
      svg.append(
        svgEl('rect', {
          x: sx(rHigh), y: yHigh,
          width: Math.max(0, padL + plotW - sx(rHigh)),
          height: Math.max(4, yLow - yHigh),
          fill: 'var(--purple)', 'fill-opacity': '0.18'
        }),
        svgEl('polyline', {
          points: roofPoints(m.effBwTbs, m.mid),
          fill: 'none',
          stroke: 'var(--purple)',
          'stroke-width': '2.4',
          'stroke-dasharray': '6 4'
        })
      );
      labelSpecs.push({
        x: padL + plotW - 6, y: yLow + 15, anchor: 'end',
        color: 'var(--purple)', size: 11, weight: '700', mono: false, priority: 82,
        text: t(
          `910C 实测 ${m.low}–${m.high} TFLOPS（H3 ${m.h3Gemm}）`,
          `910C Measured ${m.low}–${m.high} TFLOPS (H3 ${m.h3Gemm})`
        )
      });
    }

    // Primary Chip Dense Roofline
    const primaryColor = primary.chip.vendor === 'tpu'
      ? 'var(--blue)'
      : (primary.chip.vendor === 'ascend' ? 'var(--purple)' : 'var(--green)');

    svg.append(svgEl('polyline', {
      points: roofPoints(primary.chip.bwTbs, primary.densePeak),
      fill: 'none',
      stroke: primaryColor,
      'stroke-width': primary.sparseApplied ? '2.2' : '3',
      'stroke-dasharray': primary.chip.roadmap ? '8 4' : null,
      opacity: primary.sparseApplied ? '0.68' : '1'
    }));

    // Primary Chip 2:4 Sparse Ceiling
    if (primary.sparseApplied) {
      svg.append(svgEl('polyline', {
        points: roofPoints(primary.chip.bwTbs, primary.effPeak),
        fill: 'none',
        stroke: 'var(--orange)',
        'stroke-width': '2.8',
        'stroke-dasharray': '6 4'
      }));
      const jumpX = clamp(sx(primary.ridgeEff * 1.45), padL + 84, padL + plotW - 135);
      const yD = sy(primary.densePeak);
      const yS = sy(primary.effPeak);
      svg.append(svgEl('line', {
        x1: jumpX, y1: yD - 2, x2: jumpX, y2: yS + 4,
        stroke: 'var(--orange)', 'stroke-width': '1.6'
      }));
      labelSpecs.push({
        x: jumpX + 7, y: (yD + yS) / 2 + 4,
        anchor: 'start', altAnchor: 'end', altX: jumpX - 7,
        color: 'var(--orange)', size: 11, weight: '700', mono: true, priority: 64,
        text: t('2:4 稀疏 2×*', '2:4 Sparse 2×*')
      });
    }

    // Ceiling label for Primary Chip
    const primaryCeilY = sy(primary.effPeak);
    labelSpecs.push({
      x: padL + plotW - 6, y: primaryCeilY - 7, anchor: 'end',
      color: primary.sparseApplied ? 'var(--orange)' : primaryColor,
      size: 11.5, weight: '700', mono: true, priority: 90,
      text: `${primary.chip.short} ${primary.prec.id.toUpperCase()} · ${fmtTflops(primary.effPeak)}${primary.sparseApplied ? '*' : ''}`
    });

    // Ridge Point vertical dashed line + marker
    const ridgeY = sy(primary.effPeak);
    svg.append(
      svgEl('line', {
        x1: ridgeX, y1: ridgeY, x2: ridgeX, y2: padT + plotH,
        stroke: primary.sparseApplied ? 'var(--orange)' : primaryColor,
        'stroke-width': '1.3', 'stroke-dasharray': '4 3', opacity: '0.75'
      }),
      svgEl('circle', {
        cx: ridgeX, cy: ridgeY, r: '5',
        fill: primary.sparseApplied ? 'var(--orange)' : primaryColor,
        stroke: 'var(--background)', 'stroke-width': '2'
      })
    );

    const ridgeAnchor = ridgeX > padL + plotW * 0.65 ? 'end' : 'start';
    labelSpecs.push({
      x: ridgeAnchor === 'end' ? ridgeX - 7 : ridgeX + 7,
      y: padT + plotH - 8,
      anchor: ridgeAnchor,
      altAnchor: ridgeAnchor === 'end' ? 'start' : 'end',
      altX: ridgeAnchor === 'end' ? ridgeX + 7 : ridgeX - 7,
      color: primary.sparseApplied ? 'var(--orange)' : primaryColor,
      size: 11, weight: '700', mono: true, priority: 75,
      text: t(`拐点 ${Math.round(primary.ridgeEff)} FLOP/B`, `Ridge ${Math.round(primary.ridgeEff)} FLOP/B`)
    });

    // Bandwidth slope label positioned cleanly near the lower-left start of slope
    const slopeAi = 1.4;
    const slopeX = sx(slopeAi);
    const slopeY = sy(Math.min(primary.effPeak, primary.chip.bwTbs * slopeAi));
    labelSpecs.push({
      x: slopeX + 8, y: slopeY + 15, anchor: 'start',
      color: primaryColor, size: 10.5, weight: '650', mono: true, priority: 45,
      text: `${primary.chip.bwTbs.toFixed(2)} TB/s`
    });

    // ==================== 3 LIVE WORKLOAD DOTS ====================
    const decX = sx(primary.decAi);
    const decY = sy(primary.decAttainable);
    const preX = sx(primary.preAi);
    const preY = sy(primary.preAttainable);
    const attnX = sx(primary.decAttnAi);
    const attnY = sy(Math.min(primary.effPeak, primary.chip.bwTbs * primary.decAttnAi));

    // Drop lines for Decode dot
    svg.append(
      svgEl('line', {
        x1: decX, y1: decY, x2: decX, y2: padT + plotH,
        stroke: 'var(--orange)', 'stroke-width': '1.2', 'stroke-dasharray': '2 2', opacity: '0.65'
      }),
      svgEl('line', {
        x1: padL, y1: decY, x2: decX, y2: decY,
        stroke: 'var(--orange)', 'stroke-width': '1.2', 'stroke-dasharray': '2 2', opacity: '0.65'
      })
    );

    // 1) Decode Attn (KV-only) dot
    svg.append(svgEl('circle', {
      cx: attnX, cy: attnY, r: '5',
      fill: 'var(--subtle)', stroke: 'var(--background)', 'stroke-width': '1.8'
    }));
    labelSpecs.push({
      x: attnX + 9, y: attnY + 14, anchor: 'start', altAnchor: 'end', altX: attnX - 9,
      color: 'var(--subtle)', size: 10.5, weight: '650', mono: false, priority: 55,
      text: `Attn KV (${primary.decAttnAi.toFixed(0)} FLOP/B)`
    });

    // 2) Prefill diamond
    svg.append(svgEl('polygon', {
      points: `${preX},${preY - 7} ${preX + 7},${preY} ${preX},${preY + 7} ${preX - 7},${preY}`,
      fill: 'var(--blue)', stroke: 'var(--background)', 'stroke-width': '1.8'
    }));
    const preAnchor = preX > padL + plotW * 0.58 ? 'end' : 'start';
    labelSpecs.push({
      x: preAnchor === 'end' ? preX - 11 : preX + 11,
      y: preY + 18,
      anchor: preAnchor,
      altAnchor: preAnchor === 'end' ? 'start' : 'end',
      altX: preAnchor === 'end' ? preX + 11 : preX - 11,
      color: 'var(--blue)', size: 11, weight: '700', mono: false, priority: 68,
      text: `Prefill (${Math.round(primary.preAi)} FLOP/B)`
    });

    // 3) Decode Main dot (hero orange)
    svg.append(
      svgEl('circle', { cx: decX, cy: decY, r: '11', fill: 'var(--orange)', 'fill-opacity': '0.18' }),
      svgEl('circle', { cx: decX, cy: decY, r: '6', fill: 'var(--orange)', stroke: 'var(--background)', 'stroke-width': '2' })
    );
    const decAnchor = decX > padL + plotW * 0.52 ? 'end' : 'start';
    labelSpecs.push({
      x: decAnchor === 'end' ? decX - 11 : decX + 11,
      y: decY - 12,
      anchor: decAnchor,
      altAnchor: decAnchor === 'end' ? 'start' : 'end',
      altX: decAnchor === 'end' ? decX + 11 : decX - 11,
      color: 'var(--orange)', size: 11.5, weight: '750', mono: false, priority: 100,
      text: `Decode B=${st.bs} (${primary.decAi < 10 ? primary.decAi.toFixed(1) : Math.round(primary.decAi)} FLOP/B · ${fmtTflops(primary.decAttainable)})`
    });

    // Render all de-conflicted labels
    const laidOut = layoutSvgLabels(labelSpecs, {
      xMin: padL + 6,
      xMax: padL + plotW - 6,
      yMin: padT + 6,
      yMax: padT + plotH - 6
    });
    for (const lb of laidOut) {
      svg.append(svgEl('text', {
        x: lb.drawX.toFixed(1),
        y: lb.drawY.toFixed(1),
        'text-anchor': lb.anchor,
        fill: lb.color,
        'font-size': String(lb.size),
        'font-weight': lb.weight,
        class: lb.mono ? 'mod-roof-halo mod-roof-mono' : 'mod-roof-halo',
        text: lb.text
      }));
    }

    return svg;
  }

  /* ==================== SVG 2: REINER POPE LATENCY vs COST/TOKEN DUAL CURVE ==================== */
  function buildEconomicsSvg(primary, compare, st) {
    const t = ATLAS.t;
    const W = 580, H = 432;
    const padL = 58, padR = 64, padT = 40, padB = 54;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const bsGrid = [];
    for (let i = 0; i <= 55; i++) {
      bsGrid.push(Math.pow(2, (i / 55) * 11)); // 1 .. 2048
    }

    const pSamples = bsGrid.map((b) => {
      const m = primary.stepMetrics(b);
      return { b, lat: m.tStepMs, costRel: m.costPerTokMs / Math.max(primary.costFloorMs, 1e-9) };
    });
    const cSamples = compare ? bsGrid.map((b) => {
      const m = compare.stepMetrics(b);
      return { b, lat: m.tStepMs, costRel: m.costPerTokMs / Math.max(primary.costFloorMs, 1e-9) };
    }) : null;

    const maxLat = Math.max(
      ...pSamples.map((s) => s.lat),
      ...(cSamples ? cSamples.map((s) => s.lat) : [0]),
      10
    ) * 1.15;
    const minLat = 0;

    const maxCostLog = 3; // 1000x
    const minCostLog = 0; // 1x floor

    const sx = (b) => padL + (Math.log2(clamp(b, 1, 2048)) / 11) * plotW;
    const syLat = (ms) => padT + plotH - (clamp(ms, minLat, maxLat) / maxLat) * plotH;
    const syCost = (rel) => {
      const lg = clamp(Math.log10(Math.max(rel, 1)), minCostLog, maxCostLog);
      return padT + plotH - ((lg - minCostLog) / (maxCostLog - minCostLog)) * plotH;
    };

    const svg = svgEl('svg', {
      class: 'mod-roof-svg',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': t('Reiner Pope 延迟 vs 每 Token 成本双曲线', 'Reiner Pope Latency vs. Cost per Token Pareto dual-curve')
    });

    // Subtle zone bands
    const kneeB = clamp(primary.bStarIdeal, 1, 2048);
    const kneeX = sx(kneeB);
    svg.append(
      svgEl('rect', {
        x: padL, y: padT, width: Math.max(0, kneeX - padL), height: plotH,
        fill: 'var(--blue)', 'fill-opacity': '0.04'
      }),
      svgEl('rect', {
        x: kneeX, y: padT, width: Math.max(0, padL + plotW - kneeX), height: plotH,
        fill: 'var(--green)', 'fill-opacity': '0.04'
      })
    );

    // Zone titles in dedicated top header strip ABOVE padT (zero collision with 1000x tick!)
    const fastW = kneeX - padL;
    const slowW = padL + plotW - kneeX;
    if (fastW > 70) {
      svg.append(svgEl('text', {
        x: padL + fastW / 2, y: 24, 'text-anchor': 'middle',
        fill: 'var(--blue)', 'font-size': '10.5', 'font-weight': '650', opacity: '0.92',
        text: fastW > 185
          ? t('Fast Mode（延迟贴底 · 成本飙升）', 'Fast Mode (Low Lat · High Cost)')
          : 'Fast Mode'
      }));
    }
    if (slowW > 70) {
      svg.append(svgEl('text', {
        x: kneeX + slowW / 2, y: 24, 'text-anchor': 'middle',
        fill: 'var(--green)', 'font-size': '10.5', 'font-weight': '650', opacity: '0.92',
        text: slowW > 185
          ? t('Slow Mode（成本贴底 · 延迟上升）', 'Slow Mode (Low Cost · High Lat)')
          : 'Slow Mode'
      }));
    }

    // X grid ticks
    const xTicks = [1, 4, 16, 64, 256, 1024, 2048];
    for (const b of xTicks) {
      const gx = sx(b);
      svg.append(
        svgEl('line', { x1: gx, y1: padT, x2: gx, y2: padT + plotH, stroke: 'var(--divider)', 'stroke-width': '1' }),
        svgEl('text', {
          x: gx, y: padT + plotH + 17, 'text-anchor': 'middle',
          fill: 'var(--subtle)', 'font-size': '10.5', class: 'mod-roof-mono',
          text: String(b)
        })
      );
    }

    // Left Y ticks (Latency ms)
    for (let i = 0; i <= 4; i++) {
      const ms = (maxLat / 4) * i;
      const gy = syLat(ms);
      svg.append(
        svgEl('line', { x1: padL, y1: gy, x2: padL + plotW, y2: gy, stroke: 'var(--divider)', 'stroke-width': '1' }),
        svgEl('text', {
          x: padL - 7, y: gy + 4, 'text-anchor': 'end',
          fill: 'var(--blue)', 'font-size': '10.5', class: 'mod-roof-mono',
          text: ms >= 100 ? Math.round(ms) : ms.toFixed(0)
        })
      );
    }

    // Right Y ticks (Cost/Token multiplier 1x, 10x, 100x, 1000x)
    for (const mult of [1, 10, 100, 1000]) {
      const gy = syCost(mult);
      svg.append(svgEl('text', {
        x: padL + plotW + 7, y: gy + 4, 'text-anchor': 'start',
        fill: 'var(--orange)', 'font-size': '10.5', class: 'mod-roof-mono',
        text: mult + '×'
      }));
    }

    // Axes lines & labels
    svg.append(
      svgEl('line', { x1: padL, y1: padT, x2: padL, y2: padT + plotH, stroke: 'var(--blue)', 'stroke-width': '1.2', opacity: '0.75' }),
      svgEl('line', { x1: padL + plotW, y1: padT, x2: padL + plotW, y2: padT + plotH, stroke: 'var(--orange)', 'stroke-width': '1.2', opacity: '0.75' }),
      svgEl('line', { x1: padL, y1: padT + plotH, x2: padL + plotW, y2: padT + plotH, stroke: 'var(--outline)', 'stroke-width': '1.2' }),
      svgEl('text', {
        x: padL + plotW / 2, y: H - 10, 'text-anchor': 'middle',
        fill: 'var(--foreground)', 'font-size': '12', 'font-weight': '600',
        text: t('Batch Size B（同时 Decode 的序列数 · 对数刻度）', 'Batch Size B (concurrent decode sequences · log)')
      }),
      svgEl('text', {
        x: 14, y: padT + plotH / 2, 'text-anchor': 'middle',
        transform: `rotate(-90 14 ${padT + plotH / 2})`,
        fill: 'var(--blue)', 'font-size': '11.5', 'font-weight': '650',
        text: t('单步延迟 TPOT (ms)', 'Latency TPOT (ms)')
      }),
      svgEl('text', {
        x: W - 12, y: padT + plotH / 2, 'text-anchor': 'middle',
        transform: `rotate(90 ${W - 12} ${padT + plotH / 2})`,
        fill: 'var(--orange)', 'font-size': '11.5', 'font-weight': '650',
        text: t('相对单 Token 成本（× 下限）', 'Rel. Cost / Token (× floor)')
      })
    );

    // Optional Compare chip curves
    if (cSamples) {
      const cLatPts = cSamples.map((s) => `${sx(s.b).toFixed(1)},${syLat(s.lat).toFixed(1)}`).join(' ');
      const cCostPts = cSamples.map((s) => `${sx(s.b).toFixed(1)},${syCost(s.costRel).toFixed(1)}`).join(' ');
      svg.append(
        svgEl('polyline', {
          points: cLatPts, fill: 'none', stroke: 'var(--purple)', 'stroke-width': '1.9', 'stroke-dasharray': '5 4', opacity: '0.8'
        }),
        svgEl('polyline', {
          points: cCostPts, fill: 'none', stroke: 'var(--purple)', 'stroke-width': '1.5', 'stroke-dasharray': '2 3', opacity: '0.65'
        })
      );
    }

    // Primary Latency & Cost curves
    const pLatPts = pSamples.map((s) => `${sx(s.b).toFixed(1)},${syLat(s.lat).toFixed(1)}`).join(' ');
    const pCostPts = pSamples.map((s) => `${sx(s.b).toFixed(1)},${syCost(s.costRel).toFixed(1)}`).join(' ');
    svg.append(
      svgEl('polyline', { points: pLatPts, fill: 'none', stroke: 'var(--blue)', 'stroke-width': '2.8' }),
      svgEl('polyline', { points: pCostPts, fill: 'none', stroke: 'var(--orange)', 'stroke-width': '2.6' })
    );

    // Optimal Knee B* vertical line
    svg.append(svgEl('line', {
      x1: kneeX, y1: padT, x2: kneeX, y2: padT + plotH,
      stroke: 'var(--green)', 'stroke-width': '1.6', 'stroke-dasharray': '5 3'
    }));

    const econLabels = [];
    const kneeAnchor = kneeX > padL + plotW * 0.65 ? 'end' : 'start';
    econLabels.push({
      x: kneeAnchor === 'end' ? kneeX - 7 : kneeX + 7,
      y: padT + 18,
      anchor: kneeAnchor,
      altAnchor: kneeAnchor === 'end' ? 'start' : 'end',
      altX: kneeAnchor === 'end' ? kneeX + 7 : kneeX - 7,
      color: 'var(--green)', size: 11, weight: '700', mono: true, priority: 75,
      text: primary.bStarIdeal > 2048
        ? `B*=${Math.round(primary.bStarIdeal)} (→)`
        : `B*≈${Math.round(primary.bStarIdeal)}`
    });

    // Optional KV VRAM cap marker
    if (primary.maxBatchVram < 2048) {
      const capX = sx(primary.maxBatchVram);
      svg.append(svgEl('line', {
        x1: capX, y1: padT, x2: capX, y2: padT + plotH,
        stroke: 'var(--purple)', 'stroke-width': '1.2', 'stroke-dasharray': '2 3', opacity: '0.8'
      }));
      const capAnchor = capX > padL + plotW * 0.65 ? 'end' : 'start';
      econLabels.push({
        x: capAnchor === 'end' ? capX - 6 : capX + 6,
        y: padT + 36,
        anchor: capAnchor,
        altAnchor: capAnchor === 'end' ? 'start' : 'end',
        altX: capAnchor === 'end' ? capX + 6 : capX - 6,
        color: 'var(--purple)', size: 10.5, weight: '650', mono: true, priority: 60,
        text: t(`KV上限 B≤${primary.maxBatchVram}`, `KV cap B≤${primary.maxBatchVram}`)
      });
    }

    // Current Batch B vertical cursor + dual live markers
    const curX = sx(st.bs);
    const curLatY = syLat(primary.curStep.tStepMs);
    const curCostY = syCost(primary.relCost);
    svg.append(
      svgEl('line', {
        x1: curX, y1: padT, x2: curX, y2: padT + plotH,
        stroke: 'var(--foreground)', 'stroke-width': '1.4', opacity: '0.45'
      }),
      svgEl('circle', {
        cx: curX, cy: curLatY, r: '5.5',
        fill: 'var(--blue)', stroke: 'var(--background)', 'stroke-width': '2'
      }),
      svgEl('circle', {
        cx: curX, cy: curCostY, r: '5.5',
        fill: 'var(--orange)', stroke: 'var(--background)', 'stroke-width': '2'
      })
    );

    const lblAnchor = curX > padL + plotW * 0.56 ? 'end' : 'start';
    const lblX = lblAnchor === 'end' ? curX - 10 : curX + 10;
    const altX = lblAnchor === 'end' ? curX + 10 : curX - 10;
    const altAnchor = lblAnchor === 'end' ? 'start' : 'end';

    econLabels.push(
      {
        x: lblX, y: curLatY - 9, anchor: lblAnchor, altAnchor, altX,
        color: 'var(--blue)', size: 11, weight: '700', mono: true, priority: 100,
        text: fmtMs(primary.curStep.tStepMs)
      },
      {
        x: lblX, y: curCostY + 15, anchor: lblAnchor, altAnchor, altX,
        color: 'var(--orange)', size: 11, weight: '700', mono: true, priority: 95,
        text: `${primary.relCost >= 100 ? Math.round(primary.relCost) : primary.relCost.toFixed(1)}× ${t('成本', 'cost')}`
      }
    );

    const laidOut = layoutSvgLabels(econLabels, {
      xMin: padL + 6,
      xMax: padL + plotW - 6,
      yMin: padT + 6,
      yMax: padT + plotH - 8
    });
    for (const lb of laidOut) {
      svg.append(svgEl('text', {
        x: lb.drawX.toFixed(1),
        y: lb.drawY.toFixed(1),
        'text-anchor': lb.anchor,
        fill: lb.color,
        'font-size': String(lb.size),
        'font-weight': lb.weight,
        class: lb.mono ? 'mod-roof-halo mod-roof-mono' : 'mod-roof-halo',
        text: lb.text
      }));
    }

    return svg;
  }

  /* ==================== SVG 3: 2:4 SPARSITY 4-ELEMENT DOT-PRODUCT VISUALIZER ==================== */
  function buildSparsityDotSvg(st) {
    const t = ATLAS.t;
    const W = 560, H = 264;
    const svg = svgEl('svg', {
      class: 'mod-roof-svg',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': t('2:4 结构化稀疏点积硬件周期对比图', '2:4 structured sparsity 4-element dot-product hardware cycle comparison')
    });

    const isSparse = st.sparse;
    const step = st.animStep % 4;

    const wDense = [3, 5, 2, 7];
    const wSparse = [3, 0, 2, 0];
    const acts = [10, 10, 10, 10];
    const weights = isSparse ? wSparse : wDense;

    // Header badge inside SVG (generous top margin)
    svg.append(
      svgEl('text', {
        x: 12, y: 20, fill: isSparse ? 'var(--orange)' : 'var(--green)',
        'font-size': '12', 'font-weight': '700',
        text: isSparse
          ? t('2:4 稀疏模式：每 4 个权重强制置零 2 个（存 [3, 2] + 2-bit 索引）', '2:4 Sparse Mode: 2 of every 4 weights forced to 0 ([3, 2] + 2-bit idx)')
          : t('Dense 真实模式：4 个非零权重全部做物理乘加（默认 LLM 实际状态）', 'Real Dense Mode: all 4 non-zero weights execute physical MACs (LLM default)')
      })
    );

    const cellW = 62, cellH = 34, gap = 10, startX = 12, rowW = 48, rowA = 124;

    svg.append(
      svgEl('text', { x: startX, y: rowW - 7, fill: 'var(--subtle)', 'font-size': '11', 'font-weight': '600', text: t('权重 W（4 元素组）', 'Weights W (4-elem group)') }),
      svgEl('text', { x: startX, y: rowA - 7, fill: 'var(--subtle)', 'font-size': '11', 'font-weight': '600', text: t('激活 X', 'Activations X') })
    );

    for (let i = 0; i < 4; i++) {
      const cx = startX + i * (cellW + gap);
      const isZero = isSparse && weights[i] === 0;
      const isActiveCycle = isSparse
        ? ((step % 2 === 0) && !isZero)
        : ((step < 2 && i < 2) || (step >= 2 && i >= 2));

      svg.append(
        svgEl('rect', {
          x: cx, y: rowW, width: cellW, height: cellH, rx: '7',
          fill: isZero
            ? 'color-mix(in srgb, var(--subtle) 10%, var(--background))'
            : (isActiveCycle
              ? (isSparse ? 'color-mix(in srgb, var(--orange) 22%, var(--background))' : 'color-mix(in srgb, var(--green) 22%, var(--background))')
              : 'var(--control)'),
          stroke: isZero
            ? 'var(--divider)'
            : (isActiveCycle ? (isSparse ? 'var(--orange)' : 'var(--green)') : 'var(--outline)'),
          'stroke-width': isActiveCycle ? '2' : '1.2',
          'stroke-dasharray': isZero ? '3 2' : null
        }),
        svgEl('text', {
          x: cx + cellW / 2, y: rowW + 22, 'text-anchor': 'middle',
          fill: isZero ? 'var(--muted-foreground)' : 'var(--foreground)',
          'font-size': '13.5', 'font-weight': '700', class: 'mod-roof-mono',
          text: String(weights[i])
        })
      );

      // 2-bit index tag with generous 14px gap below weight cell & 19px gap above Activations X!
      if (isSparse) {
        const bitCode = ['00', '01', '10', '11'][i];
        svg.append(svgEl('text', {
          x: cx + cellW / 2, y: rowW + cellH + 15, 'text-anchor': 'middle',
          fill: isZero ? 'var(--muted-foreground)' : 'var(--orange)',
          'font-size': '10', 'font-weight': isZero ? '500' : '700', class: 'mod-roof-mono',
          text: isZero ? t('跳过', 'skip') : `idx:${bitCode}`
        }));
      }

      svg.append(
        svgEl('rect', {
          x: cx, y: rowA, width: cellW, height: cellH, rx: '7',
          fill: isZero
            ? 'color-mix(in srgb, var(--subtle) 6%, var(--background))'
            : (isActiveCycle ? 'color-mix(in srgb, var(--blue) 18%, var(--background))' : 'var(--control)'),
          stroke: isZero ? 'var(--divider)' : (isActiveCycle ? 'var(--blue)' : 'var(--outline)'),
          'stroke-width': isActiveCycle ? '1.8' : '1.1',
          opacity: isZero ? '0.55' : '1'
        }),
        svgEl('text', {
          x: cx + cellW / 2, y: rowA + 22, 'text-anchor': 'middle',
          fill: isZero ? 'var(--muted-foreground)' : 'var(--foreground)',
          'font-size': '13', 'font-weight': '650', class: 'mod-roof-mono',
          text: String(acts[i])
        })
      );

      if (!isZero) {
        svg.append(svgEl('line', {
          x1: cx + cellW / 2, y1: rowA + cellH, x2: cx + cellW / 2, y2: rowA + cellH + 16,
          stroke: isActiveCycle ? (isSparse ? 'var(--orange)' : 'var(--green)') : 'var(--outline)',
          'stroke-width': isActiveCycle ? '2' : '1.2'
        }));
      }
    }

    // Physical MAC Unit Hardware Block (wider with generous inner padding)
    const macY = 176;
    svg.append(
      svgEl('rect', {
        x: 12, y: macY, width: 278, height: 76, rx: '10',
        fill: 'color-mix(in srgb, var(--page) 65%, var(--background))',
        stroke: 'var(--outline)', 'stroke-width': '1.3'
      }),
      svgEl('text', {
        x: 24, y: macY + 21, fill: 'var(--foreground)', 'font-size': '11.5', 'font-weight': '700',
        text: t('物理硬件：固定 2 个 MAC 乘法器 / 周期', 'Fixed Silicon: 2 Physical MAC Units / Cycle')
      })
    );

    const activePairText = isSparse
      ? 'Cycle 1/1: 3×10 + 2×10 → Done'
      : (step < 2
        ? 'Cycle 1/2: 3×10 + 5×10  (next: 2, 7)'
        : 'Cycle 2/2: 2×10 + 7×10  (done)');

    svg.append(
      svgEl('rect', {
        x: 24, y: macY + 32, width: 254, height: 32, rx: '6',
        fill: isSparse
          ? 'color-mix(in srgb, var(--orange) 14%, var(--background))'
          : 'color-mix(in srgb, var(--green) 14%, var(--background))',
        stroke: isSparse ? 'var(--orange)' : 'var(--green)', 'stroke-width': '1.2'
      }),
      svgEl('text', {
        x: 151, y: macY + 52, 'text-anchor': 'middle',
        fill: 'var(--foreground)', 'font-size': '11', 'font-weight': '650', class: 'mod-roof-mono',
        text: activePairText
      })
    );

    // Right Scoreboard Card inside SVG
    const boxX = 308, boxY = 44, boxW = 240, boxH = 208;
    svg.append(
      svgEl('rect', {
        x: boxX, y: boxY, width: boxW, height: boxH, rx: '10',
        fill: 'color-mix(in srgb, var(--page) 55%, var(--background))',
        stroke: isSparse ? 'var(--orange)' : 'var(--green)', 'stroke-width': '1.4'
      }),
      svgEl('text', {
        x: boxX + 14, y: boxY + 26, fill: 'var(--subtle)', 'font-size': '11.5', 'font-weight': '650',
        text: t('硬件记账方式（为何标称翻倍）', 'Throughput Accounting')
      })
    );

    const rows = isSparse
      ? [
          { k: t('物理执行乘加', 'Physical MACs'), v: '2 MACs', c: 'var(--foreground)' },
          { k: t('消耗硬件周期', 'Clock Cycles'), v: t('1 周期', '1 cycle'), c: 'var(--orange)' },
          { k: t('宣传册记账', 'Brochure Credit'), v: t('按原 4 ops 计', '4 logical ops'), c: 'var(--orange)' },
          { k: t('标称吞吐', 'Effective Rate'), v: '4 ops/cyc (2×*)', c: 'var(--orange)' }
        ]
      : [
          { k: t('物理执行乘加', 'Physical MACs'), v: '4 MACs', c: 'var(--foreground)' },
          { k: t('消耗硬件周期', 'Clock Cycles'), v: t('2 周期', '2 cycles'), c: 'var(--green)' },
          { k: t('真实记账', 'Actual Credit'), v: t('4 真实 ops', '4 real ops'), c: 'var(--green)' },
          { k: t('真实吞吐', 'Real Rate'), v: '2 ops/cyc (1×)', c: 'var(--green)' }
        ];

    rows.forEach((r, idx) => {
      const ry = boxY + 58 + idx * 33;
      svg.append(
        svgEl('text', { x: boxX + 14, y: ry, fill: 'var(--subtle)', 'font-size': '11.5', text: r.k }),
        svgEl('text', {
          x: boxX + boxW - 14, y: ry, 'text-anchor': 'end',
          fill: r.c, 'font-size': '12', 'font-weight': '700', class: 'mod-roof-mono',
          text: r.v
        })
      );
    });

    svg.append(svgEl('text', {
      x: boxX + 14, y: boxY + boxH - 16,
      fill: 'var(--muted-foreground)', 'font-size': '10.5',
      text: isSparse
        ? t('物理乘法器没翻倍，只是跳过了一半 0', 'Same MAC count; skips 50% zeros only')
        : t('主流 LLM 极少剪枝 2:4，默认跑在此档', 'Most LLMs do not prune 2:4; run Dense')
    }));

    return svg;
  }

  /* ==================== SVG 4: 15-20ms HBM DRAIN TRAIN VISUALIZER ==================== */
  function buildHbmTrainSvg(primary, st) {
    const t = ATLAS.t;
    const W = 560, H = 152;
    const svg = svgEl('svg', {
      class: 'mod-roof-svg',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': t('整块 HBM 扫盘周期与发车满载率示意图', 'Full HBM drain cycle and decode train seat-occupancy diagram')
    });

    const totalSeats = 20;
    const filledSeats = clamp(Math.round((primary.seatFillPct / 100) * totalSeats), 1, totalSeats);
    const overloaded = st.bs > primary.bStarIdeal * 1.15;

    // Top Cycle Readout Bar
    svg.append(
      svgEl('text', {
        x: 14, y: 20, fill: 'var(--foreground)', 'font-size': '12', 'font-weight': '700',
        text: t(
          `整块 HBM 扫盘周期 T_HBM = ${primary.chip.memGb} GB ÷ ${primary.chip.bwTbs.toFixed(2)} TB/s = ${fmtMs(primary.hbmDrainMs)}`,
          `Full HBM Drain Cycle T_HBM = ${primary.chip.memGb} GB ÷ ${primary.chip.bwTbs.toFixed(2)} TB/s = ${fmtMs(primary.hbmDrainMs)}`
        )
      }),
      svgEl('text', {
        x: 14, y: 39, fill: 'var(--subtle)', 'font-size': '11',
        text: t(
          `权重占 ${st.wfrac}% → 扫权重下界 ${fmtMs(primary.weightScanMs)} · 实际发车间隔 ${fmtMs(primary.curStep.tStepMs)}`,
          `Weights ${st.wfrac}% HBM → Weight-scan floor ${fmtMs(primary.weightScanMs)} · Actual TPOT ${fmtMs(primary.curStep.tStepMs)}`
        )
      })
    );

    // Track line
    svg.append(
      svgEl('line', {
        x1: 14, y1: 142, x2: W - 14, y2: 142,
        stroke: 'var(--outline)', 'stroke-width': '2', 'stroke-dasharray': '8 5'
      })
    );

    // Train body (Locomotive + Passenger Coach)
    const trainX = 18, trainY = 54, trainW = 456, trainH = 74;
    const accent = overloaded ? 'var(--orange)' : (primary.seatFillPct >= 75 ? 'var(--green)' : 'var(--blue)');

    svg.append(
      svgEl('rect', {
        x: trainX, y: trainY, width: trainW, height: trainH, rx: '12',
        fill: 'color-mix(in srgb, var(--page) 65%, var(--background))',
        stroke: accent, 'stroke-width': '2'
      }),
      svgEl('path', {
        d: `M ${trainX + trainW} ${trainY + 8} L ${trainX + trainW + 48} ${trainY + 26} Q ${trainX + trainW + 64} ${trainY + 34} ${trainX + trainW + 64} ${trainY + 50} L ${trainX + trainW + 64} ${trainY + trainH - 8} Q ${trainX + trainW + 64} ${trainY + trainH} ${trainX + trainW + 54} ${trainY + trainH} L ${trainX + trainW} ${trainY + trainH} Z`,
        fill: 'color-mix(in srgb, ' + accent + ' 16%, var(--background))',
        stroke: accent, 'stroke-width': '2'
      }),
      ...[70, 138, 336, 404, 500].map((wx) => svgEl('circle', {
        cx: wx, cy: 136, r: '8', fill: 'var(--control)', stroke: 'var(--outline)', 'stroke-width': '2'
      }))
    );

    // 20 seat slots (2 rows × 10 cols)
    const seatW = 35, seatH = 22, sGapX = 8, sGapY = 8;
    const gridX = trainX + 16, gridY = trainY + 11;
    for (let i = 0; i < totalSeats; i++) {
      const col = i % 10;
      const row = Math.floor(i / 10);
      const sx = gridX + col * (seatW + sGapX);
      const sy = gridY + row * (seatH + sGapY);
      const occupied = i < filledSeats;
      svg.append(svgEl('rect', {
        x: sx, y: sy, width: seatW, height: seatH, rx: '4',
        fill: occupied ? accent : 'color-mix(in srgb, var(--subtle) 12%, var(--background))',
        'fill-opacity': occupied ? '0.88' : '1',
        stroke: occupied ? accent : 'var(--divider)',
        'stroke-width': '1'
      }));
    }

    svg.append(svgEl('text', {
      x: trainX + trainW + 30, y: trainY + 52, 'text-anchor': 'middle',
      fill: accent, 'font-size': '11.5', 'font-weight': '750', class: 'mod-roof-mono',
      text: `${Math.round(primary.seatFillPct)}%`
    }));

    return svg;
  }

  /* ==================== MODULE RENDERER ==================== */
  let activeTimer = null;
  let moduleState = null;

  function stopAnim() {
    if (activeTimer) {
      clearInterval(activeTimer);
      activeTimer = null;
    }
  }

  function startAnim(onTick) {
    stopAnim();
    if (!moduleState?.animPlaying) return;
    activeTimer = setInterval(() => {
      if (!moduleState || !moduleState.animPlaying) return;
      moduleState.animStep = (moduleState.animStep + 1) % 4;
      onTick();
    }, 1150);
  }

  function renderModule(root, ctx, preserveState = false) {
    const t = ATLAS.t;
    const st = preserveState && moduleState ? moduleState : readInitialState(ctx.params);
    moduleState = st;

    const wrap = el('section', { class: 'mod-roof', 'aria-label': t('推理经济学与三家 Roofline 沙盒', 'Roofline & Inference Economics Sandbox') });

    // 1. Header with contextual jump button (Hardware Atlas or Sister TPU Atlas)
    const headerActionsWrap = el('span', { class: 'mod-roof-dyn-link' });
    const header = ATLAS.ui.header({
      title: {
        zh: '三家芯片 Roofline × 2:4 稀疏真相 × 推理经济学沙盒',
        en: '3-Vendor Roofline × 2:4 Sparsity Truth × Inference Economics'
      },
      subtitle: {
        zh: '实测口径对照 NVIDIA GPU、Google TPU 与华为昇腾 910B/910C，用同一套公式贯通 Roofline 拐点、2:4 稀疏记账、Reiner Pope 延迟/成本双曲线与 HBM 扫盘周期。',
        en: 'Compare NVIDIA GPU, Google TPU, and Huawei Ascend 910B/910C with one unified physics engine linking Roofline ridges, 2:4 sparsity accounting, Reiner Pope latency/cost curves, and HBM drain cycles.'
      },
      actions: [headerActionsWrap]
    });
    wrap.append(header);

    // 2. Control Deck
    const controlCard = el('article', { class: 'v2-card mod-roof-controls' });
    const vendorPillsSlot = el('div', { class: 'mod-roof-vendor-group' });
    const chipBarSlot = el('div', { class: 'mod-roof-chip-bar', role: 'tablist', 'aria-label': t('芯片型号选择', 'Chip selector') });

    // Compare dropdown
    const cmpSelect = el('select', { class: 'mod-roof-select', 'aria-label': t('叠加对比芯片', 'Overlay compare chip') });
    cmpSelect.append(el('option', { value: 'none', text: t('不叠加（单芯片精算）', 'None (single chip)') }));
    for (const v of VENDORS) {
      const og = el('optgroup', { label: t(v.label) });
      for (const c of CHIPS.filter((ch) => ch.vendor === v.id)) {
        og.append(el('option', { value: c.id, text: t(c.name) }));
      }
      cmpSelect.append(og);
    }
    cmpSelect.value = st.cmp;
    cmpSelect.addEventListener('change', () => {
      st.cmp = cmpSelect.value === st.chip ? 'none' : cmpSelect.value;
      cmpSelect.value = st.cmp;
      syncStateToUrl(st);
      updateDynamic();
    });

    // 2:4 Sparsity one-click toggle
    const sparseBtn = el('button', {
      type: 'button',
      class: 'mod-roof-sparse-toggle',
      'aria-pressed': String(st.sparse)
    }, [
      el('span', { class: 'mod-roof-switch-track', 'aria-hidden': 'true' }, [
        el('span', { class: 'mod-roof-switch-thumb' })
      ]),
      el('span', { 'data-sparse-lbl': '1', text: t('2:4 稀疏真相（2×*）', '2:4 Sparsity Truth (2×*)') })
    ]);
    sparseBtn.addEventListener('click', () => {
      st.sparse = !st.sparse;
      syncStateToUrl(st);
      updateDynamic();
    });

    const utilityRow = el('div', { class: 'mod-roof-utility-row' }, [
      el('label', { class: 'mod-roof-field' }, [
        el('span', { text: t('同图叠加对比', 'Overlay Compare') }),
        cmpSelect
      ]),
      sparseBtn
    ]);

    // Presets & Precision row
    const presetGroup = el('div', { class: 'mod-roof-preset-group' });
    const precGroup = el('div', { class: 'mod-roof-preset-group' });
    const presetRow = el('div', { class: 'mod-roof-preset-row' }, [presetGroup, precGroup]);

    // 4 Sliders (preserved across updates for 60fps smooth drag)
    const bsOut = el('output', { class: 'tabular-nums' });
    const bsInput = el('input', { type: 'range', min: '0', max: '1000', step: '1', value: String(bsToSlider(st.bs)), 'aria-label': t('Batch Size 滑块', 'Batch Size slider') });
    const bsSub = el('div', { class: 'mod-roof-slider-sub' });
    bsInput.addEventListener('input', () => {
      st.bs = sliderToBs(Number(bsInput.value));
      st.preset = '';
      syncStateToUrl(st);
      updateDynamic();
    });

    const ctxOut = el('output', { class: 'tabular-nums' });
    const ctxInput = el('input', { type: 'range', min: '0', max: '1000', step: '1', value: String(ctxToSlider(st.ctx)), 'aria-label': t('Context 长度滑块', 'Context length slider') });
    const ctxSub = el('div', { class: 'mod-roof-slider-sub' });
    ctxInput.addEventListener('input', () => {
      st.ctx = sliderToCtx(Number(ctxInput.value));
      st.preset = '';
      syncStateToUrl(st);
      updateDynamic();
    });

    const moeOut = el('output', { class: 'tabular-nums' });
    const moeInput = el('input', { type: 'range', min: '1', max: '18', step: '1', value: String(st.moe), 'aria-label': t('MoE 稀疏度滑块', 'MoE sparsity slider') });
    const moeSub = el('div', { class: 'mod-roof-slider-sub' });
    moeInput.addEventListener('input', () => {
      st.moe = Number(moeInput.value);
      st.preset = '';
      syncStateToUrl(st);
      updateDynamic();
    });

    const wfOut = el('output', { class: 'tabular-nums' });
    const wfInput = el('input', { type: 'range', min: '15', max: '85', step: '5', value: String(st.wfrac), 'aria-label': t('单卡权重占 HBM 比例滑块', 'Single-chip weight HBM occupancy slider') });
    const wfSub = el('div', { class: 'mod-roof-slider-sub' });
    wfInput.addEventListener('input', () => {
      st.wfrac = Number(wfInput.value);
      st.preset = '';
      syncStateToUrl(st);
      updateDynamic();
    });

    function mkSliderBox(labelObj, outEl, inputEl, subEl) {
      return el('label', { class: 'v2-slider' }, [
        el('div', { class: 'v2-slider-top' }, [
          el('span', { text: t(labelObj) }),
          outEl
        ]),
        inputEl,
        subEl
      ]);
    }

    const slidersGrid = el('div', { class: 'mod-roof-sliders' }, [
      mkSliderBox({ zh: 'Batch Size (B)', en: 'Batch Size (B)' }, bsOut, bsInput, bsSub),
      mkSliderBox({ zh: 'Context 长度 (L)', en: 'Context Length (L)' }, ctxOut, ctxInput, ctxSub),
      mkSliderBox({ zh: 'MoE 稀疏度 (总/激活)', en: 'MoE Sparsity (Total/Active)' }, moeOut, moeInput, moeSub),
      mkSliderBox({ zh: '单卡权重占 HBM', en: 'Weight HBM Share' }, wfOut, wfInput, wfSub)
    ]);

    controlCard.append(
      el('div', { class: 'mod-roof-top-row' }, [vendorPillsSlot]),
      chipBarSlot,
      utilityRow,
      presetRow,
      slidersGrid
    );
    wrap.append(controlCard);

    // 3. Dynamic Contextual Alert Slot (Sparse warning / 910C measured note / non-native prec note)
    const alertSlot = el('div', { class: 'mod-roof-alert-slot' });
    wrap.append(alertSlot);

    // 4. KPI Strip
    const kpiSlot = el('div', { class: 'mod-roof-kpis' });
    wrap.append(kpiSlot);

    // 5. Primary Two-Column Visual Stage: Roofline SVG (Left) + Reiner Pope Econ SVG (Right)
    const roofTitleBadge = el('span', { class: 'v2-badge v2-badge-green' });
    const roofChartSlot = el('div', { class: 'mod-roof-chart-wrap' });
    const roofLegendSlot = el('div', { class: 'mod-roof-legend' });
    const roofMetersSlot = el('div', { class: 'mod-roof-meter-row' });

    const roofCard = el('article', { class: 'v2-card' }, [
      el('div', { class: 'v2-card-head' }, [
        el('h3', { text: t('实时对数 Roofline 性能图', 'Live Log-Log Roofline Chart') }),
        roofTitleBadge
      ]),
      roofLegendSlot,
      roofChartSlot,
      roofMetersSlot
    ]);

    const econBadge = el('span', { class: 'v2-badge v2-badge-blue' });
    const econChartSlot = el('div', { class: 'mod-roof-chart-wrap' });
    const econLegendSlot = el('div', { class: 'mod-roof-legend' });
    const econVerdictSlot = el('div', { class: 'mod-roof-verdict' });

    const econCard = el('article', { class: 'v2-card' }, [
      el('div', { class: 'v2-card-head' }, [
        el('h3', { text: t('Reiner Pope 延迟 vs 单 Token 成本双曲线', 'Reiner Pope Latency vs. Cost / Token') }),
        econBadge
      ]),
      econLegendSlot,
      econChartSlot,
      econVerdictSlot
    ]);

    wrap.append(el('div', { class: 'mod-roof-stage-primary' }, [roofCard, econCard]));

    // 6. Secondary Two-Column Visual Stage: 2:4 Sparsity Dot-Product (Left) + HBM Train (Right)
    const sparseModeBtn = el('button', { type: 'button', class: 'mod-roof-mini-btn' });
    sparseModeBtn.addEventListener('click', () => {
      st.sparse = !st.sparse;
      syncStateToUrl(st);
      updateDynamic();
    });
    const animToggleBtn = el('button', { type: 'button', class: 'mod-roof-mini-btn' });
    animToggleBtn.addEventListener('click', () => {
      st.animPlaying = !st.animPlaying;
      if (st.animPlaying) startAnim(updateSparsitySvgOnly);
      else stopAnim();
      updateSparsitySvgOnly();
    });

    const sparseSvgSlot = el('div', { class: 'mod-roof-chart-wrap' });
    const sparseVerdictSlot = el('div', { class: 'mod-roof-verdict' });

    const sparseCard = el('article', { class: 'v2-card' }, [
      el('div', { class: 'v2-card-head' }, [
        el('h3', { text: t('2:4 结构化稀疏真相与硬件点积动画', '2:4 Sparsity Truth & Hardware Dot-Product') }),
        el('div', { class: 'mod-roof-sparse-actions' }, [sparseModeBtn, animToggleBtn])
      ]),
      sparseSvgSlot,
      sparseVerdictSlot
    ]);

    const trainBadge = el('span', { class: 'v2-badge v2-badge-green' });
    const trainSvgSlot = el('div', { class: 'mod-roof-chart-wrap' });
    const trainVerdictSlot = el('div', { class: 'mod-roof-verdict' });
    const tiersSlot = el('div', { class: 'mod-roof-tiers' });

    const trainCard = el('article', { class: 'v2-card' }, [
      el('div', { class: 'v2-card-head' }, [
        el('h3', { text: t('「15–20ms 一班火车」整块 HBM 扫盘周期', '"15–20ms Train" Full-HBM Drain Cycle') }),
        trainBadge
      ]),
      trainSvgSlot,
      trainVerdictSlot,
      tiersSlot
    ]);

    wrap.append(el('div', { class: 'mod-roof-stage-secondary' }, [sparseCard, trainCard]));

    // 7. Comparison Delta Card (hidden when cmp === 'none')
    const cmpCard = el('article', { class: 'v2-card v2-tone-purple', hidden: true });
    wrap.append(cmpCard);

    // 8. Collapsible Transparent Formula Derivation Panel
    const formulaGrid = el('div', { class: 'mod-roof-formula-grid' });
    const formulaDetails = el('details', { class: 'mod-roof-details' }, [
      el('summary', { text: t('核心公式透明推导（实时带入当前参数）', 'Transparent Formula Derivation (Live Substituted)') }),
      formulaGrid
    ]);
    wrap.append(formulaDetails);

    root.replaceChildren(wrap);

    function updateSparsitySvgOnly() {
      sparseSvgSlot.replaceChildren(buildSparsityDotSvg(st));
      sparseModeBtn.setAttribute('aria-pressed', String(st.sparse));
      sparseModeBtn.textContent = st.sparse
        ? t('切回 Dense 真实算力', 'Switch to Real Dense')
        : t('开启 2:4 稀疏 (2×*)', 'Enable 2:4 Sparse (2×*)');
      animToggleBtn.textContent = st.animPlaying
        ? t('暂停周期演示', 'Pause Cycle')
        : t('播放周期演示', 'Play Cycle');
    }

    function updateDynamic() {
      const chip = CHIP_MAP.get(st.chip) || CHIPS[1];
      const cmpChip = st.cmp !== 'none' && st.cmp !== st.chip ? CHIP_MAP.get(st.cmp) : null;
      const primary = evaluateChip(chip, st);
      const compare = cmpChip ? evaluateChip(cmpChip, st) : null;

      // Header contextual link (Atlas or Sister TPU Atlas)
      headerActionsWrap.replaceChildren();
      if (chip.atlas) {
        const btn = el('button', {
          type: 'button',
          class: 'v2-btn',
          text: t(`在硬件图鉴查看 ${chip.short} ↗`, `View ${chip.short} in Atlas ↗`),
          onclick: () => ATLAS.openAtlas(chip.atlas)
        });
        headerActionsWrap.append(btn);
      } else if (chip.tpuPodM !== undefined) {
        const a = el('a', {
          class: 'v2-btn',
          href: ATLAS.sisterUrl({ m: chip.tpuPodM, focus: 'gpu' }),
          target: '_blank',
          rel: 'noopener',
          text: t(`在 TPU 姐妹站查看 ${chip.short} ↗`, `Open ${chip.short} in TPU Atlas ↗`)
        });
        headerActionsWrap.append(a);
      }

      // Vendor tabs
      vendorPillsSlot.replaceChildren(
        el('span', { class: 'mod-roof-group-label', text: t('厂商', 'Vendor') }),
        ATLAS.ui.pills({
          items: VENDORS,
          active: st.vendor,
          ariaLabel: { zh: '芯片厂商切换', en: 'Chip vendor selector' },
          onSelect: (vid) => {
            st.vendor = vid;
            const first = CHIPS.find((c) => c.vendor === vid);
            if (first) {
              st.chip = first.id;
              if (st.cmp === st.chip) st.cmp = 'none';
              cmpSelect.value = st.cmp;
            }
            syncStateToUrl(st);
            updateDynamic();
          }
        })
      );

      // Chip pills for active vendor
      chipBarSlot.replaceChildren();
      for (const c of CHIPS.filter((ch) => ch.vendor === st.vendor)) {
        const pillChildren = [document.createTextNode(t(c.name))];
        if (c.roadmap) {
          pillChildren.push(el('span', { class: 'mod-roof-tag', text: t('路线图', 'Roadmap') }));
        } else if (c.measured) {
          pillChildren.push(el('span', { class: 'mod-roof-tag mod-roof-tag-meas', text: t('真机实测', 'Measured') }));
        }
        const btn = el('button', {
          type: 'button',
          role: 'tab',
          class: 'mod-roof-chip-pill',
          'aria-selected': String(c.id === st.chip),
          onclick: () => {
            st.chip = c.id;
            st.vendor = c.vendor;
            if (st.cmp === st.chip) st.cmp = 'none';
            cmpSelect.value = st.cmp;
            syncStateToUrl(st);
            updateDynamic();
          }
        }, pillChildren);
        chipBarSlot.append(btn);
      }

      // Sync compare dropdown options (disable currently selected primary chip)
      for (const opt of cmpSelect.querySelectorAll('option')) {
        opt.disabled = opt.value === st.chip;
      }
      cmpSelect.value = st.cmp;

      // Sync sparse button
      sparseBtn.setAttribute('aria-pressed', String(st.sparse));
      const spLbl = sparseBtn.querySelector('[data-sparse-lbl]');
      if (spLbl) {
        spLbl.textContent = st.sparse
          ? t('2:4 稀疏已开启（宣传册 2×*）', '2:4 Sparsity ON (Brochure 2×*)')
          : t('2:4 稀疏真相（当前真实 Dense）', '2:4 Sparsity Truth (Real Dense)');
      }

      // Presets & Precision pills
      presetGroup.replaceChildren(
        el('span', { class: 'mod-roof-group-label', text: t('场景预设', 'Presets') }),
        ATLAS.ui.pills({
          items: WORKLOAD_PRESETS.map((p) => ({ id: p.id, label: p.label })),
          active: st.preset,
          ariaLabel: { zh: '工作负载预设', en: 'Workload presets' },
          onSelect: (pid) => {
            const p = PRESET_MAP.get(pid);
            if (!p) return;
            st.preset = pid;
            st.chip = p.chip;
            st.vendor = CHIP_MAP.get(p.chip).vendor;
            if (st.cmp === st.chip) st.cmp = 'none';
            st.bs = p.bs;
            st.ctx = p.ctx;
            st.moe = p.moe;
            st.prec = p.prec;
            st.wfrac = p.wfrac;
            st.kvBaseKB = p.kvBaseKB;
            bsInput.value = String(bsToSlider(st.bs));
            ctxInput.value = String(ctxToSlider(st.ctx));
            moeInput.value = String(st.moe);
            wfInput.value = String(st.wfrac);
            syncStateToUrl(st);
            updateDynamic();
          }
        })
      );

      precGroup.replaceChildren(
        el('span', { class: 'mod-roof-group-label', text: t('精度', 'Precision') }),
        ATLAS.ui.pills({
          items: PRECISIONS.map((p) => ({ id: p.id, label: p.label })),
          active: st.prec,
          ariaLabel: { zh: '计算与权重精度', en: 'Compute and weight precision' },
          onSelect: (prId) => {
            st.prec = prId;
            st.preset = '';
            syncStateToUrl(st);
            updateDynamic();
          }
        })
      );

      // Update slider readouts
      bsOut.textContent = `B = ${st.bs}`;
      bsSub.textContent = st.bs > primary.maxBatchVram
        ? t(`超出单卡 KV 容量上限（建议 B ≤ ${primary.maxBatchVram}）`, `Exceeds 1-chip KV cap (B ≤ ${primary.maxBatchVram})`)
        : t(`单卡 KV 容量可容纳 B ≤ ${primary.maxBatchVram}`, `1-chip KV budget fits B ≤ ${primary.maxBatchVram}`);

      ctxOut.textContent = fmtCtx(st.ctx) + ' tok';
      const kvTotalGb = (st.bs * st.ctx * primary.kvBytesPerTok) / 1e9;
      ctxSub.textContent = t(
        `每步搬运 KV ${kvTotalGb.toFixed(1)} GB（${(primary.kvBytesPerTok / 1024).toFixed(0)} KB/tok）`,
        `KV read/step: ${kvTotalGb.toFixed(1)} GB (${(primary.kvBytesPerTok / 1024).toFixed(0)} KB/tok)`
      );

      moeOut.textContent = st.moe === 1 ? t('1× (Dense)', '1× (Dense)') : `${st.moe}× MoE`;
      moeSub.textContent = t(
        `单卡激活 ${(primary.nActive / 1e9).toFixed(1)}B / 总 ${(primary.nTotal / 1e9).toFixed(1)}B`,
        `Active ${(primary.nActive / 1e9).toFixed(1)}B / Total ${(primary.nTotal / 1e9).toFixed(1)}B on chip`
      );

      wfOut.textContent = `${st.wfrac}% (${(primary.wBytes / 1e9).toFixed(0)} GB)`;
      wfSub.textContent = t(
        `剩余 ${(100 - st.wfrac)}% 留给 KV Cache 与激活`,
        `${100 - st.wfrac}% HBM left for KV Cache & activations`
      );

      // Contextual alerts (only show relevant ones — no filler!)
      alertSlot.replaceChildren();
      const alerts = [];
      if (st.sparse) {
        if (chip.hasSparse24) {
          const gainPct = Math.round((primary.sparseSpeedup - 1) * 100);
          alerts.push(el('div', { class: 'mod-roof-alert' }, [
            el('span', {
              html: t(
                `<strong>2:4 稀疏真相已开启：</strong>${ATLAS.esc(chip.short)} ${primary.prec.id.toUpperCase()} 标称屋顶从 <strong>${ATLAS.esc(fmtTflops(primary.densePeak))}</strong> 抬高 2× 至 <strong>${ATLAS.esc(fmtTflops(primary.effPeak))}*</strong>（拐点 ${Math.round(primary.ridgeDense)} → ${Math.round(primary.ridgeEff)}）。绝大多数 LLM 未做 2:4 剪枝，看宣传册带 * 数字必须除以 2；当前 Decode 实际提速 <strong>+${gainPct}%</strong>${gainPct === 0 ? '（卡在带宽斜坡，抬屋顶毫无作用）' : ''}。`,
                `<strong>2:4 Sparsity ON:</strong> ${ATLAS.esc(chip.short)} ${primary.prec.id.toUpperCase()} ceiling lifts 2× from <strong>${ATLAS.esc(fmtTflops(primary.densePeak))}</strong> to <strong>${ATLAS.esc(fmtTflops(primary.effPeak))}*</strong> (Ridge ${Math.round(primary.ridgeDense)} → ${Math.round(primary.ridgeEff)}). Most LLMs never prune to 2:4—always divide brochure * TFLOPS by 2. Actual speedup at current Decode point: <strong>+${gainPct}%</strong>${gainPct === 0 ? ' (Memory-Bound slope: raising the roof changes nothing)' : ''}.`
              )
            })
          ]));
        } else {
          alerts.push(el('div', { class: 'mod-roof-alert mod-roof-alert-blue' }, [
            el('span', {
              html: t(
                `<strong>口径提示：</strong>${ATLAS.esc(chip.short)} 官方规格均为真实 Dense 算力，不提供硬件 2:4 结构化稀疏翻倍；切换 NVIDIA GPU 可直观对比宣传册 2×* 虚标效果。`,
                `<strong>Spec note:</strong> ${ATLAS.esc(chip.short)} specs are already real Dense compute with no 2:4 hardware sparsity multiplier. Switch to an NVIDIA GPU to compare the 2×* brochure effect.`
              )
            })
          ]));
        }
      }
      if (chip.measured) {
        const dropPct = Math.round((1 - chip.measured.mid / chip.bf16) * 100);
        alerts.push(el('div', { class: 'mod-roof-alert mod-roof-alert-purple' }, [
          el('span', {
            html: t(
              `<strong>昇腾 910C A3 单 Die 真机实测标定：</strong>社区常按 ${chip.measured.nomRange} TFLOPS 估算，但 CANN 9.2.1 实机测得单 Die BF16 GEMM 上限为 <strong>${chip.measured.low}–${chip.measured.high} TFLOPS</strong>（H3 4×GEMM 实跑 ${chip.measured.h3Gemm} TFLOPS，较 ~${chip.bf16} 标称折损约 ${dropPct}%），向量有效 HBM 带宽实测约 <strong>${chip.measured.effBwTbs} TB/s</strong>（已在 Roofline 图中以紫色虚线标出）。`,
              `<strong>Ascend 910C A3 1-Die Measured Calibration:</strong> Community estimates cite ${chip.measured.nomRange} TFLOPS, while CANN 9.2.1 real-machine profiling caps single-die BF16 GEMM at <strong>${chip.measured.low}–${chip.measured.high} TFLOPS</strong> (H3 4×GEMM: ${chip.measured.h3Gemm} TFLOPS, ~${dropPct}% below ~${chip.bf16} nominal) with ~<strong>${chip.measured.effBwTbs} TB/s</strong> effective vector HBM BW (shown as the dashed purple line).`
            )
          })
        ]));
      }
      if (primary.nativeNote) {
        alerts.push(el('div', { class: 'mod-roof-alert mod-roof-alert-blue' }, [
          el('span', { text: t(primary.nativeNote) })
        ]));
      }
      if (chip.roadmap) {
        alerts.push(el('div', { class: 'mod-roof-alert' }, [
          el('span', { text: t(chip.note) })
        ]));
      }
      for (const a of alerts) alertSlot.append(a);

      // KPI Strip (4 high-density live cards)
      const regimeBadge = primary.isDecComputeBound
        ? ATLAS.ui.badge({ zh: 'Compute-Bound', en: 'Compute-Bound' }, 'green')
        : ATLAS.ui.badge({ zh: 'Memory-Bound', en: 'Memory-Bound' }, 'orange');

      const econModeBadge = primary.econRegime === 'fast'
        ? ATLAS.ui.badge({ zh: 'Fast Mode', en: 'Fast Mode' }, 'blue')
        : (primary.econRegime === 'slow'
          ? ATLAS.ui.badge({ zh: 'Slow Mode', en: 'Slow Mode' }, 'orange')
          : ATLAS.ui.badge({ zh: '最优拐点区', en: 'Optimal Knee' }, 'green'));

      kpiSlot.replaceChildren(
        el('div', { class: 'mod-roof-kpi-card' }, [
          el('div', { class: 'mod-roof-kpi-top' }, [
            el('span', { class: 'mod-roof-kpi-label', text: t('Decode 算术强度 vs 拐点', 'Decode AI vs. Ridge') }),
            regimeBadge
          ]),
          el('div', {
            class: 'mod-roof-kpi-val tabular-nums ' + (primary.isDecComputeBound ? 'is-green' : 'is-orange'),
            text: `${primary.decAi < 10 ? primary.decAi.toFixed(1) : Math.round(primary.decAi)} / ${Math.round(primary.ridgeEff)} FLOP/B`
          }),
          el('div', {
            class: 'mod-roof-kpi-sub tabular-nums',
            text: t(
              `MFU ${primary.decMfu.toFixed(1)}% · MBU ${primary.decMbu.toFixed(0)}% · Prefill ${Math.round(primary.preAi)} FLOP/B`,
              `MFU ${primary.decMfu.toFixed(1)}% · MBU ${primary.decMbu.toFixed(0)}% · Prefill ${Math.round(primary.preAi)} FLOP/B`
            )
          })
        ]),
        el('div', { class: 'mod-roof-kpi-card' }, [
          el('div', { class: 'mod-roof-kpi-top' }, [
            el('span', { class: 'mod-roof-kpi-label', text: t('Decode 延迟 TPOT & 吞吐', 'Decode TPOT & Throughput') }),
            ATLAS.ui.badge(primary.prec.id.toUpperCase(), 'neutral')
          ]),
          el('div', {
            class: 'mod-roof-kpi-val tabular-nums is-blue',
            text: `${fmtMs(primary.curStep.tStepMs)} · ${fmtToks(primary.curStep.tokPerSec)}`
          }),
          el('div', {
            class: 'mod-roof-kpi-sub tabular-nums',
            text: t(
              `相对最低成本 ${primary.relCost >= 100 ? Math.round(primary.relCost) : primary.relCost.toFixed(1)}×（单卡可达 ${fmtTflops(primary.decAttainable)}）`,
              `Rel. cost ${primary.relCost >= 100 ? Math.round(primary.relCost) : primary.relCost.toFixed(1)}× floor (${fmtTflops(primary.decAttainable)})`
            )
          })
        ]),
        el('div', { class: 'mod-roof-kpi-card' }, [
          el('div', { class: 'mod-roof-kpi-top' }, [
            el('span', { class: 'mod-roof-kpi-label', text: t('最优拐点 Batch B*', 'Optimal Knee Batch B*') }),
            econModeBadge
          ]),
          el('div', {
            class: 'mod-roof-kpi-val tabular-nums is-green',
            text: `B* ≈ ${Math.round(primary.bStarIdeal).toLocaleString('en-US')}`
          }),
          el('div', {
            class: 'mod-roof-kpi-sub tabular-nums',
            text: primary.kvDominatesCompute
              ? t('长上下文 KV 搬运已压过算力（永不进 Compute-Bound）', 'Long-context KV read exceeds compute (never Compute-Bound)')
              : t(
                `硬件比值 ${Math.round(primary.bStarIdeal / primary.sparsity)} × 稀疏度 ${primary.sparsity}×（计入 KV 需 B≈${Math.round(primary.bStarWithKv).toLocaleString('en-US')}）`,
                `HW ratio ${Math.round(primary.bStarIdeal / primary.sparsity)} × ${primary.sparsity}× sparsity (with KV: B≈${Math.round(primary.bStarWithKv).toLocaleString('en-US')})`
              )
          })
        ]),
        el('div', { class: 'mod-roof-kpi-card' }, [
          el('div', { class: 'mod-roof-kpi-top' }, [
            el('span', { class: 'mod-roof-kpi-label', text: t('整块 HBM 扫盘周期', 'Full HBM Drain Cycle') }),
            ATLAS.ui.badge(chip.memLabel, 'purple')
          ]),
          el('div', {
            class: 'mod-roof-kpi-val tabular-nums is-purple',
            text: `${fmtMs(primary.hbmDrainMs)}`
          }),
          el('div', {
            class: 'mod-roof-kpi-sub tabular-nums',
            text: t(
              `权重扫盘下界 ${fmtMs(primary.weightScanMs)} · 火车满座率 ${Math.round(primary.seatFillPct)}%`,
              `Weight scan floor ${fmtMs(primary.weightScanMs)} · Train fill ${Math.round(primary.seatFillPct)}%`
            )
          })
        ])
      );

      // Primary Chart 1: Roofline SVG + Legend + Utilization Meters
      roofTitleBadge.textContent = `${chip.short} · ${fmtTflops(primary.effPeak)}${primary.sparseApplied ? '*' : ''}`;
      roofTitleBadge.className = 'v2-badge ' + (primary.sparseApplied ? 'v2-badge-orange' : 'v2-badge-green');

      const legItems = [
        { type: 'line', color: chip.vendor === 'tpu' ? 'var(--blue)' : (chip.vendor === 'ascend' ? 'var(--purple)' : 'var(--green)'), label: t(`${chip.short} Dense 屋顶`, `${chip.short} Dense Roof`) },
        { type: 'dot', color: 'var(--orange)', label: t('Decode（权重+KV）', 'Decode (Weights+KV)') },
        { type: 'dot', color: 'var(--blue)', label: 'Prefill' },
        { type: 'dot', color: 'var(--subtle)', label: t('Decode Attn（仅 KV）', 'Decode Attn (KV)') }
      ];
      if (primary.sparseApplied) {
        legItems.push({ type: 'dashed', color: 'var(--orange)', label: t('2:4 稀疏 2×* 上限', '2:4 Sparse 2×* Ceiling') });
      }
      if (chip.measured) {
        legItems.push({ type: 'dashed', color: 'var(--purple)', label: t('910C 实测 232–248 TFLOPS', '910C Measured 232–248 TFLOPS') });
      }
      if (compare) {
        legItems.push({ type: 'dashed', color: 'var(--purple)', label: `${compare.chip.short}` });
      }

      roofLegendSlot.replaceChildren(...legItems.map((it) => el('span', { class: 'mod-roof-leg-item' }, [
        it.type === 'dot'
          ? el('span', { class: 'mod-roof-leg-dot', style: `background:${it.color}` })
          : el('span', {
              class: 'mod-roof-leg-swatch' + (it.type === 'dashed' ? ' is-dashed' : ''),
              style: it.type === 'dashed' ? `color:${it.color}` : `background:${it.color}`
            }),
        document.createTextNode(it.label)
      ])));

      roofChartSlot.replaceChildren(buildRooflineSvg(primary, compare, st));

      roofMetersSlot.replaceChildren(
        el('div', { class: 'mod-roof-meter' }, [
          el('div', { class: 'mod-roof-meter-head' }, [
            el('span', { text: t('Decode 算力利用率 (Roofline MFU)', 'Decode Compute Util (Roofline MFU)') }),
            el('strong', { text: `${primary.decMfu.toFixed(1)}%` })
          ]),
          el('div', { class: 'mod-roof-meter-track' }, [
            el('div', {
              class: 'mod-roof-meter-fill',
              style: `width:${Math.max(2, primary.decMfu).toFixed(1)}%;background:var(--green)`
            })
          ])
        ]),
        el('div', { class: 'mod-roof-meter' }, [
          el('div', { class: 'mod-roof-meter-head' }, [
            el('span', { text: t('Decode 显存带宽利用率 (MBU)', 'Decode HBM BW Util (MBU)') }),
            el('strong', { text: `${primary.decMbu.toFixed(1)}%` })
          ]),
          el('div', { class: 'mod-roof-meter-track' }, [
            el('div', {
              class: 'mod-roof-meter-fill',
              style: `width:${Math.max(2, primary.decMbu).toFixed(1)}%;background:var(--orange)`
            })
          ])
        ])
      );

      // Primary Chart 2: Reiner Pope Economics SVG
      econBadge.textContent = primary.econRegime === 'fast'
        ? t('Fast Mode（低延迟 · 高单价）', 'Fast Mode (Low Lat · High Cost)')
        : (primary.econRegime === 'slow'
          ? t('Slow Mode（成本逼近下限）', 'Slow Mode (Near Cost Floor)')
          : t('Pareto 拐点区', 'Pareto Knee Zone'));
      econBadge.className = 'v2-badge ' + (primary.econRegime === 'optimal' ? 'v2-badge-green' : (primary.econRegime === 'fast' ? 'v2-badge-blue' : 'v2-badge-orange'));

      const econLeg = [
        { type: 'line', color: 'var(--blue)', label: t('延迟 TPOT (ms)', 'Latency TPOT (ms)') },
        { type: 'line', color: 'var(--orange)', label: t('相对单 Token 成本', 'Rel. Cost / Token') },
        { type: 'dashed', color: 'var(--green)', label: `B* ≈ ${Math.round(primary.bStarIdeal)}` }
      ];
      if (compare) {
        econLeg.push({ type: 'dashed', color: 'var(--purple)', label: `${compare.chip.short}` });
      }
      econLegendSlot.replaceChildren(...econLeg.map((it) => el('span', { class: 'mod-roof-leg-item' }, [
        el('span', {
          class: 'mod-roof-leg-swatch' + (it.type === 'dashed' ? ' is-dashed' : ''),
          style: it.type === 'dashed' ? `color:${it.color}` : `background:${it.color}`
        }),
        document.createTextNode(it.label)
      ])));

      econChartSlot.replaceChildren(buildEconomicsSvg(primary, compare, st));

      econVerdictSlot.className = 'mod-roof-verdict' + (primary.econRegime === 'optimal' ? ' is-good' : '');
      if (primary.econRegime === 'fast') {
        econVerdictSlot.innerHTML = t(
          `<strong>为什么 Fast Mode 贵 5–10 倍却只快 2–3 倍？</strong> 当前 B=${st.bs} 远小于拐点 B*≈${Math.round(primary.bStarIdeal)}：每步延迟被「把权重完整扫一遍（${fmtMs(primary.weightScanMs)}）」托死，再怎么加钱降 Batch 也压不破这个物理底线，反而让算力严重空转，单 token 成本高达下限的 <strong>${primary.relCost.toFixed(1)}×</strong>。`,
          `<strong>Why Fast Mode costs 5–10× more for 2–3× speed:</strong> At B=${st.bs} (far left of B*≈${Math.round(primary.bStarIdeal)}), TPOT hits the hard weight-scan floor (${fmtMs(primary.weightScanMs)}). Cutting Batch further barely lowers latency while leaving Tensor Cores idle—pushing cost/token to <strong>${primary.relCost.toFixed(1)}×</strong> floor.`
        );
      } else if (primary.econRegime === 'slow') {
        econVerdictSlot.innerHTML = t(
          `<strong>Slow Mode 为什么也便宜不了太多？</strong> 当前 B=${st.bs} 已越过拐点 B*≈${Math.round(primary.bStarIdeal)}：权重搬运基本摊平，剩下的「逐序列计算 + KV 搬运」随 B 线性增长无法再摊薄，单 token 成本已逼近下限（<strong>${primary.relCost.toFixed(2)}×</strong>），继续加 Batch 只会让每用户延迟线性变慢。`,
          `<strong>Why Slow Mode hits a cost floor:</strong> At B=${st.bs} (past B*≈${Math.round(primary.bStarIdeal)}), weight reads are already amortized. Remaining per-sequence compute and KV reads scale linearly with B, so cost flattens near <strong>${primary.relCost.toFixed(2)}×</strong> floor while TPOT grows linearly.`
        );
      } else {
        econVerdictSlot.innerHTML = t(
          `<strong>命中 Reiner Pope 最优拐点区：</strong>B* ≈ 300 × 稀疏度（此处 ${Math.round(primary.bStarIdeal)}）只取决于硬件 FLOPs/BW 比值与 MoE 稀疏度，<strong>与模型绝对参数量无关</strong>。权重搬运与算力刚好打平，单 token 成本仅 ${primary.relCost.toFixed(2)}× 下限。`,
          `<strong>Inside Reiner Pope's Optimal Knee:</strong> B* ≈ 300 × Sparsity (here ${Math.round(primary.bStarIdeal)}) depends only on hardware FLOPs/BW ratio and MoE sparsity—<strong>independent of absolute model size</strong>. Weight scan and compute balance at ${primary.relCost.toFixed(2)}× cost floor.`
        );
      }

      // Secondary Chart 3: 2:4 Sparsity Dot-Product SVG + Verdict
      updateSparsitySvgOnly();
      const denseVerdictText = chip.hasSparse24
        ? t(
          `<strong>工程速算红线：</strong>${ATLAS.esc(chip.short)} ${primary.prec.id.toUpperCase()} 宣传册常标 <strong>${ATLAS.esc(fmtTflops(primary.densePeak * 2))}*</strong>（with sparsity），平时评估大模型必须除以 2（真实 Dense <strong>${ATLAS.esc(fmtTflops(primary.densePeak))}</strong>）。当前 Decode 算术强度 ${primary.decAi < 10 ? primary.decAi.toFixed(1) : Math.round(primary.decAi)} ${primary.decAi < primary.ridgeDense ? `< Dense 拐点 ${Math.round(primary.ridgeDense)}，就算真做了 2:4 剪枝且不省带宽，算子提速也是 <strong>0%</strong>` : `≥ Dense 拐点 ${Math.round(primary.ridgeDense)}，进入 Compute-Bound 后 2:4 剪枝才会体现真实加速`}。`,
          `<strong>Spec-sheet rule:</strong> ${ATLAS.esc(chip.short)} ${primary.prec.id.toUpperCase()} brochures often headline <strong>${ATLAS.esc(fmtTflops(primary.densePeak * 2))}*</strong> (with sparsity). Divide by 2 for real LLM Dense compute (<strong>${ATLAS.esc(fmtTflops(primary.densePeak))}</strong>). At current Decode AI ${primary.decAi < 10 ? primary.decAi.toFixed(1) : Math.round(primary.decAi)}, ${primary.decAi < primary.ridgeDense ? `it sits below the Dense Ridge (${Math.round(primary.ridgeDense)}), so raising the sparse ceiling alone yields <strong>0% speedup</strong>` : `it exceeds the Dense Ridge (${Math.round(primary.ridgeDense)}), where genuine 2:4 pruning would speed up matmuls`}.`
        )
        : t(
          `<strong>架构对比：</strong>${ATLAS.esc(chip.short)} 不依赖 2:4 稀疏做算力翻倍，标称 <strong>${ATLAS.esc(fmtTflops(primary.densePeak))}</strong> 即为真实 Dense 算力。与 NVIDIA 宣传册对比时，务必把 NVIDIA 带 * 的数字先除以 2 再拉平比较。`,
          `<strong>Vendor comparison:</strong> ${ATLAS.esc(chip.short)} reports real Dense compute directly (<strong>${ATLAS.esc(fmtTflops(primary.densePeak))}</strong>) without a 2:4 multiplier. Always halve NVIDIA's *with sparsity figures before comparing across vendors.`
        );
      sparseVerdictSlot.className = 'mod-roof-verdict' + (!st.sparse ? ' is-good' : '');
      sparseVerdictSlot.innerHTML = denseVerdictText;

      // Secondary Chart 4: HBM Train + Diagnosis Verdict + 4-Tier Storage Drain Time
      trainBadge.textContent = `${fmtMs(primary.hbmDrainMs)} / ${t('满盘', 'full scan')}`;
      trainSvgSlot.replaceChildren(buildHbmTrainSvg(primary, st));

      const overloaded = st.bs > primary.bStarIdeal * 1.15;
      trainVerdictSlot.className = 'mod-roof-verdict' + (!overloaded && primary.seatFillPct >= 65 ? ' is-good' : '');
      const bytesSplitStr = t(
        `本趟搬运：权重 ${(100 - primary.kvShareOfMemPct).toFixed(0)}% · KV Cache ${primary.kvShareOfMemPct.toFixed(0)}%（吞吐 ${fmtToks(primary.curStep.tokPerSec)}）。`,
        `Trip bytes: Weights ${(100 - primary.kvShareOfMemPct).toFixed(0)}% · KV Cache ${primary.kvShareOfMemPct.toFixed(0)}% (Throughput ${fmtToks(primary.curStep.tokPerSec)}).`
      );
      if (overloaded) {
        trainVerdictSlot.innerHTML = t(
          `<strong>满载超发（B=${st.bs} &gt; B*≈${Math.round(primary.bStarIdeal)}）：</strong>算力打满、单 token 成本贴底，但列车变慢（TPOT 随 B 线性拉长）。`,
          `<strong>Full &amp; Compute-Bound (B=${st.bs} &gt; B*≈${Math.round(primary.bStarIdeal)}):</strong> Cost hits floor, while TPOT stretches linearly with B. `
        ) + bytesSplitStr;
      } else if (primary.seatFillPct >= 65) {
        trainVerdictSlot.innerHTML = t(
          `<strong>接近最优满座（满载 ${Math.round(primary.seatFillPct)}%）：</strong>权重只扫一遍就服务 B=${st.bs} 个请求，成本与延迟双优。`,
          `<strong>Near Optimal Fill (${Math.round(primary.seatFillPct)}% seats):</strong> One weight scan serves B=${st.bs} requests at balanced latency and cost. `
        ) + bytesSplitStr;
      } else {
        trainVerdictSlot.innerHTML = t(
          `<strong>空座率高（仅坐满 ${Math.round(primary.seatFillPct)}%）：</strong>空车也要把权重完整扫一遍，延迟贴底但单 token 成本高 ${primary.relCost.toFixed(1)}×。`,
          `<strong>Mostly Empty (${Math.round(primary.seatFillPct)}% full):</strong> Weight scan still takes the full trip; low latency but ${primary.relCost.toFixed(1)}× cost/token. `
        ) + bytesSplitStr;
      }

      const tiers = [
        {
          name: 'HBM',
          time: fmtMs(primary.hbmDrainMs),
          use: t('每步 Decode 发车周期', 'Decode step cycle'),
          active: true
        },
        {
          name: 'Host DDR',
          time: '1–10 s',
          use: t('短时热 KV 换出', 'Short-term KV offload'),
          active: false
        },
        {
          name: 'NVMe Flash',
          time: '~1 min',
          use: t('API 5 分钟 Prompt 缓存', '5-min API prompt cache'),
          active: false
        },
        {
          name: 'HDD',
          time: '~1 hr',
          use: t('API 1 小时冷缓存', '1-hr cold prompt cache'),
          active: false
        }
      ];
      tiersSlot.replaceChildren(
        el('div', { class: 'mod-roof-tiers-title', text: t('Reiner Pope 选层法则：存储层扫盘周期（容量 ÷ 带宽）≈ KV 缓存持有时长', 'Reiner Pope Tiering Law: Storage Drain Time (Cap ÷ BW) ≈ KV Hold Duration') }),
        el('div', { class: 'mod-roof-tier-grid' }, tiers.map((tr) => el('div', { class: 'mod-roof-tier' + (tr.active ? ' is-active' : '') }, [
          el('span', { class: 'mod-roof-tier-name', text: tr.name }),
          el('span', { class: 'mod-roof-tier-time tabular-nums', text: tr.time }),
          el('span', { class: 'mod-roof-tier-use', text: tr.use })
        ])))
      );

      // 7. Comparison Delta Card (only visible when compare chip is active)
      if (compare) {
        cmpCard.hidden = false;
        const rows = [
          {
            m: { zh: 'HBM 容量 & 带宽', en: 'HBM Cap & BW' },
            a: `${primary.chip.memGb} GB · ${primary.chip.bwTbs.toFixed(2)} TB/s`,
            b: `${compare.chip.memGb} GB · ${compare.chip.bwTbs.toFixed(2)} TB/s`,
            ratio: compare.chip.bwTbs / primary.chip.bwTbs,
            higherBetter: true,
            unit: 'BW'
          },
          {
            m: { zh: `有效峰值算力 (${primary.prec.id.toUpperCase()})`, en: `Effective Peak (${primary.prec.id.toUpperCase()})` },
            a: fmtTflops(primary.effPeak) + (primary.sparseApplied ? '*' : ''),
            b: fmtTflops(compare.effPeak) + (compare.sparseApplied ? '*' : ''),
            ratio: compare.effPeak / primary.effPeak,
            higherBetter: true
          },
          {
            m: { zh: 'Roofline 拐点 Ridge Point', en: 'Roofline Ridge Point' },
            a: `${Math.round(primary.ridgeEff)} FLOP/B`,
            b: `${Math.round(compare.ridgeEff)} FLOP/B`,
            ratio: compare.ridgeEff / primary.ridgeEff,
            higherBetter: null
          },
          {
            m: { zh: '整块 HBM 扫盘周期', en: 'Full HBM Drain Time' },
            a: fmtMs(primary.hbmDrainMs),
            b: fmtMs(compare.hbmDrainMs),
            ratio: compare.hbmDrainMs / primary.hbmDrainMs,
            higherBetter: false
          },
          {
            m: { zh: `当前 Decode 延迟 TPOT (B=${st.bs})`, en: `Decode Latency TPOT (B=${st.bs})` },
            a: fmtMs(primary.curStep.tStepMs),
            b: fmtMs(compare.curStep.tStepMs),
            ratio: compare.curStep.tStepMs / primary.curStep.tStepMs,
            higherBetter: false
          },
          {
            m: { zh: `当前 Decode 吞吐 (B=${st.bs})`, en: `Decode Throughput (B=${st.bs})` },
            a: fmtToks(primary.curStep.tokPerSec),
            b: fmtToks(compare.curStep.tokPerSec),
            ratio: compare.curStep.tokPerSec / primary.curStep.tokPerSec,
            higherBetter: true
          },
          {
            m: { zh: '最优拐点 Batch B*', en: 'Optimal Knee Batch B*' },
            a: `≈ ${Math.round(primary.bStarIdeal)}`,
            b: `≈ ${Math.round(compare.bStarIdeal)}`,
            ratio: compare.bStarIdeal / primary.bStarIdeal,
            higherBetter: null
          }
        ];

        const tbl = el('table', { class: 'mod-roof-cmp-table tabular-nums' }, [
          el('thead', {}, [
            el('tr', {}, [
              el('th', { text: t('核心指标', 'Metric') }),
              el('th', { text: `${primary.chip.short} (${t('主芯片', 'Primary')})` }),
              el('th', { text: `${compare.chip.short} (${t('对比', 'Compare')})` }),
              el('th', { text: t('比值 (对比 / 主)', 'Ratio (Cmp / Pri)') })
            ])
          ]),
          el('tbody', {}, rows.map((r) => {
            const cls = r.higherBetter === null
              ? 'mod-roof-delta-neu'
              : ((r.higherBetter ? r.ratio >= 1 : r.ratio <= 1) ? 'mod-roof-delta-pos' : 'mod-roof-delta-neg');
            return el('tr', {}, [
              el('td', { text: t(r.m) }),
              el('td', { text: r.a }),
              el('td', { text: r.b }),
              el('td', { class: cls, text: `${r.ratio.toFixed(2)}×` })
            ]);
          }))
        ]);

        cmpCard.replaceChildren(
          el('div', { class: 'v2-card-head' }, [
            el('h3', { text: t(`双芯片同图量化对比：${primary.chip.short} vs ${compare.chip.short}`, `Side-by-Side Comparison: ${primary.chip.short} vs ${compare.chip.short}`) }),
            ATLAS.ui.badge({ zh: '同工作负载口径', en: 'Same Workload' }, 'purple')
          ]),
          el('div', { class: 'v2-table-wrap' }, [tbl])
        );
      } else {
        cmpCard.hidden = true;
      }

      // 8. Live Substituted Formulas inside Collapsible Panel
      formulaGrid.replaceChildren(
        el('div', { class: 'mod-roof-fbox' }, [
          el('div', { class: 'mod-roof-fbox-title', text: t('1. Roofline 性能上界与拐点', '1. Roofline Ceiling & Ridge Point') }),
          el('div', { class: 'mod-roof-fbox-expr', text: 'Attainable(AI) = min(Peak_eff, BW × AI)   |   Ridge = Peak_eff ÷ BW' }),
          el('div', {
            class: 'mod-roof-fbox-live tabular-nums',
            text: `${fmtTflops(primary.effPeak)} ÷ ${chip.bwTbs.toFixed(2)} TB/s = ${primary.ridgeEff.toFixed(1)} FLOP/Byte`
          })
        ]),
        el('div', { class: 'mod-roof-fbox' }, [
          el('div', { class: 'mod-roof-fbox-title', text: t('2. Decode 算术强度（KV 搬运如何拉低 AI）', '2. Decode AI (How KV Reads Drag AI Left)') }),
          el('div', { class: 'mod-roof-fbox-expr', text: 'AI_dec = (2·B·N_act) ÷ (W_bytes + B·L·b_kv)' }),
          el('div', {
            class: 'mod-roof-fbox-live tabular-nums',
            text: t(
              `纯权重 AI = ${primary.decWeightOnlyAi.toFixed(1)} FLOP/B → 计入 ${fmtCtx(st.ctx)} KV 搬运（${kvTotalGb.toFixed(1)} GB）后拉低至 ${primary.decAi.toFixed(1)} FLOP/B；Attention KV 项恒定约 ${primary.decAttnAi.toFixed(0)} FLOP/B`,
              `Weight-only AI = ${primary.decWeightOnlyAi.toFixed(1)} FLOP/B → drops to ${primary.decAi.toFixed(1)} FLOP/B with ${fmtCtx(st.ctx)} KV (${kvTotalGb.toFixed(1)} GB); Attn KV-read stays pinned near ${primary.decAttnAi.toFixed(0)} FLOP/B`
            )
          })
        ]),
        el('div', { class: 'mod-roof-fbox' }, [
          el('div', { class: 'mod-roof-fbox-title', text: t('3. Reiner Pope 最优批大小（与模型总大小无关）', '3. Reiner Pope Optimal Batch (Size-Invariant)') }),
          el('div', { class: 'mod-roof-fbox-expr', text: 'B* = (Ridge × b_w ÷ 2) × (N_total ÷ N_act) ≈ 300 × Sparsity' }),
          el('div', {
            class: 'mod-roof-fbox-live tabular-nums',
            text: `(${primary.ridgeEff.toFixed(1)} × ${primary.prec.wBytes} ÷ 2) × ${primary.sparsity} = ${Math.round(primary.bStarIdeal)}  (${t('模型绝对参数量在分子分母约掉', 'Absolute model size cancels out')})`
          })
        ]),
        el('div', { class: 'mod-roof-fbox' }, [
          el('div', { class: 'mod-roof-fbox-title', text: t('4. 整块 HBM 扫盘周期与每步延迟', '4. Full-HBM Drain Cycle & Step Latency') }),
          el('div', { class: 'mod-roof-fbox-expr', text: 'T_HBM = HBM_Cap ÷ BW   |   TPOT = max(t_compute, t_weights + t_KV)' }),
          el('div', {
            class: 'mod-roof-fbox-live tabular-nums',
            text: `T_HBM = ${fmtMs(primary.hbmDrainMs)} · t_comp = ${fmtMs(primary.curStep.tCompMs)} · t_mem = ${fmtMs(primary.curStep.tWeightsMs)} + ${fmtMs(primary.curStep.tKvMs)} → TPOT = ${fmtMs(primary.curStep.tStepMs)}`
          })
        ])
      );
    }

    updateDynamic();
    startAnim(updateSparsitySvgOnly);
  }

  ATLAS.registerModule('roofline', {
    order: 3,
    stub: false,
    label: { zh: '推理经济学', en: 'Roofline & Econ' },
    subtitle: {
      zh: 'NVIDIA / Google TPU / 华为昇腾交互式 Roofline、2:4 稀疏真相、Latency vs Cost 双曲线与 15–20ms HBM 火车。',
      en: 'NVIDIA / Google TPU / Huawei Ascend interactive Roofline, 2:4 sparsity truth, Latency vs. Cost curves & 15–20ms HBM drain cycle.'
    },
    params: ['vendor', 'chip', 'cmp', 'bs', 'ctx', 'moe', 'prec', 'sparse', 'wfrac', 'preset'],
    mount(root, ctx) {
      renderModule(root, ctx, false);
    },
    update(root, ctx) {
      renderModule(root, ctx, true);
    },
    unmount() {
      stopAnim();
    }
  });
})();
