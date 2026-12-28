// Reference material kept off the page until asked for: specs, terms, TPU / Ascend comparison.

const SOURCES = {
  h100: ['NVIDIA H100', 'https://www.nvidia.com/en-us/data-center/h100/'],
  hopper: ['Hopper in depth', 'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/'],
  dgx: ['DGX B200', 'https://www.nvidia.com/en-us/data-center/dgx-b200/'],
  hgx: ['NVIDIA HGX', 'https://www.nvidia.com/en-us/data-center/hgx/'],
  rubin: [
    'Inside the Rubin platform',
    'https://developer.nvidia.com/blog/inside-the-nvidia-rubin-platform-six-new-chips-one-ai-supercomputer/',
  ],
  nvl: ['Vera Rubin NVL72', 'https://www.nvidia.com/en-us/data-center/vera-rubin-nvl72/'],
  cuda: [
    'CUDA compute capabilities',
    'https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/compute-capabilities.html',
  ],
  latency: ['H100 latency, arXiv 2608.15764', 'https://arxiv.org/abs/2608.15764'],
  ptx: ['PTX ISA', 'https://docs.nvidia.com/cuda/parallel-thread-execution/index.html'],
  tpu: ['Google Ironwood', 'https://blog.google/products/google-cloud/ironwood-tpu-age-of-inference/'],
  ascend: ['Huawei Connect 2025', 'https://www.huawei.com/en/news/2025/9/hc-xu-keynote-speech'],
};

function orUnknown(value, unit) {
  return value === null ? ui('unknown') : num(value, 3) + unit;
}

const SPEC_ROWS = [
  [{ zh: '架构', en: 'Architecture' }, (c) => `${c.arch} · ${c.year}`],
  [{ zh: '显存', en: 'Memory' }, (c) => `${c.hbmGB} GB ${c.hbmType}`],
  [{ zh: '显存带宽', en: 'Memory bandwidth' }, (c) => `${c.bwTBs} TB/s`],
  [{ zh: 'L2 缓存', en: 'L2 cache' }, (c) => orUnknown(c.l2MB, ' MB')],
  [{ zh: 'SM 数量', en: 'SMs' }, (c) => num(c.sms)],
  [{ zh: 'L1 + 共享内存 / SM', en: 'L1 + shared memory / SM' }, (c) => orUnknown(c.smemKB, ' KB')],
  [{ zh: '寄存器 / SM', en: 'Registers / SM' }, (c) => orUnknown(c.rfKB, ' KB')],
  [
    { zh: 'TMEM / SM', en: 'TMEM / SM' },
    (c) => (c.accumulator === 'rf' ? ui('absent') : orUnknown(c.tmemKB, ' KB')),
  ],
  [{ zh: 'FP8 稠密', en: 'FP8 dense' }, (c) => `${num(c.fp8, 2)} PFLOPS`],
  [{ zh: 'FP4 稠密', en: 'FP4 dense' }, (c) => (c.fp4 === null ? ui('none') : `${c.fp4} PFLOPS`)],
  [{ zh: '稀疏峰值', en: 'Sparse peak' }, (c) => `${num(c.sparse.sparse, 2)} PFLOPS (${c.sparse.fmt})`],
  [{ zh: 'NVLink / GPU', en: 'NVLink / GPU' }, (c) => `${c.linkTBs} TB/s`],
  [{ zh: '最大功耗', en: 'Max power' }, (c) => orUnknown(c.tdpW, ' W')],
];

