# `nvidia-hardware` v3 — Design Document (Neon GPU Debugger)

## 1. Core Redesign Thesis: From Hardware Encyclopedia to Interactive GPU Debugger

Version 2 of `nvidia-hardware` was an impressive 4-layer hardware reference atlas, yet for newcomers trying to understand **why LLM Decode is slow** or **what TMA, Shared Memory, TMEM, FP8/NVFP4, and 2:4 Sparsity actually do**, an encyclopedia cockpit presents too many parallel dimensions at once.

Inspired directly by Cassie's [`tensor-scope`](https://github.com/cassieliang6709/tensor-scope), **v3 (`GPU Scope`)** replaces parallel dashboards with a single calm, linear, debugger-style mental model:

> **Follow 1 Decode Token (a hand-checkable 4×4 matmul) inside an NVIDIA GPU — from off-chip HBM all the way through L2 Cache, Shared Memory / TMA, Register File / TMEM, Tensor Core, Accumulate & Writeback, Roofline Bottleneck Reveal, and Real Flagship Scale (H100 / B200 / Rubin).**

---

## 2. TensorScope-Inspired Design Principles Applied

| Principle from `tensor-scope` | Implementation in `nvidia-hardware` v3 (`GPU Scope`) |
| --- | --- |
| **Radical Visual Calm** | Clean `#ffffff` canvas, `#f8f9fa` chrome bars, crisp `#dadce0` hairline dividers, high-contrast serif prose (`ask` / `gist` / `think`) paired with tabular monospace numbers and restrained semantic accents. |
| **80%+ Viewport Focus on Active Step** | Slim 40px top bar with only the 3 essential controls (`Decode / Prefill`, `H100 / B200 / Rubin`, `中 / EN`). Full Specs, GPU·TPU·Ascend comparison, and Glossary live behind progressive-disclosure drawer buttons. |
| **Fixed 4-Part Cognitive Scaffolding (`story.js`)** | Every single one of the 8 steps contains: **`ask`** (plain-language bottleneck question), **`gist`** (1-sentence intuition), **`look`** (concrete visual pointer that interactively pulses the target element on hover/click), and **`think` / collapsible `answer`** (sharp systems reflection collapsed by default). |
| **Hand-Computable Micro-Numbers** | Uses small-integer 4×4 matrices (`x = [2, -1, 3, 1]` and a specially crafted `W` where every column has 2 large and 2 small entries for clean 2:4 Sparsity pruning). Clicking any output cell `Y[r,c]` expands exact dot-product arithmetic in 2 seconds. |
| **Bidirectional Code ↔ Hardware Sync** | Right-hand kernel pane (`Triton` + `CUDA / PTX` toggle) stays live-synced with the center SVG datapath: clicking any code line jumps to its hardware stage, and hovering/clicking hardware blocks highlights the exact executing kernel lines. |
| **Guided Spotlight Tour (`tour.js`)** | First-visit 6-step polygon-cutout spotlight tour (`localStorage`-persisted, keyboard accessible via `Esc`/`←`/`→`/`Tab`, bilingual ZH/EN, replayable anytime via `引导 / Tour`). |

---

## 3. Dual-Track Anchoring: Micro-Toy × Real Flagship Scale

### A. Continuous 4×4 Data & 2:4 Sparsity Model (`data.js`)
- **Prefill (`M=4`)** uses `X` (`4×4` tokens); **Decode (`B=1`)** uses `x` (`1×4`, identical to row 3 of `X`) so toggling `Decode ↔ Prefill` keeps the active token's numbers continuous while visually revealing **4× weight reuse**.
- **Visceral Cycle Comparison**: Clicking any cell in `Y` pairs exact dot-product math with a proportional bar contrasting **HBM weight fetch (~340–420 cycles)** against **Tensor Core MMA (1 cycle dense / 0.5 cycle 2:4 sparse)** — making the >99% idle-compute Memory Wall unmistakable in 5 seconds.
- **2:4 Structured Sparsity**: Toggling `2:4 Sparse` on Step 5 visibly strikes through the 2 lowest-magnitude weights in every 4-element column, shows the 2-bit index mask compressing 4 weights → 2 non-zeros, and explains why throughput doubles on the exact same physical multipliers.

