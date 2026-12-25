# NVIDIA-Hardware v2 Architecture & Parallel Implementation Blueprint

> **Status**: Gate 1 Shell Implemented on `feat/v2-shell` (ready for W1–W4 zero-conflict parallel execution)
> **Target Repo**: `cassieliang6709/nvidia-hardware` (Sister Atlas: `cassieliang6709/tpu-hardware`)
> **Hard Constraints**: Zero-build, zero third-party runtime dependencies, pure static HTML / CSS / JS + inline SVG (strictly no React, Vite, Webpack, Three.js, or external CDN libraries).

---

## 1. Existing Codebase Audit (Baseline after Phase 0 PR `#1`)

| File | Lines | Current Responsibility |
| --- | ---: | --- |
| `index.html` | 192 | Single-page shell: theme/lang anti-FOUC inline script, `<header>`, mobile `<nav>`, `<main>` with 1–3 `.machine` 4-plate grids, `#picker` listbox, `#catalog` dialog, `<template id="diagram">` & `<template id="zoom">`, `<footer>` |
| `nvidia.css` | 911 | Light/dark CSS variables (`:root` + `meta[name="color-scheme"]`), 4 plate color tokens (`system`/`cpu`/`gpu`/`core`), 3-column desktop fork-tree grid (`>=740px`), container queries, 375px mobile toolbar & sticky nav |
| `nvidia.js` | 4,275 | Monolithic IIFE containing: bilingual `UI` dictionary (~500 lines), 15 `products`, 12 GPU `families` (18 SKUs with `memGb`/`bwTbs`/`bf16`/`fp8`/`fp4`/`tdp`), 5 `coreSpecs`, `precisionFormats`, `nvfp4HardwareDiff`, `tpuMapping`, `ascendMapping`, `buildEstimator()`, SVG renderers for all 4 plates (full + compact grid), shared accessible `#picker`, side-by-side comparison (`1–3` machines), particle dissolve/gather reveal, URL state sync (`?lang=&m=&gpu=&core=&topic=&focus=`) |
| `glossary.js` | 383 | `window.NV_GLOSSARY` regex-matched plain-language ZH/EN term explanations rendered per plate |
| `particles.js` | 368 | Ambient background starfield canvas (`#particles`), theme-aware, `prefers-reduced-motion` compliant |
| `LICENSE` | 21 | MIT License (`Copyright (c) 2026 Cassie Liang`) |

**Key Observations Driving v2 Architecture**:
1. `nvidia.js` is already 4,275 lines in a single IIFE — adding 5 interactive modules + 3 isometric SVGs directly into `nvidia.js` will create merge conflicts across parallel workers and violate maintainability.
2. `index.html` currently loads scripts with `<script defer>` so users can both double-click `index.html` (`file://`) and serve via `python3 -m http.server` / Vercel / GitHub Pages. Native ES Modules (`<script type="module">`) fail under `file://` due to browser CORS rules. Therefore, v2 uses **ordered `<script defer>` files registering onto a single `window.NVAtlas` namespace**, preserving 100% `file://` + static-server compatibility while giving each module complete file isolation.
3. Existing `products`, `families`, and `coreSpecs` in `nvidia.js` already hold verified specs for 15 systems and 18 GPUs; extracting/exposing a read-only hardware dataset (`window.NVAtlas.data.hardware`) lets Modules A, B, C, D, and E share a single source of truth without duplicating SKU specs.

---

## 2. Navigation, Information Architecture & URL Deep-Link Contract

### 2.1 Top-Level View Switcher (Non-Crowded Upgrade)

Keep `<header>` clean (brand + title + sister `TPU 图鉴 ↗` pill + global controls: Compare [atlas-only], Catalog, `EN/中文`, Theme, Particles, Fullscreen). Insert one slim **Module Mode Strip** (`<nav id="mode-bar" role="tablist">`) directly beneath `<header>`:

| `view` Param | ZH Label | EN Label | Content & Layout |
| --- | --- | --- | --- |
| `atlas` *(default)* | 硬件图鉴 | Hardware Atlas | Existing 4-layer linked atlas (System / CPU / GPU / SM) + 1–3 side-by-side compare |
| `evolution` | 六代演进 | 6-Gen Evolution | **Module A**: Volta → Rubin timeline, bottleneck→breakthrough→code cards, trend chart, 2.5D Dual-Die cutaway |
| `precision` | 精度与 FP4 | Precision & FP4 | **Module B**: Interactive bit-field bar (FP32→NVFP4), silicon area scaling, MXFP4 vs NVFP4 outlier sandbox |
| `roofline` | 推理经济学 | Roofline & Econ | **Module C**: 3-vendor Roofline + 2:4 sparsity truth toggle + Latency/Cost curves + 15–20ms HBM train |
| `scaleup` | Scale-Up 与 MoE | Scale-Up & MoE | **Module D**: NVL72 / NVL576 / TPU Pod / Atlas A3 domains + EP/PP KV cancellation simulator + 2.5D Rack & Torus SVGs |
| `compare` | 三家对照与自检 | 3-Way & Quiz | **Module E**: NVIDIA vs TPU vs Ascend 6-dim matrix + Workload Selector + 10-Question Interview Rapid Check |

**Layout & Responsive Discipline (`DESIGN.md` & `ui-first-pass` Compliant)**:
- **Desktop (`1985px` & `1440px`)**:
  - When `view=atlas`: `body[data-view="atlas"]` keeps the exact current 100dvh 3-column fork-tree viewport with zero vertical scrolling.
  - When `view !== atlas`: `body[data-view="module"]` switches `<main>` to a centered scrollable canvas (`max-width: 1440px`, wide desktop `1680px` at `>=1600px`), hides `.compare-control` (not applicable to single-module sandboxes), and renders `#module-root` cleanly.
  - Contextual cross-jumps: Existing SM plate topics (`precision`, `ascend`, `tpu`) show a compact one-line action button (`在独立沙盒中深度交互 ↗` / `Open Interactive Lab ↗`) linking directly to `?view=precision`, `?view=compare`, or `?view=roofline` with the currently selected GPU SKU pre-populated.
