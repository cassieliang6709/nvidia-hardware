# NVIDIA-Hardware

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[中文](#中文) | [English](#english)

---

## 中文

交互式 AI 硬件图鉴（零构建纯静态 · 中英双语 · NVIDIA GPU / Google TPU / 华为昇腾三家对照）。不依赖任何前端构建工具或第三方运行时，用纯静态 HTML、CSS、JavaScript 与内联 SVG 呈现从 2017 年 DGX-1（V100）到 2026 年 Vera Rubin VR200 NVL72 的 15 款整机与超节点，并与姐妹仓 [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware) 无缝联动。

### 在线体验

- Vercel：`https://nvidia-hardware.vercel.app`（[中文](https://nvidia-hardware.vercel.app/?lang=zh) · [English](https://nvidia-hardware.vercel.app/?lang=en)）
- GitHub Pages：`https://cassieliang6709.github.io/nvidia-hardware/`（[中文](https://cassieliang6709.github.io/nvidia-hardware/?lang=zh) · [English](https://cassieliang6709.github.io/nvidia-hardware/?lang=en)）
- 姐妹站（Google Cloud TPU 图鉴）：[tpu-hardware.vercel.app](https://tpu-hardware.vercel.app/?lang=zh) · [GitHub](https://github.com/cassieliang6709/tpu-hardware)

### 核心特性

- **零构建纯静态**：无打包步骤、无外部运行时依赖，直接双击 `index.html` 或用任意静态文件服务器即可运行。
- **中英双语与直链分享**：顶栏 `EN` / `中文` 一键切换，URL 参数同步记录当前机型、GPU、微架构、视角与放大态（`?lang=&m=&gpu=&core=&topic=&focus=`），刷新或分享链接直达同一画面。
- **三家 AI 硬件架构对照**：SM 微架构视角内置 **NVIDIA GPU ↔ Google TPU** 与 **NVIDIA GPU ↔ 华为昇腾（Ascend）** 结构对照表，并从顶栏与页脚一键直达姐妹站 `tpu-hardware`。
- **精度与显存瓶颈估算**：涵盖 FP32 / BF16 / FP8 / NVFP4 硬件电路差异与 7B–671B 模型显存、Ridge Point 和理论 Decode 吞吐估算。

### 本地运行

直接用浏览器打开 `index.html`，或在仓库根目录启动本地静态服务：

```bash
python3 -m http.server 8080
```

访问 `http://127.0.0.1:8080`（可附带 `?lang=zh` 或 `?lang=en` 指定初始语言）。保持 `index.html`、`nvidia.css`、`nvidia.js`、`glossary.js` 与 `particles.js` 位于同一目录。

### 四层联动视图

| 视图 | 展示内容 |
| --- | --- |
| 整机框架 | Host CPU 与 Device GPU 数量、PCIe / NVLink-C2C 主机互联、机内 Scale-Up 与跨机 Scale-Out 网络、NVL72 机柜 18 计算托盘 + 9 交换托盘拓扑 |
| CPU 与主存 | 区分双路 x86 NUMA（UPI / Infinity Fabric + DDR4/5）、单路工作站 x86（DDR5 + PCIe）、Grace / Vera Arm 一致性平台（LPDDR5X + NVLink-C2C 900 GB/s） |
| GPU 模组 | 12 个 GPU 家族 18 款核验 SKU（含国内合规特供 A800 / H800 / H20 差异及各精度稠密 TFLOPS / TDP），区分单 Die 封装与双 Die 统一逻辑单卡（NV-HBI 10 TB/s 桥接） |
| SM 微架构 | Volta / Turing、Ampere / Ada、Hopper、Blackwell / Ultra、Rubin 五代结构图，支持核内结构、数据通路、存储规格、计算单元、精度与 NVFP4（含显存与瓶颈估算条）、昇腾对照、TPU 对照七种视角 |

### 收录机型（15 款）

| 整机 / 超节点 | 年份 | 主机 CPU | 设备 GPU | SM 架构 | 机内互联（Scale-Up） |
| --- | --- | --- | --- | --- | --- |
| RTX 4090 / 5090 工作站 | 2022–2025 | x86 桌面 / 工作站 CPU × 1 | RTX × 1–4 | Ampere / Ada、Blackwell | 无 NVLink · PCIe 4/5 |
| 边缘推理服务器（T4 / L4） | 2018–2023 | Intel Xeon × 2 | Edge × 8 | Volta / Turing、Ampere / Ada | 无 NVLink · PCIe 3/4 |
| HGX / OVX L40S | 2023 | Intel Xeon / AMD EPYC × 2 | L40S × 8 | Ampere / Ada | 无 NVLink · PCIe 4 |
| DGX-1（V100） | 2017 | Intel Xeon × 2 | V100 × 8 | Volta / Turing | NVLink 2 混合立方体（300 GB/s） |
| DGX-2（V100） | 2018 | Intel Xeon × 2 | V100 × 16 | Volta / Turing | 12 颗 NVSwitch 全互联（300 GB/s） |
| DGX A100 | 2020 | AMD EPYC × 2 | A100 × 8 | Ampere / Ada | NVLink 3 + NVSwitch（600 GB/s） |
| HGX A800 | 2022 | Intel Xeon / AMD EPYC × 2 | A800 × 8 | Ampere / Ada | NVLink 3 限速（400 GB/s） |
| DGX H100 | 2023 | Intel Xeon × 2 | H100 × 8 | Hopper | NVLink 4 + NVSwitch（900 GB/s） |
| HGX H800 / H20 | 2023–2024 | Intel Xeon × 2 | H20/H800 × 8 | Hopper | H800 400 GB/s · H20 保留 900 GB/s |
| GH200 Grace Hopper | 2023 | Grace CPU (Arm) × 1 | H100 × 1 | Hopper | NVLink-C2C 900 GB/s 一致性直连 |
| DGX H200 | 2024 | Intel Xeon × 2 | H200 × 8 | Hopper | NVLink 4 + NVSwitch（900 GB/s） |
| DGX B200 | 2025 | Intel Xeon × 2 | B200 × 8 | Blackwell / Ultra | NVLink 5 + NVSwitch（1.8 TB/s） |
| GB200 NVL72 | 2025 | Grace CPU (Arm) × 36 | B200 × 72 | Blackwell / Ultra | NVLink 5 域 130 TB/s（72 卡） |
| GB300 NVL72 | 2025–2026 | Grace CPU (Arm) × 36 | B300 × 72 | Blackwell / Ultra | NVLink 5 域 130 TB/s · 20 TB HBM3e |
| Vera Rubin VR200 NVL72 | 2026 | Vera CPU (Arm) × 36 | R200 × 72 | Rubin | NVLink 6 域 260 TB/s（72 卡） |

### 交互功能

- **联动选型与自由混搭**：切换整机同步更新 CPU、GPU 与 SM 视图；右侧任意下拉可单独替换组件，重新选整机恢复默认组合。
- **并排对比**：顶栏对比机加减按钮支持同时对比 1–3 台整机，每台可单独查看或单卡放大，按 `Esc` 返回。
- **型号对照弹窗**：点击顶栏「型号对照」或访问 `#catalog` 打开 15 款机型全表，点击任意一行直接切换当前整机。
- **主题与动效**：默认跟随系统浅色 / 深色偏好，支持顶栏一键切换；背景粒子随主题自适应并遵循系统 `prefers-reduced-motion` 设置。

### 数据口径与协议

- 本项目为独立开源技术参考图鉴，年份与配置对应各代典型出货形态。
- Rubin 架构尚未完全公开单 SM 内部 SRAM 精确字节数，界面中未公开细项均标注「延续 Blackwell 架构 / 精确容量待官方白皮书」，不做猜测补全。
- 开源协议：[MIT License](./LICENSE)。

---

## English

Interactive AI Hardware Atlas — zero-build pure static, bilingual ZH / EN, with side-by-side **NVIDIA GPU ↔ Google TPU ↔ Huawei Ascend** architecture mappings. Built with pure HTML, CSS, JavaScript, and inline SVG covering 15 NVIDIA systems and supernodes from DGX-1 (V100, 2017) to Vera Rubin VR200 NVL72 (2026), seamlessly linked with the sister repository [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware).

### Live Demo

- Vercel: `https://nvidia-hardware.vercel.app` ([English](https://nvidia-hardware.vercel.app/?lang=en) · [中文](https://nvidia-hardware.vercel.app/?lang=zh))
- GitHub Pages: `https://cassieliang6709.github.io/nvidia-hardware/` ([English](https://cassieliang6709.github.io/nvidia-hardware/?lang=en) · [中文](https://cassieliang6709.github.io/nvidia-hardware/?lang=zh))
- Sister Atlas (Google Cloud TPU): [tpu-hardware.vercel.app](https://tpu-hardware.vercel.app/?lang=en) · [GitHub](https://github.com/cassieliang6709/tpu-hardware)

### Highlights

- **Zero-Build Pure Static**: No bundlers, no runtime dependencies — open `index.html` directly or serve with any static HTTP server.
- **Bilingual (ZH / EN) & Deep Links**: Instant top-bar toggle with `localStorage` persistence and URL state sync (`?lang=&m=&gpu=&core=&topic=&focus=`) for exact shareable views.
- **Three-Way AI Hardware Comparison**: Built-in **NVIDIA GPU ↔ Google TPU** and **NVIDIA GPU ↔ Huawei Ascend** microarchitecture mappings, plus one-click navigation to the sister [`tpu-hardware`](https://github.com/cassieliang6709/tpu-hardware) atlas.
- **Precision & Bottleneck Estimator**: Interactive 7B–671B model weight, Ridge Point, and theoretical decode throughput calculator alongside FP32 / BF16 / FP8 / NVFP4 hardware comparisons.

### Run Locally

Open `index.html` directly in a browser, or start a local static server from the repository root:

```bash
python3 -m http.server 8080
```

Visit `http://127.0.0.1:8080/?lang=en` (supports `?lang=en` or `?lang=zh`). Keep `index.html`, `nvidia.css`, `nvidia.js`, `glossary.js`, and `particles.js` in the same directory.

### Four-Layer Linked Views

| Layer | Coverage |
| --- | --- |
| System | Host CPU & Device GPU counts, PCIe / NVLink-C2C host links, Scale-Up and Scale-Out fabrics, and NVL72 rack topology (18 Compute Trays + 9 NVLink Switch Trays) |
| CPU & Memory | Dual-socket x86 NUMA (UPI / Infinity Fabric + DDR4/5), single-socket x86 workstations (DDR5 + PCIe), and Grace / Vera Arm coherent platforms (LPDDR5X + 900 GB/s NVLink-C2C) |
| GPU Module | 12 GPU families and 18 verified SKUs (including export-compliant A800 / H800 / H20 differences, dense BF16/FP8/FP4 TFLOPS & TDP), contrasting single-die packages with dual-die unified logical GPUs bridged via 10 TB/s NV-HBI |
| SM Arch | Five SM generations (Volta / Turing, Ampere / Ada, Hopper, Blackwell / Ultra, Rubin) with seven views: Block Diagram, Data Paths, Memory Specs, Compute Units, Precision & NVFP4 (with live Memory & Bottleneck Estimator), NVIDIA ↔ Ascend, and NVIDIA ↔ TPU |

### Cataloged Systems (15)

| System / Supernode | Year | Host CPU | Device GPU | SM Arch | Scale-Up Interconnect |
| --- | --- | --- | --- | --- | --- |
| RTX 4090 / 5090 Workstation | 2022–2025 | x86 Desktop / Workstation CPU × 1 | RTX × 1–4 | Ampere / Ada, Blackwell / Ultra | No NVLink · PCIe 4/5 |
| Edge Inference Server (T4 / L4) | 2018–2023 | Intel Xeon × 2 | Edge × 8 | Volta / Turing, Ampere / Ada | No NVLink · PCIe 3/4 |
| HGX / OVX L40S | 2023 | Intel Xeon / AMD EPYC × 2 | L40S × 8 | Ampere / Ada | No NVLink · PCIe 4 |
| DGX-1 (V100) | 2017 | Intel Xeon × 2 | V100 × 8 | Volta / Turing | NVLink 2 Hybrid Cube-Mesh (300 GB/s) |
| DGX-2 (V100) | 2018 | Intel Xeon × 2 | V100 × 16 | Volta / Turing | 12× NVSwitch Full Mesh (300 GB/s) |
| DGX A100 | 2020 | AMD EPYC × 2 | A100 × 8 | Ampere / Ada | NVLink 3 + NVSwitch (600 GB/s) |
| HGX A800 | 2022 | Intel Xeon / AMD EPYC × 2 | A800 × 8 | Ampere / Ada | NVLink 3 Capped (400 GB/s) |
| DGX H100 | 2023 | Intel Xeon × 2 | H100 × 8 | Hopper | NVLink 4 + NVSwitch (900 GB/s) |
| HGX H800 / H20 | 2023–2024 | Intel Xeon × 2 | H20/H800 × 8 | Hopper | H800 400 GB/s · H20 Full 900 GB/s |
| GH200 Grace Hopper | 2023 | Grace CPU (Arm) × 1 | H100 × 1 | Hopper | NVLink-C2C 900 GB/s Coherent |
| DGX H200 | 2024 | Intel Xeon × 2 | H200 × 8 | Hopper | NVLink 4 + NVSwitch (900 GB/s) |
| DGX B200 | 2025 | Intel Xeon × 2 | B200 × 8 | Blackwell / Ultra | NVLink 5 + NVSwitch (1.8 TB/s) |
| GB200 NVL72 | 2025 | Grace CPU (Arm) × 36 | B200 × 72 | Blackwell / Ultra | NVLink 5 Domain 130 TB/s (72 GPUs) |
| GB300 NVL72 | 2025–2026 | Grace CPU (Arm) × 36 | B300 × 72 | Blackwell / Ultra | NVLink 5 Domain 130 TB/s · 20 TB HBM3e |
| Vera Rubin VR200 NVL72 | 2026 | Vera CPU (Arm) × 36 | R200 × 72 | Rubin | NVLink 6 Domain 260 TB/s (72 GPUs) |

### Interactive Features

- **Linked Selection & Mix-and-Match**: Choosing a system updates CPU, GPU, and SM views together; individual dropdowns can be freely mixed and matched.
- **Side-by-Side Comparison**: Compare 1–3 systems simultaneously, isolate a single row, or expand any plate full-width (`Esc` to return).
- **Catalog Modal**: Click **Catalog** or visit `#catalog` for the full 15-system comparison table; click any row to switch the active system.
- **Theme & Ambient Particles**: Follows system light/dark preference with one-click toggle; background particles adapt to theme and respect `prefers-reduced-motion`.

### Specification Notes & License

- Independent open-source technical reference atlas; years and specifications reflect representative shipping configurations.
- Unannounced per-SM on-chip SRAM byte capacities for Rubin are explicitly marked as pending the official architecture whitepaper rather than estimated.
- Licensed under the [MIT License](./LICENSE).
