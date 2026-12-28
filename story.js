// The eight steps. ask → gist → look → think/answer, in that order, on every step.
// Text is a function of the view so numbers follow the chip and scenario toggles.
// `target` is the canvas element the "Look here" line points at.

const PREFILL_NOTE = {
  zh: (v) => (v.scene === 'prefill' ? '4 个 token 一起用这份权重。' : ''),
  en: (v) => (v.scene === 'prefill' ? ' Four tokens share these weights.' : ''),
};

function toySum(v) {
  const kept = rowTerms(v.row, v.token, v.sparse).filter((t) => t.kept);
  return kept.map((t) => t.w + '×' + t.x).join(' + ') + ' = ' + outputValue(v.row, v.token, v.sparse);
}

// What 2:4 pruning does to the selected output, always ending on a row that loses something.
function sparseCost(v) {
  const before = outputValue(v.row, v.token, false);
  const after = outputValue(v.row, v.token, true);
  const name = outputName(v);
  if (before !== after) {
    return pick({ zh: `${name} 从 ${before} 变成 ${after}`, en: `${name} goes from ${before} to ${after}` });
  }
  const example = outputName({ ...v, row: 0, token: 0 });
  return pick({
    zh: `${name} 恰好还是 ${after}，因为剪掉的几项乘出来都是 0；换成 ${example}，就从 7 变成 5`,
    en: `${name} happens to stay at ${after}, because the dropped products were all 0. ${example} goes from 7 to 5`,
  });
}

function sparseLook(v) {
  const before = outputValue(v.row, v.token, false);
  const same = before === outputValue(v.row, v.token, true);
  return pick({
    zh: `2:4 稀疏后，这一行只算 ${toySum(v)}，${same ? '和稠密时一样' : `稠密时是 ${before}`}。`,
    en: `With 2:4 sparsity this row is only ${toySum(v)}. Dense gave ${same ? 'the same' : before}.`,
  });
}