- **Mobile (`375px`)**:
  - `#mode-bar` uses horizontal pill scroll (`display: flex; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none`) with right-edge gradient mask so no pill text is hard-clipped; active pill uses `var(--nv-green)` high-contrast fill.
  - The existing 4-plate sticky sub-nav (`#atlas-nav`) is shown **only** when `view=atlas`.
  - All module grids collapse cleanly to 1 column (`minmax(0, 1fr)`) with `overflow-x: clip` and zero horizontal page scroll (`scrollWidth <= innerWidth`).
- **Strict Bilingual Purity**: Every module reads `ctx.lang` (`'zh' | 'en'`) and `ctx.t({ zh, en })`. English views contain zero Chinese characters (except the language button `中文`); Chinese views contain zero untranslated UI chrome.

### 2.2 Full URL Deep-Link State Schema

All state syncs via `history.replaceState` without breaking any v1 links:

| Param | Scope | Values / Example | Default |
| --- | --- | --- | --- |
| `lang` | Global | `zh` \| `en` | `localStorage` → `zh` |
| `view` | Global | `atlas` \| `evolution` \| `precision` \| `roofline` \| `scaleup` \| `compare` | `atlas` |
| `m`, `gpu`, `core`, `topic`, `focus` | `atlas` | Existing v1 params (100% preserved) | `12`, `B200-0`, `blackwell`, `diagram`, none |
| `gen`, `form` | Module A | `gen=volta\|turing\|ampere\|hopper\|blackwell\|rubin`, `form=sxm\|pcie` | `blackwell`, `sxm` |
| `fmt`, `outlier`, `cmp` | Module B | `fmt=fp32\|tf32\|bf16\|fp16\|fp8e4m3\|fp8e5m2\|int8\|mxfp4\|nvfp4`, `outlier=1..20`, `cmp=nvfp4` | `nvfp4`, `12`, `nvfp4` |
| `vendor`, `chip`, `bs`, `ctx`, `moe`, `prec`, `sparse` | Module C | `vendor=nv\|tpu\|ascend`, `chip=h100-sxm`, `bs=64`, `ctx=8192`, `moe=8`, `prec=bf16\|fp8\|fp4`, `sparse=0\|1` | `nv`, `h100-sxm`, `64`, `8192`, `1`, `bf16`, `0` |
| `dom`, `ep`, `pp`, `b`, `seq`, `tot` | Module D | `dom=nvl72\|hgx8\|nvl576\|tpupod\|atlasa3`, `ep=72`, `pp=2`, `b=256`, `seq=32768`, `tot=671` | `nvl72`, `72`, `2`, `256`, `32768`, `671` |
| `tab`, `dim`, `wl`, `q` | Module E | `tab=matrix\|selector\|quiz`, `dim=all\|compute\|mem\|pitfalls\|interconnect\|stack`, `wl=decode`, `q=1..10` | `matrix`, `all`, `decode`, `1` |

**Sister-Repo Seamless Linking (`tpu-hardware`)**:
- Header & footer `TPU 图鉴 ↗` / `TPU Atlas ↗` links dynamically propagate `?lang=<currentLang>`.
- In Module C (`vendor=tpu`), Module D (`dom=tpupod`), and Module E (TPU column), contextual deep links open `https://tpu-hardware.vercel.app/?lang=<lang>&m=<podIdx>&focus=<plate>` matching the exact TPU generation (`v5p`, `v6e`, `v7`).

---

## 3. Modular File Split & Parallel Worker Architecture (Exact Gate 1 Layout)

### 3.1 Implemented Repository File Tree (`feat/v2-shell`)

```text
nvidia-hardware/
├── index.html                  # Pre-wired shell + #mode-bar + #module-root + ordered <script defer> (W0 only)
├── nvidia.css                  # Classic 4-layer atlas styles & light/dark CSS tokens (W0 only)
├── nvidia.js                   # Classic 4-layer atlas + NVAtlas._bindClassicAtlas bridge (W0 only)
├── glossary.js                 # Existing diagram glossary
├── particles.js                # Existing ambient starfield
├── LICENSE                     # MIT License
├── README.md                   # Bilingual README
├── docs/
│   └── v2-architecture-plan.md # Single source of truth for W1–W4 contracts
├── core/                       # Shared runtime & 2.5D SVG math (W0 only — W1–W4 DO NOT EDIT)
│   ├── atlas-shell.js          # window.NVAtlas registry, view router, URL state, i18n, UI helpers
│   └── iso-math.js             # window.NVIso (aliased to NVAtlas.iso) 2.5D SVG projection primitives
├── styles/
│   ├── v2-shell.css            # #mode-bar, #module-root, shared .v2-* & .iso-* classes (W0 only)
│   ├── mod-ab.css              # W1 exclusive styles (Modules A + B)
│   ├── mod-c.css               # W2 exclusive styles (Module C)
│   ├── mod-d.css               # W3 exclusive styles (Module D + 2.5D SVGs)
│   └── mod-e.css               # W4 exclusive styles (Module E)
└── modules/                    # Self-contained zero-build modules (each embeds its own data)
    ├── iso-diagrams.js         # W3 exclusive: registers 3 2.5D isometric SVGs
    ├── evolution.js            # W1 exclusive: Module A (registers 'evolution')
    ├── precision.js            # W1 exclusive: Module B (registers 'precision')
    ├── roofline.js             # W2 exclusive: Module C (registers 'roofline')
    ├── scaleup.js              # W3 exclusive: Module D (registers 'scaleup')
    └── compare3way.js          # W4 exclusive: Module E (registers 'compare')
```

### 3.2 Exact `window.NVAtlas` & `window.NVIso` Runtime Contracts