const TERMS = [
  ['Token', '模型一次读或写的最小文字单位，大约是一个词或半个词。', 'The smallest piece of text a model reads or writes, roughly a word or part of one.'],
  ['Prefill', '读完整段提示词的阶段。很多 token 一起算，通常卡在算力。', 'Reading the whole prompt. Many tokens run together, so compute is usually the limit.'],
  ['Decode', '逐个生成 token 的阶段。单请求一次只算 1 个，通常卡在内存带宽。', 'Generating tokens one at a time. With one request, memory bandwidth is usually the limit.'],
  ['HBM', '叠在计算芯片旁边的高带宽显存，模型权重放在这里。', 'High-bandwidth memory stacked beside the compute die. Model weights live here.'],
  ['SM', 'Streaming Multiprocessor，GPU 里重复上百次的计算小组，自带共享内存、寄存器和 4 个 Tensor Core。', 'Streaming Multiprocessor: a compute unit repeated over a hundred times, with its own shared memory, registers and 4 Tensor Cores.'],
  ['SMEM', '共享内存。每个 SM 私有的片上高速存储，由程序决定放什么。', 'Shared memory: fast on-chip storage private to one SM. The program decides what goes in it.'],
  ['TMA', 'Tensor Memory Accelerator，Hopper 引入的搬运引擎，一条指令把一整块数据从显存搬进 SMEM。', 'Tensor Memory Accelerator: the copy engine added in Hopper. One instruction moves a whole block from memory to SMEM.'],
  ['TMEM', 'Tensor Memory，Blackwell 新增的片上存储，主要放矩阵乘的累加值。', 'Tensor Memory: on-chip storage added in Blackwell, mainly for matrix-multiply running sums.'],
  ['Tensor Core', '专做矩阵乘加的电路。', 'Circuitry built only for matrix multiply-add.'],
  ['MMA', '矩阵乘加指令。Hopper 上叫 wgmma，Blackwell 上叫 tcgen05.mma。', 'The matrix multiply-add instruction: wgmma on Hopper, tcgen05.mma on Blackwell.'],
  ['FP8 / FP4', '用 8 位或 4 位存一个浮点数。位数越少，同样的带宽能送来的数越多。NVFP4 是 NVIDIA 的 FP4 格式，每 16 个数共用一个缩放系数。', 'Floating-point numbers in 8 or 4 bits. Fewer bits means more numbers per byte of bandwidth. NVFP4 is NVIDIA’s FP4 format, with one scale per 16 values.'],
  ['FLOP/Byte', '每从显存读 1 字节，做多少次运算。也叫算术强度。', 'Operations done per byte read from memory, also called arithmetic intensity.'],
  ['Roofline', '一张图判断瓶颈：斜坡上卡在内存，平顶上卡在算力。', 'One chart for finding the bottleneck: on the slope memory limits you, on the flat roof compute does.'],
  ['NVLink', 'GPU 之间的直连通道。', 'The direct link between GPUs.'],
];

const COMPARE_HEAD = ['NVIDIA B200', 'Google TPU v7', 'Huawei Ascend 950DT'];
const COMPARE_ROWS = [
  [{ zh: '矩阵单元', en: 'Matrix unit' }, ['Tensor Core', 'Tensor Core'], ['MXU', 'MXU'], ['Cube', 'Cube']],
  [
    { zh: '片上存储', en: 'On-chip memory' },
    ['共享内存 + TMEM，外加硬件管理的 L2', 'Shared memory and TMEM, plus a hardware-managed L2'],
    ['VMEM，由编译器安排', 'VMEM, scheduled by the compiler'],
    ['矩阵侧 L1 / L0，向量侧 UB', 'L1 / L0 for matrices, UB for vectors'],
  ],
  [
    { zh: '谁安排搬运', en: 'Who schedules copies' },
    ['kernel 发 TMA 指令', 'The kernel issues TMA instructions'],
    ['XLA 编译时排好', 'XLA, at compile time'],
    ['Ascend C 程序显式同步', 'Ascend C code, with explicit sync'],
  ],
  [{ zh: '显存', en: 'Memory' }, ['180 GB', '180 GB'], ['192 GB', '192 GB'], ['144 GB', '144 GB']],
  [{ zh: '显存带宽', en: 'Memory bandwidth' }, ['8 TB/s', '8 TB/s'], ['7.37 TB/s', '7.37 TB/s'], ['4 TB/s', '4 TB/s']],
  [{ zh: 'FP8 算力', en: 'FP8 compute' }, ['4.5 PFLOPS', '4.5 PFLOPS'], ['4.6 PFLOPS', '4.6 PFLOPS'], ['1 PFLOPS', '1 PFLOPS']],
  [{ zh: 'Roofline 拐点', en: 'Roofline knee' }, ['563 FLOP/Byte', '563 FLOP/Byte'], ['626 FLOP/Byte', '626 FLOP/Byte'], ['250 FLOP/Byte', '250 FLOP/Byte']],
  [{ zh: '芯片间互联', en: 'Chip-to-chip link' }, ['1.8 TB/s', '1.8 TB/s'], ['1.2 TB/s', '1.2 TB/s'], ['2 TB/s', '2 TB/s']],
];