const STEPS = [
  {
    id: 'hbm',
    name: { zh: 'HBM', en: 'HBM' },
    target: '[data-block="hbm"] .grid-w',
    ask: {
      zh: () => '开算之前，GPU 要先等什么？',
      en: () => 'Before any math happens, what is the GPU waiting for?',
    },
    gist: {
      zh: (v) =>
        '权重 W 和输入 x 都存在芯片旁边的 HBM 里。这里装得最多，也离计算单元最远。' +
        PREFILL_NOTE.zh(v),
      en: (v) =>
        'The weights W and the input x both sit in HBM, next to the chip. It holds the most and is the farthest from the math.' +
        PREFILL_NOTE.en(v),
    },
    look: {
      zh: () => `HBM 里的蓝色网格就是 W。取其中一行 4 个数，要等约 ${LATENCY.hbm} 个周期。`,
      en: () =>
        `The blue grid in HBM is W. Fetching one row of 4 numbers takes about ${LATENCY.hbm} cycles.`,
    },
    think: {
      zh: (v) => `${v.chip.name} 的 HBM 每秒能送 ${v.chip.bwTBs} TB，为什么还嫌慢？`,
      en: (v) => `${v.chip.name} moves ${v.chip.bwTBs} TB every second. Why is that still slow?`,
    },
    answer: {
      zh: (v) =>
        `因为算得更快。HBM 送来 4 个字节的这点时间，整颗芯片能做 ${num(macBudget(v.chip, 4))} 次乘加。Decode 时这 4 个权重只用 4 次，剩下的全在空等。`,
      en: (v) =>
        `Because the math is faster still. While HBM delivers 4 bytes, the whole chip could do ${num(macBudget(v.chip, 4))} multiply-adds. In Decode those 4 weights are used 4 times. The rest is waiting.`,
    },
  },
  {
    id: 'l2',
    name: { zh: 'L2 缓存', en: 'L2 cache' },
    target: '[data-block="l2"] .grid-w',
    ask: {
      zh: () => '每次都跑到 HBM 太远，中途有没有歇脚的地方？',
      en: () => 'HBM is far away. Is there a stop closer to the math?',
    },
    gist: {
      zh: () => 'L2 是全芯片共用的缓存。刚取过的数在这里留一份，别的 SM 再要就不用回 HBM。',
      en: () =>
        'L2 is a cache the whole chip shares. It keeps a copy of what was just fetched, so another SM asking for it skips the trip to HBM.',
    },
    look: {
      zh: () => `L2 里多了一份同样的 W。从这里取约 ${LATENCY.l2} 个周期，不到 HBM 的一半。`,
      en: () =>
        `L2 now holds the same W. A load from here takes about ${LATENCY.l2} cycles, less than half of HBM.`,
    },
    think: {
      zh: () => '用 H100 跑一个 70B 模型的 Decode，50 MB 的 L2 能帮多少？',
      en: () => 'Running Decode on a 70B model, how much does the 50 MB L2 on H100 help?',
    },
    answer: {
      zh: () =>
        '对权重几乎没用。50 MB 只装得下 70 GB 的 0.07%。每生成一个 token 都要把权重从头扫到尾，下次再用到同一个权重时，它早被后面的挤出去了。',
      en: () =>
        'For weights, almost nothing. 50 MB holds 0.07% of 70 GB. Every token sweeps through all the weights, so by the time one is needed again it has long been pushed out.',
    },
  },
  {
    id: 'smem',
    name: { zh: '共享内存', en: 'Shared memory' },
    target: '[data-block="smem"] .grid-w',
    ask: {
      zh: () => '数据怎么送到某一个 SM 手里？',
      en: () => 'How does the data reach one particular SM?',
    },
    gist: {
      zh: () =>
        '每个 SM 都有一张自己的工作台，叫共享内存（SMEM）。TMA 引擎用一条指令搬来一整块，搬的时候计算照常进行。',
      en: () =>
        'Each SM has its own workbench, called shared memory (SMEM). The TMA engine moves a whole block there with one instruction, and math keeps running meanwhile.',
    },
    look: {
      zh: () => `W 进了虚线框，也就是 SM 内部。取一次约 ${LATENCY.smem} 个周期，比 HBM 快 20 倍。`,
      en: () =>
        `W is now inside the dashed box, the SM. One load takes about ${LATENCY.smem} cycles, 20× faster than HBM.`,
    },
    think: {
      zh: () => '共享内存这么快，为什么不直接做成 80 GB？',
      en: () => 'Shared memory is so fast. Why not make it 80 GB?',
    },
    answer: {
      zh: () =>
        '放不下。SRAM 存 1 个 bit 要 6 个晶体管，80 GB 光存储单元就要约 3.8 万亿个，而整颗 H100 只有 800 亿个。就算放得下，阵列大了线就长，几十个周期的延迟也保不住。',
      en: () =>
        'It would not fit. SRAM needs 6 transistors per bit, so 80 GB takes about 3.8 trillion for storage alone. A whole H100 has 80 billion. And a bigger array means longer wires, so it would no longer answer in tens of cycles.',
    },
  },
  {
    id: 'rf',
    name: { zh: '寄存器', en: 'Registers' },
    target: '[data-block="rf"] .grid-y',
    ask: {
      zh: () => '算到一半的和，放在哪里？',
      en: () => 'Where does a half-finished sum live?',
    },
    gist: {
      zh: (v) =>
        v.chip.accumulator === 'rf'
          ? '寄存器堆紧挨着计算单元。H100 把累加到一半的 y 放在这里，W 和 x 由 Tensor Core 直接从共享内存读。'
          : `寄存器堆紧挨着计算单元。到了 ${v.chip.name}，累加到一半的 y 搬进旁边专用的张量内存（TMEM），寄存器腾出来干别的。`,
      en: (v) =>
        v.chip.accumulator === 'rf'
          ? 'The register file sits right beside the math. H100 keeps the running sum y here, while the Tensor Core reads W and x straight from shared memory.'
          : `The register file sits right beside the math. On ${v.chip.name} the running sum y moves next door into dedicated tensor memory (TMEM), leaving registers free for other work.`,
    },
    look: {
      zh: () => '绿色的 0 是 y 的起点，每一行 W 对应一个。下一步开始往里加。',
      en: () => 'The green zeros are where y starts, one per row of W. The next step adds to them.',
    },
    think: {
      zh: () => 'Blackwell 为什么要单独做一块 TMEM？',
      en: () => 'Why did Blackwell add a separate TMEM?',
    },
    answer: {
      zh: () =>
        'Tensor Core 一代比一代宽，一次要累加的结果块也跟着变大。都挤在每个 SM 256 KB 的寄存器里，别的线程就没地方放数据了。TMEM 每个 SM 也有 256 KB，主要用来放累加值。',
      en: () =>
        'Tensor Cores get wider every generation, and so does the block of results they add into. Keeping it all in the 256 KB of registers per SM would starve every other thread. TMEM adds another 256 KB per SM, mainly for running sums.',
    },
  },
  {
    id: 'tc',
    name: { zh: 'Tensor Core', en: 'Tensor Core' },
    target: '[data-block="tc"] .mac',
    ask: {
      zh: () => '真正的乘加有多快？',
      en: () => 'How fast is the math itself?',
    },
    gist: {
      zh: (v) =>
        'W 的一行和 x 逐个相乘再加起来。H100 的一个 SM 每个周期能发出 4096 次这样的 FP8 乘加，这里只要 4 次。' +
        (v.scene === 'prefill' ? '4 个 token 也只要 16 次。' : ''),
      en: (v) =>
        'Multiply one row of W with x, number by number, and add it up. One H100 SM can issue 4,096 of these FP8 multiply-adds per cycle. This row needs 4.' +
        (v.scene === 'prefill' ? ' All four tokens need only 16.' : ''),
    },
    look: {
      zh: (v) =>
        v.sparse
          ? sparseLook(v)
          : `Tensor Core 里的这一行：${toySum(v)}。切到「2:4 稀疏」，看结果怎么变。`,
      en: (v) =>
        v.sparse
          ? sparseLook(v)
          : `The row inside the Tensor Core: ${toySum(v)}. Switch to 2:4 sparse and watch it change.`,
    },
    think: {
      zh: () => '2:4 稀疏宣传算力翻倍，可乘法器一个都没多，这个 2 倍是怎么来的？',
      en: () => '2:4 sparsity advertises 2× TFLOPS with no extra multipliers. Where does the 2× come from?',
    },
    answer: {
      zh: (v) =>
        `每 4 个权重只留最大的 2 个，硬件跳过另外 2 个，空出来的乘法器去算下一组。宣传数字把跳过的也算作完成了。代价就在画面上：${sparseCost(v)}。模型得先按 2:4 剪好，精度还过得去，这 2 倍才拿得到。`,
      en: (v) =>
        `Of every 4 weights only the 2 largest stay. The hardware skips the others and uses the freed multipliers on the next group. The advertised number counts skipped work as done. The cost is on screen: ${sparseCost(v)}. You only get the 2× if the model was pruned to 2:4 and is still accurate enough.`,
    },
  },
  {
    id: 'wb',
    name: { zh: '写回', en: 'Write back' },
    target: '[data-block="hbm"] .grid-y',
    ask: {
      zh: () => '算完的结果去哪里？',
      en: () => 'Where does the finished result go?',
    },
    gist: {
      zh: () => '加完的 y 经过 L2 写回 HBM，变成下一层的输入。然后换一批权重，从头再来。',
      en: () =>
        'The finished y travels back through L2 to HBM and becomes the next layer’s input. Then a new set of weights comes in and the trip repeats.',
    },
    look: {
      zh: (v) =>
        `HBM 里多了绿色的 y。读进来 16 个权重，写出去只有 ${4 * v.toyTokens} 个数，所以拖慢 GPU 的多半是读。`,
      en: (v) =>
        `HBM now holds the green y. 16 weights came in and only ${4 * v.toyTokens} numbers go out, so reads are usually what slows a GPU down.`,
    },
    think: {
      zh: () => '输入是 1 字节的 FP8，累加为什么要用 4 字节的 FP32？',
      en: () => 'The inputs are 1-byte FP8. Why add them up in 4-byte FP32?',
    },
    answer: {
      zh: () =>
        '真实模型一行有几千个数要加。FP8（E4M3）最大只能表示 448，尾数只有 3 位，加到后面小的数会被直接舍掉。所以乘法用低精度省带宽和面积，加法用 FP32 保住结果。',
      en: () =>
        'A real row adds up thousands of numbers. FP8 (E4M3) tops out at 448 and has a 3-bit mantissa, so small values would be rounded away as the sum grows. Multiply in low precision to save bandwidth and area, add in FP32 to keep the result.',
    },
  },
  {
    id: 'roof',
    name: { zh: '找瓶颈', en: 'Bottleneck' },
    target: '.roof-dot',
    ask: {
      zh: () => 'GPU 到底是在算，还是在等？',
      en: () => 'Is the GPU computing, or waiting?',
    },
    gist: {
      zh: (v) =>
        v.scene === 'decode'
          ? '看每个权重搬来之后用几次。Decode 一次只处理 1 个 token，权重用 1 次就扔，GPU 大部分时间在等 HBM。'
          : '看每个权重搬来之后用几次。Prefill 的 2,048 个 token 共用同一次搬运，内存跟得上了，瓶颈换成算力。',
      en: (v) =>
        v.scene === 'decode'
          ? 'Count how often each weight is used once it arrives. Decode handles 1 token at a time, so each weight is used once and dropped. The GPU mostly waits for HBM.'
          : 'Count how often each weight is used once it arrives. In Prefill 2,048 tokens share one trip, so memory keeps up and compute becomes the limit.',
    },
    look: {
      zh: (v) =>
        `圆点是现在的位置。拖动滑块，到 ${breakEvenTokens(v.chip)} 个 token 时它会爬上 ${v.chip.name} 的平顶。`,
      en: (v) =>
        `The dot is where you are. Drag the slider: at ${breakEvenTokens(v.chip)} tokens it reaches the flat roof of ${v.chip.name}.`,
    },
    think: {
      zh: () => '单请求 Decode 的算力利用率为什么不到 1%？',
      en: () => 'Why is compute utilization under 1% for single-request Decode?',
    },
    answer: {
      zh: (v) =>
        `FP8 权重每个 1 字节，搬来只做 1 次乘加，也就是 2 FLOP/Byte。${v.chip.name} 要 ${num(kneeOf(v.chip))} FLOP/Byte 才吃得饱，2 ÷ ${num(kneeOf(v.chip))} ≈ ${percent(utilization(v.chip, 1))}。推理引擎做 batching，就是让更多请求共用同一次搬运。这时 nvidia-smi 仍可能显示 100%，因为它只看有没有 kernel 在跑。`,
      en: (v) =>
        `Each FP8 weight is 1 byte and gets one multiply-add: 2 FLOP/Byte. ${v.chip.name} needs ${num(kneeOf(v.chip))} FLOP/Byte to stay busy, and 2 ÷ ${num(kneeOf(v.chip))} ≈ ${percent(utilization(v.chip, 1))}. Batching in inference engines exists so more requests share one trip. nvidia-smi may still say 100%, because it only checks whether a kernel is running.`,
    },
  },
  {
    id: 'scale',
    name: { zh: '真实芯片', en: 'Real chips' },
    target: '.sm-toy',
    ask: {
      zh: () => '把玩具放大到真芯片，是什么样子？',
      en: () => 'What does the toy look like at real scale?',
    },
    gist: {
      zh: () =>
        '刚才的故事只发生在 1 个 SM 里。真芯片有上百个 SM 同时干活，模型再大就用 NVLink 把多颗 GPU 连起来。',
      en: () =>
        'The whole story happened inside 1 SM. A real chip runs well over a hundred at once, and larger models span several GPUs joined by NVLink.',
    },
    look: {
      zh: () => '深绿色的小方格就是刚才那个 SM。下面的大数字是带宽 ÷ 70 GB，也就是单请求 Decode 的上限。',
      en: () =>
        'The dark green square is that one SM. The large number is bandwidth ÷ 70 GB, the ceiling for single-request Decode.',
    },
    think: {
      zh: () => '从 H100 换到 Rubin，FP8 算力是 8.8 倍。单请求 Decode 也能快 8.8 倍吗？',
      en: () => 'Rubin has 8.8× the FP8 compute of H100. Is single-request Decode 8.8× faster?',
    },
    answer: {
      zh: () =>
        '上限约 6.6 倍，跟着带宽走（3.35 → 22 TB/s）。Decode 卡在内存，多出来的算力要靠 batching 或 Prefill 才用得上。所以看新卡先看带宽，再看 TFLOPS。',
      en: () =>
        'About 6.6× at best, because it follows bandwidth (3.35 → 22 TB/s). Decode is memory-bound, so the extra compute only helps with batching or Prefill. When you read a new spec sheet, look at bandwidth first and TFLOPS second.',
    },
  },
];

