# GPU Scope · `nvidia-hardware` v3

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

**Interactive NVIDIA GPU Debugger** — zero-build pure static, bilingual `中文 / EN`, inspired by [`tensor-scope`](https://github.com/cassieliang6709/tensor-scope).

Follow **1 Decode Token (a hand-checkable 4×4 matrix multiply)** step by step inside an NVIDIA GPU:

> **HBM → L2 Cache → Shared Memory (SMEM / TMA) → Register File / TMEM → Tensor Core (MMA / FP8–NVFP4 / 2:4 Sparsity) → Accumulate & Writeback → Roofline Bottleneck Reveal → Real Chip Scale (H100 / B200 / Rubin).**

## Key Features

- **Single 8-Step Continuous Storyline**: Every step follows the exact same 4×4 weight matrix and token vector, scaffolded with TensorScope's 4-part structure (`ask`, `gist`, interactive `look` highlight, and collapsible `think` / `answer`).
- **Clickable Micro-Numbers + Visceral Cycle Gap**: Click any output cell in `Y` to expand exact dot-product arithmetic alongside a proportional **HBM Fetch (~400 cycles) vs. Tensor Core MMA (~1 cycle)** comparison bar.
- **Live Scenario & Flagship Toggles**: Switch `Decode (B=1)` ↔ `Prefill (M=4)` and `H100` / `B200` / `Rubin` at any step to watch weight reuse, TMEM availability, Roofline Ridge Points, and 70B LLM decode ceilings update live.
- **Bidirectional Code ↔ Hardware Sync**: Switch between **Triton / PyTorch** and **CUDA / PTX** kernels; clicking code lines jumps to the matching hardware stage, and clicking/hovering hardware blocks highlights executing lines.
- **Guided Spotlight Tour & Progressive Disclosure**: First-visit 6-step spotlight tour (`localStorage` persisted), plus top-bar reference drawers for **Full GPU Specs**, **NVIDIA GPU vs. Google TPU vs. Huawei Ascend**, and a searchable **Bilingual Glossary**.

## Run Locally

Pure static HTML / CSS / JS + inline SVG — no build step or dependencies required:

```bash
python3 -m http.server 8080
```

Open `http://127.0.0.1:8080` (supports `?lang=zh` or `?lang=en`, and `?tour=1` to replay the spotlight tour).

See [`DESIGN_V3.md`](./DESIGN_V3.md) for the full architecture and specification notes.

## License

[MIT License](./LICENSE)
