// Chapter 4 interface strings and formatting helpers.

const CH4_UI = {
  title: { zh: '多卡互联与通信', en: 'Multi-GPU Comm' },
  fullTitle: {
    zh: '走出单卡：NVLink、集合通信与 PD 分离',
    en: 'Stepping Off One GPU: NVLink, Collectives & PD Disaggregation',
  },
  chip: { zh: '芯片', en: 'Chip' },
  language: { zh: '语言', en: 'Language' },
  fabrics: { zh: '互连参数', en: 'Interconnect Specs' },
  terms: { zh: '术语', en: 'Terms' },
  cheatsheet: { zh: '架构速查', en: 'System Guide' },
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
  realScale: { zh: '真实规模', en: 'Real scale' },
  // Step 1
  scaleUp: { zh: 'Scale-Up（域内全互联）', en: 'Scale-Up (Intra-Domain)' },
  scaleOut: { zh: 'Scale-Out（跨机网络）', en: 'Scale-Out (Cross-Node)' },
  hostBus: { zh: '主机总线', en: 'Host Bus' },
  unidirShort: { zh: '单向', en: 'Unidir' },
  bidirShort: { zh: '双向合计', en: 'Bidir' },
  // Step 2
  play: { zh: '播放', en: 'Play' },
  pause: { zh: '暂停', en: 'Pause' },
  stepFwd: { zh: '单步 +1', en: 'Step +1' },
  reset: { zh: '重置', en: 'Reset' },
  opAllReduce: { zh: 'All-Reduce', en: 'All-Reduce' },
  opAllGather: { zh: 'All-Gather', en: 'All-Gather' },
  opReduceScatter: { zh: 'Reduce-Scatter', en: 'Reduce-Scatter' },
  opAllToAll: { zh: 'All-to-All', en: 'All-to-All' },
  topoRing: { zh: 'Ring 环形', en: 'Ring' },
  topoTree: { zh: 'Tree 双二叉树', en: 'Double Binary Tree' },
  topoSharp: { zh: 'NVSwitch SHARP', en: 'NVSwitch SHARP' },
  // Step 3
  modeTP: { zh: 'TP 张量并行', en: 'TP (Tensor)' },
  modePP: { zh: 'PP 流水线并行', en: 'PP (Pipeline)' },
  modeEP: { zh: 'EP 专家并行', en: 'EP (Expert)' },
  epBalanced: { zh: '负载均衡（25% × 4）', en: 'Balanced (25% × 4)' },
  epSkewed: { zh: '热点倾斜（E1 占 62.5%）', en: 'Skewed Hot Expert (E1 62.5%)' },
  // Step 4
  stratNccl: { zh: '1. 传统 NCCL SM Kernel', en: '1. Classic NCCL SM Kernels' },
  stratCeSharp: { zh: '2. Copy Engine + SHARP', en: '2. Copy Engine + SHARP' },
  stratIbgda: { zh: '3. DeepEP / NVSHMEM IBGDA', en: '3. DeepEP / NVSHMEM IBGDA' },
  // Step 5
  schedChunked: { zh: '分块 GEMM + Reduce-Scatter', en: 'Chunked GEMM + Reduce-Scatter' },
  schedDualpipe: { zh: 'DualPipe 双向重叠', en: 'DualPipe Bidirectional' },
  // Step 6
  pdColocated: { zh: '混部同卡（Colocated）', en: 'Colocated (Mixed)' },
  pdDisagg: { zh: 'PD 分离（Disaggregated）', en: 'PD Disaggregated' },
  sloPass: { zh: '满足 ITL SLO', en: 'Meets ITL SLO' },
  sloFail: { zh: '击穿 ITL SLO', en: 'Violates ITL SLO' },
};

const LANG_KEY = 'nvidia-hardware.lang';
let lang = 'zh';

function pick(pair) {
  return pair[lang];
}
function ui(key) {
  return pick(CH4_UI[key]);
}
function num(value, digits = 0) {
  return value.toLocaleString('en-US', { maximumFractionDigits: digits });
}
function percent(ratio, digits = 1) {
  return num(ratio * 100, digits) + '%';
}
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  return String(text).replace(/[&<>"]/g, (c) => map[c]);
}
