// Interface strings. Longer teaching text lives next to its feature as { zh, en } pairs.
const UI = {
  title: { zh: '跟着 1 个 token 穿过 GPU', en: 'Follow one token through a GPU' },
  scene: { zh: '场景', en: 'Scenario' },
  chip: { zh: '芯片', en: 'Chip' },
  language: { zh: '语言', en: 'Language' },
  specs: { zh: '规格', en: 'Specs' },
  terms: { zh: '术语', en: 'Terms' },
  compare: { zh: 'TPU / 昇腾', en: 'TPU / Ascend' },
  tour: { zh: '引导', en: 'Tour' },
  steps: { zh: '步骤', en: 'Steps' },
  back: { zh: '上一步', en: 'Back' },
  next: { zh: '下一步', en: 'Next' },
  restart: { zh: '从头再看', en: 'Start over' },
  look: { zh: '看这里', en: 'Look here' },
  think: { zh: '想一想', en: 'Think' },
  answer: { zh: '看答案', en: 'Show answer' },
  code: { zh: '代码', en: 'Code' },
  close: { zh: '关闭', en: 'Close' },
  skip: { zh: '跳过', en: 'Skip' },
  done: { zh: '开始', en: 'Start' },
  unknown: { zh: '未查到官方值', en: 'no official figure' },
  none: { zh: '不支持', en: 'not supported' },
  absent: { zh: '没有', en: 'none' },
  cycles: { zh: '周期', en: 'cycles' },
  tokensUnit: { zh: '个 token', en: 'tokens' },
  hbm: { zh: 'HBM 显存', en: 'HBM' },
  l2: { zh: 'L2 缓存', en: 'L2 cache' },
  smem: { zh: '共享内存', en: 'Shared memory' },
  rf: { zh: '寄存器堆', en: 'Register file' },
  tmem: { zh: '张量内存 TMEM', en: 'Tensor memory' },
  tc: { zh: 'Tensor Core', en: 'Tensor Core' },
  zoneOff: { zh: '计算芯片外', en: 'Off the die' },
  zoneShared: { zh: '全部 SM 共用', en: 'Shared by all SMs' },
  weights: { zh: '权重 W', en: 'weights W' },
  inputDecode: { zh: '输入 x · 1 个 token', en: 'input x · 1 token' },
  inputPrefill: { zh: '输入 X · 4 个 token', en: 'input X · 4 tokens' },
  output: { zh: '输出 y', en: 'output y' },
  accumulating: { zh: '累加值 y', en: 'running sum y' },
  noWait: { zh: '几乎不用等', en: 'almost no wait' },
  loadFrom: { zh: '取一次', en: 'one load' },
  direct: { zh: 'W、x 直接送进去', en: 'W and x go straight in' },
  fetchTitle: { zh: '取这 4 个权重要等多久', en: 'How long these 4 weights take to arrive' },
  fetchShared: { zh: '取这 4 个权重，每个 token 摊到多久', en: 'Wait for these 4 weights, per token' },
  sharedLegend: { zh: '浅色是没分摊前的整次等待', en: 'Pale track: the full wait before sharing' },
  computeBar: { zh: '算完乘加', en: 'Multiply-add' },
  dense: { zh: '稠密', en: 'Dense' },
  sparse: { zh: '2:4 稀疏', en: '2:4 sparse' },
  memoryTime: { zh: '读一遍权重', en: 'Read all weights' },
  computeTime: { zh: '算完乘加', en: 'Do the math' },
  utilization: { zh: '算力利用率上限', en: 'Compute utilization ceiling' },
  used: { zh: '算力利用率', en: 'compute used' },
  memoryBound: { zh: '卡在内存', en: 'Memory-bound' },
  computeBound: { zh: '卡在算力', en: 'Compute-bound' },
  shareSlider: { zh: '共用同一次权重读取', en: 'Sharing one read of the weights' },
  axisX: { zh: '每读 1 字节做多少次运算（FLOP/Byte）', en: 'Work per byte read (FLOP/Byte)' },
  axisY: { zh: 'FP8 算力（TFLOPS）', en: 'FP8 compute (TFLOPS)' },
  ceilingUnit: { zh: 'token/秒', en: 'tokens/s' },
  decodeCeiling: { zh: '70B 单请求 Decode 上限', en: '70B single-request Decode ceiling' },
  toySm: { zh: '刚才那个 SM', en: 'the SM from the story' },
};

const LANG_KEY = 'nvidia-hardware.lang';
let lang = 'zh';

function pick(pair) {
  return pair[lang];
}
function ui(key) {
  return pick(UI[key]);
}
function num(value, digits = 0) {
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}
// Keeps small ratios readable: 0.34%, 6.8%, 100%.
function percent(ratio) {
  const value = ratio * 100;
  return num(value, value < 1 ? 2 : 1) + '%';
}
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return text.replace(/[&<>"]/g, (c) => map[c]);
}
