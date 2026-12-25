# NVIDIA-Hardware

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[中文](#中文) | [English](#english)

---

## 中文

交互式 AI 硬件架构图鉴 v2（零构建纯静态 · 中英双语 · **23 张原厂高清架构原图** · **MECE 硬件术语体系** · **软硬计算/程序逻辑直连** · **NVIDIA GPU / Google TPU / 华为昇腾** 三家深度对照）。不依赖 React、Vite 或 Three.js 等任何构建工具与第三方运行时，纯静态 HTML / CSS / JavaScript + 数据图表 SVG，与姐妹仓 [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware) 无缝双向联动。

### 在线体验

- Vercel：`https://nvidia-hardware.vercel.app`（[中文](https://nvidia-hardware.vercel.app/?lang=zh) · [English](https://nvidia-hardware.vercel.app/?lang=en)）
- GitHub Pages：`https://cassieliang6709.github.io/nvidia-hardware/`（[中文](https://cassieliang6709.github.io/nvidia-hardware/?lang=zh) · [English](https://cassieliang6709.github.io/nvidia-hardware/?lang=en)）
- 姐妹站（Google Cloud TPU 图鉴）：[tpu-hardware.vercel.app](https://tpu-hardware.vercel.app/?lang=zh) · [GitHub](https://github.com/cassieliang6709/tpu-hardware)

### 六大 MECE 交互视图（全站零重复，全量 URL 直链分享）

| 视图 | URL 参数 | 核心职责（MECE 单一真源） |
| --- | --- | --- |
| **架构解剖（Anatomy）** | `?layer=chip&arch=blackwell`（默认） | 只用 **23 张原厂高清架构原图**（点击高清 Lightbox，彻底去除抽象手画方块），按 `机柜与系统 → 芯片封装 → 计算核 → 存储与数据通路` 4 层切换 8 大代表架构；每张原图自带 **本图术语速点**（`GPC` / `TPC` / `SM` / `TMEM` / `UB` / `OCS` 等 42+ 术语，3 行 MECE 解释：是什么 / 在哪层 / 代码映射），右侧并排呈现 **计算逻辑（硬件数据流与瓶颈）+ 程序逻辑（CUDA/Triton/PTX/XLA/Ascend C 一对一映射与原语代码锚点）**；顶栏随时打开全局可搜索 **术语表** |
| **六代演进（Evolution）** | `?view=evolution` | 纯时间维度（Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin）：每代以「暴露瓶颈 → 硬件破局 → 工程/代码落地」三幕展开，配原厂架构图、术语速点、SXM vs PCIe 互联鸿沟与跨代算力/带宽实测曲线 |
| **精度与 NVFP4（Precision）** | `?view=precision` | 纯数值格式维度：FP32 / TF32 / BF16 / FP16 / FP8（E4M3/E5M2）/ INT8 / MXFP4 / NVFP4 位宽交互条、Dadda 乘法器面积平方缩放、RTX 4090 vs 5090 硅片差异、MXFP4（32 元素 E8M0）vs NVFP4（16 元素 E4M3 + FP32 + RHT）离群值量化沙盒与 3 张 NVIDIA NVFP4 官方图/动图 |
| **Roofline 经济学（Roofline）** | `?view=roofline` | 全站唯一性能与成本计算沙盒：切换 NVIDIA GPU / Google TPU / 华为昇腾（含 910C A3 单 Die 实测 232–248 TFLOPS Roofline），实时调 Batch / Context / MoE 稀疏度 / 精度，一键「2:4 稀疏真相」、Latency vs Cost/Token 双曲线、最优 Batch `≈ 300×Sparsity` 与 15–20ms HBM 扫盘周期 |
| **集群与 MoE（Scale-Up）** | `?view=scaleup` | 纯多卡互联与并行维度：Hopper 8 卡 → Blackwell NVL72 → Rubin NVL144/576 → TPU 3D Torus Pod → 昇腾 Atlas A3 / CloudMatrix384 官方拓扑图（附按需切出的 TPU OCS 故障绕行交互演示），交互式证明「PP 摊得掉权重显存，摊不掉 KV Cache 显存」公式消元 |
| **三家对照与快检（3-Way & Quiz）** | `?view=compare` | 纯横向对比与自测维度：以「每一层都在让计算压过搬数据」为主线的 6 维度三家深度对照（含昇腾 32B 缓存行伪共享、UB `94 KB×2` 双缓冲、去 `PIPE_ALL` 与 910C 实测口径）、场景选型决策器与 AI Infra 面试 10 题快检（即时判分 + 5 轴雷达图 + 一键跳对应视图复习） |

### 本地运行

直接用浏览器打开 `index.html`（兼容 `file://`），或在仓库根目录启动本地静态服务：

```bash
python3 -m http.server 8080
```

访问 `http://127.0.0.1:8080`（支持 `?lang=zh` / `?lang=en` 及任意模块参数直链分享）。

### 开源协议与官方原图版权说明

- **仓库代码与数据可视化脚本**：采用 [MIT License](./LICENSE)（`Copyright (c) 2026 Cassie Liang`）。
- **官方硬件架构原图（`assets/official/`，共 23 张）**：来源为 NVIDIA Technical Blog / Volta Whitepaper、Google Cloud TPU 官方文档及华为 CloudMatrix384 官方论文（`arXiv:2506.12708`），**仅作非商业技术科普与教育参考引用，版权归各原厂（NVIDIA / Google / Huawei）所有，不包含在 MIT 授权范围内**。逐张原始链接与版权声明见 [ATTRIBUTION.md](./ATTRIBUTION.md)。

---

## English

Interactive AI Hardware Architecture Atlas v2 — zero-build pure static, bilingual ZH / EN, built around **23 curated official vendor architecture diagrams**, a **MECE hardware glossary**, **side-by-side Compute & Program Logic mapping**, and deep comparisons across **NVIDIA GPU, Google Cloud TPU, and Huawei Ascend**. Zero bundlers or runtime frameworks (pure HTML/CSS/JS + data-driven SVG charts), seamlessly linked with the sister repository [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware).

### Live Demo

- Vercel: `https://nvidia-hardware.vercel.app` ([English](https://nvidia-hardware.vercel.app/?lang=en) · [中文](https://nvidia-hardware.vercel.app/?lang=zh))
- GitHub Pages: `https://cassieliang6709.github.io/nvidia-hardware/` ([English](https://cassieliang6709.github.io/nvidia-hardware/?lang=en) · [中文](https://cassieliang6709.github.io/nvidia-hardware/?lang=zh))
- Sister Atlas (Google Cloud TPU): [tpu-hardware.vercel.app](https://tpu-hardware.vercel.app/?lang=en) · [GitHub](https://github.com/cassieliang6709/tpu-hardware)

### Six MECE Interactive Views (Zero Duplication, Full URL Deep Links)

| View | URL Param | Single-Source MECE Scope |
| --- | --- | --- |
| **Anatomy** | `?layer=chip&arch=blackwell` *(default)* | Built exclusively around **23 official high-resolution vendor diagrams** with click-to-zoom Lightbox (zero abstract hand-drawn block diagrams). Switch 4 MECE layers (`System & Rack → Chip & Die → SM & Core → Memory & Dataflow`) across 8 flagship architectures. Every figure pairs clickable **Diagram Term Chips** (`GPC`, `TPC`, `SM`, `TMEM`, `UB`, `OCS`, 42+ terms in 3-line MECE format: What / Layer / In Code) with a side-by-side **Compute Logic + Program Mapping** panel (1-to-1 CUDA/Triton/PTX/XLA/Ascend C mapping + kernel primitive anchors) and a global searchable **Glossary** drawer in the header |
| **6-Gen Evolution** | `?view=evolution` | Pure longitudinal axis (Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin): Bottleneck → Silicon Breakthrough → Code Impact, official diagrams + term chips, SXM vs. PCIe interconnect chasm, and empirical scaling curves |
| **Precision & NVFP4** | `?view=precision` | Pure number-format axis: interactive bit-field visualizer (FP32 to NVFP4), quadratic Dadda multiplier area scaling, RTX 4090 vs. 5090 silicon gap, live MXFP4 (32-elem E8M0) vs. NVFP4 (16-elem E4M3 + FP32 + RHT) outlier sandbox, and 3 official NVIDIA NVFP4 diagrams/animations |
| **Roofline & Econ** | `?view=roofline` | Single performance & cost sandbox across the site: NVIDIA GPU / Google TPU / Huawei Ascend (including single-die measured 232–248 TFLOPS Roofline on Ascend 910C A3), live Batch / Context / MoE Sparsity / Precision controls, 2:4 Sparsity Truth visualizer, Latency vs. Cost/Token curves, Optimal Batch `≈ 300×Sparsity`, and 15–20ms HBM drain cycle |
| **Scale-Up & MoE** | `?view=scaleup` | Pure multi-chip domain & parallelism axis: official topologies for Hopper 8-GPU, Blackwell NVL72, Rubin NVL144/576, TPU 3D Torus Pod (with on-demand interactive OCS fault-bypass demo), and Huawei CloudMatrix384, plus interactive proof that Pipeline Parallelism amortizes weights but cancels out on KV Cache |
| **3-Way & Quiz** | `?view=compare` | Pure horizontal comparison & self-check axis: 6-dimension NVIDIA vs. TPU vs. Ascend comparison unified around *"letting compute outpace data movement"* (real Ascend 32B false sharing, 94 KB×2 UB double buffering, and 910C Roofline measurements), workload selector, and 10-question AI Infra interview rapid check with 5-axis radar & deep-link review jumps |

### Run Locally

Open `index.html` directly in a browser (`file://` supported), or start a local static server from the repository root:

```bash
python3 -m http.server 8080
```

Visit `http://127.0.0.1:8080/?lang=en` (supports `?lang=en|zh` and full module URL deep links).

### License & Official Figure Attribution

- **Repository Source Code & Data Visualization Scripts**: Licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 Cassie Liang`).
- **Official Vendor Architecture Figures (`assets/official/`, 23 files)**: Sourced from NVIDIA Technical Blog / Volta Whitepaper, Google Cloud TPU Docs, and Huawei CloudMatrix384 (`arXiv:2506.12708`), included strictly for **non-commercial educational and technical reference**. All copyrights remain with NVIDIA Corporation, Google LLC, and Huawei Technologies Co., Ltd., and are **excluded from the MIT License**. Full per-file provenance and links are documented in [ATTRIBUTION.md](./ATTRIBUTION.md).
