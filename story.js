/* 8-Step Continuous Silicon Storyline with 4-part cognitive scaffolding (ask / gist / look / think+answer)
   and per-step real flagship H100 / B200 / Rubin scale anchors. */
window.NV_STORY = [
  {
    id: 'hbm',
    num: '01',
    hwBlock: 'hbm',
    group: { zh: '片外与缓存', en: 'Off-Chip & Cache' },
    shortTitle: { zh: 'HBM 显存出发', en: 'HBM Global Memory' },
    title: { zh: '从 HBM 出发：权重离算力有多远？', en: 'Step 1 · Leaving HBM: How Far Are the Weights?' },
    latencyTag: { zh: '~400 周期', en: '~400 cyc' },
    ask: {
      zh: '算 1 个新词，为什么非得把整张权重表从显存搬一遍？',
      en: 'To generate just 1 new token, why must the GPU haul the entire weight matrix out of HBM?',
    },
    gist: {
      zh: '模型权重住在 GPU 芯片外面的 HBM 显存里；芯片算得极快，但每算一次矩阵乘，必须先把权重通过显存总线搬进芯片。',
      en: 'Model weights live off-die in HBM. The compute cores are blazing fast, yet every forward pass must first haul those weights across the memory bus.',
    },
    look: {
      zh: '盯住 HBM 搬运量：Decode 时搬 16 个权重只服务 1 行输入（复用 1×）；点顶部切到 Prefill，同一批 16 个权重立刻同时服务 4 个词（复用 4×）！',
      en: 'Watch the HBM transfer counter: in Decode, 16 weights serve only 1 token (1× reuse); toggle Prefill above and the exact same 16 weights serve 4 tokens (4× reuse)!',
    },
    lookTarget: 'hbm-bus',
    think: {
      zh: '为什么单请求（Batch=1）Decode 时，价值数万美元的 GPU 算力利用率往往不到 1%？',
      en: 'Why is GPU compute utilization under 1% during single-request (Batch=1) Decode?',
    },
    answer: {
      zh: '搬 1 份 BF16 权重（2 字节）进芯片，在 Batch=1 时只能做 1 次乘加（2 FLOPs），算术强度只有 ~1 FLOP/Byte。而 H100 的算力/带宽比高达 295 FLOPs/Byte——相当于 99.6% 的时间 Tensor Core 都在干等 HBM 送货。',
      en: 'Fetching 1 BF16 weight (2 bytes) for Batch=1 yields only 1 multiply-add (2 FLOPs)—an arithmetic intensity of ~1 FLOP/Byte. An H100 needs ~295 FLOPs/Byte to stay busy, so Tensor Cores sit idle >99% of the time waiting on HBM.',
    },
    anchors: {
      h100: { metric: '80 GB HBM3 · 3.35 TB/s', detail: { zh: '5 颗堆栈；读完 70B FP8 权重约需 21 ms', en: '5 stacks; reading 70B FP8 weights takes ~21 ms' } },
      b200: { metric: '192 GB HBM3e · ~8.0 TB/s', detail: { zh: '8 颗堆栈；带宽比 H100 提升 2.4×，Decode 直提速', en: '8 stacks; 2.4× H100 bandwidth directly speeds up Decode' } },
      rubin: { metric: '288 GB HBM4 · ~22 TB/s*', detail: { zh: '官方披露 HBM4；单卡带宽再跃升 2.75×', en: 'Disclosed HBM4; another 2.75× bandwidth leap per GPU' } },
    },
  },
  {
    id: 'l2',
    num: '02',
    hwBlock: 'l2',
    group: { zh: '片外与缓存', en: 'Off-Chip & Cache' },
    shortTitle: { zh: 'L2 共享缓存', en: 'L2 Shared Cache' },
    title: { zh: '经过共享 L2 Cache：能省一次远途访存吗？', en: 'Step 2 · Shared L2 Cache: Can We Avoid Another HBM Trip?' },
    latencyTag: { zh: '~180 周期', en: '~180 cyc' },
    ask: {
      zh: '数据刚进芯片第一站是 L2 缓存，它什么时候能救命，什么时候救不了？',
      en: 'L2 Cache is the first stop on the silicon die—when does it save us, and when does it miss?',
    },
    gist: {
      zh: 'L2 是所有 SM 共享的片上中转站（~180 周期）：多个 SM 或多个 token 重复读同一块数据时命中 L2，省下绕道 HBM 的代价。',
      en: 'L2 is an on-die cache shared by all SMs (~180 cycles). When multiple SMs or tokens reuse a tile, an L2 hit cuts latency in half compared to HBM.',
    },
    look: {
      zh: '看下方 4×4 权重在 L2 的命中网格：Decode 只有 1 个词，4 条缓存行全是冷未命中（Miss）；切到 Prefill 后，后 3 个词全部绿色命中（Hit）！',
      en: 'Look at the L2 cache-line grid below: Decode has 1 token so all 4 lines are cold Misses; switch to Prefill and tokens 2–4 turn green Hits!',
    },
    lookTarget: 'l2-grid',
    think: {
      zh: '既然 L2 比 HBM 快这么多，为什么不直接把 L2 做成 80 GB 取代 HBM？',
      en: 'If L2 is so much faster than HBM, why not make L2 80 GB and eliminate HBM altogether?',
    },
    answer: {
      zh: 'L2 用的是 6 晶体管 SRAM，面积和成本是 DRAM 的几十倍。H100 整颗 814 mm² 芯片上，50 MB L2 就占了可观面积；做成 80 GB 需要上千倍的硅片面积，物理上造不出来。',
      en: 'L2 is built from 6-transistor SRAM—tens of times larger and costlier per bit than stacked HBM DRAM. Just 50 MB already claims a big slice of H100’s 814 mm² die; 80 GB of on-die SRAM is physically impossible.',
    },
    anchors: {
      h100: { metric: '50 MB 共享 L2', detail: { zh: '全芯片 132 个 SM 共享，缓存行 128 B', en: 'Shared across 132 SMs; 128-byte cache lines' } },
      b200: { metric: { zh: '统一大 L2（双 Die 一致）', en: 'Unified Large L2 (Dual-Die)' }, detail: { zh: '经 10 TB/s NV-HBI 保持两颗 Die 缓存一致', en: 'Kept coherent across both dies over 10 TB/s NV-HBI' } },
      rubin: { metric: { zh: '集中式大 L2（待白皮书）', en: 'Centralized Large L2 (TBD)' }, detail: { zh: '官方披露延续统一大 L2，精确容量待白皮书', en: 'Official disclosure continues large unified L2; MB TBD' } },
    },
  },
  {
    id: 'smem',
    num: '03',
    hwBlock: 'smem',
    group: { zh: 'SM 片上高速区', en: 'Inside One SM' },
    shortTitle: { zh: 'SMEM & TMA 搬运', en: 'SMEM & TMA Staging' },
    title: { zh: '进 SM 内部：TMA 把分块送进 Shared Memory', en: 'Step 3 · Inside the SM: TMA Stages a Tile into Shared Memory' },
    latencyTag: { zh: '~28 周期', en: '~28 cyc' },
    ask: {
      zh: '把整块矩阵塞进 SM 装不下，怎么切块搬运才不浪费计算时间？',
      en: 'A huge matrix cannot fit inside one SM—how do we tile and stage it without stalling compute?',
    },
    gist: {
      zh: '把矩阵切成刚好放进 228 KB Shared Memory 的小块（Tile），并用硬件 TMA 引擎后台异步搬运下一块，让搬运与计算重叠。',
      en: 'We slice matrices into tiles that fit inside 228 KB of Shared Memory, and use the hardware TMA engine to prefetch the next tile asynchronously while Tensor Cores compute.',
    },
    look: {
      zh: '看 TMA 绿色直通箭头：从 Hopper 起，TMA 把数据从 L2 直接写进 SMEM，不再经过寄存器中转，同时双缓冲（Stage 0 / Stage 1）让搬运藏在计算后面。',
      en: 'Look at the TMA bypass arrow: starting with Hopper, TMA copies tiles straight from L2 into SMEM without touching registers, using double buffering to hide transfer latency.',
    },
    lookTarget: 'tma-pipe',
    think: {
      zh: '为什么每个 SM 的 Shared Memory 只有 228 KB，不能做成 80 GB？TMA 又省掉了什么开销？',
      en: 'Why can’t we make Shared Memory 80 GB per SM, and what overhead does TMA eliminate?',
    },
    answer: {
      zh: 'SMEM 紧贴计算核，必须提供 ~28 周期超低延迟和 32-Bank 并行高带宽，受限于物理走线距离与芯片面积只能做几百 KB。TMA 用 1 条单线程描述符取代数百条线程的寻址/越界判断指令，且数据不绕道寄存器，把寄存器和指令发射位留给真正的计算。',
      en: 'SMEM sits right next to the compute units to hit ~28-cycle latency across 32 banks—physics and die area cap it at a few hundred KB. TMA replaces hundreds of per-thread address calculations and register staging moves with one single-thread hardware command.',
    },
    anchors: {
      h100: { metric: '256 KB L1/SMEM · TMA', detail: { zh: '单 SM 最多配 228 KB SMEM；首代硬件 TMA + Cluster 分布式 SMEM', en: 'Up to 228 KB SMEM/SM; first hardware TMA + Cluster DSMEM' } },
      b200: { metric: '256 KB L1/SMEM · TMA', detail: { zh: '延续 228 KB SMEM 与 TMA，支持双 CTA 协作加载', en: '228 KB SMEM + TMA upgraded for 2-CTA collaborative loads' } },
      rubin: { metric: { zh: '延续 TMA / SMEM（待白皮书）', en: 'TMA / SMEM (Whitepaper TBD)' }, detail: { zh: '官方确认延续 TMA 与分布式 SMEM，精确 KB 待白皮书', en: 'Confirmed TMA & DSMEM continuity; exact KB pending whitepaper' } },
    },
  },
  {
    id: 'rf',
    num: '04',
    hwBlock: 'rf',
    group: { zh: 'SM 片上高速区', en: 'Inside One SM' },
    shortTitle: { zh: '寄存器堆 / TMEM', en: 'Register File / TMEM' },
    title: { zh: '最后一厘米：数据装入 1 周期寄存器堆与 TMEM', en: 'Step 4 · The Last Centimeter: 1-Cycle Register File & TMEM' },
    latencyTag: { zh: '1 周期', en: '1 cyc' },
    ask: {
      zh: '算力单元每秒吞吐上千次乘加，数据最后停在哪才能喂得上嘴？',
      en: 'To feed Tensor Cores every single clock cycle, where do the active numbers sit?',
    },
    gist: {
      zh: '每个 SM 有 256 KB 寄存器堆（1 周期直达），把当前正在算的 4 个输入和权重碎片拆给 32 个线程组成的 Warp；Blackwell 更专门加了 256 KB TMEM 放累加器。',
      en: 'Each SM holds 256 KB of 1-cycle Register File splitting active operands across a 32-thread Warp—and Blackwell adds 256 KB of dedicated TMEM so matrix accumulators stop crowding registers.',
    },
    look: {
      zh: '点下面任意一条 Warp 通道（Lane 0–3），看它手里攥着哪几个数；切芯片到 B200，观察右侧新出现的紫色 256 KB TMEM 专用累加区！',
      en: 'Click any Warp lane (Lane 0–3) below to see which exact numbers it holds; switch the chip to B200 to watch the dedicated purple 256 KB TMEM appear!',
    },
    lookTarget: 'rf-lanes',
    think: {
      zh: '寄存器明明最快（1 周期），为什么单个线程申请太多寄存器反而会让 GPU 变慢？',
      en: 'If registers take only 1 cycle, why does using too many registers per thread actually slow the GPU down?',
    },
    answer: {
      zh: '每个 SM 的 256 KB 寄存器是所有驻留线程瓜分的固定蛋糕。如果每个线程吃掉太多寄存器，SM 能同时驻留的 Warp 数量（Occupancy）就会骤降；一旦某个 Warp 等内存，调度器手里没有别的 Warp 可切，延迟就暴露出来了。这也是 Blackwell 单独划分 TMEM 的核心原因。',
      en: 'An SM’s 256 KB Register File is a fixed pie shared by all resident threads. Oversized per-thread registers slash active Warp Occupancy, leaving the scheduler with no other warp to swap in during memory stalls—exactly why Blackwell carved out dedicated TMEM.',
    },
    anchors: {
      h100: { metric: '256 KB RF / SM · 无 TMEM', detail: { zh: '4 Sub-core × 64 KB；WGMMA 累加器直接占用通用寄存器', en: '4 Sub-cores × 64 KB; WGMMA accumulators consume general registers' } },
      b200: { metric: '256 KB RF + 256 KB TMEM', detail: { zh: '新增 256 KB 专用张量内存（128×512×4B），彻底解放寄存器压力', en: 'New 256 KB dedicated Tensor Memory (128×512×4B) frees registers' } },
      rubin: { metric: { zh: '延续 RF + TMEM（待白皮书）', en: 'RF + TMEM (Whitepaper TBD)' }, detail: { zh: '延续 Blackwell 专用张量内存路径，精确容量待白皮书', en: 'Continues dedicated TMEM path; exact capacity pending whitepaper' } },
    },
  },
  {
    id: 'tc',
    num: '05',
    hwBlock: 'tc',
    group: { zh: '核心计算与写回', en: 'Compute & Writeback' },
    shortTitle: { zh: 'Tensor Core 算力', en: 'Tensor Core (MMA)' },
    title: { zh: 'Tensor Core 点火：1 条指令算完整块矩阵乘', en: 'Step 5 · Tensor Core Ignition: One Instruction, Whole-Tile Matmul' },
    latencyTag: { zh: '1 周期 MMA', en: '1 cyc MMA' },
    ask: {
      zh: '同样是做乘加，Tensor Core 怎么比普通核心快一个数量级？低精度和 2:4 稀疏又怎么翻倍？',
      en: 'How does a Tensor Core compute an entire dot-product tile in ~1 cycle—and how do FP8/FP4 and 2:4 sparsity double it again?',
    },
    gist: {
      zh: 'Tensor Core 把几十上百个乘加器焊成矩阵阵列，一条指令同时算出整块结果；位宽减半电路缩水可塞 2× 单元，2:4 稀疏跳过一半零值再用一半周期算完。',
      en: 'Tensor Cores hardwire arrays of fused multiply-adders to finish a whole matrix tile per instruction; halving bit-width fits 2× more units, and 2:4 sparsity skips zeros to finish in half the cycles.',
    },
    look: {
      zh: '点输出矩阵 Y 里的任意一个数字！下方会展开逐项点积算式，并画出「从 HBM 搬数 ~400 周期 vs Tensor Core 算完 1 周期」的残酷对比条——再试试点亮 2:4 稀疏开关！',
      en: 'Click ANY number in output matrix Y! Below you’ll see the exact dot-product arithmetic and the brutal ~400-cycle HBM fetch vs. 1-cycle Tensor Core bar—then try toggling 2:4 Sparsity!',
    },
    lookTarget: 'tc-output-matrix',
    think: {
      zh: '物理乘法器数量并没有翻倍，为什么 2:4 结构化稀疏却能宣传 2× TFLOPS？',
      en: 'Why does 2:4 sparsity advertise 2× TFLOPS when the physical multipliers didn’t double?',
    },
    answer: {
      zh: '2:4 稀疏规定每连续 4 个权重里最多保留 2 个非零值，并附带 2 bit 索引告诉硬件它们原来在哪。硬件多路选择器直接从输入向量里挑出对应的 2 个数喂给乘法器，跳过那 2 个 0——同样的物理乘法器少干一半活，吞吐量自然翻倍。',
      en: '2:4 sparsity guarantees at most 2 non-zeros per 4 weights plus 2-bit indices. A lightweight hardware mux picks only the 2 matching input elements and skips the zeros—the exact same multipliers finish twice the logical work in the same cycles.',
    },
    anchors: {
      h100: { metric: '989 BF16 · 1,979 FP8 TF', detail: { zh: '4 代 Tensor Core (WGMMA)；无原生 FP4，2:4 稀疏 2×', en: '4th-Gen (WGMMA); no native FP4, 2× with 2:4 sparsity' } },
      b200: { metric: '4,500 FP8 · 9,000 NVFP4 TF', detail: { zh: '5 代 Tensor Core (tcgen05)；硬件融合 NVFP4 块缩放', en: '5th-Gen (tcgen05); silicon-fused NVFP4 block scaling' } },
      rubin: { metric: '50 PFLOPS NVFP4 (2:4)*', detail: { zh: '官方披露第 6 代 Tensor Core（稠密约 25 PF NVFP4）', en: 'Disclosed 6th-Gen Tensor Core (~25 PF dense NVFP4 equiv.)' } },
    },
  },
  {
    id: 'wb',
    num: '06',
    hwBlock: 'wb',
    group: { zh: '核心计算与写回', en: 'Compute & Writeback' },
    shortTitle: { zh: '累加与写回', en: 'Accumulate & Writeback' },
    title: { zh: 'FP32 精确累加、缩回低精度并写回显存', en: 'Step 6 · FP32 Accumulate, Cast, and Writeback' },
    latencyTag: { zh: '低写回流量', en: 'Tiny Write' },
    ask: {
      zh: '乘完的中间结果怎么加在一起才不失真？写回显存会成为新瓶颈吗？',
      en: 'How do partial products accumulate without losing precision—and does writing Y back bottleneck us?',
    },
    gist: {
      zh: '乘加在 32 位 FP32 累加器里完成以保住精度，全部加完后再做激活/转回 BF16 或 FP8 写回 L2/HBM；Decode 写回只有 1 行向量，流量微不足道。',
      en: 'Partial sums accumulate in 32-bit FP32 to prevent rounding drift, then cast back to BF16/FP8 for writeback. In Decode, writing back 1 output vector is tiny compared to reading the weights.',
    },
    look: {
      zh: '点输出向量 Y 的任意一格，观察右侧 FP32 累加器如何一步步加上 4 个乘积，再看底部的「读权重 vs 写输出」字节数悬殊比例。',
      en: 'Click any output cell in Y to trace the 4-step FP32 running sum, and compare the tiny output-write byte count against the weight-read traffic.',
    },
    lookTarget: 'wb-accum',
    think: {
      zh: '输入和权重都已经压到 FP8 甚至 4 位的 NVFP4 了，为什么累加器还坚持用 32 位 FP32？',
      en: 'If inputs and weights are compressed to FP8 or 4-bit NVFP4, why keep a 32-bit FP32 accumulator?',
    },
    answer: {
      zh: '真实大模型一行点积要累加几千上万项（如 K=8192）。如果用 FP8 累加，大数吃小数（Swamping）和溢出瞬间就会把结果毁掉；用低精度乘省面积、用 FP32 加保精度，是混合精度训练和推理的黄金法则。',
      en: 'Real LLM dot products sum thousands of terms (e.g., K=8192). Accumulating in FP8 causes catastrophic swamping and overflow; low-precision multiply for speed + FP32 accumulate for stability is the golden rule of mixed precision.',
    },
    anchors: {
      h100: { metric: 'FP32 Accum in RF', detail: { zh: '累加结果留在通用寄存器，Epilogue 经 SMEM 写回 L2/HBM', en: 'Accumulates in RF; epilogue stages through SMEM to L2/HBM' } },
      b200: { metric: 'FP32 Accum in TMEM', detail: { zh: 'tcgen05 直接写进 256 KB TMEM，再异步落盘减少寄存器搬运', en: 'tcgen05 writes straight into 256 KB TMEM, cutting RF traffic' } },
      rubin: { metric: { zh: 'TMEM + 6 代混合精度*', en: 'TMEM + 6th-Gen Mixed*' }, detail: { zh: '延续片上累加器与 NVFP4 块缩放 Epilogue 流水线', en: 'Continues on-chip accumulator & NVFP4 block-scaled epilogue' } },
    },
  },
  {
    id: 'roofline',
    num: '07',
    hwBlock: 'roofline',
    group: { zh: '全局洞察与真实尺度', en: 'Bottleneck & Scale' },
    shortTitle: { zh: 'Roofline 瓶颈揭秘', en: 'Roofline Bottleneck' },
    title: { zh: '屋顶线揭秘：为什么 Decode 卡显存、Prefill 吃满算力？', en: 'Step 7 · Roofline Reveal: Memory Wall vs. Compute Ceiling' },
    latencyTag: { zh: '关键拐点', en: 'Ridge Point' },
    ask: {
      zh: '同一张芯片、同一份代码，怎么一眼判断它到底是被显存卡死，还是在全力开火？',
      en: 'On the exact same GPU and kernel, how can you tell in 5 seconds whether you hit the memory wall or the compute ceiling?',
    },
    gist: {
      zh: '用「算术强度（每搬 1 字节数据做多少次运算）」画一条屋顶线：小于芯片拐点就撞在显存带宽斜坡上，越过拐点才能摸到算力天花板。',
      en: 'Plot achieved TFLOPS against Arithmetic Intensity (FLOPs per Byte moved): below the chip’s Ridge Point you ride the HBM slope (Memory-Bound); past it you hit the Compute Roof.',
    },
    look: {
      zh: '拖动下方「有效 Batch / Token 数」滑块，亲眼看着蓝点沿着显存带宽斜坡一路爬升，直到撞上顶部的算力水平天花板！也可以切 H100 / B200 / Rubin 看拐点移动。',
      en: 'Drag the Effective Batch slider below and watch the operating dot climb the HBM bandwidth slope until it hits the flat Compute ceiling—then switch chips to see the Ridge Point shift!',
    },
    lookTarget: 'roofline-chart',
    think: {
      zh: '既然单请求 Decode 卡死在显存斜坡左下角，工业界怎么把 Decode 往右推向算力天花板？',
      en: 'If single-request Decode is trapped on the Memory-Bound slope, how do production systems push it right toward the Compute ceiling?',
    },
    answer: {
      zh: '三条路：① 连续批处理（Continuous Batching），把几十上百个用户的 token 拼成一个 Batch 共享同一份权重，直接放大算术强度；② 权重量化（BF16→FP8/NVFP4），把每份权重字节数减半/减到 1/4；③ 投机解码（Speculative Decoding），一次验证多个草稿 token 提高权重复用。',
      en: 'Three levers: (1) Continuous Batching shares one weight fetch across dozens of user requests; (2) Weight Quantization (BF16 → FP8/NVFP4) shrinks bytes fetched per weight; (3) Speculative Decoding verifies multiple draft tokens per weight load.',
    },
    anchors: {
      h100: { metric: '拐点 295 (BF16) · 591 (FP8)', detail: { zh: 'FLOPs/Byte；FP8 算力翻倍后，需要更大 Batch 才能吃满', en: 'FLOPs/Byte; FP8 doubles compute so you need 2× reuse to saturate' } },
      b200: { metric: '拐点 281 (BF16) · 1,125 (FP4)', detail: { zh: 'HBM3e 8 TB/s 同步拉高，BF16 拐点更友好，FP4 需大 Batch', en: '8 TB/s HBM3e keeps BF16 balanced; NVFP4 pushes knee to 1,125' } },
      rubin: { metric: '拐点 ~1,136 (NVFP4 稠密)*', detail: { zh: '22 TB/s HBM4 大幅托高左侧斜坡，直接拉升低 Batch 推理速度', en: '22 TB/s HBM4 lifts the entire memory slope for fast low-batch decode' } },
    },
  },
  {
    id: 'scale',
    num: '08',
    hwBlock: 'scale',
    group: { zh: '全局洞察与真实尺度', en: 'Bottleneck & Scale' },
    shortTitle: { zh: '真实芯片与超节点', en: 'Real Chip Scale' },
    title: { zh: '放大 100 万倍：从 1 块 4×4 到 H100 / B200 / Rubin 机柜', en: 'Step 8 · Zoom Out 1,000,000×: H100, B200 & Rubin at Full Scale' },
    latencyTag: { zh: '72 卡 NVL72', en: '72-GPU Rack' },
    ask: {
      zh: '我们刚才追踪的 1 个 SM 和 4×4 矩阵，放大到真实百亿大模型和 72 卡机柜是什么概念？',
      en: 'How does our single 4×4 tile on 1 SM scale up to a real 70B LLM running on H100, B200, or a 72-GPU Rubin rack?',
    },
    gist: {
      zh: '一整颗 flagship GPU 就是把刚才的 SM 复制 132–224 份并行跑；单卡显存和带宽不够装大模型时，用 NVLink 把 72 颗 GPU 织成一台逻辑巨卡（NVL72）。',
      en: 'A flagship GPU replicates our SM 132–224 times in parallel. When a frontier model outgrows one card, NVLink weaves 72 GPUs into one coherent rack-scale domain (NVL72).',
    },
    look: {
      zh: '看下方三代旗舰的 Die 与 SM 阵列缩略图，以及「70B 模型 Decode 理论极限速度」实时换算：HBM 带宽从 3.35 → 8 → 22 TB/s，单卡吐字上限直接翻了 6.5 倍！',
      en: 'Compare the die/SM layouts below and the live 70B LLM Decode speed ceiling: scaling HBM bandwidth from 3.35 → 8 → 22 TB/s multiplies single-GPU decode ceiling by 6.5×!',
    },
    lookTarget: 'scale-compare',
    think: {
      zh: 'B200 和 Rubin 明明是两块硅片（Dual-Die）拼在一起，为什么写代码时看起来像一块单卡？为什么 Rubin 拼命把 HBM4 拉到 22 TB/s？',
      en: 'B200 and Rubin are physically two silicon dies—why does software see one GPU, and why did Rubin push HBM4 to 22 TB/s?',
    },
    answer: {
      zh: '单块硅片已经顶到光刻机 858 mm² 的物理光罩极限，只能把两块 Die 通过 10 TB/s 超高速 NV-HBI 桥接成缓存一致的统一单卡，让软件无感知。而大模型推理已进入长思维链（Reasoning）时代，Decode 吞吐死磕 HBM 带宽，所以 Rubin 用 HBM4 把单卡带宽直接推到 22 TB/s、NVLink 6 推到 3.6 TB/s。',
      en: 'A single die hits the ~858 mm² reticle limit, so NVIDIA bridges two dies with a 10 TB/s coherent NV-HBI link—fast enough that CUDA sees one GPU. And because reasoning-era Decode is dominated by HBM bandwidth, Rubin pushes HBM4 to ~22 TB/s and NVLink 6 to 3.6 TB/s.',
    },
    anchors: {
      h100: { metric: '1 Die · 132 SM · NVLink 4', detail: { zh: '900 GB/s 卡间互联 · 8 卡 HGX/DGX 机箱', en: '900 GB/s per GPU · 8-GPU HGX/DGX server' } },
      b200: { metric: '2 Die · 148 SM · NVLink 5', detail: { zh: '10 TB/s NV-HBI + 1.8 TB/s NVLink · 72 卡 NVL72 (130 TB/s)', en: '10 TB/s NV-HBI + 1.8 TB/s NVLink · 72-GPU NVL72 (130 TB/s)' } },
      rubin: { metric: '2 Die · 224 SM · NVLink 6*', detail: { zh: '官方披露 3.6 TB/s NVLink 6 · VR200 NVL72 域 260 TB/s', en: 'Disclosed 3.6 TB/s NVLink 6 · VR200 NVL72 260 TB/s domain' } },
    },
  },
];
