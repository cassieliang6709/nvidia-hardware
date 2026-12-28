// Chapter 2: The 8 steps inside 1 SM. ask -> gist -> look -> think/answer on every step.

const CH2_STEPS = [
  {
    id: 'sm',
    name: { zh: 'SM 剖面', en: 'SM Floor Plan' },
    target: '[data-unit="tc"]',
    ask: {
      zh: () => '既然 Tensor Core 这么快，为什么手写 CUDA / Triton / FlashAttention 还是满地坑？',
      en: () => 'If Tensor Cores are so fast, why are hand-written CUDA, Triton, and FlashAttention kernels still full of traps?',
    },
    gist: {
      zh: (v) =>
        v.chipId === 'rubin'
          ? '把第一章末尾那颗深绿色 SM 放到显微镜下。Rubin 全卡有 224 个 SM 且延续 TMEM 架构，但 NVIDIA 尚未公开 SM 内部子核与容量细节，图中如实标注“未公开”。切到 H100 或 B200 可看完整剖面。'
          : `把第一章末尾那颗深绿色 SM 放到显微镜下：1 个 ${v.chip.name} SM 被切成 4 个 Sub-core（SMSP），共享 256 KB SMEM/L1 池与 TMA${v.chipId === 'b200' ? '，外加 256 KB 专用 TMEM' : ''}。所有性能陷阱都藏在这些资源的配额里。`,
      en: (v) =>
        v.chipId === 'rubin'
          ? 'Put the dark-green SM from Chapter 1 under the microscope. Rubin discloses 224 SMs and TMEM accumulation, while SM internals remain undisclosed and are marked honestly below. Switch to H100 or B200 for the full floor plan.'
          : `Put the dark-green SM from Chapter 1 under the microscope: 1 ${v.chip.name} SM splits into 4 sub-cores (SMSPs) sharing a 256 KB SMEM/L1 pool and TMA${v.chipId === 'b200' ? ', plus 256 KB of dedicated TMEM' : ''}. Every kernel trap lives in these budgets.`,
    },
    look: {
      zh: (v) =>
        v.chipId === 'rubin'
          ? '注意虚线框内的“未公开”标记：硬件规格只写已公开事实，不替架构编数字。'
          : v.chipId === 'b200'
            ? '点一下底部的 TMEM 256 KB：它和上方 4 份 64 KB 寄存器堆并存，专门替 Tensor Core 装累加值。'
            : '点任意子单元（如 SFU 或寄存器堆）：4 个 Sub-core 各自独立调度 Warp，却共用底部的 SMEM 池。',
      en: (v) =>
        v.chipId === 'rubin'
          ? 'Notice the dashed Undisclosed blocks: we never invent unannounced Rubin microarchitecture figures.'
          : v.chipId === 'b200'
            ? 'Click the 256 KB TMEM pool at the bottom: it sits alongside the 256 KB register file to hold MMA accumulators.'
            : 'Click any sub-unit (such as SFU or Register File): 4 sub-cores schedule warps independently while sharing SMEM below.',
    },
    think: {
      zh: () => '为什么一个 SM 要拆成 4 个 Sub-core，而不是做成一个巨型调度器管 128 个 CUDA Core？',
      en: () => 'Why split one SM into 4 sub-cores instead of one giant scheduler driving all 128 CUDA Cores?',
    },
    answer: {
      zh: () =>
        '寄存器堆端口数和交叉开关面积会按核心数平方爆炸。拆成 4 个独立 Sub-core 后，每个调度器只需管本地 64 KB 寄存器和 1 个 Tensor Core，既压低了布线延迟，又让 4 个 Warp 同周期并行发射。',
      en: () =>
        'Register-file ports and crossbar area scale quadratically. Splitting into 4 sub-cores keeps each scheduler wired to a local 64 KB register slice and 1 Tensor Core, cutting wire delay while issuing 4 warps per cycle.',
    },
  },
  {
    id: 'gap',
    name: { zh: '30× 鸿沟', en: '30× Gap' },
    target: '.race-tc',
    ask: {
      zh: () => '同样算一个 4×4 矩阵乘，CUDA Core 为什么被 Tensor Core 甩开近 30 倍？',
      en: () => 'For the exact same 4×4 matrix multiply, why is a Tensor Core nearly 30× faster than CUDA Cores?',
    },
    gist: {
      zh: () =>
        'CUDA Core 一次只喂 1 个标量 FMA，每步都要取指令、读寄存器、写回；Tensor Core 一条指令吃进整个矩阵块。H100 稠密 FP8 是 1,979 TFLOPS，而 FP32 CUDA Core 只有 67 TFLOPS（29.5×）。',
      en: () =>
        'CUDA Cores issue scalar FMAs one element at a time, paying instruction and register overhead on every step. Tensor Cores ingest an entire matrix tile in one op: 1,979 TFLOPS FP8 dense vs 67 TFLOPS FP32 on H100 (29.5×).',
    },
    look: {
      zh: () => '点「播放竞赛」或「单步」：右边 Tensor Core 一拍吞下整块 4×4，左边 CUDA Core 还在逐格累加 64 次 FMA。',
      en: () => 'Click Play race or Step: the Tensor Core finishes the 4×4 tile in one burst while CUDA Cores step through 64 scalar FMAs.',
    },
    think: {
      zh: () => '既然 Tensor Core 快了近 30 倍，为什么 NVIDIA 不把 CUDA Core 干脆全删掉？',
      en: () => 'If Tensor Cores are nearly 30× faster, why not remove CUDA Cores completely?',
    },
    answer: {
      zh: () =>
        'Tensor Core 只会做固定形状的矩阵乘加（MMA）。地址计算、循环控制、分支判断、Softmax 的 max/exp/sum、RMSNorm 和 SiLU 全都离不开 CUDA Core 和 SFU——而这恰恰埋下了下一步的陷阱。',
      en: () =>
        'Tensor Cores only execute fixed-shape matrix multiply-adds. Address math, loop control, branches, Softmax, RMSNorm, and SiLU all run on CUDA Cores and SFUs—which sets up the exact trap in Step 3.',
    },
  },
  {
    id: 'softmax',
    name: { zh: '非 GEMM 税', en: 'Non-GEMM Tax' },
    target: '.bar-softmax-cyc',
    ask: {
      zh: () => 'Softmax 只占 ~1% 的计算量，凭什么拖垮整个 FlashAttention？',
      en: () => 'Softmax is barely ~1–2% of the FLOPs—how can it bottleneck FlashAttention?',
    },
    gist: {
      zh: (v) => {
        const m = flashAttentionMetrics(v.headDim, v.prec);
        return `因为快慢单元差了两个数量级。128×128 Tile（d=${v.headDim}，${v.prec.toUpperCase()}）里，Softmax 只占 ${percent(m.smFlopShare)} FLOPs，却吞掉 ${percent(m.smCycShare)} 的 SM 时钟周期——全卡在每 SM 仅 16 个的 SFU（MUFU.EX2）上。`;
      },
      en: (v) => {
        const m = flashAttentionMetrics(v.headDim, v.prec);
        return `Because fast and slow units differ by orders of magnitude. On a 128×128 tile (d=${v.headDim}, ${v.prec.toUpperCase()}), Softmax is only ${percent(m.smFlopShare)} of FLOPs yet takes ${percent(m.smCycShare)} of SM cycles—bottlenecked on just 16 SFUs/SM (MUFU.EX2).`;
      },
    },
    look: {
      zh: (v) => {
        const m = flashAttentionMetrics(v.headDim, v.prec);
        return v.prec === 'fp8'
          ? `切到 FP8 后，Softmax 仍只占 ${percent(m.smFlopShare)} FLOPs，却独占 ${num(m.smCyc)} 周期（${percent(m.smCycShare)}），比两次 GEMM 加起来还长！`
          : `对比上下两条柱：上面 FLOPs 里橙色 Softmax 几乎看不见（${percent(m.smFlopShare)}），下面周期条里它膨胀到 ${num(m.smCyc)} 周期（${percent(m.smCycShare)}）。切到 FP8 看它怎么变得更夸张。`;
      },
      en: (v) => {
        const m = flashAttentionMetrics(v.headDim, v.prec);
        return v.prec === 'fp8'
          ? `In FP8, Softmax stays at ${percent(m.smFlopShare)} of FLOPs yet takes ${num(m.smCyc)} cycles (${percent(m.smCycShare)})—longer than both GEMMs combined!`
          : `Compare the two bars: orange Softmax is a sliver of FLOPs (${percent(m.smFlopShare)}) but swells to ${num(m.smCyc)} cycles (${percent(m.smCycShare)}). Switch to FP8 to watch it dominate even more.`;
      },
    },
    think: {
      zh: () => '把 Attention 从 BF16 降到 FP8，为什么实测加速往往远不到 2 倍？',
      en: () => 'When Attention moves from BF16 to FP8, why is the real speedup far below 2×?',
    },
    answer: {
      zh: () =>
        'FP8 只让 Q·Kᵀ 和 P·V 的 Tensor Core 周期减半（如 d=128 时 1024→512 周期），但 Softmax 的 MUFU.EX2 依然必须在 FP32 的 16 个 SFU 上硬算 1,024 周期！按阿姆达尔定律，不把 Softmax 与 GEMM 重叠，FP8 加速会被死死压住。',
      en: () =>
        'FP8 halves Q·Kᵀ and P·V cycles (1,024→512 at d=128), but MUFU.EX2 still runs at 16 ops/cycle in FP32 for 1,024 cycles. By Amdahl’s law, unless you overlap Softmax with Tensor Core MMA, FP8 gains stall out.',
    },
  },
  {
    id: 'warp',
    name: { zh: 'Warp 隐藏', en: 'Warp Hiding' },
    target: '.warp-timeline',
    ask: {
      zh: () => 'HBM 读一次要等 646 个周期，GPU 靠什么不让自己闲着？',
      en: () => 'An HBM load stalls for 646 cycles—how does an SM stay busy without giant caches?',
    },
    gist: {
      zh: () =>
        'GPU 把 32 个线程绑成 1 个 Warp 锁步执行。当 Warp 0 等 HBM（H100 实测 646 周期）时，调度器用 0 周期切给其他常驻在寄存器里的 Warp——这就是 Latency Hiding。',
      en: () =>
        'GPUs group 32 threads into one lockstep Warp. When Warp 0 waits 646 cycles on HBM (H100 measurement from Ch1), the scheduler switches in 0 cycles to another resident warp—Latency Hiding.',
    },
    look: {
      zh: (v) => {
        const m = warpHidingMetrics(v.warpsPerSub, v.divergent);
        return `拖动滑块调高驻留 Warp（当前每 Sub-core ${m.warpsPerSub} 个 = ${m.warpsSm} Warp/SM），看绿色计算块如何填满 646 周期空洞；再切「if/else 分叉」，看 32 条通道被遮蔽一半。`;
      },
      en: (v) => {
        const m = warpHidingMetrics(v.warpsPerSub, v.divergent);
        return `Drag resident warps up (now ${m.warpsPerSub}/sub-core = ${m.warpsSm}/SM) to watch green compute fill the 646-cycle stall. Toggle Divergent to see half the 32 lanes masked off.`;
      },
    },
    think: {
      zh: () => '既然同一 Warp 里的 32 个线程共用 1 个程序计数器（PC），遇到 if/else 分叉为什么会慢一倍？',
      en: () => 'Since 32 threads in a warp execute in lockstep, why does an if/else split double the cycles?',
    },
    answer: {
      zh: () =>
        'SIMT 硬件不能同时走两条路径：它先给走 if 分支的 16 个线程打开执行掩码、把另 16 个线程关掉跑一遍；再反转掩码跑 else 分支。两趟串行下来，周期翻倍、有效通道利用率腰斩到 50%。',
      en: () =>
        'SIMT hardware executes one branch at a time: it predicates the 16 true lanes on while masking the 16 false lanes off, then flips the mask for the else path. Two serial passes double cycles and halve lane efficiency to 50%.',
    },
  },
  {
    id: 'regs',
    name: { zh: '寄存器悬崖', en: 'Register Cliff' },
    target: '.cliff-dot',
    ask: {
      zh: () => '每个线程只多用 1 个寄存器，吞吐为什么会断崖下跌？',
      en: () => 'Why can using just 1 extra register per thread trigger an Occupancy Cliff?',
    },
    gist: {
      zh: (v) => {
        const m = occupancyMetrics(v.regs);
        return `每 SM 寄存器堆固定 256 KB（65,536 个 32-bit 寄存器），按 256 寄存器/Warp（每线程 8 个）向上取整分配。当前 ${v.regs} reg/thread → ${m.activeWarps}/64 Warp（${percent(m.occupancy)} Occupancy）${m.spillRegs > 0 ? `，且溢出 ${m.spillRegs} 个到 Local Memory` : ''}。`;
      },
      en: (v) => {
        const m = occupancyMetrics(v.regs);
        return `Each SM has a fixed 256 KB register file (65,536 × 32-bit regs), allocated in 256-reg/warp (8 regs/thread) steps. At ${v.regs} regs/thread you get ${m.activeWarps}/64 warps (${percent(m.occupancy)} occupancy)${m.spillRegs > 0 ? ` plus ${m.spillRegs} spilled to Local Memory` : ''}.`;
      },
    },
    look: {
      zh: () => '把滑块从 32 拉到 33：只多 1 个寄存器，每 Warp 分配从 1,024 跳到 1,280，Occupancy 直接从 100% 跌到 75%！拉过 255，看橙色的 Register Spill 管道漏往 HBM。',
      en: () => 'Move the slider from 32 to 33: 1 extra register bumps allocation from 1,024 to 1,280 regs/warp, dropping occupancy from 100% to 75%. Push past 255 to trigger orange Local Memory spilling.',
    },
    think: {
      zh: () => 'Occupancy 越高一定越快吗？FlashAttention / CUTLASS GEMM 为什么常常故意只跑 25%–50% Occupancy？',
      en: () => 'Is higher occupancy always faster? Why do FlashAttention and CUTLASS GEMMs often run at 25%–50% occupancy?',
    },
    answer: {
      zh: () =>
        '不一定！Tensor Core 的 WGMMA 累加器需要大量寄存器（每线程 128–232 个）才能在片上放得下大 Tile、提高数据复用率。只要每个线程有足够的指令级并行（ILP）加上异步 TMA 掩盖延迟，低 Occupancy 也能把 Tensor Core 喂满——前提是绝不能 spill 过 255。',
      en: () =>
        'Not always. WGMMA accumulators need 128–232 regs/thread to hold large tiles on chip and maximize reuse. With instruction-level parallelism and async TMA hiding latency, 25%–50% occupancy can still saturate Tensor Cores—as long as you never spill past 255.',
    },
  },
  {
    id: 'mem',
    name: { zh: '合并与 Swizzle', en: 'Coalesce & Swizzle' },
    target: '.bank-bars',
    ask: {
      zh: () => '数据已经在片上了，为什么读显存和 SMEM 还是会堵车？',
      en: () => 'Even with data on chip, why do global loads and SMEM reads still jam?',
    },
    gist: {
      zh: (v) => {
        const coal = coalescingMetrics(v.stride);
        const bank = smemBankMetrics(v.swizzle);
        return `两条访存铁律：全局显存要合并（当前 Stride=${v.stride} 触发 ${coal.tx} 次 128B 事务，效率 ${percent(coal.efficiency)}）；SMEM 的 32 个 Bank 要错开（当前 ${bank.maxWaves} 拍完成${v.swizzle ? '，XOR Swizzle 0 冲突' : '，8-way Bank Conflict 排队'}）。`;
      },
      en: (v) => {
        const coal = coalescingMetrics(v.stride);
        const bank = smemBankMetrics(v.swizzle);
        return `Two memory laws: global loads must coalesce (stride ${v.stride} triggers ${coal.tx} × 128B tx, ${percent(coal.efficiency)} bus efficiency); SMEM’s 32 banks must stay conflict-free (${bank.maxWaves} wave${bank.maxWaves > 1 ? 's' : ''}${v.swizzle ? ', 0-conflict XOR swizzle' : ', 8-way bank conflict jam'}).`;
      },
    },
    look: {
      zh: () => '上半区把 Stride 从 1 切到 32，看 1 条 128B 事务炸成 32 条；下半区点「XOR Swizzle」，看原本挤在 4 个 Bank 的 8 层堵车瞬间铺平到全部 32 个 Bank。',
      en: () => 'In the top panel switch stride from 1 to 32 to see 1 transaction explode into 32. Below, toggle XOR Swizzle to spread an 8-way pileup cleanly across all 32 banks.',
    },
    think: {
      zh: () => '既然填充（padding，每行多补 1 列）也能消掉列读的 Bank Conflict，为什么 TMA 和 CUTLASS 偏偏用 XOR Swizzle？',
      en: () => 'If padding each row by 1 element also avoids bank conflicts, why do TMA and CUTLASS prefer XOR Swizzle?',
    },
    answer: {
      zh: () =>
        'Padding 会白白浪费宝贵的 SMEM 容量，更致命的是破坏了 128B 对齐，导致向量化 ldmatrix / TMA 无法一次对齐读写。XOR Swizzle（col ^ r）不增加 1 字节开销，而且对行写、列读都是严格一一映射（双射），两边同时 0 冲突！',
      en: () =>
        'Padding wastes precious SMEM and breaks 128-byte alignment needed by TMA and ldmatrix. XOR swizzle (col ^ r) adds zero extra bytes, preserves 128B alignment, and is a bijection on both rows and columns—0 conflicts in both directions.',
    },
  },
  {
    id: 'pipe',
    name: { zh: '异步与专业化', en: 'Async & Warp Spec' },
    target: '.gantt-stage',
    ask: {
      zh: () => '搬数据、算矩阵、算 Softmax，怎么才能重叠到一起跑？',
      en: () => 'How do you overlap TMA loads, Tensor Core MMA, and Softmax on the same SM?',
    },
    gist: {
      zh: (v) => {
        const m = pipelineMetrics(v.pipeMode);
        return `靠三级流水演进：同步串行会留出大片气泡（44 拍）；cp.async/TMA 双缓冲把搬运藏到计算背后（32 拍）；Warp Specialization 把 Producer 与 Consumer 拆班并用 setmaxnreg 挪寄存器，让 TMA、MMA、Softmax 三线齐飞（23 拍）。当前：${m.total} 拍（TC 利用率 ${percent(m.tcUtil)}）。`;
      },
      en: (v) => {
        const m = pipelineMetrics(v.pipeMode);
        return `Three stages of pipelining: Sync stalls leave huge bubbles (44 ticks); cp.async/TMA double buffering hides loads behind math (32 ticks); Warp Specialization splits Producer and Consumer warpgroups with setmaxnreg so TMA, MMA, and Softmax overlap (23 ticks). Now: ${m.total} ticks (${percent(m.tcUtil)} TC util).`;
      },
    },
    look: {
      zh: () => '依次点击「1. 同步串行 → 2. 异步双缓冲 → 3. Warp 专业化」，盯着绿色的 Tensor Core 泳道：气泡一步步被挤干，4 个 Tile 总耗时从 44 拍压缩到 23 拍。',
      en: () => 'Click through 1. Sync → 2. Double Buffer → 3. Warp Spec and watch the green Tensor Core lane: idle bubbles vanish as 4 tiles compress from 44 ticks down to 23.',
    },
    think: {
      zh: () => 'Warp Specialization 里 Producer 只负责发 TMA，为什么还要用 setmaxnreg 指令把它的寄存器削到 40 个？',
      en: () => 'In Warp Specialization, why call setmaxnreg to cut the Producer warpgroup down to 40 registers?',
    },
    answer: {
      zh: () =>
        'SM 的 65,536 个寄存器是固定总池。Producer 只管算地址发 TMA 和等 mbarrier，40 个寄存器绰绰有余；用 setmaxnreg.dec 吐出来的寄存器，通过 setmaxnreg.inc 全部让给 2 个 Consumer Warpgroup（各拿 232 个），才能同时塞下两套大累加器、避免 spill！',
      en: () =>
        'The SM’s 65,536 registers are a fixed pool. The Producer only computes addresses, issues TMA, and waits on mbarriers, so 40 regs suffice. Reallocating its surplus via setmaxnreg lets two Consumer warpgroups take 232 regs/thread each without spilling.',
    },
  },
  {
    id: 'fuse',
    name: { zh: '算子融合', en: 'Kernel Fusion' },
    target: '.fuse-compare',
    ask: {
      zh: () => '为什么把 4 个算子揉进 1 个 Kernel，激活 HBM 流量能直接砍掉 75%？',
      en: () => 'Why does fusing 4 ops into 1 kernel slash activation HBM traffic by 75%?',
    },
    gist: {
      zh: (v) => {
        const m = fusionMetrics(v.fuseRows, v.chip);
        return `拆成 MatMul → Add → RMSNorm → SiLU 4 个独立 Kernel 时，中间张量 T1、T2、T3 必须反复写回 HBM 再读出来（共 ${num(m.unfusedActMiB)} MiB）。融合成 1 个 Epilogue Kernel 后，它们全程留在寄存器与 SMEM 里，激活流量骤降至 ${num(m.fusedActMiB)} MiB（−75%）。`;
      },
      en: (v) => {
        const m = fusionMetrics(v.fuseRows, v.chip);
        return `Four separate kernels (MatMul → Add → RMSNorm → SiLU) bounce intermediates T1, T2, and T3 to HBM and back (${num(m.unfusedActMiB)} MiB). One fused epilogue kernel keeps them in registers/SMEM, cutting activation traffic to ${num(m.fusedActMiB)} MiB (−75%).`;
      },
    },
    look: {
      zh: (v) => {
        const m = fusionMetrics(v.fuseRows, v.chip);
        return `对比左边 4 趟蓝色 HBM 往返与右边 1 趟绿色直通：总算术强度从 ${num(m.aiUnfused)} 跳到 ${num(m.aiFused)} FLOP/Byte，直接跨过 ${v.chip.name} 第一章的 ${num(m.knee)} 拐点！`;
      },
      en: (v) => {
        const m = fusionMetrics(v.fuseRows, v.chip);
        return `Compare 4 blue HBM round-trips vs 1 green fused trip: arithmetic intensity jumps from ${num(m.aiUnfused)} to ${num(m.aiFused)} FLOP/Byte—crossing ${v.chip.name}’s ${num(m.knee)} ridge point from Chapter 1.`;
      },
    },
    think: {
      zh: () => '既然融合这么香，为什么不能把整个 Transformer 所有层全都融成 1 个超级大 Kernel？',
      en: () => 'If fusion is so effective, why not fuse an entire Transformer into one giant kernel?',
    },
    answer: {
      zh: () =>
        '会被前面几步讲过的硬件预算卡死：寄存器一旦超过 255 就会 spill 到 HBM；SMEM 塞不下太多中间 Tile；而且像全序列归约或跨块矩阵乘（如两次 GEMM 之间）需要全局同步，单个 SM 内部闭环不了。融合的艺术，就是在不爆寄存器/SMEM 的前提下消灭一切多余的 HBM 往返。',
      en: () =>
        'The budgets from Steps 1–7 stop you: exceeding 255 regs/thread spills to HBM, SMEM overflows, and operations needing cross-block barriers (like back-to-back GEMMs) cannot stay inside one SM. Great kernel fusion eliminates every unnecessary HBM trip without blowing the RF or SMEM budget.',
    },
  },
];

