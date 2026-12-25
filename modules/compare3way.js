/* W4 Exclusive: Module E — NVIDIA vs Google TPU vs Huawei Ascend (910B / 910C A3)
 * Official Architecture Figure Slots (auto-wired to NVAtlas.ui.officialFigure when available) +
 * 6-Dimension Matrix + Interactive Workload Selector + 10-Question AI Infra Interview Rapid Check.
 * Zero-build, file:// & HTTP compatible, strict ZH/EN bilingual parity. */
(() => {
  'use strict';

  const MODULE_ID = 'compare';
  const VALID_TABS = new Set(['matrix', 'selector', 'quiz']);
  const VALID_DIMS = new Set(['all', 'compute', 'mem', 'pitfalls', 'interconnect', 'stack', 'fit']);

  const bi = (zh, en) => ({ zh, en });

  const VENDORS = {
    nv: {
      id: 'nv',
      name: bi('NVIDIA GPU', 'NVIDIA GPU'),
      gen: bi('Volta → Blackwell / Rubin', 'Volta → Blackwell / Rubin'),
      tone: 'green'
    },
    tpu: {
      id: 'tpu',
      name: bi('Google TPU', 'Google TPU'),
      gen: bi('v5p · v6e Trillium · v7 Ironwood', 'v5p · v6e Trillium · v7 Ironwood'),
      tone: 'blue'
    },
    ascend: {
      id: 'ascend',
      name: bi('华为昇腾 NPU', 'Huawei Ascend NPU'),
      gen: bi('910B2 (24 AIC / 48 AIV) · 910C A3', '910B2 (24 AIC / 48 AIV) · 910C A3'),
      tone: 'orange'
    }
  };

  /* ==================== OFFICIAL ARCHITECTURE FIGURE SLOTS ==================== */
  const OFFICIAL_FIGURES = [
    {
      vendor: 'nv',
      figId: 'nvidia-sm-arch',
      title: bi('NVIDIA Hopper / Blackwell SM 微架构', 'NVIDIA Hopper / Blackwell SM Architecture'),
      subtitle: bi('100+ 同构 SM · 硬件 L1/L2 + TMA + 256 KB TMEM', '100+ SMs · HW L1/L2 + TMA + 256 KB TMEM'),
      flow: [
        { text: bi('HBM3e / HBM4', 'HBM3e / HBM4') },
        { text: bi('HW L2 Cache', 'HW L2 Cache') },
        { text: bi('L1/SMEM + TMA', 'L1/SMEM + TMA'), hi: 'nv' },
        { text: bi('RF + TMEM 256KB', 'RF + TMEM 256KB'), hi: 'nv' },
        { text: bi('Tensor Core / Warp', 'Tensor Core / Warp'), hi: 'nv' }
      ],
      sourceUrl: bi(
        'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/',
        'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/'
      ),
      sourceLabel: bi('NVIDIA 官方架构白皮书 / Blog ↗', 'NVIDIA Official Architecture Blog ↗')
    },
    {
      vendor: 'tpu',
      figId: 'tpu-tensorcore',
      title: bi('Google TPU TensorCore 与无 Cache VMEM', 'Google TPU TensorCore & Cacheless VMEM'),
      subtitle: bi('1–2 超大核 · 128×128 / 256×256 MXU + SparseCore', '1–2 Giant Cores · 128×128 / 256×256 MXU + SparseCore'),
      flow: [
        { text: bi('HBM2e / HBM3e', 'HBM2e / HBM3e') },
        { text: bi('XLA 静态 DMA', 'XLA Static DMA'), hi: 'tpu' },
        { text: bi('无 Cache VMEM', 'Cacheless VMEM'), hi: 'tpu' },
        { text: bi('VPU SIMD', 'VPU SIMD') },
        { text: bi('MXU 脉动阵列', 'MXU Systolic Array'), hi: 'tpu' }
      ],
      sourceUrl: bi(
        'https://cloud.google.com/tpu/docs/system-architecture-tpu-vm',
        'https://cloud.google.com/tpu/docs/system-architecture-tpu-vm'
      ),
      sourceLabel: bi('Google Cloud TPU 官方架构文档 ↗', 'Google Cloud TPU Architecture Docs ↗')
    },
    {
      vendor: 'ascend',
      figId: 'ascend-davinci',
      title: bi('华为昇腾 Da Vinci（AIC / AIV / UB）', 'Huawei Ascend Da Vinci (AIC / AIV / UB)'),
      subtitle: bi('1:2 分离核 · 192 KB UB 双缓冲（94 KB×2）+ 三段流水', '1:2 Split Core · 192 KB UB (94 KB×2 DB) + 3-Stage Pipe'),
      flow: [
        { text: bi('GM (HBM) / L2', 'GM (HBM) / L2') },
        { text: bi('MTE2 CopyIn', 'MTE2 CopyIn'), hi: 'ascend' },
        { text: bi('UB 192KB (94×2)', 'UB 192KB (94×2)'), hi: 'ascend' },
        { text: bi('1×AIC + 2×AIV', '1×AIC + 2×AIV'), hi: 'ascend' },
        { text: bi('MTE3 CopyOut', 'MTE3 CopyOut') }
      ],
      sourceUrl: bi(
        'https://www.hiascend.com/software/cann',
        'https://www.hiascend.com/en/software/cann'
      ),
      sourceLabel: bi('华为昇腾 CANN 官方架构文档 ↗', 'Huawei Ascend CANN Docs ↗')
    }
  ];

  /* ==================== SUB-SECTION 1: 6-DIM MATRIX DATA ==================== */
  const DIMENSIONS = [
    {
      id: 'compute',
      num: '01',
      label: bi('计算核哲学', 'Compute Units'),
      title: bi('计算核哲学：同构百核 vs 超大脉动阵列 vs 1:2 矩阵/向量分离', 'Compute Philosophy: 100+ SMs vs Giant Systolic Array vs 1:2 Cube/Vector Split'),
      takeaway: bi(
        '标量 CUDA Core 约 7/8 面积耗在寄存器堆选通搬运；三家都把矩阵循环固化进硬件阵列，提高每字节寄存器读写对应的计算量。',
        'Scalar CUDA cores spend ~7/8 of silicon on register-file muxing; all three vendors lift matmul loops into hardware arrays to multiply compute per register read.'
      ),
      visual: {
        type: 'strip',
        cells: [
          {
            vendor: 'nv',
            title: bi('NVIDIA · 多小核换灵活度', 'NVIDIA · Many Small SMs'),
            pills: [
              { text: '100+ SMs · 4 Sub-core' },
              { text: '32T Warp + TC', tone: 'good' }
            ],
            note: bi('Vector 与 Tensor Core 紧邻，硬件零周期 Warp 切换盖延迟。', 'CUDA/SFU and Tensor Cores sit side by side; HW warp switching hides stalls.')
          },
          {
            vendor: 'tpu',
            title: bi('Google TPU · 超大核换纯算力密度', 'Google TPU · Giant Core Density'),
            pills: [
              { text: 'MXU 128² / 256²', tone: 'good' },
              { text: 'VPU + SparseCore' }
            ],
            note: bi('权重常驻脉动网格，省掉分支预测与 Warp 调度，全靠 XLA 静态排程。', 'Weight-stationary systolic array drops schedulers for pure XLA static scheduling.')
          },
          {
            vendor: 'ascend',
            title: bi('华为昇腾 · 1:2 矩阵/向量分离', 'Huawei Ascend · 1:2 Split Cores'),
            pills: [
              { text: '910B2: 24 AIC / 48 AIV' },
              { text: '910C: 40 AIV/Die', tone: 'warn' }
            ],
            note: bi('Cube（16×16×16）与 Vector 物理拆核 + Scalar 发令，混核需显式核间同步。', 'Separate Cube (16×16×16) & Vector cores + Scalar dispatch; Mix kernels sync explicitly.')
          }
        ]
      },
      jump: { view: 'evolution', params: { gen: 'blackwell' }, label: bi('去六代演进看 SM 变迁 →', 'See SM Evolution →') },
      cols: {
        nv: {
          tag: '100+ SMs · SIMT + TC',
          lead: bi('同构 SM：4 Sub-core + 32 线程 Warp 调度 + Tensor Core MMA', 'Homogeneous SMs: 4 Sub-cores + 32-Thread Warps + Tensor Core MMA'),
          bullets: [
            bi('<strong>多小核换高边界带宽</strong>：上百个 SM 并列，Vector（CUDA Core/SFU）与 Tensor Core 近邻共存，动态控制流灵活。', '<strong>Many small cores, wide V↔M edge</strong>: 100+ SMs co-locate CUDA Core/SFU and Tensor Cores, excelling at irregular control flow.'),
            bi('<strong>硬件 Warp 掩盖延迟</strong>：单 SM 常驻多组 Warp，遇 HBM/L2 未命中零周期切换其他 Warp，代价是调度器与大寄存器堆占硅片面积。', '<strong>Warp switching hides latency</strong>: Resident warps swap in zero cycles on stalls, at the cost of scheduler and register-file area.'),
            bi('<strong>演进方向</strong>：Volta 4×4×4 → Hopper WGMMA → Blackwell tcgen05（2-CTA MMA + 原生 NVFP4）。', '<strong>Trajectory</strong>: Volta 4×4×4 → Hopper WGMMA → Blackwell tcgen05 (2-CTA MMA + native NVFP4).')
          ]
        },
        tpu: {
          tag: '1–2 Giant TensorCores',
          lead: bi('超大脉动阵列 MXU（128×128 / 256×256）+ VPU + SparseCore', 'Giant Systolic MXU (128×128 / 256×256) + VPU + SparseCore'),
          bullets: [
            bi('<strong>Weight-Stationary 脉动阵列</strong>：权重常驻阵列局部寄存器，输入与部分和按节拍流过，寄存器堆 I/O 从 O(x·y) 降到 O(x)。', '<strong>Weight-stationary systolic grid</strong>: Weights stay local while activations & partial sums stream rhythmically, cutting RF I/O from O(x·y) to O(x).'),
            bi('<strong>无 Warp 切换、纯静态排程</strong>：省掉分支预测与 Warp 调度电路，把面积集中给 MAC 阵列；v6e/v7 将 MXU 扩到 256×256。', '<strong>Zero warp switching, static schedule</strong>: Drops branch predictors and warp schedulers for pure MAC density; v6e/v7 expand MXUs to 256×256.'),
            bi('<strong>专用 SparseCore</strong>：独立加速超大 Embedding 查表与 MoE 稀疏路由，不拖累主矩阵核。', '<strong>Dedicated SparseCore</strong>: Accelerates huge embedding lookups and MoE routing off the main matrix pipeline.')
          ]
        },
        ascend: {
          tag: '1 AIC : 2 AIV + Scalar',
          lead: bi('达芬奇分离架构：AI Cube（16×16×16）+ AI Vector + Scalar', 'Da Vinci Split Core: AI Cube (16×16×16) + AI Vector + Scalar'),
          bullets: [
            bi('<strong>物理拆核配比 1:2</strong>：910B2 含 24 AIC / 48 AIV；910C A3 单 Die（Ascend910_9362）含 40 AIV，Cube 专打大矩阵，Vector 专打逐元素与归约。', '<strong>Physical 1:2 split</strong>: 910B2 packs 24 AIC / 48 AIV; 910C A3 single die (Ascend910_9362) has 40 AIV, isolating Cube GEMM from Vector SIMD.'),
            bi('<strong>Scalar 发令瓶颈</strong>：Scalar 负责循环、分支、算地址并向 MTE/V/Cube 队列发指令；循环内逐元素算地址会拖出高 scalar_ratio。', '<strong>Scalar dispatch unit</strong>: Scalar executes loops, branches, and address math; per-element address loops starve Vector/MTE queues.'),
            bi('<strong>混核显式同步</strong>：融合算子（如 AddLoRA __mix__(1,2)）由主机单次下发，AIC 与 AIV 之间需显式核间同步；退化矩阵（m=1/k=1）应回退 AIV。', '<strong>Explicit Mix-Core sync</strong>: Fused __mix__(1,2) kernels launch once from host with explicit AIC↔AIV sync; degenerate shapes (m=1/k=1) belong on AIV.')
          ]
        }
      }
    },
    {
      id: 'mem',
      num: '02',
      label: bi('片上存储与搬运', 'On-Chip Memory'),
      title: bi('片上存储与数据搬运：硬件 Cache + TMA vs 无 Cache VMEM vs 192 KB UB 三段流水', 'On-Chip Memory & Dataflow: HW Cache + TMA vs Cacheless VMEM vs 192 KB UB Pipeline'),
      takeaway: bi(
        '片外 HBM 比片上 SRAM 慢一个数量级；三家差异在于把“数据什么时候进片上”交给硬件 Cache、XLA 编译器还是算子程序员。',
        'Off-chip HBM trails on-chip SRAM by an order of magnitude; the core divergence is who schedules staging: hardware caches, the XLA compiler, or the kernel author.'
      ),
      visual: {
        type: 'memory_pipe'
      },
      jump: { view: 'roofline', params: { vendor: 'nv', chip: 'h100-sxm' }, label: bi('在 Roofline 沙盒看访存墙 →', 'Inspect Memory Wall in Roofline →') },
      cols: {
        nv: {
          tag: 'L1/SMEM 228KB + TMA + TMEM',
          lead: bi('硬件托管 L1/L2 Cache + 显式 Shared Memory + TMA 异步多维搬运', 'HW-Managed L1/L2 + Explicit Shared Memory + TMA Async Multi-Dim DMA'),
          bullets: [
            bi('<strong>混合托管策略</strong>：L1 与 SMEM 共享片上池（Hopper/Blackwell 最高 228 KB），跨 SM 有几十 MB 硬件 L2；既能靠硬件隐式命中，也能手写 Tiling 钉住 SMEM。', '<strong>Hybrid implicit + explicit SRAM</strong>: Unified L1/SMEM pool (up to 228 KB) plus shared HW L2 supports both automatic caching and manual tiling.'),
            bi('<strong>TMA 卸下地址算力</strong>：Hopper/Blackwell 硬件 TMA 引擎用单条指令完成多维张量异步搬运与越界补零，不再消耗线程算地址。', '<strong>TMA offloads indexing</strong>: Hardware TMA transfers multidimensional tiles asynchronously with boundary padding via a single descriptor.'),
            bi('<strong>Blackwell TMEM（256 KB/SM）</strong>：为矩阵累加部分和提供专用片上 SRAM，缓解 Register File 溢出，思路与昇腾 L0C 殊途同归。', '<strong>Blackwell TMEM (256 KB/SM)</strong>: Dedicated accumulator SRAM relieves Register File spills, converging with Ascend L0C.')
          ]
        },
        tpu: {
          tag: 'Cacheless VMEM + XLA DMA',
          lead: bi('彻底取消硬件隐式 Cache，全片 SRAM 暴露为显式软件管理 VMEM', 'Zero Implicit Hardware Cache: All On-Chip SRAM Exposed as Explicit VMEM'),
          bullets: [
            bi('<strong>确定性延迟优先</strong>：去掉 Cache 标签对比与一致性电路，节省硅片面积并消除抖动；读写 HBM 与读写 VMEM 是两套独立指令。', '<strong>Deterministic latency first</strong>: Removing cache tags and coherence frees silicon and removes jitter; HBM and VMEM use distinct instructions.'),
            bi('<strong>XLA 静态编排双缓冲</strong>：编译器提前算好全部张量形状，用显式异步 DMA 把 HBM 块预取到数十 MB 的 VMEM，与 MXU/VPU 计算重叠。', '<strong>Static XLA DMA overlap</strong>: The compiler pre-schedules async DMA prefetches into tens of MB of VMEM overlapping MXU/VPU compute.'),
            bi('<strong>代价在窄边界与静态形状</strong>：Vector 与 Matrix 间边界比 GPU 少，且运行时动态 shape 会触发昂贵重编译。', '<strong>Tradeoff</strong>: Fewer VPU↔MXU ports than 100+ SMs, and dynamic shapes trigger costly XLA recompilation.')
          ]
        },
        ascend: {
          tag: 'UB 192KB · 94KB×2 DB',
          lead: bi('达芬奇分级 SRAM（L1/L0A/B/C + UB 192 KB）+ CopyIn→Compute→CopyOut 三段搬运', 'Da Vinci Tiered SRAM (L1/L0A/B/C + 192 KB UB) + 3-Stage CopyIn→Compute→CopyOut'),
          bullets: [
            bi('<strong>GM → HW L2 → UB 显式三段式</strong>：核只能算 UB 里的数（910B 另有 192 MB 硬件 L2 自动缓冲广播权重），Ascend C 用 TQue 显式管理 MTE2 搬入、计算、MTE3 写出。', '<strong>Explicit 3-stage pipeline</strong>: Cores only compute on UB data (backed by 192 MB HW L2 on 910B); Ascend C explicitly queues MTE2 in, Compute, and MTE3 out.'),
            bi('<strong>UB 192 KB 紧约束与双缓冲</strong>：每 AIV 核独占 192 KB（代码留余量约 188 KB）；装得下走单块路径，装不下开双缓冲切成约 <strong>94 KB × 2</strong>，每轮乒乓对调隐藏 MTE 延迟。', '<strong>Tight 192 KB UB & double buffer</strong>: 188 KB usable per AIV; small shapes take single-tile path, larger shapes split into ~<strong>94 KB × 2</strong> ping-pong buffers to hide MTE latency.'),
            bi('<strong>Matrix 侧专用队列</strong>：AIC 走 GM → L1 → L0A/L0B → Cube → L0C 累加器，再经 Fixpipe 写回 GM。', '<strong>Dedicated Matrix hierarchy</strong>: AIC streams GM → L1 → L0A/L0B → Cube → L0C accumulator → Fixpipe writeback.')
          ]
        }
      }
    },
    {
      id: 'pitfalls',
      num: '03',
      label: bi('真机调优踩坑', 'Real-HW Pitfalls'),
      title: bi('真机调优踩坑实录：纸面规格 vs 实机 Profiling 落差', 'Real-Hardware Tuning Pitfalls: Spec Sheet vs Measured Profiling'),
      takeaway: bi(
        '优化的敌人往往不是算力不够，而是缓存行伪共享、粗粒度全局同步气泡、Bank Conflict 和被营销数字掩盖的带宽墙。',
        'Performance rarely dies from raw FLOPs; it dies from cache-line false sharing, coarse global barriers, bank conflicts, and spec-sheet illusions.'
      ),
      visual: {
        type: 'strip',
        cells: [
          {
            vendor: 'nv',
            title: bi('NVIDIA · 2:4 稀疏口径与 Bank 冲突', 'NVIDIA · 2:4 Spec Myth & Bank Conflict'),
            pills: [
              { text: '990 vs 1,979* Sparse', tone: 'warn' },
              { text: 'tile[32][33] Swizzle', tone: 'good' }
            ],
            note: bi('AI=100 时开 2:4 稀疏仅 0% 提速；SMEM 32-Bank 冲突与寄存器挤占压低 Occupancy。', 'At AI=100, 2:4 sparsity yields 0% gain; watch 32-bank SMEM conflicts & reg pressure.')
          },
          {
            vendor: 'tpu',
            title: bi('Google TPU · MXU Padding 断崖', 'Google TPU · MXU Padding Cliff'),
            pills: [
              { text: 'dim 140 → pad 256', tone: 'warn' },
              { text: '45.3% lanes idle', tone: 'warn' }
            ],
            note: bi('非 128/256 倍数利用率暴跌；动态 shape 触发 XLA 重编译抖动需固定桶。', 'Non-128/256 multiples waste lanes; dynamic shapes stall on XLA recompile without buckets.')
          },
          {
            vendor: 'ascend',
            title: bi('华为昇腾 910B / 910C A3 实测三连坑', 'Ascend 910B / 910C A3 Measured Pitfalls'),
            pills: [
              { text: '48c 12.62µs → 12c 3.08µs', tone: 'good' },
              { text: '910C 232–248 TFLOPS', tone: 'warn' }
            ],
            note: bi('32B 伪共享须保 ≥8 行/核；去 PIPE_ALL 改 SetFlag/WaitFlag（0.499→0.466 ms）。', 'Enforce ≥8 rows/core (32B line); drop PIPE_ALL for SetFlag/WaitFlag (0.499→0.466 ms).')
          }
        ]
      },
      jump: { view: 'roofline', params: { vendor: 'ascend', chip: 'ascend-910c' }, label: bi('在 Roofline 看 910C 实测上限 →', 'See 910C Measured Roofline →') },
      cols: {
        nv: {
          tag: 'Bank · Warp · 2:4 Myth',
          lead: bi('SMEM 32-Bank 冲突、Warp 分化、寄存器挤占与 2:4 稀疏口径陷阱', '32-Bank SMEM Conflicts, Warp Divergence, Register Pressure & 2:4 Sparsity Trap'),
          bullets: [
            bi('<strong>32-Bank Conflict</strong>：同一 Warp 32 线程访问同一 SMEM Bank 不同地址会退化串行，常用 tile[32][33] padding 或 XOR swizzle 消除。', '<strong>32-Bank conflict</strong>: Threads hitting different addresses in the same SMEM bank serialize; fixed via tile[32][33] padding or XOR swizzle.'),
            bi('<strong>Occupancy vs Register 权衡</strong>：每个线程寄存器用太满会压低活跃 Warp 数，导致 HBM 延迟盖不住；同时需规避波量化（Wave Quantization）。', '<strong>Occupancy vs register pressure</strong>: Excessive registers per thread cut active warps and expose HBM latency; pad tiles to avoid wave quantization.'),
            bi('<strong>2:4 稀疏规格表陷阱</strong>：标称 *with sparsity（如 H100 1,979 TFLOPS）把跳过的一半 0 计入吞吐，物理乘法器未翻倍；Memory-Bound 算子（AI < 295）提速为 0%。', '<strong>2:4 sparsity spec trap</strong>: *with sparsity doubles headline TFLOPS by counting skipped zeros; memory-bound ops (AI < 295) gain 0%.')
          ]
        },
        tpu: {
          tag: '128×128 Pad · XLA Recompile',
          lead: bi('MXU 128×128 / 256×256 Padding 浪费、XLA 重编译抖动与 DMA 切块不均', 'MXU 128×128 / 256×256 Padding Waste, XLA Recompile Jitter & Uneven DMA Tiling'),
          bullets: [
            bi('<strong>非 128 倍数维度利用率暴跌</strong>：特征维若为 140（超出 128 一点），MXU 必须补齐到 256，近一半脉动阵列单元空转。', '<strong>Padding cliff off 128 multiples</strong>: A dim of 140 pads up to 256 on a 128×128 MXU, leaving nearly half the systolic lanes idle.'),
            bi('<strong>XLA 静态图重编译抖动</strong>：变长 prompt / 动态 batch 导致频繁触发新 shape 编译，工程上必须做 bucket padding（固定桶尺寸）。', '<strong>XLA recompilation stalls</strong>: Variable sequence lengths or batch sizes trigger re-compiles; production stacks enforce fixed shape buckets.'),
            bi('<strong>VPU ↔ MXU 窄边界与 DMA 失衡</strong>：碎片化逐元素算子无法融合时会反复回写 HBM；Pallas 手写核需对齐 (8, 128) sublane/lane 块布局。', '<strong>VPU↔MXU boundary & DMA balance</strong>: Unfused elementwise ops spill to HBM; Pallas kernels must align to (8, 128) sublane/lane tiles.')
          ]
        },
        ascend: {
          tag: '910B / 910C A3 Measured',
          lead: bi('32B 缓存行伪共享、去 PIPE_ALL 粗栅栏与 910C 单 Die 实测 232–248 TFLOPS', '32B Cache-Line False Sharing, Removing PIPE_ALL & 910C Measured 232–248 TFLOPS'),
          bullets: [
            bi('<strong>32B 缓存行伪共享（48 核慢 4 倍）</strong>：8 个 fp32 挤同一条 32B 缓存行；910B2 上每核不足 8 行时多核抢同一行被迫串行，核数 48 → 12 后耗时 <strong>12.62 → 3.08 µs</strong>（须保每核 8 行对齐 + 512B GM 对齐）。', '<strong>32B false sharing (48 cores 4× slower)</strong>: 8 fp32 values share one 32B cache line; under 8 rows/core, 48 cores serialized at <strong>12.62 µs</strong> vs 12 cores at <strong>3.08 µs</strong> (enforce 8-row & 512B alignment).'),
            bi('<strong>去掉粗暴 PIPE_ALL 全局栅栏</strong>：910C A3 调制核 h3_mod_v2 把 4 次 PipeBarrier<PIPE_ALL>() 改为定向 PIPE_V + SetFlag/WaitFlag（HardEvent::V_S/S_V），保住 depth-2 双缓冲重叠（<strong>0.4997 → 0.466 ms</strong>，msprof op 463.8 µs，vec=94.7%）；且禁用盲目 Rsqrt（多 3 道屏障反慢 2–7%）。', '<strong>Drop coarse PIPE_ALL flushes</strong>: Replacing 4× PipeBarrier<PIPE_ALL>() with PIPE_V + SetFlag/WaitFlag (V_S/S_V) preserved depth-2 UB overlap (<strong>0.4997 → 0.466 ms</strong>, msprof 463.8 µs, vec 94.7%); Rsqrt added 3 barriers and ran 2–7% slower.'),
            bi('<strong>910C A3 单 Die 真机 Roofline 与 Profiling 坑</strong>：实测单 Die BF16 GEMM 峰值 <strong>232–248 TFLOPS</strong>（非 270–390 估算值），矢量核 h3_gate 有效带宽 <strong>~1.27 TB/s</strong>；须用 msprof op 测纯设备耗时（排除 CPU 同步 ~10 µs 底噪与 aclrtMalloc/Free 30–35 µs）；裸 ctypes 启动前须排空 torch_npu 异步队列。', '<strong>910C A3 measured Roofline & profiling</strong>: Single-die BF16 GEMM peaks at <strong>232–248 TFLOPS</strong> (vs 270–390 nominal), vector h3_gate hits <strong>~1.27 TB/s</strong>; trust msprof op over CPU timers (~10 µs sync + 30–35 µs malloc noise), and drain torch_npu async queues before raw ctypes launches.')
          ],
          provenance: bi(
            '实测口径：910B2 算子黑客松实测 + MiniMax-H3-Image 双 Die Ascend910_9362（CANN 9.2.1）单 Die Roofline 与 msprof op 留证。',
            'Provenance: Measured on Ascend 910B2 kernel benchmarks & dual-die Ascend910_9362 (CANN 9.2.1) single-die Roofline + msprof op.'
          )
        }
      }
    },
    {
      id: 'interconnect',
      num: '04',
      label: bi('Scale-Up 互联', 'Interconnect'),
      title: bi('Scale-Up 与 Scale-Out 互联：电交换域 vs 光路 Torus vs 超节点统一总线', 'Scale-Up & Scale-Out: Switched Copper vs Optical Torus vs SuperPoD UnifiedBus'),
      takeaway: bi(
        '单卡 HBM 带宽每代只涨 1.5–2×，真正决定万亿 MoE 模型上限的是 Scale-Up 域大小——出机柜 Scale-Out 带宽会骤降约 8×。',
        'Per-chip HBM bandwidth grows only 1.5–2× per gen; Scale-Up domain size sets the MoE parameter ceiling because crossing racks hits an ~8× bandwidth cliff.'
      ),
      visual: {
        type: 'strip',
        cells: [
          {
            vendor: 'nv',
            title: bi('NVIDIA · NVLink + NVSwitch', 'NVIDIA · NVLink + NVSwitch'),
            pills: [
              { text: '8 → 72 → 576 GPUs', tone: 'good' },
              { text: '130 TB/s NVL72' }
            ],
            note: bi('域内任意两卡 2 跳全带宽；封装内 10 TB/s NV-HBI；跨柜 IB/Spectrum-X 慢 ~8×。', '2-hop full mesh inside rack; 10 TB/s NV-HBI die bridge; cross-rack IB/Eth ~8× slower.')
          },
          {
            vendor: 'tpu',
            title: bi('Google TPU · ICI 3D Torus + OCS', 'Google TPU · ICI 3D Torus + OCS'),
            pills: [
              { text: '≤ 9,216 Chips / Pod', tone: 'good' },
              { text: 'Optical MEMS OCS' }
            ],
            note: bi('芯片直连绕过 Host CPU，OCS 光镜动态绕开坏切片；跨 Pod 走 DCN Multi-Slice。', 'Host-bypassing ICI torus + MEMS optical fault bypass; DCN links multi-slice pods.')
          },
          {
            vendor: 'ascend',
            title: bi('华为昇腾 · HCCS → 灵衢 384 超节点', 'Ascend · HCCS → UnifiedBus 384'),
            pills: [
              { text: '8 → 384 NPU SuperPoD', tone: 'good' },
              { text: 'UnifiedBus + RoCE' }
            ],
            note: bi('Atlas A3（CloudMatrix 384）突破 8 卡瓶颈，双 Die SIO 桥接，跨超节点 RoCE。', 'Atlas A3 (CloudMatrix 384) breaks 8-card limit; dual-die SIO bridge + RoCE out.')
          }
        ]
      },
      jump: { view: 'scaleup', params: { dom: 'nvl72' }, label: bi('在 Scale-Up 视图模拟 EP/PP →', 'Simulate EP/PP in Scale-Up →') },
      cols: {
        nv: {
          tag: 'NVLink 4/5/6 · 8 → 72 → 576',
          lead: bi('NVLink + NVSwitch 全电交换域（8 → 72 → 576）+ InfiniBand / Spectrum-X', 'NVLink + NVSwitch All-Electric Domains (8 → 72 → 576) + IB / Spectrum-X'),
          bullets: [
            bi('<strong>任意两卡两跳全带宽</strong>：GB200/GB300 NVL72 用 18 计算托盘 + 9 交换托盘 + 5,000+ 铜缆背板，提供 130 TB/s 域内对分带宽，天然契合 MoE All-to-All。', '<strong>2-hop full mesh inside rack</strong>: GB200/GB300 NVL72 pairs 18 compute + 9 switch trays over a 5,000+ coax backplane for 130 TB/s bisection, ideal for MoE All-to-All.'),
            bi('<strong>封装内 10 TB/s NV-HBI</strong>：Blackwell 双 Die 通过 CoWoS-L + NV-HBI 粘合成单一逻辑 GPU，Vera Rubin 路线进一步把 NVLink 6 推到 3.6 TB/s/GPU 并迈向 NVL576。', '<strong>10 TB/s NV-HBI die bridge</strong>: Blackwell fuses dual dies on CoWoS-L; Vera Rubin pushes NVLink 6 to 3.6 TB/s/GPU toward NVL576.'),
            bi('<strong>Scale-Out 跨机柜</strong>：出机柜走 InfiniBand / Spectrum-X 以太网（每卡 NIC 带宽约比 NVLink 慢 8×），跨机柜通常切 Pipeline Parallelism。', '<strong>Cross-rack Scale-Out</strong>: InfiniBand / Spectrum-X drops bandwidth ~8× vs NVLink, pushing cross-rack splits to Pipeline Parallelism.')
          ]
        },
        tpu: {
          tag: 'ICI 3D Torus + Optical OCS',
          lead: bi('ICI 2D/3D Torus 直连 + OCS 光电路交换机（绕过 Host CPU）+ DCN Multi-Slice', 'Direct ICI 2D/3D Torus + Optical Circuit Switches (OCS) + DCN Multi-Slice'),
          bullets: [
            bi('<strong>芯片直连免电交换机</strong>：TPU 通过片上 ICI 直接连 6 个 3D 邻居，集合通信绕过 Host CPU，单 Pod 规模达 4,096（v4）→ 8,960（v5p）→ 9,216 芯（v7 Ironwood）。', '<strong>Direct neighbor torus without e-switches</strong>: On-chip ICI links 6 3D neighbors bypassing Host CPUs, scaling pods to 9,216 chips (v7 Ironwood).'),
            bi('<strong>OCS MEMS 微镜动态容错</strong>：切片故障时，光交换机旋转微镜在光域直接绕开坏节点、重新闭合 3D 环面，并可按作业动态重塑拓扑形状。', '<strong>Optical OCS fault bypass</strong>: MEMS mirrors optically route around failed cubes to re-close the 3D torus and dynamically reshape slice topologies.'),
            bi('<strong>跨 Pod 走 DCN Multi-Slice</strong>：多个独立 Pod 通过数据中心网络组成超大规模训练作业。', '<strong>Multi-Slice over DCN</strong>: Multiple pods scale out over standard datacenter networking for frontier runs.')
          ]
        },
        ascend: {
          tag: 'HCCS → Atlas A3 384 (UB)',
          lead: bi('HCCS 片间互联 → Atlas 900 A3 超节点（CloudMatrix 384 / 灵衢统一总线）+ RoCE', 'HCCS Inter-Chip → Atlas 900 A3 SuperPoD (CloudMatrix 384 / UnifiedBus) + RoCE'),
          bullets: [
            bi('<strong>突破 8 卡服务器天花板</strong>：910B 经典整机（Atlas 800T A2）为 8 卡 HCCS 互联；910C 走双 Die SIO 互联封装，进一步升级到 <strong>Atlas 900 A3 超节点（384 NPU）</strong>。', '<strong>Breaking the 8-card ceiling</strong>: Atlas 800T A2 used 8-NPU HCCS; 910C adopts dual-die SIO packaging and scales into the <strong>384-NPU Atlas A3 SuperPoD</strong>.'),
            bi('<strong>灵衢（UnifiedBus）对等池化</strong>：统一内存语义与高速光电互联拉平节点内外带宽差，直接支撑百亿到万亿参数 MoE 专家并行与 PD 分离部署。', '<strong>UnifiedBus peer pooling</strong>: Unified memory semantics narrow intra/inter-node bandwidth gaps to support large MoE EP and PD disaggregation.'),
            bi('<strong>Scale-Out 与集合通信调优</strong>：跨超节点走 RoCE 网络；双 Die TP2 实战中开启 HCCL_OP_EXPANSION_MODE=AIV 可将集合通信展开至矢量核执行。', '<strong>Scale-Out & HCCL tuning</strong>: RoCE connects supernodes; setting HCCL_OP_EXPANSION_MODE=AIV offloads collectives onto Vector cores on dual-die TP2.')
          ]
        }
      }
    },
    {
      id: 'stack',
      num: '05',
      label: bi('软件栈与算子', 'Software Stack'),
      title: bi('软件栈与算子开发体验：成熟分层生态 vs 编译器一把梭 vs 显式流水硬核控制', 'Software Stack & Kernel DX: Layered Ecosystem vs Compiler-First vs Explicit Pipeline Control'),
      takeaway: bi(
        'CUDA 的护城河不只是驱动，而是从 Python 框架、Triton DSL 到 PTX/SASS 每一层都有成熟逃生舱；TPU 和昇腾正在用 Pallas 与 Triton-Ascend 补齐中间层。',
        'CUDA’s moat is having mature escape hatches at every layer from Python to PTX/SASS; TPU and Ascend are closing the middle layer with Pallas and Triton-Ascend.'
      ),
      visual: {
        type: 'strip',
        cells: [
          {
            vendor: 'nv',
            title: bi('NVIDIA · 四层渐进逃生舱', 'NVIDIA · 4-Tier Escape Hatches'),
            pills: [
              { text: 'vLLM / SGLang / TRT-LLM' },
              { text: 'Triton / CUTLASS → PTX' }
            ],
            note: bi('PTX 保留跨代 JIT 前向兼容；Day-0 开源框架与 FlashAttention 默认一等公民。', 'PTX enables forward JIT across gens; Day-0 serving & FlashAttention land here first.')
          },
          {
            vendor: 'tpu',
            title: bi('Google TPU · XLA 全图编译主导', 'Google TPU · XLA Compiler-First'),
            pills: [
              { text: 'JAX / PyTorch-XLA' },
              { text: 'XLA HLO → Pallas DSL' }
            ],
            note: bi('XLA + GSPMD 自动做融合与多卡切分；Pallas 负责 SplashAttention 等手写核。', 'XLA + GSPMD automate fusion & sharding; Pallas handles custom VMEM/DMA kernels.')
          },
          {
            vendor: 'ascend',
            title: bi('华为昇腾 · Triton 桥接 + Ascend C', 'Ascend · Triton Bridge + Ascend C'),
            pills: [
              { text: 'vLLM-Ascend / MindSpore' },
              { text: 'Triton-Ascend → Ascend C' }
            ],
            note: bi('TPipe/TQue 显式编排三流水；热点内存受限核下沉 Ascend C 吃满最后带宽。', 'Explicit TPipe/TQue staging; drop hot memory-bound ops to Ascend C for final BW.')
          }
        ]
      },
      jump: { view: 'precision', params: { fmt: 'nvfp4' }, label: bi('去精度沙盒看量化底层 →', 'Inspect Quantization Formats →') },
      cols: {
        nv: {
          tag: 'CUDA / Triton / CUTLASS',
          lead: bi('CUDA / PTX / CUTLASS / Triton / cuDNN / TensorRT-LLM / vLLM / SGLang', 'CUDA / PTX / CUTLASS / Triton / cuDNN / TensorRT-LLM / vLLM / SGLang'),
          bullets: [
            bi('<strong>四层平滑渐进</strong>：PyTorch Eager → torch.compile / Triton → CUTLASS C++ 模板 → PTX / SASS，研究与生产无缝衔接。', '<strong>Four smooth tiers</strong>: PyTorch eager → torch.compile / Triton → CUTLASS C++ templates → PTX / SASS bridge research to production.'),
            bi('<strong>PTX 跨代前向兼容</strong>：编译保留 PTX 可在更新架构（如 sm_80 → Hopper sm_90）由驱动 JIT 重编，仅留 SASS 则锁死同主版本号。', '<strong>PTX forward compatibility</strong>: Shipping PTX allows driver JIT to newer SMs (sm_80 → sm_90); SASS-only binaries lock to one major arch.'),
            bi('<strong>推理引擎默认一等公民</strong>：FlashAttention-3/4、FlashInfer、DeepEP、vLLM、SGLang 均第一时间面向 Hopper/Blackwell 落地。', '<strong>Day-zero serving support</strong>: FlashAttention-3/4, FlashInfer, DeepEP, vLLM, and SGLang land first on Hopper/Blackwell.')
          ]
        },
        tpu: {
          tag: 'JAX / XLA / Pallas',
          lead: bi('JAX / PyTorch-XLA / XLA 全图编译器 / Pallas（Kernel 级逃生舱）', 'JAX / PyTorch-XLA / XLA Whole-Graph Compiler / Pallas Kernel Escape Hatch'),
          bullets: [
            bi('<strong>XLA 决定上限</strong>：全图静态编译自动做算子融合、显存复用、DMA 双缓冲与 SPMD 分布式切分（GSPMD / Shardy），写很少代码就能跑满千卡。', '<strong>XLA drives utilization</strong>: Whole-graph AOT fusion, VMEM planning, async DMA, and GSPMD/Shardy sharding scale to thousands of chips cleanly.'),
            bi('<strong>Pallas 补齐手写核</strong>：类似 Triton 的 Python DSL，直接控制 VMEM 切块、DMA 预取与 MXU/VPU 流水，用于 FlashAttention / SplashAttention 等定制算子。', '<strong>Pallas kernel escape hatch</strong>: Python DSL exposing explicit VMEM tiling, DMA prefetch, and MXU/VPU scheduling (e.g., SplashAttention).'),
            bi('<strong>调试心态转变</strong>：离开动态图逐行断点习惯，改用 XProf / HLO Dump 盯融合边界与通信重叠。', '<strong>Different debug mindset</strong>: Shifts from eager line-by-line debugging to XProf traces and HLO dumps.')
          ]
        },
        ascend: {
          tag: 'CANN / Ascend C / Triton-Ascend',
          lead: bi('CANN / Ascend C（TPipe/TQue 显式流水）/ Triton-Ascend / MindSpore / vLLM-Ascend', 'CANN / Ascend C (Explicit TPipe/TQue) / Triton-Ascend / MindSpore / vLLM-Ascend'),
          bullets: [
            bi('<strong>Ascend C 显式流水编程</strong>：通过 TPipe、TQue、LocalTensor 精细编排 MTE2/Vector/MTE3 三流水，CANN 9.2.1 支持 bisheng/ccec Kernel 直调与 ops-registry-invoke 自定义算子包。', '<strong>Explicit Ascend C pipelines</strong>: TPipe/TQue/LocalTensor expose fine-grained MTE2/Vector/MTE3 overlap; CANN 9.2.1 supports direct .so launches and vendor op packages.'),
            bi('<strong>Triton-Ascend 降门槛</strong>：在 PyTorch/torch_npu 上复用 Triton 写法快速验证，再对热点内存受限核（如调制/融合归一化）下沉手写 Ascend C 榨干最后 10–20% 带宽。', '<strong>Triton-Ascend fast path</strong>: Prototype in Triton on torch_npu, then drop hot memory-bound kernels into hand-tuned Ascend C to close the final 10–20% bandwidth gap.'),
            bi('<strong>工具链实操红线</strong>：910C 纯矢量核须编 --cce-aicore-arch=dav-c220-vec 且单 .so 单核防重复 g_tilingKey；vLLM-Ascend / MindIE 持续补齐主流模型支持。', '<strong>Toolchain guardrails</strong>: Compile pure vector kernels with --cce-aicore-arch=dav-c220-vec and one kernel per .so; vLLM-Ascend / MindIE expand serving coverage.')
          ]
        }
      }
    },
    {
      id: 'fit',
      num: '06',
      label: bi('适用边界与成本', 'Fit & Economics'),
      title: bi('典型适用边界与生态成本：没有银弹，只有约束下的最优解', 'Typical Fit & Ecosystem Cost: No Silver Bullet, Only Optimal Tradeoffs'),
      takeaway: bi(
        '硬件采购只是账单的一部分：算子人力、集群有效利用率（MFU）、模型切换敏捷度与供应链可得性往往主导真实单 Token 成本。',
        'Silicon price is only part of TCO: kernel engineering hours, achieved MFU, model-agility speed, and supply availability often dominate cost per token.'
      ),
      visual: {
        type: 'fit_bars',
        items: [
          { label: bi('生态与动态图敏捷度', 'Ecosystem & Eager Agility'), nv: 96, tpu: 62, asc: 68 },
          { label: bi('超大静态集群 MFU / TCO', 'Mega Static Pod MFU / TCO'), nv: 84, tpu: 96, asc: 78 },
          { label: bi('单机柜 / 超节点 Scale-Up', 'Rack / SuperPoD Scale-Up'), nv: 92, tpu: 95, asc: 88 },
          { label: bi('国产自主与私有化可控', 'On-Prem & Supply Sovereignty'), nv: 64, tpu: 28, asc: 96 }
        ]
      },
      jump: null,
      cols: {
        nv: {
          tag: 'Lowest Friction · High CapEx',
          lead: bi('研发敏捷度最高、动态图与中小团队首选；旗舰机柜采购与功耗门槛高', 'Lowest Friction & Best Agility; High CapEx & Power Density on Flagship Racks'),
          bullets: [
            bi('<strong>最强主场</strong>：前沿算法探索、频繁换模型结构、开源社区 Day-0 复现、单机 8 卡到 NVL72 超高并发 FP8/FP4 推理。', '<strong>Best fit</strong>: Frontier research, fast model iteration, Day-0 open-source adoption, and high-concurrency FP8/FP4 serving up to NVL72.'),
            bi('<strong>成本现实</strong>：硬件溢价与液冷机柜（NVL72 ~120 kW）改造成本高；但工程人效最高、排障资料最全。', '<strong>Cost reality</strong>: Highest hardware premium and liquid-cooling rack CapEx (~120 kW for NVL72), offset by fastest time-to-market.'),
            bi('<strong>隐性坑</strong>：出口管制芯片（如 H20：4 TB/s 带宽但 BF16 仅 148 TFLOPS）适合大吞吐 Decode 而不适合重计算预训练。', '<strong>Subtlety</strong>: Export-tuned SKUs (e.g., H20: 4 TB/s BW, 148 TFLOPS BF16) fit memory-bound decode well but choke on compute-bound pretraining.')
          ]
        },
        tpu: {
          tag: 'Top Pod TCO · GCP Locked',
          lead: bi('固定形状超大集群训练与推理性价比极强；强绑定 Google Cloud 与 XLA 生态', 'Top Perf/$ on Massive Static-Shape Runs; Tightly Bound to Google Cloud & XLA'),
          bullets: [
            bi('<strong>最强主场</strong>：百亿至万亿固定架构预训练、超长上下文批量推理、大规模 RL 后训练与推荐系统（SparseCore）。', '<strong>Best fit</strong>: Static-shape frontier pretraining, high-batch long-context serving, large-scale RL post-training, and SparseCore recommenders.'),
            bi('<strong>成本现实</strong>：去掉硬件 Cache 与电交换机带来高能效与 Pod 级高 MFU，v6e/v7 在 GCP 上常具显著单 Token 成本优势。', '<strong>Cost reality</strong>: Cacheless silicon and optical OCS deliver high pod-wide MFU and strong $/token on GCP with v6e/v7.'),
            bi('<strong>隐性坑</strong>：不可自建本地机房（仅 GCP 租赁）；非标动态算子改写为 XLA/Pallas 需要一定编译栈学习成本。', '<strong>Subtlety</strong>: Cloud-only (no on-prem purchase); non-standard dynamic kernels require XLA/Pallas adaptation.')
          ]
        },
        ascend: {
          tag: 'Sovereign · SuperPoD 384',
          lead: bi('国产自主可控与政企合规首选；Atlas A3 超节点补齐大 MoE 规模，需投入算子适配', 'Sovereign & Compliance Choice; Atlas A3 Scales Large MoE with Kernel Tuning Budget'),
          bullets: [
            bi('<strong>最强主场</strong>：国内大规模私有化部署、政企/金融合规推理、基于 Atlas A3 384 卡超节点的 DeepSeek/万亿 MoE PD 分离集群。', '<strong>Best fit</strong>: Domestic on-prem deployments, regulated enterprise inference, and DeepSeek/large-MoE PD-disaggregated clusters on Atlas A3 384.'),
            bi('<strong>成本现实</strong>：供应链自主可控且超节点规模具备独特竞争力；但第三方前沿模型上线初期常需做 CANN / Ascend C 针对性调优。', '<strong>Cost reality</strong>: Sovereign supply chain with competitive 384-NPU scale; budget engineering cycles for CANN/Ascend C tuning on brand-new architectures.'),
            bi('<strong>隐性坑</strong>：严禁照搬纸面估算算力排资源，务必按真机 Roofline（如 910C 单 Die 实测 232–248 TFLOPS）与容器显存余量实测评估。', '<strong>Subtlety</strong>: Never size clusters from nominal estimates; baseline against measured Roofline (e.g., 910C 232–248 TFLOPS/die) and real HBM headroom.')
          ]
        }
      }
    }
  ];

  /* ==================== SUB-SECTION 2: WORKLOAD SELECTOR ==================== */
  const SELECTOR_GROUPS = [
    {
      key: 'workload',
      label: bi('1. 核心业务形态', '1. Primary Workload'),
      options: [
        { id: 'pretrain', label: bi('万亿级模型预训练', 'Frontier Pretraining') },
        { id: 'decode', label: bi('高并发 MoE Decode', 'High-Concurrency MoE Decode') },
        { id: 'prefill', label: bi('长上下文 Prefill / 批处理', 'Long-Context Prefill / Batch') },
        { id: 'kernel', label: bi('新架构探索 / 算子自研', 'Research & Custom Kernels') }
      ]
    },
    {
      key: 'scale',
      label: bi('2. 目标集群规模', '2. Cluster Scale'),
      options: [
        { id: 'single', label: bi('单机 ≤ 8 卡', 'Single Node (≤ 8)') },
        { id: 'rack', label: bi('机柜超节点 64–384 卡', 'Rack Supernode (64–384)') },
        { id: 'mega', label: bi('千卡至万卡超算', 'Mega Cluster (1K–10K+)') }
      ]
    },
    {
      key: 'eco',
      label: bi('3. 软件生态偏好', '3. Software Stack Preference'),
      options: [
        { id: 'cuda', label: bi('CUDA / Triton / vLLM', 'CUDA / Triton / vLLM') },
        { id: 'xla', label: bi('JAX / XLA 全栈静态图', 'JAX / XLA Static Stack') },
        { id: 'cann', label: bi('国产算力与 CANN', 'Domestic Stack & CANN') },
        { id: 'open', label: bi('生态中立（按实测选）', 'Neutral (Best Fit)') }
      ]
    },
    {
      key: 'prio',
      label: bi('4. 核心约束优先级', '4. Primary Constraint'),
      options: [
        { id: 'perf', label: bi('极限延迟与吞吐', 'Peak Latency & Throughput') },
        { id: 'tco', label: bi('单 Token 成本（TCO）', 'Lowest Cost / Token (TCO)') },
        { id: 'sovereign', label: bi('私有化与供应链可控', 'On-Prem & Supply Sovereignty') }
      ]
    }
  ];

  const DEFAULT_WL = { workload: 'decode', scale: 'rack', eco: 'open', prio: 'perf' };

  function parseWlParam(raw) {
    const out = { ...DEFAULT_WL };
    if (!raw) return out;
    const parts = String(raw).split('.');
    const validMaps = [
      new Set(['pretrain', 'decode', 'prefill', 'kernel']),
      new Set(['single', 'rack', 'mega']),
      new Set(['cuda', 'xla', 'cann', 'open']),
      new Set(['perf', 'tco', 'sovereign'])
    ];
    if (parts[0] && validMaps[0].has(parts[0])) out.workload = parts[0];
    if (parts[1] && validMaps[1].has(parts[1])) out.scale = parts[1];
    if (parts[2] && validMaps[2].has(parts[2])) out.eco = parts[2];
    if (parts[3] && validMaps[3].has(parts[3])) out.prio = parts[3];
    return out;
  }

  function serializeWlParam(wl) {
    return [wl.workload, wl.scale, wl.eco, wl.prio].join('.');
  }

  function evaluateSelector(wl) {
    const scores = { nv: 46, tpu: 42, ascend: 40 };

    if (wl.workload === 'pretrain') { scores.nv += 14; scores.tpu += 22; scores.ascend += 8; }
    if (wl.workload === 'decode') { scores.nv += 20; scores.tpu += 14; scores.ascend += 14; }
    if (wl.workload === 'prefill') { scores.nv += 14; scores.tpu += 18; scores.ascend += 10; }
    if (wl.workload === 'kernel') { scores.nv += 26; scores.tpu += 2; scores.ascend += 10; }

    if (wl.scale === 'single') { scores.nv += 18; scores.tpu -= 6; scores.ascend += 10; }
    if (wl.scale === 'rack') { scores.nv += 15; scores.tpu += 10; scores.ascend += 16; }
    if (wl.scale === 'mega') { scores.nv += 12; scores.tpu += 22; scores.ascend += 8; }

    if (wl.eco === 'cuda') { scores.nv += 20; scores.tpu -= 12; scores.ascend -= 6; }
    if (wl.eco === 'xla') { scores.nv -= 6; scores.tpu += 24; scores.ascend -= 10; }
    if (wl.eco === 'cann') { scores.nv -= 12; scores.tpu -= 16; scores.ascend += 28; }
    if (wl.eco === 'open') { scores.nv += 4; scores.tpu += 8; scores.ascend += 4; }

    if (wl.prio === 'perf') { scores.nv += 13; scores.tpu += 8; scores.ascend += 4; }
    if (wl.prio === 'tco') { scores.nv += 2; scores.tpu += 16; scores.ascend += 10; }
    if (wl.prio === 'sovereign') { scores.nv -= 8; scores.tpu -= 22; scores.ascend += 26; }

    const clamp = (v) => Math.max(20, Math.min(96, Math.round(v)));
    const norm = { nv: clamp(scores.nv), tpu: clamp(scores.tpu), ascend: clamp(scores.ascend) };
    const ranked = ['nv', 'tpu', 'ascend'].sort((a, b) => norm[b] - norm[a]);

    const skuByVendor = {
      nv: wl.scale === 'single'
        ? (wl.workload === 'kernel' ? 'H100 / H200 SXM5 · RTX 5090 (Blackwell)' : 'HGX H200 8-GPU · H20 96G (Decode)')
        : 'GB200 / GB300 NVL72 (130 TB/s) · HGX B200',
      tpu: wl.workload === 'decode'
        ? 'TPU v7 Ironwood (192 GB · 7.38 TB/s) · v6e Trillium'
        : (wl.scale === 'mega' ? 'TPU v7 Ironwood Pod / v5p 3D Torus + OCS' : 'TPU v6e Trillium Slice (256×256 MXU)'),
      ascend: wl.scale === 'single'
        ? 'Atlas 800T A2 (8× 910B2 64G) · 910C A3 Dual-Die'
        : 'Atlas 900 A3 SuperPoD (384× 910C · UnifiedBus)'
    };

    const reasons = {
      nv: [
        wl.workload === 'decode'
          ? bi('NVL72 单域 72 卡 130 TB/s 全带宽互连，天然承接万亿 MoE 的 Expert Parallelism（EP）与 FP8/NVFP4 高并发 Decode。', 'NVL72 provides 130 TB/s across 72 GPUs, fitting trillion-param MoE Expert Parallelism and FP8/NVFP4 high-batch decode natively.')
          : bi('CUDA / Triton / CUTLASS / vLLM / SGLang 生态最完整，新模型结构与自定义算子落地周期最短。', 'CUDA / Triton / CUTLASS / vLLM / SGLang give the shortest path from new architecture papers to production serving.'),
        wl.scale === 'single'
          ? bi('单机 8 卡 NVSwitch 或消费级 RTX 5090 即可完整复用生产级工具链与 Nsight 剖析工具。', 'Single-node 8-GPU NVSwitch or RTX 5090 reuses the exact same production stack and Nsight profilers.')
          : bi('硬件 TMA + Blackwell 256 KB TMEM 兼顾动态图灵活性与高矩阵利用率。', 'Hardware TMA plus Blackwell 256 KB TMEM balance eager flexibility with high Tensor Core utilization.')
      ],
      tpu: [
        wl.scale === 'mega' || wl.workload === 'pretrain'
          ? bi('3D Torus ICI 直连 + OCS 光交换机支持最高 9,216 芯单 Pod 规模，故障节点光域绕行，超大规模静态训练 MFU 与单 Token 成本极佳。', 'Direct 3D Torus ICI + optical OCS scales pods to 9,216 chips with optical fault bypass, yielding top MFU and $/token on static mega-runs.')
          : bi('无硬件 Cache 的 VMEM + 256×256 MXU（v6e/v7）省去大量调度硅片面积，确定性延迟与推理能效比突出。', 'Cacheless VMEM + 256×256 MXUs (v6e/v7) cut scheduler overhead for deterministic latency and strong inference perf/W.'),
        bi('XLA 全图编译 + GSPMD 自动完成算子融合、DMA 双缓冲与多维切分，减少大量手写通信模板工作。', 'XLA whole-graph compilation + GSPMD automates fusion, DMA double-buffering, and multi-axis sharding with minimal boilerplate.')
      ],
      ascend: [
        wl.prio === 'sovereign' || wl.eco === 'cann'
          ? bi('满足国内私有化部署与供应链自主可控要求，Atlas 900 A3 超节点将 384 颗 910C 拉入统一高速域，突破 8 卡瓶颈。', 'Meets domestic on-prem sovereignty requirements while Atlas 900 A3 links 384 910C NPUs into one high-speed UnifiedBus domain.')
          : bi('Atlas A3 384 卡超节点在大规模 MoE 专家并行与 PD 分离部署上具备充足显存池与节点级带宽优势。', 'Atlas A3 384-NPU supernodes offer large aggregate HBM and high peer bandwidth for MoE EP and PD disaggregation.'),
        bi('支持 Triton-Ascend 快速迁移与 Ascend C（TPipe/TQue）底层显式流水精调，热点内存受限算子可贴近硬件带宽极限。', 'Combines Triton-Ascend quick porting with explicit Ascend C (TPipe/TQue) tuning to push memory-bound ops near peak HBM bandwidth.')
      ]
    };

    const pitfalls = {
      nv: [
        bi('采购溢价与液冷机柜（NVL72 ~120 kW）改造门槛高；若选出口管制版（如 H20），需防 BF16 算力（148 TFLOPS）在重计算场景掉队。', 'High CapEx and ~120 kW liquid-cooling requirements; export-tuned SKUs (H20, 148 TFLOPS BF16) bottleneck on compute-heavy workloads.'),
        bi('别被规格表 2:4 稀疏算力（*with sparsity）误导容量规划，并注意 SMEM Bank Conflict 与长尾 KV Cache 显存墙。', 'Never size clusters from *with sparsity headline numbers; watch SMEM bank conflicts and long-context KV cache pressure.')
      ],
      tpu: [
        bi('强绑定 Google Cloud（不可本地私有化采购），且动态变长输入必须做好固定桶（bucketing）以防 XLA 频繁重编译抖动。', 'Cloud-only on GCP (no on-prem purchase); dynamic sequence lengths require shape bucketing to avoid XLA recompilation stalls.'),
        bi('矩阵维度非 128/256 倍数时 MXU padding 利用率骤降；高度自定义的 CUDA 生态算子需用 Pallas 重写。', 'Dimensions off 128/256 multiples waste MXU lanes via padding; bespoke CUDA kernels must be ported to Pallas.')
      ],
      ascend: [
        bi('910C 单 Die 实测 BF16 GEMM Roofline 约 232–248 TFLOPS（非 270–390 纸面估算），排资源务必按实测口径核算。', '910C single-die measured BF16 GEMM Roofline is 232–248 TFLOPS (below 270–390 nominal estimates); always size from measured numbers.'),
        bi('手写算子须严防 32B 缓存行伪共享（保每核 8 行对齐）、UB 192 KB 双缓冲切分（94 KB×2）以及避免内循环使用粗暴 PIPE_ALL 屏障。', 'Kernel tuning must guard against 32B false sharing (≥8 rows/core), tight 192 KB UB (94 KB×2 DB), and coarse PIPE_ALL barriers.')
      ]
    };

    const links = {
      nv: {
        roofline: { vendor: 'nv', chip: wl.scale === 'single' ? 'h200-sxm' : 'b200-sxm' },
        scaleup: { dom: wl.scale === 'single' ? 'hgx8' : 'nvl72' }
      },
      tpu: {
        roofline: { vendor: 'tpu', chip: wl.workload === 'decode' ? 'tpu-v7' : 'tpu-v6e' },
        scaleup: { dom: 'tpupod' },
        sister: { focus: 'system', m: wl.workload === 'decode' ? 4 : 3 }
      },
      ascend: {
        roofline: { vendor: 'ascend', chip: wl.scale === 'single' ? 'ascend-910b2' : 'ascend-910c' },
        scaleup: { dom: 'atlasa3' }
      }
    };

    return { norm, ranked, skuByVendor, reasons, pitfalls, links };
  }

  /* ==================== SUB-SECTION 3: 10-QUESTION RAPID CHECK ==================== */
  const QUIZ_AXES = [
    bi('芯片演进与精度', 'Arch & Precision'),
    bi('Roofline 与稀疏', 'Roofline & Sparsity'),
    bi('推理经济学', 'Inference Econ'),
    bi('Scale-Up 与 TPU', 'Scale-Up & TPU'),
    bi('昇腾真机调优', 'Ascend Real-HW')
  ];

  const QUIZ_ITEMS = [
    {
      id: 1,
      axis: 0,
      topic: bi('Volta → Blackwell 演进', 'Volta → Blackwell Evolution'),
      stem: bi(
        '从芯片面积与数据搬运视角看，为什么 NVIDIA 从 Volta 起必须引入 Tensor Core，到了 Blackwell 又在每颗 SM 里新增 256 KB 专用 TMEM？',
        'From a silicon-area and data-movement perspective, why did NVIDIA introduce Tensor Cores in Volta and later add 256 KB of dedicated TMEM per SM in Blackwell?'
      ),
      options: [
        bi('因为 CUDA Core 无法支持 IEEE-754 浮点乘加，只能用 Tensor Core 替代。', 'Because CUDA Cores cannot execute IEEE-754 floating-point FMA instructions.'),
        bi('标量 CUDA Core 约 7/8 面积耗在寄存器堆选通搬运；Tensor Core 把矩阵循环固化成硬件减少寄存器流量，Blackwell 新增 TMEM 则是把矩阵部分和累加挪出通用 Register File 防溢出。', 'Scalar CUDA Cores spend ~7/8 of area on register-file muxing; Tensor Cores fuse matmul loops to slash RF traffic, and Blackwell TMEM moves matrix accumulators out of the general Register File to prevent spills.'),
        bi('TMEM 用来取代片外 HBM3e 存放整个大模型权重。', 'TMEM replaces off-chip HBM3e to hold the entire LLM weight table on-chip.'),
        bi('Tensor Core 主要为了降低 PCIe 带宽占用，与片上寄存器流量无关。', 'Tensor Cores mainly reduce PCIe traffic and do not affect on-chip register traffic.')
      ],
      answer: 1,
      oneLine: bi(
        '每一代都在“让计算压过片上搬运”：Tensor Core 解决寄存器堆 mux 吞掉 7/8 面积的问题，Blackwell TMEM（256 KB/SM）进一步替 2-CTA 矩阵累加解压通用寄存器堆。',
        'Every generation lets compute outrun on-chip data movement: Tensor Cores fix register-file mux overhead (~7/8 of area), and Blackwell 256 KB TMEM unloads matrix accumulators from the general Register File.'
      ),
      deep: bi(
        '传统标量 ALU 每次乘加都要从寄存器堆做 3 读 1 写，多路选择器（mux）面积远超乘加器本身。Volta 引入 4×4×4 Tensor Core 后复用片上输入输出；到 Hopper/Blackwell，大块 MMA 的累加矩阵极易撑爆通用寄存器堆并压低 Occupancy，Blackwell 新增 256 KB TMEM（设计上与昇腾 L0C 异曲同工），配合双 Die 10 TB/s NV-HBI 突破单光罩极限。',
        'A scalar FMA reads 3 registers and writes 1, making mux circuits far larger than the multiplier itself. Tensor Cores amortize RF reads across tiles; by Blackwell, large 2-CTA MMA accumulators crowd the general RF, so 256 KB TMEM (conceptually akin to Ascend L0C) isolates partial sums while 10 TB/s NV-HBI bridges dual dies.'
      ),
      review: { view: 'evolution', params: { gen: 'blackwell' }, label: bi('复习：模块 A 六代演进 →', 'Review: Module A Evolution →') }
    },
    {
      id: 2,
      axis: 0,
      topic: bi('TF32 / FP8 / NVFP4 vs MXFP4', 'TF32 / FP8 / NVFP4 vs MXFP4'),
      stem: bi(
        '对比 OCP 标准 MXFP4 与 Blackwell 原生 NVFP4，以下哪项描述准确解释了 NVFP4 抗离群值（Outlier）更强，且为什么 RTX 4090 跑 FP4 无法让算力翻倍？',
        'Comparing OCP MXFP4 and Blackwell NVFP4, which statement accurately explains why NVFP4 resists outliers better AND why RTX 4090 cannot double compute throughput with FP4?'
      ),
      options: [
        bi('NVFP4 每 16 个元素配 1 个带尾数的 E4M3 块缩放 + 全局 FP32 缩放（MXFP4 是每 32 个元素配纯 2 的幂 E8M0）；RTX 4090 缺硬件 FP4 块缩放 Tensor Core 通路，只能软件反量化回 FP8/FP16 仅省显存不翻倍算力。', 'NVFP4 uses an E4M3 scale (with mantissa) per 16 elements plus an FP32 tensor scale (vs MXFP4 power-of-2 E8M0 per 32); RTX 4090 lacks fused FP4 block-scale Tensor Core ports so software dequant saves VRAM without doubling FLOPS.'),
        bi('NVFP4 把每个权重扩到 8 bit 存储，而 MXFP4 只用 2 bit。', 'NVFP4 stores each weight in 8 bits while MXFP4 stores weights in 2 bits.'),
        bi('RTX 4090 在 CUDA 13 升级驱动后即可通过软件开启原生 4× FP4 Tensor Core 算力。', 'A CUDA 13 driver update unlocks native 4× FP4 Tensor Core compute on RTX 4090.'),
        bi('MXFP4 与 NVFP4 完全相同，区别只是 NVIDIA 的市场命名。', 'MXFP4 and NVFP4 are identical formats differing only in branding.')
      ],
      answer: 0,
      oneLine: bi(
        'NVFP4 用“更小块（16 vs 32）+ 带尾数缩放（E4M3 vs 2^k E8M0）+ 全局 FP32”锁住离群值伤害；位宽减半让 Dadda 乘法器面积按平方降（1/4），但必须有 Blackwell 硬件融合缩放电路才能真提算力。',
        'NVFP4 contains outliers with smaller blocks (16 vs 32), mantissa-bearing E4M3 scales (vs power-of-2 E8M0), and a global FP32 scale; halving bitwidth cuts multiplier area ~4×, but requires Blackwell’s fused hardware scale ports.'
      ),
      deep: bi(
        '当一个 32 元素块里出现 12× 离群值时，MXFP4 的 E8M0 只能向上跳到下一个 2 的幂，整整 32 个元素里大量小数值被压成 0；NVFP4 拆成两块 16 元素，既隔离了后半块，又用 E4M3 尾数紧贴最大值。RTX 4090（Ada）没有硬件 FP4 缩放口，跑 W4A16/W4A8 靠反量化只加速 Memory-Bound 访存，Compute-Bound 峰值不变。',
        'One 12× outlier forces MXFP4’s power-of-2 E8M0 scale to jump upward across all 32 elements, zeroing out small values; NVFP4 isolates the outlier to 16 elements and hugs the peak with E4M3 mantissa bits. Ada (RTX 4090) has no hardware FP4 scale pipes, so FP4 only trims VRAM/bandwidth.'
      ),
      review: { view: 'precision', params: { fmt: 'nvfp4' }, label: bi('复习：模块 B 精度与 NVFP4 沙盒 →', 'Review: Module B Precision Lab →') }
    },
    {
      id: 3,
      axis: 1,
      topic: bi('Roofline Ridge Point', 'Roofline Ridge Point'),
      stem: bi(
        '在 H100 SXM5（HBM3 3.35 TB/s，BF16 稠密 990 TFLOPS，FP8 稠密 1,979 TFLOPS）上，一个算子在 BF16 下的算术强度 AI = 30 FLOP/Byte。若将其输入权重与激活全换成 FP8（字节减半、算力翻倍），理论加速比更接近多少？',
        'On H100 SXM5 (3.35 TB/s HBM3, 990 TFLOPS BF16 dense, 1,979 TFLOPS FP8 dense), a kernel has BF16 arithmetic intensity AI = 30 FLOP/Byte. Switching weights and activations to FP8 (half bytes, 2× peak FLOPS) yields roughly what theoretical speedup?'
      ),
      options: [
        bi('约 4×（因为峰值算力翻倍且数据字节减半，两者相乘）。', '~4× (2× peak FLOPS multiplied by 2× smaller bytes).'),
        bi('约 2×（AI 从 30 涨到 60，但仍远低于 FP8 拐点 591，全程 Memory-Bound，收益全部来自搬运字节减半）。', '~2× (AI rises from 30 to 60, still far below the 591 FP8 ridge point; fully memory-bound, so speedup comes solely from halving bytes moved).'),
        bi('约 1×（完全没有提速，因为没达到 Ridge Point）。', '~1× (no speedup because it stays below the ridge point).'),
        bi('约 8×（Tensor Core 流水线深度同步加倍）。', '~8× (Tensor Core pipeline depth also doubles).')
      ],
      answer: 1,
      oneLine: bi(
        'BF16 下 AI=30 < 295，换 FP8 后 AI=60 仍远小于 591：全程落在左侧斜线（Memory-Bound），速度 = 带宽 × AI，所以只吃到字节减半的 ~2× 加速，完全没摸到算力翻倍的天花板。',
        'At AI=30 (<295) moving to FP8 AI=60 (<591), the kernel stays strictly on the memory-bound slope (BW × AI), gaining ~2× from halved bytes and 0× from the higher FLOPS ceiling.'
      ),
      deep: bi(
        'Roofline 拐点 Ridge Point = 峰值算力 ÷ 显存带宽（H100 BF16 为 990/3.35 ≈ 295，FP8 为 1979/3.35 ≈ 591）。在 Memory-Bound 区，耗时 T = Bytes / BW，量化把 Bytes 砍半带来 2× 提速；只有当算子本身处于 Compute-Bound（如大矩阵 Prefill / 训练）时，才真正享受到 FP8 峰值算力翻倍。',
        'Ridge Point = Peak FLOPS / HBM BW (~295 for H100 BF16, ~591 for FP8). In the memory-bound regime, latency scales with Bytes/BW, giving ~2× from FP8 compression; only compute-bound GEMMs benefit from the 2× higher FLOPS roof.'
      ),
      review: { view: 'roofline', params: { vendor: 'nv', chip: 'h100-sxm', prec: 'fp8' }, label: bi('复习：模块 C Roofline 曲线 →', 'Review: Module C Roofline →') }
    },
    {
      id: 4,
      axis: 1,
      topic: bi('2:4 结构化稀疏陷阱', '2:4 Structured Sparsity Trap'),
      stem: bi(
        'H100 规格表写着 BF16 1,979 TFLOPS*（with sparsity），稠密却是 990 TFLOPS。如果一个算子的算术强度固定为 AI = 100 FLOP/Byte（暂不计权重压缩省带宽），开启 2:4 稀疏把峰值顶棚拉到 1,979 后，它会变快吗？',
        'H100 lists 1,979 TFLOPS* (with sparsity) vs 990 TFLOPS dense for BF16. Holding arithmetic intensity fixed at AI = 100 FLOP/Byte (ignoring weight-size reduction), does raising the ceiling via 2:4 sparsity speed up this kernel?'
      ),
      options: [
        bi('会快 2×，因为芯片开启了另一半隐藏乘法器。', 'Yes, 2× faster because the chip unlocks a second bank of multipliers.'),
        bi('会快 1.4×，因为 2:4 稀疏元数据有 30% 开销。', 'Yes, ~1.4× faster after ~30% metadata overhead.'),
        bi('不会（0% 提速）：3.35 TB/s × 100 = 335 TFLOPS，连稠密 990 顶棚都没摸到；而且 2:4 稀疏并未增加物理乘法器，只是跳过每 4 个数里的 2 个 0 并按原矩阵记账。', 'No (0% speedup): 3.35 TB/s × 100 = 335 TFLOPS, far below the 990 dense roof; 2:4 sparsity adds no physical multipliers—it skips 2 zeros per 4 weights and books all 4 logical ops.'),
        bi('会变慢 2×，因为硬件必须先解压全部 0 再做计算。', 'No, 2× slower because hardware must decompress all zeros before computing.')
      ],
      answer: 2,
      oneLine: bi(
        '看 NVIDIA 规格表带 *with sparsity 一律除以 2 才是物理稠密算力；Memory-Bound 算子卡在显存带宽（335 < 990），拉高天花板带来 0% 收益。',
        'Always divide *with sparsity specs by 2 for real dense compute; a memory-bound op at 335 TFLOPS (<990) gets 0% gain from raising the compute roof.'
      ),
      deep: bi(
        '物理乘法器每秒真算次数不变：算 [3,0,2,0]·[10,10,10,10] 只真做 2 次乘法（耗时减半），但按原 4 次逻辑乘法记账才显得“吞吐翻倍”。工业界大模型很少用 2:4 稀疏，因为强行剪掉一半权重需要高昂恢复微调，直接上 FP8/NVFP4 量化既减带宽又保精度。',
        'Physical MAC rate is unchanged: skipping 2 zeros halves actual work while billing all 4 logical ops. Production LLMs rarely use 2:4 sparsity because pruning half the weights hurts accuracy and requires fine-tuning, whereas FP8/NVFP4 cuts bandwidth directly.'
      ),
      review: { view: 'roofline', params: { vendor: 'nv', chip: 'h100-sxm', sparse: '1' }, label: bi('复习：模块 C 2:4 稀疏真相开关 →', 'Review: Module C 2:4 Sparsity Toggle →') }
    },
    {
      id: 5,
      axis: 2,
      topic: bi('Decode 瓶颈与 15–20ms 火车', 'Decode Bottleneck & 15–20ms Train'),
      stem: bi(
        '在 LLM Decode 阶段把并发 Batch 从 1 提到 256，模型权重层与 Attention KV Cache 的访存表现有何本质区别？为什么行业常把一次 Decode 周期称作“15–20 ms 一班火车”？',
        'Raising decode batch size from 1 to 256 affects Linear/MLP weight reads vs Attention KV Cache reads very differently. What is the difference, and why is one decode step called a "15–20 ms train"?'
      ),
      options: [
        bi('权重与 KV Cache 都能跨 Batch 共享，所以两者算术强度都近似 ×256；15–20 ms 是网络 RTT。', 'Both weights and KV Cache are shared across the batch so both scale AI by ~256×; 15–20 ms is network RTT.'),
        bi('Q/K/V/O 与 MLP 共用同一份权重，搬一次服务 B 个请求（AI 近似 ×B）；Attention 中每条序列 KV 独立必须搬 B 份（AI 基本不变，仍是 Memory-Bound）；15–20 ms 正是整卡 HBM 容量 ÷ HBM 带宽的读满周期。', 'Linear/MLP layers share one copy of weights across B requests (AI scales ~×B), while Attention must read B independent KV caches (AI stays flat and memory-bound); 15–20 ms is HBM Capacity / HBM Bandwidth (time to drain HBM once).'),
        bi('Attention KV Cache 可以通过拼 Batch 变成 Compute-Bound，只有 MLP 永远 Memory-Bound。', 'Batching makes Attention KV compute-bound while MLP stays permanently memory-bound.'),
        bi('15–20 ms 是 CPU 分词（Tokenize）的固定最短耗时。', '15–20 ms is the minimum fixed latency of CPU tokenization.')
      ],
      answer: 1,
      oneLine: bi(
        '拼 Batch 摊薄的是共享权重（Linear/MLP），摊不薄每条请求独享的 KV Cache；整块 HBM 读一遍的时间（Capacity / BW ≈ 15–24 ms）就是 Decode 的物理节奏上限。',
        'Batching amortizes shared weights (Linear/MLP) but never per-sequence KV Cache; HBM Capacity / HBM BW (~15–24 ms) sets the natural physical cycle of a decode batch.'
      ),
      deep: bi(
        'H100 80 GB / 3.35 TB/s ≈ 23.9 ms，B200 192 GB / 8 TB/s = 24 ms，Rubin 288 GB / ~20 TB/s ≈ 14 ms。Reiner Pope 指出：同一存储分层规律（Drain Time ≈ 持有时长）也解释了 Prompt Caching 价格——HBM ~20 ms、DDR ~1–10 s、Flash ~1 min、HDD ~1 h 分别对应不同价位的缓存档位。',
        'H100 80 GB / 3.35 TB/s ≈ 23.9 ms, B200 192 GB / 8 TB/s = 24 ms, Rubin ~14 ms. The same drain-time law (HBM ~20 ms, DDR ~1–10 s, Flash ~1 min, HDD ~1 h) explains multi-tier prompt caching pricing.'
      ),
      review: { view: 'roofline', params: { vendor: 'nv', chip: 'b200-sxm', bs: '256' }, label: bi('复习：模块 C 推理经济学与 20ms 火车 →', 'Review: Module C Decode Economics →') }
    },
    {
      id: 6,
      axis: 2,
      topic: bi('最优 Batch ≈ 300 × Sparsity', 'Optimal Batch ≈ 300 × Sparsity'),
      stem: bi(
        '按 Reiner Pope 的推理经济学推导，不计 KV 读取时，使权重搬运时间等于权重计算时间的最优 Batch 拐点 B* ≈ (FLOPs / BW) × (N_total / N_active) ≈ 300 × Sparsity。为什么 B* 与模型绝对参数量（70B 还是 1T）无关？',
        'In Reiner Pope’s inference economics derivation (ignoring KV), the optimal batch knee is B* ≈ (FLOPs / BW) × (N_total / N_active) ≈ 300 × Sparsity. Why is B* independent of absolute model size (70B vs 1T)?'
      ),
      options: [
        bi('因为参数量越大，显存带宽会自动按比例放大。', 'Because HBM bandwidth scales proportionally with model parameter count.'),
        bi('因为 N_total / BW = (B · N_active) / FLOPs 两边同除以模型规模后，绝对参数量被约掉，只剩下硬件算力带宽比（~300）与 MoE 稀疏度（N_total / N_active）。', 'Because in N_total / BW = (B · N_active) / FLOPs, absolute scale cancels out, leaving only the hardware compute-to-bandwidth ratio (~300) times MoE sparsity (N_total / N_active).'),
        bi('因为所有大模型在推理时都只激活固定 1B 参数。', 'Because all LLMs activate exactly 1B parameters at inference time.'),
        bi('这是一个经验拟合常数，与 Roofline 公式无关。', 'It is purely an empirical fit unrelated to the Roofline equation.')
      ],
      answer: 1,
      oneLine: bi(
        '权重读耗时 ∝ N_total，计算耗时 ∝ B·N_active，联立后绝对规模约掉，B* 只取决于硬件比值（~300）× MoE 稀疏度；这也是 Fast Mode（小 B）贵很多却快不了多少的根因。',
        'Weight read scales with N_total and compute scales with B·N_active, so absolute size cancels out; B* depends only on hardware ratio (~300) × sparsity—explaining why Fast Mode costs much more for modest speedups.'
      ),
      deep: bi(
        '当 B < B*（Fast Mode，左侧）时，延迟撞上“读一遍权重”的硬地板，再花钱也快不了多少，而单 token 成本因权重没摊开飙升；当 B > B*（Slow Mode，右侧）时，剩余成本由每序列独有的 Compute + KV 读决定，成本也遇到硬底板。MoE 稀疏度越高，需要越大的流量（更大 B）才能吃满算力。',
        'For B < B* (Fast Mode), latency hits the weight-read floor while $/token spikes because weights are unamortized. For B > B* (Slow Mode), per-sequence compute + KV reads set a hard cost floor. Higher MoE sparsity demands proportionally larger traffic/batch to saturate FLOPS.'
      ),
      review: { view: 'roofline', params: { vendor: 'nv', chip: 'b200-sxm', moe: '8' }, label: bi('复习：模块 C 最优 Batch 曲线 →', 'Review: Module C Optimal Batch Curve →') }
    },
    {
      id: 7,
      axis: 3,
      topic: bi('EP 锁单域与 PP 摊不掉 KV', 'EP Inside Domain & PP KV Cancellation'),
      stem: bi(
        '把一个超大 MoE 模型扩展到 P 个机柜做流水线并行（PP）且每个机柜内部做 E 路专家并行（EP）时，为什么 EP 不能跨机柜，且增加 PP 级数 P 只能省权重显存却省不了每卡 KV Cache 显存？',
        'When scaling a giant MoE across P racks with Pipeline Parallelism (PP) and E-way Expert Parallelism (EP) inside each rack, why must EP stay inside one rack and why does increasing P shrink weight VRAM but NOT per-GPU KV Cache VRAM?'
      ),
      options: [
        bi('因为 PP 强制把所有 KV Cache 集中复制到第 0 号机柜。', 'Because PP forces all KV Cache copies onto Rack 0.'),
        bi('跨机柜 Scale-Out 带宽比机柜内 NVSwitch 慢约 8× 会拖垮 EP All-to-All；而要让 P 级流水线不空转，同时在飞的微批总数必须是 B = P·b，代入每卡 KV 显存 (B·L·b_kv)/(E·P) 后，分子分母的 P 直接约掉。', 'Cross-rack Scale-Out is ~8× slower than intra-rack NVSwitch, choking EP All-to-All; keeping P pipeline stages busy requires B = P·b in-flight micro-batches, so P cancels out in per-GPU KV memory (P·b·L·b_kv)/(E·P).'),
        bi('因为 KV Cache 存在 CPU 主存里，与 GPU 显存分配无关。', 'Because KV Cache resides in host CPU DRAM rather than GPU HBM.'),
        bi('只要开启 1F1B 调度，P 就能把每卡 KV 显存再降 P 倍。', 'Enabling 1F1B scheduling reduces per-GPU KV memory by another factor of P.')
      ],
      answer: 1,
      oneLine: bi(
        'EP 锁死在单机柜 Scale-Up 域内躲开 8× 跨柜带宽断崖；PP 满载必须飞 P 个微批（B=P·b），导致每卡权重 ÷(E·P) 但 KV 显存里的 P 分子分母消掉，只剩 (b·L·b_kv)/E。',
        'EP stays inside one Scale-Up domain to avoid the ~8× cross-rack bandwidth cliff; full PP utilization demands B = P·b micro-batches in flight, canceling P out of per-GPU KV memory.'
      ),
      deep: bi(
        '这就是为什么“Pipeline 解决容量，Scale-Up 解决带宽”：单卡权重随 P 线性下降，但每个 stage 为了不停顿必须同时持有 P 个 in-flight 请求流的 KV Cache。前沿大模型推理（如 DeepSeek）因此优先把 EP 拉满单个大 Scale-Up 域（NVL72 / Atlas A3 384），尽量少用甚至不用跨机柜 PP。',
        'Pipeline buys weight capacity, while Scale-Up buys aggregate bandwidth. Because P concurrent micro-batches must stay resident to avoid pipeline bubbles, frontier MoE serving fills one Scale-Up domain with EP and minimizes cross-rack PP.'
      ),
      review: { view: 'scaleup', params: { dom: 'nvl72', ep: '72', pp: '4' }, label: bi('复习：模块 D PP 消去 P 推导 →', 'Review: Module D PP Cancellation →') }
    },
    {
      id: 8,
      axis: 3,
      topic: bi('Google TPU 无 Cache VMEM + OCS', 'Google TPU Cacheless VMEM + OCS'),
      stem: bi(
        'Google TPU 为什么彻底取消了 GPU/CPU 常见的硬件隐式 Cache，改用显式软件管理 VMEM，并在 Pod 互联上引入 OCS（光电路交换机）？',
        'Why does Google TPU drop implicit hardware caches in favor of software-managed VMEM, and what role do Optical Circuit Switches (OCS) play in a TPU Pod?'
      ),
      options: [
        bi('省掉硬件 Cache 标签与一致性电路可换取更高计算面积与确定性延迟（由 XLA 静态编排异步 DMA）；OCS 用 MEMS 微镜在光域动态重构 3D Torus 并毫秒级绕过故障切片，让千卡级 Pod 不断链。', 'Dropping cache tags/coherence frees silicon for MXUs and guarantees deterministic latency (XLA schedules async DMA into VMEM); OCS MEMS mirrors optically reshape the 3D Torus and route around failed slices to keep mega-pods healthy.'),
        bi('TPU 取消 Cache 是因为工艺节点不支持片上 SRAM；OCS 用来替代芯片内部的寄存器堆。', 'TPUs drop caches because their process node lacks on-chip SRAM; OCS replaces internal register files.'),
        bi('VMEM 本质是外接 NVMe SSD；OCS 仅用于把结果发回用户浏览器。', 'VMEM is an external NVMe SSD; OCS only sends inference responses to browsers.'),
        bi('TPU 的 ICI 每次跨卡通信都必须经过 x86 Host CPU 转发。', 'TPU ICI collectives must hop through the x86 Host CPU on every step.')
      ],
      answer: 0,
      oneLine: bi(
        'TPU 用“编译期确定性”换硅片效率：砍掉隐式硬件 Cache 把片上 SRAM 全交 XLA 显式 DMA 管，Pod 级用 ICI 3D Torus 直连 + OCS 光微镜绕障，把万卡级互联与容错留在光域。',
        'TPU trades dynamic hardware complexity for compile-time determinism: cacheless VMEM under XLA DMA, paired with host-bypassing ICI 3D Torus and optical OCS mirror bypass for pod-scale resilience.'
      ),
      deep: bi(
        '在固定形状的 AI 负载中，访问模式完全可预测，硬件 Cache 命中抖动反而浪费面积与功耗。配合 128×128 / 256×256 脉动阵列和直接邻居 ICI 环面，TPU 在超大规模静态作业上实现极高 MFU；同时 OCS 避免了传统电交换机在万卡规模的功耗与单点故障爆炸。',
        'Static AI workloads have predictable memory access, so hardware cache tag arrays waste area and power. Combining giant MXUs, cacheless VMEM, direct ICI torus links, and optical OCS yields high pod-wide MFU without giant electrical spine switches.'
      ),
      review: { view: 'scaleup', params: { dom: 'tpupod' }, label: bi('复习：模块 D TPU 3D Torus + OCS →', 'Review: Module D TPU Torus + OCS →') }
    },
    {
      id: 9,
      axis: 4,
      topic: bi('昇腾 AIC/AIV 分离与 UB 192 KB 双缓冲', 'Ascend AIC/AIV Split & 192 KB UB Double Buffer'),
      stem: bi(
        '在华为昇腾 910B2（24 AIC / 48 AIV，每 AIV 独占 192 KB UB）上写向量算子时，数据装不下 188 KB 可用 UB 为什么必须切流式路径并开双缓冲（94 KB × 2）？开双缓冲的代价与前提是什么？',
        'When writing a vector kernel on Huawei Ascend 910B2 (24 AIC / 48 AIV, 192 KB UB per AIV), why switch to streaming with double buffering (94 KB × 2) when tensors exceed 188 KB usable UB, and what is the tradeoff?'
      ),
      options: [
        bi('UB 会自动把溢出数据换出到 L2 Cache，开双缓冲只是为了代码更整洁。', 'UB automatically spills overflows to L2 Cache; double buffering is purely stylistic.'),
        bi('AIV 只能算 UB 里的数且无自动 Cache，必须手写 MTE2 搬入 → Vector 计算 → MTE3 写出三段式；开双缓冲把 UB 对半切（每块约 94 KB）换取搬运与计算重叠隐藏延迟，代价是单块可用容量减半、块数增多并增加同步点。', 'AIV only computes on UB with no automatic cache, requiring explicit MTE2 → Vector → MTE3 stages; halving UB to ~94 KB × 2 overlaps transfer and compute, at the cost of half tile size, more tiles, and extra sync points.'),
        bi('开双缓冲会让 AIC 矩阵核自动接管所有逐元素运算。', 'Double buffering lets AIC matrix cores automatically take over elementwise ops.'),
        bi('因为输入和输出可以共用同一块 UB 地址，双缓冲不会减少单块可用字节数。', 'Input and output share the same UB buffer, so double buffering does not shrink per-tile capacity.')
      ],
      answer: 1,
      oneLine: bi(
        '昇腾 UB（192 KB，可用 ~188 KB）没有自动 Cache，输入输出同占 UB；切 94 KB × 2 双缓冲让 MTE2 / 计算 / MTE3 三条独立硬件通道重叠跑满，代价是单块减半（装得下时优先走单块免同步开销）。',
        'Ascend’s 192 KB UB (~188 KB usable) has no automatic cache and holds both inputs and outputs; 94 KB × 2 double buffering overlaps MTE2/Compute/MTE3 at the cost of half tile size (use single-tile when it fits).'
      ),
      deep: bi(
        '以 3 个 tile 各 1 µs 为例：不重叠串行需 9 µs（每单元空等 6 µs），双缓冲重叠后仅需 5 µs（只剩首尾灌满与排空气泡）。但输入输出同时占 UB，若小形状（如 8192×16）通过优化布局能塞进单块 188 KB，走单块路径省掉切块同步反而从 9.160 µs 降到 6.640 µs（1.38×）。',
        'For three 1 µs tiles, serial execution takes 9 µs vs 5 µs with double-buffered overlap. Yet if a shape fits inside 188 KB (inputs + outputs), taking the single-tile path avoids tiling barriers altogether (e.g., 9.160 → 6.640 µs).'
      ),
      review: { view: 'compare', params: { tab: 'matrix', dim: 'mem' }, label: bi('复习：本页维度 2 存储与三段流水 →', 'Review: Dim 2 Memory & 3-Stage Pipeline →') }
    },
    {
      id: 10,
      axis: 4,
      topic: bi('去 PIPE_ALL 与 32B 缓存行伪共享', 'Removing PIPE_ALL & 32B False Sharing'),
      stem: bi(
        '昇腾真机调优中有两个经典反直觉实测：① 910B2 上把分核上限从 48 核降到 12 核，耗时反而从 12.62 µs 降到 3.08 µs（快 4 倍）；② 910C A3 上把内循环 4 次 PipeBarrier<PIPE_ALL>() 替换成细粒度同步后明显提速。两者的底层根因分别是什么？',
        'Two classic counter-intuitive Ascend real-hardware results: (1) cutting cores from 48 to 12 on 910B2 sped up a kernel 4× (12.62 → 3.08 µs); (2) replacing 4× PipeBarrier<PIPE_ALL>() in the inner loop on 910C A3 sped it up noticeably. What are the two root causes?'
      ),
      options: [
        bi('① 32B 缓存行伪共享：8 个 fp32 挤同一条 32B 缓存行，48 核每核不足 8 行导致多核抢同一缓存行被迫串行；② PIPE_ALL 会粗暴冲刷全部硬件流水线打断 MTE2/MTE3 双缓冲重叠，应改为定向 PIPE_V + SetFlag/WaitFlag（V_S/S_V）放行异步流水。', '(1) 32B cache-line false sharing: 8 fp32s share one 32B line, so <8 rows/core serialized 48 cores; (2) PIPE_ALL flushes every pipeline and kills MTE2/MTE3 double-buffer overlap—replace it with targeted PIPE_V + SetFlag/WaitFlag (V_S/S_V).'),
        bi('① 910B2 只有 12 个物理核能同时供电；② PIPE_ALL 是编译警告开关，与运行时流水线无关。', '(1) 910B2 can only power 12 cores at once; (2) PIPE_ALL is only a compiler warning flag.'),
        bi('① 48 核触发了 HBM 过温降频；② SetFlag/WaitFlag 会关闭双缓冲以节省带宽。', '(1) 48 cores triggered HBM thermal throttling; (2) SetFlag/WaitFlag disables double buffering to save bandwidth.'),
        bi('① 这只是 CPU 计时抖动，芯片纯耗时没有变化；② 应该在每行计算后多加几个 PIPE_ALL 保证精度。', '(1) That was pure CPU timer noise; (2) adding more PIPE_ALL barriers improves both speed and accuracy.')
      ],
      answer: 0,
      oneLine: bi(
        '48 核慢 4 倍是每核写 <8 个 fp32 撞上 32B 缓存行伪共享（须动态对齐 8 行倍数）；去 PIPE_ALL 改细粒度 PIPE_V + SetFlag/WaitFlag 则消掉全局气泡、保住 depth-2 双缓冲重叠（h3_mod_v2 实测 0.4997 → 0.466 ms）。',
        '48 cores ran 4× slower due to 32B cache-line false sharing (<8 fp32 rows/core); replacing PIPE_ALL with targeted PIPE_V + SetFlag/WaitFlag eliminates global bubbles and preserves depth-2 UB overlap (0.4997 → 0.466 ms).'
      ),
      deep: bi(
        '在 910B2 上，rstd 每行 4B，32B 缓存行恰好装 8 行；多核同写同一条缓存行时硬件必须串行化所有权。在 910C A3（Ascend910_9362，实测单 Die BF16 Roofline 232–248 TFLOPS）上，h3_mod_v2 先用 Duplicate 清零 8 通道归约缓冲，再用 3 次 PIPE_V 与 1 对 HardEvent::V_S/S_V 取代 4 次 PIPE_ALL，msprof op 实测纯耗时 463.8 µs、vec 占比 94.7%。',
        'On 910B2, 8 fp32 rstd values share a 32B cache line, forcing hardware ownership serialization when cores split finer than 8 rows. On 910C A3 (measured 232–248 TFLOPS/die), h3_mod_v2 zero-inits the 8-lane reduction buffer and replaces 4× PIPE_ALL with 3× PIPE_V + one V_S/S_V handshake, achieving 463.8 µs (94.7% vec) in msprof op.'
      ),
      review: { view: 'compare', params: { tab: 'matrix', dim: 'pitfalls' }, label: bi('复习：本页维度 3 真机踩坑实录 →', 'Review: Dim 3 Real-HW Pitfalls →') }
    }
  ];

  /* ==================== RADAR SVG (GENEROUS VIEWBOX — ZERO CLIPPING) ==================== */
  function buildRadarSvg(axisScores, t) {
    const e = window.NVAtlas.esc;
    const cx = 250;
    const cy = 160;
    const maxR = 78;
    const n = QUIZ_AXES.length;
    const angleFor = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const pt = (i, r) => [
      +(cx + Math.cos(angleFor(i)) * r).toFixed(1),
      +(cy + Math.sin(angleFor(i)) * r).toFixed(1)
    ];

    const rings = [0.33, 0.66, 1].map((frac) => {
      const pts = QUIZ_AXES.map((_, i) => pt(i, maxR * frac).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="var(--divider)" stroke-width="1"/>`;
    }).join('');

    const spokes = QUIZ_AXES.map((_, i) => {
      const [x, y] = pt(i, maxR);
      return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--divider)" stroke-width="1"/>`;
    }).join('');

    const dataPts = axisScores.map((ratio, i) => pt(i, Math.max(14, maxR * ratio)).join(',')).join(' ');
    const dots = axisScores.map((ratio, i) => {
      const [x, y] = pt(i, Math.max(14, maxR * ratio));
      return `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--nv-green)" stroke="var(--background)" stroke-width="1.5"/>`;
    }).join('');

    const labels = QUIZ_AXES.map((lbl, i) => {
      const [x, y] = pt(i, maxR + 20);
      const anchor = Math.abs(x - cx) < 16 ? 'middle' : (x < cx ? 'end' : 'start');
      const dy = y < cy - 50 ? -6 : (y > cy + 50 ? 10 : 4);
      return `<text x="${x}" y="${y + dy}" text-anchor="${anchor}" font-size="11.5" font-weight="650" fill="var(--foreground)">${e(t(lbl))}</text>`;
    }).join('');

    return `<svg class="mod-cmp-radar-svg" viewBox="0 0 500 320" role="img" aria-label="${e(t('AI Infra 面试五维能力雷达图', '5-axis AI Infra competency radar chart'))}">
      ${rings}
      ${spokes}
      <polygon points="${dataPts}" fill="color-mix(in srgb, var(--nv-green) 24%, transparent)" stroke="var(--nv-green)" stroke-width="2.2"/>
      ${dots}
      ${labels}
    </svg>`;
  }

  /* ==================== OFFICIAL FIGURE SLOT RENDERER ==================== */
  function buildOfficialFigureCard(figDef, ctx) {
    const { t, esc } = ctx;
    const card = document.createElement('article');
    card.className = 'mod-cmp-official-card';
    card.dataset.vendor = figDef.vendor;
    card.dataset.figId = figDef.figId;

    const head = document.createElement('div');
    head.className = 'mod-cmp-official-head';
    head.innerHTML = `<h3 class="mod-cmp-official-title">${esc(t(figDef.title))}</h3>`;
    card.append(head);

    const sub = document.createElement('p');
    sub.className = 'mod-cmp-official-sub';
    sub.textContent = t(figDef.subtitle);
    card.append(sub);

    const slot = document.createElement('div');
    slot.className = 'mod-cmp-official-slot';
    slot.dataset.officialSlot = figDef.figId;

    // Auto-wire to window.NVAtlas.ui.officialFigure when W0 merges the official figure registry
    let renderedOfficial = false;
    const officialFn = window.NVAtlas?.ui?.officialFigure;
    if (typeof officialFn === 'function') {
      const opts = {
        id: figDef.figId,
        figId: figDef.figId,
        lang: ctx.lang,
        title: t(figDef.title),
        sourceUrl: t(figDef.sourceUrl),
        sourceLabel: t(figDef.sourceLabel)
      };
      let res = null;
      try { res = officialFn(figDef.figId, opts); } catch { /* Try object-arg form next */ }
      if (!res) {
        try { res = officialFn(opts); } catch { /* Use clean fallback below */ }
      }
      if (res instanceof Node) {
        slot.append(res);
        renderedOfficial = true;
      } else if (typeof res === 'string' && res.trim()) {
        slot.innerHTML = res;
        renderedOfficial = true;
      }
    }

    if (!renderedOfficial) {
      const chain = document.createElement('div');
      chain.className = 'mod-cmp-flow-chain';
      chain.setAttribute('aria-label', t(figDef.title));
      figDef.flow.forEach((step, idx) => {
        const pair = document.createElement('span');
        pair.className = 'mod-cmp-flow-step';
        if (idx > 0) {
          const arr = document.createElement('span');
          arr.className = 'mod-cmp-flow-arrow';
          arr.setAttribute('aria-hidden', 'true');
          arr.textContent = '→';
          pair.append(arr);
        }
        const node = document.createElement('span');
        node.className = 'mod-cmp-flow-node';
        if (step.hi) node.dataset.hi = step.hi;
        node.textContent = t(step.text);
        pair.append(node);
        chain.append(pair);
      });
      slot.append(chain);
    }

    card.append(slot);

    const foot = document.createElement('div');
    foot.className = 'mod-cmp-official-foot';
    const srcLink = document.createElement('a');
    srcLink.className = 'mod-cmp-official-link';
    srcLink.href = t(figDef.sourceUrl);
    srcLink.target = '_blank';
    srcLink.rel = 'noopener';
    srcLink.textContent = t(figDef.sourceLabel);

    foot.append(srcLink);
    card.append(foot);
    return card;
  }

  /* ==================== DIMENSION VISUAL RENDERERS (HTML/CSS ZERO-CLIP) ==================== */
  function buildDimensionVisual(visual, ctx) {
    const { t, esc } = ctx;
    if (!visual) return null;

    if (visual.type === 'strip') {
      const grid = document.createElement('div');
      grid.className = 'mod-cmp-visual-strip';
      for (const cell of visual.cells) {
        const box = document.createElement('div');
        box.className = 'mod-cmp-vis-cell';
        box.dataset.vendor = cell.vendor;
        box.innerHTML =
          `<div class="mod-cmp-vis-title">${esc(t(cell.title))}</div>` +
          `<div class="mod-cmp-metric-row">${cell.pills.map((p) => (
            `<span class="mod-cmp-metric-pill"${p.tone ? ` data-tone="${p.tone}"` : ''}>${esc(p.text)}</span>`
          )).join('')}</div>` +
          `<p class="mod-cmp-vis-note">${esc(t(cell.note))}</p>`;
        grid.append(box);
      }
      return grid;
    }

    if (visual.type === 'memory_pipe') {
      const wrap = document.createElement('div');
      wrap.style.display = 'grid';
      wrap.style.gap = '10px';

      const strip = document.createElement('div');
      strip.className = 'mod-cmp-visual-strip';
      const memCells = [
        {
          vendor: 'nv',
          title: bi('NVIDIA · 硬件托管 + TMA 异步', 'NVIDIA · HW Cache + Async TMA'),
          pills: [{ text: 'L1/SMEM ≤ 228 KB' }, { text: 'TMEM 256 KB', tone: 'good' }],
          note: bi('HBM → 硬件 L2 → L1/SMEM + TMA 多维搬运 → RF/TMEM。', 'HBM → HW L2 → L1/SMEM + TMA N-D DMA → RF/TMEM.')
        },
        {
          vendor: 'tpu',
          title: bi('Google TPU · 零硬件 Cache 显式 DMA', 'Google TPU · Cacheless Explicit DMA'),
          pills: [{ text: 'Zero HW Cache', tone: 'good' }, { text: 'XLA VMEM DMA' }],
          note: bi('HBM → XLA 静态异步 DMA → 显式 VMEM → VPU ↔ MXU。', 'HBM → XLA Static Async DMA → Explicit VMEM → VPU ↔ MXU.')
        },
        {
          vendor: 'ascend',
          title: bi('华为昇腾 · 三段搬运 + 94 KB×2 双缓冲', 'Ascend · 3-Stage + 94 KB×2 Double Buffer'),
          pills: [{ text: 'UB 192 KB (188 usable)' }, { text: '94 KB × 2 DB', tone: 'warn' }],
          note: bi('GM (HBM) / 192 MB L2 → MTE2 → UB → Vector/Cube → MTE3。', 'GM (HBM) / 192 MB L2 → MTE2 → UB → Vector/Cube → MTE3.')
        }
      ];
      for (const cell of memCells) {
        const box = document.createElement('div');
        box.className = 'mod-cmp-vis-cell';
        box.dataset.vendor = cell.vendor;
        box.innerHTML =
          `<div class="mod-cmp-vis-title">${esc(t(cell.title))}</div>` +
          `<div class="mod-cmp-metric-row">${cell.pills.map((p) => (
            `<span class="mod-cmp-metric-pill"${p.tone ? ` data-tone="${p.tone}"` : ''}>${esc(p.text)}</span>`
          )).join('')}</div>` +
          `<p class="mod-cmp-vis-note">${esc(t(cell.note))}</p>`;
        strip.append(box);
      }

      const pipe = document.createElement('div');
      pipe.className = 'mod-cmp-pipe-box';
      pipe.innerHTML =
        `<div class="mod-cmp-pipe-head">` +
          `<span>${esc(t('昇腾 CopyIn → Compute → CopyOut 双缓冲重叠排程（3 Tile：串行 9 µs → 重叠 5 µs）', 'Ascend CopyIn → Compute → CopyOut Double-Buffer Overlap (3 Tiles: 9 µs serial → 5 µs overlapped)'))}</span>` +
          `<span class="v2-badge v2-badge-orange">UB 94 KB × 2</span>` +
        `</div>` +
        `<div class="mod-cmp-pipe-grid" role="table" aria-label="${esc(t('双缓冲三流水时序表', 'Double-buffered 3-stage pipeline timeline'))}">` +
          `<span class="mod-cmp-pipe-lbl">${esc(t('通道 / 拍', 'Unit / T'))}</span>` +
          `<span class="mod-cmp-pipe-slot">T1</span><span class="mod-cmp-pipe-slot">T2</span><span class="mod-cmp-pipe-slot">T3</span><span class="mod-cmp-pipe-slot">T4</span><span class="mod-cmp-pipe-slot">T5</span>` +
          `<span class="mod-cmp-pipe-lbl">MTE2 In</span>` +
          `<span class="mod-cmp-pipe-slot" data-on="mte2">Tile 0</span><span class="mod-cmp-pipe-slot" data-on="mte2">Tile 1</span><span class="mod-cmp-pipe-slot" data-on="mte2">Tile 2</span><span class="mod-cmp-pipe-slot">—</span><span class="mod-cmp-pipe-slot">—</span>` +
          `<span class="mod-cmp-pipe-lbl">Compute</span>` +
          `<span class="mod-cmp-pipe-slot">—</span><span class="mod-cmp-pipe-slot" data-on="vec">Tile 0</span><span class="mod-cmp-pipe-slot" data-on="vec">Tile 1</span><span class="mod-cmp-pipe-slot" data-on="vec">Tile 2</span><span class="mod-cmp-pipe-slot">—</span>` +
          `<span class="mod-cmp-pipe-lbl">MTE3 Out</span>` +
          `<span class="mod-cmp-pipe-slot">—</span><span class="mod-cmp-pipe-slot">—</span><span class="mod-cmp-pipe-slot" data-on="mte3">Tile 0</span><span class="mod-cmp-pipe-slot" data-on="mte3">Tile 1</span><span class="mod-cmp-pipe-slot" data-on="mte3">Tile 2</span>` +
        `</div>`;

      wrap.append(strip, pipe);
      return wrap;
    }

    if (visual.type === 'fit_bars') {
      const grid = document.createElement('div');
      grid.className = 'mod-cmp-fit-grid';
      for (const row of visual.items) {
        const card = document.createElement('div');
        card.className = 'mod-cmp-fit-item';
        const bars = [
          { vid: 'nv', name: 'NV', val: row.nv },
          { vid: 'tpu', name: 'TPU', val: row.tpu },
          { vid: 'ascend', name: 'ASC', val: row.asc }
        ];
        card.innerHTML =
          `<div class="mod-cmp-fit-label">${esc(t(row.label))}</div>` +
          bars.map((b) => (
            `<div class="mod-cmp-mini-bar">` +
              `<span>${b.name}</span>` +
              `<div class="mod-cmp-mini-track"><div class="mod-cmp-mini-fill" data-vendor="${b.vid}" style="width:${b.val}%"></div></div>` +
              `<span class="tabular-nums">${b.val}</span>` +
            `</div>`
          )).join('');
        grid.append(card);
      }
      return grid;
    }

    return null;
  }

  /* ==================== MODULE STATE & RENDERING ==================== */
  const state = {
    tab: 'matrix',
    dim: 'all',
    wl: { ...DEFAULT_WL },
    q: 1,
    answers: {},
    showSummary: false
  };

  function syncFromParams(params) {
    const tab = params.tab && VALID_TABS.has(params.tab) ? params.tab : 'matrix';
    const dim = params.dim && VALID_DIMS.has(params.dim) ? params.dim : 'all';
    const wl = parseWlParam(params.wl);
    const qNum = Number(params.q);
    const q = Number.isInteger(qNum) && qNum >= 1 && qNum <= QUIZ_ITEMS.length ? qNum : 1;
    state.tab = tab;
    state.dim = dim;
    state.wl = wl;
    state.q = q;
  }

  function pushStateParams(ctx) {
    const patch = { tab: state.tab };
    patch.dim = state.tab === 'matrix' ? state.dim : null;
    patch.wl = state.tab === 'selector' ? serializeWlParam(state.wl) : null;
    patch.q = state.tab === 'quiz' ? String(state.q) : null;
    ctx.setParams(patch);
  }

  function renderMatrix(container, ctx) {
    const { t, esc } = ctx;

    // Official Architecture Figure 3-Column Showcase (auto-hooks into NVAtlas.ui.officialFigure)
    const officialGrid = document.createElement('section');
    officialGrid.className = 'mod-cmp-official-grid';
    officialGrid.setAttribute('aria-label', t('三家官方架构原图与数据通路', 'Official 3-vendor architecture diagrams & dataflows'));
    for (const figDef of OFFICIAL_FIGURES) {
      officialGrid.append(buildOfficialFigureCard(figDef, ctx));
    }

    const filterItems = [
      { id: 'all', label: bi('全部 6 维', 'All 6 Dims') },
      ...DIMENSIONS.map((d) => ({ id: d.id, label: bi(`${d.num} · ${d.label.zh}`, `${d.num} · ${d.label.en}`) }))
    ];
    const filterRow = document.createElement('div');
    filterRow.className = 'mod-cmp-filter-row';
    filterRow.append(ctx.atlas.ui.pills({
      items: filterItems,
      active: state.dim,
      ariaLabel: bi('筛选对照维度', 'Filter comparison dimensions'),
      onSelect(id) {
        state.dim = id;
        pushStateParams(ctx);
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      }
    }));

    const list = document.createElement('div');
    list.className = 'mod-cmp-dim-list';
    const visibleDims = state.dim === 'all' ? DIMENSIONS : DIMENSIONS.filter((d) => d.id === state.dim);

    for (const dim of visibleDims) {
      const sec = document.createElement('section');
      sec.className = 'mod-cmp-dim';
      sec.dataset.dim = dim.id;

      const head = document.createElement('div');
      head.className = 'mod-cmp-dim-head';
      const titleWrap = document.createElement('div');
      titleWrap.className = 'mod-cmp-dim-title-wrap';
      titleWrap.innerHTML =
        `<span class="mod-cmp-dim-num">${esc(dim.num)}</span>` +
        `<h3>${esc(t(dim.title))}</h3>`;
      head.append(titleWrap);
      sec.append(head);

      const takeaway = document.createElement('p');
      takeaway.className = 'mod-cmp-dim-takeaway';
      takeaway.textContent = t(dim.takeaway);
      sec.append(takeaway);

      const visualEl = buildDimensionVisual(dim.visual, ctx);
      if (visualEl) sec.append(visualEl);

      const cols = document.createElement('div');
      cols.className = 'mod-cmp-cols';
      for (const vid of ['nv', 'tpu', 'ascend']) {
        const cData = dim.cols[vid];
        const col = document.createElement('div');
        col.className = 'mod-cmp-col';
        col.dataset.vendor = vid;
        col.innerHTML =
          `<div class="mod-cmp-col-head">` +
            `<span class="mod-cmp-col-vendor">${esc(t(VENDORS[vid].name))}</span>` +
            `<span class="mod-cmp-col-tag">${esc(cData.tag)}</span>` +
          `</div>` +
          `<p class="mod-cmp-col-lead">${esc(t(cData.lead))}</p>` +
          `<ul class="mod-cmp-bullets">${cData.bullets.map((b) => `<li>${t(b)}</li>`).join('')}</ul>` +
          (cData.provenance ? `<p class="mod-cmp-provenance">${esc(t(cData.provenance))}</p>` : '');
        cols.append(col);
      }
      sec.append(cols);

      if (dim.jump || dim.id === 'interconnect') {
        const foot = document.createElement('div');
        foot.className = 'mod-cmp-dim-foot';
        if (dim.id === 'interconnect') {
          const tpuLink = document.createElement('a');
          tpuLink.className = 'v2-btn';
          tpuLink.href = ctx.sisterUrl({ focus: 'system', m: 4 });
          tpuLink.target = '_blank';
          tpuLink.rel = 'noopener';
          tpuLink.textContent = t('在 TPU 姐妹站看 Pod 拓扑 ↗', 'Open TPU Pod Topology ↗');
          foot.append(tpuLink);
        }
        if (dim.jump) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'v2-btn';
          btn.textContent = t(dim.jump.label);
          btn.addEventListener('click', () => ctx.atlas.setView(dim.jump.view, dim.jump.params));
          foot.append(btn);
        }
        sec.append(foot);
      }
      list.append(sec);
    }

    container.append(officialGrid, filterRow, list);
  }

  function renderSelector(container, ctx) {
    const { t, esc } = ctx;
    const ev = evaluateSelector(state.wl);

    const layout = document.createElement('div');
    layout.className = 'mod-cmp-selector-layout';

    const controls = document.createElement('section');
    controls.className = 'mod-cmp-controls';
    for (const grp of SELECTOR_GROUPS) {
      const wrap = document.createElement('div');
      wrap.className = 'mod-cmp-group';
      const lbl = document.createElement('div');
      lbl.className = 'mod-cmp-group-label';
      lbl.textContent = t(grp.label);
      wrap.append(lbl, ctx.atlas.ui.pills({
        items: grp.options,
        active: state.wl[grp.key],
        ariaLabel: grp.label,
        onSelect(val) {
          state.wl = { ...state.wl, [grp.key]: val };
          pushStateParams(ctx);
          renderAll(container.closest('.mod-cmp').parentElement, ctx);
        }
      }));
      controls.append(wrap);
    }

    const result = document.createElement('div');
    result.className = 'mod-cmp-result';

    const scoreBox = document.createElement('section');
    scoreBox.className = 'mod-cmp-scores';
    const scoreHead = document.createElement('div');
    scoreHead.className = 'v2-card-head';
    scoreHead.innerHTML = `<h3>${esc(t('三家匹配度评估', '3-Vendor Match Score'))}</h3>`;
    scoreHead.append(ctx.atlas.ui.badge(bi('权衡模型 · 非绝对跑分', 'Tradeoff Model · Not Raw Score'), 'neutral'));
    scoreBox.append(scoreHead);

    for (let i = 0; i < ev.ranked.length; i++) {
      const vid = ev.ranked[i];
      const sc = ev.norm[vid];
      const row = document.createElement('div');
      row.className = 'mod-cmp-score-row';
      row.innerHTML =
        `<div class="mod-cmp-score-meta">` +
          `<span class="mod-cmp-score-name">${esc(t(VENDORS[vid].name))}` +
          (i === 0 ? ` <span class="v2-badge v2-badge-${VENDORS[vid].tone}">${esc(t('首选匹配', 'Top Match'))}</span>` : '') +
          `</span>` +
          `<span class="mod-cmp-score-num tabular-nums">${sc} / 100</span>` +
        `</div>` +
        `<div class="mod-cmp-score-track"><div class="mod-cmp-score-fill" data-vendor="${vid}" style="width:${sc}%"></div></div>`;
      scoreBox.append(row);
    }
    result.append(scoreBox);

    const recGrid = document.createElement('div');
    recGrid.className = 'mod-cmp-rec-grid';
    for (let i = 0; i < 2; i++) {
      const vid = ev.ranked[i];
      const card = document.createElement('article');
      card.className = 'mod-cmp-rec-card';
      card.dataset.rank = String(i + 1);
      card.dataset.vendor = vid;

      const head = document.createElement('div');
      head.className = 'mod-cmp-rec-head';
      const titleBox = document.createElement('div');
      titleBox.innerHTML =
        `<h3>${esc(i === 0 ? t('首选方案：', 'Primary Pick: ') : t('备选方案：', 'Runner-Up: '))}${esc(t(VENDORS[vid].name))}</h3>` +
        `<div class="mod-cmp-rec-sku">${esc(ev.skuByVendor[vid])}</div>`;
      head.append(titleBox, ctx.atlas.ui.badge(`${ev.norm[vid]} / 100`, VENDORS[vid].tone));
      card.append(head);

      const split = document.createElement('div');
      split.className = 'mod-cmp-rec-split';
      split.innerHTML =
        `<div class="mod-cmp-rec-box" data-kind="why">` +
          `<h4>${esc(t('为什么推荐', 'Why It Fits'))}</h4>` +
          `<ul class="mod-cmp-bullets">${ev.reasons[vid].map((r) => `<li>${esc(t(r))}</li>`).join('')}</ul>` +
        `</div>` +
        `<div class="mod-cmp-rec-box" data-kind="warn">` +
          `<h4>${esc(t('需要注意的 2 个坑', '2 Pitfalls to Watch'))}</h4>` +
          `<ul class="mod-cmp-bullets">${ev.pitfalls[vid].map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul>` +
        `</div>`;
      card.append(split);

      const acts = document.createElement('div');
      acts.className = 'mod-cmp-rec-actions';
      const linkInfo = ev.links[vid];
      const roofBtn = document.createElement('button');
      roofBtn.type = 'button';
      roofBtn.className = i === 0 ? 'v2-btn v2-btn-primary' : 'v2-btn';
      roofBtn.textContent = t('去 Roofline 沙盒验证 →', 'Verify in Roofline Lab →');
      roofBtn.addEventListener('click', () => ctx.atlas.setView('roofline', linkInfo.roofline));
      acts.append(roofBtn);

      const scaleBtn = document.createElement('button');
      scaleBtn.type = 'button';
      scaleBtn.className = 'v2-btn';
      scaleBtn.textContent = t('查看 Scale-Up 域 →', 'Open Scale-Up Domain →');
      scaleBtn.addEventListener('click', () => ctx.atlas.setView('scaleup', linkInfo.scaleup));
      acts.append(scaleBtn);

      if (vid === 'tpu') {
        const sisterA = document.createElement('a');
        sisterA.className = 'v2-btn';
        sisterA.href = ctx.sisterUrl(linkInfo.sister);
        sisterA.target = '_blank';
        sisterA.rel = 'noopener';
        sisterA.textContent = t('打开 TPU 姐妹站 ↗', 'Open TPU Sister Atlas ↗');
        acts.append(sisterA);
      }
      card.append(acts);
      recGrid.append(card);
    }

    result.append(recGrid);
    layout.append(controls, result);
    container.append(layout);
  }

  function computeQuizStats() {
    let answered = 0;
    let correct = 0;
    const axisTotals = [0, 0, 0, 0, 0];
    const axisRight = [0, 0, 0, 0, 0];

    for (const item of QUIZ_ITEMS) {
      axisTotals[item.axis] += 1;
      if (state.answers[item.id] !== undefined) {
        answered += 1;
        if (state.answers[item.id] === item.answer) {
          correct += 1;
          axisRight[item.axis] += 1;
        }
      }
    }
    const axisRatios = axisTotals.map((tot, idx) => (tot > 0 ? axisRight[idx] / tot : 0));
    return { answered, correct, total: QUIZ_ITEMS.length, axisRight, axisTotals, axisRatios };
  }

  function renderQuiz(container, ctx) {
    const { t, esc } = ctx;
    const stats = computeQuizStats();
    const shell = document.createElement('div');
    shell.className = 'mod-cmp-quiz-shell';

    const top = document.createElement('div');
    top.className = 'mod-cmp-quiz-top';

    const nav = document.createElement('div');
    nav.className = 'mod-cmp-q-nav';
    nav.setAttribute('role', 'navigation');
    nav.setAttribute('aria-label', t('题目跳转', 'Question navigation'));

    for (const item of QUIZ_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mod-cmp-q-dot';
      btn.textContent = String(item.id);
      if (state.answers[item.id] !== undefined) {
        btn.dataset.state = state.answers[item.id] === item.answer ? 'correct' : 'wrong';
      }
      if (!state.showSummary && state.q === item.id) {
        btn.setAttribute('aria-current', 'step');
      }
      btn.addEventListener('click', () => {
        state.q = item.id;
        state.showSummary = false;
        pushStateParams(ctx);
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      });
      nav.append(btn);
    }

    const rightStats = document.createElement('div');
    rightStats.className = 'mod-cmp-quiz-stats';
    rightStats.append(
      ctx.atlas.ui.badge(
        bi(`已答 ${stats.answered}/${stats.total} · 答对 ${stats.correct}`, `Answered ${stats.answered}/${stats.total} · Score ${stats.correct}`),
        stats.answered === stats.total && stats.correct >= 8 ? 'green' : 'blue'
      )
    );

    const summaryBtn = document.createElement('button');
    summaryBtn.type = 'button';
    summaryBtn.className = state.showSummary ? 'v2-btn v2-btn-primary' : 'v2-btn';
    summaryBtn.textContent = state.showSummary
      ? t('返回当前题目', 'Back to Question')
      : t('能力雷达 / 得分卡', 'Radar & Score Card');
    summaryBtn.addEventListener('click', () => {
      state.showSummary = !state.showSummary;
      renderAll(container.closest('.mod-cmp').parentElement, ctx);
    });
    rightStats.append(summaryBtn);

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'v2-btn';
    resetBtn.textContent = t('一键重测', 'Reset Quiz');
    resetBtn.addEventListener('click', () => {
      state.answers = {};
      state.q = 1;
      state.showSummary = false;
      pushStateParams(ctx);
      renderAll(container.closest('.mod-cmp').parentElement, ctx);
    });
    rightStats.append(resetBtn);

    top.append(nav, rightStats);
    shell.append(top);

    if (state.showSummary) {
      const sum = document.createElement('section');
      sum.className = 'mod-cmp-summary';

      const radarWrap = document.createElement('div');
      radarWrap.className = 'mod-cmp-radar-wrap';
      radarWrap.innerHTML = buildRadarSvg(stats.axisRatios, t);
      sum.append(radarWrap);

      const info = document.createElement('div');
      info.className = 'mod-cmp-summary-info';
      const tier = stats.correct >= 9
        ? bi('系统架构稳健：可直接应对 AI Infra 高阶深挖', 'Strong Infra Mastery: Ready for Deep Architecture Rounds')
        : (stats.correct >= 6
          ? bi('主线清晰：补齐下方薄弱维度即可稳过一面二面', 'Solid Core: Close the Gaps Below to Lock In Loops')
          : bi('建议先按下方跳转复习核心模块再重测一次', 'Review the Linked Modules Below and Retake Once'));
      info.innerHTML =
        `<div>` +
          `<div class="v2-badge v2-badge-green tabular-nums">${esc(t(`总分 ${stats.correct} / ${stats.total}`, `Score ${stats.correct} / ${stats.total}`))}</div>` +
          `<h3>${esc(t(tier))}</h3>` +
        `</div>`;

      const axisList = document.createElement('div');
      axisList.className = 'mod-cmp-axis-list';
      const axisLinks = [
        { view: 'evolution', params: { gen: 'blackwell' }, label: bi('去演进/精度复习 →', 'Review Arch/FP4 →') },
        { view: 'roofline', params: { vendor: 'nv', chip: 'h100-sxm' }, label: bi('去 Roofline 复习 →', 'Review Roofline →') },
        { view: 'roofline', params: { vendor: 'nv', chip: 'b200-sxm', bs: '256' }, label: bi('去推理经济学复习 →', 'Review Decode Econ →') },
        { view: 'scaleup', params: { dom: 'nvl72' }, label: bi('去 Scale-Up 复习 →', 'Review Scale-Up →') },
        { view: 'compare', params: { tab: 'matrix', dim: 'pitfalls' }, label: bi('去昇腾真机踩坑复习 →', 'Review Ascend Pitfalls →') }
      ];

      QUIZ_AXES.forEach((axLbl, idx) => {
        const row = document.createElement('div');
        row.className = 'mod-cmp-axis-row';
        const left = document.createElement('span');
        left.innerHTML = `<strong>${esc(t(axLbl))}</strong> · <span class="tabular-nums">${stats.axisRight[idx]} / ${stats.axisTotals[idx]}</span>`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v2-btn';
        btn.textContent = t(axisLinks[idx].label);
        btn.addEventListener('click', () => {
          if (axisLinks[idx].view === 'compare') {
            state.tab = 'matrix';
            state.dim = axisLinks[idx].params.dim;
            state.showSummary = false;
            pushStateParams(ctx);
            renderAll(container.closest('.mod-cmp').parentElement, ctx);
          } else {
            ctx.atlas.setView(axisLinks[idx].view, axisLinks[idx].params);
          }
        });
        row.append(left, btn);
        axisList.append(row);
      });

      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'v2-btn v2-btn-primary';
      retryBtn.style.justifySelf = 'start';
      retryBtn.textContent = t('清空记录并一键重测', 'Clear Answers & Retake');
      retryBtn.addEventListener('click', () => {
        state.answers = {};
        state.q = 1;
        state.showSummary = false;
        pushStateParams(ctx);
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      });

      info.append(axisList, retryBtn);
      sum.append(info);
      shell.append(sum);
      container.append(shell);
      return;
    }

    const item = QUIZ_ITEMS[state.q - 1];
    const picked = state.answers[item.id];
    const hasAnswered = picked !== undefined;
    const isCorrect = picked === item.answer;

    const card = document.createElement('article');
    card.className = 'mod-cmp-quiz-card';

    const meta = document.createElement('div');
    meta.className = 'mod-cmp-q-meta';
    meta.append(
      ctx.atlas.ui.badge(bi(`第 ${item.id} / ${QUIZ_ITEMS.length} 题 · ${item.topic.zh}`, `Q${item.id} / ${QUIZ_ITEMS.length} · ${item.topic.en}`), 'purple'),
      ctx.atlas.ui.badge(QUIZ_AXES[item.axis], 'neutral')
    );
    card.append(meta);

    const stem = document.createElement('h3');
    stem.className = 'mod-cmp-q-stem';
    stem.textContent = t(item.stem);
    card.append(stem);

    const optWrap = document.createElement('div');
    optWrap.className = 'mod-cmp-options';
    const keys = ['A', 'B', 'C', 'D'];

    item.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mod-cmp-opt';
      btn.disabled = hasAnswered;
      if (hasAnswered) {
        if (idx === item.answer) btn.dataset.result = 'correct';
        else if (idx === picked) btn.dataset.result = 'wrong';
      }
      btn.innerHTML =
        `<span class="mod-cmp-opt-key">${keys[idx]}</span>` +
        `<span>${esc(t(optText))}</span>`;
      btn.addEventListener('click', () => {
        state.answers[item.id] = idx;
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      });
      optWrap.append(btn);
    });
    card.append(optWrap);

    if (hasAnswered) {
      const exp = document.createElement('div');
      exp.className = 'mod-cmp-explain';
      exp.dataset.verdict = isCorrect ? 'correct' : 'wrong';

      const verdictBadge = ctx.atlas.ui.badge(
        isCorrect
          ? bi('回答正确', 'Correct')
          : bi(`正确答案：${keys[item.answer]}`, `Correct Answer: ${keys[item.answer]}`),
        isCorrect ? 'green' : 'orange'
      );

      const one = document.createElement('p');
      one.className = 'mod-cmp-explain-one';
      one.textContent = t('一句话标准答法：', 'One-Line Answer: ') + t(item.oneLine);

      const deep = document.createElement('p');
      deep.className = 'mod-cmp-explain-deep';
      deep.textContent = t(item.deep);

      const expFoot = document.createElement('div');
      expFoot.className = 'mod-cmp-explain-foot';
      const reviewBtn = document.createElement('button');
      reviewBtn.type = 'button';
      reviewBtn.className = 'v2-btn';
      reviewBtn.textContent = t(item.review.label);
      reviewBtn.addEventListener('click', () => {
        if (item.review.view === 'compare') {
          state.tab = 'matrix';
          state.dim = item.review.params.dim;
          pushStateParams(ctx);
          renderAll(container.closest('.mod-cmp').parentElement, ctx);
        } else {
          ctx.atlas.setView(item.review.view, item.review.params);
        }
      });
      expFoot.append(verdictBadge, reviewBtn);
      exp.append(expFoot, one, deep);
      card.append(exp);
    }

    const footer = document.createElement('div');
    footer.className = 'mod-cmp-q-footer';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'v2-btn';
    prevBtn.disabled = state.q <= 1;
    prevBtn.textContent = t('← 上一题', '← Previous');
    prevBtn.addEventListener('click', () => {
      if (state.q > 1) {
        state.q -= 1;
        pushStateParams(ctx);
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      }
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'v2-btn v2-btn-primary';
    if (state.q < QUIZ_ITEMS.length) {
      nextBtn.textContent = t('下一题 →', 'Next Question →');
      nextBtn.addEventListener('click', () => {
        state.q += 1;
        pushStateParams(ctx);
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      });
    } else {
      nextBtn.textContent = t('查看能力雷达与总分 →', 'View Competency Radar & Score →');
      nextBtn.addEventListener('click', () => {
        state.showSummary = true;
        renderAll(container.closest('.mod-cmp').parentElement, ctx);
      });
    }

    footer.append(prevBtn, nextBtn);
    card.append(footer);
    shell.append(card);
    container.append(shell);
  }

  function renderAll(root, ctx) {
    if (!root) return;
    const { t, esc } = ctx;
    const stats = computeQuizStats();

    const wrap = document.createElement('div');
    wrap.className = 'mod-cmp';

    const hero = document.createElement('section');
    hero.className = 'mod-cmp-hero';

    const tpuAction = document.createElement('a');
    tpuAction.className = 'v2-btn mod-cmp-hero-sister';
    tpuAction.href = ctx.sisterUrl({ focus: 'core', topic: 'nvidia' });
    tpuAction.target = '_blank';
    tpuAction.rel = 'noopener';
    tpuAction.textContent = t('TPU 姐妹站对照 ↗', 'TPU Sister Atlas ↗');

    hero.append(ctx.atlas.ui.header({
      title: bi('NVIDIA vs Google TPU vs 华为昇腾', 'NVIDIA vs Google TPU vs Huawei Ascend'),
      actions: [tpuAction]
    }));

    const thesis = document.createElement('p');
    thesis.className = 'mod-cmp-thesis';
    thesis.innerHTML = t(
      '<strong>总主线 · 每一层都在让计算压过搬数据</strong>：从晶体管乘加器、片上 SRAM（L1/TMEM · VMEM · 192 KB UB）到超节点 Scale-Up 域，三家硬件用不同取舍求解同一个问题。',
      '<strong>Core Thesis · Every layer exists to let compute outrun data movement</strong>: from MAC arrays and on-chip SRAM (L1/TMEM · VMEM · 192 KB UB) to rack-scale fabrics, all three architectures solve the same physics with distinct tradeoffs.'
    );
    hero.append(thesis);

    const subnav = document.createElement('div');
    subnav.className = 'mod-cmp-subnav';
    const tabsEl = document.createElement('div');
    tabsEl.className = 'mod-cmp-tabs';
    tabsEl.setAttribute('role', 'tablist');
    tabsEl.setAttribute('aria-label', t('三家对照子功能', 'Comparison sub-views'));

    const tabDefs = [
      { id: 'matrix', label: bi('6 维度架构对照', '6-Dim Matrix'), count: '6' },
      { id: 'selector', label: bi('硬件选型决策器', 'Workload Selector'), count: '3' },
      { id: 'quiz', label: bi('面试 10 题快检', '10-Q Rapid Check'), count: `${stats.answered}/10` }
    ];

    for (const td of tabDefs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mod-cmp-tab';
      btn.dataset.tab = td.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(state.tab === td.id));
      btn.innerHTML = `<span>${esc(t(td.label))}</span><span class="mod-cmp-tab-count tabular-nums">${esc(td.count)}</span>`;
      btn.addEventListener('click', () => {
        state.tab = td.id;
        if (td.id !== 'quiz') state.showSummary = false;
        pushStateParams(ctx);
        renderAll(root, ctx);
      });
      tabsEl.append(btn);
    }
    subnav.append(tabsEl);
    hero.append(subnav);
    wrap.append(hero);

    const body = document.createElement('div');
    body.className = 'mod-cmp';
    if (state.tab === 'matrix') renderMatrix(body, ctx);
    else if (state.tab === 'selector') renderSelector(body, ctx);
    else renderQuiz(body, ctx);

    wrap.append(body);
    root.replaceChildren(wrap);
  }

  window.NVAtlas?.registerModule(MODULE_ID, {
    order: 5,
    stub: false,
    label: bi('三家对照与自检', '3-Way & Quiz'),
    subtitle: bi(
      '「每一层都在让计算压过搬数据」：6 维度三家深度对照、硬件选型决策器与 AI Infra 面试 10 题快检。',
      '"Every layer lets compute outrun data movement": 6-dimension 3-vendor matrix, workload selector & 10-question interview check.'
    ),
    params: ['tab', 'dim', 'wl', 'q'],
    mount(root, ctx) {
      syncFromParams(ctx.params);
      renderAll(root, ctx);
    },
    update(root, ctx) {
      renderAll(root, ctx);
    },
    unmount(root) {
      if (root) root.replaceChildren();
    }
  });
})();
