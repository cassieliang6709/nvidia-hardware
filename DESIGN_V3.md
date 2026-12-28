# V3 design

One page, one story: a single matrix multiply moves through the GPU in 8 steps. The reader is a beginner who knows what a matrix is and has not read a whitepaper.

## What it takes from TensorScope

| TensorScope | Here |
| --- | --- |
| One linear path through a Transformer | One linear path through a GPU |
| 3 tokens × 4 dims, computed for real | 4×4 weights × 1 or 4 tokens, computed for real |
| `ask` / `gist` / `look` / `think` + `answer` | The same five fields on all 8 steps in `story.js` |
| Click an output number to see its arithmetic | The same, plus how long the fetch takes next to the math |
| `model.py` lines mapped to steps | PyTorch, Triton and CUDA lines mapped to steps, both directions |
| Spotlight tour, remembered in localStorage | Six stops, same behaviour |

The palette does one job: blue is weights, orange is input, green is output. Everything else is grey. Specs, terms and the TPU / Ascend comparison stay in drawers.

## Steps

1. HBM: weights and input start here.
2. L2: a shared copy, closer.
3. Shared memory: TMA moves the block into one SM.
4. Registers: where the running sum lives. On Blackwell and Rubin the block shows registers and TMEM together, with `y` in TMEM.
5. Tensor Core: the dot product, with a dense / 2:4 switch.
6. Write back: y returns to HBM.
7. Bottleneck: roofline with a slider for how many tokens share one read of the weights.
8. Real chips: SM counts drawn to the same scale, with the single-request Decode ceiling.

Decode draws the three missing tokens as empty dashed columns. Prefill fills them. That gap is the whole argument for batching.

## Math model

All of it is in `data.js`.

- Shapes: W is M×N, x is N×P with one column per token, y is M×P. The diagram and all three code tabs use this, so PyTorch reads `y = W @ x`.
- Toy: `y = W·x`. The four outputs are 7, 11, 12, 9. With 2:4 pruning they become 5, 11, 11, 8.
- Every toy value is exactly representable in FP8 and FP4.
- Arithmetic intensity: `2 × tokens` FLOP/Byte, since each 1-byte FP8 weight gets one multiply and one add per token.
- Knee: `FP8 dense ÷ bandwidth`. H100 591, B200 563, Rubin 795 FLOP/Byte.
- Utilization ceiling: `min(1, intensity ÷ knee)`. Single-request Decode gives 0.34%, 0.36%, 0.25%.
- Decode ceiling: `bandwidth ÷ 70 GB`. 48, 114, 314 tokens/s.
- Prefill assumes a 2,048-token prompt.

The model counts weight reads only. KV cache traffic, attention over long contexts, communication and software overhead all make real numbers lower.

### Cycles

HBM 646, L2 265, shared memory 31. These convert the 353, 145 and 17 ns measured on H100 in [arXiv 2608.15764](https://arxiv.org/abs/2608.15764) at 1.83 GHz. The shared memory figure is that paper's L1 hit, which sits in the same SRAM. "1 cycle" for the multiply-add is issue throughput; the pipeline itself is longer. The common "about 400 cycles" for HBM is a lower estimate than this measurement.

No comparable B200 or Rubin latency was found, so the bars keep the H100 values and say so. What changes with the chip is the multiply-add budget, which needs only bandwidth and FLOPS.

In Prefill the bars divide each fetch by the 4 tokens that share it. The pale track is the full wait.

Step 6 draws read and write time on one shared scale, so the write bar is a sliver at its true length with a hairline outline to keep it visible.

## Specs and sources

| | H100 SXM5 | B200 SXM | Rubin GPU |
| --- | --- | --- | --- |
| HBM | 80 GB, 3.35 TB/s | 180 GB, 8 TB/s | 288 GB, up to 22 TB/s |
| SMs | 132 | 148 | 224 |
| FP8 dense | 1.98 PFLOPS | 4.5 PFLOPS | 17.5 PFLOPS |
| Sparse peak | 3.96 (FP8) | 18 (FP4) | 50 (NVFP4) |
| NVLink | 0.9 TB/s | 1.8 TB/s | 3.6 TB/s |

- Rubin values are NVIDIA's own disclosures. The [HGX page](https://www.nvidia.com/en-us/data-center/hgx/) and the [platform post](https://developer.nvidia.com/blog/inside-the-nvidia-rubin-platform-six-new-chips-one-ai-supercomputer/) give 22 TB/s and 3.6 TB/s. The [NVL72 page](https://www.nvidia.com/en-us/data-center/vera-rubin-nvl72/) gives 19.2 TB/s and 3 TB/s. The page uses the first pair and notes the memory difference in step 1.
- NVIDIA marks Rubin's 35 PFLOPS as dense training and 50 PFLOPS as sparse, Transformer Engine inference. The ratio is about 1.43×, and step 5 says so.
- B200's 180 GB is what software can use. 192 GB of HBM3e is physically installed.
- B200 is [DGX B200](https://www.nvidia.com/en-us/data-center/dgx-b200/) divided by 8. Dense FP8 is half of the 9 PFLOPS per GPU, read as a sparse figure. NVIDIA's HGX table footnote is ambiguous on this point.
- Shared memory and register sizes come from the [CUDA compute capability table](https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/compute-capabilities.html).
- No official figure was found for L2 on B200 and Rubin, or for per-SM memory and TDP on Rubin. The page says so.
- PTX in the CUDA tab follows the [PTX ISA](https://docs.nvidia.com/cuda/parallel-thread-execution/index.html). It is an excerpt: barriers, descriptors and layouts are left out. Rubin shows the Blackwell instructions.

## Files

| File | Role |
| --- | --- |
| `data.js` | Toy matrices, chip specs, formulas. No DOM. |
| `i18n.js` | Interface strings and formatting |
| `story.js` | Step text and the real-scale metrics |
| `code.js` | Listings and their step mapping |
| `canvas.js` / `charts.js` | SVG for steps 1–6 / steps 7–8 |
| `inspector.js` | Arithmetic, timing bars, real-scale table |
| `drawers.js` / `tour.js` | Reference drawers / spotlight tour |
| `app.js` | State, rendering, events, URL |
| `scripts/check.mjs` | Renders every step × scenario × chip × language in Node and checks math, coverage and language mixing |

`app.js` keeps one `state` object and re-renders from it. Scripts are plain `defer` files rather than modules, so opening `index.html` from disk works.

## Layout

Two columns above 1240px, one below. The code column is 430px and listings stay under about 52 characters, so no line runs behind its step badge. Rows in the real-scale table switch the chip, by click or keyboard. Under 760px the step rail sticks to the top, the chip diagram scrolls sideways to the active block, and the roofline switches to a narrower plot so the knee stays visible.
