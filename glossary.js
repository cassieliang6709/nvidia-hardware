// Plain-language glossary for labels drawn in the four diagrams.
// Each entry is shown under a diagram only when `match` hits that diagram's visible text.
// `layers` limits an entry to some plates (system, cpu, gpu, core); omit it to allow all.
window.NV_GLOSSARY = [
  // ---------- System ----------
  {
    match: /HGX|DGX/,
    term: 'HGX / DGX',
    zh: 'HGX 是 NVIDIA 卖给服务器厂商的 8 卡 GPU 底板；DGX 是 NVIDIA 自己装好的整台服务器，里面用的就是 HGX 底板。',
    en: 'HGX is the 8-GPU baseboard NVIDIA sells to server makers; DGX is NVIDIA\'s own complete server built around that board.'
  },
  {
    match: /NVL72/,
    term: 'NVL72',
    zh: '一个机柜里 72 块 GPU 用 NVLink 连成一个整体，任意两块之间都能高速直通，软件上像一台超大 GPU。',
    en: '72 GPUs in one rack joined by NVLink into a single domain; any two GPUs talk at full speed, so software sees one very large GPU.'
  },
  {
    match: /托盘|tray/i,
    term: '计算托盘 / 交换托盘',
    termEn: 'Compute / Switch Tray',
    zh: '机柜里一层层抽屉式的板子。计算托盘装 CPU 和 GPU，交换托盘装 NVSwitch 芯片，负责把所有 GPU 连起来。',
    en: 'Drawer-like boards stacked in the rack. Compute trays hold CPUs and GPUs; switch trays hold NVSwitch chips that wire all GPUs together.'
  },
  {
    match: /NVLink(?!-C2C)/,
    term: 'NVLink',
    zh: 'NVIDIA 自家的 GPU 之间直连通道，比 PCIe 快一个数量级。后面的数字是代际，例如 NVLink 5 每块 GPU 1.8 TB/s。',
    en: 'NVIDIA\'s direct GPU-to-GPU link, roughly 10× faster than PCIe. The number is the generation; NVLink 5 gives each GPU 1.8 TB/s.'
  },
  {
    match: /NVSwitch/,
    term: 'NVSwitch',
    zh: '专门转发 NVLink 流量的交换芯片。有了它，8 块或 72 块 GPU 都能两两全速互通，不用绕路。',
    en: 'A switch chip for NVLink traffic. With it, every GPU in an 8- or 72-GPU domain can reach every other GPU at full speed.'
  },
  {
    match: /混合立方体|hybrid cube/i,
    term: '混合立方体',
    termEn: 'Hybrid Cube Mesh',
    zh: 'DGX-1（V100）的连法：8 块 GPU 没有交换芯片，每块只和几块邻居直连，跨远一点的 GPU 要多跳一次。',
    en: 'DGX-1 (V100) wiring: no switch chip, each of the 8 GPUs links only to a few neighbours, so distant pairs need an extra hop.'
  },
  {
    match: /NVLink-C2C/,
    term: 'NVLink-C2C',
    zh: 'Chip-to-Chip，芯片对芯片的直连。把 Grace/Vera CPU 和 GPU 连在一起，900 GB/s，而且双方能直接读写对方的内存。',
    en: 'Chip-to-chip link joining a Grace/Vera CPU to its GPUs at 900 GB/s, with each side able to read and write the other\'s memory directly.'
  },
  {
    match: /Superchip/,
    term: 'Superchip',
    zh: '一块 CPU 加一到两块 GPU 装在同一块板上，用 NVLink-C2C 相连，例如 GH200、GB200。',
    en: 'One CPU plus one or two GPUs on the same board, joined by NVLink-C2C, e.g. GH200 or GB200.'
  },
  {
    match: /Host|主机侧/,
    term: 'Host / Device',
    zh: 'CUDA 里的叫法：Host 指 CPU 和它的内存，Device 指 GPU 和它的显存。程序在 Host 上发命令，在 Device 上算。',
    en: 'CUDA terms: Host is the CPU and its memory, Device is the GPU and its memory. The host issues work; the device runs it.'
  },
  {
    match: /PCIe/,
    term: 'PCIe',
    zh: '电脑里的通用插槽总线，显卡、网卡、硬盘都走它。代数越高越快，PCIe 5 ×16 单向约 64 GB/s，远低于 NVLink。',
    en: 'The general-purpose expansion bus used by GPUs, NICs and SSDs. Each generation doubles speed; PCIe 5 ×16 is ~64 GB/s each way, far below NVLink.'
  },
  {
    match: /UPI|Infinity|\bIF\b/,
    term: 'UPI / Infinity Fabric',
    zh: '双路服务器里两颗 CPU 之间的连线。UPI 是 Intel 的，Infinity Fabric（IF）是 AMD 的。',
    en: 'The link between the two CPUs in a dual-socket server: UPI on Intel, Infinity Fabric (IF) on AMD.'
  },
  {
    match: /(?<!LP)DDR[45]/,
    term: 'DDR4 / DDR5',
    zh: '插在主板上的普通内存条，是 CPU 的主存。DDR5 比 DDR4 带宽更高。',
    en: 'Standard socketed memory sticks used as CPU main memory. DDR5 has more bandwidth than DDR4.'
  },
  {
    match: /LPDDR5X/,
    term: 'LPDDR5X',
    zh: '低功耗内存，直接焊在 CPU 旁边，不能换条。Grace/Vera 用它，省电且带宽高。',
    en: 'Low-power memory soldered next to the CPU instead of socketed. Grace and Vera use it for high bandwidth at low power.'
  },
  {
    match: /Grace|Vera/,
    term: 'Grace / Vera',
    zh: 'NVIDIA 自己设计的 Arm 服务器 CPU。Grace 配 Hopper/Blackwell，Vera 是下一代，配 Rubin。',
    en: 'NVIDIA\'s own Arm server CPUs. Grace pairs with Hopper/Blackwell; Vera is the next generation, paired with Rubin.'
  },
  {
    match: /Xeon|EPYC|x86/,
    term: 'x86（Xeon / EPYC）',
    termEn: 'x86 (Xeon / EPYC)',
    zh: '传统服务器 CPU 的指令集。Xeon 是 Intel 的，EPYC 是 AMD 的。它们和 GPU 之间只能走 PCIe。',
    en: 'The instruction set of traditional server CPUs: Intel Xeon and AMD EPYC. They reach the GPU only over PCIe.'
  },
  {
    match: /\bArm\b/,
    term: 'Arm',
    zh: '另一种 CPU 指令集，手机芯片都用它。功耗低，NVIDIA 的 Grace/Vera 就是 Arm 架构。',
    en: 'A CPU instruction set known from phones; power-efficient. NVIDIA\'s Grace and Vera are Arm CPUs.'
  },

  // ---------- CPU ----------
  {
    match: /寄存器|Register/,
    layers: ['cpu'],
    term: '寄存器',
    termEn: 'Registers',
    zh: 'CPU 核里最快、最小的存储，正在计算的数就放在这里。',
    en: 'The fastest, smallest storage inside a CPU core, holding the values being computed right now.'
  },
  {
    match: /L1|L2|L3/,
    layers: ['cpu'],
    term: 'L1 / L2 / L3 缓存',
    termEn: 'L1 / L2 / L3 Cache',
    zh: 'CPU 里的几级小而快的存储，用来存刚用过的数据。L1 最快最小，L3 最大，通常所有核共享。',
    en: 'Small fast memories inside the CPU that keep recently used data. L1 is fastest and smallest; L3 is largest and usually shared by all cores.'
  },
  {
    match: /控制器|Controller/,
    term: '内存控制器',
    termEn: 'Memory Controller',
    zh: 'CPU 里负责和内存条打交道的电路，决定主存能跑多快。',
    en: 'The circuit in the CPU that talks to the memory chips and sets how fast main memory can run.'
  },
  {
    match: /DMA/,
    term: 'DMA',
    zh: 'Direct Memory Access，直接内存访问。数据在主存和显存之间搬运时由专门硬件完成，不占用 CPU。x86 机器上要程序显式发起拷贝。',
    en: 'Direct Memory Access: dedicated hardware copies data between host and GPU memory without the CPU. On x86 systems the program must request each copy.'
  },
  {
    match: /统一内存|统一地址|Unified/i,
    term: '统一内存',
    termEn: 'Unified Memory',
    zh: 'CPU 和 GPU 看到同一套内存地址，同一个指针两边都能用，不用手动来回拷贝。',
    en: 'CPU and GPU share one address space, so the same pointer works on both sides without manual copies.'
  },
  {
    match: /缓存一致|coheren/i,
    term: '缓存一致',
    termEn: 'Cache Coherence',
    zh: '一边改了数据，另一边缓存里的旧副本会被硬件自动更新或作废，不会读到过期的值。',
    en: 'When one side writes data, hardware updates or invalidates stale copies in the other side\'s cache, so nobody reads an outdated value.'
  },

  {
    match: /内存通道|通道|channel/i,
    layers: ['cpu'],
    term: '内存通道',
    termEn: 'Memory Channel',
    zh: 'CPU 和内存之间的一组独立数据线。通道越多，能同时读写的内存条越多，总带宽越高。',
    en: 'An independent data path between CPU and memory. More channels let more memory sticks work in parallel, raising total bandwidth.'
  },
  {
    match: /根复合体|Root Complex/i,
    term: 'PCIe 根复合体',
    termEn: 'PCIe Root Complex',
    zh: 'CPU 里 PCIe 总线的起点，显卡、网卡都挂在它下面，CPU 通过它和这些设备通信。',
    en: 'The starting point of the PCIe tree inside the CPU; GPUs and NICs hang off it, and the CPU reaches them through it.'
  },
  {
    match: /Pinned/,
    term: 'Pinned Memory',
    zh: '锁页内存。操作系统保证这块主存不会被换到硬盘，DMA 才能直接从里面搬数据到显存，拷贝更快。',
    en: 'Page-locked host memory the OS will never swap out, so DMA can copy from it straight to the GPU, which makes transfers faster.'
  },
  {
    match: /KV Cache/,
    term: 'KV Cache',
    zh: '大模型推理时，把前面每个 token 算过的 Key 和 Value 存起来，生成下一个字时直接复用。上下文越长占用越大，显存放不下时会挪到 CPU 内存。',
    en: 'During LLM inference, the Keys and Values of earlier tokens are stored and reused for the next token. It grows with context length and can spill to CPU memory.'
  },
  // ---------- GPU ----------
  {
    match: /\bDie\b/,
    term: 'Die',
    zh: '一整块硅片，也就是一颗芯片的计算核心。Blackwell 把两块 Die 封装在一起，当作一块 GPU 用。',
    en: 'One piece of silicon, the compute heart of a chip. Blackwell packages two dies together and presents them as one GPU.'
  },
  {
    match: /NV-HBI/,
    term: 'NV-HBI',
    zh: 'NV High-Bandwidth Interface，Blackwell 两块 Die 之间的连线，10 TB/s，快到软件感觉不到是两块。',
    en: 'NV High-Bandwidth Interface: the 10 TB/s link between Blackwell\'s two dies, fast enough that software sees a single GPU.'
  },
  {
    match: /\bSM\b/,
    term: 'SM',
    zh: 'Streaming Multiprocessor，流多处理器。GPU 的基本计算单元，一块 GPU 有一百多个 SM，每个 SM 里有 CUDA Core、Tensor Core 和自己的高速存储。',
    en: 'Streaming Multiprocessor, the GPU\'s basic compute block. A GPU has 100+ SMs, each with CUDA Cores, Tensor Cores and its own fast memory.'
  },
  {
    match: /L2/,
    layers: ['gpu', 'core'],
    term: 'L2 Cache',
    zh: '所有 SM 共享的缓存，夹在 SM 和显存之间。命中 L2 就不用去更慢的 HBM 取数据。',
    en: 'A cache shared by all SMs, sitting between them and DRAM. A hit in L2 avoids a slower trip to HBM.'
  },
  {
    match: /HBM/,
    term: 'HBM',
    zh: 'High Bandwidth Memory，高带宽显存。把多层内存芯片叠起来，贴在 GPU 旁边同一封装里，带宽是 GDDR 的几倍。后缀 2、2e、3、3e、4 是代际。',
    en: 'High Bandwidth Memory: stacked DRAM placed beside the GPU in the same package, several times the bandwidth of GDDR. 2, 2e, 3, 3e, 4 are generations.'
  },
  {
    match: /GDDR/,
    term: 'GDDR',
    zh: '显卡常用的显存，一颗颗焊在 GPU 周围的电路板上。比 HBM 便宜，带宽低一些。',
    en: 'Graphics memory chips soldered around the GPU on the board. Cheaper than HBM, with less bandwidth.'
  },
  {
    match: /ECC/,
    term: 'ECC',
    zh: 'Error-Correcting Code，纠错码。显存出现个别位翻转时能自动修正，数据中心长时间运行需要它。',
    en: 'Error-Correcting Code: fixes occasional flipped bits in memory, needed for long-running datacenter jobs.'
  },
  {
    match: /[TG]B\/s/,
    term: 'TB/s · GB/s',
    zh: '带宽单位，每秒能搬多少数据。1 TB/s 约等于 1000 GB/s。',
    en: 'Bandwidth: how much data moves per second. 1 TB/s is about 1000 GB/s.'
  },
  {
    match: /CUDA/,
    layers: ['gpu', 'core'],
    term: 'CUDA Core',
    zh: '做普通加减乘的计算单元，一次处理一个数。图形、逻辑判断这类一般计算都靠它。',
    en: 'The unit for ordinary add and multiply, one value at a time. It runs general-purpose work such as graphics and control logic.'
  },
  {
    match: /Tensor(?!\s*Memory)/,
    layers: ['gpu', 'core'],
    term: 'Tensor Core',
    zh: '专门做矩阵乘法的单元，一条指令算一整块小矩阵。大模型训练和推理的算力主要来自它。',
    en: 'A unit built for matrix multiply: one instruction computes a whole tile. Most AI training and inference throughput comes from it.'
  },
  {
    match: /Transformer Engine/,
    term: 'Transformer Engine',
    zh: 'Hopper 开始有的软硬件组合，按每层数值大小自动在 FP8 和 FP16 之间切换，在不明显掉精度的前提下提速。',
    en: 'Hardware plus software since Hopper that switches each layer between FP8 and FP16 based on its value range, gaining speed with little accuracy loss.'
  },
  {
    match: /FP8/,
    term: 'FP8',
    zh: '8 位浮点数。每个数只占 1 字节，比 FP16 省一半显存和带宽，电路更小，同一块芯片能塞下约 2 倍乘法单元。',
    en: '8-bit floating point: one byte per value, half the memory and bandwidth of FP16, and smaller multiplier circuitry for roughly 2× compute throughput.'
  },
  {
    match: /BF16|bFP16/,
    term: 'BF16',
    zh: '16 位脑浮点数（1 位符号 + 8 位指数 + 7 位尾数），占 2 字节。指数位和 FP32 一样宽，动态范围大，能同时装下极小梯度和离群值。',
    en: '16-bit Brain Float (1 sign + 8 exponent + 7 mantissa), 2 bytes per value. Keeps FP32\'s 8-bit exponent range so both tiny gradients and large outliers fit.'
  },
  {
    match: /INT8/,
    term: 'INT8',
    zh: '8 位整数，占 1 字节，范围 -128 到 127（256 个刻度）。乘法电路比浮点小，同面积算力更高（TOPS），但遇离群值容易把小数值四舍五入成 0。',
    en: '8-bit integer, 1 byte per value (-128 to 127, 256 levels). Smaller multiplier circuits raise throughput (TOPS), but large outliers can round small values to zero.'
  },
  {
    match: /FP4/,
    term: 'FP4 / NVFP4',
    zh: '4 位浮点数（E2M1，仅 16 个离散值）。NVFP4 给每连续 16 个数配 1 个 FP8 缩放因子把离群值隔离在小块内。4090（第 4 代 Tensor Core）缺少原生 4 位乘法与块缩放电路，只能软件反量化省显存；5090 / Blackwell（第 5 代）把这套电路焊进硅片，算力做到 FP8 的 2 倍。',
    en: '4-bit floating point (E2M1, only 16 discrete values). NVFP4 pairs every 16 values with an FP8 block scale to isolate outliers. RTX 4090 (4th-gen Tensor Cores) lacks native FP4 and block-scaling silicon and must software-dequantize (saving VRAM only); RTX 5090 / Blackwell (5th-gen) fuses both in silicon for 2× FP8 throughput.'
  },
  {
    match: /TFLOPS|TOPS|PFLOPS/,
    term: 'TFLOPS / TOPS / PFLOPS',
    zh: '算力单位：TFLOPS 是每秒万亿次浮点运算，TOPS 是每秒万亿次整数运算，1 PFLOPS = 1000 TFLOPS。峰值算力 = 核数 × 单核每周期运算次数 × 时钟频率（一次乘加算 2 次）。',
    en: 'Compute throughput units: TFLOPS (trillion floating-point ops/s), TOPS (trillion integer ops/s), 1 PFLOPS = 1000 TFLOPS. Peak = cores × ops/cycle/core × clock (FMA counts as 2 ops).'
  },
  {
    match: /Decode/,
    term: 'Decode',
    zh: '大模型逐个生成 token 的阶段。每生成一个字都要把整套权重读一遍，速度主要看显存带宽，而不是算力。',
    en: 'The token-by-token generation phase of an LLM. Each token rereads all weights, so speed depends on memory bandwidth more than compute.'
  },

  // ---------- SM core ----------
  {
    match: /FP32/,
    term: 'FP32',
    zh: '32 位浮点数，也叫单精度。CUDA Core 的标准计算格式，精度高但占空间大。',
    en: '32-bit floating point (single precision), the standard format on CUDA Cores: accurate but large.'
  },
  {
    match: /\bW?MMA\b|WGMMA|tcgen05/,
    term: 'WMMA / MMA / WGMMA / tcgen05',
    zh: '各代 Tensor Core 的矩阵乘指令。Volta 的 WMMA 和 Ampere 的 MMA 由一个 warp 共同发出；Hopper 的 WGMMA 由 4 个 warp 一起发出，并且异步执行；Blackwell 的 tcgen05 只需一个线程发出，结果直接写进 TMEM。',
    en: 'Tensor Core matrix instructions by generation. Volta WMMA and Ampere MMA are issued by one warp; Hopper WGMMA by a group of 4 warps, asynchronously; Blackwell tcgen05 is issued by a single thread and writes results into TMEM.'
  },
  {
    match: /Sub-core/,
    term: 'Sub-core',
    zh: '一个 SM 被分成 4 个子核，每个子核有自己的调度器、寄存器和计算单元，可以同时各干各的。',
    en: 'An SM is split into 4 sub-cores, each with its own scheduler, registers and execution units, running independently.'
  },
  {
    match: /Warp/,
    term: 'Warp 调度',
    termEn: 'Warp Scheduler',
    zh: 'GPU 把 32 个线程编成一组，叫 warp，同组线程执行同一条指令。调度器每个周期挑一个准备好的 warp 发出指令。',
    en: 'GPUs group 32 threads into a warp that runs the same instruction. Each cycle the scheduler issues an instruction from a warp that is ready.'
  },
  {
    match: /\bRF\b|Register File/,
    term: 'RF',
    zh: 'Register File，寄存器堆。每个线程私有的最快存储，计算时数据都要先进到这里。',
    en: 'Register File: the fastest storage, private to each thread. Operands must be here before most instructions can use them.'
  },
  {
    match: /SFU/,
    term: 'SFU',
    zh: 'Special Function Unit，特殊函数单元。专门算 sin、cos、开方、倒数、指数这类复杂函数。',
    en: 'Special Function Unit: computes complex functions such as sin, cos, square root, reciprocal and exponent.'
  },
  {
    match: /EX2/,
    term: 'EX2',
    zh: 'SFU 的一条指令，算 2 的 x 次方。Softmax 里的 e^x 最终都会换算成 EX2，B300 专门提高了它的吞吐。',
    en: 'An SFU instruction computing 2^x. The e^x in Softmax is lowered to EX2, and B300 raises its throughput for inference.'
  },
  {
    match: /LD\/ST/,
    term: 'LD/ST',
    zh: 'Load/Store，访存单元。负责把数据从显存或缓存读进寄存器（Load），再把结果写回去（Store）。',
    en: 'Load/Store unit: reads data from memory or cache into registers (load) and writes results back (store).'
  },
  {
    match: /SMEM|Shared Memory/,
    term: 'L1 / SMEM',
    zh: 'SM 里的一块高速片上存储，可以按比例分成两部分：L1 缓存由硬件自动管理，Shared Memory 由程序员自己决定放什么，同一线程块里的线程都能读写。',
    en: 'Fast on-chip memory in each SM, split between L1 cache (managed by hardware) and Shared Memory (managed by the programmer, shared by a thread block).'
  },
  {
    match: /TMEM/,
    term: 'TMEM',
    zh: 'Tensor Memory，张量内存。Blackwell 新增，每个 SM 256 KB，专门放 Tensor Core 的累加结果，不再占用寄存器。',
    en: 'Tensor Memory, new in Blackwell: 256 KB per SM that holds Tensor Core accumulators so they no longer occupy registers.'
  },
  {
    match: /TMA/,
    term: 'TMA',
    zh: 'Tensor Memory Accelerator，张量搬运引擎。Hopper 起新增，一条指令就把一整块数据从显存搬进 Shared Memory，线程不用逐个地址去搬。',
    en: 'Tensor Memory Accelerator, from Hopper: one instruction copies a whole tile from global memory into Shared Memory, so threads skip per-address loads.'
  },
  {
    match: /Cluster/,
    term: 'Cluster',
    zh: 'Thread Block Cluster，线程块簇。Hopper 起可以把相邻几个 SM 上的线程块编成一组，协同工作。',
    en: 'Thread Block Cluster, from Hopper: thread blocks on neighbouring SMs are grouped to work together.'
  },
  {
    match: /Dist SMEM|Distributed/,
    term: 'Dist SMEM',
    zh: 'Distributed Shared Memory，分布式共享内存。同一个 Cluster 里的线程块可以直接读写彼此 SM 上的 Shared Memory。',
    en: 'Distributed Shared Memory: thread blocks in the same cluster can read and write each other\'s Shared Memory directly.'
  },
  {
    match: /cp\.async/,
    term: 'cp.async',
    zh: 'Ampere 加入的异步拷贝指令。数据从显存直接进 Shared Memory，不经过寄存器，线程发完指令可以先去算别的。',
    en: 'Async copy instruction added in Ampere: data goes from global memory straight into Shared Memory, skipping registers, while threads keep computing.'
  },
  {
    match: /LDG\s*\/\s*STS/,
    term: 'LDG / STS',
    zh: 'Volta 时代的老办法：先用 LDG 把数据从显存读进寄存器，再用 STS 写进 Shared Memory，要多绕一趟寄存器。',
    en: 'The Volta-era path: LDG loads from global memory into registers, then STS stores into Shared Memory, an extra trip through registers.'
  },
  {
    match: /Global Mem/,
    term: 'Global Memory',
    zh: 'GPU 的显存（HBM 或 GDDR），所有 SM 的所有线程都能访问，容量最大，也最慢。',
    en: 'The GPU\'s DRAM (HBM or GDDR), visible to every thread on every SM; largest and slowest.'
  }
];
