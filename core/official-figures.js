/* Curated Official Hardware Architecture Figures Registry & High-Res Lightbox Viewer.
 * Loaded after core/atlas-shell.js and before nvidia.js / modules/*.
 * Attaches window.NVAtlas.figures, NVAtlas.getFigure, NVAtlas.listFigures,
 * NVAtlas.figureForAtlas, NVAtlas.ui.officialFigure, and NVAtlas.ui.openLightbox.
 *
 * Notice: Official vendor figures live in ./assets/official/ for non-commercial educational
 * reference only; copyright belongs to NVIDIA, Google, and Huawei (see ATTRIBUTION.md). */
(() => {
  'use strict';

  const A = window.NVAtlas;
  if (!A) return;

  const FIGURES = {
    'nvidia-volta-v100-chip': {
      id: 'nvidia-volta-v100-chip',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-volta-v100-chip.webp',
      width: 1515,
      height: 887,
      title: { zh: 'Volta GV100 全芯片架构图（80 SM）', en: 'Volta GV100 Full-Chip Architecture (80 SMs)' },
      caption: {
        zh: '6 个 GPC、80 个 SM、4 组 HBM2 内存控制器与 6 条 NVLink 2 通道构成首代 AI 训练大芯片。',
        en: '6 GPCs, 80 SMs, 4 HBM2 memory controllers, and 6 NVLink 2 links in NVIDIA\'s first Tensor Core datacenter die.'
      },
      callouts: [
        { zh: '80 个 SM 共享 6 MB L2 Cache 与 900 GB/s HBM2', en: '80 SMs share 6 MB L2 Cache and 900 GB/s HBM2' },
        { zh: '底部 6 条 NVLink 2（300 GB/s）与顶部 PCIe 3 接口', en: '6× NVLink 2 (300 GB/s) at bottom and PCIe 3 host interface at top' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Volta Architecture Whitepaper', en: 'NVIDIA Volta Architecture Whitepaper' },
      sourceUrl: 'https://images.nvidia.com/content/volta-architecture/pdf/volta-architecture-whitepaper.pdf'
    },
    'nvidia-volta-v100-sm': {
      id: 'nvidia-volta-v100-sm',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-volta-v100-sm.webp',
      width: 1259,
      height: 1684,
      title: { zh: 'Volta GV100 SM 微架构原图（首代 Tensor Core）', en: 'Volta GV100 SM Block Diagram (1st-Gen Tensor Core)' },
      caption: {
        zh: '首次将 SM 划分为 4 个独立 Sub-core，每子核配 2 个首代 Tensor Core 与 128 KB 合并 L1/SMEM。',
        en: 'First 4-sub-core SM partition with 2 first-gen Tensor Cores per sub-core and unified 128 KB L1/SMEM.'
      },
      callouts: [
        { zh: '每 Sub-core：Warp Scheduler + 16K×32b RF + 2× Tensor Core', en: 'Per sub-core: Warp Scheduler + 16K×32b RF + 2× Tensor Cores' },
        { zh: '底部 128 KB L1 / Shared Memory 合并物理池', en: 'Unified 128 KB L1 Data Cache / Shared Memory pool at bottom' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Volta Architecture Whitepaper', en: 'NVIDIA Volta Architecture Whitepaper' },
      sourceUrl: 'https://images.nvidia.com/content/volta-architecture/pdf/volta-architecture-whitepaper.pdf'
    },
    'nvidia-turing-tensor-core': {
      id: 'nvidia-turing-tensor-core',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-turing-tensor-core.webp',
      width: 1765,
      height: 1059,
      title: { zh: 'Turing 第 2 代 Tensor Core 推理吞吐演进图（FP16 8× · INT8 16× · INT4 32×）', en: 'Turing 2nd-Gen Tensor Core Throughput Scaling (FP16 8× · INT8 16× · INT4 32×)' },
      caption: {
        zh: 'Turing（T4 70W）在 Volta FP16 基础上补齐 INT8 / INT4 硬件矩阵通路，将低功耗推理吞吐相对 Pascal 推升至 16×–32×。',
        en: 'Turing (T4 70W) adds native INT8 and INT4 Tensor Core paths on top of FP16, pushing inference throughput to 16×–32× over Pascal.'
      },
      callouts: [
        { zh: 'INT8 吞吐为 FP16 的 2×，INT4 达 4×，推动工业界 TensorRT 量化推理普及', en: 'INT8 doubles FP16 throughput and INT4 reaches 4×, catalyzing TensorRT quantized inference' },
        { zh: 'T4 以 70W 半高半长形态成为云端经典推理主力卡', en: '70W low-profile T4 became the long-standing cloud inference workhorse' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Turing Architecture In-Depth', en: 'NVIDIA Turing Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-turing-architecture-in-depth/'
    },
    'nvidia-ampere-a100-chip': {
      id: 'nvidia-ampere-a100-chip',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-ampere-a100-chip.webp',
      width: 1600,
      height: 802,
      title: { zh: 'Ampere GA100 全芯片架构图（A100 启用 108 SM）', en: 'Ampere GA100 Full-Chip Architecture (108 SMs on A100)' },
      caption: {
        zh: '40 MB 双向分片 L2 Cache（较 V100 放大 6.7×）、HBM2e 控制器、MIG 控制与 12 条 NVLink 3。',
        en: 'Split 40 MB L2 Cache (6.7× V100), HBM2e controllers, GigaThread MIG control, and 12× NVLink 3 links.'
      },
      callouts: [
        { zh: '中央 40 MB L2 Cache 分为左右两半并经高速交叉开关互通', en: '40 MB L2 Cache split into two coherent partitions' },
        { zh: '12 条 NVLink 3（600 GB/s）与顶部 MIG 硬件切分引擎', en: '12× NVLink 3 (600 GB/s) and top GigaThread MIG engine' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Ampere Architecture In-Depth', en: 'NVIDIA Ampere Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/'
    },
    'nvidia-ampere-a100-sm': {
      id: 'nvidia-ampere-a100-sm',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-ampere-a100-sm.webp',
      width: 1212,
      height: 1600,
      title: { zh: 'Ampere GA100 SM 微架构原图（第 3 代 Tensor Core）', en: 'Ampere GA100 SM Block Diagram (3rd-Gen Tensor Core)' },
      caption: {
        zh: '第 3 代 Tensor Core 新增 TF32 / BF16 / 2:4 稀疏，L1/SMEM 增至 192 KB，支持 cp.async 异步搬运。',
        en: '3rd-gen Tensor Cores add TF32, BF16, and 2:4 sparsity alongside 192 KB L1/SMEM and cp.async transfers.'
      },
      callouts: [
        { zh: '每个 Sub-core 集成更大单块 3 代 Tensor Core，吞吐翻倍', en: 'Larger unified 3rd-gen Tensor Core per sub-core doubles MMA throughput' },
        { zh: '片上 L1 / SMEM 扩容至 192 KB（SMEM 最高 164 KB）', en: '192 KB unified L1/SMEM (up to 164 KB Shared Memory)' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Ampere Architecture In-Depth', en: 'NVIDIA Ampere Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/'
    },
    'nvidia-ampere-mig': {
      id: 'nvidia-ampere-mig',
      vendor: 'nvidia',
      modules: ['evolution'],
      src: './assets/official/nvidia-ampere-mig.webp',
      width: 1002,
      height: 696,
      title: { zh: 'Ampere A100 MIG 硬件 7 实例隔离示意图', en: 'Ampere A100 Multi-Instance GPU (MIG) 7-Instance Isolation' },
      caption: {
        zh: '单卡物理切分为最多 7 个独立 GPU 实例，各自独占 SM、交叉开关、L2 与 HBM 显存通道。',
        en: 'Hardware-partitions one GPU into up to 7 isolated instances with dedicated SMs, crossbars, L2 slices, and DRAM.'
      },
      callouts: [
        { zh: '硬件级 QoS 故障隔离，多租户推理互不抢占带宽', en: 'Hardware fault & bandwidth isolation for multi-tenant inference' },
        { zh: '对应命令：nvidia-smi mig -cgi / -cci', en: 'Managed via nvidia-smi mig -cgi / -cci' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Ampere Architecture In-Depth', en: 'NVIDIA Ampere Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/'
    },
    'nvidia-hopper-h100-chip': {
      id: 'nvidia-hopper-h100-chip',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-hopper-h100-chip.webp',
      width: 1999,
      height: 893,
      title: { zh: 'Hopper GH100 全芯片架构图（144 SM，H100 SXM5 启用 132 SM）', en: 'Hopper GH100 Full-Chip Block Diagram (144 SMs; 132 on H100 SXM5)' },
      caption: {
        zh: '8 个 GPC、HBM3 控制器（3.35 TB/s）、50 MB 共享 L2 Cache、18 条 NVLink 4（900 GB/s）与 PCIe 5。',
        en: '8 GPCs, HBM3 controllers (3.35 TB/s), 50 MB shared L2 Cache, 18× NVLink 4 (900 GB/s), and PCIe Gen5.'
      },
      callouts: [
        { zh: '底部 18 条 NVLink 4 通道实现 900 GB/s 双向带宽', en: '18× NVLink 4 links deliver 900 GB/s bidirectional bandwidth' },
        { zh: '支持 Thread Block Cluster 跨 SM 分布式共享内存直访', en: 'Supports Thread Block Clusters with cross-SM Distributed SMEM' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Hopper Architecture In-Depth', en: 'NVIDIA Hopper Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/'
    },
    'nvidia-hopper-h100-sm': {
      id: 'nvidia-hopper-h100-sm',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-hopper-h100-sm.webp',
      width: 1437,
      height: 1999,
      title: { zh: 'Hopper GH100 SM 微架构原图（TMA + 第 4 代 Tensor Core）', en: 'Hopper GH100 SM Block Diagram (TMA + 4th-Gen Tensor Core)' },
      caption: {
        zh: '新增硬件 Tensor Memory Accelerator（TMA）引擎、FP8 第 4 代 Tensor Core 与 256 KB L1/SMEM。',
        en: 'Adds hardware Tensor Memory Accelerator (TMA), 4th-gen FP8 Tensor Cores, and 256 KB L1/SMEM.'
      },
      callouts: [
        { zh: '独立 TMA 硬件单元接管多维张量异步搬运与越界填充', en: 'Dedicated TMA engine offloads multidimensional async tile loads' },
        { zh: 'FP32 核翻倍至 128 个/SM，L1/SMEM 扩容至 256 KB（SMEM 228 KB）', en: '128 FP32 cores/SM and 256 KB unified L1/SMEM (228 KB SMEM)' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Hopper Architecture In-Depth', en: 'NVIDIA Hopper Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/'
    },
    'nvidia-hopper-te': {
      id: 'nvidia-hopper-te',
      vendor: 'nvidia',
      modules: ['evolution', 'precision'],
      src: './assets/official/nvidia-hopper-te.webp',
      width: 763,
      height: 639,
      title: { zh: 'Hopper Transformer Engine（FP8 / FP16 动态精度调度）', en: 'Hopper Transformer Engine (Dynamic FP8 / FP16 Precision)' },
      caption: {
        zh: '按每层张量数值分布实时更新缩放因子，在 FP8 与 FP16/BF16 间自动切换以兼顾吞吐与收敛。',
        en: 'Tracks per-layer tensor statistics and dynamically updates scaling factors between FP8 and FP16/BF16.'
      },
      callouts: [
        { zh: '前向激活与权重多用 FP8 E4M3，反向梯度用 FP8 E5M2', en: 'Uses FP8 E4M3 for forward weights/activations and E5M2 for gradients' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA Hopper Architecture In-Depth', en: 'NVIDIA Hopper Architecture In-Depth' },
      sourceUrl: 'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/'
    },
    'nvidia-blackwell-dual-die': {
      id: 'nvidia-blackwell-dual-die',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution', 'scaleup'],
      src: './assets/official/nvidia-blackwell-dual-die.webp',
      width: 2182,
      height: 1420,
      title: { zh: 'Blackwell Ultra 双光罩 Die + 10 TB/s NV-HBI 官方架构图', en: 'Blackwell Ultra Dual-Reticle GPU with 10 TB/s NV-HBI' },
      caption: {
        zh: '两颗光罩极限 Die 经 10 TB/s NV-HBI 缓存一致桥接为统一逻辑单卡，配 288 GB HBM3e（8 TB/s）与 NVLink 5。',
        en: 'Two reticle-limit dies unified via 10 TB/s coherent NV-HBI, 288 GB HBM3e (8 TB/s), NVLink 5 (1.8 TB/s), and NVLink-C2C.'
      },
      callouts: [
        { zh: '中央 10 TB/s NV-HBI 桥接使双 Die 对 CUDA 透明呈现为单一 GPU', en: 'Center 10 TB/s NV-HBI bridge exposes both dies as one unified CUDA GPU' },
        { zh: '左侧 1.8 TB/s NVLink 5，右侧 900 GB/s NVLink-C2C 一致性直连 Grace CPU', en: '1.8 TB/s NVLink 5 (left) and 900 GB/s coherent NVLink-C2C to Grace CPU (right)' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'Inside NVIDIA Blackwell Ultra', en: 'Inside NVIDIA Blackwell Ultra' },
      sourceUrl: 'https://developer.nvidia.com/blog/inside-nvidia-blackwell-ultra-the-chip-powering-the-ai-factory-era/'
    },
    'nvidia-blackwell-sm': {
      id: 'nvidia-blackwell-sm',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution'],
      src: './assets/official/nvidia-blackwell-sm.webp',
      width: 1435,
      height: 1999,
      title: { zh: 'Blackwell Ultra SM 微架构原图（256 KB 专用 TMEM + 5 代 Tensor Core）', en: 'Blackwell Ultra SM Block Diagram (256 KB TMEM + 5th-Gen Tensor Core)' },
      caption: {
        zh: '每个 Sub-core 新增 64 KB Tensor Memory（全 SM 共 256 KB TMEM）专存矩阵累加结果，解放 Register File。',
        en: 'Adds 64 KB dedicated Tensor Memory (TMEM) per sub-core (256 KB/SM) to keep GEMM accumulators off the Register File.'
      },
      callouts: [
        { zh: '绿色 64 KB TMEM × 4 位于 Register File 与 5 代 Tensor Core 之间', en: '4× 64 KB green TMEM blocks sit between Register File and 5th-gen Tensor Cores' },
        { zh: '支持原生 NVFP4 块缩放与双 CTA tcgen05 协作矩阵乘', en: 'Native NVFP4 block scaling and 2-CTA tcgen05 cooperative MMA' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'Inside NVIDIA Blackwell Ultra', en: 'Inside NVIDIA Blackwell Ultra' },
      sourceUrl: 'https://developer.nvidia.com/blog/inside-nvidia-blackwell-ultra-the-chip-powering-the-ai-factory-era/'
    },
    'nvidia-gb200-nvl72-rack': {
      id: 'nvidia-gb200-nvl72-rack',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution', 'scaleup'],
      src: './assets/official/nvidia-gb200-nvl72-rack.webp',
      width: 1999,
      height: 1203,
      title: { zh: 'GB200 NVL72 整机柜拓扑原图（18 计算托盘 × 9 NVLink 交换托盘）', en: 'GB200 NVL72 Rack Topology (18 Compute × 9 NVLink Switch Trays)' },
      caption: {
        zh: '72 颗 Blackwell GPU 经 1,296 条 NVLink 5 铜缆背板全互联为单一 130 TB/s Scale-Up 域。',
        en: '72 Blackwell GPUs wired via 1,296 NVLink 5 connections across 9 switch trays into one 130 TB/s Scale-Up domain.'
      },
      callouts: [
        { zh: '上 10 + 下 8 共 18 个计算托盘（每托盘 4 GPU），中间夹 9 个 NVLink 交换托盘', en: '18 compute trays (4 GPUs each) flanking 9 center NVLink Switch trays' },
        { zh: '任意两卡两跳全速 All-to-All，支撑万亿参数 MoE 专家并行', en: 'Full-bisection 2-hop All-to-All enables rack-wide MoE Expert Parallelism' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'NVIDIA GB200 NVL72 Slurm Block Scheduling Blog', en: 'NVIDIA GB200 NVL72 Slurm Block Scheduling Blog' },
      sourceUrl: 'https://developer.nvidia.com/blog/achieving-peak-system-and-workload-efficiency-on-nvidia-gb200-nvl72-with-slurm-block-scheduling/'
    },
    'nvidia-rubin-chip': {
      id: 'nvidia-rubin-chip',
      vendor: 'nvidia',
      modules: ['atlas', 'evolution', 'scaleup'],
      src: './assets/official/nvidia-rubin-chip.webp',
      width: 1999,
      height: 1237,
      title: { zh: 'Vera Rubin R200 GPU 官方芯片架构图（288 GB HBM4 · 22 TB/s）', en: 'NVIDIA Rubin GPU Chip Architecture (288 GB HBM4 · 22 TB/s)' },
      caption: {
        zh: '双 Die 最高 224 SM / 896 Tensor Core，HBM4 显存带宽跃升至 22 TB/s，NVLink 6 翻倍至 3.6 TB/s。',
        en: 'Dual-die layout with up to 224 SMs / 896 Tensor Cores, 288 GB HBM4 (up to 22 TB/s), and 3.6 TB/s NVLink 6.'
      },
      callouts: [
        { zh: 'HBM4 22 TB/s 将整卡 HBM 读遍周期压缩至 ~13–15 ms', en: '22 TB/s HBM4 shrinks full-HBM drain cycle to ~13–15 ms' },
        { zh: 'NVLink-C2C 翻倍至 1.8 TB/s，NVLink 6 单卡达 3.6 TB/s', en: '1.8 TB/s NVLink-C2C and 3.6 TB/s NVLink 6 per GPU' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'Inside NVIDIA Rubin GPU Architecture', en: 'Inside NVIDIA Rubin GPU Architecture' },
      sourceUrl: 'https://developer.nvidia.com/blog/inside-nvidia-rubin-gpu-architecture-powering-the-era-of-agentic-ai/'
    },
    'nvidia-nvfp4-scaling': {
      id: 'nvidia-nvfp4-scaling',
      vendor: 'nvidia',
      modules: ['atlas', 'precision'],
      src: './assets/official/nvidia-nvfp4-scaling.webp',
      width: 735,
      height: 317,
      title: { zh: 'MXFP4（E8M0 2 的幂缩放）vs NVFP4（E4M3 精细浮点缩放）', en: 'MXFP4 (E8M0 Power-of-Two) vs. NVFP4 (E4M3 Fractional Scale)' },
      caption: {
        zh: 'MXFP4 只能取 2 的整数次幂作为块缩放因子，量化步长粗糙；NVFP4 用带 3 位尾数的 FP8 E4M3 大幅降低误差。',
        en: 'MXFP4 restricts block scales to powers of two (E8M0), whereas NVFP4 uses fractional FP8 E4M3 scales for far lower quantization error.'
      },
      callouts: [
        { zh: '同一组输入：MXFP4 将 -3.54 / -3.14 压成 -4.0 / -3.0，NVFP4 保留 -3.50 / 1.75', en: 'Same input slice: MXFP4 rounds coarsely while NVFP4 preserves fractional precision' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference', en: 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference' },
      sourceUrl: 'https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/'
    },
    'nvidia-nvfp4-vs-mxfp4': {
      id: 'nvidia-nvfp4-vs-mxfp4',
      vendor: 'nvidia',
      modules: ['precision'],
      src: './assets/official/nvidia-nvfp4-vs-mxfp4.gif',
      width: 833,
      height: 358,
      title: { zh: 'NVFP4（16 元素块）vs MXFP4（32 元素块）微缩放结构动态对比', en: 'MXFP4 (32-Elem Block) vs. NVFP4 (16-Elem Block) Structure' },
      caption: {
        zh: 'NVFP4 将缩放块从 32 元素缩小到 16 元素并叠加全局 FP32 缩放，把离群值影响锁在更小范围内。',
        en: 'Halving the microscaling block from 32 elements (MXFP4) to 16 elements (NVFP4) isolates outliers locally.'
      },
      callouts: [
        { zh: 'MXFP4：32×E2M1 + 1×E8M0；NVFP4：16×E2M1 + 1×E4M3 + Tensor FP32', en: 'MXFP4: 32×E2M1 + E8M0; NVFP4: 16×E2M1 + E4M3 + global FP32 scale' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference', en: 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference' },
      sourceUrl: 'https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/'
    },
    'nvidia-nvfp4-two-level': {
      id: 'nvidia-nvfp4-two-level',
      vendor: 'nvidia',
      modules: ['precision'],
      src: './assets/official/nvidia-nvfp4-two-level.gif',
      width: 853,
      height: 480,
      title: { zh: 'NVFP4 两级层次缩放原理动图（E2M1 + FP8 E4M3 + FP32）', en: 'NVFP4 Two-Level Hierarchical Scaling Diagram' },
      caption: {
        zh: '展示每元素 4-bit E2M1 如何通过块级 E4M3 与张量级 FP32 两级还原，实现无损低精度推理与预训练。',
        en: 'Shows how 4-bit E2M1 values combine per-16 E4M3 block scales with a per-tensor FP32 scale.'
      },
      callouts: [
        { zh: '还原公式：x = x_E2M1 × s_block(E4M3) × s_tensor(FP32)', en: 'Reconstruction: x = x_E2M1 × s_block(E4M3) × s_tensor(FP32)' }
      ],
      copyright: '© NVIDIA Corporation',
      sourceTitle: { zh: 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference', en: 'Introducing NVFP4 for Efficient and Accurate Low-Precision Inference' },
      sourceUrl: 'https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/'
    },
    'google-tpu-v4-chip': {
      id: 'google-tpu-v4-chip',
      vendor: 'google',
      modules: ['compare'],
      src: './assets/official/google-tpu-v4-chip.webp',
      width: 762,
      height: 260,
      title: { zh: 'Google Cloud TPU v4 芯片架构图（双核 MegaCore）', en: 'Google Cloud TPU v4 Chip Layout (Dual TensorCore)' },
      caption: {
        zh: 'Google 首代搭载 3D Torus + OCS 光交换的大规模训练芯片架构。',
        en: 'Google\'s first production optical-OCS 3D Torus TPU chip layout.'
      },
      callouts: [
        { zh: '无硬件隐式 Cache，全部片上 SRAM 显式交给 XLA 编译器调度', en: 'Zero implicit hardware cache; on-chip VMEM statically scheduled by XLA' }
      ],
      copyright: '© Google LLC',
      sourceTitle: { zh: 'Google Cloud TPU v4 Documentation', en: 'Google Cloud TPU v4 Documentation' },
      sourceUrl: 'https://cloud.google.com/tpu/docs/v4'
    },
    'google-tpu-v5p-torus': {
      id: 'google-tpu-v5p-torus',
      vendor: 'google',
      modules: ['scaleup', 'compare'],
      src: './assets/official/google-tpu-v5p-torus.webp',
      width: 814,
      height: 742,
      title: { zh: 'Google Cloud TPU 3D Torus 立方体拓扑（2×2×1 到 4×4×4 积木）', en: 'Google Cloud TPU 3D Torus Cube Topologies (2×2×1 to 4×4×4)' },
      caption: {
        zh: 'TPU v4 / v5p / v7 以 4×4×4（64 芯）立方体为基本积木，经光电路交换机（OCS）动态拼装至数千芯 Pod。',
        en: 'TPU v4/v5p/v7 scale from 4×4×4 (64-chip) cubes interconnected dynamically via Optical Circuit Switches (OCS).'
      },
      callouts: [
        { zh: 'X/Y/Z 三维 ICI 邻居直连，无电交换机跳数开销', en: 'Direct X/Y/Z neighbor ICI links eliminate electrical switch hops' },
        { zh: '单节点故障时 OCS 旋转微镜光学绕行，保持 3D 环面闭合', en: 'Optical OCS MEMS mirrors route around faulty cubes live' }
      ],
      copyright: '© Google LLC',
      sourceTitle: { zh: 'Google Cloud TPU v4 / v5p Architecture Docs', en: 'Google Cloud TPU v4 / v5p Architecture Docs' },
      sourceUrl: 'https://cloud.google.com/tpu/docs/v4'
    },
    'google-tpu-v6e-host': {
      id: 'google-tpu-v6e-host',
      vendor: 'google',
      modules: ['compare'],
      src: './assets/official/google-tpu-v6e-host.webp',
      width: 745,
      height: 552,
      title: { zh: 'Google Cloud TPU v6e（Trillium）主机与 ICI 切片拓扑', en: 'Google Cloud TPU v6e (Trillium) Host & ICI Slice Topology' },
      caption: {
        zh: '双路 Host CPU 通过 PCIe 驱动 8 颗 TPU v6e，芯片间直接通过 2D ICI 环面绕过 Host 完成集合通信。',
        en: 'Dual-socket host CPUs attach 8 TPU v6e chips via PCIe while chip-to-chip collectives run directly over 2D ICI.'
      },
      callouts: [
        { zh: 'MXU 尺寸翻倍至 256×256，单阵列每周期乘加达 4×', en: '256×256 MXU doubles array sides for 4× MACs/cycle per array' }
      ],
      copyright: '© Google LLC',
      sourceTitle: { zh: 'Google Cloud TPU v6e Documentation', en: 'Google Cloud TPU v6e Documentation' },
      sourceUrl: 'https://cloud.google.com/tpu/docs/v6e'
    },
    'google-tpu-v7-ironwood': {
      id: 'google-tpu-v7-ironwood',
      vendor: 'google',
      modules: ['atlas', 'scaleup', 'compare'],
      src: './assets/official/google-tpu-v7-ironwood.webp',
      width: 2554,
      height: 1212,
      title: { zh: 'Google Cloud TPU v7（Ironwood / TPU7x）双芯粒官方架构图', en: 'Google Cloud TPU v7 (Ironwood / TPU7x) Dual-Chiplet Architecture' },
      caption: {
        zh: '两颗逻辑芯粒共集成 2 个超大 TensorCore（4× MXU + VPU + VMEM）、4 颗 SparseCore、8 叠 HBM3E（192 GiB）与独立 ICI SerDes 芯粒。',
        en: 'Dual logic chiplets housing 2 giant TensorCores (4× MXU + VPU + VMEM), 4 SparseCores, 8× HBM3E stacks (192 GiB), and an ICI SerDes chiplet.'
      },
      callouts: [
        { zh: '对比 GPU 百个小 SM：TPU 仅 2 个超大 TensorCore，把硅片留给脉动阵列与 VMEM', en: 'Contrast with 100+ GPU SMs: 2 giant TensorCores maximize MXU & VMEM silicon' },
        { zh: '4 颗专用 SparseCore 加速 Embedding 与 MoE 稀疏路由，单芯 4,614 TFLOPS FP8', en: '4 dedicated SparseCores for embeddings/MoE; 4,614 TFLOPS native FP8 per chip' }
      ],
      copyright: '© Google LLC',
      sourceTitle: { zh: 'Google Cloud TPU7x (Ironwood) Documentation', en: 'Google Cloud TPU7x (Ironwood) Documentation' },
      sourceUrl: 'https://cloud.google.com/tpu/docs/tpu7x'
    },
    'huawei-ascend-910c-chip': {
      id: 'huawei-ascend-910c-chip',
      vendor: 'huawei',
      modules: ['atlas', 'compare'],
      src: './assets/official/huawei-ascend-910c-chip.webp',
      width: 778,
      height: 527,
      title: { zh: '华为昇腾 910C（Atlas A3）双 Die 封装逻辑架构图', en: 'Huawei Ascend 910C Dual-Die Package Architecture' },
      caption: {
        zh: '两颗相同计算 Die 合封共享 8 组 HBM 堆栈与高带宽片间互联，向上直连灵衢（UB Plane）Scale-Up，向下连 RDMA Scale-Out。',
        en: 'Two identical compute dies co-packaged with 8 HBM stacks and cross-die fabric, attaching to the Unified Bus (UB) Scale-Up plane and RDMA Scale-Out plane.'
      },
      callouts: [
        { zh: '每 Die 含 24 AIC 矩阵核 + 48 AIV 矢量核（CANNLab 910_9362 实测单 Die BF16 GEMM 232–248 TFLOPS）', en: 'Per die: 24 AIC Cube + 48 AIV Vector cores (measured single-die BF16 GEMM 232–248 TFLOPS on Ascend910_9362)' },
        { zh: '片上 192 KB 显式 UB 需手写 MTE2→计算→MTE3 三段流水与 94 KB×2 双缓冲', en: 'Explicit 192 KB UB scratchpad requires MTE2→Compute→MTE3 pipelining & 94 KB×2 double buffering' }
      ],
      copyright: '© Huawei Technologies Co., Ltd.',
      sourceTitle: { zh: 'Serving Large Language Models on Huawei CloudMatrix384 (arXiv:2506.12708, Fig. 3)', en: 'Serving Large Language Models on Huawei CloudMatrix384 (arXiv:2506.12708, Fig. 3)' },
      sourceUrl: 'https://arxiv.org/abs/2506.12708'
    },
    'huawei-ascend-cloudmatrix384': {
      id: 'huawei-ascend-cloudmatrix384',
      vendor: 'huawei',
      modules: ['scaleup', 'compare'],
      src: './assets/official/huawei-ascend-cloudmatrix384.webp',
      width: 1295,
      height: 575,
      title: { zh: '华为 CloudMatrix384（Atlas 900 A3）384 NPU 超节点架构图', en: 'Huawei CloudMatrix384 (Atlas 900 A3) 384-NPU Supernode' },
      caption: {
        zh: '384 颗昇腾 NPU + 192 颗鲲鹏 CPU 经两级灵衢（UB）交换机构成全对等无阻塞 Scale-Up 超节点，支持 EP320。',
        en: '384 Ascend NPUs + 192 Kunpeng CPUs interconnected via two-tier Unified Bus (UB) switches into one peer-to-peer Scale-Up supernode (supporting EP320).'
      },
      callouts: [
        { zh: '跨节点 UB 互联延迟 < 1 µs、带宽折损 < 3%，突破单机 8 卡边界', en: 'Cross-node UB latency < 1 µs with < 3% bandwidth degradation beyond 8-card nodes' },
        { zh: '三网分离：灵衢 UB（Scale-Up）+ RDMA（Scale-Out 至 165K NPU）+ 擎天卡 VPC', en: 'Three planes: UB Scale-Up + RDMA Scale-Out (up to 165K NPUs) + Qingtian VPC' }
      ],
      copyright: '© Huawei Technologies Co., Ltd.',
      sourceTitle: { zh: 'Serving Large Language Models on Huawei CloudMatrix384 (arXiv:2506.12708, Fig. 2)', en: 'Serving Large Language Models on Huawei CloudMatrix384 (arXiv:2506.12708, Fig. 2)' },
      sourceUrl: 'https://arxiv.org/abs/2506.12708'
    },
    'huawei-ascend-a3-node': {
      id: 'huawei-ascend-a3-node',
      vendor: 'huawei',
      modules: ['scaleup', 'compare'],
      src: './assets/official/huawei-ascend-a3-node.webp',
      width: 1289,
      height: 740,
      title: { zh: '华为昇腾 A3 单节点逻辑图（8 NPU + 4 鲲鹏 CPU + 7 灵衢交换芯片）', en: 'Huawei Ascend 910C Node (8 NPUs + 4 Kunpeng CPUs + 7 UB Switches)' },
      caption: {
        zh: '节点内 8 颗 910C 与 4 颗鲲鹏 CPU 全部直连 7 颗板载 L1 灵衢交换芯片，形成统一内存访问与低延迟全互联。',
        en: '8 Ascend 910C NPUs and 4 Kunpeng CPUs attach directly to 7 onboard L1 UB switches for unified peer-to-peer interconnect.'
      },
      callouts: [
        { zh: '7 颗板载 L1 UB Switch 分别直连上层 7 个独立 L2 UB 子平面', en: '7 onboard L1 UB switches map 1:1 to 7 non-blocking L2 UB sub-planes' }
      ],
      copyright: '© Huawei Technologies Co., Ltd.',
      sourceTitle: { zh: 'Serving Large Language Models on Huawei CloudMatrix384 (arXiv:2506.12708, Fig. 4)', en: 'Serving Large Language Models on Huawei CloudMatrix384 (arXiv:2506.12708, Fig. 4)' },
      sourceUrl: 'https://arxiv.org/abs/2506.12708'
    }
  };

  const FIG_ALIASES = {
    'volta-arch': 'nvidia-volta-v100-chip',
    'turing-arch': 'nvidia-turing-tensor-core',
    'ampere-arch': 'nvidia-ampere-a100-chip',
    'hopper-arch': 'nvidia-hopper-h100-chip',
    'blackwell-dual-die': 'nvidia-blackwell-dual-die',
    'rubin-arch': 'nvidia-rubin-chip',
    'rubin-dual-die': 'nvidia-rubin-chip',
    'gb200-nvl72-rack': 'nvidia-gb200-nvl72-rack',
    'nvfp4-scaling': 'nvidia-nvfp4-scaling',
    'nvfp4-vs-mxfp4': 'nvidia-nvfp4-vs-mxfp4',
    'nvfp4-two-level': 'nvidia-nvfp4-two-level',
    'tpu-torus-ocs': 'google-tpu-v5p-torus',
    'nvidia-sm-arch': 'nvidia-blackwell-sm',
    'tpu-tensorcore': 'google-tpu-v7-ironwood',
    'ascend-davinci': 'huawei-ascend-910c-chip',
    'ascend-cloudmatrix384': 'huawei-ascend-cloudmatrix384',
    'ascend-a3-node': 'huawei-ascend-a3-node'
  };

  function resolveFigId(rawId) {
    if (!rawId) return null;
    const key = String(rawId).trim();
    if (FIGURES[key]) return key;
    const mapped = FIG_ALIASES[key];
    return mapped && FIGURES[mapped] ? mapped : null;
  }

  function getFigure(figId) {
    const resolved = resolveFigId(figId);
    return resolved ? FIGURES[resolved] : null;
  }

  function listFigures({ vendor, module } = {}) {
    return Object.values(FIGURES).filter((f) => {
      if (vendor && f.vendor !== vendor) return false;
      if (module && (!f.modules || !f.modules.includes(module))) return false;
      return true;
    });
  }

  /**
   * Resolve the best matching official vendor diagram for any classic atlas plate state.
   */
  function figureForAtlas({ layer, product, family, core, topic } = {}) {
    if (layer === 'system') {
      if (product?.trays) {
        return product.family === 'R200' ? 'nvidia-rubin-chip' : 'nvidia-gb200-nvl72-rack';
      }
      if (product?.family === 'H100' || product?.family === 'H200' || product?.family === 'H20/H800') return 'nvidia-hopper-h100-chip';
      if (product?.family === 'B200' || product?.family === 'B300') return 'nvidia-blackwell-dual-die';
      if (product?.family === 'A100' || product?.family === 'A800') return 'nvidia-ampere-a100-chip';
      return 'nvidia-volta-v100-chip';
    }
    if (layer === 'gpu') {
      if (family === 'R200') return 'nvidia-rubin-chip';
      if (family === 'B200' || family === 'B300') return 'nvidia-blackwell-dual-die';
      if (family === 'H100' || family === 'H200' || family === 'H20/H800') return 'nvidia-hopper-h100-chip';
      if (family === 'A100' || family === 'A800' || family === 'L40S' || family === 'RTX') return 'nvidia-ampere-a100-chip';
      return 'nvidia-volta-v100-chip';
    }
    if (layer === 'core') {
      if (topic === 'precision') return 'nvidia-nvfp4-scaling';
      if (topic === 'tpu') return 'google-tpu-v7-ironwood';
      if (topic === 'ascend') return 'huawei-ascend-910c-chip';
      if (core === 'rubin') return 'nvidia-rubin-chip';
      if (core === 'blackwell') return 'nvidia-blackwell-sm';
      if (core === 'hopper') return 'nvidia-hopper-h100-sm';
      if (core === 'ampere') return 'nvidia-ampere-a100-sm';
      return 'nvidia-volta-v100-sm';
    }
    return null;
  }

  /* -------------------- High-Res Lightbox Modal -------------------- */
  let lightboxEl = null;
  let currentFigId = null;

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    const dlg = document.createElement('dialog');
    dlg.id = 'fig-lightbox';
    dlg.className = 'fig-lightbox';
    dlg.setAttribute('closedby', 'any');
    dlg.setAttribute('aria-labelledby', 'fig-lb-title');
    dlg.innerHTML =
      '<div class="fig-lb-head">' +
        '<div class="fig-lb-title-wrap">' +
          '<span class="v2-badge v2-badge-green" id="fig-lb-vendor"></span>' +
          '<h2 id="fig-lb-title"></h2>' +
        '</div>' +
        '<div class="fig-lb-nav">' +
          '<button type="button" class="v2-btn" id="fig-lb-prev" aria-label="Previous">←</button>' +
          '<button type="button" class="v2-btn" id="fig-lb-next" aria-label="Next">→</button>' +
          '<button type="button" class="fig-lb-close" id="fig-lb-close" aria-label="Close">' +
            '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<div class="fig-lb-stage">' +
        '<img id="fig-lb-img" alt="" decoding="async">' +
      '</div>' +
      '<div class="fig-lb-meta">' +
        '<p id="fig-lb-caption" class="fig-lb-caption"></p>' +
        '<ul id="fig-lb-callouts" class="fig-lb-callouts"></ul>' +
        '<div class="fig-lb-foot">' +
          '<span id="fig-lb-copy" class="fig-lb-copy"></span>' +
          '<a id="fig-lb-source" class="fig-lb-source" target="_blank" rel="noopener"></a>' +
        '</div>' +
      '</div>';

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) dlg.close();
    });
    dlg.querySelector('#fig-lb-close').addEventListener('click', () => dlg.close());
    dlg.querySelector('#fig-lb-prev').addEventListener('click', () => stepLightbox(-1));
    dlg.querySelector('#fig-lb-next').addEventListener('click', () => stepLightbox(1));
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepLightbox(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepLightbox(1); }
    });
    document.body.append(dlg);
    lightboxEl = dlg;
    return dlg;
  }

  function stepLightbox(delta) {
    if (!currentFigId) return;
    const all = Object.keys(FIGURES);
    const idx = all.indexOf(currentFigId);
    if (idx < 0) return;
    const nextId = all[(idx + delta + all.length) % all.length];
    renderLightboxContent(nextId);
  }

  function renderLightboxContent(figId) {
    const fig = FIGURES[figId];
    if (!fig || !lightboxEl) return;
    currentFigId = figId;
    const vendorNames = {
      nvidia: A.t('NVIDIA 官方原图', 'Official NVIDIA Diagram'),
      google: A.t('Google Cloud 官方原图', 'Official Google Cloud Diagram'),
      huawei: A.t('华为昇腾官方论文图', 'Official Huawei Ascend Figure')
    };
    const badgeTone = { nvidia: 'green', google: 'blue', huawei: 'orange' }[fig.vendor] || 'neutral';
    const vEl = lightboxEl.querySelector('#fig-lb-vendor');
    vEl.className = 'v2-badge v2-badge-' + badgeTone;
    vEl.textContent = vendorNames[fig.vendor] || fig.vendor;

    lightboxEl.querySelector('#fig-lb-title').textContent = A.t(fig.title);
    const img = lightboxEl.querySelector('#fig-lb-img');
    img.src = fig.src;
    img.alt = A.t(fig.title);
    img.width = fig.width;
    img.height = fig.height;

    lightboxEl.querySelector('#fig-lb-caption').textContent = A.t(fig.caption);
    const ul = lightboxEl.querySelector('#fig-lb-callouts');
    ul.replaceChildren();
    for (const item of (fig.callouts || [])) {
      const li = document.createElement('li');
      li.textContent = A.t(item);
      ul.append(li);
    }
    ul.hidden = !(fig.callouts && fig.callouts.length);

    lightboxEl.querySelector('#fig-lb-copy').textContent =
      fig.copyright + ' · ' + A.t('仅作非商业技术科普参考', 'Educational reference only');
    const srcA = lightboxEl.querySelector('#fig-lb-source');
    srcA.href = fig.sourceUrl;
    srcA.textContent = A.t('原始出处：', 'Source: ') + A.t(fig.sourceTitle) + ' ↗';

    lightboxEl.querySelector('#fig-lb-prev').setAttribute('aria-label', A.t('上一张官方原图', 'Previous official figure'));
    lightboxEl.querySelector('#fig-lb-next').setAttribute('aria-label', A.t('下一张官方原图', 'Next official figure'));
    lightboxEl.querySelector('#fig-lb-close').setAttribute('aria-label', A.t('关闭原图查看器', 'Close figure viewer'));
  }

  function openLightbox(figId) {
    const resolved = resolveFigId(figId);
    if (!resolved || !FIGURES[resolved]) return;
    const dlg = ensureLightbox();
    renderLightboxContent(resolved);
    if (!dlg.open) dlg.showModal();
  }

  function closeLightbox() {
    if (lightboxEl?.open) lightboxEl.close();
  }

  /**
   * Reusable Official Architecture Figure card with click-to-zoom Lightbox.
   * Supports BOTH officialFigure(figId, opts) AND officialFigure({ id | figId | key, ... }).
   * opts: { compact = false, showCallouts = !compact, showSource = true, className = '' }
   */
  function officialFigure(figIdOrOpts, maybeOpts = {}) {
    const isObjArg = figIdOrOpts && typeof figIdOrOpts === 'object';
    const rawId = isObjArg ? (figIdOrOpts.id || figIdOrOpts.figId || figIdOrOpts.key) : figIdOrOpts;
    const opts = isObjArg ? figIdOrOpts : (maybeOpts || {});
    const resolved = resolveFigId(rawId);
    const fig = resolved ? FIGURES[resolved] : null;
    if (!fig) return null;
    const {
      compact = false,
      showCallouts = !compact,
      showSource = true,
      className = ''
    } = opts;

    const wrap = document.createElement('figure');
    wrap.className = ['v2-official-fig', compact ? 'is-compact' : '', className].filter(Boolean).join(' ');
    wrap.dataset.figId = fig.id;

    const head = document.createElement('div');
    head.className = 'v2-of-head';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'v2-of-titles';
    const badgeTone = { nvidia: 'green', google: 'blue', huawei: 'orange' }[fig.vendor] || 'neutral';
    titleWrap.append(
      A.ui.badge(A.t('官方原图', 'Official'), badgeTone),
      (() => {
        const strong = document.createElement('strong');
        strong.textContent = A.t(fig.title);
        return strong;
      })()
    );
    const zoomBtn = document.createElement('button');
    zoomBtn.type = 'button';
    zoomBtn.className = 'v2-btn v2-of-zoom';
    zoomBtn.textContent = A.t('高清放大 ⤢', 'Zoom HD ⤢');
    zoomBtn.addEventListener('click', () => openLightbox(fig.id));
    head.append(titleWrap, zoomBtn);

    const frame = document.createElement('button');
    frame.type = 'button';
    frame.className = 'v2-of-frame';
    frame.setAttribute('aria-label', A.t('点击放大查看：', 'Click to enlarge: ') + A.t(fig.title));
    const img = document.createElement('img');
    img.src = fig.src;
    img.alt = A.t(fig.title);
    img.width = fig.width;
    img.height = fig.height;
    img.loading = 'eager';
    img.decoding = 'async';
    frame.append(img);
    frame.addEventListener('click', () => openLightbox(fig.id));

    const cap = document.createElement('figcaption');
    cap.className = 'v2-of-cap';
    const p = document.createElement('p');
    p.textContent = A.t(fig.caption);
    cap.append(p);

    if (showCallouts && fig.callouts?.length) {
      const ul = document.createElement('ul');
      ul.className = 'v2-of-callouts';
      for (const c of fig.callouts) {
        const li = document.createElement('li');
        li.textContent = A.t(c);
        ul.append(li);
      }
      cap.append(ul);
    }

    if (showSource) {
      const foot = document.createElement('div');
      foot.className = 'v2-of-foot';
      const copySpan = document.createElement('span');
      copySpan.textContent = fig.copyright;
      const a = document.createElement('a');
      a.href = fig.sourceUrl;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = A.t(fig.sourceTitle) + ' ↗';
      foot.append(copySpan, a);
      cap.append(foot);
    }

    wrap.append(head, frame, cap);
    return wrap;
  }

  A.onLangChange(() => {
    if (lightboxEl?.open && currentFigId) renderLightboxContent(currentFigId);
  });

  A.figures = Object.freeze(FIGURES);
  A.figureAliases = Object.freeze(FIG_ALIASES);
  A.resolveFigId = resolveFigId;
  A.getFigure = getFigure;
  A.listFigures = listFigures;
  A.figureForAtlas = figureForAtlas;
  A.ui.officialFigure = officialFigure;
  A.ui.openLightbox = openLightbox;
  A.ui.closeLightbox = closeLightbox;
})();