```js
// ==================== window.NVAtlas (core/atlas-shell.js) ====================
window.NVAtlas = {
  version: '2.0.0',
  iso: window.NVIso,                // Alias to window.NVIso
  data: { hardware: { products, families, coreSpecs } }, // Shared read-only specs from nvidia.js

  // Module & Diagram Registration
  registerModule(id, def),          // def: { order, label: {zh,en}, subtitle?: {zh,en}, params?: string[], mount(root, ctx), update?(root, ctx), render?(root, ctx), unmount?(root) }
  registerDiagram(id, renderFn),    // id: 'iso-dual-die' | 'iso-nvl72-rack' | 'iso-tpu-torus'; renderFn(container, opts) -> SVGElement
  renderDiagram(id, container, opts),

  // Bilingual & Theme State (two-way synced with nvidia.js header controls)
  getLang(),                        // -> 'zh' | 'en'
  setLang(lang, { persist, syncUrl }),
  onLangChange(cb),                 // cb(lang) -> unsubscribe()
  t(zhOrObj, en?),                  // accepts t('中文', 'EN') OR t({ zh: '中文', en: 'EN' })
  getTheme(),                       // -> 'light' | 'dark'
  onThemeChange(cb),                // cb(theme) -> unsubscribe()

  // Navigation & URL Deep-Link State
  getView(),                        // -> 'atlas' | 'evolution' | 'precision' | 'roofline' | 'scaleup' | 'compare'
  setView(viewId, patchParams, opts),
  navigate(viewId, patchParams, opts),
  getParams(),                      // -> { [key]: string }
  setParams(patch, { replace }),    // null/undefined/'' deletes key
  shareUrl(extraPatch),             // -> full canonical deep-link URL
  copyShareUrl(btnEl, extraPatch),  // -> Promise<{ url, copied }>
  sisterUrl(opts),                  // -> 'https://tpu-hardware.vercel.app/?lang=...&m=...&focus=...'
  openAtlas({ m, gpu, core, topic, focus }),

  // Formatting & Lightweight UI Builders (matching nvidia.css tokens)
  esc(str),
  fmt: { num(v, digits), bw(tbs), flops(tflops), mem(gb), ms(val) },
  ui: {
    badge(text, tone),              // tone: 'green'|'blue'|'purple'|'orange'|'neutral'
    shareButton(extraPatch),
    header({ title, subtitle, badge, actions }),
    card({ title, badge, body, tone, className }),
    kpi({ label, value, sub, tone }),
    pills({ items, active, onSelect, ariaLabel }),
    slider({ id, label, min, max, step, value, formatValue, onInput }),
    formula(textOrHtml, caption)
  }
};

// ==================== window.NVIso / NVAtlas.iso (core/iso-math.js) ====================
window.NVIso = {
  SVG_NS, COS30, SIN30,
  svgEl(tag, attrs, children),
  createCanvas(width, height, ariaLabel),
  isoPoint(x, y, z, origin),        // origin: { ox, oy, scale, ratio } -> { x, y }
  isoPalette(tone),                 // -> { top, left, right, stroke, ink } (light/dark reactive)
  isoBox({ x, y, z, dx, dy, dz, origin, tone, palette, strokeWidth, id, className, dataset, interactive, ariaLabel, title, opacity }),
  isoSlab({ ...isoBoxOpts, gridStep }),
  isoStack({ x, y, z, dx, dy, layers, layerHeight, gap, origin, tone, strokeWidth, ...groupOpts }),
  isoPolyline(points3D, { origin, tone, stroke, strokeWidth, dashed, animated, opacity, className }),
  isoArrow(from3D, to3D, { origin, tone, stroke, strokeWidth, headSize, both, dashed, animated, className }),
  isoLabel(point3D, text, { origin, dx, dy, anchor, size, weight, tone, leader, subText, className })
};
```

### 3.3 Exact Zero-Conflict Parallel Ownership Matrix (W1 / W2 / W3 / W4)

| Worker | Scope | Exclusively Owned Files (100% Disjoint) | Forbidden Files (Zero Touch) |
| --- | --- | --- | --- |
| **W0 (Gate 1 · Done)** | Shell, router, `NVAtlas`, `NVIso`, stubs | `index.html`, `nvidia.js`, `core/atlas-shell.js`, `core/iso-math.js`, `styles/v2-shell.css`, `docs/v2-architecture-plan.md` | — |
| **W1** | Module A (6-Gen Evolution) + Module B (Precision & NVFP4/MXFP4) | `modules/evolution.js`, `modules/precision.js`, `styles/mod-ab.css` | `index.html`, `nvidia.*`, `core/*`, `styles/v2-shell.css`, other workers' files |
| **W2** | Module C (3-Vendor Roofline + 2:4 Sparsity + Economics) | `modules/roofline.js`, `styles/mod-c.css` | `index.html`, `nvidia.*`, `core/*`, `styles/v2-shell.css`, other workers' files |
| **W3** | Module D (Scale-Up × MoE) + 3 Lightweight 2.5D Isometric SVGs | `modules/scaleup.js`, `modules/iso-diagrams.js`, `styles/mod-d.css` | `index.html`, `nvidia.*`, `core/*`, `styles/v2-shell.css`, other workers' files |
| **W4** | Module E (3-Way Compare + Selector + 10-Q Quiz) | `modules/compare3way.js`, `styles/mod-e.css` | `index.html`, `nvidia.*`, `core/*`, `styles/v2-shell.css`, other workers' files |

> **SVG Dependency Decoupling**: W1 (`modules/evolution.js`) calls `ctx.atlas.renderDiagram('iso-dual-die', el, opts)`. Until W3 merges `modules/iso-diagrams.js`, `NVAtlas.renderDiagram()` renders a clean bilingual stub box; once W3 merges, the real interactive 2.5D Dual-Die cutaway activates automatically with zero code edits in W1.

---

## 4. Detailed Specifications for the 5 Bilingual Interactive Modules

### Module A｜六代架构演进叙事（Volta → Turing → Ampere → Hopper → Blackwell → Vera Rubin）

**Narrative Spine**: Every generation answers one concrete question: **「上一代暴露了什么瓶颈 → 这一代用什么硬件破局 → 工程/代码层怎么落地」** (`Bottleneck → Hardware Breakthrough → Code & Infra Impact`).