### B. Verified Flagship Anchors & Honest Rubin Disclosures (`H100` / `B200` / `Rubin`)
Every step pairs its micro-canvas with a scannable 3-chip anchor strip (`H100` | `B200` | `Rubin`):
- **H100 SXM5 (Hopper, 2023)**: 1 Die, 132 SMs, 80 GB HBM3 @ 3.35 TB/s, 50 MB L2, 256 KB L1/SMEM (≤228 KB SMEM) + TMA, 256 KB RF (no TMEM), 989 BF16 / 1,979 FP8 dense TFLOPS (no native FP4), 900 GB/s NVLink 4.
- **B200 SXM / GB200 (Blackwell, 2025)**: Dual-Die (10 TB/s NV-HBI), 148 SMs, 192 GB HBM3e @ ~8.0 TB/s, Unified Large L2, 256 KB RF + **256 KB dedicated TMEM**, 2,250 BF16 / 4,500 FP8 / 9,000 NVFP4 dense TFLOPS, 1.8 TB/s NVLink 5 (NVL72 130 TB/s domain).
- **Rubin R200 / VR200 (2026, NVIDIA official disclosures)**: Dual-Die, 224 SMs, 288 GB HBM4 @ ~22 TB/s, 3.6 TB/s NVLink 6 (VR200 NVL72 260 TB/s domain), 50 PFLOPS sparse NVFP4 (~25 PF dense equiv.). Unannounced per-SM on-chip SRAM byte capacities are explicitly marked as **pending the official whitepaper** rather than guessed.

### C. Interactive Log-Log Roofline & 70B Scale Calculator
- **Step 7 (Roofline)**: Dynamically computes `AI = 2·M·K·N / ((K·N + M·K + M·N)·bytes)` and `Ridge Point = Peak TFLOPS / HBM BW` for a real `8192×8192` LLM layer. A live Batch/Token slider (`M = 1 → 2048`) lets learners physically watch the dot climb the Memory Bandwidth slope and saturate the Compute Roof.
- **Step 8 (Real Scale)**: Maps our single 4×4 tile up to a **70B LLM** (`BF16 ~140 GB` / `FP8 ~70 GB` / `NVFP4 ~39 GB`), contrasting single-GPU OOM limits and theoretical `tokens/s = HBM_BW / Weight_Bytes` across H100, B200, and Rubin.

---

## 4. Zero-Build Pure Static File Structure

Zero npm dependencies, zero bundlers, zero external CDN dependencies (runs offline or on any static host / Vercel):

- `index.html` — Semantic 3-column workbench shell, header controls, footer step bar, and reference `<dialog>` drawer.
- `style.css` — TensorScope-inspired typography, serene palette, responsive breakpoints (`1440px`, `1024px`, `390px` mobile), matrix cells, and spotlight tour styling.
- `data.js` — Verified chip specs, 4×4 toy math engine, 2:4 sparsity masks, cycle & Roofline formulas, full GPU catalog, GPU/TPU/Ascend comparison matrix, and searchable bilingual glossary.
- `story.js` — All 8 continuous storyline steps with bilingual (`zh` / `en`) `ask`, `gist`, `look`, `think`, `answer`, and per-step flagship anchors.
- `code.js` — Compact `Triton / PyTorch` and `CUDA / PTX` kernels with zero-dependency syntax highlighting and step/hardware mapping.
- `diagrams.js` — Inline SVG interactive datapath strip, 8 step-specific hardware SVGs, clickable matrix workbench, cycle comparison bars, and Log-Log Roofline chart.
- `tour.js` — 6-step guided spotlight tour with `clip-path` polygon cutout, focus trap, and `localStorage` persistence.
- `app.js` — Central state machine, bidirectional code ↔ hardware sync, `look` highlight pulses, keyboard navigation (`←` `→`), and reference drawers.
