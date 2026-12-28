// Chapter 2 interface strings and formatting helpers.

const CH2_UI = {
  title: { zh: '拆开 1 个 SM', en: 'Inside 1 SM' },
  fullTitle: {
    zh: '拆开 1 个 SM：CUDA Core、Warp 与 Kernel 工程',
    en: 'Inside 1 SM: CUDA Cores, Warps & Kernel Engineering',
  },
  chip: { zh: '芯片', en: 'Chip' },
  language: { zh: '语言', en: 'Language' },
  smSpecs: { zh: 'SM 规格', en: 'SM Specs' },
  terms: { zh: '术语', en: 'Terms' },
  cheatsheet: { zh: '调优速查', en: 'Cheat Sheet' },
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
  unknown: { zh: '未查到官方值', en: 'no official figure' },
  absent: { zh: '没有', en: 'none' },
  cycles: { zh: '周期', en: 'cycles' },
  ticks: { zh: '拍', en: 'ticks' },
  warps: { zh: 'Warp', en: 'warps' },
  play: { zh: '播放竞赛', en: 'Play race' },
  pause: { zh: '暂停', en: 'Pause' },
  stepRace: { zh: '单步', en: 'Step' },
  reset: { zh: '重置', en: 'Reset' },
  uniform: { zh: '无分叉', en: 'Uniform' },
  divergent: { zh: 'if/else 分叉', en: 'Divergent' },
  plain: { zh: '行优先（8-way 冲突）', en: 'Row-major (8-way jam)' },
  swizzle: { zh: 'XOR Swizzle（0 冲突）', en: 'XOR Swizzle (0 conflict)' },
  syncMode: { zh: '1. 同步串行', en: '1. Sync' },
  dbufMode: { zh: '2. 异步双缓冲', en: '2. Double Buffer' },
  wspecMode: { zh: '3. Warp 专业化', en: '3. Warp Spec' },
  unfused: { zh: '4 个独立 Kernel', en: '4 Unfused Kernels' },
  fused: { zh: '1 个融合 Kernel', en: '1 Fused Kernel' },
  compareBoth: { zh: '并排对比', en: 'Side-by-side' },
  memoryBound: { zh: '卡在内存', en: 'Memory-bound' },
  computeBound: { zh: '卡在算力', en: 'Compute-bound' },
  realScale: { zh: '真实规模', en: 'Real scale' },
  clickUnitHint: { zh: '点图里任意模块看详情', en: 'Click any SM block for details' },
  spillWarn: { zh: '触发 Register Spill → 溢出到 Local Memory（L1/L2/HBM）', en: 'Register Spill → overflows to Local Memory (L1/L2/HBM)' },
};

const LANG_KEY = 'nvidia-hardware.lang';
let lang = 'zh';

function pick(pair) {
  return pair[lang];
}
function ui(key) {
  return pick(CH2_UI[key]);
}
function num(value, digits = 0) {
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}
function percent(ratio) {
  const value = ratio * 100;
  return num(value, value < 10 ? 1 : 1) + '%';
}
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return text.replace(/[&<>"]/g, (c) => map[c]);
}