**Data Contract (`data/evolution.js`)**:
```js
// Each of the 6 generations in EVOLUTION_GENS:
{
  id: 'volta' | 'turing' | 'ampere' | 'hopper' | 'blackwell' | 'rubin',
  year: '2017',
  flagship: { zh, en },
  tagline: { zh, en },
  metrics: {
    denseTflops: { label, value },  // Always Dense (non-sparse), e.g., V100 125 FP16, A100 312 BF16, H100 989 BF16 / 1979 FP8, B200 4500 FP8 / 9000 FP4
    hbmBwTbs: 0.90,
    nvlinkGbs: 300,
    tdpW: 300,
    ridgeBf16: 139                  // FLOP/Byte
  },
  bottleneck: { title: {zh,en}, points: [{zh,en}] },
  breakthroughs: [{ id, name: {zh,en}, summary: {zh,en}, tag }],
  codeSnippet: { lang: 'python' | 'bash', caption: {zh,en}, code: '...' },
  sxmVsPcie: { sxm: {zh,en}, pcie: {zh,en}, gapNote: {zh,en} }, // Highlighted on A100 / H100 / B200
  atlasLink: { m, gpu, core }       // Deep-link back into 4-layer Hardware Atlas
}
```

**Mandatory Technical Coverage Across the 6 Generations**:
1. **Volta (2017 · V100)**:
   - *Bottleneck*: CUDA Core scalar FMA spends ~7/8 of silicon area on register-file muxing rather than math; FP32 training hits throughput wall.
   - *Breakthrough*: 1st-Gen Tensor Core `4×4×4` MMA (`D = A×B + C`, 64 FMA/cycle, FP16 input + FP32 accumulate), Independent Thread Scheduling, unified L1/SMEM (128 KB).
   - *Code*: PyTorch AMP (`torch.cuda.amp.autocast` + `GradScaler`), tensor dims padded to multiples of 8.
2. **Turing (2018 · T4)**:
   - *Bottleneck*: Deployment inference is latency/watt-sensitive and does not need FP16 everywhere; V100 lacks integer Tensor Core paths.
   - *Breakthrough*: 2nd-Gen Tensor Core INT8 / INT4 acceleration, **T4 70W** low-profile inference form factor (PCIe 3, 16 GB GDDR6, 320 GB/s), RT Core.
   - *Code*: TensorRT INT8 calibration pipeline (`trtexec --onnx=... --int8 --calib=...`).
3. **Ampere (2020 · A100)**:
   - *Bottleneck*: GPT-3 (175B) exposes FP16 overflow/underflow pain and low single-GPU multi-tenant utilization.
   - *Breakthrough*: **TF32** (zero-code acceleration: FP32 8-bit exponent + FP16 10-bit mantissa), native **BF16**, **MIG** (physical isolation into up to **7 independent GPU instances** with dedicated SM/L2/HBM slices), `cp.async` bypassing RF to SMEM, 2:4 structured sparsity, NVLink 3 (600 GB/s).
   - *Code*: `torch.autocast('cuda', dtype=torch.bfloat16)` + `nvidia-smi mig -lgip && sudo nvidia-smi mig -cgi 9,9 -C`.
4. **Hopper (2022–2023 · H100 / H200 / GH200)**:
   - *Bottleneck*: Trillion-scale LLMs starve on BF16 compute, address-generation overhead during tile loads, and cross-GPU collective latency.
   - *Breakthrough*: **FP8 (`E4M3` forward / `E5M2` backward)** + **Transformer Engine** (automatic per-layer FP8/BF16 scaling), **TMA** (hardware multidimensional async tensor load/store), **Thread Block Cluster** & cross-SM **Distributed SMEM**, WGMMA (4-warp async), NVLink 4 (900 GB/s).
   - *SXM vs PCIe Interconnect Gap Callout*: Interactive toggle comparing H100 SXM5 (132 SM, 3.35 TB/s HBM3, 900 GB/s NVSwitch 8-GPU full mesh, 700W) vs H100 PCIe (114 SM, 2.0 TB/s HBM2e, 2-GPU NVLink bridge only, 350W).
   - *Code*: `te.Linear` + `with te.fp8_autocast(enabled=True):` + `nvidia-smi topo -m`.
