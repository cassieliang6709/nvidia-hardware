/* Comprehensive MECE Bilingual AI Hardware Glossary (NVIDIA · Google TPU · Huawei Ascend).
 * Every term follows a strict 3-line MECE structure:
 *   1. what  — 1-sentence plain definition
 *   2. where — exact physical hardware layer
 *   3. code  — what programmers see / invoke in CUDA, Triton, PTX, XLA, or Ascend C
 * Backward-compatible `zh`, `en`, and `match` fields are preserved for legacy callers. */
(() => {
  'use strict';

  const CATEGORIES = [
    { id: 'chip', label: { zh: '芯片与系统封装', en: 'Chip, Package & System' }, tone: 'green' },
    { id: 'core', label: { zh: 'SM 与计算核内部', en: 'SM & Core Microarch' }, tone: 'blue' },
    { id: 'vendors', label: { zh: 'TPU 与华为昇腾', en: 'Google TPU & Ascend' }, tone: 'purple' },
    { id: 'compute', label: { zh: '精度与推理指标', en: 'Precision & Inference' }, tone: 'orange' }
  ];

  const RAW_TERMS = [
    /* ==================== 1. CHIP, PACKAGE & SYSTEM ==================== */
    {
      id: 'gpc',
      category: 'chip',
      term: 'GPC',
      full: { zh: 'Graphics Processing Cluster · 图形处理簇', en: 'Graphics Processing Cluster' },
      what: {
        zh: 'GPU 芯片内部最大的顶层计算分区，由多组 TPC 和数十个 SM 组成（如 GH100 含 8 个 GPC）。',
        en: 'The largest top-level compute partition inside a GPU die, grouping multiple TPCs and dozens of SMs (e.g., 8 GPCs on GH100).'
      },
      where: { zh: '芯片 Die 级（GPU Die → GPC → TPC → SM）', en: 'GPU Die level (Die → GPC → TPC → SM)' },
      code: {
        zh: 'Hopper 起 Thread Block Cluster 优先调度在同一个 GPC 内，以启用跨 SM 分布式共享内存（DSM）。',
        en: 'Since Hopper, a Thread Block Cluster schedules within one GPC to enable low-latency cross-SM Distributed SMEM.'
      }
    },
    {
      id: 'tpc',
      category: 'chip',
      term: 'TPC',
      full: { zh: 'Texture Processing Cluster · 纹理处理簇', en: 'Texture Processing Cluster' },
      what: {
        zh: 'GPC 内的二级硬件模块，通常打包 2 个 SM 及共享的纹理/几何调度前端。',
        en: 'A sub-cluster inside each GPC that typically pairs 2 SMs with shared texture and front-end scheduling logic.'
      },
      where: { zh: '芯片 Die 级（GPC → TPC → 2× SM）', en: 'GPU Die level (GPC → TPC → 2× SMs)' },
      code: {
        zh: '良率屏蔽（binning）按 TPC 粒度裁剪，这就是为何 H100 SXM5 启用 132 SM（66 TPC）而非满血 144 SM。',
        en: 'Die binning disables defective silicon at TPC granularity—explaining why H100 SXM5 exposes 132 SMs (66 TPCs) out of 144.'
      }
    },
    {
      id: 'sm',
      category: 'chip',
      term: 'SM',
      full: { zh: 'Streaming Multiprocessor · 流多处理器', en: 'Streaming Multiprocessor' },
      what: {
        zh: 'GPU 的基本独立多核计算单元，每颗数据中心芯片集成 80–224 个 SM，内含 4 个 SMSP 与片上 SRAM。',
        en: 'The GPU’s fundamental compute core (80–224 per datacenter GPU), housing 4 sub-partitions plus on-chip SRAM.'
      },
      where: { zh: '计算核级（TPC 内部基本单元）', en: 'Core level (building block inside TPC)' },
      code: {
        zh: '一个 CUDA Thread Block（CTA）或 Triton Program 独占/常驻在一个 SM 上运行，共享该 SM 的 SMEM 与 TMEM。',
        en: 'Each CUDA Thread Block (CTA) or Triton program executes on one SM, sharing that SM’s SMEM and TMEM.'
      }
    },
    {
      id: 'gigathread',
      category: 'chip',
      term: 'GigaThread Engine',
      full: { zh: '全局线程块调度引擎', en: 'Global Thread Block Scheduler' },
      what: {
        zh: '整颗 GPU 的硬件总调度器，负责把主机发来的海量线程块分发到空闲 SM，并管理 MIG 硬隔离。',
        en: 'The GPU-wide hardware work distributor that dispatches incoming thread blocks across free SMs and enforces MIG isolation.'
      },
      where: { zh: '芯片 Die 顶层控制前端', en: 'Top-level GPU Die front-end' },
      code: {
        zh: '对应 kernel<<<grid, block>>> 启动时 Grid 到所有 SM 的动态派发与持久化 Kernel（Persistent Kernel）波次调度。',
        en: 'Drives Grid-to-SM dispatch on kernel<<<grid, block>>> launch and controls wave scheduling for persistent kernels.'
      }
    },
    {
      id: 'l2',
      category: 'chip',
      term: 'L2 Cache',
      full: { zh: '全卡共享二级缓存', en: 'GPU-Wide Shared L2 Cache' },
      what: {
        zh: '所有 SM 共享的片上大容量高速缓存（A100 40 MB、H100 50 MB、Blackwell 统一 L2），吸收跨 SM 重复读取。',
        en: 'Large on-chip cache shared across all SMs (40 MB on A100, 50 MB on H100, unified on Blackwell) capturing cross-SM reuse.'
      },
      where: { zh: '芯片 Die 中央交叉开关与 HBM 控制器之间', en: 'Between the GPU crossbar and HBM controllers' },
      code: {
        zh: '通过 Swizzle / Group-M 分块调度（Triton grouped GEMM）提高 L2 命中率，或用 cudaAccessPolicyWindow 固定热权重。',
        en: 'Exploited via grouped/swizzled CTA scheduling in Triton/CUTLASS and cudaAccessPolicyWindow persistence hints.'
      }
    },
    {
      id: 'hbm',
      category: 'chip',
      term: 'HBM3e / HBM4',
      full: { zh: 'High Bandwidth Memory · 高带宽堆叠显存', en: 'High Bandwidth Memory' },
      what: {
        zh: '3D 垂直堆叠 DRAM 通过硅中介层紧贴 GPU Die，提供 3.35–22 TB/s 显存带宽，决定 LLM Decode 速度上限。',
        en: '3D-stacked DRAM placed beside the GPU die on a silicon interposer, delivering 3.35–22 TB/s that sets LLM decode speed.'
      },
      where: { zh: '芯片封装内（CoWoS 中介层上紧邻 Compute Die）', en: 'In-package beside Compute Dies on CoWoS' },
      code: {
        zh: '对应 CUDA Global Memory（cudaMalloc）；所有 torch.Tensor 权重与 KV Cache 默认驻留于此，合并访存至关重要。',
        en: 'Exposed as CUDA Global Memory (cudaMalloc); holds model weights and KV Cache where coalesced loads are critical.'
      }
    },
    {
      id: 'nv-hbi',
      category: 'chip',
      term: 'NV-HBI',
      full: { zh: 'NV High-Bandwidth Interface · 双芯高带宽桥接', en: 'NV High-Bandwidth Interface' },
      what: {
        zh: 'Blackwell / Rubin 两颗光罩极限 Die 之间的 10 TB/s 缓存一致性互连，让双 Die 合并成单颗统一 GPU。',
        en: 'A 10 TB/s cache-coherent die-to-die bridge joining two reticle-limit Blackwell/Rubin dies into one logical GPU.'
      },
      where: { zh: '封装级（两颗 Compute Die 之间，经 CoWoS-L LSI 硅桥）', en: 'Package level (between Compute Die 0 & 1 via CoWoS-L)' },
      code: {
        zh: '对 CUDA / PyTorch 完全透明（单张 cuda:0 设备，零 NUMA 切分代码），软件无需把双 Die 当双卡通信。',
        en: 'Completely transparent to CUDA/PyTorch—exposed as a single cuda:0 device with zero multi-GPU sharding overhead.'
      }
    },
    {
      id: 'cowos',
      category: 'chip',
      term: 'CoWoS-L / CoWoS-S',
      full: { zh: 'Chip-on-Wafer-on-Substrate · 2.5D 先进封装', en: 'Chip-on-Wafer-on-Substrate 2.5D Packaging' },
      what: {
        zh: '台积电 2.5D 封装：CoWoS-S 用整片硅中介层（A100/H100），CoWoS-L 用有机中介层+局部硅桥支撑双光罩大封装（Blackwell）。',
        en: 'TSMC 2.5D packaging: monolithic silicon interposer (CoWoS-S on H100) vs. local silicon bridges for dual-reticle chips (CoWoS-L on Blackwell).'
      },
      where: { zh: '封装基板与 Compute Die / HBM 堆栈之间', en: 'Interposer layer beneath Compute Dies and HBM stacks' },
      code: {
        zh: '决定单封装可集成的 HBM 堆栈数（8 叠）与片间带宽上限，直接约束单卡总显存与带宽。',
        en: 'Sets the physical ceiling on in-package HBM stack count (8×) and die-to-die bandwidth, bounding per-GPU VRAM.'
      }
    },
    {
      id: 'nvlink',
      category: 'chip',
      term: 'NVLink',
      full: { zh: 'NVIDIA 高速卡间直连总线', en: 'NVIDIA High-Speed GPU Interconnect' },
      what: {
        zh: 'GPU 之间的专用点对点高速总线，带宽是 PCIe 的 10–28×（NVLink 4 为 900 GB/s，NVLink 5 达 1.8 TB/s，NVLink 6 达 3.6 TB/s）。',
        en: 'Dedicated GPU-to-GPU fabric delivering 10–28× PCIe bandwidth (900 GB/s NVLink 4, 1.8 TB/s NVLink 5, 3.6 TB/s NVLink 6).'
      },
      where: { zh: '系统与机柜 Scale-Up 互联层', en: 'System / Rack Scale-Up interconnect layer' },
      code: {
        zh: '承载 NCCL AllReduce（TP）与 All-to-All（MoE EP）；也支持 CUDA Direct Peer Load/Store（NVSHMEM / SHARP）。',
        en: 'Carries NCCL AllReduce (TP), All-to-All (MoE EP), and direct GPU peer load/store via NVSHMEM and SHARP.'
      }
    },
    {
      id: 'nvswitch',
      category: 'chip',
      term: 'NVSwitch',
      full: { zh: 'NVLink 全互联硬件交换芯片', en: 'NVLink Full-Bisection Switch ASIC' },
      what: {
        zh: '专用于路由 NVLink 流量并支持网络内规约（SHARP）的交换芯片，把 8 卡或 72 卡连成无阻塞全对等域。',
        en: 'Hardware switch ASIC routing NVLink traffic with in-network SHARP reductions to form non-blocking 8- to 72-GPU domains.'
      },
      where: { zh: 'HGX 底板或 NVL72 机柜中央 9 个交换托盘', en: 'HGX baseboard or 9 center switch trays in NVL72' },
      code: {
        zh: '让 NCCL 任意两卡延迟与带宽完全均等，无需按拓扑手写环形分段，且支持单次多播规约（Multicast）。',
        en: 'Gives uniform all-to-all bandwidth in NCCL and enables hardware multicast AllReduce via NVLS (NVLink SHARP).'
      }
    },
    {
      id: 'nvlink-c2c',
      category: 'chip',
      term: 'NVLink-C2C',
      full: { zh: 'Chip-to-Chip · CPU-GPU 一致性直连', en: 'Chip-to-Chip Coherent CPU-GPU Link' },
      what: {
        zh: '连接 Grace/Vera Arm CPU 与 GPU 的 900 GB/s（Rubin 1.8 TB/s）硬件一致性总线，带宽为 PCIe Gen5 的 7×。',
        en: '900 GB/s (1.8 TB/s on Rubin) cache-coherent link between Grace/Vera CPUs and GPUs—7× faster than PCIe Gen5.'
      },
      where: { zh: 'Superchip 模组内（CPU 与 GPU 之间）', en: 'Inside Grace/Vera Superchip boards' },
      code: {
        zh: '统一地址空间（HMM/ATS）：GPU Kernel 可用普通指针直接读 CPU LPDDR5X 中的 KV Cache 或卸载权重，省去显式 cudaMemcpy。',
        en: 'Unified coherent addressing lets GPU kernels dereference host LPDDR5X pointers directly for KV offload without explicit cudaMemcpy.'
      }
    },
    {
      id: 'pcie',
      category: 'chip',
      term: 'PCIe Gen5',
      full: { zh: 'Peripheral Component Interconnect Express', en: 'PCI Express Gen5 Host Bus' },
      what: {
        zh: 'x86 服务器通用扩展总线，Gen5 ×16 单向 64 GB/s（双向 128 GB/s），用于连接网卡、SSD 或传统 PCIe GPU。',
        en: 'Standard x86 expansion bus at 64 GB/s unidirectional (128 GB/s bidirectional) for NICs, NVMe, and PCIe GPUs.'
      },
      where: { zh: 'Host CPU Root Complex 到 GPU / NIC 之间', en: 'Between Host CPU Root Complex and GPUs/NICs' },
      code: {
        zh: '决定 H2D/D2H 拷贝与 CPU Offload 上限；需配合 Pinned Memory（cudaHostAlloc）与异步 Stream 隐藏拷贝耗时。',
        en: 'Caps H2D/D2H transfers and CPU offload; requires pinned memory (cudaHostAlloc) and async CUDA streams to overlap.'
      }
    },
    {
      id: 'mig',
      category: 'chip',
      term: 'MIG',
      full: { zh: 'Multi-Instance GPU · 多实例硬件切分', en: 'Multi-Instance GPU' },
      what: {
        zh: 'Ampere 起支持把 1 颗 GPU 物理切分为最多 7 个独立实例，各自独占 SM、L2 切片与 HBM 带宽通道。',
        en: 'Hardware partitioning (Ampere+) splitting 1 GPU into up to 7 isolated instances with dedicated SMs, L2 slices, and HBM.'
      },
      where: { zh: '芯片 Die 级（由 GigaThread 与内存控制器硬隔离）', en: 'GPU Die level (enforced by GigaThread & memory crossbar)' },
      code: {
        zh: '通过 nvidia-smi mig -cgi / -cci 创建实例，供 Kubernetes/推理服务多租户强隔离部署，零尾延迟干扰。',
        en: 'Configured via nvidia-smi mig -cgi / -cci so multi-tenant inference pods get hardware QoS isolation.'
      }
    },
    {
      id: 'decompression',
      category: 'chip',
      term: 'Decompression Engine',
      full: { zh: '硬件解压引擎', en: 'Hardware Decompression Engine' },
      what: {
        zh: 'Blackwell 专用硬件解压单元（高达 800 GB/s），支持 LZ4/Snappy/Deflate，把压缩数据直接解包进 HBM。',
        en: 'Dedicated Blackwell silicon (up to 800 GB/s) decoding LZ4/Snappy/Deflate streams directly into HBM.'
      },
      where: { zh: '芯片 Die IO 与内存子系统侧', en: 'GPU Die IO & memory subsystem' },
      code: {
        zh: '经 nvCOMP 库调用，加速向量检索、Parquet/数据库分析与压缩 Checkpoint 快速加载，不占 SM 算力。',
        en: 'Invoked via nvCOMP to accelerate analytics, Parquet scans, and compressed checkpoint loads without burning SM cycles.'
      }
    },
    {
      id: 'ras',
      category: 'chip',
      term: 'RAS Engine',
      full: { zh: 'Reliability, Availability & Serviceability · 预测性可靠性引擎', en: 'Reliability, Availability & Serviceability Engine' },
      what: {
        zh: 'Blackwell 起内置的专用芯片健康监测微控制器，实时做片内自检与故障预测，保障万卡训练不中断。',
        en: 'Dedicated on-chip reliability controller (Blackwell+) running live diagnostics and fault prediction for large clusters.'
      },
      where: { zh: '芯片 Die 基础设施控制面', en: 'GPU Die management & telemetry plane' },
      code: {
        zh: '对接 DCGM 与 Slurm 节点巡检，在静音数据损坏（SDC）或 HBM 降级发生前提前隔离故障托盘并热切 Checkpoint。',
        en: 'Feeds DCGM and cluster schedulers to detect silent data corruption (SDC) and drain failing trays before job crashes.'
      }
    },
    {
      id: 'nvl72',
      category: 'chip',
      term: 'NVL72',
      full: { zh: '72-GPU 单机柜 NVLink 超节点', en: '72-GPU Single-Rack NVLink Domain' },
      what: {
        zh: '18 个计算托盘（36 Grace + 72 Blackwell）与 9 个 NVSwitch 托盘经铜缆背板全互联，聚合 130 TB/s 单 Scale-Up 域。',
        en: '18 compute trays (36 Grace + 72 Blackwell) wired via 9 NVSwitch trays over copper backplane into one 130 TB/s domain.'
      },
      where: { zh: '整机柜级（Rack-Scale Supernode）', en: 'Rack-scale supernode level' },
      code: {
        zh: '让万亿参数 MoE 推理把 EP=72 锁在一个无阻塞铜缆域内，彻底避开跨机柜 InfiniBand 带宽悬崖。',
        en: 'Keeps EP=72 All-to-All inside one copper domain so trillion-parameter MoE decode avoids cross-rack InfiniBand cliffs.'
      }
    },

    /* ==================== 2. SM & CORE MICROARCHITECTURE ==================== */
    {
      id: 'smsp',
      category: 'core',
      term: 'SMSP',
      full: { zh: 'SM Sub-Partition · SM 子分区（1 SM = 4 SMSP）', en: 'SM Sub-Partition (4 per SM)' },
      what: {
        zh: '每个 SM 内部对称划分为 4 个独立子核，各自拥有 Warp 调度器、寄存器堆、CUDA Core 和 Tensor Core。',
        en: 'Each SM splits into 4 symmetric processing blocks, each with its own Warp Scheduler, Register File, CUDA Cores, and Tensor Core.'
      },
      where: { zh: 'SM 内部（1 SM = 4 × SMSP）', en: 'Inside every SM (1 SM = 4 × SMSPs)' },
      code: {
        zh: '至少需要 4 个活跃 Warp/Block（即 ≥128 线程）才能喂满单个 SM 的 4 个 SMSP 发射槽。',
        en: 'At least 4 active warps per block (≥128 threads) are required to saturate all 4 SMSP issue pipelines in one SM.'
      }
    },
    {
      id: 'warp-scheduler',
      category: 'core',
      term: 'Warp Scheduler',
      full: { zh: '线程束调度器', en: 'Hardware Warp Scheduler' },
      what: {
        zh: '每个周期从就绪 Warp 池里选出 1 个 32 线程束发射指令，靠零开销上下文切换隐藏 HBM 访存延迟。',
        en: 'Picks a ready 32-thread warp every cycle to issue instructions, hiding memory latency via zero-overhead context switching.'
      },
      where: { zh: '每个 SMSP 前端（每 SM 共 4 个）', en: 'Front-end of each SMSP (4 per SM)' },
      code: {
        zh: '对应 Nsight Compute 中的 Warp Stall 指标；提高 Occupancy 或用软件流水预取可消除 Long Scoreboard 停顿。',
        en: 'Directly visible as Warp Stall reasons in Nsight Compute; raised occupancy and prefetch pipelining eliminate scoreboard stalls.'
      }
    },
    {
      id: 'dispatch-unit',
      category: 'core',
      term: 'Dispatch Unit',
      full: { zh: '指令派发单元', en: 'Instruction Dispatch Unit' },
      what: {
        zh: '紧接在 Warp Scheduler 之后，把解码后的指令路由到对应的 CUDA Core、Tensor Core、SFU 或 LD/ST 管线。',
        en: 'Sits behind each Warp Scheduler to route decoded warp instructions into CUDA, Tensor, SFU, or LD/ST pipelines.'
      },
      where: { zh: '每个 SMSP 内，位于 Warp Scheduler 与 Register File 之间', en: 'Inside each SMSP between Warp Scheduler and Register File' },
      code: {
        zh: '当寄存器 Bank Conflict 或执行单元端口占满时会触发 Dispatch Stall，需用寄存器重排或循环展开缓解。',
        en: 'Port contention or register bank conflicts show up as dispatch stalls, mitigated by loop unrolling and instruction scheduling.'
      }
    },
    {
      id: 'rf',
      category: 'core',
      term: 'Register File (RF)',
      full: { zh: '片上寄存器堆（256 KB / SM）', en: 'On-Chip Register File (256 KB/SM)' },
      what: {
        zh: 'GPU 速度最快、每个线程私有的片上存储（4×64 KB/SM），所有标量运算操作数都必须先就位于此。',
        en: 'Fastest thread-private on-chip storage (4×64 KB per SM) holding active operands for scalar and address instructions.'
      },
      where: { zh: '每个 SMSP 内部（64 KB × 4 = 256 KB/SM）', en: 'Inside each SMSP (64 KB × 4 = 256 KB/SM)' },
      code: {
        zh: '单线程最多用 255 个 32-bit 寄存器；超限会溢出到极慢的 Local Memory（HBM），可用 __launch_bounds__ 或 TMEM 缓解。',
        en: 'Capped at 255 32-bit registers/thread; exceeding it spills to slow HBM local memory—controlled via __launch_bounds__ or TMEM.'
      }
    },
    {
      id: 'cuda-core',
      category: 'core',
      term: 'CUDA Core',
      full: { zh: 'SIMT 标量/矢量运算单元（FP32 / INT32 / FP64）', en: 'SIMT Scalar ALU (FP32 / INT32 / FP64)' },
      what: {
        zh: '执行单元素 FMA、地址计算、分支判断、激活函数（SiLU/GELU）和归一化（RMSNorm）的通用算术管线。',
        en: 'General-purpose arithmetic lanes executing per-thread FMA, address math, activations (SiLU/GELU), and norms.'
      },
      where: { zh: '每个 SMSP 内部执行阵列', en: 'Execution array inside each SMSP' },
      code: {
        zh: 'CUDA/Triton 中除矩阵乘（tl.dot / mma）外的逐元素代码与指针算术均落在 CUDA Core 上。',
        en: 'All elementwise ops and pointer arithmetic outside matrix-multiply (tl.dot / mma) execute on CUDA Cores.'
      }
    },
    {
      id: 'tensor-core',
      category: 'core',
      term: 'Tensor Core',
      full: { zh: '矩阵乘加专用引擎（WMMA / WGMMA / tcgen05）', en: 'Dedicated Matrix Multiply-Accumulate Engine' },
      what: {
        zh: '单条指令完成整块矩阵乘加 D = A×B + C，避免标量寄存器堆多路选通吞掉 7/8 芯片面积，贡献 95%+ AI 算力。',
        en: 'Computes whole-tile D = A×B + C in one instruction, amortizing register mux area and delivering 95%+ of AI FLOPS.'
      },
      where: { zh: '每个 SMSP 内部（每 SM 共 4 颗 Tensor Core）', en: 'Inside each SMSP (4 Tensor Cores per SM)' },
      code: {
        zh: '通过 cuBLAS/CUTLASS、Triton tl.dot 或 PTX mma / wgmma.mma_async / tcgen05.mma 显式触发。',
        en: 'Invoked via cuBLAS/CUTLASS, Triton tl.dot, or PTX mma / wgmma.mma_async / tcgen05.mma.'
      }
    },
    {
      id: 'sfu',
      category: 'core',
      term: 'SFU',
      full: { zh: 'Special Function Unit · 特殊函数单元', en: 'Special Function Unit' },
      what: {
        zh: '专门硬件加速指数（EX2）、倒数（RCP）、平方根倒数（RSQRT）和三角函数的专用单元，是 FlashAttention Softmax 的关键瓶颈。',
        en: 'Dedicated hardware for exp2 (EX2), reciprocal, rsqrt, and trig—often the rate-limiter in FlashAttention Softmax.'
      },
      where: { zh: '每个 SMSP 底部执行单元侧', en: 'Execution cluster inside each SMSP' },
      code: {
        zh: 'CUDA 中 __expf() / rsqrtf() 映射到 SFU 的 MUFU.EX2；Blackwell Ultra（B300）专门翻倍了 EX2 吞吐。',
        en: 'CUDA __expf() / rsqrtf() lowers to MUFU.EX2 on SFU; Blackwell Ultra (B300) doubles EX2 throughput specifically for attention.'
      }
    },
    {
      id: 'ldst',
      category: 'core',
      term: 'LD/ST',
      full: { zh: 'Load / Store Unit · 访存单元', en: 'Load / Store Unit' },
      what: {
        zh: '负责计算有效内存地址、合并同一 Warp 32 个线程的访问事务，并在寄存器与 L1/SMEM/HBM 之间搬运数据。',
        en: 'Computes addresses, coalesces 32-thread warp transactions, and moves values between registers and L1/SMEM/HBM.'
      },
      where: { zh: '每个 SMSP 内，连接 RF 与 L1/SMEM 交叉开关', en: 'Inside each SMSP between RF and L1/SMEM' },
      code: {
        zh: '编写 128-bit 向量化访存（float4 / ld.global.v4）并保持连续线程读连续地址，可最大化 LD/ST 合并效率。',
        en: 'Vectorized 128-bit loads (float4) across contiguous threads maximize coalescing and minimize LD/ST transactions.'
      }
    },
    {
      id: 'tmem',
      category: 'core',
      term: 'TMEM',
      full: { zh: 'Tensor Memory · Blackwell 256 KB 专用张量内存', en: 'Tensor Memory (256 KB/SM on Blackwell)' },
      what: {
        zh: 'Blackwell 新增的专用片上 SRAM（每 SMSP 64 KB，全 SM 256 KB），专门存放第 5 代 Tensor Core 矩阵累加结果。',
        en: 'Blackwell’s dedicated on-chip SRAM (64 KB/SMSP, 256 KB/SM) storing 5th-gen Tensor Core GEMM accumulators.'
      },
      where: { zh: 'Blackwell / Rubin SM 内，位于 Register File 与 Tensor Core 之间', en: 'Inside Blackwell/Rubin SMs between RF and Tensor Cores' },
      code: {
        zh: '通过 PTX tcgen05.alloc / tcgen05.mma / tcgen05.ld 使用，把大 tile 累加移出 RF，彻底解决 Hopper 寄存器溢出难题。',
        en: 'Managed via PTX tcgen05.alloc / tcgen05.mma / tcgen05.ld to keep large accumulators off the Register File.'
      }
    },
    {
      id: 'smem',
      category: 'core',
      term: 'SMEM / L1 Cache',
      full: { zh: 'Shared Memory & L1 合并片上高速池', en: 'Unified Shared Memory & L1 Data Cache' },
      what: {
        zh: '每颗 SM 共享的一块高速 SRAM（Hopper/Blackwell 为 256 KB，其中 SMEM 最高 228 KB），供同一线程块内协作复用。',
        en: 'Fast per-SM SRAM pool (256 KB on Hopper/Blackwell, up to 228 KB SMEM) shared by all threads in a Thread Block.'
      },
      where: { zh: '每个 SM 底部，为 4 个 SMSP 共享', en: 'Shared across all 4 SMSPs at the base of each SM' },
      code: {
        zh: 'CUDA __shared__ / Triton 自动分块落在这里；需按 32-Bank 交错（Swizzle）排布避免 Bank Conflict。',
        en: 'Allocated via CUDA __shared__ or Triton tiles; swizzled layouts prevent 32-bank conflicts during matrix loads.'
      }
    },
    {
      id: 'tma',
      category: 'core',
      term: 'TMA',
      full: { zh: 'Tensor Memory Accelerator · 硬件张量搬运引擎', en: 'Tensor Memory Accelerator' },
      what: {
        zh: 'Hopper 起新增的独立异步 DMA 引擎，单线程发一条指令即可搬运 1D–5D 多维张量块并自动做越界填零与 Swizzle。',
        en: 'Hardware async DMA unit (Hopper+) copying 1D–5D tensor tiles with automatic bounds padding and swizzling from a single thread.'
      },
      where: { zh: '每个 SM 入口（Global/L2 与 SMEM 之间）', en: 'SM entry path between Global/L2 and SMEM' },
      code: {
        zh: 'PTX cp.async.bulk.tensor + mbarrier；释放整条 Warp 的地址计算算力，支撑 Warp Specialization（生产者/消费者分工）。',
        en: 'PTX cp.async.bulk.tensor + mbarrier; frees warps from index math and enables producer/consumer Warp Specialization.'
      }
    },
    {
      id: 'dsm',
      category: 'core',
      term: 'DSM',
      full: { zh: 'Distributed Shared Memory · 跨 SM 分布式共享内存', en: 'Distributed Shared Memory' },
      what: {
        zh: 'Hopper 起允许同一 Thread Block Cluster 内的不同 SM 通过片上专用网络直接互相读写对方的 SMEM，不绕路 L2/HBM。',
        en: 'Lets SMs within the same Thread Block Cluster directly load/store each other’s SMEM over on-chip SM-to-SM links.'
      },
      where: { zh: '同一 GPC 内部相邻 SM 的 SMEM 互连层', en: 'SM-to-SM crossbar within one GPC' },
      code: {
        zh: '配合 TMA Multicast 广播同一份权重块到多个 CTA，或用 cluster.map_shared_rank() 做片上跨 Block 规约。',
        en: 'Used with TMA multicast to broadcast shared weight tiles or cluster.map_shared_rank() for on-chip cross-CTA reductions.'
      }
    },
    {
      id: 'cluster',
      category: 'core',
      term: 'Thread Block Cluster',
      full: { zh: '线程块簇（CUDA 层级：Grid → Cluster → CTA）', en: 'Thread Block Cluster' },
      what: {
        zh: 'Hopper 在 Grid 与 Thread Block 之间新增的硬件同步层级，保证簇内多个 CTA 同时驻留在同一 GPC 协同工作。',
        en: 'Hardware execution level inserted between Grid and Thread Block (Hopper+), co-scheduling CTAs inside one GPC.'
      },
      where: { zh: 'GPC 内多颗协同 SM', en: 'Multiple co-scheduled SMs inside one GPC' },
      code: {
        zh: '用 __cluster_dims__(2,1,1) 启动；Blackwell 的 2-CTA tcgen05.mma 正是靠 2 个 CTA 拼出更大矩阵分块。',
        en: 'Launched via __cluster_dims__(2,1,1); Blackwell’s 2-CTA tcgen05.mma fuses two CTAs into one larger GEMM tile.'
      }
    },
    {
      id: 'cp-async',
      category: 'core',
      term: 'cp.async',
      full: { zh: 'Ampere 异步全局到共享内存拷贝', en: 'Ampere Async Global-to-SMEM Copy' },
      what: {
        zh: 'Ampere 新增指令，让数据从 Global/L2 绕过寄存器堆直达 SMEM，取代 Volta 笨重的 LDG → RF → STS 两步搬运。',
        en: 'Ampere instruction streaming Global/L2 bytes straight into SMEM bypassing RF, replacing Volta’s LDG→RF→STS path.'
      },
      where: { zh: 'Global/L2 到 SMEM 的异步流水通路', en: 'Async path from Global/L2 into SMEM' },
      code: {
        zh: 'CUTLASS 2.x 与 FlashAttention-2 的核心多级预取原语（cp.async.cg.shared.global），用于隐藏 HBM 延迟。',
        en: 'Core multi-stage prefetch primitive (cp.async.cg.shared.global) powering CUTLASS 2.x and FlashAttention-2.'
      }
    },
    {
      id: 'wgmma',
      category: 'core',
      term: 'WGMMA / tcgen05',
      full: { zh: '异步矩阵乘加指令（Hopper 4-Warp / Blackwell 单线程）', en: 'Async Tensor Core MMA Instructions' },
      what: {
        zh: 'Hopper WGMMA 由 4 个 Warp 异步发起直接从 SMEM 读数；Blackwell tcgen05 只需单线程发起且支持 2-CTA 协作写 TMEM。',
        en: 'Hopper WGMMA issues 4-warp async GEMM directly from SMEM; Blackwell tcgen05 issues from 1 thread into TMEM with 2-CTA support.'
      },
      where: { zh: 'Tensor Core 指令发射与累加管线', en: 'Tensor Core issue & accumulation pipeline' },
      code: {
        zh: '对应 CUTLASS 3.x / 4.x 与 FlashAttention-3/4 内核主循环，把矩阵乘与 Softmax / TMA 搬运彻底重叠。',
        en: 'Backbone of CUTLASS 3.x/4.x and FlashAttention-3/4 mainloops, overlapping GEMM with TMA loads and Softmax.'
      }
    },

    /* ==================== 3. GOOGLE TPU & HUAWEI ASCEND ==================== */
    {
      id: 'mxu',
      category: 'vendors',
      term: 'MXU',
      full: { zh: 'Matrix Multiply Unit · TPU 脉动阵列', en: 'TPU Systolic Matrix Multiply Unit' },
      what: {
        zh: 'Google TPU 的核心超大脉动阵列（128×128，TPU v6e/v7 翻倍至 256×256），数据在乘加网格间按拍流动无需反复读寄存器。',
        en: 'Google TPU’s giant systolic array (128×128, doubled to 256×256 on v6e/v7) streaming activations across MACs with minimal register traffic.'
      },
      where: { zh: 'TPU TensorCore 内部（每核 2–4 个 MXU）', en: 'Inside each TPU TensorCore (2–4 MXUs/core)' },
      code: {
        zh: 'XLA 编译器自动把 jax.numpy.einsum / dot 切成 128/256 对齐分块喂给 MXU；张量维度须尽量为 128 倍数避免填充浪费。',
        en: 'XLA tiles jax.numpy.dot into 128/256-aligned blocks for MXU; padding dimensions to multiples of 128 avoids utilization loss.'
      }
    },
    {
      id: 'vpu',
      category: 'vendors',
      term: 'VPU',
      full: { zh: 'Vector Processing Unit · TPU 矢量单元', en: 'TPU Vector Processing Unit' },
      what: {
        zh: '与 MXU 并行工作的宽 SIMD 矢量单元（8×128 通道），专门处理 Softmax、LayerNorm、激活函数与逐元素算子。',
        en: 'Wide SIMD vector unit (8×128 lanes) running alongside MXU for Softmax, LayerNorm, activations, and elementwise ops.'
      },
      where: { zh: 'TPU TensorCore 内，与 VMEM 直连', en: 'Inside each TPU TensorCore beside VMEM' },
      code: {
        zh: 'XLA 算子融合把逐元素后处理粘在 MXU 输出后直接进 VPU；Pallas Kernel 中用 jnp 矢量原语显式编写。',
        en: 'XLA fuses epilogues directly onto VPU right after MXU; explicitly programmable via Pallas vector primitives.'
      }
    },
    {
      id: 'vmem',
      category: 'vendors',
      term: 'VMEM',
      full: { zh: 'Vector Memory · TPU 无 Cache 显式片上 SRAM', en: 'TPU Cacheless Explicit Vector Memory' },
      what: {
        zh: 'TPU 核内超大软件托管片上 SRAM（数拾 MB），彻底省去硬件隐式 L1/L2 Cache 与标签电路，全部靠编译器静态调度。',
        en: 'Large software-managed on-chip SRAM (tens of MB) with zero hardware cache tags—statically scheduled by the XLA compiler.'
      },
      where: { zh: 'TPU TensorCore 内部（HBM 与 MXU/VPU 之间）', en: 'Inside TPU TensorCore between HBM and MXU/VPU' },
      code: {
        zh: 'Pallas 中通过 BlockSpec 声明 HBM↔VMEM 切块与双缓冲 DMA，性能确定性极高、无硬件缓存抖动。',
        en: 'Controlled via Pallas BlockSpec for explicit HBM↔VMEM double-buffered DMA, yielding deterministic performance.'
      }
    },
    {
      id: 'sparsecore',
      category: 'vendors',
      term: 'SparseCore',
      full: { zh: 'TPU 稀疏嵌入与 MoE 路由专核', en: 'TPU Dedicated Sparse Accelerator' },
      what: {
        zh: 'TPU v5p / v7 集成的独立稀疏数据流处理器，专门处理极低算术强度的 Embedding 查表与 MoE Token 路由重排。',
        en: 'Dedicated dataflow cores on TPU v5p/v7 offloading irregular Embedding lookups and MoE token routing/scatter.'
      },
      where: { zh: 'TPU 封装内（如 TPU v7 Ironwood 含 4 颗 SparseCore）', en: 'On-package beside TensorCores (4× on TPU v7 Ironwood)' },
      code: {
        zh: '释放主 TensorCore 专心跑稠密矩阵乘，通过 JAX SparseCore API 接管推荐/MoE All-to-All 稀疏重排。',
        en: 'Frees TensorCores for dense GEMM while handling irregular MoE gather/scatter and embedding tables via JAX APIs.'
      }
    },
    {
      id: 'ici',
      category: 'vendors',
      term: 'ICI',
      full: { zh: 'Inter-Chip Interconnect · TPU 芯片直连网', en: 'TPU Inter-Chip Interconnect' },
      what: {
        zh: 'TPU 芯片间免交换机 6 邻居直连高速网（TPU v7 达 1.2 TB/s），把数千颗芯片直接拼成 3D Torus 立方体。',
        en: 'Switchless 6-neighbor chip-to-chip links (1.2 TB/s on TPU v7) wiring thousands of chips into a 3D Torus.'
      },
      where: { zh: 'TPU Pod Scale-Up 互连层（X/Y/Z 三维直连）', en: 'TPU Pod Scale-Up mesh (X/Y/Z neighbor links)' },
      code: {
        zh: 'XLA GSPMD / ShardMap 自动把 AllReduce、AllGather 与 ReduceScatter 映射到 3D 环面三轴并行通信。',
        en: 'XLA GSPMD / shard_map maps AllReduce, AllGather, and ReduceScatter across all three torus axes concurrently.'
      }
    },
    {
      id: 'ocs',
      category: 'vendors',
      term: 'OCS',
      full: { zh: 'Optical Circuit Switch · MEMS 光学电路交换机', en: 'Optical Circuit Switch' },
      what: {
        zh: 'TPU v4/v5p/v7 Pod 边界的可重构微镜光开关，零光电转换延迟，支持按作业形态动态重构拓扑并毫秒级绕过故障立方体。',
        en: 'Reconfigurable MEMS mirror optical switch on TPU pods that reshapes 3D Torus topology and routes around faulty cubes live.'
      },
      where: { zh: 'TPU 4×4×4（64 芯）立方体边界互连层', en: 'Between 4×4×4 (64-chip) TPU cubes at Pod scale' },
      code: {
        zh: '让单 Pod 扩展到 8,960–9,216 芯同时保持高可用，故障切走坏块后 XLA 作业无需整集群报废重启。',
        en: 'Enables 8,960–9,216-chip pods to bypass failed cubes cleanly without tearing down entire frontier training runs.'
      }
    },
    {
      id: 'dcn',
      category: 'vendors',
      term: 'DCN',
      full: { zh: 'Data Center Network · TPU 跨 Slice 以太网', en: 'Data Center Network (TPU Scale-Out)' },
      what: {
        zh: '连接多个独立 TPU Slice（Pod 切片）的外部数据中心网络，带宽远低于内部 ICI，相当于 GPU 集群的 Scale-Out。',
        en: 'Scale-Out Ethernet fabric linking separate TPU slices; far lower bandwidth than internal ICI.'
      },
      where: { zh: 'TPU Slice 之外（跨 Pod / 多 Slice 互联）', en: 'Outside TPU Slices (cross-slice Scale-Out)' },
      code: {
        zh: '多切片训练（Multislice）只把低频数据并行梯度同步（DP）放 DCN，把高频 TP/EP 严锁在 ICI 内部。',
        en: 'Multislice training restricts DCN to low-frequency Data Parallelism while keeping TP/EP strictly inside ICI.'
      }
    },
    {
      id: 'aic',
      category: 'vendors',
      term: 'AIC (AI Cube)',
      full: { zh: '昇腾达芬奇矩阵计算核', en: 'Ascend Da Vinci AI Cube Core' },
      what: {
        zh: '华为昇腾 910B/910C 达芬奇架构中专做 16×16 矩阵乘的独立核（单 Die 24 颗 AIC），与矢量核物理分离。',
        en: 'Dedicated 16×16 matrix-multiply core in Huawei Ascend 910B/910C (24 AICs per die), physically separated from vector cores.'
      },
      where: { zh: '昇腾计算 Die 内（24 AIC + 48 AIV 分离架构）', en: 'Inside Ascend Compute Die (24 AIC + 48 AIV split)' },
      code: {
        zh: 'Ascend C 融合算子需用 CrossCoreSetFlag / WaitFlag 协调 AIC 与 AIV，并通过 L0A/L0B→L0C 喂数（910C 单 Die 实测 232–248 TFLOPS）。',
        en: 'Ascend C fused kernels sync AIC and AIV via CrossCoreSetFlag/WaitFlag (measured 232–248 TFLOPS BF16 GEMM per 910C die).'
      }
    },
    {
      id: 'aiv',
      category: 'vendors',
      term: 'AIV (AI Vector)',
      full: { zh: '昇腾达芬奇矢量计算核', en: 'Ascend Da Vinci AI Vector Core' },
      what: {
        zh: '昇腾芯片中专门执行逐元素、归约、Softmax 和 RMSNorm 的 SIMD 矢量核，与 AIC 保持 2:1 配比（单 Die 48 颗 AIV）。',
        en: 'SIMD vector core in Huawei Ascend executing elementwise, reduction, Softmax, and RMSNorm ops at a 2:1 ratio with AIC (48 AIVs/die).'
      },
      where: { zh: '昇腾计算 Die 内（每 1 颗 AIC 配 2 颗 AIV）', en: 'Inside Ascend Compute Die (2 AIVs paired per AIC)' },
      code: {
        zh: 'Ascend C 中用 Add/Mul/ReduceMax 等矢量指令操作 UB 数据；须按 32B 缓存行对齐，避免多核伪共享与滥用 PIPE_ALL。',
        en: 'Programmed with Ascend C vector intrinsics on UB; requires 32B alignment and avoiding unnecessary PIPE_ALL stalls.'
      }
    },
    {
      id: 'ub',
      category: 'vendors',
      term: 'UB (Unified Buffer)',
      full: { zh: '昇腾 192 KB 显式片上统一缓冲', en: 'Ascend 192 KB Explicit Unified Buffer' },
      what: {
        zh: '每个 AIV 核私有 192 KB 显式片上 SRAM（无硬件隐式缓存），所有矢量计算必须先搬进 UB 才能算。',
        en: '192 KB explicit software-managed SRAM private to each AIV core (no implicit cache); all vector operands must stage here.'
      },
      where: { zh: '每颗昇腾 AIV 核内部', en: 'Inside every Ascend AIV core' },
      code: {
        zh: 'Ascend C 用 TPipe + TQue 开启 94 KB×2 双缓冲（Ping-Pong），让 MTE2 搬入、Vector 计算、MTE3 搬出三段完全重叠。',
        en: 'Ascend C uses TPipe/TQue with 94 KB×2 double buffering to overlap MTE2 CopyIn, Vector Compute, and MTE3 CopyOut.'
      }
    },
    {
      id: 'mte',
      category: 'vendors',
      term: 'MTE2 / MTE3',
      full: { zh: 'Memory Transfer Engine · 昇腾片上搬运引擎', en: 'Ascend Memory Transfer Engines' },
      what: {
        zh: '昇腾核内独立异步 DMA 管线：MTE2 负责把数据从外部 GM/HBM 搬进片上 UB/L1，MTE3 负责把结果从 UB 写回 GM。',
        en: 'Dedicated async DMA pipes inside Ascend cores: MTE2 copies GM/HBM→UB/L1, and MTE3 copies UB→GM/HBM.'
      },
      where: { zh: '昇腾核内 GM/HBM 与 UB/L1 之间', en: 'Between GM/HBM and UB/L1 inside Ascend cores' },
      code: {
        zh: '对应 Ascend C 的 DataCopy(ub, gm) 与 DataCopy(gm, ub)，配合 TQue EnQue/DeQue 自动插入硬件流水事件同步。',
        en: 'Triggered via Ascend C DataCopy(ub, gm) and DataCopy(gm, ub) synchronized through TQue EnQue/DeQue pipes.'
      }
    },
    {
      id: 'l0',
      category: 'vendors',
      term: 'L0A / L0B / L0C',
      full: { zh: '昇腾 Cube 矩阵专用三级小缓冲', en: 'Ascend Cube Matrix Buffers (L0A/L0B/L0C)' },
      what: {
        zh: '专供 AIC 矩阵单元的极速片上缓冲：L0A/L0B 分别喂左/右矩阵分块，L0C 存放 FP32 矩阵乘累加结果。',
        en: 'Ultra-fast dedicated Cube SRAM buffers: L0A and L0B feed left/right matrix tiles while L0C holds FP32 accumulators.'
      },
      where: { zh: '昇腾 AIC 矩阵核内部（紧贴 Cube 阵列）', en: 'Inside Ascend AIC cores right beside the Cube array' },
      code: {
        zh: '定位类比 Blackwell TMEM：Ascend C Matmul 高阶 API 自动完成 L1 → L0A/L0B → Cube → L0C → FixPipe 写回。',
        en: 'Analogous to Blackwell TMEM; Ascend C Matmul APIs stream L1 → L0A/L0B → Cube → L0C → FixPipe.'
      }
    },
    {
      id: 'hccs',
      category: 'vendors',
      term: 'HCCS',
      full: { zh: 'Huawei Cache Coherent System · 昇腾节点内总线', en: 'Huawei Cache Coherent System' },
      what: {
        zh: '华为昇腾 910B（Atlas A2）节点内 8 卡互联高速一致性总线，承担单机内卡间通信。',
        en: 'Intra-node high-speed coherent interconnect linking 8 Ascend 910B NPUs inside an Atlas A2 server.'
      },
      where: { zh: 'Atlas A2 单机 8 卡互联层', en: 'Intra-node 8-NPU fabric on Atlas A2' },
      code: {
        zh: '承载 HCCL 节点内 AllReduce / All-to-All；到了 Atlas A3（910C）升级为跨 384 卡的灵衢统一总线（UB）。',
        en: 'Carries HCCL intra-node collectives on Atlas A2 before evolving into the 384-NPU Unified Bus on Atlas A3.'
      }
    },
    {
      id: 'lingqu-ub',
      category: 'vendors',
      term: 'LingQu / Unified Bus',
      full: { zh: '灵衢超节点统一互联总线（CloudMatrix384）', en: 'Huawei Unified Bus (UB) Supernode Fabric' },
      what: {
        zh: '华为 Atlas A3 / CloudMatrix384 的全对等 Scale-Up 互联，将 384 颗 910C 与 192 颗鲲鹏 CPU 连成 <1µs 延迟超节点。',
        en: 'Peer-to-peer Scale-Up fabric in CloudMatrix384 connecting 384 Ascend 910C NPUs and 192 Kunpeng CPUs at <1 µs latency.'
      },
      where: { zh: 'CloudMatrix384 跨 12 计算柜 + 4 交换柜超节点层', en: 'Rack-cluster supernode fabric across 384 NPUs' },
      code: {
        zh: '允许 DeepSeek 671B 在单超节点内开 EP320 与 PD 分离部署，跨节点带宽折损 <3%，避开 RDMA 瓶颈。',
        en: 'Enables EP320 and Prefill/Decode disaggregation inside one supernode with <3% cross-node bandwidth drop.'
      }
    },

    /* ==================== 4. PRECISION & INFERENCE ECONOMICS ==================== */
    {
      id: 'tf32',
      category: 'compute',
      term: 'TF32',
      full: { zh: 'TensorFloat-32（19-bit 计算格式）', en: 'TensorFloat-32 (19-bit Tensor Math)' },
      what: {
        zh: '保留 FP32 8 位指数 + FP16 10 位尾数的 19 位内部格式，内存仍按 FP32 存，但 Tensor Core 乘法面积缩减 ~4.5×。',
        en: '19-bit compute format (8-bit FP32 exponent + 10-bit FP16 mantissa) stored as FP32 while shrinking multiplier area ~4.5×.'
      },
      where: { zh: 'Ampere 及后续全代 Tensor Core 内部', en: 'Inside Ampere+ Tensor Cores' },
      code: {
        zh: 'PyTorch 通过 torch.backends.cuda.matmul.allow_tf32 = True 零代码改动把 FP32 GEMM 提速数倍。',
        en: 'Enabled with zero model changes via torch.backends.cuda.matmul.allow_tf32 = True for immediate FP32 GEMM speedup.'
      }
    },
    {
      id: 'bf16',
      category: 'compute',
      term: 'BF16',
      full: { zh: 'Brain Float 16（1S + 8E + 7M）', en: 'Brain Float 16' },
      what: {
        zh: '与 FP32 共享 8 位指数（同动态范围不溢出）、体积减半为 2 字节的 16 位浮点，是大模型训练默认格式。',
        en: '2-byte float preserving FP32’s 8-bit exponent range to eliminate overflow, serving as the LLM training standard.'
      },
      where: { zh: 'Ampere+ GPU / 全代 TPU / 昇腾 910B+ 矩阵单元', en: 'Ampere+ GPUs, all TPUs, and Ascend 910B+' },
      code: {
        zh: 'torch.autocast("cuda", dtype=torch.bfloat16)，彻底告别 FP16 时代的 GradScaler 动态损失缩放调参。',
        en: 'Used via torch.autocast("cuda", dtype=torch.bfloat16) without FP16 GradScaler instability.'
      }
    },
    {
      id: 'fp8',
      category: 'compute',
      term: 'FP8 (E4M3 / E5M2)',
      full: { zh: '8 位浮点数（双子格式）', en: '8-Bit Floating Point (E4M3 / E5M2)' },
      what: {
        zh: '1 字节浮点：E4M3 尾数更细用于前向权重/激活，E5M2 指数更宽用于反向梯度，带宽减半、算力翻倍。',
        en: '1-byte float split into E4M3 (finer mantissa for forward weights/activations) and E5M2 (wider range for gradients), doubling throughput.'
      },
      where: { zh: 'Hopper / Blackwell / Rubin 与 TPU v7 Ironwood 矩阵核', en: 'Hopper/Blackwell/Rubin GPUs and TPU v7 Ironwood' },
      code: {
        zh: '由 Transformer Engine（TE）或 DeepSeek 分块量化（1×128 激活 / 128×128 权重）配合逐块缩放因子执行。',
        en: 'Driven by Transformer Engine or blockwise scaling (1×128 activations / 128×128 weights) in FP8 GEMMs.'
      }
    },
    {
      id: 'mxfp4',
      category: 'compute',
      term: 'MXFP4 (E8M0)',
      full: { zh: 'OCP Microscaling FP4（32 元素 + 2 的幂缩放）', en: 'OCP Microscaling FP4 (32-Elem + E8M0)' },
      what: {
        zh: 'OCP 开放微缩放 4 位格式：每 32 个 E2M1 元素共享 1 个纯指数 E8M0 缩放因子（只能取 2 的整数次幂）。',
        en: 'OCP microscaling 4-bit format sharing one power-of-two E8M0 scale across every 32 E2M1 values.'
      },
      where: { zh: 'Blackwell 第 5 代 Tensor Core 硬件解码管线', en: 'Blackwell 5th-gen Tensor Core hardware pipeline' },
      code: {
        zh: '有效位宽 4.25 bit/元素，但 32 元素大块 + 粗粒度 2 的幂缩放易受离群值拖累，精度低于 NVFP4。',
        en: '4.25 effective bits/element; coarser power-of-two scaling over 32-element blocks suffers more outlier error than NVFP4.'
      }
    },
    {
      id: 'nvfp4',
      category: 'compute',
      term: 'NVFP4 (E4M3+FP32)',
      full: { zh: 'NVIDIA 两级微缩放 4 位浮点（16 元素块）', en: 'NVIDIA Two-Level Microscaled FP4 (16-Elem)' },
      what: {
        zh: 'Blackwell 原生格式：每 16 个 E2M1 元素配 1 个精细 FP8 E4M3 局部缩放 + 1 个张量级 FP32 全局缩放，把离群值锁死在小块内。',
        en: 'Blackwell native format pairing every 16 E2M1 values with an FP8 E4M3 block scale plus a tensor-wide FP32 scale.'
      },
      where: { zh: 'Blackwell / Rubin 第 5–6 代 Tensor Core 硅片硬连线', en: 'Hardwired in Blackwell/Rubin 5th–6th gen Tensor Cores' },
      code: {
        zh: '还原公式 x = x_E2M1 × s_E4M3 × s_FP32（4.5 bit/元素），在 TensorRT-LLM / FP4 预训练中实现 2× FP8 吞吐且近无损。',
        en: 'Reconstructs x = x_E2M1 × s_E4M3 × s_FP32 (4.5 bits/elem), unlocking 2× FP8 throughput with near-BF16 accuracy.'
      }
    },
    {
      id: 'rht',
      category: 'compute',
      term: 'RHT',
      full: { zh: 'Random Hadamard Transform · 随机哈达玛变换', en: 'Random Hadamard Transform' },
      what: {
        zh: '在量化成 NVFP4 前对张量块乘上正交符号旋转矩阵，把尖刺离群值的能量均匀摊平到所有元素，显著降低量化误差。',
        en: 'Orthogonal sign-rotation applied before NVFP4 quantization to spread outlier spikes evenly across a block, slashing rounding error.'
      },
      where: { zh: 'NVFP4 预训练/推理量化前处理（片上快速融合算子）', en: 'Fused on-chip pre-quantization transform' },
      code: {
        zh: 'NVFP4 预训练论文关键技巧：16×16 哈达玛变换仅需加减法即可在 SMEM/寄存器内融合，不额外增加 HBM 读写。',
        en: 'Key NVFP4 pretraining recipe: 16×16 Hadamard needs only adds/subs fused on-chip without extra HBM traffic.'
      }
    },
    {
      id: 'ai',
      category: 'compute',
      term: 'Arithmetic Intensity',
      full: { zh: '算术强度（AI = FLOPs / Bytes）', en: 'Arithmetic Intensity (FLOPs / Byte)' },
      what: {
        zh: '每从 HBM 搬运 1 字节数据所执行的浮点运算次数，决定算子落在 Roofline 的内存受限斜坡还是算力受限平台。',
        en: 'Floating-point operations performed per byte moved from HBM, determining whether a kernel is memory- or compute-bound.'
      },
      where: { zh: 'Roofline 性能模型横轴', en: 'X-axis of the Roofline performance model' },
      code: {
        zh: 'Decode 阶段单卡 Batch=B 时权重 AI ≈ 2B / wBytes（BF16 下约等于 B），只有增大 Batch 或复用算子才能推高 AI。',
        en: 'For decode GEMM at batch B, weight AI ≈ 2B / wBytes (~B in BF16); raising batch size or kernel fusion increases AI.'
      }
    },
    {
      id: 'ridge',
      category: 'compute',
      term: 'Ridge Point',
      full: { zh: 'Roofline 拐点（峰值算力 ÷ 显存带宽）', en: 'Roofline Ridge Point (Peak FLOPS / BW)' },
      what: {
        zh: '芯片从内存受限转向算力受限的临界算术强度（如 H100 BF16 为 989.5 / 3.35 ≈ 295 FLOP/B）。',
        en: 'Critical arithmetic intensity where a chip transitions from memory-bound to compute-bound (e.g., ~295 FLOP/B on H100 BF16).'
      },
      where: { zh: 'Roofline 曲线斜坡与水平屋顶的交点', en: 'Intersection of HBM slope and peak compute roof' },
      code: {
        zh: '当 Decode Batch 达到 Ridge × MoE 稀疏度（B* ≈ 300×Sparsity）附近时，单 Token 成本逼近物理下限。',
        en: 'Optimal decode batch lands near Ridge × MoE Sparsity (B* ≈ 300×Sparsity), where cost per token hits its floor.'
      }
    },
    {
      id: 'mfu-mbu',
      category: 'compute',
      term: 'MFU / MBU',
      full: { zh: '模型算力利用率 / 显存带宽利用率', en: 'Model FLOPS / Memory Bandwidth Utilization' },
      what: {
        zh: 'MFU = 实测有效算力 ÷ 芯片 Dense 峰值（衡量 Prefill/训练）；MBU = 实测有效搬运带宽 ÷ HBM 峰值（衡量 Decode）。',
        en: 'MFU measures achieved FLOPS vs. Dense peak (training/prefill); MBU measures achieved bytes/s vs. HBM peak (decode).'
      },
      where: { zh: '系统与 Kernel 性能基准评测口径', en: 'End-to-end serving & kernel profiling metrics' },
      code: {
        zh: '优秀 Decode Kernel 的 MBU 可达 75–90%，即使 MFU 只有 10% 也已接近硬件物理极限，切忌盲目看 MFU。',
        en: 'Well-tuned decode kernels hit 75–90% MBU even when MFU is 10%; always judge memory-bound kernels by MBU.'
      }
    },
    {
      id: 'tpot-ttft',
      category: 'compute',
      term: 'TPOT / TTFT',
      full: { zh: '单字生成延迟 / 首字延迟', en: 'Time Per Output Token / Time To First Token' },
      what: {
        zh: 'TTFT 是 Prefill 吃完整段提示词吐出第 1 个字的时间（算力受限）；TPOT 是 Decode 每生成一个字的间隔（带宽受限）。',
        en: 'TTFT is prefill latency to the first token (compute-bound); TPOT is per-token decode latency (bandwidth-bound).'
      },
      where: { zh: '在线推理 SLA 与延迟-成本权衡曲线', en: 'Online LLM serving SLA & latency-cost curve' },
      code: {
        zh: 'Decode 整卡 HBM 读遍周期约 15–20 ms 构成 TPOT 下界；PD 分离部署正是为了防止 Prefill 抢占拖慢 TPOT。',
        en: 'Full-HBM scan time (~15–20 ms) sets the TPOT floor; Prefill/Decode disaggregation prevents TTFT spikes from stalling TPOT.'
      }
    },
    {
      id: 'ep-tp-pp',
      category: 'compute',
      term: 'EP / TP / PP',
      full: { zh: '专家并行 / 张量并行 / 流水线并行', en: 'Expert / Tensor / Pipeline Parallelism' },
      what: {
        zh: 'TP 切单层矩阵（高频 AllReduce）、EP 把 MoE 专家分散各卡（高频 All-to-All）、PP 按层切分跨机柜接力（仅传激活）。',
        en: 'TP shards layers (AllReduce), EP distributes MoE experts (All-to-All), and PP splits layer stages across racks (point-to-point).'
      },
      where: { zh: '单 Scale-Up 域内（TP/EP）与跨机柜 Scale-Out（PP）', en: 'Intra-domain Scale-Up (TP/EP) vs. Cross-rack Scale-Out (PP)' },
      code: {
        zh: '工程铁律：EP/TP 锁死在 NVLink/UB/ICI 域内，跨机柜只切 PP——注意 PP 摊得掉权重显存，但因 P 份在途微批次抵消而摊不掉 KV Cache。',
        en: 'Lock EP/TP inside Scale-Up and use PP across racks—noting PP amortizes weights (÷P) but cancels out on KV Cache.'
      }
    },
    {
      id: 'kv-cache',
      category: 'compute',
      term: 'KV Cache',
      full: { zh: '键值注意力历史缓存', en: 'Key-Value Attention Cache' },
      what: {
        zh: '推理时把历史所有 Token 的 K/V 矩阵缓存在显存中避免重复计算，随 Batch × 序列长度线性暴涨。',
        en: 'Stores past token Key/Value projections in VRAM to avoid recomputation, growing linearly with Batch × Context Length.'
      },
      where: { zh: 'GPU / TPU / NPU HBM 显存（溢出时下沉 Host/SSD）', en: 'Device HBM (spilling to Host RAM/SSD when full)' },
      code: {
        zh: 'vLLM / SGLang 用 PagedAttention 分页管理，并用 GQA / MLA / FP8 KV 量化把单 Token 占用从 256 KB 压到 ~35 KB。',
        en: 'Managed via PagedAttention in vLLM/SGLang and compressed from ~256 KB to ~35 KB/token via GQA, MLA, and FP8 KV.'
      }
    },
    {
      id: 'sparsity-24',
      category: 'compute',
      term: '2:4 Sparsity',
      full: { zh: '2:4 结构化半稀疏（宣传册 *with sparsity 真相）', en: '2:4 Structured Sparsity (*with sparsity)' },
      what: {
        zh: '要求每连续 4 个权重至少有 2 个精确为 0，Tensor Core 跳过零乘加实现标称 2× 算力，但真实 Dense LLM 训练/推理极少启用。',
        en: 'Requires 2 exact zeros per 4 weights so Tensor Cores skip half the MACs for 2× brochure FLOPS—rarely enabled in dense LLMs.'
      },
      where: { zh: 'Ampere+ Tensor Core 稀疏压缩指令路径', en: 'Ampere+ Tensor Core sparse MMA datapath' },
      code: {
        zh: '看 NVIDIA 规格表务必除以 2 还原真实 Dense TFLOPS（如 H100 BF16 真实 989.5 而非 1,979*），否则容量规划会直接偏一倍。',
        en: 'Always halve brochure "*with sparsity" specs (e.g., H100 BF16 is 989.5 Dense, not 1,979*) before doing Roofline planning.'
      }
    }
  ];

  // Hydrate backward-compatible fields (`termEn`, `zh`, `en`, `match`)
  const TERMS = RAW_TERMS.map((item) => ({
    ...item,
    termEn: item.termEn || item.term,
    zh: item.what.zh,
    en: item.what.en,
    match: new RegExp(item.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  }));

  const BY_ID = new Map(TERMS.map((x) => [x.id, x]));

  window.NV_GLOSSARY = TERMS;
  window.NVGlossary = {
    categories: CATEGORIES,
    terms: TERMS,
    get(id) {
      return BY_ID.get(String(id || '').toLowerCase()) || null;
    },
    list(category = 'all') {
      if (!category || category === 'all') return TERMS;
      return TERMS.filter((x) => x.category === category);
    },
    search(query, category = 'all') {
      const q = String(query || '').trim().toLowerCase();
      return this.list(category).filter((item) => {
        if (!q) return true;
        const hay = [
          item.id, item.term,
          item.full?.zh, item.full?.en,
          item.what?.zh, item.what?.en,
          item.where?.zh, item.where?.en,
          item.code?.zh, item.code?.en
        ].filter(Boolean).join(' ').toLowerCase();
        return hay.includes(q);
      });
    }
  };
})();
