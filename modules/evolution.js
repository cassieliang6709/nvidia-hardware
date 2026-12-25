/* W1 Exclusive: Module A — Six-Generation GPU Architecture Evolution (Volta -> Vera Rubin).
 * Zero-build, bilingual (ZH/EN), URL-synced (?gen=&form=), light/dark theme native. */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const GENS = [
    {
      id: 'volta',
      year: '2017',
      arch: 'Volta',
      sm: 'SM70',
      flagship: { zh: 'V100 SXM2 / PCIe', en: 'V100 SXM2 / PCIe' },
      milestone: { zh: '首代 Tensor Core', en: '1st Tensor Core' },
      roadmap: false,
      officialFigId: 'volta-arch',
      officialRef: {
        title: { zh: 'NVIDIA Volta 架构白皮书（GV100）', en: 'NVIDIA Volta Architecture Whitepaper (GV100)' },
        url: 'https://images.nvidia.com/content/volta-architecture/pdf/volta-architecture-whitepaper.pdf',
        specs: [
          { k: { zh: '芯片形态', en: 'Die & SM' }, v: { zh: '单 Die 815 mm² · 80 SM · 640 Tensor Core', en: '815 mm² monolithic die · 80 SMs · 640 Tensor Cores' } },
          { k: { zh: '片上存储', en: 'On-Chip SRAM' }, v: { zh: '128 KB 统一 L1/SMEM · 6 MB L2', en: '128 KB unified L1/SMEM · 6 MB L2' } },
          { k: { zh: '显存与互联', en: 'HBM & Fabric' }, v: { zh: '32 GB HBM2 (900 GB/s) · NVLink 2 (300 GB/s)', en: '32 GB HBM2 (900 GB/s) · NVLink 2 (300 GB/s)' } }
        ]
      },
      atlasLink: {
        sxm: { m: 3, gpu: 'V100-0', core: 'volta' },
        pcie: { m: 3, gpu: 'V100-1', core: 'volta' }
      },
      metrics: {
        sxm: {
          compute: '125 TFLOPS',
          computeSub: { zh: 'FP16 Dense Tensor（FP32 CUDA 15.7）', en: 'FP16 Dense Tensor (15.7 FP32 CUDA)' },
          hbm: '900 GB/s',
          hbmSub: { zh: '32 GB HBM2 · 4 堆栈', en: '32 GB HBM2 · 4 stacks' },
          nvlink: '300 GB/s',
          nvlinkSub: { zh: 'NVLink 2.0 · DGX-1 8 卡 / DGX-2 16 卡', en: 'NVLink 2.0 · 8-GPU DGX-1 / 16-GPU DGX-2' },
          balance: '139 FLOP/B',
          balanceSub: { zh: 'FP16 拐点 · 300 W SXM2/3', en: 'FP16 ridge · 300 W SXM2/3' }
        },
        pcie: {
          compute: '112 TFLOPS',
          computeSub: { zh: 'FP16 Dense Tensor · 降频形态', en: 'FP16 Dense Tensor · PCIe clocks' },
          hbm: '900 GB/s',
          hbmSub: { zh: '16 / 32 GB HBM2', en: '16 / 32 GB HBM2' },
          nvlink: '32 GB/s',
          nvlinkSub: { zh: 'PCIe Gen3 ×16 · 无 NVLink', en: 'PCIe Gen3 ×16 · No NVLink' },
          balance: '124 FLOP/B',
          balanceSub: { zh: 'FP16 拐点 · 250 W PCIe', en: 'FP16 ridge · 250 W PCIe' }
        }
      },
      chart: {
        denseTflops: 125,
        precLabel: 'FP16',
        hbmTbs: 0.90,
        nvlinkGbs: 300,
        domainGpus: 8
      },
      bottleneck: {
        title: { zh: '标量 CUDA Core 算力撞墙', en: 'Scalar CUDA Core Compute Wall' },
        points: [
          {
            zh: '深度学习 80%+ 算力集中在矩阵乘（GEMM），但标量 CUDA Core 每周期只做 1 次 FMA，大部分硅片面积耗在寄存器读写与指令调度上。',
            en: 'Over 80% of deep learning compute is matrix multiplication (GEMM), yet scalar CUDA Cores execute 1 FMA/cycle and spend most die area on register-file muxing and scheduling.'
          },
          {
            zh: 'Pascal 时代 Warp 内 32 线程共享同一程序计数器（PC），分支发散后易死锁；L1 与 Shared Memory 物理分离导致容量与带宽受限。',
            en: 'Pre-Volta warps shared a single program counter across 32 threads, risking divergence deadlocks; separate L1 and Shared Memory capped on-chip reuse.'
          }
        ]
      },
      breakthroughs: [
        {
          tag: '4×4×4 MMA',
          name: { zh: '1st-Gen Tensor Core 矩阵单元', en: '1st-Gen Tensor Core Matrix Unit' },
          summary: {
            zh: '640 个 Tensor Core 单周期执行 4×4×4 FP16 乘加（FP32 累加，64 FMA/clk），将矩阵吞吐较 FP32 CUDA Core 推高约 8 倍。',
            en: '640 Tensor Cores execute 4×4×4 FP16 MMA with FP32 accumulation (64 FMA/clk), lifting matrix throughput ~8× over FP32 CUDA Cores.'
          }
        },
        {
          tag: 'ITS',
          name: { zh: '独立线程调度（Independent Thread Scheduling）', en: 'Independent Thread Scheduling (ITS)' },
          summary: {
            zh: '每个线程拥有独立 PC 与调用栈，支持细粒度分支同步；同时将 L1 与 SMEM 合并为 128 KB 统一片上 SRAM。',
            en: 'Per-thread PC and call stack unlock fine-grained divergence safety; L1 and SMEM merge into 128 KB of unified on-chip SRAM.'
          }
        },
        {
          tag: 'NVLink 2.0',
          name: { zh: '300 GB/s 双向片间互联', en: '300 GB/s Bidirectional Interconnect' },
          summary: {
            zh: '6 条高速链路在 DGX-1 构成 8 卡混合立方体，并于 DGX-2 首次引入 NVSwitch 实现 16 卡全互联。',
            en: 'Six high-speed links form an 8-GPU hybrid cube-mesh in DGX-1 and debut NVSwitch 16-GPU all-to-all in DGX-2.'
          }
        }
      ],
      impact: {
        summary: {
          zh: '开启混合精度训练（AMP）范式：FP16 喂矩阵、FP32 做累加并配合 Loss Scaling 防下溢；矩阵维度对齐 8 的倍数才能打满 Tensor Core。',
          en: 'Established mixed-precision training (AMP): FP16 matrix inputs with FP32 accumulation and GradScaler; tensor dims padded to multiples of 8 hit Tensor Core fast paths.'
        },
        codeLang: 'Python · PyTorch AMP',
        code: [
          'scaler = torch.cuda.amp.GradScaler()',
          'with torch.cuda.amp.autocast(dtype=torch.float16):',
          '    loss = criterion(model(x), y)   # 4x4x4 FP16 MMA + FP32 acc',
          'scaler.scale(loss).backward()',
          'scaler.step(optimizer); scaler.update()'
        ].join('\n')
      },
      sxmCompare: {
        sxmLabel: { zh: 'V100 SXM2/3 (300W)', en: 'V100 SXM2/3 (300W)' },
        pcieLabel: { zh: 'V100 PCIe (250W)', en: 'V100 PCIe (250W)' },
        sxmBw: 300,
        pcieBw: 32,
        sxmSpec: { zh: 'NVLink 2.0 300 GB/s · 125 TFLOPS FP16 · 8/16 卡互联', en: 'NVLink 2.0 300 GB/s · 125 TFLOPS FP16 · 8/16-GPU fabric' },
        pcieSpec: { zh: '仅 PCIe Gen3 ×16 (~32 GB/s 双向) · 无 NVLink · 112 TFLOPS', en: 'PCIe Gen3 ×16 only (~32 GB/s bi) · No NVLink · 112 TFLOPS' },
        note: { zh: '多卡 All-Reduce 跨卡通信差距达 9.4×，奠定训练卡必选 SXM 的分水岭。', en: 'A 9.4× multi-GPU fabric gap established SXM as the default for distributed training.' }
      }
    },
    {
      id: 'turing',
      year: '2018',
      arch: 'Turing',
      sm: 'SM75',
      flagship: { zh: 'T4 (70W 推理标杆)', en: 'T4 (70W Inference Icon)' },
      milestone: { zh: 'INT8/INT4 推理', en: 'INT8 / INT4' },
      roadmap: false,
      officialFigId: 'turing-arch',
      officialRef: {
        title: { zh: 'NVIDIA Turing 架构深度技术博客', en: 'NVIDIA Turing Architecture In-Depth Blog' },
        url: 'https://developer.nvidia.com/blog/nvidia-turing-architecture-in-depth/',
        specs: [
          { k: { zh: '芯片形态', en: 'Die & SM' }, v: { zh: 'TU104 · 40 SM · 320 Tensor Core · 70W 单槽', en: 'TU104 · 40 SMs · 320 Tensor Cores · 70 W single-slot' } },
          { k: { zh: '推理路径', en: 'Inference Paths' }, v: { zh: 'INT8 130 TOPS / INT4 260 TOPS + 并发 INT32/FP32', en: 'INT8 130 TOPS / INT4 260 TOPS + concurrent INT32/FP32' } },
          { k: { zh: '显存与互联', en: 'Mem & Host' }, v: { zh: '16 GB GDDR6 (320 GB/s) · PCIe Gen3 ×16', en: '16 GB GDDR6 (320 GB/s) · PCIe Gen3 ×16' } }
        ]
      },
      atlasLink: {
        sxm: { m: 1, gpu: 'Edge-0', core: 'volta' },
        pcie: { m: 1, gpu: 'Edge-0', core: 'volta' }
      },
      metrics: {
        sxm: {
          compute: '130 TOPS',
          computeSub: { zh: 'INT8 Tensor（FP16 65 TFLOPS / INT4 260）', en: 'INT8 Tensor (65 FP16 / 260 INT4)' },
          hbm: '320 GB/s',
          hbmSub: { zh: '16 GB GDDR6 · 成本优先', en: '16 GB GDDR6 · cost-optimized' },
          nvlink: '32 GB/s',
          nvlinkSub: { zh: 'PCIe Gen3 ×16 · 单卡低功耗部署', en: 'PCIe Gen3 ×16 · low-power single-slot' },
          balance: '70 W TDP',
          balanceSub: { zh: '半高半长免外接供电 · 40 SM', en: 'Half-height 70 W PCIe slot · 40 SMs' }
        },
        pcie: {
          compute: '130 TOPS',
          computeSub: { zh: 'INT8 Tensor（FP16 65 TFLOPS / INT4 260）', en: 'INT8 Tensor (65 FP16 / 260 INT4)' },
          hbm: '320 GB/s',
          hbmSub: { zh: '16 GB GDDR6 · 成本优先', en: '16 GB GDDR6 · cost-optimized' },
          nvlink: '32 GB/s',
          nvlinkSub: { zh: 'PCIe Gen3 ×16 · 无 NVLink', en: 'PCIe Gen3 ×16 · No NVLink' },
          balance: '70 W TDP',
          balanceSub: { zh: '半高半长免外接供电 · 40 SM', en: 'Half-height 70 W PCIe slot · 40 SMs' }
        }
      },
      chart: {
        denseTflops: 130,
        precLabel: 'INT8',
        hbmTbs: 0.32,
        nvlinkGbs: 32,
        domainGpus: 1
      },
      bottleneck: {
        title: { zh: '线上推理成本与功耗门槛过高', en: 'Online Inference Power & Cost Wall' },
        points: [
          {
            zh: 'V100 面向 300W 训练机箱，Tensor Core 仅支持 FP16；生产环境 CV/推荐/语音推理并不需要 16-bit 动态范围，功耗和 HBM 成本浪费严重。',
            en: 'V100 targeted 300 W training chassis with FP16-only Tensor Cores; production inference needed neither 16-bit range nor 300 W HBM BOM cost.'
          },
          {
            zh: '传统 1U/2U 通用服务器 PCIe 插槽供电上限仅 75W，急需免外接供电的量化推理卡填补数据中心边缘卡位。',
            en: 'Standard 1U/2U enterprise PCIe slots cap power at 75 W, demanding a slot-powered quantized inference card.'
          }
        ]
      },
      breakthroughs: [
        {
          tag: 'INT8 / INT4',
          name: { zh: '2nd-Gen Tensor Core 整数精度扩展', en: '2nd-Gen Tensor Core Integer Paths' },
          summary: {
            zh: '320 个 Tensor Core 新增 INT8（130 TOPS）与实验性 INT4（260 TOPS）指令，推理吞吐相对 FP16 再翻倍。',
            en: '320 Tensor Cores add INT8 (130 TOPS) and INT4 (260 TOPS) paths, doubling quantized inference throughput over FP16.'
          }
        },
        {
          tag: '70W PCIe',
          name: { zh: 'T4 低功耗数据中心推理标杆', en: 'T4 70 W Datacenter Form Factor' },
          summary: {
            zh: '单槽半高半长 70W 设计配合 16 GB GDDR6，可直接插进任意 x86 机架服务器，成为云上推理普及度最高的经典卡型。',
            en: 'Single-slot low-profile 70 W design with 16 GB GDDR6 drops into any x86 server, becoming the ubiquitous cloud inference baseline.'
          }
        },
        {
          tag: 'INT32 + FP32',
          name: { zh: '整数与浮点并发流水 + RT Core', en: 'Concurrent INT32/FP32 + RT Core' },
          summary: {
            zh: 'SM 内独立的 INT32 路径使地址计算与浮点运算重叠执行，隐藏循环寻址开销。',
            en: 'Dedicated INT32 datapaths overlap address indexing with FP32 math, hiding pointer-arithmetic overhead.'
          }
        }
      ],
      impact: {
        summary: {
          zh: '推动 TensorRT INT8 PTQ 校准流水线成为工业界标配，开启“训练高精、部署量化”的训推分离架构。',
          en: 'Standardized TensorRT INT8 post-training calibration pipelines, cementing the train-high / deploy-quantized split.'
        },
        codeLang: 'Shell · TensorRT INT8',
        code: [
          '# Build calibrated INT8 inference engine for T4 (SM75)',
          'trtexec --onnx=model.onnx \\',
          '        --int8 --calib=calib_cache.bin \\',
          '        --fp16 --saveEngine=model_t4_int8.engine'
        ].join('\n')
      },
      sxmCompare: {
        sxmLabel: { zh: 'T4 无 SXM 形态（推理卡定位）', en: 'T4: No SXM Variant (Inference SKU)' },
        pcieLabel: { zh: 'T4 PCIe Gen3 ×16 (70W)', en: 'T4 PCIe Gen3 ×16 (70W)' },
        sxmBw: 32,
        pcieBw: 32,
        sxmSpec: { zh: 'Turing 数据中心仅推出 PCIe 形态，强调每瓦吞吐与单卡独立推理', en: 'Datacenter Turing shipped PCIe-only, optimizing perf/watt for independent replicas' },
        pcieSpec: { zh: '16 GB GDDR6 (320 GB/s) · PCIe 3 (~32 GB/s) · 单机可高密插 8–16 张', en: '16 GB GDDR6 (320 GB/s) · PCIe 3 (~32 GB/s) · High-density 8–16 cards/node' },
        note: { zh: '推理请求天然独立，不需要昂贵的 NVSwitch 全互联；能效比与显存成本是核心胜负手。', en: 'Stateless inference replicas rarely need NVSwitch all-to-all; perf/watt and BOM dominate.' }
      }
    },
    {
      id: 'ampere',
      year: '2020',
      arch: 'Ampere',
      sm: 'SM80',
      flagship: { zh: 'A100 SXM4 80G', en: 'A100 SXM4 80G' },
      milestone: { zh: 'TF32 · cp.async · MIG', en: 'TF32 · cp.async · MIG' },
      roadmap: false,
      officialFigId: 'ampere-arch',
      officialRef: {
        title: { zh: 'NVIDIA Ampere 架构深度技术博客（GA100）', en: 'NVIDIA Ampere Architecture In-Depth Blog (GA100)' },
        url: 'https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/',
        specs: [
          { k: { zh: '芯片形态', en: 'Die & SM' }, v: { zh: 'GA100 826 mm² · 108 SM · 432 3rd-Gen TC', en: 'GA100 826 mm² · 108 SMs · 432 3rd-Gen TCs' } },
          { k: { zh: '片上与隔离', en: 'SRAM & MIG' }, v: { zh: '192 KB L1/SMEM (cp.async) · 40 MB L2 · MIG 7 实例', en: '192 KB L1/SMEM (cp.async) · 40 MB L2 · 7× MIG' } },
          { k: { zh: '显存与互联', en: 'HBM & Fabric' }, v: { zh: '80 GB HBM2e (2.04 TB/s) · NVLink 3 (600 GB/s)', en: '80 GB HBM2e (2.04 TB/s) · NVLink 3 (600 GB/s)' } }
        ]
      },
      atlasLink: {
        sxm: { m: 5, gpu: 'A100-0', core: 'ampere' },
        pcie: { m: 5, gpu: 'A100-1', core: 'ampere' }
      },
      metrics: {
        sxm: {
          compute: '312 TFLOPS',
          computeSub: { zh: 'BF16/FP16 Dense（TF32 156 · 2:4 稀疏 624）', en: 'BF16/FP16 Dense (156 TF32 · 624 2:4)' },
          hbm: '2.04 TB/s',
          hbmSub: { zh: '80 GB HBM2e · 5 堆栈', en: '80 GB HBM2e · 5 stacks' },
          nvlink: '600 GB/s',
          nvlinkSub: { zh: 'NVLink 3.0 · 8 卡 NVSwitch 全互联', en: 'NVLink 3.0 · 8-GPU NVSwitch mesh' },
          balance: '153 FLOP/B',
          balanceSub: { zh: 'BF16 拐点 · 400 W · 108 SM', en: 'BF16 ridge · 400 W · 108 SMs' }
        },
        pcie: {
          compute: '312 TFLOPS',
          computeSub: { zh: 'BF16/FP16 Dense（TF32 156）', en: 'BF16/FP16 Dense (156 TF32)' },
          hbm: '1.94 TB/s',
          hbmSub: { zh: '80 GB HBM2e (PCIe 40G 为 1.56 TB/s)', en: '80 GB HBM2e (1.56 TB/s on 40G)' },
          nvlink: '64 GB/s',
          nvlinkSub: { zh: 'PCIe Gen4 ×16（可选 2 卡桥）', en: 'PCIe Gen4 ×16 (optional 2-GPU bridge)' },
          balance: '161 FLOP/B',
          balanceSub: { zh: 'BF16 拐点 · 300 W PCIe', en: 'BF16 ridge · 300 W PCIe' }
        }
      },
      chart: {
        denseTflops: 312,
        precLabel: 'BF16',
        hbmTbs: 2.04,
        nvlinkGbs: 600,
        domainGpus: 8
      },
      bottleneck: {
        title: { zh: 'FP16 溢出痛点 + 寄存器搬运阻塞 + 单卡浪费', en: 'FP16 Overflow + RF Copy Bottleneck + Low Multi-Tenant Util' },
        points: [
          {
            zh: 'GPT-3（175B）时代 FP16 最大值仅 65504，梯度频繁溢出/下溢，调 GradScaler 极其脆弱；纯 FP32 训练又太慢。',
            en: 'GPT-3 (175B) exposed FP16’s narrow max (65,504), causing unstable overflow/underflow, while pure FP32 remained too slow.'
          },
          {
            zh: 'Volta 上数据从 HBM 搬进 Shared Memory 必须经寄存器中转，既占寄存器名额又堵住计算流水；同时整卡跑小推理服务利用率低。',
            en: 'On Volta, HBM-to-SMEM loads staged through registers, burning RF pressure; running small inference jobs on whole 80 GB GPUs wasted silicon.'
          }
        ]
      },
      breakthroughs: [
        {
          tag: 'TF32 / BF16',
          name: { zh: 'TF32 零改动加速 + 原生 BF16', en: 'Zero-Code TF32 + Native BF16' },
          summary: {
            zh: 'TF32（8E+10M）直接加速现有 FP32 代码达 156 TFLOPS；原生 BF16 保留 FP32 指数范围，彻底终结 LLM 训练 GradScaler 调参苦役。',
            en: 'TF32 (8E+10M) accelerates legacy FP32 math to 156 TFLOPS automatically; native BF16 keeps FP32 dynamic range, eliminating GradScaler fragility.'
          }
        },
        {
          tag: 'cp.async',
          name: { zh: '异步拷贝指令（绕过寄存器直达 SMEM）', en: 'Async Copy (Global → SMEM Bypassing RF)' },
          summary: {
            zh: '全局显存/L2 数据直接异步写入 192 KB 统一 SRAM（SMEM 上限 164 KB），解放寄存器并实现多级软件流水线（Software Pipelining）。',
            en: 'Moves Global/L2 tiles directly into 192 KB unified SRAM (up to 164 KB SMEM), freeing registers for multi-stage GEMM software pipelining.'
          }
        },
        {
          tag: 'MIG 7× · 2:4',
          name: { zh: 'MIG 7 实例硬隔离 + 2:4 结构化稀疏 + NVLink 3', en: 'MIG 7× Isolation + 2:4 Sparsity + NVLink 3' },
          summary: {
            zh: '硬件切分最多 7 个独立 SM/L2/HBM 实例互不干扰；引入 2:4 结构化稀疏（理论 2×）与 600 GB/s NVLink 3.0。',
            en: 'Physically partitions 1 GPU into up to 7 isolated SM/L2/HBM slices; adds 2:4 structured sparsity (2× nominal) and 600 GB/s NVLink 3.0.'
          }
        }
      ],
      impact: {
        summary: {
          zh: 'BF16 成为大模型训练默认精度；CUTLASS 2.x 与 FlashAttention-1/2 借 cp.async 隐藏访存延迟；云端推理用 MIG 切分多租户实例。',
          en: 'BF16 became the LLM training default; FlashAttention-1/2 and CUTLASS 2.x rely on cp.async double-buffering; multi-tenant inference adopted MIG.'
        },
        codeLang: 'Python + Shell · BF16 & MIG',
        code: [
          '# Native BF16 training (no GradScaler required on Ampere+)',
          'with torch.autocast("cuda", dtype=torch.bfloat16):',
          '    out = model(input_ids)',
          '',
          '# Hardware-isolated MIG slicing on A100 (up to 7 instances)',
          'nvidia-smi mig -lgip && sudo nvidia-smi mig -cgi 9,9 -C'
        ].join('\n')
      },
      sxmCompare: {
        sxmLabel: { zh: 'A100 SXM4 (400W)', en: 'A100 SXM4 (400W)' },
        pcieLabel: { zh: 'A100 PCIe Gen4 (300W)', en: 'A100 PCIe Gen4 (300W)' },
        sxmBw: 600,
        pcieBw: 64,
        sxmSpec: { zh: 'NVLink 3.0 600 GB/s · 8 卡 NVSwitch · HBM2e 2.04 TB/s', en: 'NVLink 3.0 600 GB/s · 8-GPU NVSwitch · 2.04 TB/s HBM2e' },
        pcieSpec: { zh: 'PCIe Gen4 ×16 (~64 GB/s 双向) · 最多 2 卡桥接 · 300 W', en: 'PCIe Gen4 ×16 (~64 GB/s bi) · 2-GPU bridge max · 300 W' },
        note: { zh: 'DGX A100 节点内 All-Reduce 带宽高出 PCIe 约 9.4×，支撑 8 卡张量并行（TP=8）。', en: '9.4× higher intra-node fabric bandwidth makes SXM4 essential for TP=8 LLM training.' }
      }
    },
    {
      id: 'hopper',
      year: '2022–24',
      arch: 'Hopper',
      sm: 'SM90',
      flagship: { zh: 'H100 SXM5 / H200', en: 'H100 SXM5 / H200' },
      milestone: { zh: 'FP8 · TMA · Cluster', en: 'FP8 · TMA · Cluster' },
      roadmap: false,
      officialFigId: 'hopper-arch',
      officialRef: {
        title: { zh: 'NVIDIA Hopper 架构深度技术博客（GH100）', en: 'NVIDIA Hopper Architecture In-Depth Blog (GH100)' },
        url: 'https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/',
        specs: [
          { k: { zh: '芯片形态', en: 'Die & SM' }, v: { zh: 'GH100 814 mm² · 132 SM (SXM5) / 114 SM (PCIe)', en: 'GH100 814 mm² · 132 SMs (SXM5) / 114 SMs (PCIe)' } },
          { k: { zh: '片上通路', en: 'On-Chip Path' }, v: { zh: 'TMA 异步引擎 · 256 KB L1/SMEM · Cluster DSM · 50 MB L2', en: 'Hardware TMA · 256 KB L1/SMEM · Cluster DSM · 50 MB L2' } },
          { k: { zh: '显存与互联', en: 'HBM & Fabric' }, v: { zh: 'H100 3.35 TB/s / H200 4.8 TB/s · NVLink 4 (900 GB/s)', en: 'H100 3.35 TB/s / H200 4.8 TB/s · NVLink 4 (900 GB/s)' } }
        ]
      },
      atlasLink: {
        sxm: { m: 7, gpu: 'H100-0', core: 'hopper' },
        pcie: { m: 7, gpu: 'H100-1', core: 'hopper' }
      },
      metrics: {
        sxm: {
          compute: '1,979 TFLOPS',
          computeSub: { zh: 'FP8 Dense（BF16 989 · H200 同核）', en: 'FP8 Dense (989 BF16 · same SM on H200)' },
          hbm: '3.35 / 4.8 TB/s',
          hbmSub: { zh: 'H100 80G HBM3 · H200 141G HBM3e', en: 'H100 80G HBM3 · H200 141G HBM3e' },
          nvlink: '900 GB/s',
          nvlinkSub: { zh: 'NVLink 4.0 · 8 卡 NVSwitch 全互联', en: 'NVLink 4.0 · 8-GPU NVSwitch mesh' },
          balance: '295 FLOP/B',
          balanceSub: { zh: 'BF16 拐点 (FP8 591) · 700 W · 132 SM', en: 'BF16 ridge (591 FP8) · 700 W · 132 SMs' }
        },
        pcie: {
          compute: '1,513 TFLOPS',
          computeSub: { zh: 'FP8 Dense（BF16 756 · 仅 114 SM）', en: 'FP8 Dense (756 BF16 · 114 SMs only)' },
          hbm: '2.00 TB/s',
          hbmSub: { zh: '80 GB HBM2e（较 SXM 降档）', en: '80 GB HBM2e (downgraded vs. SXM)' },
          nvlink: '128 GB/s',
          nvlinkSub: { zh: 'PCIe Gen5 ×16（最多 2 卡桥，无 8 卡 Switch）', en: 'PCIe Gen5 ×16 (2-GPU bridge max, no NVSwitch)' },
          balance: '378 FLOP/B',
          balanceSub: { zh: 'BF16 拐点 · 350 W · 互联与带宽双砍', en: 'BF16 ridge · 350 W · cut BW & fabric' }
        }
      },
      chart: {
        denseTflops: 1979,
        precLabel: 'FP8',
        hbmTbs: 3.35,
        nvlinkGbs: 900,
        domainGpus: 8,
        pcieTflops: 1513,
        pcieHbmTbs: 2.00
      },
      bottleneck: {
        title: { zh: '算力饥渴 + 地址计算开销 + SXM/PCIe 互联鸿沟', en: 'LLM Compute Starvation + Tile Address Overhead + Fabric Chasm' },
        points: [
          {
            zh: '千亿到万亿参数 LLM 让 BF16 算力与显存双双吃紧；算力比带宽涨得更快（拐点从 153 飙升到 295 FLOP/B），每代新卡越来越“饿”。',
            en: '100B–1T LLMs outgrew BF16 throughput and VRAM; ridge point jumped from 153 to 295 FLOP/B, making every generation hungrier for bytes.'
          },
          {
            zh: '软件手写多维张量寻址与边界掩码消耗大量线程指令；单 SM 的 SMEM 无法跨 SM 协作，只能折返 L2/HBM。',
            en: 'Software multi-dimensional tile address generation wasted warp cycles, and single-SM SMEM forced cross-CTA data to bounce through L2/HBM.'
          }
        ]
      },
      breakthroughs: [
        {
          tag: 'FP8 + TE',
          name: { zh: 'FP8 (E4M3/E5M2) + Transformer Engine', en: 'FP8 (E4M3/E5M2) + Transformer Engine' },
          summary: {
            zh: '第 4 代 Tensor Core 配合动态延迟缩放（Delayed Scaling）：前向 E4M3 保精度、反向 E5M2 保范围，FP8 吞吐翻倍至 1,979 TFLOPS。',
            en: '4th-Gen Tensor Core + dynamic delayed scaling: E4M3 forward for precision, E5M2 backward for range, doubling throughput to 1,979 TFLOPS.'
          }
        },
        {
          tag: 'TMA + WGMMA',
          name: { zh: 'TMA 硬件异步多维搬运引擎', en: 'Tensor Memory Accelerator (TMA) + WGMMA' },
          summary: {
            zh: '单条描述符指令即可由硬件异步完成多维 Tensor 的 HBM↔SMEM 搬运与边界填充，释放 Warp 专心做 4-Warp 异步 WGMMA。',
            en: 'A single descriptor offloads multidimensional async tile transfers + bounds padding to hardware, freeing warps for 4-warp async WGMMA.'
          }
        },
        {
          tag: 'Cluster · DSM · DPX',
          name: { zh: 'Thread Block Cluster + Distributed SMEM + DPX', en: 'Thread Block Cluster + Distributed SMEM + DPX' },
          summary: {
            zh: '多个 CTA 编组跨 SM 直访彼此 SMEM（最高 228 KB/SM），支持硬件多播；新增 DPX 指令加速动态规划（如基因序列比对达 7×）。',
            en: 'Grouped CTAs directly read/multicast peer SMEM across SMs (up to 228 KB/SM); DPX instructions accelerate dynamic programming up to 7×.'
          }
        }
      ],
      impact: {
        summary: {
          zh: 'FlashAttention-3 与 CUTLASS 3.x 用 Warp Specialization（Producer 调 TMA 搬运，Consumer 跑 WGMMA）逼近峰值；选型必须区分 SXM5 与 PCIe 鸿沟。',
          en: 'FlashAttention-3 and CUTLASS 3.x use Warp Specialization (TMA producer + WGMMA consumer); cluster architects must avoid the H100 PCIe bandwidth trap.'
        },
        codeLang: 'Python + Shell · Transformer Engine & Topo',
        code: [
          'import transformer_engine.pytorch as te',
          'layer = te.Linear(hidden, hidden)',
          'with te.fp8_autocast(enabled=True):  # E4M3 fwd / E5M2 bwd',
          '    y = layer(x)',
          '# Verify SXM NVSwitch vs PCIe bridge topology:',
          'nvidia-smi topo -m'
        ].join('\n')
      },
      sxmCompare: {
        sxmLabel: { zh: 'H100 SXM5 (700W · 132 SM)', en: 'H100 SXM5 (700W · 132 SMs)' },
        pcieLabel: { zh: 'H100 PCIe Gen5 (350W · 114 SM)', en: 'H100 PCIe Gen5 (350W · 114 SMs)' },
        sxmBw: 900,
        pcieBw: 128,
        sxmSpec: { zh: 'NVLink 4 900 GB/s (8 卡 NVSwitch) · HBM3 3.35 TB/s · 1,979 TFLOPS FP8', en: 'NVLink 4 900 GB/s (8-GPU NVSwitch) · 3.35 TB/s HBM3 · 1,979 TFLOPS FP8' },
        pcieSpec: { zh: 'PCIe Gen5 128 GB/s 双向 (最多 2 卡桥) · HBM2e 2.0 TB/s · 1,513 TFLOPS FP8', en: 'PCIe Gen5 128 GB/s bi (2-GPU bridge max) · 2.0 TB/s HBM2e · 1,513 TFLOPS FP8' },
        note: { zh: 'SXM5 与 PCIe 仅片间互联就有 7.0× 鸿沟，叠加 HBM 带宽低 40% 与 SM 少 14%，TP/EP 并行训练性能落差远超纸面价格差。', en: 'A 7.0× interconnect chasm plus 40% lower HBM bandwidth and 14% fewer SMs severely penalizes TP/EP scaling on H100 PCIe.' }
      }
    },
    {
      id: 'blackwell',
      year: '2024–26',
      arch: 'Blackwell',
      sm: 'SM100',
      flagship: { zh: 'B200 / GB200 NVL72', en: 'B200 / GB200 NVL72' },
      milestone: { zh: '双 Die · NVFP4 · NVL72', en: 'Dual-Die · NVFP4 · NVL72' },
      roadmap: false,
      officialFigId: 'blackwell-dual-die',
      officialRef: {
        title: { zh: 'NVIDIA Blackwell 架构官方技术页', en: 'NVIDIA Blackwell Architecture Official Page' },
        url: 'https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/',
        specs: [
          { k: { zh: '双芯封装', en: 'Dual-Die Pkg' }, v: { zh: '2× 光罩极限 Die · CoWoS-L · 10 TB/s NV-HBI 缓存一致', en: '2× reticle-limit dies · CoWoS-L · 10 TB/s coherent NV-HBI' } },
          { k: { zh: 'SM 与引擎', en: 'SM & Engines' }, v: { zh: 'tcgen05 · NVFP4 · 256 KB TMEM/SM · 800 GB/s 解压引擎', en: 'tcgen05 · NVFP4 · 256 KB TMEM/SM · 800 GB/s Decomp Engine' } },
          { k: { zh: '超节点域', en: 'Rack Domain' }, v: { zh: '8× HBM3e (8 TB/s) · Grace C2C 900 GB/s · NVL72 130 TB/s', en: '8× HBM3e (8 TB/s) · 900 GB/s Grace C2C · 130 TB/s NVL72' } }
        ]
      },
      atlasLink: {
        sxm: { m: 12, gpu: 'B200-0', core: 'blackwell' },
        pcie: { m: 11, gpu: 'B200-0', core: 'blackwell' }
      },
      metrics: {
        sxm: {
          compute: '9,000 TFLOPS',
          computeSub: { zh: 'NVFP4 Dense（FP8 4,500 · B300 FP4 14k）', en: 'NVFP4 Dense (4,500 FP8 · B300 14k FP4)' },
          hbm: '8.0 TB/s',
          hbmSub: { zh: '192 GB HBM3e × 8（B300 升 288 GB）', en: '192 GB HBM3e × 8 (288 GB on B300)' },
          nvlink: '1.8 TB/s',
          nvlinkSub: { zh: 'NVLink 5 · GB200 NVL72 整柜 130 TB/s', en: 'NVLink 5 · 130 TB/s across 72-GPU NVL72' },
          balance: '281 / 1125',
          balanceSub: { zh: 'BF16 / FP4 拐点 · 256 KB TMEM/SM', en: 'BF16 / FP4 ridge · 256 KB TMEM/SM' }
        },
        pcie: {
          compute: '9,000 TFLOPS',
          computeSub: { zh: 'DGX B200 8 卡单机 · 1,000 W/GPU', en: 'DGX B200 8-GPU node · 1,000 W/GPU' },
          hbm: '8.0 TB/s',
          hbmSub: { zh: '180–192 GB HBM3e × 8', en: '180–192 GB HBM3e × 8' },
          nvlink: '1.8 TB/s',
          nvlinkSub: { zh: 'x86 PCIe 5 主机（无 C2C，8 卡 NVSwitch）', en: 'x86 PCIe 5 host (no C2C, 8-GPU NVSwitch)' },
          balance: '1,000 W',
          balanceSub: { zh: '对比 GB200 NVL72 72 卡 Scale-Up 域', en: 'vs. 72-GPU Scale-Up domain on GB200 NVL72' }
        }
      },
      chart: {
        denseTflops: 9000,
        precLabel: 'NVFP4',
        hbmTbs: 8.0,
        nvlinkGbs: 1800,
        domainGpus: 72
      },
      bottleneck: {
        title: { zh: '单光罩 800 mm² 物理极限 + 8 卡域装不下万亿 MoE', en: '800 mm² Reticle Limit + 8-GPU Domain Too Small for Trillion-Param MoE' },
        points: [
          {
            zh: '单颗芯片面积触及光刻机掩膜上限（~800 mm²），无法继续靠单 Die 堆晶体管；传统多芯片拼接又会带来 NUMA 缓存割裂。',
            en: 'Monolithic dies hit the ~800 mm² lithography reticle limit, while naive multi-chip modules expose NUMA splits to software.'
          },
          {
            zh: '万亿级 MoE 专家并行（EP）与超长上下文 KV Cache 远超 8 卡 640 GB 显存池，迫切需要整机柜级 Scale-Up 与 4-bit 原生算力。',
            en: 'Trillion-parameter MoE expert parallelism and long-context KV caches overflow 8-GPU 640 GB nodes, requiring rack-scale NVLink and native 4-bit math.'
          }
        ]
      },
      breakthroughs: [
        {
          tag: 'CoWoS-L · 10 TB/s',
          name: { zh: '双 Die CoWoS-L + 10 TB/s NV-HBI 桥接', en: 'Dual-Die CoWoS-L + 10 TB/s NV-HBI Bridge' },
          summary: {
            zh: '两颗光罩极限 Die 通过 10 TB/s 硅桥实现全缓存一致性，软件视作单颗逻辑 GPU，零 NUMA 感知成本。',
            en: 'Two reticle-limit dies link over a 10 TB/s silicon bridge with full cache coherency, exposing a single unified GPU to software.'
          }
        },
        {
          tag: 'NVFP4 + 2nd TE',
          name: { zh: '原生 NVFP4 + 第 2 代 Transformer Engine + TMEM', en: 'Native NVFP4 + 2nd-Gen TE + 256 KB TMEM' },
          summary: {
            zh: '硬件内建 16 元素 E4M3 块缩放乘法通路（9,000 TFLOPS Dense）；每 SM 新增 256 KB 专用 TMEM 承载累加器，配合 tcgen05 2-CTA MMA。',
            en: 'Fused 16-element E4M3 block-scaling MMA (9,000 TFLOPS Dense); dedicated 256 KB per-SM TMEM relieves register pressure alongside 2-CTA tcgen05.'
          }
        },
        {
          tag: 'NVL5 · C2C · Decomp',
          name: { zh: 'NVLink 5 (1.8 TB/s) · Grace C2C · 解压引擎', en: 'NVLink 5 (1.8 TB/s) · NVLink-C2C · Decompression' },
          summary: {
            zh: 'GB200 以 900 GB/s NVLink-C2C 一致性直连 Arm CPU，NVL72 将 72 卡织成 130 TB/s 单域；专用 Decompression Engine 达 800 GB/s 加速数据加载。',
            en: 'GB200 ties Grace Arm CPU via 900 GB/s coherent NVLink-C2C; NVL72 unites 72 GPUs at 130 TB/s; hardware Decompression Engine hits 800 GB/s.'
          }
        }
      ],
      impact: {
        summary: {
          zh: '单机柜 NVL72 支持大 EP=72 全卡部署万亿 MoE（免跨柜 Scale-Out 悬崖）；推理栈切入 NVFP4（较 FP8 带宽再省近半）与 SM100 CUTLASS。',
          en: 'Single-rack NVL72 runs EP=72 for trillion-param MoE without crossing slow scale-out links; serving engines adopt native NVFP4 + SM100 CUTLASS.'
        },
        codeLang: 'Shell · Blackwell NVFP4 & EP72',
        code: [
          '# Serve trillion-scale MoE in native NVFP4 inside GB200 NVL72',
          'python3 -m sglang.launch_server \\',
          '  --model-path deepseek-ai/DeepSeek-R1 \\',
          '  --quantization fp4 --tp-size 8 --ep-size 72',
          '# Compile CUDA extensions targeting Blackwell sm_100:',
          'TORCH_CUDA_ARCH_LIST="9.0;10.0+PTX" pip install .'
        ].join('\n')
      },
      sxmCompare: {
        sxmLabel: { zh: 'GB200 NVL72 (NVLink-C2C + 72 卡域)', en: 'GB200 NVL72 (NVLink-C2C + 72-GPU Domain)' },
        pcieLabel: { zh: 'DGX B200 (x86 PCIe 5 + 8 卡域)', en: 'DGX B200 (x86 PCIe 5 + 8-GPU Domain)' },
        sxmBw: 1800,
        pcieBw: 128,
        sxmSpec: { zh: 'CPU↔GPU NVLink-C2C 900 GB/s · 72 卡 NVLink 5 域 130 TB/s (1.8 TB/s/GPU)', en: '900 GB/s coherent CPU↔GPU C2C · 72-GPU NVLink 5 domain 130 TB/s (1.8 TB/s/GPU)' },
        pcieSpec: { zh: 'CPU↔GPU PCIe Gen5 128 GB/s · 单机 8 卡 NVLink 5 域（跨节点走 IB/RoCE）', en: '128 GB/s PCIe Gen5 host link · 8-GPU intra-node domain (cross-node over IB/RoCE)' },
        note: { zh: 'Blackwell 的分水岭从“SXM vs PCIe 卡”演进为“72 卡整柜一致性超节点 vs 8 卡传统 x86 节点”。', en: 'With Blackwell, the chasm shifts from card form factor to 72-GPU coherent rack domains vs. 8-GPU x86 nodes.' }
      }
    },
    {
      id: 'rubin',
      year: '2026+',
      arch: 'Vera Rubin',
      sm: 'R200',
      flagship: { zh: 'VR200 NVL144 / Ultra NVL576', en: 'VR200 NVL144 / Ultra NVL576' },
      milestone: { zh: 'HBM4 · NVLink 6', en: 'HBM4 · NVLink 6' },
      roadmap: true,
      officialFigId: 'rubin-arch',
      officialRef: {
        title: { zh: 'NVIDIA Vera Rubin 平台官方路线图', en: 'NVIDIA Vera Rubin Platform Official Page' },
        url: 'https://www.nvidia.com/en-us/data-center/technologies/rubin/',
        specs: [
          { k: { zh: '公布口径', en: 'Status' }, v: { zh: '官方路线图 / GTC 公布规格，SM 内部字节细项待白皮书', en: 'Official roadmap / keynote specs; per-SM byte details TBD' } },
          { k: { zh: '显存跃迁', en: 'HBM4 Leap' }, v: { zh: '288 GB HBM4 · ~22 TB/s*（满扫周期压至 ~13 ms）', en: '288 GB HBM4 · ~22 TB/s* (~13 ms full drain)' } },
          { k: { zh: '整柜演进', en: 'Scale-Up' }, v: { zh: 'Vera CPU · NVLink 6 (3.6 TB/s) · VR200 NVL144 → NVL576', en: 'Vera CPU · NVLink 6 (3.6 TB/s) · VR200 NVL144 → NVL576' } }
        ]
      },
      atlasLink: {
        sxm: { m: 14, gpu: 'R200-0', core: 'rubin' },
        pcie: { m: 14, gpu: 'R200-0', core: 'rubin' }
      },
      metrics: {
        sxm: {
          compute: '~3.3–5× B200*',
          computeSub: { zh: '6th-Gen Tensor · NVFP4（官方路线图口径）', en: '6th-Gen Tensor · NVFP4 (Official Roadmap)' },
          hbm: '~22 TB/s*',
          hbmSub: { zh: '288 GB HBM4 × 8（官方公布口径）', en: '288 GB HBM4 × 8 (Announced Spec)' },
          nvlink: '3.6 TB/s*',
          nvlinkSub: { zh: 'NVLink 6 · VR200 NVL144 (72 封装 / 144 Die) → Ultra NVL576', en: 'NVLink 6 · VR200 NVL144 (72 pkgs / 144 dies) → Ultra NVL576' },
          balance: '~13 ms Drain*',
          balanceSub: { zh: '288 GB / 22 TB/s · 片上 SRAM 细节待白皮书', en: '288 GB / 22 TB/s · Per-SM SRAM TBD' }
        },
        pcie: {
          compute: '~3.3–5× B200*',
          computeSub: { zh: '6th-Gen Tensor · NVFP4（官方路线图口径）', en: '6th-Gen Tensor · NVFP4 (Official Roadmap)' },
          hbm: '~22 TB/s*',
          hbmSub: { zh: '288 GB HBM4 × 8（官方公布口径）', en: '288 GB HBM4 × 8 (Announced Spec)' },
          nvlink: '3.6 TB/s*',
          nvlinkSub: { zh: 'NVLink 6 · 机柜级 Scale-Up 路线图', en: 'NVLink 6 · Rack-scale Scale-Up roadmap' },
          balance: 'Roadmap',
          balanceSub: { zh: '整柜液冷形态为主 · 细节待最终白皮书', en: 'Liquid-cooled rack-first · Final whitepaper TBD' }
        }
      },
      chart: {
        denseTflops: 15000,
        precLabel: 'NVFP4*',
        hbmTbs: 22.0,
        nvlinkGbs: 3600,
        domainGpus: 144,
        roadmap: true
      },
      bottleneck: {
        title: { zh: '长思维链推理与 Agentic 吞吐的 HBM 带宽墙', en: 'HBM Bandwidth Wall in Long-CoT & Agentic Decode' },
        points: [
          {
            zh: 'Test-Time Scaling 与多步 Agent 推理将负载推向极致 Memory-Bound：全卡 HBM 扫一遍的“一班火车”延迟直接限制单用户生成速度。',
            en: 'Test-time scaling and multi-step agent decode push workloads deep into memory-bound territory, where full-HBM drain time caps per-user speed.'
          },
          {
            zh: '多万亿稀疏模型与超长上下文需要更大的单域 Scale-Up 带宽与更高密度的 CPU-GPU 协同机柜。',
            en: 'Multi-trillion MoE and million-token contexts demand wider rack-level Scale-Up domains and faster CPU-GPU coherent fabrics.'
          }
        ]
      },
      breakthroughs: [
        {
          tag: 'HBM4 · ~22 TB/s',
          name: { zh: 'HBM4 高带宽显存（公布口径 ~22 TB/s）', en: 'HBM4 High-Bandwidth Memory (~22 TB/s Announced)' },
          summary: {
            zh: '2048-bit 宽接口 HBM4 将单封装带宽推至约 22 TB/s（B200 的 ~2.75×），288 GB 显存满扫周期压进 ~13 ms，直击 Decode 访存瓶颈。',
            en: '2048-bit HBM4 lifts bandwidth to ~22 TB/s (~2.75× B200), shrinking full 288 GB drain time to ~13 ms to directly accelerate decode.'
          }
        },
        {
          tag: 'NVLink 6 · 3.6 TB/s',
          name: { zh: 'NVLink 6 + 机柜级 Scale-Up（NVL144 → NVL576）', en: 'NVLink 6 + Rack Scale-Up (NVL144 → NVL576)' },
          summary: {
            zh: '单 GPU 双向带宽翻倍至 3.6 TB/s；路线图规划 VR200 NVL144（72 双芯封装 = 144 Die，260 TB/s 域）并演进至 Rubin Ultra NVL576（576 Die）。',
            en: 'Doubles per-GPU link BW to 3.6 TB/s; roadmap scales from VR200 NVL144 (72 dual-die pkgs = 144 dies, 260 TB/s) toward Rubin Ultra NVL576.'
          }
        },
        {
          tag: 'Vera CPU · Roadmap',
          name: { zh: 'Vera Arm CPU + 第 6 代 Tensor Core（路线图）', en: 'Vera Arm CPU + 6th-Gen Tensor Core (Roadmap)' },
          summary: {
            zh: '全新自研 Vera CPU 配合升级 NVLink-C2C 与 ConnectX-9 1.6T 网络；未正式发布的片上 SRAM 精确字节数与时钟频率严格标注待官方白皮书确认。',
            en: 'Custom Vera Arm CPU paired with upgraded NVLink-C2C and 1.6T ConnectX-9; unannounced per-SM SRAM byte counts and clocks remain TBD until official whitepaper.'
          }
        }
      ],
      impact: {
        summary: {
          zh: '基于 GTC 官方路线图：NVFP4 继续作为核心低精度栈，HBM4 2.75× 带宽红利将让相同 Batch 下的慢思考 Decode 延迟直接下降；软件沿用 Blackwell 抽象。',
          en: 'Per GTC roadmap: NVFP4 stays central while 2.75× HBM4 bandwidth directly slashes reasoning decode latency; software builds seamlessly on Blackwell primitives.'
        },
        codeLang: 'Roadmap · Announced Specs Only',
        code: [
          '# Official GTC Roadmap Summary (Subject to final whitepaper)',
          '# Package : VR200 Dual-Die GPU + Vera Arm CPU',
          '# Memory  : 288 GB HBM4 (~22 TB/s announced target)',
          '# Scale-Up: NVLink 6 (3.6 TB/s/GPU), NVL144 -> Ultra NVL576',
          '# Note    : Per-SM RF/SMEM/TMEM exact sizes = TBD'
        ].join('\n')
      },
      sxmCompare: {
        sxmLabel: { zh: 'VR200 NVL144 (NVLink 6 · 3.6 TB/s)', en: 'VR200 NVL144 (NVLink 6 · 3.6 TB/s)' },
        pcieLabel: { zh: 'PCIe Gen6 ×16 参考基线 (256 GB/s)', en: 'PCIe Gen6 ×16 Baseline (256 GB/s)' },
        sxmBw: 3600,
        pcieBw: 256,
        sxmSpec: { zh: 'NVLink 6 3.6 TB/s/GPU · 整柜域 260 TB/s（路线图至 NVL576）', en: 'NVLink 6 3.6 TB/s/GPU · 260 TB/s rack domain (roadmap to NVL576)' },
        pcieSpec: { zh: 'PCIe Gen6 ×16 双向约 256 GB/s（较 NVLink 6 仍有 14× 落差）', en: 'PCIe Gen6 ×16 ~256 GB/s bidirectional (still 14× behind NVLink 6)' },
        note: { zh: '带 * 数据为 NVIDIA 官方路线图/发布会公布口径，最终量产细项以官方架构白皮书为准。', en: 'Values marked * reflect NVIDIA official keynote/roadmap announcements; final production figures await the architecture whitepaper.' }
      }
    }
  ];

  const GEN_MAP = new Map(GENS.map((g) => [g.id, g]));

  function svgEl(tag, attrs = {}, text) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined && v !== null) el.setAttribute(k, String(v));
    }
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function renderTrendSvg(state, ctx, onPickGen) {
    const t = ctx.t;
    const w = 520;
    const h = 278;
    const padL = 50;
    const padR = 46;
    const padT = 34;
    const padB = 46;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const svg = svgEl('svg', {
      class: 'mod-evo-svg tabular-nums',
      viewBox: `0 0 ${w} ${h}`,
      role: 'img',
      'aria-label': t('六代 GPU 算力、HBM 带宽与 NVLink 演进趋势图', 'Six-generation GPU compute, HBM bandwidth, and NVLink scaling chart')
    });

    const xs = GENS.map((_, i) => padL + 22 + ((plotW - 44) * i) / (GENS.length - 1));

    if (state.chartMode === 'compute') {
      // Log scale for TFLOPS (50 .. 20000) and HBM BW (0.2 .. 30 TB/s)
      const yFlops = (v) => {
        const minL = Math.log10(50);
        const maxL = Math.log10(25000);
        const ratio = (Math.log10(Math.max(50, v)) - minL) / (maxL - minL);
        return padT + plotH * (1 - ratio);
      };
      const yBw = (v) => {
        const minL = Math.log10(0.2);
        const maxL = Math.log10(32);
        const ratio = (Math.log10(Math.max(0.2, v)) - minL) / (maxL - minL);
        return padT + plotH * (1 - ratio);
      };

      // Grid lines
      [100, 1000, 10000].forEach((val) => {
        const y = yFlops(val);
        svg.append(svgEl('line', { x1: padL, y1: y, x2: w - padR, y2: y, class: 'mod-evo-grid' }));
        svg.append(svgEl('text', { x: padL - 6, y: y + 3.5, 'text-anchor': 'end', class: 'mod-evo-axis-lbl mod-evo-lbl-green' }, val >= 1000 ? `${val / 1000}k` : String(val)));
      });
      [0.5, 2, 8, 22].forEach((val) => {
        const y = yBw(val);
        svg.append(svgEl('text', { x: w - padR + 6, y: y + 3.5, 'text-anchor': 'start', class: 'mod-evo-axis-lbl mod-evo-lbl-blue' }, `${val}`));
      });

      // Axis headers
      svg.append(svgEl('text', { x: padL, y: 16, class: 'mod-evo-axis-title mod-evo-lbl-green' }, t('峰值算力 TFLOPS (对数)', 'Peak TFLOPS (log)')));
      svg.append(svgEl('text', { x: w - padR, y: 16, 'text-anchor': 'end', class: 'mod-evo-axis-title mod-evo-lbl-blue' }, t('显存带宽 TB/s (对数)', 'Mem BW TB/s (log)')));

      // Active column highlight
      const activeIdx = GENS.findIndex((g) => g.id === state.gen);
      if (activeIdx >= 0) {
        svg.append(svgEl('rect', {
          x: xs[activeIdx] - 24,
          y: padT - 4,
          width: 48,
          height: plotH + 8,
          rx: 8,
          class: 'mod-evo-active-col'
        }));
      }

      // Paths (solid V100->B200, dashed B200->R200 roadmap)
      const flopPts = GENS.map((g, i) => [xs[i], yFlops(g.chart.denseTflops)]);
      const bwPts = GENS.map((g, i) => [xs[i], yBw(g.chart.hbmTbs)]);

      const makePath = (pts) => pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

      svg.append(svgEl('path', { d: makePath(flopPts.slice(0, 5)), class: 'mod-evo-line mod-evo-line-green' }));
      svg.append(svgEl('path', { d: makePath(flopPts.slice(4)), class: 'mod-evo-line mod-evo-line-green mod-evo-line-dash' }));
      svg.append(svgEl('path', { d: makePath(bwPts.slice(0, 5)), class: 'mod-evo-line mod-evo-line-blue' }));
      svg.append(svgEl('path', { d: makePath(bwPts.slice(4)), class: 'mod-evo-line mod-evo-line-blue mod-evo-line-dash' }));

      // Hopper PCIe chasm marker
      const hIdx = 3;
      const pcieY = yBw(2.0);
      const sxmY = yBw(3.35);
      svg.append(svgEl('line', { x1: xs[hIdx] + 12, y1: sxmY, x2: xs[hIdx] + 12, y2: pcieY, class: 'mod-evo-chasm-line' }));
      svg.append(svgEl('circle', { cx: xs[hIdx] + 12, cy: pcieY, r: 3.5, class: 'mod-evo-dot-pcie' }));
      svg.append(svgEl('text', { x: xs[hIdx] + 18, y: pcieY + 3.5, class: 'mod-evo-pcie-lbl' }, 'PCIe'));

      // Data dots & labels
      GENS.forEach((g, i) => {
        const isActive = g.id === state.gen;
        const [fx, fy] = flopPts[i];
        const [bx, by] = bwPts[i];

        const hit = svgEl('g', {
          class: 'mod-evo-hit',
          role: 'button',
          tabindex: '0',
          'aria-label': `${g.arch} (${g.year})`
        });
        hit.append(svgEl('rect', { x: xs[i] - 26, y: padT, width: 52, height: plotH + 28, fill: 'transparent' }));
        hit.append(svgEl('circle', { cx: fx, cy: fy, r: isActive ? 5.5 : 3.8, class: 'mod-evo-dot mod-evo-dot-green' + (g.roadmap ? ' mod-evo-dot-hollow' : '') }));
        hit.append(svgEl('circle', { cx: bx, cy: by, r: isActive ? 5.5 : 3.8, class: 'mod-evo-dot mod-evo-dot-blue' + (g.roadmap ? ' mod-evo-dot-hollow' : '') }));

        if (isActive || i === 0 || i === 4 || i === 5) {
          const fText = g.roadmap ? `${g.chart.precLabel}` : `${g.chart.denseTflops >= 1000 ? (g.chart.denseTflops / 1000).toFixed(1) + 'k' : g.chart.denseTflops}`;
          const bText = g.chart.hbmTbs >= 1 ? `${g.chart.hbmTbs}T` : `${Math.round(g.chart.hbmTbs * 1000)}G`;
          const fAbove = fy <= by;
          const fyLbl = fAbove ? Math.max(padT - 6, fy - 10) : Math.min(padT + plotH - 2, fy + 15);
          const byLbl = fAbove ? Math.min(padT + plotH + 10, by + 16) : Math.max(padT - 6, by - 10);
          const bxOffset = i === 3 ? -8 : 0;
          hit.append(svgEl('text', { x: fx, y: fyLbl, 'text-anchor': 'middle', class: 'mod-evo-val-lbl mod-evo-lbl-green' }, fText));
          hit.append(svgEl('text', { x: bx + bxOffset, y: byLbl, 'text-anchor': 'middle', class: 'mod-evo-val-lbl mod-evo-lbl-blue' }, bText));
        }

        hit.append(svgEl('text', {
          x: xs[i],
          y: h - 22,
          'text-anchor': 'middle',
          class: 'mod-evo-x-lbl' + (isActive ? ' is-active' : '')
        }, g.arch === 'Vera Rubin' ? 'Rubin' : g.arch));
        hit.append(svgEl('text', {
          x: xs[i],
          y: h - 8,
          'text-anchor': 'middle',
          class: 'mod-evo-x-sub'
        }, g.year));

        hit.addEventListener('click', () => onPickGen(g.id));
        hit.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPickGen(g.id);
          }
        });
        svg.append(hit);
      });
    } else {
      // NVLink Scale-Up bar view + PCIe Gen5 reference line
      const maxBw = 3800;
      const yVal = (v) => padT + plotH * (1 - v / maxBw);
      [900, 1800, 3600].forEach((val) => {
        const y = yVal(val);
        svg.append(svgEl('line', { x1: padL, y1: y, x2: w - padR + 24, y2: y, class: 'mod-evo-grid' }));
        svg.append(svgEl('text', { x: padL - 6, y: y + 3.5, 'text-anchor': 'end', class: 'mod-evo-axis-lbl' }, val >= 1000 ? `${(val / 1000).toFixed(1)}T` : `${val}G`));
      });

      svg.append(svgEl('text', { x: padL, y: 16, class: 'mod-evo-axis-title mod-evo-lbl-purple' }, t('单卡双向互联带宽 (GB/s)', 'Per-GPU Bidirectional Fabric (GB/s)')));

      // PCIe Gen5 reference line (128 GB/s) + top-right legend (never overlaps purple bars)
      const pcieY = yVal(128);
      svg.append(svgEl('line', { x1: padL, y1: pcieY, x2: w - 18, y2: pcieY, class: 'mod-evo-pcie-ref' }));
      svg.append(svgEl('text', { x: w - 18, y: 16, 'text-anchor': 'end', class: 'mod-evo-pcie-lbl' }, t('--- PCIe Gen5 128 GB/s 基准线', '--- PCIe Gen5 128 GB/s baseline')));

      GENS.forEach((g, i) => {
        const isActive = g.id === state.gen;
        const barW = 34;
        const bx = xs[i] - barW / 2;
        const topY = yVal(g.chart.nvlinkGbs);
        const bh = Math.max(4, padT + plotH - topY);

        const hit = svgEl('g', {
          class: 'mod-evo-hit',
          role: 'button',
          tabindex: '0',
          'aria-label': `${g.arch} ${g.chart.nvlinkGbs} GB/s`
        });
        hit.append(svgEl('rect', {
          x: bx,
          y: topY,
          width: barW,
          height: bh,
          rx: 5,
          class: 'mod-evo-bar' + (isActive ? ' is-active' : '') + (g.roadmap ? ' is-roadmap' : '')
        }));
        const vLbl = g.chart.nvlinkGbs >= 1000
          ? `${(g.chart.nvlinkGbs / 1000).toFixed(1)}T`
          : `${g.chart.nvlinkGbs}G`;
        hit.append(svgEl('text', {
          x: xs[i],
          y: topY - 6,
          'text-anchor': 'middle',
          class: 'mod-evo-val-lbl mod-evo-lbl-purple'
        }, vLbl + (g.roadmap ? '*' : '')));
        hit.append(svgEl('text', {
          x: xs[i],
          y: h - 22,
          'text-anchor': 'middle',
          class: 'mod-evo-x-lbl' + (isActive ? ' is-active' : '')
        }, g.arch === 'Vera Rubin' ? 'Rubin' : g.arch));
        hit.append(svgEl('text', {
          x: xs[i],
          y: h - 8,
          'text-anchor': 'middle',
          class: 'mod-evo-x-sub'
        }, `${g.chart.domainGpus}×`));

        hit.addEventListener('click', () => onPickGen(g.id));
        hit.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onPickGen(g.id);
          }
        });
        svg.append(hit);
      });
    }

    return svg;
  }

  const GEN_TERMS = {
    volta: ['gpc', 'tpc', 'sm', 'tensor-core', 'hbm', 'nvlink'],
    turing: ['sm', 'tensor-core', 'cuda-core', 'pcie'],
    ampere: ['gpc', 'sm', 'l2', 'tf32', 'bf16', 'mig', 'cp-async', 'sparsity-24'],
    hopper: ['gpc', 'tpc', 'sm', 'fp8', 'tma', 'dsm', 'cluster', 'wgmma'],
    blackwell: ['nv-hbi', 'cowos', 'tmem', 'nvfp4', 'nvl72', 'nvlink-c2c', 'ras'],
    rubin: ['nv-hbi', 'hbm', 'nvlink', 'nvlink-c2c', 'nvfp4']
  };

  function mountOfficialArchSlot(container, gen, ctx) {
    const t = ctx.t;
    const officialFn = ctx.atlas?.ui?.officialFigure;

    // Directly render verified official NVIDIA diagram (zero abstract 2.5D boxes) + clickable MECE term chips.
    if (typeof officialFn === 'function') {
      const fig = officialFn(gen.officialFigId, { showCallouts: false, showSource: true });
      if (fig instanceof Node) {
        const stack = document.createElement('div');
        stack.style.display = 'grid';
        stack.style.gap = '10px';
        stack.append(fig);
        if (ctx.atlas?.ui?.termChips && GEN_TERMS[gen.id]) {
          stack.append(ctx.atlas.ui.termChips(GEN_TERMS[gen.id]));
        }
        container.replaceChildren(stack);
        return;
      }
    }

    // 3. Clean fallback: compact official architecture spec summary + verified NVIDIA official source link (no hand-drawn boxes).
    const ref = gen.officialRef;
    const card = document.createElement('div');
    card.className = 'mod-evo-official-body';
    card.dataset.officialFig = gen.officialFigId;
    card.innerHTML =
      `<dl class="mod-evo-official-dl">` +
        ref.specs.map((row) =>
          `<div class="mod-evo-official-row"><dt>${ctx.esc(t(row.k))}</dt><dd>${ctx.esc(t(row.v))}</dd></div>`
        ).join('') +
      `</dl>` +
      `<div class="mod-evo-official-foot">` +
        `<a class="v2-btn" href="${ctx.esc(ref.url)}" target="_blank" rel="noopener">${ctx.esc(t('官方架构原文 ↗', 'Official NVIDIA Spec ↗'))}</a>` +
        `<span class="mod-evo-fig-slot-id">fig: ${ctx.esc(gen.officialFigId)}</span>` +
      `</div>`;
    container.replaceChildren(card);
  }

  function buildEvolutionModule() {
    let state = {
      gen: 'blackwell',
      form: 'sxm',
      chartMode: 'compute'
    };
    let keyHandler = null;
    let currentRoot = null;
    let currentCtx = null;

    function syncFromParams(params) {
      const g = params?.gen;
      if (g && GEN_MAP.has(g)) state.gen = g;
      const f = params?.form;
      if (f === 'sxm' || f === 'pcie') state.form = f;
    }

    function selectGen(nextGen, pushUrl = true) {
      if (!GEN_MAP.has(nextGen)) return;
      state.gen = nextGen;
      if (pushUrl && currentCtx) {
        currentCtx.setParams({ gen: state.gen, form: state.form });
      }
      render();
    }

    function selectForm(nextForm) {
      if (nextForm !== 'sxm' && nextForm !== 'pcie') return;
      state.form = nextForm;
      if (currentCtx) {
        currentCtx.setParams({ gen: state.gen, form: state.form });
      }
      render();
    }

    function render() {
      if (!currentRoot || !currentCtx) return;
      const ctx = currentCtx;
      const t = ctx.t;
      const ui = ctx.atlas.ui;
      const gen = GEN_MAP.get(state.gen) || GENS[4];
      const formKey = state.form === 'pcie' ? 'pcie' : 'sxm';
      const met = gen.metrics[formKey];

      const wrap = document.createElement('div');
      wrap.className = 'mod-evo';

      // 1. Module Header + primary jump to Architecture Anatomy
      const atlasBtn = document.createElement('button');
      atlasBtn.type = 'button';
      atlasBtn.className = 'v2-btn v2-btn-primary';
      atlasBtn.textContent = t(`在架构解剖中查看 ${gen.arch} ↗`, `Inspect ${gen.arch} Anatomy ↗`);
      atlasBtn.addEventListener('click', () => {
        ctx.openAtlas({ arch: gen.id, layer: 'chip' });
      });

      wrap.append(ui.header({
        title: {
          zh: '六代 GPU 架构演进',
          en: 'Six-Generation GPU Architecture Evolution'
        },
        badge: gen.roadmap
          ? { text: { zh: '官方路线图 / 公布口径', en: 'Official Roadmap / Announced' }, tone: 'purple' }
          : { text: `${gen.arch} · ${gen.sm} · ${gen.year}`, tone: 'green' },
        actions: [atlasBtn]
      }));

      // 2. 6-Gen Interactive Stepper Timeline
      const stepper = document.createElement('div');
      stepper.className = 'mod-evo-stepper';
      stepper.setAttribute('role', 'tablist');
      stepper.setAttribute('aria-label', t('选择 GPU 架构代际（支持左右方向键）', 'Select GPU architecture generation (Left/Right arrow keys supported)'));

      GENS.forEach((g, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mod-evo-step' + (g.roadmap ? ' is-roadmap' : '');
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(g.id === gen.id));
        btn.dataset.gen = g.id;
        btn.innerHTML =
          `<span class="mod-evo-step-top"><span class="mod-evo-step-yr tabular-nums">${ctx.esc(g.year)}</span><span class="mod-evo-step-sm">${ctx.esc(g.sm)}</span></span>` +
          `<span class="mod-evo-step-name">${ctx.esc(g.arch)}</span>` +
          `<span class="mod-evo-step-tag">${ctx.esc(t(g.milestone))}</span>`;
        btn.addEventListener('click', () => selectGen(g.id));
        stepper.append(btn);
        if (idx < GENS.length - 1) {
          const arrow = document.createElement('span');
          arrow.className = 'mod-evo-step-arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '→';
          stepper.append(arrow);
        }
      });
      wrap.append(stepper);

      // 3. KPI Strip for Selected Generation
      const kpiStrip = document.createElement('div');
      kpiStrip.className = 'mod-evo-kpis';
      kpiStrip.append(
        ui.kpi({
          label: { zh: 'Tensor Dense 峰值', en: 'Dense Tensor Peak' },
          value: met.compute,
          sub: met.computeSub,
          tone: 'green'
        }),
        ui.kpi({
          label: { zh: '显存与带宽', en: 'Memory & Bandwidth' },
          value: met.hbm,
          sub: met.hbmSub,
          tone: 'blue'
        }),
        ui.kpi({
          label: { zh: 'Scale-Up 互联', en: 'Scale-Up Fabric' },
          value: met.nvlink,
          sub: met.nvlinkSub,
          tone: 'purple'
        }),
        ui.kpi({
          label: { zh: '算存平衡 / 功耗', en: 'Ridge / Power' },
          value: met.balance,
          sub: met.balanceSub,
          tone: 'orange'
        })
      );
      wrap.append(kpiStrip);

      // 4. Asymmetric Main Stage (Left: 3-Act Narrative + SXM/PCIe Chasm; Right: Trend SVG + Dual-Die Slot)
      const stage = document.createElement('div');
      stage.className = 'mod-evo-stage';

      const leftCol = document.createElement('div');
      leftCol.className = 'mod-evo-main';

      // 4a. Three-Act Narrative: Bottleneck -> Hardware Breakthrough -> Software/Kernel Impact
      const act1 = document.createElement('section');
      act1.className = 'v2-card mod-evo-act mod-evo-act-bottleneck';
      act1.innerHTML =
        `<div class="v2-card-head"><h3>${ctx.esc(t('① 暴露瓶颈', '1. Bottleneck Exposed'))}</h3>` +
        `<span class="v2-badge v2-badge-orange">${ctx.esc(t(gen.bottleneck.title))}</span></div>` +
        `<ul class="mod-evo-list">${gen.bottleneck.points.map((pt) => `<li>${ctx.esc(t(pt))}</li>`).join('')}</ul>`;

      const act2 = document.createElement('section');
      act2.className = 'v2-card mod-evo-act mod-evo-act-breakthrough';
      act2.innerHTML =
        `<div class="v2-card-head"><h3>${ctx.esc(t('② 硬件破局', '2. Silicon Breakthrough'))}</h3>` +
        `<span class="v2-badge v2-badge-green">${ctx.esc(t(gen.flagship))}</span></div>` +
        `<div class="mod-evo-bt-grid">${gen.breakthroughs.map((bt) =>
          `<div class="mod-evo-bt-item">` +
            `<div class="mod-evo-bt-head"><span class="mod-evo-bt-tag">${ctx.esc(bt.tag)}</span><strong>${ctx.esc(t(bt.name))}</strong></div>` +
            `<p>${ctx.esc(t(bt.summary))}</p>` +
          `</div>`
        ).join('')}</div>`;

      const act3 = document.createElement('section');
      act3.className = 'v2-card mod-evo-act mod-evo-act-code';
      act3.innerHTML =
        `<div class="v2-card-head"><h3>${ctx.esc(t('③ 工程与代码落地', '3. Software & Kernel Impact'))}</h3>` +
        `<span class="v2-badge v2-badge-blue">${ctx.esc(gen.impact.codeLang)}</span></div>` +
        `<p class="mod-evo-impact-text">${ctx.esc(t(gen.impact.summary))}</p>` +
        `<pre class="v2-code"><code>${ctx.esc(gen.impact.code)}</code></pre>`;

      leftCol.append(act1, act2, act3);

      // 4b. SXM vs PCIe Interconnect Chasm Bar Card
      const cmp = gen.sxmCompare;
      const maxLink = Math.max(cmp.sxmBw, cmp.pcieBw, 1);
      const sxmPct = Math.max(8, Math.round((cmp.sxmBw / maxLink) * 100));
      const pciePct = Math.max(4, Math.round((cmp.pcieBw / maxLink) * 100));
      const ratioStr = cmp.sxmBw > cmp.pcieBw ? `${(cmp.sxmBw / cmp.pcieBw).toFixed(1)}×` : '1.0×';

      const sxmCard = document.createElement('section');
      sxmCard.className = 'v2-card mod-evo-sxm-card';
      const sxmHead = document.createElement('div');
      sxmHead.className = 'v2-card-head';
      const sxmTitle = document.createElement('h3');
      sxmTitle.textContent = t('形态与互联鸿沟（SXM / 超节点 vs PCIe）', 'Form-Factor & Interconnect Chasm (SXM vs. PCIe)');
      const formPills = ui.pills({
        items: [
          { id: 'sxm', label: { zh: 'SXM / NVLink 形态', en: 'SXM / NVLink' } },
          { id: 'pcie', label: { zh: 'PCIe / 传统主机', en: 'PCIe / Host Bus' } }
        ],
        active: formKey,
        onSelect: selectForm,
        ariaLabel: { zh: '切换 SXM 与 PCIe 形态', en: 'Toggle SXM vs PCIe form factor' }
      });
      sxmHead.append(sxmTitle, formPills);

      const bars = document.createElement('div');
      bars.className = 'mod-evo-chasm-bars';
      bars.innerHTML =
        `<div class="mod-evo-bar-row ${formKey === 'sxm' ? 'is-selected' : ''}">` +
          `<div class="mod-evo-bar-meta"><strong>${ctx.esc(t(cmp.sxmLabel))}</strong><span class="tabular-nums">${cmp.sxmBw >= 1000 ? (cmp.sxmBw / 1000).toFixed(1) + ' TB/s' : cmp.sxmBw + ' GB/s'}</span></div>` +
          `<div class="mod-evo-bar-track"><div class="mod-evo-bar-fill mod-evo-fill-sxm" style="width:${sxmPct}%"></div></div>` +
          `<div class="mod-evo-bar-sub">${ctx.esc(t(cmp.sxmSpec))}</div>` +
        `</div>` +
        `<div class="mod-evo-bar-row ${formKey === 'pcie' ? 'is-selected' : ''}">` +
          `<div class="mod-evo-bar-meta"><strong>${ctx.esc(t(cmp.pcieLabel))}</strong><span class="tabular-nums">${cmp.pcieBw} GB/s · ${ctx.esc(t('差 ' + ratioStr, ratioStr + ' gap'))}</span></div>` +
          `<div class="mod-evo-bar-track"><div class="mod-evo-bar-fill mod-evo-fill-pcie" style="width:${pciePct}%"></div></div>` +
          `<div class="mod-evo-bar-sub">${ctx.esc(t(cmp.pcieSpec))}</div>` +
        `</div>` +
        `<p class="v2-muted">${ctx.esc(t(cmp.note))}</p>`;

      sxmCard.append(sxmHead, bars);
      leftCol.append(sxmCard);

      // Right Column: Trend Chart + Dual-Die Cutaway Slot
      const rightCol = document.createElement('div');
      rightCol.className = 'mod-evo-side';

      const trendCard = document.createElement('section');
      trendCard.className = 'v2-card mod-evo-trend-card';
      const trendHead = document.createElement('div');
      trendHead.className = 'v2-card-head';
      const trendTitle = document.createElement('h3');
      trendTitle.textContent = t('跨代跃迁趋势', 'Cross-Generation Scaling');
      const chartPills = ui.pills({
        items: [
          { id: 'compute', label: { zh: '算力 vs 带宽', en: 'FLOPS vs BW' } },
          { id: 'nvlink', label: { zh: 'NVLink 域', en: 'NVLink Domain' } }
        ],
        active: state.chartMode,
        onSelect: (id) => {
          state.chartMode = id;
          render();
        },
        ariaLabel: { zh: '切换趋势图维度', en: 'Switch trend metric' }
      });
      trendHead.append(trendTitle, chartPills);

      const trendSvg = renderTrendSvg(state, ctx, (id) => selectGen(id));
      const trendNote = document.createElement('p');
      trendNote.className = 'v2-muted';
      trendNote.textContent = state.chartMode === 'compute'
        ? t('Dense 算力从 V100 到 B200 增长 72×（FP16→FP4），HBM 带宽仅增 8.9×；虚线为 Rubin 路线图口径。', 'Dense compute scales 72× from V100 to B200 (FP16→FP4) while HBM BW grows 8.9×; dashed lines mark Rubin roadmap targets.')
        : t('单卡互联从 300 GB/s 跃升至 3.6 TB/s（12×），单域从 8 卡扩至 72 / 144+，远超 PCIe Gen5 128 GB/s。', 'Per-GPU fabric climbs 12× (300 GB/s → 3.6 TB/s) while domain size expands from 8 to 72 / 144+ GPUs, dwarfing PCIe Gen5.');
      trendCard.append(trendHead, trendSvg, trendNote);
      rightCol.append(trendCard);

      // Official Architecture Figure Slot (auto-loads NVAtlas.ui.officialFigure when wired, else clean spec + official link)
      const figCard = document.createElement('section');
      figCard.className = 'v2-card mod-evo-official-card';
      const figHead = document.createElement('div');
      figHead.className = 'v2-card-head';
      const figTitle = document.createElement('h3');
      figTitle.textContent = t(gen.officialRef.title);
      const figBadge = ui.badge(
        gen.roadmap
          ? { zh: '官方路线图', en: 'Official Roadmap' }
          : { zh: `${gen.arch} · ${gen.sm}`, en: `${gen.arch} · ${gen.sm}` },
        gen.roadmap ? 'purple' : 'blue'
      );
      figHead.append(figTitle, figBadge);
      const figSlot = document.createElement('div');
      figSlot.className = 'mod-evo-official-slot';
      mountOfficialArchSlot(figSlot, gen, ctx);
      figCard.append(figHead, figSlot);
      rightCol.append(figCard);

      // Quick Cross-Gen Navigation Footer inside right column
      const curIdx = GENS.findIndex((g) => g.id === gen.id);
      const navRow = document.createElement('div');
      navRow.className = 'mod-evo-nav-row';
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'v2-btn';
      prevBtn.disabled = curIdx <= 0;
      prevBtn.textContent = curIdx > 0 ? `← ${GENS[curIdx - 1].arch}` : t('← 首代', '← First');
      prevBtn.addEventListener('click', () => curIdx > 0 && selectGen(GENS[curIdx - 1].id));

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'v2-btn';
      nextBtn.disabled = curIdx >= GENS.length - 1;
      nextBtn.textContent = curIdx < GENS.length - 1 ? `${GENS[curIdx + 1].arch} →` : t('最新一代 →', 'Latest →');
      nextBtn.addEventListener('click', () => curIdx < GENS.length - 1 && selectGen(GENS[curIdx + 1].id));

      navRow.append(prevBtn, nextBtn);
      rightCol.append(navRow);

      stage.append(leftCol, rightCol);
      wrap.append(stage);

      currentRoot.replaceChildren(wrap);

      // Keep active stepper pill visible on narrow viewports
      const activePill = stepper.querySelector('.mod-evo-step[aria-selected="true"]');
      if (activePill && typeof activePill.scrollIntoView === 'function') {
        activePill.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      }
    }

    return {
      order: 1,
      stub: false,
      label: { zh: '六代演进', en: '6-Gen Evolution' },
      subtitle: {
        zh: 'Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin：暴露瓶颈 → 硬件破局 → 工程落地。',
        en: 'Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin: Bottleneck → Silicon Breakthrough → Code Impact.'
      },
      params: ['gen', 'form'],
      mount(root, ctx) {
        currentRoot = root;
        currentCtx = ctx;
        syncFromParams(ctx.params);
        keyHandler = (e) => {
          if (ctx.atlas.getView() !== 'evolution') return;
          const tag = document.activeElement?.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
          const idx = GENS.findIndex((g) => g.id === state.gen);
          if (e.key === 'ArrowRight' && idx < GENS.length - 1) {
            e.preventDefault();
            selectGen(GENS[idx + 1].id);
          } else if (e.key === 'ArrowLeft' && idx > 0) {
            e.preventDefault();
            selectGen(GENS[idx - 1].id);
          }
        };
        window.addEventListener('keydown', keyHandler);
        render();
      },
      update(root, ctx) {
        currentRoot = root;
        currentCtx = ctx;
        syncFromParams(ctx.params);
        render();
      },
      unmount() {
        if (keyHandler) {
          window.removeEventListener('keydown', keyHandler);
          keyHandler = null;
        }
        currentRoot = null;
        currentCtx = null;
      }
    };
  }

  window.NVAtlas?.registerModule('evolution', buildEvolutionModule());
})();