function sourceLinks(keys) {
  const links = keys.map((key) => {
    const [name, url] = SOURCES[key];
    return `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
  });
  return `<p class="sources">${pick({ zh: '来源', en: 'Sources' })} ${links.join(' ')}</p>`;
}

function specsHtml(chipId) {
  const mine = (id) => (id === chipId ? ' class="mine"' : '');
  const head = CHIP_IDS.map((id) => `<th scope="col"${mine(id)}>${CHIPS[id].full}</th>`).join('');
  const rows = SPEC_ROWS.map(([label, read]) => {
    const cells = CHIP_IDS.map((id) => `<td${mine(id)}>${read(CHIPS[id])}</td>`).join('');
    return `<tr><th scope="row">${pick(label)}</th>${cells}</tr>`;
  }).join('');
  const note = pick({
    zh: 'Rubin 的数字来自 NVIDIA 官方架构披露，带宽和算力是“最高可达”。FP8 是 NVIDIA 标注的稠密规格，稀疏峰值 50 PFLOPS 是推理规格。B200 稠密值按稀疏规格折半，单卡数由 DGX B200 除以 8。B200 的 180 GB 是软件可用容量，物理上装了 192 GB HBM3e。',
    en: 'Rubin figures are NVIDIA’s official architecture disclosures, with bandwidth and compute stated as “up to”. Its FP8 is NVIDIA’s dense spec and 50 PFLOPS is the sparse inference spec. B200 dense values are half the sparse spec; per-GPU numbers are DGX B200 divided by 8. B200’s 180 GB is what software can use; 192 GB of HBM3e is physically installed.',
  });
  return (
    `<div class="scroll"><table><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p>${note}</p>${sourceLinks(['h100', 'hopper', 'dgx', 'hgx', 'rubin', 'nvl', 'cuda', 'latency', 'ptx'])}`
  );
}

function termsHtml() {
  const items = TERMS.map(([term, zh, en]) => `<dt>${term}</dt><dd>${pick({ zh, en })}</dd>`);
  return `<dl>${items.join('')}</dl>`;
}

function compareHtml() {
  const head = COMPARE_HEAD.map((name) => `<th scope="col">${name}</th>`).join('');
  const rows = COMPARE_ROWS.map(([label, ...cells]) => {
    const body = cells.map(([zh, en]) => `<td>${pick({ zh, en })}</td>`).join('');
    return `<tr><th scope="row">${pick(label)}</th>${body}</tr>`;
  }).join('');
  const note = pick({
    zh: '三家的共同点是都把权重放在 HBM 里，单请求 Decode 都卡在带宽。区别在谁来安排搬运。Ascend 950DT 是华为公布的路线图规格。',
    en: 'All three keep weights in HBM, so single-request Decode is limited by bandwidth on each. What differs is who schedules the copies. Ascend 950DT figures are Huawei’s published roadmap specs.',
  });
  return (
    `<div class="scroll"><table><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table></div>` +
    `<p>${note}</p>${sourceLinks(['dgx', 'tpu', 'ascend'])}` +
    `<p class="sources"><a href="https://tpu-hardware.vercel.app/?lang=${lang}" target="_blank" rel="noopener">${pick({ zh: 'TPU 图鉴', en: 'TPU atlas' })}</a></p>`
  );
}

const DRAWERS = { specs: specsHtml, terms: termsHtml, compare: compareHtml };

function drawerHtml(name, chipId) {
  return (
    `<header><h2 id="drawer-title">${ui(name)}</h2>` +
    `<button type="button" data-close>${ui('close')}</button></header>` +
    `<div class="drawer-body ${name}">${DRAWERS[name](chipId)}</div>`
  );
}
