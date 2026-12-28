# NVIDIA-Hardware

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

[中文](#中文) | [English](#english)

## 中文

跟着 1 个 token 穿过 NVIDIA GPU。8 步讲完一次矩阵乘：HBM → L2 → 共享内存 → 寄存器 → Tensor Core → 写回 → Roofline → 真实芯片。画面里是能手算的 4×4 矩阵，下面对照 H100、B200、Rubin 的真实规格。

在线：[nvidia-hardware.vercel.app](https://nvidia-hardware.vercel.app/?lang=zh)。TPU 版：[tpu-hardware](https://tpu-hardware.vercel.app/?lang=zh)。

### 能做什么

- 点任意一个数，看它的算式，以及取数和计算各花多少周期。
- 在 Decode 和 Prefill 之间切换，看瓶颈从内存换成算力。
- 切换 H100 / B200 / Rubin，带宽、拐点和代码里的指令一起变。
- 点 PyTorch、Triton 或 CUDA 的一行，跳到执行它的硬件；反过来也行。
- 键盘 ← → 翻步。链接会记住当前画面：`?lang=zh&scene=prefill&chip=b200&step=7`。

### 本地运行

纯静态，没有依赖和构建步骤。

```bash
python3 -m http.server 8080   # 打开 http://127.0.0.1:8080
node scripts/check.mjs        # 检查算式、双语和代码映射
```

设计、数学模型和数据来源见 [DESIGN_V3.md](./DESIGN_V3.md)。旧版图鉴在 `archive/v2-atlas` 分支和 git 历史里。

## English

Follow one token through an NVIDIA GPU. Eight steps cover one matrix multiply: HBM → L2 → shared memory → registers → Tensor Core → write back → roofline → real chips. The picture uses 4×4 matrices you can check by hand, with real H100, B200 and Rubin specs underneath.

Live: [nvidia-hardware.vercel.app](https://nvidia-hardware.vercel.app/?lang=en). TPU version: [tpu-hardware](https://tpu-hardware.vercel.app/?lang=en).

### What you can do

- Click any number to see its arithmetic and how many cycles fetching and computing take.
- Switch between Decode and Prefill and watch the limit move from memory to compute.
- Switch between H100, B200 and Rubin. Bandwidth, the roofline knee and the instructions in the code follow.
- Click a line of PyTorch, Triton or CUDA to jump to the unit that runs it, or the other way round.
- Use ← → to move between steps. The URL keeps the view: `?lang=en&scene=prefill&chip=b200&step=7`.

### Run locally

Static files only. No dependencies, no build.

```bash
python3 -m http.server 8080   # open http://127.0.0.1:8080
node scripts/check.mjs        # checks the math, both languages and the code mapping
```

[DESIGN_V3.md](./DESIGN_V3.md) covers the design, the math model and the sources. Earlier versions are in the `archive/v2-atlas` branch and the git history.

## License

[MIT](./LICENSE)