// Real-scale anchor strip under each step comparing H100, B200, and Rubin.
const CH2_ANCHORS = {
  sm: [
    {
      label: { zh: 'Sub-core / SM', en: 'Sub-cores / SM' },
      value: (c) => SM_SPECS[c].subcores,
      text: (n) => `${n} SMSP`,
    },
    {
      label: { zh: '片上存储 / SM', en: 'On-chip / SM' },
      value: (c) => {
        const s = SM_SPECS[c];
        if (s.rfKB === null) return null;
        return s.rfKB + s.smemPoolKB + (s.tmemKB ?? 0);
      },
      text: (_, c) => {
        const s = SM_SPECS[c];
        const total = s.rfKB + s.smemPoolKB + (s.tmemKB ?? 0);
        return s.tmemKB ? `${total} KB (RF+SMEM+TMEM)` : `${total} KB (RF+SMEM)`;
      },
    },
  ],
  gap: [
    {
      label: { zh: 'FP32 CUDA Core', en: 'FP32 CUDA Core' },
      value: (c) => SM_SPECS[c].fp32Tflops,
      text: (n) => `${num(n)} TFLOPS`,
    },
    {
      label: { zh: 'FP8 Tensor Core（稠密）', en: 'FP8 Tensor Core (dense)' },
      value: (c) => SM_SPECS[c].fp8DenseTflops,
      text: (n) => `${num(n)} TFLOPS`,
    },
  ],
  softmax: [
    {
      label: { zh: 'SFU / SM', en: 'SFUs / SM' },
      value: (c) => SM_SPECS[c].sfuPerSm,
      text: (n) => `${n} SFU`,
    },
    {
      label: { zh: 'FP8 TC / SM', en: 'FP8 TC / SM' },
      value: (c) => SM_SPECS[c].fp8DenseTflops / CHIPS[c].sms,
      text: (n) => `${num(n, 1)} TFLOPS`,
    },
  ],
  warp: [
    {
      label: { zh: '最大驻留 Warp / SM', en: 'Max warps / SM' },
      value: (c) => SM_SPECS[c].maxWarpsSm,
      text: (n) => (lang === 'zh' ? `${n}（${n * 32} 线程）` : `${n} (${n * 32} thr)`),
    },
    {
      label: { zh: 'SM 数量', en: 'Total SMs' },
      value: (c) => CHIPS[c].sms,
      text: (n) => `${n} SM`,
    },
  ],
  regs: [
    {
      label: { zh: '寄存器堆 / SM', en: 'Register file / SM' },
      value: (c) => SM_SPECS[c].rfKB,
      text: (n) => (lang === 'zh' ? `${n} KB（65,536 个）` : `${n} KB (65,536 regs)`),
    },
    {
      label: { zh: 'TMEM / SM', en: 'TMEM / SM' },
      value: (c) => (c === 'h100' ? 0 : SM_SPECS[c].tmemKB),
      text: (n, c) => (c === 'h100' ? ui('absent') : `${n} KB`),
    },
  ],
  mem: [
    {
      label: { zh: 'SMEM 上限 / Block', en: 'Max SMEM / Block' },
      value: (c) => SM_SPECS[c].smemMaxKB,
      text: (n) => `${n} KB`,
    },
    {
      label: { zh: 'HBM 带宽', en: 'HBM bandwidth' },
      value: (c) => CHIPS[c].bwTBs,
      text: (n) => `${n} TB/s`,
    },
  ],
  pipe: [
    {
      label: { zh: '硬件异步搬运', en: 'Hardware async copy' },
      value: () => 0,
      text: (_, c) => (c === 'h100' ? 'TMA + WGMMA' : 'TMA + tcgen05'),
    },
    {
      label: { zh: 'FP8 稠密峰值', en: 'FP8 dense peak' },
      value: (c) => CHIPS[c].fp8,
      text: (n) => `${num(n, 2)} PFLOPS`,
    },
  ],
  fuse: [
    {
      label: { zh: 'FP8 Roofline 拐点', en: 'FP8 Roofline knee' },
      value: (c) => kneeOf(CHIPS[c]),
      text: (n) => `${num(n)} FLOP/Byte`,
    },
    {
      label: { zh: 'HBM 带宽', en: 'HBM bandwidth' },
      value: (c) => CHIPS[c].bwTBs,
      text: (n) => `${n} TB/s`,
    },
  ],
};

