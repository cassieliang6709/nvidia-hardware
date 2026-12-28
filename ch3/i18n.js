// Chapter 3 interface strings and formatting helpers.

const CH3_UI = {
  title: { zh: '精度与量化', en: 'Precision & Quantization' },
  fullTitle: {
    zh: '精度与量化：BF16 → FP8 → NVFP4',
    en: 'Precision & Quantization: BF16 → FP8 → NVFP4',
  },
  chip: { zh: '芯片', en: 'Chip' },
  language: { zh: '语言', en: 'Language' },
  formats: { zh: '格式速查', en: 'Format Specs' },
  terms: { zh: '术语', en: 'Terms' },
  cheatsheet: { zh: '选型指南', en: 'Selection Guide' },
  steps: { zh: '步骤', en: 'Steps' },
  back: { zh: '上一步', en: 'Back' },
  next: { zh: '下一步', en: 'Next' },
  restart: { zh: '从头再看', en: 'Start over' },
  look: { zh: '看这里', en: 'Look here' },
  think: { zh: '想一想', en: 'Think' },
  answer: { zh: '看答案', en: 'Show answer' },
  code: { zh: '代码', en: 'Code' },
  close: { zh: '关闭', en: 'Close' },
  undisclosed: { zh: '未公开', en: 'Undisclosed' },
  none: { zh: '无原生硬件', en: 'No native HW' },
  sign: { zh: '符号 S', en: 'Sign S' },
  exponent: { zh: '指数 E', en: 'Exp E' },
  mantissa: { zh: '尾数 M', en: 'Mant M' },
  normal: { zh: '规格化数', en: 'Normal' },
  subnormal: { zh: '次正规数 (Subnormal)', en: 'Subnormal' },
  zero: { zh: '零', en: 'Zero' },
  inf: { zh: '无穷大 (Inf)', en: 'Infinity' },
  nan: { zh: '非数字 (NaN)', en: 'NaN' },
  presetOne: { zh: '1.0', en: '1.0' },
  presetMax: { zh: '最大有限值', en: 'Max Finite' },
  presetMinSub: { zh: '最小次正规数', en: 'Min Subnormal' },
  presetNan: { zh: 'NaN', en: 'NaN' },
  presetNegZero: { zh: '-0.0（无 NaN）', en: '-0.0 (No NaN)' },
  decodeMode: { zh: 'Decode（M = 1 · 带宽受限）', en: 'Decode (M = 1 · Memory-bound)' },
  prefillMode: { zh: 'Prefill（M = 2048 · 算力受限）', en: 'Prefill (M = 2048 · Compute-bound)' },
  perTensor: { zh: '1. Per-Tensor', en: '1. Per-Tensor' },
  perChannel: { zh: '2. Per-Channel', en: '2. Per-Channel' },
  nvfp4Scale: { zh: '3. NVFP4 两级缩放', en: '3. NVFP4 2-Level' },
  dsBlock: { zh: '4. DeepSeek-V3 FP8 分块', en: '4. DeepSeek-V3 FP8 Block' },
  hbmLoad: { zh: 'HBM 权重读取', en: 'HBM Weight Load' },
  unpackTax: { zh: 'CUDA Core 解包税', en: 'CUDA Core Unpack Tax' },
  tcCompute: { zh: 'Tensor Core 计算', en: 'Tensor Core Compute' },
  oomTag: { zh: '显存溢出 (OOM)', en: 'Out of Memory (OOM)' },
  fitsTag: { zh: '显存充裕', en: 'Fits in HBM' },
  weightsLbl: { zh: '模型权重', en: 'Model Weights' },
  kvLbl: { zh: 'KV Cache', en: 'KV Cache' },
  reserveLbl: { zh: '激活/框架预留', en: 'Act / Reserve' },
  realScale: { zh: '真实规模', en: 'Real scale' },
};

const LANG_KEY = 'nvidia-hardware.lang';
let lang = 'zh';

function pick(pair) {
  return pair[lang];
}
function ui(key) {
  return pick(CH3_UI[key]);
}
function num(value, digits = 0) {
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}
function percent(ratio, digits = 1) {
  return num(ratio * 100, digits) + '%';
}
function formatFloatVal(d) {
  if (d.kind === 'nan') return 'NaN';
  if (d.kind === 'inf') return d.sign ? '-Infinity' : '+Infinity';
  if (d.kind === 'zero') return d.sign ? '-0.0' : '+0.0';
  const v = d.value;
  const av = Math.abs(v);
  if (av >= 1e6 || (av > 0 && av < 1e-4)) return v.toExponential(4);
  if (Number.isInteger(v)) return num(v, 0);
  if (av >= 100) return num(v, 2);
  if (av >= 1) return num(v, 4);
  return num(v, 6);
}
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(text).replace(/[&<>"]/g, (c) => map[c]);
}