5. **Blackwell / Ultra (2024–2026 · B200 / GB200 / GB300 NVL72)**:
   - *Bottleneck*: Single-die reticle limit (~800 mm²) caps monolithic transistor scaling; 8-GPU Hopper domains (640 GB) cannot hold multi-trillion MoE weights + KV Cache.
   - *Breakthrough*: **Dual-Die CoWoS-L packaging** unified via **10 TB/s NV-HBI** (embeds 2.5D SVG #1), 5th-Gen Tensor Core (`tcgen05` 2-CTA MMA + native **NVFP4**), **256 KB TMEM** per SM relieving RF spills, **GB200 NVLink-C2C** (900 GB/s Arm-GPU coherent unified memory), **NVL72** rack-scale domain (130 TB/s, 18 compute + 9 switch trays), B300 288 GB HBM3e + boosted SFU `EX2` for Softmax.
   - *Code*: `sglang --quantization fp4 --ep-size 72` / Blackwell CUTLASS `sm_100`.
6. **Vera Rubin (2026 · R200 / VR200 NVL72)**:
   - *Bottleneck*: Agentic reasoning & long-context decode demand higher HBM bandwidth and wider Scale-Up domains.
   - *Breakthrough*: 6th-Gen Tensor Core (NVFP4/FP8), **HBM4 (~22 TB/s)** cutting full-HBM drain time to ~13–15 ms, **NVLink 6 (3.6 TB/s/GPU, 260 TB/s per NVL72)**, Vera Arm CPU, roadmap toward NVL576. *(Unannounced per-SM SRAM byte counts strictly marked TBD pending official whitepaper.)*

**Interactive UI**:
- Horizontal 6-generation stepper bar (`Volta → Turing → Ampere → Hopper → Blackwell → Rubin`) with keyboard `←/→` support.
- Split main stage: left = 3-column `Bottleneck / Breakthrough / Engineering Code` card + SXM-vs-PCIe toggle; right = **Longitudinal Scaling SVG** (log-scale dual series showing Dense TFLOPS rising 72×–110× vs HBM BW rising ~9×–24× across V100→R200, visually proving "each generation gets hungrier") + 2.5D Dual-Die cutaway preview on Blackwell/Rubin.

---

### Module B｜全精度格式位宽交互条 + NVFP4 vs MXFP4 块级浮点拆解

**Core Concept**: Make visible *why* halving bit width cuts multiplier silicon area quadratically ($\text{Area} \propto \text{bitwidth}^2$, Dadda multiplier = $p \times q$ full adders) while requiring block-level scaling to survive LLM activation/weight outliers.

**Data Contract (`data/precision.js`)**:
- 9 formats with exact bit layout arrays (`sign`, `exp`, `mantissa`, `scaleBits`, `blockSize`, `tensorScale`):
  1. `FP32`: `1S + 8E + 23M` (32b, 4.0 B/param, rel area `16×` vs BF16, dynamic range `~1e-38..3.4e38`)
  2. `TF32`: `1S + 8E + 10M` (19b compute / 32b storage, Ampere+, zero-code FP32 Tensor Core acceleration)
  3. `BF16`: `1S + 8E + 7M` (16b, 2.0 B/param, same exponent range as FP32 → default LLM training format)
  4. `FP16`: `1S + 5E + 10M` (16b, 2.0 B/param, max `65504` → needs `GradScaler` loss scaling)
  5. `FP8 E4M3`: `1S + 4E + 3M` (8b, 1.0 B/param, max `448`, higher precision → Forward weights & activations)
  6. `FP8 E5M2`: `1S + 5E + 2M` (8b, 1.0 B/param, max `57344`, wider range → Backward gradients)
  7. `INT8`: `8b signed` (`-128..127`, 256 linear levels, vulnerable to outliers)
  8. `MXFP4` (OCP Open Standard): `1S + 2E + 1M` (`E2M1`, 16 discrete values `±0, ±0.5, ±1, ±1.5, ±2, ±3, ±4, ±6`) + **1 `E8M0` scale (pure power-of-2 $2^k$) per 32 elements** (`4.25` eff bits/param)
  9. `NVFP4` (NVIDIA Blackwell): `E2M1` + **1 `E4M3` FP8 scale (with 3-bit mantissa) per 16 elements** + **1 `FP32` global tensor scale** (`4.5` eff bits/param)

**Interactive Components**:
1. **Bit-Width Interactive Bar**: Color-coded clickable bit cells (Sign = gray, Exponent = blue, Mantissa = orange, Block Scale = green). Clicking any format highlights its bit strip, shows exact range/precision/relative Dadda multiplier area, and highlights which GPU generations support it natively (including the **RTX 4090 Ada vs RTX 5090 / B200 Blackwell** silicon callout: why 4090 only saves VRAM via software dequantization while 5090/Blackwell doubles compute with fused block-scale ports).
2. **NVFP4 vs MXFP4 Live Outlier Sandbox**:
   - Deterministic 32-element sample weight/activation vector with an interactive **Outlier Magnitude Slider (`1×` to `24×`)** injected at index `#3`.
   - Live client-side JS quantizer computes and renders side-by-side:
     - **MXFP4 (1 block × 32 elements, `E8M0` power-of-2 scale)**: shows the single block scale snapping up to the next power of 2 (`2^k`), crushing small values across all 32 elements to `0` (highlighted in red) + live **Relative RMSE / SNR**.
     - **NVFP4 (2 blocks × 16 elements, `E4M3` mantissa scale + `FP32` tensor scale)**: shows Block 0 absorbing the outlier tightly via non-power-of-2 `E4M3` scaling while Block 1 (elements 16–31) remains completely uncontaminated + markedly lower **Relative RMSE**, illustrating why NVFP4 makes **LLM pretraining (Weights / Activations / Gradients)** viable.

---

### Module C｜交互式 Roofline + 推理经济学沙盒

**Core Concept**: Unify Stanford CS336 / Roofline Model, 2:4 Sparsity reality check, and Reiner Pope's Inference Economics into one real-time interactive sandbox across **NVIDIA GPU / Google TPU / Huawei Ascend**.

**Verified Chip Profiles (`data/roofline.js`)**:

| Vendor | Chip | HBM Cap (GB) | HBM BW (TB/s) | BF16 Dense (TFLOPS) | FP8 Dense (TFLOPS) | FP4 Dense (TFLOPS) | 2:4 Sparse? | HBM Drain Time (`Cap/BW`) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | :---: | ---: |
| NVIDIA | A100 SXM4 80G | 80 | 2.04 | 312 | — | — | Yes (2×) | 39.2 ms |
| NVIDIA | H100 SXM5 80G | 80 | 3.35 | 989.5 | 1,979 | — | Yes (2×) | 23.9 ms |
| NVIDIA | H20 SXM5 96G | 96 | 4.00 | 148 | 296 | — | Yes (2×) | 24.0 ms |
| NVIDIA | H200 SXM 141G | 141 | 4.80 | 989.5 | 1,979 | — | Yes (2×) | 29.4 ms |
| NVIDIA | B200 SXM 192G | 192 | 8.00 | 2,250 | 4,500 | 9,000 | Yes (2×) | 24.0 ms |
| NVIDIA | B300 / GB300 288G | 288 | 8.00 | 2,250 | 4,500 | 14,000 | Yes (2×) | 36.0 ms |
| NVIDIA | Rubin R200 (est) | 288 | 22.00 | — *(TBD)* | — *(TBD)* | — *(TBD)* | — | 13.1 ms |
| NVIDIA | RTX 4090 / 5090 | 24 / 32 | 1.01 / 1.79 | 165 / 209.5 | 330 / 838 | — / 1,676 | Yes | 23.8 / 17.9 ms |
| Google | TPU v5p | 95 | 2.76 | 459 | 459 *(BW only)* | — | No | 34.4 ms |
| Google | TPU v6e Trillium | 32 | 1.64 | 918 | 918 *(BW only)* | — | No | 19.5 ms |
| Google | TPU v7 Ironwood | 192 | 7.38 | 2,307 | 4,614 | — | No | 26.0 ms |
| Huawei | Ascend 910B2 64G | 64 | 1.60 | 354 | 708 *(INT8)* | — | No | 40.0 ms |
| Huawei | Ascend 910C A3 (1 Die, measured) | 64 | 1.60 *(~1.27 eff vec)* | **240** *(measured 232–248)* | — | — | No | 40.0 ms |

*(Note: 910C A3 explicitly displays the measurement provenance badge: `实测单 Die BF16 GEMM 232–248 TFLOPS，非 270–390 估算值` / `Measured single-die BF16 GEMM 232–248 TFLOPS`.)*

**Exact Math Engine (Pure JS, <1ms per slider tick)**:
1. **Roofline Curve**:
   $$\text{Attainable}(AI) = \min(\text{Peak}_{\text{eff}},\; \text{BW} \times AI), \qquad \text{Ridge} = \frac{\text{Peak}_{\text{eff}}}{\text{BW}}$$
   - Plots 3 live workload dots on the log-log Roofline:
     - **Prefill GEMM** ($L_{\text{ctx}}$ tokens): high AI → Compute-Bound flat top.
     - **Decode Linear/MLP (Weights)**: $\text{AI}_{\text{w}} \approx \frac{2 B \cdot N_{\text{act}}}{(N_{\text{total}} \cdot b_{\text{param}})}$ → moves **right** as $B$ grows, crossing Ridge at $B^*$.
     - **Decode Attention (KV Read)**: $\text{AI}_{\text{kv}} \approx \frac{2 \cdot d_{\text{head}}}{2 \cdot b_{\text{kv}}}$ (independent of $B$!) → stays pinned in **Memory-Bound** slope, visually proving why batching amortizes weights but never amortizes per-sequence KV reads.
2. **One-Click 「2:4 稀疏真相」 Toggle**:
   - When enabled on supported NVIDIA GPUs, overlays dashed `2× *with sparsity` ceiling (e.g., H100 `990 → 1,979 TFLOPS`, Ridge `295 → 591 FLOP/B`).
   - Reveals an inline synchronized **4-Element Dot-Product Step Visualizer** (`[3,5,2,7]·[10,10,10,10]` = 4 MACs / 2s vs `[3,0,2,0]·[10,10,10,10]` = 2 MACs / 1s, booked as 4 logical ops) proving: (a) physical multipliers do not double, (b) Memory-Bound kernels (`AI = 100 < 295`) get **0% speedup** from raising the sparse ceiling.
3. **Inference Economics Dual-Curve (Reiner Pope Model)**:
   $$t_{\text{compute}}(B) = \frac{2 B \cdot N_{\text{active}}}{\text{FLOPs}}, \qquad t_{\text{mem}}(B) = \frac{N_{\text{total}} \cdot b_{\text{param}} + B \cdot L_{\text{ctx}} \cdot b_{\text{kv}}}{\text{BW}}$$
   $$t(B) = \max(t_{\text{compute}},\, t_{\text{mem}}), \qquad \text{Cost/Token}(B) \propto \frac{t(B)}{B}$$
   - Live readout badges:
     - **Optimal Batch Knee**: $B^* = \frac{\text{FLOPs}}{\text{BW} \cdot (2 / b_{\text{param}})} \times \frac{N_{\text{total}}}{N_{\text{active}}} \approx 300 \times \text{Sparsity}$ (shows why $B^*$ is independent of absolute model size!).
     - **Fast Mode vs Slow Mode Callout**: Interactive marker showing why Fast Mode (small $B$, left of knee) hits the hard weight-read latency floor while costing 5–10× more/token, and Slow Mode (large $B$, right of knee) hits the compute+KV cost floor.
     - **「15–20ms 一班火车」 HBM Drain Clock**: Shows `HBM Cap / HBM BW` cycle time, max batch tokens/s (`B / τ_drain`), and a 4-tier KV cache drain-time bar (`HBM ~20ms` → `DDR ~1–10s` → `Flash ~1min` → `HDD ~1h` mapping to 5-min / 1-hr API prompt caching).

---

### Module D｜Scale-Up 域 × MoE 并行部署视图

**Core Concept**: Show how physical Scale-Up domain size dictates maximum MoE total parameters (EP must stay inside one rack), why cross-rack switches to Pipeline Parallelism (PP), and prove interactively why **PP amortizes weight VRAM but cannot amortize KV Cache VRAM**.

**Scale-Up Domain Catalog (`data/scaleup.js`)**:

| ID | Domain | Chips / Domain | Aggregate HBM | Domain Scale-Up BW | Topology & Fabric |
| --- | --- | ---: | ---: | ---: | --- |
| `hgx8` | Hopper HGX H100 | 8 GPUs | 640 GB | 7.2 TB/s (900 GB/s/GPU) | 4× NVSwitch full mesh (single node) |
| `nvl72` | Blackwell GB200 / GB300 NVL72 | 72 GPUs | 13.8 TB / 20 TB | 130 TB/s (1.8 TB/s/GPU) | 18 Compute + 9 NVSwitch trays, copper backplane |
| `nvl576` | Vera Rubin VR200 NVL72 → NVL576 Roadmap | 72 → 576 GPUs | 20.7 TB → 165 TB | 260 TB/s → 2+ PB/s | NVLink 6 (3.6 TB/s/GPU), multi-rack optical/copper roadmap |
| `tpupod` | Google TPU v7 Ironwood Pod | up to 9,216 chips | up to 1.77 PB | ICI 3D Torus + Optical OCS | Direct neighbor torus + optical mirror fault bypass |
| `atlasa3` | Huawei Atlas 900 A3 SuperPoD | 384 NPUs | 24–49 TB | UnifiedBus (灵衢) / HCCS | High-speed supernode mesh (910C dual-die nodes) |

**Interactive Simulator & Formulas**:
- Controls: Domain selector, MoE preset (`DeepSeek-V3 671B / 37B`, `Frontier MoE 2T / 100B`, `5T / 150B`), EP degree $E$ (clamped/warned against Domain size), PP stages $P$ (`1..8` racks), Per-stage micro-batch $b$, Context length $L$.
- **Live Formula Cancellation Card** (side-by-side algebraic step + animated stacked VRAM bar per GPU):
  1. Naive view: $c_{\text{mem}} = \frac{N_{\text{total}}}{E \cdot P} + \frac{B \cdot L \cdot b_{\text{kv}}}{E \cdot P}$
  2. Pipeline full utilization requires $P$ micro-batches in flight simultaneously ($B = P \cdot b$):
  3. **$P$ cancels in the KV term** (animated strikethrough on $P$ in numerator & denominator!):
     $$c_{\text{mem}} = \underbrace{\frac{N_{\text{total}}}{E \cdot P}}_{\text{shrinks with } P} + \underbrace{\frac{b \cdot L \cdot b_{\text{kv}}}{E}}_{\text{INVARIANT to } P!}$$
- **Cross-Rack Communication Balance Gauge**:
  $$\frac{t_{\text{scale-up}}}{t_{\text{scale-out}}} = \frac{1}{8} \times k_{\text{active}} \times 2_{\text{(dispatch+combine)}} \times \text{layers/stage} \ge 1$$
  Shows red warning if user tries to split EP across racks (8× scale-out bandwidth cliff), and green checkmark when EP stays inside the Scale-Up domain and layers split across racks via PP (plus ms-scale hop latency note for decode).
- **Embedded 2.5D SVGs**:
  - When `dom` is `nvl72` / `nvl576`: renders interactive **2.5D SVG #2 (`iso-nvl72-rack.js`)**.
  - When `dom` is `tpupod`: renders interactive **2.5D SVG #3 (`iso-tpu-torus.js`)** with one-click sister link to `tpu-hardware.vercel.app`.

---

### Module E｜NVIDIA vs Google TPU vs 华为昇腾（910B / 910C A3）三家深度对照 + 选型决策器 + 面试 10 题快检

**Overarching Thesis**: **「每一层都在让计算压过搬数据」** (*Every layer exists to let compute outpace data movement*).

**Sub-Tab 1: 6-Dimension Side-by-Side Deep Matrix (`data/compare.js`)**:
Filterable by dimension pills (`全部 / 计算核 / 存储与显式搬运 / 真机调优踩坑 / Scale-Up 互联 / 软件栈`):
1. **计算核哲学**: NVIDIA 100+ homogeneous SMs (4 Sub-cores, 32-thread Warp SIMT + small Tensor Core) vs Google TPU 1–2 giant TensorCores (128×128 / 256×256 weight-stationary MXU + VPU + SparseCore) vs Huawei Ascend AI Core (1 AIC 16×16 Cube + 2 AIV SIMD Vector + Scalar dispatch; 910B2 24 AIC / 48 AIV; 910C A3 dual-die `Ascend910_9362` 40 AIV/die).
2. **存储与片上搬运**: NVIDIA unified L1/SMEM (up to 228 KB) + HW L2 + TMA + Blackwell 256 KB TMEM vs TPU software-managed VMEM scratchpad (zero implicit hardware cache, XLA static DMA) vs Ascend explicit 3-stage pipeline (`GM → MTE2 → UB 192 KB [188 KB usable / 94 KB×2 double buffer] → Compute → MTE3 → GM`, 192 MB HW L2 on 910B).
3. **真机调优踩坑（一手机器实测口径）**:
   - *NVIDIA*: Coalesced 128B warp access, 32-bank SMEM conflict (`tile[32][33]` / swizzle), wave quantization (pad dims to 64/128), occupancy vs register pressure.
   - *TPU*: XLA static-shape recompilation penalty, narrow MXU↔VPU boundary bandwidth, padding small matrices to 128/256 multiples.
   - *Ascend 910B / 910C A3*: **32B cache-line false sharing** (48 cores `12.62 µs` → 12 cores `3.08 µs`, must align per-core rows to multiples of 8 fp32); removing coarse `PIPE_ALL` & splitting sync signals (`Rsqrt` adds 3 barriers and slows 2–7%); `msprof` pure device duration vs ~10 µs CPU sync noise & 30–35 µs `aclrtMalloc/Free`; **910C A3 single-die measured BF16 GEMM Roofline 232–248 TFLOPS** (vs 270–390 nominal estimate) and vector `h3_gate` effective HBM BW **~1.27 TB/s**; `torch_npu` `TASK_QUEUE_ENABLE=1` stream drain before raw `ctypes` launch.
4. **Scale-Up 互联**: NVLink + NVSwitch (8 → 72 → 576) + 10 TB/s NV-HBI vs ICI 2D/3D Torus + Optical OCS dynamic topology & fault bypass (up to 9,216 chips) vs HCCS / UnifiedBus (灵衢) / SIO dual-die bridge (Atlas A3 384-NPU SuperPoD).
5. **软件栈与编程模型**: CUDA / PTX / SASS / CUTLASS / Triton / TensorRT / vLLM & SGLang vs JAX / XLA / Pallas vs CANN / Ascend C (`TPipe` / `TQue`) / Triton-Ascend / MindIE / vLLM-Ascend.
6. **典型场景优势**: Dynamic research & full ecosystem (NVIDIA) vs massive static-shape training & pod-wide utilization (TPU) vs domestic compliance & custom Ascend C vector/cube fusion (Ascend).

**Sub-Tab 2: Interactive Hardware Selector (选型决策器)**:
- 4 compact pill groups (Workload, Scale, Deployment Constraint, Optimization Goal) → computes weighted match across representative SKUs (H100/H200, H20, B200/GB200 NVL72, RTX 5090/4090, T4/L4, TPU v6e/v7, Ascend 910B/910C A3) → displays top-2 recommendations with **Why it wins**, **Watch-out / Bottleneck**, and one-click links into Module C (Roofline) or Sister TPU Atlas.

**Sub-Tab 3: 10-Question Interview Rapid Check (面试 10 题快检)**:
- Interactive card deck (`1/10 .. 10/10`, instant check, score summary, bookmark wrong answers, direct jump link to source module):
  1. Roofline AI vs Ridge Point (`AI=30` BF16→FP8 speedup = ~2×, not 4×).
  2. 2:4 Structured Sparsity truth (why `1,979 TFLOPS*` gives 0% speedup at `AI=100`).
  3. Decode batching: why Linear/MLP AI scales ~×B while Attention KV-read stays Memory-Bound.
  4. Reiner Pope Optimal Batch (`B ≈ 300 × Sparsity`): why independent of absolute model size.
  5. "15–20ms Train": physical meaning of `HBM Capacity / HBM Bandwidth` & KV cache tiering (`HBM → DDR → Flash → HDD`).
  6. Pipeline Parallelism & KV Cache: prove why $P$ cancels out in per-GPU KV memory.
  7. NVFP4 vs MXFP4: 16-elem `E4M3` + `FP32` vs 32-elem `E8M0`, and why RTX 4090 cannot double compute on FP4.
  8. GPU Tiling & SMEM vs L1: HBM read reduction (`8192×8192` with `64×64` tile → `8192 → 128` reads) + why explicit SMEM beats implicit L1.
  9. Ascend 910B/910C real-machine pitfalls: why 48 cores ran 4× slower than 12 cores (32B cache-line false sharing) & UB `94 KB×2` double-buffering tradeoff.
  10. CUDA SASS vs PTX compatibility (`sm_80` without PTX runs on A100/3090 8.6, fails on H100 9.0).

---

## 5. Three Lightweight 2.5D Isometric SVG Specifications

### 5.1 Shared Isometric Engine (`core/iso-math.js`)

Zero WebGL, zero canvas 3D libs, `< 2 KB` pure math:
```js
// Standard 2:1 dimetric isometric projection (crisp anti-aliased SVG edges)
const COS30 = 0.8660254, SIN30 = 0.5;
function project(x, y, z, originX, originY, scale = 1) {
  return [
    +(originX + (x - y) * COS30 * scale).toFixed(1),
    +(originY + (x + y) * SIN30 * scale - z * scale).toFixed(1)
  ];
}
// prism(x, y, z, dx, dy, dz, palette) -> returns 3 <polygon> strings (top, left, right)
// Colors strictly use CSS custom properties + color-mix() so light/dark themes update instantaneously!
```

### 5.2 Exact Specifications for the 3 Isometric SVGs

| # | File | Where Embedded | Visual Layers & Elements | Interactive Controls |
| --- | --- | --- | --- | --- |
| **1** | `modules/iso-diagrams.js` (`iso-dual-die`) | Module A (Blackwell/Rubin) + optional toggle on GPU Plate | **Dual-Die + CoWoS-L + HBM Stack Cutaway** (`viewBox="0 0 640 380"`):<br>① Bottom organic package substrate<br>② CoWoS-L silicon interposer + embedded LSI bridge<br>③ **Compute Die 0** & **Compute Die 1** flanking the glowing **10 TB/s NV-HBI** bridge<br>④ **8× HBM3e / HBM4 vertical stacks** (4 left + 4 right, 8–12 stacked DRAM layers + micro-TSV lines) | - **Explode / 爆炸视图** slider (`z-spread: 0 → 1`) separating Substrate → Interposer → Dies/HBM<br>- **Blackwell B200 vs Rubin R200** switch (HBM3e 8 TB/s vs HBM4 22 TB/s)<br>- Hover/click any layer shows bilingual spec badge |
| **2** | `modules/iso-diagrams.js` (`iso-nvl72-rack`) | Module D (`nvl72` / `nvl576`) | **NVL72 Rack Longitudinal Cutaway** (`viewBox="0 0 640 420"`):<br>① Tall liquid-cooled rack frame<br>② Upper **9 Compute Trays** (each 2× Grace + 4× B200 = 36 GPUs)<br>③ Center **9 NVLink Switch Trays** (18× NVSwitch 5)<br>④ Lower **9 Compute Trays** (36 GPUs)<br>⑤ Rear **Copper Cartridge Backplane** (5,000+ coax cables, 130 TB/s bisection) + vertical liquid cooling manifold | - **Traffic Path Toggle**:<br>  - *Intra-Rack EP All-to-All*: animated dashed pulses between outer compute trays through center NVSwitch (2 hops, 1.8 TB/s/GPU)<br>  - *Cross-Rack PP Scale-Out*: highlights NIC egress at top/bottom with `8× slower` bandwidth cliff badge<br>- Hover tray shows tray hardware breakdown |
| **3** | `modules/iso-diagrams.js` (`iso-tpu-torus`) | Module D (`tpupod`) + Module E (TPU interconnect) | **TPU Pod 3D Torus + Optical OCS Bypass** (`viewBox="0 0 640 400"`):<br>① Isometric `3×3×3` (or `4×4×4` slice) TPU cube array with X (blue), Y (green), Z (purple) direct ICI neighbor links + curved wrap-around torus arcs<br>② Top **Optical Circuit Switch (OCS)** MEMS mirror bank connected via fiber bundles to cube faces | - **Inject Fault / 注入故障切片** toggle button: marks one sub-cube red, rotates MEMS mirror angles, and reroutes orange optical bypass links around the faulted cube live so remaining healthy slices maintain a closed 3D torus<br>- Sister-atlas link: `在 TPU 图鉴查看完整 Pod ↗` |

---

## 6. Design Quality, Verification & Acceptance Gates (Before Merging v2)

Every worker PR and the final v2 integration must pass these deterministic checks:
1. **Zero-Build & Zero-Dependency Gate**: No `package.json` runtime dependencies, no bundler output, direct `python3 -m http.server` AND `file://` open produce `0` console errors, `0` JS exceptions, and `0` HTTP `>=400` responses.
2. **Bilingual Parity Gate**: Automated script checks `?lang=zh` and `?lang=en` across all 6 views (`atlas`, `evolution`, `precision`, `roofline`, `scaleup`, `compare`) for zero missing translations (`undefined`), zero language bleed (no Chinese strings in `?lang=en` except `中文` toggle).
3. **URL Deep-Link Round-Trip Gate**: Changing any control updates `location.search`, and reloading that exact URL restores the exact view + control state.
4. **3-Viewport Visual Inspection (`ui-first-pass`)**: Headless Chrome screenshots visually audited at `1985×1080`, `1440×900`, and `375×812` in both light and dark modes (`overflowX === false`, no clipped tabs, no overlapping SVG labels, high-contrast ink).
5. **Commercial Compliance Gate**: Zero sponsor/affiliate/partner code or copy anywhere in the repository (`LICENSE` remains MIT).
