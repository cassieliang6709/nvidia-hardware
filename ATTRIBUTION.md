# Official Hardware Architecture Figures — Attribution & Licensing

## License Boundary Notice

- **Source Code & Original Interactive Diagrams**: All HTML, CSS, JavaScript, documentation, and original vector/isometric visualizations authored in this repository are licensed under the [MIT License](./LICENSE) (`Copyright (c) 2026 Cassie Liang`).
- **Official Vendor Architecture Diagrams (`assets/official/`)**: The files listed below are official hardware architecture diagrams published by **NVIDIA Corporation**, **Google LLC**, and **Huawei Technologies Co., Ltd.**. They are included strictly for **non-commercial technical education, architecture study, and reference attribution**. All rights, trademarks, and copyrights in these figures remain exclusively with their respective owners and are **excluded from the MIT License** covering this repository's source code. If any rights holder requests removal or replacement of a figure, please open an issue and it will be addressed promptly.

---

## Figure Inventory

### NVIDIA Corporation (`© NVIDIA Corporation`)

| File | Original Title / Subject | Original Official Source URL | Copyright |
| --- | --- | --- | --- |
| `assets/official/nvidia-volta-v100-chip.webp` | NVIDIA Volta GV100 Full GPU Architecture Block Diagram | `https://images.nvidia.com/content/volta-architecture/pdf/volta-architecture-whitepaper.pdf` | © NVIDIA Corporation |
| `assets/official/nvidia-volta-v100-sm.webp` | NVIDIA Volta GV100 Streaming Multiprocessor (SM) Block Diagram | `https://images.nvidia.com/content/volta-architecture/pdf/volta-architecture-whitepaper.pdf` | © NVIDIA Corporation |
| `assets/official/nvidia-turing-tensor-core.webp` | NVIDIA Turing Tensor Core Throughput Scaling (FP16 8× / INT8 16× / INT4 32×) | `https://developer.nvidia.com/blog/nvidia-turing-architecture-in-depth/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2018/09/Turing-Tensor-Core-New-Diag-White-Background.jpg`) | © NVIDIA Corporation |
| `assets/official/nvidia-ampere-a100-chip.webp` | NVIDIA Ampere GA100 Full GPU with 128 SMs (A100 108 SMs) | `https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2021/guc/gaEfOQD6l3q8p4TzybT7gMVZc8YQkni-0-9ClI9Ei4epE4aHSLjg9-3ON8bkRFZxvm1G-nOCZ9CPy_zqw-EmBWje-sOiSem0oFWA4J7HnhdVdF5RUbrLB7n5-XGKDGznfh6R3xna.png`) | © NVIDIA Corporation |
| `assets/official/nvidia-ampere-a100-sm.webp` | NVIDIA Ampere GA100 Streaming Multiprocessor (SM) | `https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2021/guc/raD52-V3yZtQ3WzOE0Cvzvt8icgGHKXPpN2PS_5MMyZLJrVxgMtLN4r2S2kp5jYI9zrA2e0Y8vAfpZia669pbIog2U9ZKdJmQ8oSBjof6gc4IrhmorT2Rr-YopMlOf1aoU3tbn5Q.png`) | © NVIDIA Corporation |
| `assets/official/nvidia-ampere-mig.webp` | NVIDIA A100 Multi-Instance GPU (MIG) 7-Instance Hardware Isolation | `https://developer.nvidia.com/blog/nvidia-ampere-architecture-in-depth/` (`https://developer.nvidia.com/blog/wp-content/uploads/2020/05/CSP-multi-user-with-MIG-1.png`) | © NVIDIA Corporation |
| `assets/official/nvidia-hopper-h100-chip.webp` | NVIDIA Hopper GH100 Full-Chip Block Diagram (144 SMs) | `https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2022/03/Full-H100-GPU-with-144-SMs.png`) | © NVIDIA Corporation |
| `assets/official/nvidia-hopper-h100-sm.webp` | NVIDIA Hopper GH100 Streaming Multiprocessor (SM) Block Diagram | `https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2022/03/H100-Streaming-Multiprocessor-SM.png`) | © NVIDIA Corporation |
| `assets/official/nvidia-hopper-te.webp` | NVIDIA Hopper Transformer Engine Conceptual Operation (FP8 / FP16) | `https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2022/03/Transformer-Engine-Conceptual-Operation.png`) | © NVIDIA Corporation |
| `assets/official/nvidia-blackwell-dual-die.webp` | NVIDIA Blackwell Ultra Dual-Reticle GPU with 10 TB/s NV-HBI | `https://developer.nvidia.com/blog/inside-nvidia-blackwell-ultra-the-chip-powering-the-ai-factory-era/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2025/08/NVIDIA-Blackwell-Ultra-GPU-chip-png.webp`) | © NVIDIA Corporation |
| `assets/official/nvidia-blackwell-sm.webp` | NVIDIA Blackwell Ultra Streaming Multiprocessor (SM) with 256 KB TMEM | `https://developer.nvidia.com/blog/inside-nvidia-blackwell-ultra-the-chip-powering-the-ai-factory-era/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2025/08/Blackwell-Ultra-SM-architecture-png.webp`) | © NVIDIA Corporation |
| `assets/official/nvidia-gb200-nvl72-rack.webp` | NVIDIA GB200 NVL72 Rack Layout (18 Compute Trays + 9 NVLink Switch Trays, 1,296 Connections) | `https://developer.nvidia.com/blog/achieving-peak-system-and-workload-efficiency-on-nvidia-gb200-nvl72-with-slurm-block-scheduling/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2026/05/nvidia-gb200-nvl72-rack.webp`) | © NVIDIA Corporation |
| `assets/official/nvidia-rubin-chip.webp` | NVIDIA Rubin GPU Chip Architecture (HBM4 22 TB/s, NVLink v6, 224 SMs) | `https://developer.nvidia.com/blog/inside-nvidia-rubin-gpu-architecture-powering-the-era-of-agentic-ai/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2026/07/nvidia-rubin-gpu-chip-architecture-1.webp`) | © NVIDIA Corporation |
| `assets/official/nvidia-nvfp4-scaling.webp` | MXFP4 (E8M0 Power-of-Two Scale) vs. NVFP4 (E4M3 Fractional Scale) | `https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2025/06/quantization-precision-power-of-two-fractional-scaling-comparison-png.webp`) | © NVIDIA Corporation |
| `assets/official/nvidia-nvfp4-vs-mxfp4.gif` | Visual Comparison Between MXFP4 (32-Element) and NVFP4 (16-Element) Block Structures | `https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2025/06/comparison-nvfp4-mxfp4-block-structure-1.gif`) | © NVIDIA Corporation |
| `assets/official/nvidia-nvfp4-two-level.gif` | NVFP4 Two-Level Scaling (E2M1 + FP8 E4M3 Block Scale + FP32 Tensor Scale) | `https://developer.nvidia.com/blog/introducing-nvfp4-for-efficient-and-accurate-low-precision-inference/` (`https://developer-blogs.nvidia.com/wp-content/uploads/2025/06/nvfp4-two-level-scaling.gif`) | © NVIDIA Corporation |