// Real-scale anchor under each step: up to two metrics, one value per chip.
// `value` returns a number for the bar, or null when unpublished; `text` formats it.
// Metrics with `sharedScale` are drawn against one maximum, so their bars compare across columns.
const ANCHORS = {
  hbm: [
    { label: { zh: '带宽', en: 'Bandwidth' }, value: (c) => c.bwTBs, text: (n) => n + ' TB/s' },
    { label: { zh: '容量', en: 'Capacity' }, value: (c) => c.hbmGB, text: (n) => n + ' GB' },
  ],
  l2: [
    { label: { zh: 'L2 容量', en: 'L2 size' }, value: (c) => c.l2MB, text: (n) => n + ' MB' },
    { label: { zh: '共用它的 SM', en: 'SMs sharing it' }, value: (c) => c.sms, text: (n) => n + ' SM' },
  ],
  smem: [
    { label: { zh: '每个 SM', en: 'Per SM' }, value: (c) => c.smemKB, text: (n) => n + ' KB' },
    {
      label: { zh: '全芯片合计', en: 'Whole chip' },
      value: (c) => c.smemKB && (c.smemKB * c.sms) / 1024,
      text: (n) => num(n) + ' MB',
    },
  ],
  rf: [
    { label: { zh: '寄存器 / SM', en: 'Registers / SM' }, value: (c) => c.rfKB, text: (n) => n + ' KB' },
    {
      label: { zh: '累加值放在', en: 'Running sum in' },
      value: () => 0,
      text: (_, c) => ui(c.accumulator) + (c.tmemKB === null ? '' : ` · ${c.tmemKB} KB`),
    },
  ],
  tc: [
    { label: { zh: 'FP8 稠密', en: 'FP8 dense' }, value: (c) => c.fp8, text: (n) => num(n, 2) + ' PFLOPS' },
    {
      label: { zh: '稠密 → 稀疏', en: 'Dense → sparse' },
      value: (c) => c.sparse.sparse,
      text: (_, c) => `${num(c.sparse.dense, 2)} → ${num(c.sparse.sparse, 2)} (${c.sparse.fmt})`,
    },
  ],
  wb: [
    {
      label: { zh: '读 16 MB 权重', en: 'Read 16 MB of W' },
      sharedScale: true,
      value: (c) => 16.78 / c.bwTBs,
      text: (n) => num(n, 2) + ' µs',
    },
    {
      label: { zh: '写 16 KB 结果', en: 'Write 16 KB of y' },
      sharedScale: true,
      value: (c) => 16.38 / c.bwTBs / 1000,
      text: (n) => num(n, 4) + ' µs',
    },
  ],
  roof: [
    { label: { zh: '拐点', en: 'Knee' }, value: kneeOf, text: (n) => num(n) + ' FLOP/Byte' },
    {
      label: { zh: '喂饱要凑', en: 'To stay busy' },
      value: breakEvenTokens,
      text: (n) => num(n) + ' ' + ui('tokensUnit'),
    },
  ],
  scale: [
    { label: { zh: 'NVLink / GPU', en: 'NVLink / GPU' }, value: (c) => c.linkTBs, text: (n) => n + ' TB/s' },
    { label: { zh: 'NVLink 域', en: 'NVLink domain' }, value: (c) => c.domain, text: (n) => n + ' GPU' },
  ],
};

const ANCHOR_NOTES = {
  hbm: {
    zh: 'Rubin 按 NVIDIA 公布的上限；其 NVL72 规格页写的是 19.2 TB/s。',
    en: 'Rubin is NVIDIA’s stated maximum; its NVL72 spec page lists 19.2 TB/s.',
  },
  tc: {
    zh: 'Rubin 的 50 是 NVIDIA 标注的稀疏规格，35 是稠密规格，两者并不是 2 倍。',
    en: 'NVIDIA labels Rubin’s 50 as a sparse spec and 35 as dense. That is not a 2× gap.',
  },
  wb: {
    zh: '按一个 4096×4096 的 FP8 权重矩阵、1 个 token、FP32 输出估算。',
    en: 'Estimated for one 4096×4096 FP8 weight matrix, 1 token, FP32 output.',
  },
  scale: {
    zh: 'B200 和 Rubin 按 NVL72 机柜；B200 也有 8 卡 HGX 版本。',
    en: 'B200 and Rubin as in NVL72 racks; B200 also ships in 8-GPU HGX boards.',
  },
};