const CH2_ANCHOR_NOTES = {
  sm: {
    zh: 'H100 / B200 SM 内部参数来自 NVIDIA 官方架构白皮书与 CUDA Compute Capability 表；Rubin 内部细节尚未公开。',
    en: 'H100/B200 SM specs come from NVIDIA architecture whitepapers and CUDA Compute Capabilities; Rubin SM internals are undisclosed.',
  },
  gap: {
    zh: 'H100 SXM5 稠密规格：FP32 67 TFLOPS、BF16 989 TFLOPS、FP8 1,979 TFLOPS（2:4 稀疏分别为 1,979 / 3,958 TFLOPS）。B200 未公布单列非张量 FP32 标称值。',
    en: 'H100 SXM5 dense specs: 67 FP32, 989 BF16, 1,979 FP8 TFLOPS (2:4 sparse: 1,979 / 3,958). B200 has no separate official non-tensor FP32 spec.',
  },
  softmax: {
    zh: '周期按 H100 单 SM 吞吐估算：SFU 16 ops/cycle、FP32 ALU 128 ops/cycle、Tensor Core BF16 4,096 / FP8 8,192 FLOPs/cycle。',
    en: 'Cycles use H100 per-SM rates: 16 SFU ops/cycle, 128 FP32 ALU ops/cycle, 4,096 BF16 / 8,192 FP8 Tensor Core FLOPs/cycle.',
  },
  warp: {
    zh: 'HBM 延迟 646 周期沿用第一章 H100 1.83 GHz 实测（arXiv:2608.15764）；假设每个 Warp 两次访存间有 44 周期独立计算。',
    en: '646-cycle HBM latency matches Chapter 1 (H100 at 1.83 GHz, arXiv:2608.15764); toy assumes 44 compute cycles per warp between HBM loads.',
  },
  regs: {
    zh: 'H100 / B200 每 SM 256 KB 寄存器堆、按 256 寄存器/Warp 对齐、每线程上限 255；Rubin 未公开每 SM 寄存器容量，图中沿用 256 KB 模型。',
    en: 'H100/B200: 256 KB RF/SM, 256-reg/warp allocation granularity, 255 regs/thread cap. Rubin RF size is undisclosed; chart uses the 256 KB model.',
  },
  mem: {
    zh: 'H100 / B200 每 SM 统一 256 KB L1+SMEM 池，单 Block 最多配 228 KB SMEM，均分 32 个 4B Bank。col ^ r 适用于演示的 8 行 Tile（更宽 Tile 用更宽行掩码或 16B 分块 Swizzle）。',
    en: 'H100/B200 unify 256 KB L1+SMEM per SM (up to 228 KB SMEM/block) across 32 × 4B banks. col ^ r targets this 8-row tile; wider tiles use wider row masks or 16B chunk swizzles.',
  },
  pipe: {
    zh: 'Hopper 用 WGMMA + setmaxnreg；Blackwell 用单线程发射的 tcgen05.mma + TMEM 累加。选中 Rubin 时，右侧 CUDA/PTX 片段以 Blackwell tcgen05 指令作示意（Rubin PTX ISA 细节尚未公开）。',
    en: 'Hopper uses WGMMA + setmaxnreg; Blackwell uses single-thread tcgen05.mma with TMEM accumulators. With Rubin selected, the CUDA/PTX pane shows Blackwell tcgen05 excerpts as Rubin PTX ISA details are undisclosed.',
  },
  fuse: {
    zh: '按 BF16 激活 [M, 4096] + FP8 权重 [4096, 4096]（16 MiB）估算，与第一章 FP8 Roofline 拐点（H100 591 / B200 563 / Rubin 795）严格对齐。',
    en: 'Calculated for BF16 activations [M, 4096] + FP8 weights [4096, 4096] (16 MiB), aligned with Chapter 1 FP8 knees (591 / 563 / 795).',
  },
};
