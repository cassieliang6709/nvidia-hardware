# NVIDIA-Hardware

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[中文](#中文) | [English](#english)

---

## 中文

交互式 AI 硬件架构图鉴 v2（零构建纯静态 · 中英双语 · **23 张原厂高清架构原图** · **NVIDIA GPU / Google TPU / 华为昇腾** 三家深度对照）。不依赖 React、Vite 或 Three.js 等任何构建工具与第三方运行时，纯静态 HTML / CSS / JavaScript + 内联 SVG，与姐妹仓 [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware) 无缝双向联动。

### 在线体验

- Vercel：`https://nvidia-hardware.vercel.app`（[中文](https://nvidia-hardware.vercel.app/?lang=zh) · [English](https://nvidia-hardware.vercel.app/?lang=en)）
- GitHub Pages：`https://cassieliang6709.github.io/nvidia-hardware/`（[中文](https://cassieliang6709.github.io/nvidia-hardware/?lang=zh) · [English](https://cassieliang6709.github.io/nvidia-hardware/?lang=en)）
- 姐妹站（Google Cloud TPU 图鉴）：[tpu-hardware.vercel.app](https://tpu-hardware.vercel.app/?lang=zh) · [GitHub](https://github.com/cassieliang6709/tpu-hardware)

### 六大交互模块（顶层 `#mode-bar` 一键切换，全量 URL 直链分享）

| 模块视图 | URL 参数 | 核心内容与交互 |
| --- | --- | --- |
| **硬件图鉴（经典 4 层）** | `?view=atlas`（默认） | 从 2017 DGX-1（V100）到 2026 Vera Rubin VR200 NVL72 共 15 款整机 / 18 款核验 SKU，4 层联动（整机框架 · CPU 与主存 · GPU 模组 · SM 微架构），支持 1–3 台并排对比与每卡「官方原图」高清 Lightbox |
| **六代演进（模块 A）** | `?view=evolution` | Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin：「暴露瓶颈 → 硬件破局 → 工程/代码落地」叙事、SXM vs PCIe 互联差距、纵向算力/带宽曲线、Blackwell/Rubin 2.5D 双 Die + 官方原图切换 |
| **精度与 FP4（模块 B）** | `?view=precision` | FP32 / TF32 / BF16 / FP16 / FP8（E4M3/E5M2）/ INT8 / MXFP4 / NVFP4 位宽交互条、Dadda 乘法器面积平方缩放、RTX 4090 vs 5090 硅片差异、MXFP4（32 元素 E8M0）vs NVFP4（16 元素 E4M3 + FP32 + RHT）离群值实时量化沙盒与 3 张 NVIDIA NVFP4 官方图/动图 |
| **推理经济学（模块 C）** | `?view=roofline` | 切换 NVIDIA GPU / Google TPU / 华为昇腾（含 910C A3 单 Die 实测 232–248 TFLOPS Roofline），调 Batch Size / Context / MoE 稀疏度 / 精度，实时绘 Roofline、一键「2:4 稀疏真相」点积动画、Latency vs Cost/Token 双曲线、最优 Batch `≈ 300×Sparsity` 与 15–20ms HBM 火车周期 |
| **Scale-Up 与 MoE（模块 D）** | `?view=scaleup` | Hopper 8 卡 → Blackwell NVL72 → Rubin NVL576 → TPU 3D Torus Pod → 昇腾 Atlas A3 / CloudMatrix384；交互式证明「PP 摊得掉权重显存，摊不掉 KV Cache 显存」公式消元；内嵌 3 张轻量 2.5D 等轴测图（双 Die / NVL72 机柜 / TPU 3D Torus + OCS 故障绕行）与原厂高清架构图一键切换 |
| **三家对照与自检（模块 E）** | `?view=compare` | 以「每一层都在让计算压过搬数据」为主线的 6 维度三家深度对照（含昇腾 32B 缓存行伪共享、UB `94 KB×2` 双缓冲、去 `PIPE_ALL` 与 910C 实测口径）、场景选型决策器、AI Infra 面试 10 题快检（即时判分 + 一键跳对应模块复习） |

### 本地运行

直接用浏览器打开 `index.html`（兼容 `file://`），或在仓库根目录启动本地静态服务：

```bash
python3 -m http.server 8080
```

访问 `http://127.0.0.1:8080`（支持 `?lang=zh` / `?lang=en` 及任意模块参数直链分享）。

### 开源协议与官方原图版权说明

- **仓库代码与自研交互图**：采用 [MIT License](./LICENSE)（`Copyright (c) 2026 Cassie Liang`）。
- **官方硬件架构原图（`assets/official/`，共 23 张）**：来源为 NVIDIA Technical Blog / Volta Whitepaper、Google Cloud TPU 官方文档及华为 CloudMatrix384 官方论文（`arXiv:2506.12708`），**仅作非商业技术科普与教育参考引用，版权归各原厂（NVIDIA / Google / Huawei）所有，不包含在 MIT 授权范围内**。逐张原始链接与版权声明见 [ATTRIBUTION.md](./ATTRIBUTION.md)。

---

## English

Interactive AI Hardware Architecture Atlas v2 — zero-build pure static, bilingual ZH / EN, featuring **23 curated official vendor architecture diagrams** and deep side-by-side comparisons across **NVIDIA GPU, Google Cloud TPU, and Huawei Ascend**. Zero bundlers, zero React/Vite/Three.js dependencies — built with pure HTML, CSS, JavaScript, and inline SVG, seamlessly linked with the sister repository [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware).

### Live Demo

- Vercel: `https://nvidia-hardware.vercel.app` ([English](https://nvidia-hardware.vercel.app/?lang=en) · [中文](https://nvidia-hardware.vercel.app/?lang=zh))
- GitHub Pages: `https://cassieliang6709.github.io/nvidia-hardware/` ([English](https://cassieliang6709.github.io/nvidia-hardware/?lang=en) · [中文](https://cassieliang6709.github.io/nvidia-hardware/?lang=zh))
- Sister Atlas (Google Cloud TPU): [tpu-hardware.vercel.app](https://tpu-hardware.vercel.app/?lang=en) · [GitHub](https://github.com/cassieliang6709/tpu-hardware)

### Six Interactive Views (`#mode-bar` Switcher + Full URL Deep Links)

| View | URL Param | Highlights & Interactivity |
| --- | --- | --- |
| **Hardware Atlas (Classic 4-Layer)** | `?view=atlas` *(default)* | 15 systems & 18 verified SKUs from DGX-1 (V100, 2017) to Vera Rubin VR200 NVL72 (2026) across System, CPU & Memory, GPU Module, and SM Microarchitecture, with 1–3 side-by-side comparison and one-click Official Diagram Lightbox |
| **6-Gen Evolution (Module A)** | `?view=evolution` | Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin: Bottleneck → Silicon Breakthrough → Engineering Code, SXM vs. PCIe interconnect gap, longitudinal compute/bandwidth scaling chart, and official diagrams + 2.5D Dual-Die cutaway |
| **Precision & FP4 (Module B)** | `?view=precision` | Interactive bit-field visualizer (FP32 to NVFP4), quadratic Dadda multiplier area scaling, RTX 4090 vs. 5090 silicon gap, live MXFP4 (32-elem E8M0) vs. NVFP4 (16-elem E4M3 + FP32 + RHT) outlier sandbox, and 3 official NVIDIA NVFP4 diagrams/animations |
| **Roofline & Economics (Module C)** | `?view=roofline` | Switch across NVIDIA GPU / Google TPU / Huawei Ascend (with single-die measured 232–248 TFLOPS Roofline on Ascend 910C A3), adjust Batch Size / Context / MoE Sparsity / Precision, one-click 2:4 Sparsity Truth dot-product visualizer, Latency vs. Cost/Token dual curves, Optimal Batch `≈ 300×Sparsity`, and 15–20ms HBM drain cycle |
| **Scale-Up & MoE (Module D)** | `?view=scaleup` | Hopper 8-GPU → Blackwell NVL72 → Rubin NVL576 → TPU 3D Torus Pod → Huawei Atlas A3 / CloudMatrix384; interactive proof that Pipeline Parallelism amortizes weights but not KV Cache; 3 lightweight 2.5D isometric SVGs (Dual-Die, NVL72 Rack, TPU 3D Torus + OCS Fault Bypass) paired with official vendor diagrams |
| **3-Way Compare & Quiz (Module E)** | `?view=compare` | 6-dimension NVIDIA vs. TPU vs. Ascend comparison unified around *"letting compute outpace data movement"* (including real Ascend 32B cache-line false sharing, 94 KB×2 UB double-buffering, and 910C Roofline measurements), workload selector, and 10-question AI Infra interview rapid check with deep-link review jumps |

### Run Locally

Open `index.html` directly in a browser (`file://` supported), or start a local static server from the repository root:

```bash
python3 -m http.server 8080
```

Visit `http://127.0.0.1:8080/?lang=en` (supports `?lang=en|zh` and full module URL deep links).

### License & Official Figure Attribution

- **Repository Source Code & Original Interactive Graphics**: Licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 Cassie Liang`).
- **Official Vendor Architecture Figures (`assets/official/`, 23 files)**: Sourced from NVIDIA Technical Blog / Volta Whitepaper, Google Cloud TPU Docs, and Huawei CloudMatrix384 (`arXiv:2506.12708`), included strictly for **non-commercial educational and technical reference**. All copyrights remain with NVIDIA Corporation, Google LLC, and Huawei Technologies Co., Ltd., and are **excluded from the MIT License**. Full per-file provenance and links are documented in [ATTRIBUTION.md](./ATTRIBUTION.md).
