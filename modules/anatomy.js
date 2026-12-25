/* Tab 1: Architecture Anatomy (Official High-Resolution Vendor Diagrams ONLY).
 * Zero hand-drawn abstract block SVGs. Pairs every official diagram with:
 *   1. Clickable Diagram Term Chips (strict 3-line MECE definitions: What / Layer / In Code)
 *   2. Side-by-side Compute Logic (hardware dataflow & bottleneck) + Program Mapping (1-to-1 SW↔HW + primitive anchor)
 *   3. Compact MECE jumps to other tabs (no duplicated calculators or redundant tables). */
(() => {
  'use strict';

  const ATLAS = window.NVAtlas;
  if (!ATLAS) return;

  const LAYERS = [
    { id: 'system', label: { zh: '机柜与系统', en: 'System & Rack' } },
    { id: 'chip', label: { zh: '芯片封装', en: 'Chip & Die' } },
    { id: 'core', label: { zh: '计算核', en: 'SM & Core' } },
    { id: 'memory', label: { zh: '存储与数据通路', en: 'Memory & Dataflow' } }
  ];

  const ARCHS = [
    { id: 'blackwell', vendor: 'nvidia', label: { zh: 'Blackwell B200 / NVL72', en: 'Blackwell B200 / NVL72' }, badge: 'SM100' },
    { id: 'hopper', vendor: 'nvidia', label: { zh: 'Hopper H100 / H200', en: 'Hopper H100 / H200' }, badge: 'SM90' },
    { id: 'rubin', vendor: 'nvidia', label: { zh: 'Vera Rubin R200', en: 'Vera Rubin R200' }, badge: 'R200' },
    { id: 'ampere', vendor: 'nvidia', label: { zh: 'Ampere A100', en: 'Ampere A100' }, badge: 'SM80' },
    { id: 'turing', vendor: 'nvidia', label: { zh: 'Turing T4', en: 'Turing T4' }, badge: 'SM75' },
    { id: 'volta', vendor: 'nvidia', label: { zh: 'Volta V100', en: 'Volta V100' }, badge: 'SM70' },
    { id: 'tpu', vendor: 'google', label: { zh: 'Google TPU v7 / v5p', en: 'Google TPU v7 / v5p' }, badge: 'TPU' },
    { id: 'ascend', vendor: 'huawei', label: { zh: '华为昇腾 910C / A3', en: 'Huawei Ascend 910C / A3' }, badge: 'NPU' }
  ];

  /* Exact official figure + diagram-specific term chips for every (layer × arch) cell. */
  const CELL_MAP = {
    system: {
      blackwell: {
        figs: ['nvidia-gb200-nvl72-rack'],
        terms: ['nvl72', 'nvswitch', 'nvlink', 'nvlink-c2c', 'ep-tp-pp', 'hbm'],
        chain: '36× Grace CPU ─NVLink-C2C→ 72× Blackwell GPU ⇄ 9× NVSwitch (130 TB/s All-to-All)',
        compute: {
          dataIn: { zh: '18 计算托盘 × 4 GPU 经 1,296 条铜缆直连 9 个交换托盘，单域 13.8 TB HBM3e。', en: '18 compute trays (4 GPUs each) wire via 1,296 copper NVLink 5 cables into 9 switch trays (13.8 TB HBM3e).' },
          op: { zh: '机柜级 NVLS 网络内规约（SHARP）+ 72 卡无阻塞 MoE All-to-All 专家路由。', en: 'Rack-wide NVLS in-network SHARP AllReduce and full-bisection 72-GPU MoE All-to-All dispatch.' },
          bottleneck: { zh: '单机柜 ~120 kW 液冷与铜缆距离墙；跨出 NVL72 落入 IB/Ethernet 约 8× 带宽悬崖。', en: '~120 kW liquid-cooling and copper reach ceiling; leaving NVL72 hits an ~8× Scale-Out bandwidth cliff.' }
        },
        codeAnchor: {
          lang: 'PyTorch / NCCL · EP=72 inside NVL72',
          code: 'dist.all_to_all_single(recv_tokens, send_tokens, group=ep72_nvlink)\n# EP/TP locked in 130 TB/s NVLink domain; only PP crosses InfiniBand'
        }
      },
      hopper: {
        figs: ['nvidia-hopper-h100-chip'],
        terms: ['nvlink', 'nvswitch', 'pcie', 'hbm', 'ep-tp-pp', 'kv-cache'],
        chain: 'Dual x86 CPU ─PCIe Gen5 (128 GB/s)→ 8× H100 SXM5 ⇄ 4× NVSwitch (900 GB/s/GPU)',
        compute: {
          dataIn: { zh: 'HGX 8 卡底板经 4 颗 NVSwitch 全互联（单卡 900 GB/s）；H100 共 640 GB / H200 共 1.13 TB HBM3e。', en: 'HGX 8-GPU baseboard wired via 4 NVSwitches (900 GB/s/GPU); 640 GB HBM3 on H100 or 1.13 TB HBM3e on H200.' },
          op: { zh: '8 卡 TP=8 稠密张量并行或中小 MoE 专家并行，配合 8×400G InfiniBand 跨机扩展。', en: 'Intra-node TP=8 dense tensor parallelism and small MoE EP, paired with 8×400G InfiniBand Scale-Out.' },
          bottleneck: { zh: '8 卡单域边界：万亿参数 MoE 无法放进 8 卡显存，跨机开 EP 立刻撞上 InfiniBand 通信墙。', en: '8-GPU domain wall: trillion-parameter MoE overflows 8-card HBM and stalls on cross-node IB if EP spans nodes.' }
        },
        codeAnchor: {
          lang: 'vLLM / SGLang · HGX H100/H200',
          code: 'vllm serve meta-llama/Llama-3.3-70B-Instruct \\\n  --tensor-parallel-size 8 --kv-cache-dtype fp8'
        }
      },
      rubin: {
        figs: ['nvidia-rubin-chip', 'nvidia-gb200-nvl72-rack'],
        terms: ['nvl72', 'nvlink', 'nvlink-c2c', 'hbm', 'ep-tp-pp', 'tpot-ttft'],
        chain: 'Vera CPU ─NVLink-C2C (1.8 TB/s)→ Rubin R200 × 72/144+ ⇄ NVLink 6 (3.6 TB/s/GPU)',
        compute: {
          dataIn: { zh: 'NVLink 6 单卡翻倍至 3.6 TB/s，单卡 288 GB HBM4（22 TB/s）支撑 VR200 NVL144 / Ultra NVL576 超节点。', en: 'NVLink 6 doubles to 3.6 TB/s/GPU with 288 GB HBM4 (22 TB/s) powering VR200 NVL144 and Ultra NVL576 racks.' },
          op: { zh: '面向长思维链与 Agentic 推理的超大单域 EP/TP 与低延迟高并发 Decode。', en: 'Ultra-wide single-domain EP/TP designed for long reasoning chains and high-concurrency agentic decode.' },
          bottleneck: { zh: '整机柜供电与液冷密度持续攀升；部分微架构参数仍以官方最终白皮书为准。', en: 'Rack power and liquid-cooling density remain the physical frontier; final whitepaper details pending.' }
        },
        codeAnchor: {
          lang: 'Cluster Topology · NVL144 / NVL576',
          code: '# Single Scale-Up domain scales from 72 -> 144+ GPUs\n# Keeps massive MoE EP inside NVLink 6 (3.6 TB/s/GPU)'
        }
      },
      ampere: {
        figs: ['nvidia-ampere-mig', 'nvidia-ampere-a100-chip'],
        terms: ['mig', 'nvlink', 'nvswitch', 'pcie', 'hbm', 'gigathread'],
        chain: 'Dual x86 CPU ─PCIe Gen4→ 8× A100 SXM4 (NVLink 3 600 GB/s) / Up to 7× MIG Slices',
        compute: {
          dataIn: { zh: 'DGX/HGX A100 8 卡经 NVSwitch 3 互联（600 GB/s/卡）；单卡 80 GB HBM2e 可硬切成最多 7 个 MIG 实例。', en: 'DGX/HGX A100 links 8 GPUs via NVSwitch 3 (600 GB/s/GPU); each 80 GB card partitions into up to 7 MIG slices.' },
          op: { zh: '训练跑 8 卡 BF16 TP/DP；云端多租户推理按 MIG 隔离独占 SM、L2 与 HBM 通道。', en: '8-GPU BF16 training via NVLink 3; multi-tenant cloud serving via hardware-isolated MIG slices.' },
          bottleneck: { zh: '相比 Hopper/Blackwell 缺少原生 FP8/FP4，HBM2e 2.04 TB/s 限制大参数 Decode 吞吐。', en: 'Lacks native FP8/FP4 silicon; 2.04 TB/s HBM2e limits large-LLM decode throughput.' }
        },
        codeAnchor: {
          lang: 'Shell · Ampere MIG Hardware Slicing',
          code: 'sudo nvidia-smi -i 0 -mig 1\nsudo nvidia-smi mig -cgi 1g.10gb,2g.20gb,4g.40gb -C'
        }
      },
      turing: {
        figs: ['nvidia-turing-tensor-core'],
        terms: ['pcie', 'tensor-core', 'sm', 'kv-cache', 'tpot-ttft'],
        chain: 'x86 Host ─PCIe Gen3 ×16 (32 GB/s)→ T4 70W Single-Slot Card (16 GB GDDR6)',
        compute: {
          dataIn: { zh: '无需外接供电的 70W 半高半长 PCIe 推理卡，16 GB GDDR6（320 GB/s），直接插满标准 1U/2U 机架。', en: 'Slot-powered 70W low-profile PCIe card with 16 GB GDDR6 (320 GB/s) dropping into standard 1U/2U servers.' },
          op: { zh: '第 2 代 Tensor Core 首次补齐 INT8（130 TOPS）与 INT4（260 TOPS），专攻低功耗在线推理。', en: '2nd-gen Tensor Cores add INT8 (130 TOPS) and INT4 (260 TOPS) for power-efficient online inference.' },
          bottleneck: { zh: '无 NVLink 卡间直连、仅 16 GB 显存与 320 GB/s 带宽，仅适合单卡中小模型。', en: 'No NVLink, 16 GB VRAM, and 320 GB/s bandwidth limit T4 to single-card small/medium models.' }
        },
        codeAnchor: {
          lang: 'TensorRT · INT8 Calibration on T4',
          code: 'trtexec --onnx=model.onnx --int8 --fp16 \\\n  --saveEngine=model_t4_int8.plan'
        }
      },
      volta: {
        figs: ['nvidia-volta-v100-chip'],
        terms: ['nvlink', 'pcie', 'hbm', 'sm', 'tensor-core'],
        chain: 'Dual x86 CPU ─PCIe Gen3→ 8× V100 SXM2 (Hybrid Cube Mesh · NVLink 2 300 GB/s)',
        compute: {
          dataIn: { zh: 'DGX-1 8 颗 V100 无 NVSwitch，靠混合立方体点对点直连（单卡 6 条 NVLink 2，共 300 GB/s）。', en: 'DGX-1 wires 8 V100s in a switchless Hybrid Cube Mesh (6× NVLink 2 per GPU, 300 GB/s).' },
          op: { zh: '首代 Tensor Core 把深度学习矩阵训练推进 FP16 混合精度时代（125 TFLOPS）。', en: '1st-gen Tensor Cores launched FP16 mixed-precision deep learning training (125 TFLOPS).' },
          bottleneck: { zh: '缺少交换芯片导致跨远端卡需多跳；无 BF16 须依赖 FP16 Loss Scaling。', en: 'No NVSwitch means multi-hop remote pairs; no BF16 requires careful FP16 Loss Scaling.' }
        },
        codeAnchor: {
          lang: 'PyTorch AMP · Volta FP16 + GradScaler',
          code: 'scaler = torch.cuda.amp.GradScaler()\nwith torch.autocast("cuda", dtype=torch.float16):\n    scaler.scale(loss).backward(); scaler.step(opt)'
        }
      },
      tpu: {
        figs: ['google-tpu-v5p-torus', 'google-tpu-v6e-host'],
        terms: ['ici', 'ocs', 'dcn', 'vmem', 'sparsecore', 'ep-tp-pp'],
        chain: '4×4×4 (64-Chip) Cube ─3D Torus ICI (1.2 TB/s)→ MEMS Optical OCS ─→ 8,960–9,216 Chip Pod',
        compute: {
          dataIn: { zh: '无电交换机中心树：每颗 TPU 经 ICI 直连 X/Y/Z 6 邻居，64 芯立方体边界由 MEMS 光学 OCS 动态拼装。', en: 'Switchless 6-neighbor X/Y/Z ICI links assemble 64-chip cubes into multi-thousand-chip pods via optical OCS.' },
          op: { zh: '超大规模统一 ICI 域（TPU v5p 8,960 芯 / v7 Ironwood 9,216 芯），天然承载千卡级 3D 并行与 MoE。', en: 'Massive single ICI domains (8,960 on v5p; 9,216 on v7) run frontier 3D parallelism and MoE natively.' },
          bottleneck: { zh: '跨立方体跳数随规模增长，需靠 XLA GSPMD 静态编译器把集合通信对齐到 X/Y/Z 三轴。', en: 'Torus hop distance scales with cube size, relying on static XLA GSPMD partitioning along X/Y/Z axes.' }
        },
        codeAnchor: {
          lang: 'JAX / XLA · 3D Torus Mesh Sharding',
          code: 'mesh = jax.sharding.Mesh(devices.reshape(4, 4, 4), ("x", "y", "z"))\nsharding = NamedSharding(mesh, P("x", ("y", "z")))  # Maps to 3D ICI'
        }
      },
      ascend: {
        figs: ['huawei-ascend-cloudmatrix384', 'huawei-ascend-a3-node'],
        terms: ['lingqu-ub', 'hccs', 'aic', 'aiv', 'ep-tp-pp', 'kv-cache'],
        chain: '48× Node (8× 910C + 4× Kunpeng + 7× L1 UB Switch) ⇄ L2 UB Plane → 384-NPU Supernode',
        compute: {
          dataIn: { zh: 'CloudMatrix384 经两级灵衢（UB）交换把 384 颗 910C + 192 颗鲲鹏 CPU 连成全对等单域（聚合 ~49 TB HBM）。', en: 'Two-tier Unified Bus (UB) switches pool 384 Ascend 910C NPUs and 192 Kunpeng CPUs (~49 TB aggregate HBM).' },
          op: { zh: '单超节点内直接支撑 DeepSeek 671B 大 EP（EP320）与 Prefill/Decode 分离部署，跨节点延迟 <1µs。', en: 'Runs EP320 and Prefill/Decode disaggregation inside one supernode with <1 µs cross-node latency.' },
          bottleneck: { zh: '单 Die 实测算力/带宽低于 Blackwell，系统级靠 384 芯超大无阻塞 Scale-Up 规模补齐吞吐。', en: 'Lower per-die FLOPS/BW than Blackwell; compensates at system scale via 384-NPU peer-to-peer domain size.' }
        },
        codeAnchor: {
          lang: 'Ascend HCCL · CloudMatrix384 EP/PD',
          code: '# Unified Bus Scale-Up carries EP320 All-to-All (<3% BW drop)\n# Separate RDMA plane handles Scale-Out across supernodes'
        }
      }
    },

    chip: {
      blackwell: {
        figs: ['nvidia-blackwell-dual-die'],
        terms: ['gpc', 'tpc', 'sm', 'nv-hbi', 'cowos', 'hbm', 'nvlink', 'nvlink-c2c', 'decompression', 'ras'],
        chain: '8× HBM3e (8 TB/s) ⇄ Dual Compute Dies (10 TB/s NV-HBI on CoWoS-L) ⇄ Unified L2 → SMs',
        compute: {
          dataIn: { zh: '两颗光罩极限 Die 通过 CoWoS-L 硅桥上的 10 TB/s NV-HBI 缓存一致合封，共享 192–288 GB HBM3e。', en: 'Two reticle-limit dies unified over a 10 TB/s coherent NV-HBI bridge on CoWoS-L sharing 192–288 GB HBM3e.' },
          op: { zh: '单逻辑卡输出 2.25 PFLOPS BF16 / 4.5 PFLOPS FP8 / 9 PFLOPS 原生块缩放 NVFP4（Dense）。', en: 'Single logical GPU delivering 2.25 PF BF16, 4.5 PF FP8, and 9 PF native block-scaled NVFP4 (Dense).' },
          bottleneck: { zh: '算力涨幅远超显存带宽，NVFP4 拐点高达 ~1,125 FLOP/B，小 Batch Decode 高度受限于 8 TB/s HBM3e。', en: 'Compute outpaces HBM BW (NVFP4 ridge ~1,125 FLOP/B), leaving small-batch decode strongly bandwidth-bound.' }
        },
        codeAnchor: {
          lang: 'CUDA Runtime · Transparent Single Device',
          code: 'cudaSetDevice(0);  // Dual dies + 10 TB/s NV-HBI appear as 1 GPU\n// Zero NUMA sharding needed across Die 0 and Die 1'
        }
      },
      hopper: {
        figs: ['nvidia-hopper-h100-chip'],
        terms: ['gpc', 'tpc', 'sm', 'gigathread', 'l2', 'hbm', 'cowos', 'nvlink', 'pcie', 'cluster'],
        chain: 'GigaThread Engine → 8× GPC → 72× TPC → 144 SMs (132 active on H100) ⇄ 50 MB L2 ⇄ HBM3',
        compute: {
          dataIn: { zh: '8 个 GPC 对称排布在 50 MB 共享 L2 两侧；H100 SXM5 经良率屏蔽启用 132 SM（66 TPC），配 3.35 TB/s HBM3。', en: '8 GPCs flank a 50 MB shared L2; H100 SXM5 bins 132 SMs (66 TPCs) with 3.35 TB/s HBM3 (4.8 TB/s on H200).' },
          op: { zh: '单卡 989.5 TFLOPS BF16 / 1,979 TFLOPS FP8（Dense），首次支持同 GPC 内 Thread Block Cluster 协同。', en: '989.5 TF BF16 / 1,979 TF FP8 (Dense) with intra-GPC Thread Block Clusters and Distributed SMEM.' },
          bottleneck: { zh: 'BF16 拐点 295 FLOP/B（H100）至 206 FLOP/B（H200）；PCIe 版同时砍 SM 数、HBM 带宽与 NVSwitch。', en: '295 FLOP/B BF16 ridge (206 on H200); PCIe variant downgrades SMs, HBM bandwidth, and lacks NVSwitch.' }
        },
        codeAnchor: {
          lang: 'CUDA C++ · Cluster Mapped Inside One GPC',
          code: '__global__ void __cluster_dims__(2, 1, 1) gemm_kernel(...) {\n  // GigaThread co-schedules 2 CTAs on neighboring SMs in 1 GPC\n}'
        }
      },
      rubin: {
        figs: ['nvidia-rubin-chip'],
        terms: ['gpc', 'tpc', 'sm', 'nv-hbi', 'hbm', 'nvlink', 'nvlink-c2c', 'nvfp4'],
        chain: '8× HBM4 (22 TB/s · 288 GB) ⇄ Dual Compute Dies (Up to 224 SMs) ⇄ NVLink 6 (3.6 TB/s)',
        compute: {
          dataIn: { zh: '双 Die 最高 224 SM / 896 第 6 代 Tensor Core，首用 HBM4 将单卡显存带宽推至 ~22 TB/s（2.75× B200）。', en: 'Dual-die layout with up to 224 SMs / 896 6th-gen Tensor Cores and 288 GB HBM4 at ~22 TB/s (2.75× B200).' },
          op: { zh: '面向 Agentic AI 与长上下文推理大幅强化原生 NVFP4 吞吐，并把整卡 HBM 扫盘时间压至 ~13 ms。', en: 'Boosts native NVFP4 throughput for agentic AI while compressing full-HBM drain time to ~13 ms.' },
          bottleneck: { zh: '极高 HBM4 与封装供电门槛；架构细项（精确 L2/SRAM 容量）待官方最终白皮书。', en: 'Demanding HBM4 and package power budgets; final L2/SRAM sizes await NVIDIA’s formal whitepaper.' }
        },
        codeAnchor: {
          lang: 'NVFP4 + HBM4 · Next-Gen Serving Target',
          code: '// 288 GB / 22 TB/s ≈ 13.1 ms full-HBM drain cycle\n// Cuts decode TPOT floor ~2× vs. Blackwell HBM3e (24 ms)'
        }
      },
      ampere: {
        figs: ['nvidia-ampere-a100-chip'],
        terms: ['gpc', 'tpc', 'sm', 'gigathread', 'l2', 'hbm', 'mig', 'nvlink', 'tf32', 'bf16'],
        chain: 'GigaThread + MIG → 8× GPC (108 active SMs on A100) ⇄ 40 MB Split L2 ⇄ 5× HBM2e (2.04 TB/s)',
        compute: {
          dataIn: { zh: 'GA100 将共享 L2 从 V100 的 6 MB 暴增 6.7× 到 40 MB 双分片，大幅减少权重与激活往返 HBM2e。', en: 'GA100 expands shared L2 6.7× from 6 MB to 40 MB (split coherent halves), slashing HBM2e round-trips.' },
          op: { zh: '单卡 312 TFLOPS BF16/FP16（TF32 156 TFLOPS），首次引入原生 BF16、MIG 7 实例与 2:4 稀疏。', en: '312 TF BF16/FP16 (156 TF32); introduces native BF16, 7× MIG partitioning, and 2:4 sparsity.' },
          bottleneck: { zh: '缺少硬件 TMA 与 FP8；L2 分片跨半区访问时需注意数据局部性（L2 Persistence）。', en: 'No hardware TMA or FP8; cross-partition L2 traffic benefits from L2 persistence hints.' }
        },
        codeAnchor: {
          lang: 'CUDA · L2 Persistence Window on A100',
          code: 'cudaStreamAttrValue attr = {};\nattr.accessPolicyWindow.hitProp = cudaAccessPropertyPersisting;\ncudaStreamSetAttribute(stream, cudaStreamAttributeAccessPolicyWindow, &attr);'
        }
      },
      turing: {
        figs: ['nvidia-turing-tensor-core'],
        terms: ['sm', 'tensor-core', 'cuda-core', 'pcie', 'tpot-ttft'],
        chain: 'PCIe Gen3 ×16 ⇄ TU104 Die (40 SMs · 320 2nd-Gen Tensor Cores) ⇄ 16 GB GDDR6',
        compute: {
          dataIn: { zh: 'TU104 面向低功耗推理优化，用低成本 GDDR6 替代 HBM，把整卡功耗压在 70W PCIe 插槽供电红线内。', en: 'TU104 swaps expensive HBM for GDDR6 to fit within the 70W slot-powered PCIe inference envelope.' },
          op: { zh: '2 代 Tensor Core 同时支持 FP16（65 TF）、INT8（130 TOPS）和 INT4（260 TOPS），兼顾并发 INT32+FP32。', en: '2nd-gen Tensor Cores run FP16 (65 TF), INT8 (130 TOPS), and INT4 (260 TOPS) with concurrent INT32+FP32.' },
          bottleneck: { zh: 'GDDR6 320 GB/s 带宽墙与无 BF16/FP8 硬件，不适合大模型训练或长上下文 LLM Decode。', en: '320 GB/s GDDR6 wall and lack of BF16/FP8 confine Turing to small/quantized inference workloads.' }
        },
        codeAnchor: {
          lang: 'CUDA / TensorRT · INT8 Quantized GEMM',
          code: '// Turing 2nd-Gen Tensor Core: 2× INT8 / 4× INT4 over FP16\ncublasLtMatmul(..., CUDA_R_8I, CUDA_R_32I);'
        }
      },
      volta: {
        figs: ['nvidia-volta-v100-chip'],
        terms: ['gpc', 'tpc', 'sm', 'gigathread', 'l2', 'hbm', 'nvlink'],
        chain: 'GigaThread → 6× GPC → 42× TPC (80 active SMs on V100) ⇄ 6 MB L2 ⇄ 4× HBM2 (900 GB/s)',
        compute: {
          dataIn: { zh: 'GV100 815 mm² 巨型芯片集成 6 个 GPC、80 个 SM、6 MB L2 与 4 组 HBM2（900 GB/s）。', en: 'GV100 (815 mm²) packs 6 GPCs, 80 SMs, 6 MB L2, and 4 HBM2 stacks (900 GB/s).' },
          op: { zh: '首代 Tensor Core 将矩阵乘固化为硬件 4×4×4 MMA，算力相对 Pascal 跃升 12×（125 TFLOPS FP16）。', en: '1st-gen Tensor Cores hardwire 4×4×4 MMA for a 12× FP16 leap over Pascal (125 TFLOPS).' },
          bottleneck: { zh: '仅 6 MB 小 L2 与 16/32 GB 显存；搬数进 SMEM 须经寄存器中转（LDG→RF→STS）。', en: 'Small 6 MB L2 and 16/32 GB HBM2; Global→SMEM staging passes through registers (LDG→RF→STS).' }
        },
        codeAnchor: {
          lang: 'CUDA WMMA · First-Gen Tensor Core',
          code: 'wmma::load_matrix_sync(a_frag, smem_a, 16);\nwmma::mma_sync(c_frag, a_frag, b_frag, c_frag);  // 1-warp WMMA'
        }
      },
      tpu: {
        figs: ['google-tpu-v7-ironwood', 'google-tpu-v4-chip'],
        terms: ['mxu', 'vpu', 'vmem', 'sparsecore', 'hbm', 'ici', 'fp8'],
        chain: '8× HBM3E (192 GiB · 7.38 TB/s) ⇄ Dual Logic Chiplets (2 Giant TensorCores + 4 SparseCores) ⇄ ICI SerDes',
        compute: {
          dataIn: { zh: '与 GPU 百个小 SM 截然不同：TPU v7 双芯粒仅放 2 个超大 TensorCore（4× MXU + VMEM）+ 4 颗 SparseCore。', en: 'Opposite of 100+ GPU SMs: TPU v7 puts 2 giant TensorCores (4× MXU + VMEM) and 4 SparseCores on dual chiplets.' },
          op: { zh: '首次原生支持 2× FP8（4,614 TFLOPS），大脉动阵列极度节省控制电路，把晶体管留给乘加器与 VMEM。', en: 'First native 2× FP8 TPU (4,614 TFLOPS), devoting silicon to giant systolic arrays and VMEM instead of schedulers.' },
          bottleneck: { zh: '静态编译模型强依赖 XLA 形状对齐（128/256 倍数），动态不规则控制流效率不如 GPU。', en: 'Static XLA compilation favors 128/256-aligned shapes; dynamic irregular branching trails GPU flexibility.' }
        },
        codeAnchor: {
          lang: 'JAX / XLA · Static Whole-Graph Compile',
          code: '@jax.jit\ndef ffn_block(x, w1, w2):  # XLA lowers to MXU + fused VPU + VMEM DMA\n  return jax.nn.silu(x @ w1) @ w2'
        }
      },
      ascend: {
        figs: ['huawei-ascend-910c-chip'],
        terms: ['aic', 'aiv', 'ub', 'l0', 'hbm', 'lingqu-ub', 'mte'],
        chain: '8× HBM ⇄ Dual Ascend 910 Dies (Per Die: 24 AIC + 48 AIV) ⇄ UB Plane (Scale-Up) / RDMA (Scale-Out)',
        compute: {
          dataIn: { zh: '双计算 Die 合封共享 8 叠 HBM 与片间互连；每 Die 24 AIC + 48 AIV，向上接灵衢 UB、向下接 RDMA。', en: 'Two compute dies co-packaged with 8 HBM stacks (24 AIC + 48 AIV per die), linking UB Scale-Up and RDMA Scale-Out.' },
          op: { zh: 'CANN 9.2.1 实测单 Die BF16 GEMM 封顶 232–248 TFLOPS（单 Die 矢量有效带宽 ~1.27 TB/s）。', en: 'Real-machine CANN 9.2.1 profiling caps 1-die BF16 GEMM at 232–248 TFLOPS (~1.27 TB/s effective vector BW).' },
          bottleneck: { zh: 'AIC 与 AIV 物理分离需显式核间同步；无原生 FP8 硬件，低精度主力在 BF16/FP16 与 INT8/W8A8。', en: 'Separate AIC/AIV cores require explicit cross-core sync; no native FP8 hardware (relies on BF16 and W8A8).' }
        },
        codeAnchor: {
          lang: 'Ascend C · AIC/AIV Split-Core Sync',
          code: 'CrossCoreSetFlag<0x2, PIPE_FIX>(SYNC_ID);   // AIC finishes Cube GEMM\nCrossCoreWaitFlag<0x2, PIPE_V>(SYNC_ID);    // AIV runs Softmax in UB'
        }
      }
    },

    core: {
      blackwell: {
        figs: ['nvidia-blackwell-sm'],
        terms: ['sm', 'smsp', 'tmem', 'tensor-core', 'wgmma', 'tma', 'smem', 'rf', 'warp-scheduler', 'sfu', 'nvfp4'],
        chain: 'HBM/L2 ─TMA→ 256 KB L1/SMEM → 5th-Gen Tensor Core → 256 KB TMEM ↔ 256 KB RF → CUDA/SFU',
        compute: {
          dataIn: { zh: '每个 SM 含 4 个 SMSP，在 Register File 与 5 代 Tensor Core 之间新增 4×64 KB = 256 KB 专用 TMEM。', en: '4 SMSPs per SM with 4×64 KB = 256 KB dedicated TMEM inserted between Register File and 5th-gen Tensor Cores.' },
          op: { zh: '单线程发起 tcgen05.mma（支持 2-CTA 协作），把大块 NVFP4/FP8 累加留驻 TMEM，B300 同时翻倍 SFU EX2。', en: 'Single-thread tcgen05.mma (with 2-CTA cooperation) keeps NVFP4/FP8 accumulators in TMEM; B300 doubles SFU EX2.' },
          bottleneck: { zh: 'Softmax 等非线性算子仍受 SFU EX2 吞吐与 TMEM↔RF 搬出带宽约束，需与矩阵乘精细重叠。', en: 'Nonlinear epilogues (Softmax) remain constrained by SFU EX2 and TMEM→RF reads, requiring overlap.' }
        },
        codeAnchor: {
          lang: 'PTX (SM100) · TMA + tcgen05 into TMEM',
          code: 'cp.async.bulk.tensor.2d.shared::cta.global [smem], [desc], {x,y};\ntcgen05.mma.cta_group::2.kind::mxf4nvf4 [tmem_d], desc_a, desc_b;\ntcgen05.ld.sync.aligned.32x32b.x16.b32 {r0..r15}, [tmem_d];'
        }
      },
      hopper: {
        figs: ['nvidia-hopper-h100-sm'],
        terms: ['sm', 'smsp', 'tma', 'wgmma', 'dsm', 'cluster', 'smem', 'rf', 'warp-scheduler', 'dispatch-unit', 'sfu'],
        chain: 'HBM/L2 ─Hardware TMA→ 256 KB L1/SMEM (+ DSM) → 4th-Gen Tensor Core (WGMMA) → 256 KB RF',
        compute: {
          dataIn: { zh: '硬件 TMA 引擎接管多维张量异步加载与边界填充，SMEM 上限扩至 228 KB，并支持 Cluster 内跨 SM 直访 DSM。', en: 'Hardware TMA offloads async multidimensional tile loads into 228 KB SMEM, with cross-SM DSM inside clusters.' },
          op: { zh: '4-Warp 异步 WGMMA 直接从 SMEM 吞吐 FP8/BF16 操作数，Warp Specialization 分工 Producer（TMA）与 Consumer（GEMM）。', en: '4-warp async WGMMA reads directly from SMEM while Warp Specialization splits Producer (TMA) and Consumer (MMA) warps.' },
          bottleneck: { zh: '矩阵累加仍占满 256 KB Register File，FlashAttention-3 / 大 Tile FP8 GEMM 极易触碰 255 寄存器上限。', en: 'GEMM accumulators still consume the 256 KB Register File, pushing FlashAttention-3 close to the 255-reg limit.' }
        },
        codeAnchor: {
          lang: 'PTX (SM90) · TMA + 4-Warp Async WGMMA',
          code: 'cp.async.bulk.tensor.2d.shared::cluster.global [smem], [tma], {x,y};\nwgmma.mma_async.sync.aligned.m64n128k32.f32.e4m3.e4m3 d, desc_a, desc_b;\nwgmma.commit_group.sync.aligned;'
        }
      },
      rubin: {
        figs: ['nvidia-rubin-chip', 'nvidia-blackwell-sm'],
        terms: ['sm', 'smsp', 'tmem', 'tensor-core', 'tma', 'nvfp4', 'sfu'],
        chain: 'HBM4 (22 TB/s) ─TMA→ SMEM → 6th-Gen Tensor Core → TMEM ↔ RF',
        compute: {
          dataIn: { zh: '双 Die 最高 224 SM / 896 第 6 代 Tensor Core，延续 Blackwell 异步 TMA + TMEM 累加数据流，由 22 TB/s HBM4 供数。', en: 'Up to 224 SMs / 896 6th-gen Tensor Cores continuing Blackwell’s async TMA + TMEM path fed by 22 TB/s HBM4.' },
          op: { zh: '单芯片面向 Agentic 推理与 NVFP4 低精度强化张量核吞吐（详细 SM 内 SRAM 容量待官方最终白皮书）。', en: 'Tuned for NVFP4 agentic inference throughput (exact per-SM SRAM specs await the final Rubin whitepaper).' },
          bottleneck: { zh: 'HBM4 带宽跃升后，核内非线性后处理（Attention Softmax / RoPE）与片上 SRAM 复用成为关键优化点。', en: 'With 22 TB/s HBM4, on-chip epilogues (Softmax/RoPE) and SRAM reuse become the primary kernel levers.' }
        },
        codeAnchor: {
          lang: 'CUDA / CUTLASS · TMEM Async Pipeline',
          code: '// Continues SM100 Warp-Specialized TMA -> Tensor Core -> TMEM\n// Higher HBM4 BW reduces required batch size B* for full MFU'
        }
      },
      ampere: {
        figs: ['nvidia-ampere-a100-sm'],
        terms: ['sm', 'smsp', 'cp-async', 'smem', 'rf', 'tensor-core', 'cuda-core', 'warp-scheduler', 'ldst', 'sparsity-24'],
        chain: 'HBM2e/L2 ─cp.async (bypass RF)→ 192 KB L1/SMEM ─ldmatrix→ RF → 3rd-Gen Tensor Core',
        compute: {
          dataIn: { zh: '新增 cp.async 绕过寄存器直写 192 KB L1/SMEM（SMEM 最高 164 KB），支持 3–4 级软件流水隐藏 HBM 延迟。', en: 'cp.async bypasses RF straight into 192 KB L1/SMEM (164 KB SMEM), enabling 3–4 stage software pipelining.' },
          op: { zh: '每 SMSP 融合为 1 颗更大 3 代 Tensor Core，原生支持 TF32/BF16/FP64 与 2:4 稀疏 MMA。', en: 'One larger 3rd-gen Tensor Core per SMSP doubles throughput with native TF32, BF16, FP64, and 2:4 sparsity.' },
          bottleneck: { zh: '仍需线程计算每次 cp.async 的全局指针与掩码，缺少 Hopper 硬件 TMA 的多维坐标卸载。', en: 'Threads still compute global addresses and masks per cp.async without Hopper’s hardware TMA offload.' }
        },
        codeAnchor: {
          lang: 'PTX (SM80) · cp.async + ldmatrix + mma',
          code: 'cp.async.cg.shared.global [smem_ptr], [gmem_ptr], 16;\nldmatrix.sync.aligned.m8n8.x4.shared.b16 {r0,r1,r2,r3}, [smem_ptr];\nmma.sync.aligned.m16n8k16.row.col.f32.bf16.bf16.f32 d, a, b, c;'
        }
      },
      turing: {
        figs: ['nvidia-turing-tensor-core'],
        terms: ['sm', 'smsp', 'tensor-core', 'cuda-core', 'rf', 'smem', 'warp-scheduler'],
        chain: 'GDDR6/L2 ─LDG→ RF ─STS→ 96 KB L1/SMEM → 2nd-Gen Tensor Core (FP16 / INT8 / INT4)',
        compute: {
          dataIn: { zh: '沿用 Volta 4-SMSP 架构，L1/SMEM 96 KB，新增独立 INT32 管线与 FP32 并发执行地址算术。', en: 'Retains 4-SMSP layout with 96 KB L1/SMEM and adds concurrent INT32 pipelines to hide pointer math.' },
          op: { zh: '2 代 Tensor Core 补齐 INT8/INT4 硬件矩阵通路，使 70W 推理卡算力倍增。', en: '2nd-gen Tensor Cores add INT8/INT4 paths, multiplying inference throughput within 70W.' },
          bottleneck: { zh: '无 cp.async，搬数仍须经寄存器中转（LDG→RF→STS），缺少 BF16/TF32。', en: 'No cp.async (still LDG→RF→STS) and no native BF16 or TF32 support.' }
        },
        codeAnchor: {
          lang: 'CUDA · Concurrent INT32 + INT8 MMA',
          code: '// Dedicated INT32 ALU overlaps loop indexing with FP32/Tensor math\nmma.sync.aligned.m8n8k16.row.col.s32.s8.s8.s32 d, a, b, c;'
        }
      },
      volta: {
        figs: ['nvidia-volta-v100-sm'],
        terms: ['sm', 'smsp', 'tensor-core', 'cuda-core', 'rf', 'smem', 'warp-scheduler', 'ldst', 'sfu'],
        chain: 'HBM2/L2 ─LDG→ 256 KB RF ─STS→ 128 KB L1/SMEM → 1st-Gen Tensor Core (4×4×4 WMMA)',
        compute: {
          dataIn: { zh: '确立现代 GPU 4-SMSP 标准骨架：首次把 L1 与 SMEM 合并为 128 KB 物理池，并引入独立线程调度。', en: 'Established the modern 4-SMSP layout, unified 128 KB L1/SMEM, and independent thread scheduling.' },
          op: { zh: '每 SMSP 放 2 颗首代 Tensor Core，用 4×4×4 硬件 MMA 解决标量 ALU 寄存器选通吞掉 7/8 芯片面积的问题。', en: '2 first-gen Tensor Cores per SMSP execute 4×4×4 MMA, solving the 7/8 register-mux area wall of scalar ALUs.' },
          bottleneck: { zh: 'Global→SMEM 必须经过寄存器（LDG→STS），消耗宝贵寄存器槽并限制流水深度。', en: 'Global→SMEM loads detour through registers (LDG→STS), burning RF slots and limiting pipeline depth.' }
        },
        codeAnchor: {
          lang: 'CUDA (SM70) · Volta LDG/STS + WMMA',
          code: 'float4 v = gmem[idx]; smem[tid] = v; __syncthreads();  // Through RF\nwmma::mma_sync(acc, a_frag, b_frag, acc);'
        }
      },
      tpu: {
        figs: ['google-tpu-v7-ironwood'],
        terms: ['mxu', 'vpu', 'vmem', 'sparsecore', 'hbm', 'fp8'],
        chain: 'HBM3E ─Explicit DMA (No Cache)→ Large On-Chip VMEM → 256×256 MXU (Systolic) + 8×128 VPU',
        compute: {
          dataIn: { zh: '彻底取消硬件 L1/L2 Cache 与海量 Warp 调度器，全部片上存储收拢为显式管理的超大 VMEM。', en: 'Eliminates hardware L1/L2 caches and warp schedulers, dedicating on-chip SRAM to explicit software-managed VMEM.' },
          op: { zh: '超大脉动阵列（MXU）静态按拍推流矩阵乘，宽 SIMD 矢量单元（VPU）紧随其后执行融合激活与归一化。', en: 'Giant systolic MXU streams matrix products while wide VPU lanes run fused activations and norms in lockstep.' },
          bottleneck: { zh: '完全依赖编译器静态排程（XLA/Pallas），分块不满足 128/256 对齐或动态稀疏控制流时利用率骤降。', en: 'Depends entirely on static XLA/Pallas scheduling; unaligned tiles (<128) or dynamic branching drop utilization.' }
        },
        codeAnchor: {
          lang: 'JAX Pallas · Explicit VMEM Double Buffer',
          code: 'pl.pallas_call(kernel,\n  in_specs=[pl.BlockSpec((128, 128), lambda i, j: (i, j))],  # DMA -> VMEM\n  out_specs=pl.BlockSpec((128, 128), lambda i, j: (i, j)))'
        }
      },
      ascend: {
        figs: ['huawei-ascend-910c-chip'],
        terms: ['aic', 'aiv', 'ub', 'mte', 'l0', 'hbm'],
        chain: 'GM/HBM ─MTE2→ UB (192 KB · 94 KB×2 DB) / L1→L0A/L0B → AIC Cube (16×16) & AIV Vector ─MTE3→ GM',
        compute: {
          dataIn: { zh: '核内无硬件隐式缓存：AIV 私有 192 KB 显式 UB（切 94 KB×2 双缓冲），AIC 经 L1 → L0A/L0B 喂 16×16 Cube，累加落 L0C。', en: 'No implicit cache: each AIV manages 192 KB UB (94 KB×2 double buffer); AIC feeds 16×16 Cube via L0A/L0B → L0C.' },
          op: { zh: '三段硬流水（MTE2 搬入 ∥ Vector/Cube 计算 ∥ MTE3 搬出），实测 910C 单 Die BF16 GEMM 232–248 TFLOPS。', en: '3-stage async pipe (MTE2 CopyIn ∥ Compute ∥ MTE3 CopyOut) hitting 232–248 TFLOPS BF16 GEMM on 1 Ascend 910C die.' },
          bottleneck: { zh: '真机调优三大坑：非 32B 对齐引发伪共享、滥用 PIPE_ALL 打断三段流水、UB 192 KB 溢出导致反复回写 GM。', en: 'Three real-hardware traps: unaligned 32B false sharing, excessive PIPE_ALL stalls, and spilling 192 KB UB to GM.' }
        },
        codeAnchor: {
          lang: 'Ascend C · TPipe + TQue 3-Stage Pipeline',
          code: 'pipe.InitBuffer(inQueue, 2, 94 * 1024);   // 94 KB x 2 Double Buffer\nDataCopy(ubIn, gmIn[offset], tileLen);    // MTE2 async CopyIn\nAdd(ubOut, ubIn, ubBias, tileLen);        // AIV Vector compute\nDataCopy(gmOut[offset], ubOut, tileLen);  // MTE3 async CopyOut'
        }
      }
    },

    memory: {
      blackwell: {
        figs: ['nvidia-blackwell-dual-die', 'nvidia-nvfp4-two-level', 'nvidia-nvfp4-scaling'],
        terms: ['hbm', 'nv-hbi', 'nvfp4', 'mxfp4', 'rht', 'tma', 'tmem', 'l2', 'ai', 'ridge'],
        chain: 'HBM3e (8 TB/s) ─→ Unified L2 ─TMA→ SMEM (228 KB) ─→ Tensor Core (HW NVFP4 Dequant) ─→ TMEM (256 KB)',
        compute: {
          dataIn: { zh: '8 叠 HBM3e（8 TB/s）+ NVFP4 4.5 bit/元素压缩，使等效权重搬运带宽相对 BF16 放大 ~3.6×。', en: '8× HBM3e (8 TB/s) paired with 4.5-bit NVFP4 multiplies effective weight bandwidth ~3.6× over BF16.' },
          op: { zh: '两级微缩放（每 16 数 FP8 E4M3 + 全局 FP32）硬连线进 5 代 Tensor Core，告别 4090 软件反量化瓶颈。', en: 'Two-level microscaling (per-16 FP8 E4M3 + tensor FP32) executes in silicon—zero software dequant overhead.' },
          bottleneck: { zh: '整卡 192 GB HBM3e 读遍一次约 24 ms（一班火车），决定小 Batch Decode 的 TPOT 物理下界。', en: 'Scanning 192 GB HBM3e takes ~24 ms ("one train"), setting the low-batch decode TPOT floor.' }
        },
        codeAnchor: {
          lang: 'NVFP4 Reconstruction · Hardware Fused',
          code: '// Per 16 elements: 16x E2M1 + 1x FP8 E4M3 block scale + FP32 tensor scale\nx_val = x_e2m1 * scale_e4m3[i // 16] * scale_fp32_tensor;'
        }
      },
      hopper: {
        figs: ['nvidia-hopper-te', 'nvidia-hopper-h100-sm'],
        terms: ['fp8', 'tma', 'dsm', 'hbm', 'l2', 'smem', 'ai', 'ridge', 'kv-cache'],
        chain: 'HBM3 (3.35 TB/s) ─→ 50 MB L2 ─TMA (Multicast)→ 228 KB SMEM / DSM ─→ Transformer Engine (FP8)',
        compute: {
          dataIn: { zh: 'Transformer Engine 实时统计张量最大值并动态切换 FP8 E4M3/E5M2，配合 TMA Multicast 减少重复读 HBM。', en: 'Transformer Engine tracks per-layer tensor ranges for dynamic FP8 E4M3/E5M2 while TMA Multicast cuts HBM reads.' },
          op: { zh: 'FP8 把权重搬运减半、算力翻倍；H200 将 HBM3e 扩至 141 GB / 4.8 TB/s 直接缓解长上下文 Decode。', en: 'FP8 halves weight bytes and doubles FLOPS; H200’s 141 GB / 4.8 TB/s HBM3e directly relieves long-context decode.' },
          bottleneck: { zh: 'H100 FP8 拐点高达 591 FLOP/B，且无硬件 4-bit 块缩放（跑 W4A16 需软件反量化，只省带宽不增算力）。', en: '591 FLOP/B FP8 ridge on H100; lacks native FP4 scaling (W4A16 software dequant saves BW without doubling FLOPS).' }
        },
        codeAnchor: {
          lang: 'Transformer Engine · Dynamic FP8 Autocast',
          code: 'with te.fp8_autocast(enabled=True, fp8_recipe=DelayedScaling()):\n    y = te_linear(x)  # E4M3 fwd + E5M2 bwd with per-tensor scale'
        }
      },
      rubin: {
        figs: ['nvidia-rubin-chip'],
        terms: ['hbm', 'nvlink-c2c', 'nvfp4', 'tpot-ttft', 'ai', 'ridge'],
        chain: 'HBM4 (22 TB/s · 288 GB) + Vera LPDDR5X ─NVLink-C2C (1.8 TB/s)→ Rubin Dies → 6th-Gen Tensor Core',
        compute: {
          dataIn: { zh: 'HBM4 22 TB/s 显存带宽 + 1.8 TB/s NVLink-C2C 一致性直连 Vera CPU 内存，为百万 Token KV Cache 开辟高速分级通道。', en: '22 TB/s HBM4 plus 1.8 TB/s coherent NVLink-C2C to Vera CPU RAM opens high-bandwidth tiered KV storage.' },
          op: { zh: '整卡 HBM 扫盘周期压至 ~13 ms，兼顾极低 TPOT 与超大 Batch 并发吞吐。', en: 'Compresses full-HBM drain to ~13 ms, improving both ultra-low TPOT and high-batch serving efficiency.' },
          bottleneck: { zh: '跨机柜 KV Cache 容灾与前缀缓存调度仍是百万上下文 Agent 系统的软件主战场。', en: 'Cross-rack KV routing and prefix caching remain key software challenges for million-token agents.' }
        },
        codeAnchor: {
          lang: 'Tiered KV Cache · HBM4 + Coherent Host RAM',
          code: '// 22 TB/s HBM4 for active decode + 1.8 TB/s NVLink-C2C\n// for prefix KV cache offload directly in Vera LPDDR5X'
        }
      },
      ampere: {
        figs: ['nvidia-ampere-a100-chip'],
        terms: ['hbm', 'l2', 'cp-async', 'smem', 'bf16', 'tf32', 'sparsity-24'],
        chain: '80 GB HBM2e (2.04 TB/s) ─→ 40 MB Split L2 ─cp.async→ 164 KB SMEM ─ldmatrix→ RF',
        compute: {
          dataIn: { zh: '40 MB 共享 L2 与 cp.async 绕过寄存器直写 SMEM，共同确立了 FlashAttention-2 的标准访存流水线。', en: '40 MB shared L2 plus register-bypassing cp.async formed the canonical FlashAttention-2 memory pipeline.' },
          op: { zh: 'BF16/TF32 消除 FP16 溢出风险；2:4 稀疏理论 2× 但仅在真正 50% 剪枝权重上生效。', en: 'BF16/TF32 eliminate FP16 overflow; 2:4 sparsity gives 2× only when weights are genuinely 50% pruned.' },
          bottleneck: { zh: '2.04 TB/s HBM2e 带宽下跑 70B BF16 单卡装不下，多卡 TP 通信与带宽双双受限。', en: '2.04 TB/s HBM2e cannot fit 70B BF16 on one card, making multi-card TP bandwidth-constrained.' }
        },
        codeAnchor: {
          lang: 'Triton · Grouped GEMM for L2 Cache Reuse',
          code: '# Swizzle CTA order so neighboring SMs share the same weight tile in 40 MB L2\npid_m, pid_n = tl.swizzle2d(pid_m, pid_n, num_pid_m, num_pid_n, GROUP_M=8)'
        }
      },
      turing: {
        figs: ['nvidia-turing-tensor-core'],
        terms: ['pcie', 'tensor-core', 'ai', 'mfu-mbu'],
        chain: 'Host RAM ─PCIe Gen3 (32 GB/s)→ 16 GB GDDR6 (320 GB/s) → 4 MB L2 → SMEM → INT8/INT4 Tensor Core',
        compute: {
          dataIn: { zh: '低带宽 GDDR6（320 GB/s）迫使推理必须用 INT8/INT4 把每权重字节数压低 2–4× 才能提升吞吐。', en: '320 GB/s GDDR6 makes INT8/INT4 weight compression (2–4× fewer bytes) mandatory for fast serving.' },
          op: { zh: '小 Batch 推理几乎全程受限于 320 GB/s GDDR6 带宽（MBU 主导）。', en: 'Low-batch serving stays strictly bandwidth-bound at 320 GB/s GDDR6 (MBU-dominated).' },
          bottleneck: { zh: '320 GB/s 带宽仅为 B200 的 1/25，且 PCIe Gen3 严重制约大权重加载。', en: '320 GB/s is 1/25th of B200 HBM3e, and PCIe Gen3 bottlenecks cold model loading.' }
        },
        codeAnchor: {
          lang: 'INT8 Memory Savings · 2× Weight BW',
          code: '// Weight bytes halved (FP16 2B -> INT8 1B)\n// Doubles memory-bound decode tok/s on 320 GB/s GDDR6'
        }
      },
      volta: {
        figs: ['nvidia-volta-v100-sm'],
        terms: ['hbm', 'l2', 'rf', 'smem', 'ldst'],
        chain: '16/32 GB HBM2 (900 GB/s) → 6 MB L2 ─LDG→ 256 KB RF ─STS→ 96 KB SMEM → WMMA',
        compute: {
          dataIn: { zh: '早期无异步 DMA 指令，数据从 HBM2 搬入 SMEM 必须经过寄存器堆中转，吞噬额外寄存器槽与发射周期。', en: 'Without async DMA, HBM2→SMEM loads stage through the Register File, consuming RF slots and issue cycles.' },
          op: { zh: '开启混合精度 FP16 显存减半与 Tensor Core 矩阵计算先河。', en: 'Pioneered FP16 mixed-precision memory halving alongside Tensor Core matrix math.' },
          bottleneck: { zh: '6 MB 小 L2 与同步 LDG→STS 路径在现代长上下文 Attention 中延迟隐藏能力不足。', en: 'Small 6 MB L2 and synchronous LDG→STS path limit latency hiding in modern attention kernels.' }
        },
        codeAnchor: {
          lang: 'CUDA (SM70) · Synchronous Register Staging',
          code: 'half2 tmp = gmem[i];   // LDG into Register File\nsmem[tid] = tmp;       // STS from RF into Shared Memory'
        }
      },
      tpu: {
        figs: ['google-tpu-v6e-host', 'google-tpu-v7-ironwood'],
        terms: ['vmem', 'mxu', 'vpu', 'hbm', 'ici', 'ai', 'ridge'],
        chain: 'Host CPU ─PCIe→ HBM3E (7.38 TB/s) ─Explicit XLA DMA (No Cache)→ VMEM → MXU / VPU',
        compute: {
          dataIn: { zh: '省掉硬件 Cache 标签与一致性电路，XLA 静态算出每一步精确 DMA 地址，实现确定性 HBM↔VMEM 双缓冲。', en: 'Drops hardware cache tags; XLA emits exact static DMA schedules for deterministic HBM↔VMEM double buffering.' },
          op: { zh: '集合通信直接走芯片间 ICI 绕过 Host CPU，做到计算与 ICI 通信静态重叠。', en: 'Collectives traverse chip-to-chip ICI bypassing Host CPUs, statically overlapping comm with MXU compute.' },
          bottleneck: { zh: '若单算子工作集超出 VMEM 容量，会触发 XLA Rematerialization（重算）或频繁 HBM 换入换出。', en: 'Working sets exceeding VMEM trigger XLA rematerialization or costly HBM spills.' }
        },
        codeAnchor: {
          lang: 'Pallas / XLA · Cacheless VMEM Pipeline',
          code: '# No L1/L2 cache misses: compiler schedules exact DMA prefetch into VMEM\n# Every byte transferred between HBM and VMEM is statically planned'
        }
      },
      ascend: {
        figs: ['huawei-ascend-a3-node', 'huawei-ascend-910c-chip'],
        terms: ['ub', 'mte', 'l0', 'aic', 'aiv', 'hbm', 'lingqu-ub'],
        chain: 'GM/HBM (~1.27 TB/s eff.) ─MTE2→ UB 94 KB×2 Double Buffer → AIV / L0 Cube ─MTE3→ GM',
        compute: {
          dataIn: { zh: '显式存储哲学：UB 仅 192 KB，必须精细切分 Tiling（94 KB×2 双缓冲）才能把 MTE2/MTE3 搬运隐藏在计算背后。', en: 'Explicit scratchpad philosophy: 192 KB UB requires tight 94 KB×2 tiling to hide MTE2/MTE3 behind compute.' },
          op: { zh: '单节点 8 颗 910C + 4 颗鲲鹏 CPU 直连 7 颗板载 L1 灵衢交换芯片，向上直通 384 卡统一内存域。', en: '8× 910C + 4× Kunpeng CPUs attach to 7 onboard L1 UB switches scaling seamlessly to 384-NPU unified memory.' },
          bottleneck: { zh: '必须保证 GM 读写 32B/512B 对齐，禁止循环内无脑塞 PIPE_ALL，否则实测带宽跌破理论一半。', en: 'Requires 32B/512B GM alignment and avoiding PIPE_ALL inside loops, else achieved bandwidth drops >50%.' }
        },
        codeAnchor: {
          lang: 'Ascend C · Avoid PIPE_ALL, Keep 32B Align',
          code: '// Align tile bytes to 32B (or 512B GM burst) to prevent false sharing\n// Use TQue EnQue/DeQue event sync instead of global PipeBarrier<PIPE_ALL>()'
        }
      }
    }
  };

  /* Vendor-level 1-to-1 Software → Hardware Program Mapping Tables (concise, MECE). */
  const PROG_MAPS = {
    nvidia: [
      { sw: 'Grid (kernel launch)', hw: { zh: '整卡 GPU · GigaThread Engine', en: 'Full GPU · GigaThread Engine' }, role: { zh: '动态派发全部线程块波次', en: 'Dispatches CTA waves across all SMs' } },
      { sw: 'Thread Block Cluster', hw: { zh: '单 GPC 内多颗相邻 SM (DSM)', en: 'Neighboring SMs inside 1 GPC (DSM)' }, role: { zh: 'Hopper+ 跨 SM 直访共享内存 / 2-CTA MMA', en: 'Hopper+ cross-SM DSM & 2-CTA MMA' } },
      { sw: 'Thread Block (CTA) / Triton Program', hw: { zh: '单颗 SM (256 KB SMEM + TMEM)', en: 'Single SM (256 KB SMEM + TMEM)' }, role: { zh: '共享 SMEM 分块与 TMA 异步搬运', en: 'Shares SMEM tiles & hardware TMA loads' } },
      { sw: 'Warp (32 Threads)', hw: { zh: '单 SMSP (Warp Scheduler)', en: 'Single SMSP (Warp Scheduler)' }, role: { zh: '发射 WGMMA / tcgen05 与零开销切换', en: 'Issues WGMMA/tcgen05 with 0-cycle switch' } },
      { sw: 'Thread', hw: { zh: '单 CUDA Core + RF 寄存器槽', en: 'Single CUDA Core + RF slots' }, role: { zh: '标量地址/激活/SFU，上限 255 寄存器', en: 'Scalar/SFU math, max 255 registers' } }
    ],
    google: [
      { sw: 'JAX Mesh / GSPMD', hw: { zh: 'TPU Pod 3D Torus (ICI + OCS)', en: 'TPU Pod 3D Torus (ICI + OCS)' }, role: { zh: '静态切分张量至 X/Y/Z 三轴通信', en: 'Statically shards tensors across X/Y/Z axes' } },
      { sw: 'XLA HLO / Pallas Kernel', hw: { zh: '单颗超大 TensorCore (无 Cache)', en: 'Giant TensorCore (Cacheless)' }, role: { zh: '全图融合编译，零动态调度开销', en: 'Whole-graph fusion with zero runtime sched' } },
      { sw: 'BlockSpec / Async DMA', hw: { zh: 'HBM ↔ 显式片上 VMEM 双缓冲', en: 'HBM ↔ Explicit VMEM Double Buffer' }, role: { zh: '编译器静态排程搬运，无 Cache 抖动', en: 'Deterministic compiler-planned DMA' } },
      { sw: 'jnp.dot / einsum', hw: { zh: '128×128 / 256×256 MXU 脉动阵列', en: '128×128 / 256×256 Systolic MXU' }, role: { zh: '128 对齐矩阵块按拍推流计算', en: '128-aligned tiles stream across MAC mesh' } },
      { sw: 'Elementwise / Sparse Ops', hw: { zh: '8×128 VPU + 专用 SparseCore', en: '8×128 VPU + Dedicated SparseCore' }, role: { zh: '融合 Softmax/Norm 与 MoE 稀疏路由', en: 'Fused Softmax/Norm & MoE gather/scatter' } }
    ],
    huawei: [
      { sw: 'HCCL 集合通信', hw: { zh: 'Atlas A3 384 卡灵衢 UB 超节点', en: 'Atlas A3 384-NPU Unified Bus Domain' }, role: { zh: '单超节点跑 EP320 / PD 分离（<1µs）', en: 'Single-domain EP320 & PD split (<1 µs)' } },
      { sw: 'Kernel BlockIdx', hw: { zh: '单 Die 内 24 AIC + 48 AIV 分离核', en: '24 AIC + 48 AIV Split Cores / Die' }, role: { zh: '1:2 配比显式 CrossCoreFlag 同步', en: '1:2 split with explicit CrossCore sync' } },
      { sw: 'TPipe / TQue + DataCopy', hw: { zh: 'MTE2 CopyIn ↔ UB 94 KB×2 ↔ MTE3', en: 'MTE2 CopyIn ↔ UB 94 KB×2 ↔ MTE3' }, role: { zh: '三段硬流水双缓冲，严禁滥用 PIPE_ALL', en: '3-stage double-buffered pipe (no PIPE_ALL)' } },
      { sw: 'Matmul 高阶 API', hw: { zh: 'AIC Cube (16×16) + L0A/L0B/L0C', en: 'AIC Cube (16×16) + L0A/L0B/L0C' }, role: { zh: '单 Die 实测 232–248 TFLOPS BF16', en: 'Measured 232–248 TF BF16 per 910C die' } },
      { sw: 'Vector Intrinsics (Add/Reduce)', hw: { zh: 'AIV SIMD 矢量核（32B 对齐）', en: 'AIV SIMD Vector Core (32B aligned)' }, role: { zh: '规避 32B 缓存行伪共享与 UB 溢出', en: 'Avoids 32B false sharing & UB spills' } }
    ]
  };

  /* Stage 1: Minimal 4-Step Abstract Mental Model per (vendor × layer).
   * Strictly 1 plain-language metaphor + 1 hardware name per node — zero jargon overload. */
  const MENTAL_MODELS = {
    nvidia_system: {
      oneLine: {
        zh: '整机柜的本质：把 8–72 颗 GPU 用超高速铜缆连成同一张“巨型显卡”，避免跨机通信拖慢模型。',
        en: 'A rack supernode wires 8–72 GPUs over high-speed copper so software treats the whole rack like one giant GPU.'
      },
      steps: [
        { num: '01', metaphor: { zh: '总指挥 · 下发任务与卸载', en: 'Director · Dispatch & Offload' }, hw: 'Grace / x86 CPU' },
        { num: '02', metaphor: { zh: '高速主干道 · 卡间直通', en: 'Expressway · GPU-to-GPU' }, hw: 'NVLink 5 / 6' },
        { num: '03', metaphor: { zh: '立交枢纽 · 两两零绕路', en: 'Interchange · All-to-All' }, hw: 'NVSwitch' },
        { num: '04', metaphor: { zh: '统一算力池 · 共享大显存', en: 'Compute Pool · Shared VRAM' }, hw: '8–72× GPU' }
      ]
    },
    nvidia_chip: {
      oneLine: {
        zh: '整颗芯片的本质：大仓库（HBM）供数，调度器把任务切成小块，喂给上百个并行计算车间（SM）。',
        en: 'One GPU die streams weights from a big warehouse (HBM) through a dispatcher into 100+ parallel compute workshops (SMs).'
      },
      steps: [
        { num: '01', metaphor: { zh: '大仓库 · 存权重与 KV', en: 'Warehouse · Weights & KV' }, hw: 'HBM3e / HBM4' },
        { num: '02', metaphor: { zh: '中转站 · 跨车间共享缓存', en: 'Staging Hub · Shared Cache' }, hw: 'L2 Cache / NV-HBI' },
        { num: '03', metaphor: { zh: '总调度 · 派发线程块', en: 'Dispatcher · Issue Blocks' }, hw: 'GigaThread / GPC' },
        { num: '04', metaphor: { zh: '计算车间 · 百核并行', en: 'Workshops · 100+ Cores' }, hw: 'SM Array' }
      ]
    },
    nvidia_core: {
      oneLine: {
        zh: '单颗 SM 的本质：一边用硬件引擎把数据异步搬进片上小桌（SMEM），一边让矩阵引擎不停地算。',
        en: 'Each SM overlaps async hardware tile loads into a fast local desk (SMEM) with nonstop matrix math on Tensor Cores.'
      },
      steps: [
        { num: '01', metaphor: { zh: '仓库 · 外部大显存', en: 'Warehouse · Global VRAM' }, hw: 'HBM / L2' },
        { num: '02', metaphor: { zh: '搬运工 · 异步拉取分块', en: 'Mover · Async Tile Load' }, hw: 'TMA / cp.async' },
        { num: '03', metaphor: { zh: '工作台 · 线程块缓存与累加', en: 'Workbench · Tile & Accum' }, hw: 'SMEM + TMEM / RF' },
        { num: '04', metaphor: { zh: '流水线 · 矩阵乘加主力', en: 'Assembly · Matrix Math' }, hw: 'Tensor Core' }
      ]
    },
    nvidia_memory: {
      oneLine: {
        zh: '数据通路的本质：算得永远比搬得快，每一代新硬件都在用低精度格式与异步搬运让计算压过访存。',
        en: 'Compute always outruns memory; each generation uses lower precision and async engines so math stays fed.'
      },
      steps: [
        { num: '01', metaphor: { zh: '减重压缩 · 4-bit 装更多数', en: 'Shrink Bytes · 4-Bit Packing' }, hw: 'FP8 / NVFP4' },
        { num: '02', metaphor: { zh: '主干搬运 · 读遍显存一班车', en: 'Bulk Haul · HBM Drain Cycle' }, hw: 'HBM3e / HBM4' },
        { num: '03', metaphor: { zh: '片上复用 · 少跑外部仓库', en: 'On-Chip Reuse · Cut Trips' }, hw: 'L2 + SMEM' },
        { num: '04', metaphor: { zh: '直写累加 · 解放寄存器', en: 'Direct Accum · Free RF' }, hw: 'TMEM / Tensor' }
      ]
    },
    google_all: {
      oneLine: {
        zh: 'Google TPU 的本质：去掉复杂的硬件缓存与调度器，靠 XLA 编译器静态排班，把芯片面积全留给超大脉动阵列。',
        en: 'Google TPU strips away hardware caches and dynamic schedulers, using static XLA schedules to feed giant systolic arrays.'
      },
      steps: [
        { num: '01', metaphor: { zh: '大仓库 · 存模型权重', en: 'Warehouse · Weights & KV' }, hw: 'HBM3E' },
        { num: '02', metaphor: { zh: '静态专列 · 编译器精准排班', en: 'Scheduled Rail · Static DMA' }, hw: 'XLA DMA / ICI' },
        { num: '03', metaphor: { zh: '无缓存工作台 · 确定性 SRAM', en: 'Cacheless Desk · Explicit SRAM' }, hw: 'VMEM' },
        { num: '04', metaphor: { zh: '巨型脉动网 · 按拍流算', en: 'Systolic Grid · Stream Math' }, hw: 'MXU + VPU' }
      ]
    },
    huawei_all: {
      oneLine: {
        zh: '华为昇腾的本质：矩阵核与矢量核物理分离，靠程序员手写 94KB×2 双缓冲三段流水，用 384 卡超节点撑起大 MoE。',
        en: 'Huawei Ascend splits Cube and Vector cores with explicit 94 KB×2 double-buffered pipes, scaling MoE across 384-NPU supernodes.'
      },
      steps: [
        { num: '01', metaphor: { zh: '外部大仓 · 全局显存池', en: 'Warehouse · Global HBM' }, hw: 'GM / HBM' },
        { num: '02', metaphor: { zh: '双缓冲传送带 · 边搬边算', en: 'Ping-Pong Belt · 3-Stage Pipe' }, hw: 'MTE2/3 + UB' },
        { num: '03', metaphor: { zh: '矩阵专核 · 16×16 乘加', en: 'Matrix Core · 16×16 Cube' }, hw: 'AIC (24/Die)' },
        { num: '04', metaphor: { zh: '矢量专核 · 归约与激活', en: 'Vector Core · Elementwise' }, hw: 'AIV (48/Die)' }
      ]
    }
  };

  function getMentalModel(vendor, layer) {
    if (vendor === 'google') return MENTAL_MODELS.google_all;
    if (vendor === 'huawei') return MENTAL_MODELS.huawei_all;
    return MENTAL_MODELS['nvidia_' + layer] || MENTAL_MODELS.nvidia_chip;
  }

  function resolveLegacyParams(params) {
    const out = {
      layer: LAYERS.some((l) => l.id === params.layer) ? params.layer : 'chip',
      arch: ARCHS.some((a) => a.id === params.arch) ? params.arch : 'blackwell',
      depth: params.depth === 'deep' ? 'deep' : 'intuition',
      figIdx: Number(params.fig) || 0
    };
    if (!params.arch) {
      if (params.core && ARCHS.some((a) => a.id === params.core)) out.arch = params.core;
      else if (params.gpu) {
        const g = String(params.gpu).toLowerCase();
        if (g.includes('v100')) out.arch = 'volta';
        else if (g.includes('t4')) out.arch = 'turing';
        else if (g.includes('a100') || g.includes('a800') || g.includes('4090')) out.arch = 'ampere';
        else if (g.includes('h100') || g.includes('h200') || g.includes('h20')) out.arch = 'hopper';
        else if (g.includes('r200') || g.includes('rubin')) out.arch = 'rubin';
        else if (g.includes('b200') || g.includes('b300') || g.includes('gb200')) out.arch = 'blackwell';
      } else if (params.m !== undefined && params.m !== null && /^\d+$/.test(String(params.m))) {
        const prod = ATLAS.data.hardware?.products?.[Number(params.m)];
        const fam = String(prod?.family || '').toLowerCase();
        if (fam.includes('v100')) out.arch = 'volta';
        else if (fam.includes('a100') || fam.includes('a800') || fam.includes('rtx')) out.arch = 'ampere';
        else if (fam.includes('h100') || fam.includes('h200') || fam.includes('h20')) out.arch = 'hopper';
        else if (fam.includes('r200')) out.arch = 'rubin';
        else if (fam.includes('b200') || fam.includes('b300')) out.arch = 'blackwell';
        if (!params.layer) out.layer = 'system';
      } else if (params.topic === 'tpu') {
        out.arch = 'tpu';
      } else if (params.topic === 'ascend') {
        out.arch = 'ascend';
      }
    }
    if (!params.layer) {
      if (params.focus === 'system') out.layer = 'system';
      else if (params.focus === 'core' || params.topic === 'units') out.layer = 'core';
      else if (params.topic === 'paths' || params.topic === 'storage' || params.topic === 'precision') out.layer = 'memory';
    }
    return out;
  }

  function buildAnatomyModule() {
    let rootEl = null;
    let ctx = null;
    let state = { layer: 'chip', arch: 'blackwell', depth: 'intuition', figIdx: 0 };

    function syncUrl() {
      ctx?.setParams({
        layer: state.layer,
        arch: state.arch,
        depth: state.depth === 'deep' ? 'deep' : null,
        fig: state.figIdx > 0 ? state.figIdx : null
      });
    }

    function selectLayer(id) {
      if (state.layer === id) return;
      state.layer = id;
      state.figIdx = 0;
      syncUrl();
      render();
    }

    function selectArch(id) {
      if (state.arch === id) return;
      state.arch = id;
      state.figIdx = 0;
      syncUrl();
      render();
    }

    function selectDepth(nextDepth) {
      if (state.depth === nextDepth) return;
      state.depth = nextDepth === 'deep' ? 'deep' : 'intuition';
      syncUrl();
      render();
    }

    function render() {
      if (!rootEl || !ctx) return;
      const t = ctx.t;
      const isDeep = state.depth === 'deep';
      const archMeta = ARCHS.find((a) => a.id === state.arch) || ARCHS[0];
      const cell = CELL_MAP[state.layer]?.[state.arch] || CELL_MAP.chip.blackwell;
      const mental = getMentalModel(archMeta.vendor, state.layer);
      const figs = cell.figs || ['nvidia-blackwell-dual-die'];
      const activeFigId = figs[Math.min(state.figIdx, figs.length - 1)];

      const wrap = document.createElement('div');
      wrap.className = 'mod-anat' + (isDeep ? ' is-deep' : ' is-intuition');

      /* 1. Compact MECE Selector Bar + Depth Mode Switcher (Intuition / Deep Dive) */
      const navCard = document.createElement('section');
      navCard.className = 'v2-card mod-anat-controls';

      const topRow = document.createElement('div');
      topRow.className = 'mod-anat-row';
      const layerLbl = document.createElement('span');
      layerLbl.className = 'mod-anat-lbl';
      layerLbl.textContent = t('解剖层级', 'Layer');
      const layerPills = ATLAS.ui.pills({
        items: LAYERS,
        active: state.layer,
        onSelect: selectLayer,
        ariaLabel: { zh: '选择解剖层级', en: 'Select anatomy layer' }
      });

      const actions = document.createElement('div');
      actions.className = 'mod-anat-actions';
      const depthSwitch = document.createElement('div');
      depthSwitch.className = 'mod-anat-depth';
      depthSwitch.setAttribute('role', 'group');
      depthSwitch.setAttribute('aria-label', t('阅读深度切换', 'Reading depth'));
      [
        { id: 'intuition', label: t('直觉模式', 'Intuition') },
        { id: 'deep', label: t('工程深潜', 'Deep Dive') }
      ].forEach((d) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mod-anat-depth-btn';
        b.dataset.depth = d.id;
        b.setAttribute('aria-pressed', String(state.depth === d.id));
        b.textContent = d.label;
        b.addEventListener('click', () => selectDepth(d.id));
        depthSwitch.append(b);
      });
      actions.append(depthSwitch, ATLAS.ui.shareButton({ layer: state.layer, arch: state.arch, depth: state.depth === 'deep' ? 'deep' : null }));
      topRow.append(layerLbl, layerPills, actions);

      const archRow = document.createElement('div');
      archRow.className = 'mod-anat-row';
      const archLbl = document.createElement('span');
      archLbl.className = 'mod-anat-lbl';
      archLbl.textContent = t('代表架构', 'Arch');
      const archPills = ATLAS.ui.pills({
        items: ARCHS.map((a) => ({ id: a.id, label: a.label })),
        active: state.arch,
        onSelect: selectArch,
        ariaLabel: { zh: '选择代表架构', en: 'Select architecture' }
      });
      archRow.append(archLbl, archPills);

      navCard.append(topRow, archRow);
      wrap.append(navCard);

      /* STAGE 1: Minimal 4-Step Abstract Mental Model Ribbon (3-Second Plain-Language Anchor) */
      const mentalRibbon = document.createElement('section');
      mentalRibbon.className = 'mod-anat-mental';
      mentalRibbon.setAttribute('aria-label', t('三秒看懂大局心智模型', '3-second mental model'));
      const mHead = document.createElement('div');
      mHead.className = 'mod-anat-mental-head';
      mHead.innerHTML =
        `<span class="v2-badge v2-badge-green">${ctx.esc(t('先看大局 · 4 步心智模型', 'Big Picture · 4-Step Mental Model'))}</span>` +
        `<p class="mod-anat-mental-line">${ctx.esc(t(mental.oneLine))}</p>`;

      const mGrid = document.createElement('ol');
      mGrid.className = 'mod-anat-mental-steps';
      mental.steps.forEach((st, idx) => {
        const li = document.createElement('li');
        li.className = 'mod-anat-step';
        li.innerHTML =
          `<div class="mod-anat-step-top">` +
            `<span class="mod-anat-step-num tabular-nums">${st.num}</span>` +
            `<strong class="mod-anat-step-hw">${ctx.esc(st.hw)}</strong>` +
          `</div>` +
          `<div class="mod-anat-step-meta">${ctx.esc(t(st.metaphor))}</div>`;
        mGrid.append(li);
        if (idx < mental.steps.length - 1) {
          const arr = document.createElement('li');
          arr.className = 'mod-anat-step-arrow';
          arr.setAttribute('aria-hidden', 'true');
          arr.textContent = '→';
          mGrid.append(arr);
        }
      });
      mentalRibbon.append(mHead, mGrid);
      wrap.append(mentalRibbon);

      /* STAGE 2 & 3: 2-Column Main Stage (Left = Official High-Res Diagram + Progressive Term Chips; Right = Compute & Program Logic) */
      const stage = document.createElement('div');
      stage.className = 'mod-anat-stage';

      /* Stage 2 (Left Column): Official Vendor Diagram (Absolute Visual Hero) */
      const leftCol = document.createElement('div');
      leftCol.className = 'mod-anat-visual';

      if (figs.length > 1) {
        const subSwitch = ATLAS.ui.pills({
          items: figs.map((fid, i) => {
            const f = ATLAS.getFigure(fid);
            return {
              id: String(i),
              label: f ? { zh: f.title.zh.split('（')[0], en: f.title.en.split('(')[0].trim() } : { zh: fid, en: fid }
            };
          }),
          active: String(Math.min(state.figIdx, figs.length - 1)),
          onSelect: (idxStr) => {
            state.figIdx = Number(idxStr) || 0;
            syncUrl();
            render();
          },
          ariaLabel: { zh: '切换同层官方原图', en: 'Switch official diagram' }
        });
        leftCol.append(subSwitch);
      }

      const figEl = ATLAS.ui.officialFigure(activeFigId, {
        compact: false,
        showCallouts: false,
        showSource: true,
        className: 'mod-anat-hero-fig'
      });
      if (figEl) leftCol.append(figEl);

      // Progressive Diagram Term Chips: Intuition shows top 5 + "+ N more" (collapsed card); Deep Dive shows all + opens first card
      if (ATLAS.ui.termChips && cell.terms?.length) {
        leftCol.append(ATLAS.ui.termChips(cell.terms, {
          maxVisible: isDeep ? Infinity : 5,
          defaultOpen: isDeep ? cell.terms[0] : null
        }));
      }

      /* Stage 3 (Right Column): Compute Logic + Program Mapping (Progressive Disclosure) */
      const rightCol = document.createElement('div');
      rightCol.className = 'mod-anat-logic';

      // Block 1: Compute Logic (1-line dataflow always visible; full 3-row hardware breakdown progressive)
      const compCard = document.createElement('section');
      compCard.className = 'v2-card mod-anat-card';
      compCard.innerHTML =
        `<div class="v2-card-head">` +
          `<h3>${ctx.esc(t('① 计算逻辑 · 硬件怎么算与搬数据', '1. Compute Logic · Dataflow & Bottleneck'))}</h3>` +
          `<span class="v2-badge v2-badge-green">${ctx.esc(archMeta.badge)}</span>` +
        `</div>` +
        `<div class="mod-anat-chain tabular-nums">${ctx.esc(cell.chain)}</div>` +
        `<details class="mod-anat-fold"${isDeep ? ' open' : ''}>` +
          `<summary>${ctx.esc(t('展开数据流、算子与物理瓶颈拆解', 'Data In, Compute & Physical Bottleneck'))}</summary>` +
          `<dl class="mod-anat-dl">` +
            `<dt>${ctx.esc(t('数据来源', 'Data In'))}</dt><dd>${ctx.esc(t(cell.compute.dataIn))}</dd>` +
            `<dt>${ctx.esc(t('核心算子', 'Compute'))}</dt><dd>${ctx.esc(t(cell.compute.op))}</dd>` +
            `<dt>${ctx.esc(t('物理瓶颈', 'Bottleneck'))}</dt><dd>${ctx.esc(t(cell.compute.bottleneck))}</dd>` +
          `</dl>` +
        `</details>`;

      // Block 2: Program Mapping (clean 1-to-1 SW↔HW table always visible; kernel code primitive progressive)
      const progCard = document.createElement('section');
      progCard.className = 'v2-card mod-anat-card';
      const rows = PROG_MAPS[archMeta.vendor] || PROG_MAPS.nvidia;
      const progHeadTitle = {
        nvidia: t('② 程序逻辑 · CUDA / Triton 硬件映射', '2. Program Logic · CUDA / Triton Map'),
        google: t('② 程序逻辑 · JAX / XLA / Pallas 映射', '2. Program Logic · JAX / XLA / Pallas Map'),
        huawei: t('② 程序逻辑 · Ascend C / HCCL 映射', '2. Program Logic · Ascend C / HCCL Map')
      }[archMeta.vendor];

      progCard.innerHTML =
        `<div class="v2-card-head">` +
          `<h3>${ctx.esc(progHeadTitle)}</h3>` +
          `<span class="v2-badge v2-badge-blue">${ctx.esc(cell.codeAnchor.lang)}</span>` +
        `</div>` +
        `<div class="mod-anat-map-wrap">` +
          `<table class="mod-anat-map">` +
            `<thead><tr>` +
              `<th>${ctx.esc(t('软件写法', 'Software'))}</th>` +
              `<th>${ctx.esc(t('对应硬件', 'Hardware'))}</th>` +
              (isDeep ? `<th>${ctx.esc(t('底层机制', 'Mechanism'))}</th>` : '') +
            `</tr></thead>` +
            `<tbody>${rows.map((r) =>
              `<tr>` +
                `<td class="mod-anat-sw">${ctx.esc(r.sw)}</td>` +
                `<td class="mod-anat-hw">${ctx.esc(t(r.hw))}</td>` +
                (isDeep ? `<td>${ctx.esc(t(r.role))}</td>` : '') +
              `</tr>`
            ).join('')}</tbody>` +
          `</table>` +
        `</div>` +
        `<details class="mod-anat-fold"${isDeep ? ' open' : ''}>` +
          `<summary>${ctx.esc(t('查看底层原语与代码锚点', 'View Kernel Primitive & Code Anchor'))}</summary>` +
          `<pre class="v2-code mod-anat-code"><code>${ctx.esc(cell.codeAnchor.code)}</code></pre>` +
        `</details>`;

      // Compact MECE Cross-Tab Jump Row (zero duplicated calculators/tables)
      const jumpBar = document.createElement('div');
      jumpBar.className = 'mod-anat-jumps';
      const jumps = [
        { label: t('六代演进 →', '6-Gen Evolution →'), onClick: () => ATLAS.setView('evolution', { gen: ['volta', 'turing', 'ampere', 'hopper', 'blackwell', 'rubin'].includes(state.arch) ? state.arch : 'blackwell' }) },
        { label: t('NVFP4 位宽 →', 'NVFP4 Precision →'), onClick: () => ATLAS.setView('precision', { fmt: 'nvfp4' }) },
        { label: t('Roofline 精算 →', 'Roofline Sandbox →'), onClick: () => ATLAS.setView('roofline', { chip: state.arch === 'ascend' ? 'ascend-910c' : state.arch === 'tpu' ? 'tpu-v7' : state.arch === 'hopper' ? 'h100-sxm' : state.arch === 'ampere' ? 'a100-sxm' : 'b200-sxm' }) },
        { label: t('MoE 集群并行 →', 'Scale-Up & MoE →'), onClick: () => ATLAS.setView('scaleup', { dom: state.arch === 'tpu' ? 'tpupod' : state.arch === 'ascend' ? 'atlasa3' : state.arch === 'hopper' ? 'hgx8' : 'nvl72' }) },
        { label: t('三家对照 & 10 题 →', '3-Way & Quiz →'), onClick: () => ATLAS.setView('compare', { tab: 'matrix' }) }
      ];
      for (const j of jumps) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'mod-anat-jump';
        b.textContent = j.label;
        b.addEventListener('click', j.onClick);
        jumpBar.append(b);
      }

      rightCol.append(compCard, progCard, jumpBar);
      stage.append(leftCol, rightCol);
      wrap.append(stage);
      rootEl.replaceChildren(wrap);
    }

    return {
      order: 0,
      stub: false,
      label: { zh: '架构解剖', en: 'Anatomy' },
      params: ['layer', 'arch', 'depth', 'fig'],
      mount(root, nextCtx) {
        rootEl = root;
        ctx = nextCtx;
        state = resolveLegacyParams(ctx.params);
        render();
      },
      update(root, nextCtx) {
        rootEl = root;
        ctx = nextCtx;
        state = resolveLegacyParams(ctx.params);
        render();
      },
      unmount() {
        rootEl = null;
        ctx = null;
      }
    };
  }

  ATLAS.registerModule('atlas', buildAnatomyModule());
})();
