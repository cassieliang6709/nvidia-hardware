# NVIDIA-Hardware

交互式 NVIDIA 硬件图鉴。零构建、零第三方依赖，用纯静态 HTML、CSS、JavaScript 与内联 SVG 呈现从 2017 年 DGX-1（V100）到 2026 年 Vera Rubin VR200 NVL72 的 15 款整机与超节点。

## 本地运行

直接用浏览器打开 `index.html`，或在仓库根目录启动本地静态服务：

```bash
python3 -m http.server 8080
```

访问 `http://127.0.0.1:8080` 即可使用。保持 `index.html`、`nvidia.css`、`nvidia.js` 与 `particles.js` 位于同一目录。

## 四层联动视图

| 视图 | 展示内容 |
| --- | --- |
| 整机框架 | Host CPU 与 Device GPU 数量、PCIe / NVLink-C2C 主机互联、机内 Scale-Up 与跨机 Scale-Out 网络、NVL72 机柜 18 计算托盘 + 9 交换托盘拓扑 |
| CPU 与主存 | 区分双路 x86 NUMA（UPI / Infinity Fabric + DDR4/5）、单路工作站 x86（DDR5 + PCIe）、Grace / Vera Arm 一致性平台（LPDDR5X + NVLink-C2C 900 GB/s） |
| GPU 模组 | 12 个 GPU 家族及核验 SKU（含国内合规特供 A800 / H800 / H20 差异），区分单 Die 封装与双 Die 统一逻辑单卡（NV-HBI 10 TB/s 桥接） |
| SM 微架构 | Volta / Turing、Ampere / Ada、Hopper、Blackwell / Ultra、Rubin 五代结构图，支持核内结构、数据通路、存储规格、计算与精度、昇腾对照五种视角 |

## 收录机型（15 款）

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

## 交互功能

- 联动选型与自由混搭：切换整机同步更新 CPU、GPU 与 SM 视图；右侧任意下拉可单独替换组件，重新选整机恢复默认组合。
- 并排对比：顶栏对比机加减按钮支持同时对比 1–3 台整机，每台可单独查看或单卡放大，按 `Esc` 返回。
- 型号对照弹窗：点击顶栏「型号对照」或访问 `#catalog` 打开 15 款机型全表，点击任意一行直接切换当前整机。
- 主题与动效：默认跟随系统浅色 / 深色偏好，支持顶栏一键切换；背景粒子随主题自适应并遵循系统 `prefers-reduced-motion` 设置。

## 数据口径说明

- 本项目为独立技术参考图鉴，年份与配置对应各代典型出货形态。
- Rubin 架构尚未完全公开单 SM 内部 SRAM 精确字节数，界面中未公开细项均标注「延续 Blackwell 架构 / 精确容量待官方白皮书」，不做猜测补全。