### Google LLC (`© Google LLC`)

| File | Original Title / Subject | Original Official Source URL | Copyright |
| --- | --- | --- | --- |
| `assets/official/google-tpu-v4-chip.webp` | Google Cloud TPU v4 Chip Architecture Layout | `https://cloud.google.com/tpu/docs/v4` (`https://docs.cloud.google.com/static/tpu/docs/images/tpu-v4-layout.png`) | © Google LLC |
| `assets/official/google-tpu-v5p-torus.webp` | Google Cloud TPU 3D Torus Common Topologies (2×2×1 to 4×4×4 Cube) | `https://cloud.google.com/tpu/docs/v4` (`https://docs.cloud.google.com/static/tpu/docs/images/v4-topologies.png`) | © Google LLC |
| `assets/official/google-tpu-v6e-host.webp` | Google Cloud TPU v6e (Trillium) Host & ICI Slice Topology | `https://cloud.google.com/tpu/docs/v6e` (`https://docs.cloud.google.com/static/tpu/docs/images/v6e-tpu-host.png`) | © Google LLC |
| `assets/official/google-tpu-v7-ironwood.webp` | Google Cloud TPU v7 (Ironwood / TPU7x) Dual-Chiplet Architecture | `https://cloud.google.com/tpu/docs/tpu7x` (`https://docs.cloud.google.com/static/tpu/docs/images/ironwood-architecture.png`) | © Google LLC |

### Huawei Technologies Co., Ltd. (`© Huawei Technologies Co., Ltd.`)

| File | Original Title / Subject | Original Official Source URL | Copyright |
| --- | --- | --- | --- |
| `assets/official/huawei-ascend-cloudmatrix384.webp` | Huawei CloudMatrix384 (Atlas 900 A3) Peer-to-Peer 384-NPU Supernode Architecture | `https://arxiv.org/abs/2506.12708` (*Serving Large Language Models on Huawei CloudMatrix384*, Figure 2) | © Huawei Technologies Co., Ltd. |
| `assets/official/huawei-ascend-910c-chip.webp` | Huawei Ascend 910C Dual-Die Package Architecture (UB Plane & RDMA Plane) | `https://arxiv.org/abs/2506.12708` (*Serving Large Language Models on Huawei CloudMatrix384*, Figure 3) | © Huawei Technologies Co., Ltd. |
| `assets/official/huawei-ascend-a3-node.webp` | Huawei Ascend 910C 8-NPU + 4-Kunpeng CPU + 7-UB Switch Node Architecture | `https://arxiv.org/abs/2506.12708` (*Serving Large Language Models on Huawei CloudMatrix384*, Figure 4) | © Huawei Technologies Co., Ltd. |
