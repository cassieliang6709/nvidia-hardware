// Chapter 3: 6 steps of Precision & Quantization (BF16 -> FP8 -> NVFP4).
// Every step follows ask -> gist -> look -> think/answer and adapts to H100 / B200 / Rubin.

const CH3_STEPS = [
  {
    id: 'bits',
    name: { zh: '浮点位宽', en: 'Bit Anatomy' },
    target: '.bit-strip',
    ask: {
      zh: () => '位宽砍一半再砍一半，模型为什么没变傻，硬件底层又藏着哪些坑？',
      en: () => 'Cut bit-width in half and half again—why doesn’t the model go dumb, and what traps hide in the hardware?',
    },
    gist: {
      zh: (v) => {
        const d = decodeFloatBits(v.bitFmt, v.bits);
        return `浮点数把位宽分给符号 S、指数 E（管动态范围）和尾数 M（管有效精度）。当前 ${d.fmt.name}（${d.fmt.spec}）解码为 ${formatFloatVal(d)}（${ui(d.kind)}）：${pick(d.fmt.role)}。`;
      },
      en: (v) => {
        const d = decodeFloatBits(v.bitFmt, v.bits);
        return `Floats split bits across Sign S, Exponent E (dynamic range), and Mantissa M (precision). ${d.fmt.name} (${d.fmt.spec}) currently decodes to ${formatFloatVal(d)} (${ui(d.kind)}): ${pick(d.fmt.role)}.`;
      },
    },
    look: {
      zh: (v) =>
        v.bitFmt === 'fp8_e4m3'
          ? '点翻任意 Bit！注意 E4M3 放弃了 Infinity，只有 S.1111.111 是 NaN，于是最大有限值能顶到 448。切到 E5M2 对比指数范围。'
          : v.bitFmt === 'nvfp4'
            ? '点翻这 4 个 Bit：NVFP4 E2M1 没有 Inf 也没有 NaN，16 种编码全都是有限值 ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}。'
            : '点任意 S / E / M 格子翻转 0 ↔ 1，实时看下方指数与次正规数公式如何重算；再切到 FP8 E4M3、E5M2 与 NVFP4 对比。',
      en: (v) =>
        v.bitFmt === 'fp8_e4m3'
          ? 'Click any bit to flip 0 ↔ 1! Notice E4M3 drops Infinity so only S.1111.111 is NaN, pushing max finite to 448. Compare with E5M2.'
          : v.bitFmt === 'nvfp4'
            ? 'Flip these 4 bits: NVFP4 E2M1 has no Inf and no NaN—all 16 bit patterns are finite values ±{0, 0.5, 1, 1.5, 2, 3, 4, 6}.'
            : 'Click any S / E / M bit to toggle 0 ↔ 1 and watch the normal/subnormal formula update live; then switch to FP8 E4M3, E5M2, and NVFP4.',
    },
    think: {
      zh: () => '同样是 8 位浮点，为什么前向权重和激活选 E4M3，反向梯度却必须选 E5M2？',
      en: () => 'Both are 8-bit floats—why do forward weights and activations use E4M3 while backward gradients need E5M2?',
    },
    answer: {
      zh: () =>
        '权重与激活分布较集中、对相对精度敏感，E4M3 用 3 位尾数提供更密的刻度（且去掉 Inf 把上限拉到 448）；而反向传播的梯度横跨多个数量级，极易下溢成 0，必须靠 E5M2 的 5 位指数（同 FP16 范围，上限 57,344）兜住动态范围。',
      en: () =>
        'Weights and activations cluster tightly and need finer mantissa steps—E4M3 gives 3 mantissa bits and drops Inf to reach 448. Gradients span many orders of magnitude and easily underflow to zero, so they need E5M2’s 5-bit exponent (FP16 range, max 57,344).',
    },
  },
  {
    id: 'outlier',
    name: { zh: 'Outlier 灾难', en: 'Outlier Collapse' },
    target: '.outlier-chart',
    ask: {
      zh: () => '对称量化只是除以一个 scale 再取整，为什么 1 个离群值就能毁掉整组激活？',
      en: () => 'Symmetric quantization is just divide-by-scale and round—how can 1 outlier ruin an entire activation tensor?',
    },
    gist: {
      zh: (v) => {
        const m = outlierMetrics(v.outlierVal, v.outFmt);
        const fmtLabel = v.outFmt === 'int4' ? 'INT4' : v.outFmt === 'nvfp4' ? 'NVFP4' : 'FP8 E4M3';
        return `Per-Tensor 对称量化把全局最大绝对值映射到 q_max（当前 scale = ${num(m.scale, 3)}）。在 ${fmtLabel} 下，x[7] = ${num(v.outlierVal, 1)} 把其余 7 个正常激活里的 ${m.zeroedCount} 个直接压成了 0，正常值 SQNR 跌到 ${num(m.normalSqnrDb, 1)} dB。`;
      },
      en: (v) => {
        const m = outlierMetrics(v.outlierVal, v.outFmt);
        const fmtLabel = v.outFmt === 'int4' ? 'INT4' : v.outFmt === 'nvfp4' ? 'NVFP4' : 'FP8 E4M3';
        return `Per-tensor symmetric quantization maps max(|x|) to q_max (now scale = ${num(m.scale, 3)}). In ${fmtLabel}, x[7] = ${num(v.outlierVal, 1)} crushes ${m.zeroedCount} of the 7 normal activations straight to 0, dropping normal-value SQNR to ${num(m.normalSqnrDb, 1)} dB.`;
      },
    },
    look: {
      zh: (v) =>
        v.outlierVal >= 10 && v.outFmt === 'int4'
          ? '看图里的橙色 ×0 标记：x[7] 拉到 12.0 后，INT4 步长涨到 1.714，所有 7 个正常激活全跌进 [-0.857, +0.857] 被吞成 0！切到 NVFP4 或 FP8 看非线性刻度的区别。'
          : '把右侧 x[7] 滑块从 0.8 一路拖到 12.0，盯着前面 7 根正常激活柱：它们的反量化红/橙点被强行吸向 0，信息瞬间清空。',
      en: (v) =>
        v.outlierVal >= 10 && v.outFmt === 'int4'
          ? 'Look at the orange ×0 markers: at x[7] = 12.0, INT4 step size hits 1.714, swallowing all 7 normal activations into 0! Switch to NVFP4 or FP8 to compare non-uniform grids.'
          : 'Drag x[7] from 0.8 up to 12.0 and watch the 7 normal bars: their dequantized dots collapse toward 0 as the single shared scale inflates.',
    },
    think: {
      zh: () => '为什么同样的 12.0 离群值，4-bit 的 NVFP4 E2M1 比 4-bit 均匀 INT4 少压死不少正常激活？',
      en: () => 'For the exact same 12.0 outlier, why does 4-bit NVFP4 E2M1 zero out fewer normal activations than 4-bit uniform INT4?',
    },
    answer: {
      zh: () =>
        'INT4 的刻度是等间距的（0, 1, 2…7），scale 放大后最小非零门限是 0.5×scale；而 NVFP4 是浮点对数刻度（0, 0.5, 1, 1.5, 2, 3, 4, 6），把更多刻度密布在 0 附近，最小非零门限只有 0.25×scale，因此对小值更友好——但单靠 Per-Tensor 仍扛不住大 Outlier，必须上细粒度缩放。',
      en: () =>
        'INT4 spaces its levels uniformly (0..7), so its zero-threshold is 0.5×scale. NVFP4 packs levels logarithmically near zero (0, 0.5, 1, 1.5, 2, 3, 4, 6), halving the zero-threshold to 0.25×scale—better near zero, yet still unable to survive big outliers without block scaling.',
    },
  },
  {
    id: 'scaling',
    name: { zh: '细粒度缩放', en: 'Block Scaling' },
    target: '.tile-grid',
    ask: {
      zh: () => '既然 1 个 Outlier 污染一整张张量，怎么把爆炸半径锁死在 16 个数以内？',
      en: () => 'If 1 outlier contaminates an entire tensor, how do you lock its blast radius inside 16 elements?',
    },
    gist: {
      zh: (v) => {
        const m = scalingMetrics(v.scaleScheme);
        return `把缩放粒度越切越细：当前 ${pick(m.scheme.scaleType)}，污染范围 ${m.scheme.blastElems}/64 个元素，总 SQNR = ${num(m.sqnrDb, 1)} dB、相对 L2 误差 ${percent(m.relL2, 2)}，有效位宽 ${m.scheme.effBitsFormula} bits/elem。`;
      },
      en: (v) => {
        const m = scalingMetrics(v.scaleScheme);
        return `Shrink the scaling group: ${pick(m.scheme.scaleType)} limits blast radius to ${m.scheme.blastElems}/64 elements, reaching ${num(m.sqnrDb, 1)} dB SQNR (${percent(m.relL2, 2)} rel L2) at ${m.scheme.effBitsFormula} effective bits/elem.`;
      },
    },
    look: {
      zh: (v) =>
        v.scaleScheme === 'nvfp4'
          ? '注意 NVFP4 两级缩放：外层全局 FP32 Scale 锚定整体量级，内层每 16 个数配 1 个 FP8 E4M3 局部 Scale（总位宽仅 4 + 8/16 = 4.5 bits），把 11.50 锁死在左上角 1 个微块里！'
          : v.scaleScheme === 'ds_block'
            ? 'DeepSeek-V3 在生产中用 1×128 激活块 + 128×128 权重块配 FP32 Scale，配合 FP8 E4M3 尾数，误差直接压到 1% 以内（本 64 元素演示块以 1×16 示意分块隔离）。'
            : '依次点击「Per-Tensor → Per-Channel → NVFP4 两级缩放 → DeepSeek-V3 FP8」，盯着 64 格误差热图里橙色受污染区如何从 64 格缩到 32 格再缩到 16 格。',
      en: (v) =>
        v.scaleScheme === 'nvfp4'
          ? 'See NVFP4 two-level scaling: one global FP32 scale anchors dynamic range while each 1×16 micro-block carries an FP8 E4M3 scale (4 + 8/16 = 4.5 bits/elem), locking 11.50 inside the top-left block.'
          : v.scaleScheme === 'ds_block'
            ? 'DeepSeek-V3 uses 1×128 activation tiles and 128×128 weight blocks with FP32 scales in production, pushing error under 1% (shown as 1×16 toy blocks here to illustrate isolation).'
            : 'Click Per-Tensor → Per-Channel → NVFP4 2-Level → DeepSeek-V3 FP8 and watch the orange blast zone shrink from 64 cells to 32 to 16.',
    },
    think: {
      zh: () => '为什么 Blackwell NVFP4 用 1×16 的 FP8 E4M3 局部 Scale 而不是 FP32，还要在最外层套一个全局 FP32 Scale？',
      en: () => 'Why does Blackwell NVFP4 store 1×16 local scales in FP8 E4M3 rather than FP32—and add a global FP32 scale on top?',
    },
    answer: {
      zh: () =>
        '如果每 16 个 4-bit 数配 1 个 32-bit FP32 Scale，光 Scale 就要多占 32/16 = 2 bits（总位宽涨到 6 bits，带宽省幅大打折扣）；改用 8-bit FP8 E4M3 Scale 只需 +0.5 bit（总计 4.5 bits/elem），但 E4M3 范围窄（最大 448），套一层几乎零开销的全局 FP32 Scale 就能防止局部 Scale 溢出或下溢，并由 Blackwell 第五代 Tensor Core 硬件直接融合乘入 MMA。',
      en: () =>
        'An FP32 scale per 16 elements adds 32/16 = 2 bits/elem (bloating 4-bit to 6 bits). Using FP8 E4M3 adds just 0.5 bit (4.5 bits/elem total), while one negligible global FP32 tensor scale keeps those narrow E4M3 block scales (max 448) inside range—all fused natively inside Blackwell’s 5th-Gen Tensor Core.',
    },
  },
  {
    id: 'regime',
    name: { zh: '解包税真相', en: 'Unpack Tax' },
    target: '.regime-bars',
    ask: {
      zh: () => '同样是 4-bit，为什么 W4A16 在 Decode 领跑全场，到了 Prefill 反而输给 BF16？',
      en: () => 'Both store 4-bit weights—why does W4A16 fly in Decode yet stall behind BF16 in Prefill?',
    },
    gist: {
      zh: (v) => {
        const m = regimeMetrics(v.chipId, v.regime);
        if (v.regime === 'decode') {
          return `Decode（M=1）卡在 HBM 权重搬运：W4A16 与 W4A4 把权重压到 BF16 的 ~1/4，CUDA Core 解包时间完全藏在 HBM 读等待后面，在 ${v.chip.name} 上最快仅 ${num(m.winner.totalUs, 1)} µs。`;
        }
        if (v.chipId === 'rubin') {
          return `Prefill（M=2048）卡在 Tensor Core 算力：Rubin 已公开稠密 FP8（17.5 PFLOPS）与 NVFP4（35 PFLOPS），W4A4 硬件原生跑满只要 ${num(m.winner.totalUs, 1)} µs；BF16 峰值与每 SM CUDA Core 数尚未公开，图中如实标注。`;
        }
        return `Prefill（M=2048）卡在算力：W4A16 仍要解包成 BF16 去跑 BF16 Tensor Core，且每个 M-tile 都要用慢速 CUDA Core 反复拆包，在 ${v.chip.name} 上反而比原版 BF16 更慢；必须上原生 ${v.chipId === 'h100' ? 'W8A8 FP8' : 'W4A4 NVFP4'} Tensor Core！`;
      },
      en: (v) => {
        const m = regimeMetrics(v.chipId, v.regime);
        if (v.regime === 'decode') {
          return `Decode (M=1) is HBM-bound: W4A16 and W4A4 cut weight traffic by ~4× while CUDA Core unpacking hides behind HBM wait—down to ${num(m.winner.totalUs, 1)} µs on ${v.chip.name}.`;
        }
        if (v.chipId === 'rubin') {
          return `Prefill (M=2048) is compute-bound: Rubin discloses dense FP8 (17.5 PFLOPS) and NVFP4 (35 PFLOPS), putting native W4A4 at ${num(m.winner.totalUs, 1)} µs; BF16 peak and per-SM CUDA Core counts are undisclosed.`;
        }
        return `Prefill (M=2048) is compute-bound: W4A16 still runs on BF16 Tensor Cores and pays repeated CUDA Core unpack tax on every M-tile, losing to plain BF16 on ${v.chip.name}. Only native ${v.chipId === 'h100' ? 'W8A8 FP8' : 'W4A4 NVFP4'} Tensor Cores win here.`;
      },
    },
    look: {
      zh: (v) =>
        v.chipId === 'h100'
          ? '切换「Decode ↔ Prefill」：Decode 时蓝色 HBM 条主导，W4A16 与 W4A4 几乎并列最快；切到 Prefill 后，H100 没有原生 FP4 Tensor Core，W4A16 与 W4A4 都冒出橙色解包税，原生 W8A8 才是赢家！'
          : v.chipId === 'rubin'
            ? '切换「Decode ↔ Prefill」：Decode 卡在 22 TB/s HBM4 带宽（4-bit 格式近乎并列）；Prefill 里已公开的原生 W4A4（35 PFLOPS）领先 W8A8 两倍，未公开的 BF16/CUDA 解包项如实标注“未公开”。'
            : '切换「Decode ↔ Prefill」：Decode 时 W4A16 与 W4A4 同在 HBM 带宽底线上近乎并列；切到 Prefill 后，W4A16 卡在 BF16 Tensor Core 外加橙色解包税，原生 W4A4 NVFP4 一骑绝尘！',
      en: (v) =>
        v.chipId === 'h100'
          ? 'Toggle Decode ↔ Prefill: blue HBM load rules Decode so W4A16 and W4A4 nearly tie; in Prefill, H100 has no native FP4 Tensor Core—both incur orange unpack tax, leaving native W8A8 as the winner.'
          : v.chipId === 'rubin'
            ? 'Toggle Decode ↔ Prefill: Decode rides Rubin’s 22 TB/s HBM4 floor; in Prefill, disclosed native W4A4 (35 PFLOPS) doubles W8A8 while undisclosed BF16/CUDA unpack bars are marked honestly.'
            : 'Toggle Decode ↔ Prefill: W4A16 and W4A4 nearly tie at the HBM floor in Decode, but in Prefill W4A16 stalls on BF16 Tensor Cores plus orange unpack tax while native W4A4 NVFP4 dominates.',
    },
    think: {
      zh: () => '为什么 Marlin / AWQ 这类 W4A16 Kernel 在 Batch 很小时能逼近 4× 加速，一旦 Batch 超过拐点收益就迅速消失？',
      en: () => 'Why do Marlin/AWQ W4A16 kernels near 4× speedup at tiny batch sizes, yet lose their edge past the roofline knee?',
    },
    answer: {
      zh: () =>
        'Batch 很小时整个层是带宽受限的（HBM 搬运时间 >> 解包与计算时间），位宽砍 4 倍就几乎等于延迟砍 4 倍；随着 Batch/M 增大进入算力受限区，一方面 BF16 Tensor Core 峰值没翻倍，另一方面每切一个 M-tile 权重都要被 CUDA Core 重复解包、争抢 Warp 发射槽与寄存器，解包税直接暴露在关键路径上。',
      en: () =>
        'At small batch sizes the layer is memory-bound (HBM load >> unpack + math), so 4× fewer weight bytes yields ~4× lower latency. Once M crosses the roofline ridge, BF16 Tensor Core throughput does not double and every M-tile re-unpacks weights on CUDA Cores, competing for issue slots and registers.',
    },
  },
  {
    id: 'accum',
    name: { zh: '累加器陷阱', en: 'Accum Trap' },
    target: '.swamp-stage',
    ask: {
      zh: () => '矩阵乘已经配了“FP32 累加器”，为什么 DeepSeek-V3 在 H100 上跑 FP8 还是爆出了 ~1–2% 精度误差？',
      en: () => 'FP8 matmul already uses an “FP32 accumulator”—why did DeepSeek-V3 still hit ~1–2% error on H100?',
    },
    gist: {
      zh: (v) => {
        const sw = swampingMetrics(v.bigSum, v.smallDelta);
        const pr = promotionErrorFor(v.promoNc);
        const tail =
          pr.nc >= 4096
            ? `当前未启用周期提升（N_c=4096），K=4096 相对误差高达 ${percent(pr.relErr, 3)}——切到 N_c=128 可压到 ${percent(promotionErrorFor(128).relErr, 3)}。`
            : `每 N_c=${pr.nc} 元素提升到 CUDA Core 真 FP32，K=4096 相对误差从无提升的 ${percent(promotionErrorFor(4096).relErr, 3)} 压到 ${percent(pr.relErr, 3)}。`;
        return `因为 H100 FP8 WGMMA 内部累加器为省面积截断了低位尾数（仅 ~14-bit 有效尾数，arXiv:2412.19437 §3.3.2）。大数 ${num(sw.bigSum)} 连续加 256 次 ${sw.delta} 时，Hopper 14-bit 吞掉 ${percent(sw.hopper14.lossShare, 0)} 增量；${tail}`;
      },
      en: (v) => {
        const sw = swampingMetrics(v.bigSum, v.smallDelta);
        const pr = promotionErrorFor(v.promoNc);
        const tail =
          pr.nc >= 4096
            ? `without periodic promotion (N_c=4096), K=4096 relative error reaches ${percent(pr.relErr, 3)}—switch to N_c=128 to cut it to ${percent(promotionErrorFor(128).relErr, 3)}.`
            : `promoting every N_c=${pr.nc} elements to CUDA Core FP32 cuts K=4096 error from ${percent(promotionErrorFor(4096).relErr, 3)} (no promotion) to ${percent(pr.relErr, 3)}.`;
        return `Hopper’s FP8 WGMMA internal accumulator truncates low mantissa bits (~14-bit precision, DeepSeek-V3 §3.3.2). Adding ${sw.delta} × 256 to ${num(sw.bigSum)} loses ${percent(sw.hopper14.lossShare, 0)} of the increment; ${tail}`;
      },
    },
    look: {
      zh: (v) =>
        v.chipId === 'b200'
          ? '上半区看 23 位尾数里被砍掉的低 10 位（大数吃小数）；下半区拉动提升间隔 N_c 感受 DeepSeek-V3 的 4-WGMMA 修复。注：你当前选中的 B200 已在硬件 TMEM 上修复为完整 24-bit IEEE FP32 累加！'
          : '上半区盯住橙色被截断的尾数低位：当大数达到 1024，ULP 涨到 0.125，小数 0.0625 每次相加全被清零；下半区把提升间隔 N_c 从 4096 拉到 128，看误差曲线瞬间归零！',
      en: (v) =>
        v.chipId === 'b200'
          ? 'Top: watch the truncated lower 10 mantissa bits swallow small terms. Bottom: slide promotion interval N_c to see DeepSeek-V3’s 4-WGMMA fix. Note: B200 natively restores full IEEE FP32 accumulation in TMEM.'
          : 'Top: watch truncated lower mantissa bits eat small terms (at 1024, ULP hits 0.125 so 0.0625 vanishes). Bottom: slide N_c from 4096 down to 128 to watch K=4096 error collapse.',
    },
    think: {
      zh: () => '既然每 128 个元素（4 次 WGMMA）把部分和倒进 CUDA Core 真 FP32 寄存器就能消除误差，为什么不每 32 个元素（每次 WGMMA）都提升一次？',
      en: () => 'If promoting partial sums to CUDA Core FP32 every 128 elements (4 WGMMA) fixes the error, why not promote every single WGMMA (32 elements)?',
    },
    answer: {
      zh: () =>
        '每次提升都要打断异步 WGMMA 流水线，让慢 30 倍的 CUDA Core 接手做 FP32 加法并额外占用一份 FP32 累加寄存器。每 4 次 WGMMA（N_c=128）刚好与 DeepSeek-V3 的 1×128 分块缩放边界对齐，顺手把反缩放乘法也一起做了，几乎零额外开销就能把误差压到 FP32 级别！',
      en: () =>
        'Every promotion interrupts async WGMMA pipelining, consumes slow CUDA Core FP32 issue cycles, and requires extra FP32 accumulator registers. Promoting every 4 WGMMA (N_c=128) aligns cleanly with DeepSeek-V3’s 1×128 block-scale boundary, fusing de-scaling with FP32 promotion at near-zero overhead.',
    },
  },
  {
    id: 'kvcache',
    name: { zh: 'KV 显存账本', en: 'KV Ledger' },
    target: '.kv-bar-wrap',
    ask: {
      zh: () => '把 70B 权重压进 4-bit 后，为什么拉长上下文还是照样爆显存（OOM）？',
      en: () => 'Even after compressing a 70B model’s weights to 4-bit, why does long context still trigger OOM?',
    },
    gist: {
      zh: (v) => {
        const m = kvLedgerMetrics(v.chipId, v.kvModel, v.kvWPrec, v.kvPrec, v.seqK, v.batch);
        return `因为模型权重是固定开支（${num(m.weightGB, 1)} GB），而 KV Cache 按「上下文 × Batch」线性暴涨！当前 ${m.seqK}K × B=${m.batch}（${m.kvPrec.label} KV）占 ${num(m.kvGB, 1)} GB，总显存 ${num(m.totalGB, 1)} / ${m.hbmGB} GB（${m.oom ? ui('oomTag') : ui('fitsTag')}）。`;
      },
      en: (v) => {
        const m = kvLedgerMetrics(v.chipId, v.kvModel, v.kvWPrec, v.kvPrec, v.seqK, v.batch);
        return `Model weights are fixed (${num(m.weightGB, 1)} GB), whereas KV Cache grows linearly with Context × Batch! At ${m.seqK}K × B=${m.batch} (${m.kvPrec.label} KV), KV takes ${num(m.kvGB, 1)} GB—total ${num(m.totalGB, 1)} / ${m.hbmGB} GB (${m.oom ? ui('oomTag') : ui('fitsTag')}).`;
      },
    },
    look: {
      zh: (v) => {
        const m = kvLedgerMetrics(v.chipId, v.kvModel, v.kvWPrec, v.kvPrec, v.seqK, v.batch);
        return m.oom
          ? `总显存已经冲破 ${v.chip.name} 的 ${m.hbmGB} GB 红色 OOM 警戒线！把 KV 精度切到 FP8 或 INT4，看橙色 KV 条瞬间缩水一半或四分之三，把最大并发从 ${m.maxBatchFp16} 拉升到 ${m.maxBatchInt4}。`
          : `拖动「上下文长度」与「Batch Size」滑块，或切换 H100 (80 GB) / B200 (180 GB) / Rubin (288 GB)，观察 KV Cache 什么时候反超权重成为显存头号大户。`;
      },
      en: (v) => {
        const m = kvLedgerMetrics(v.chipId, v.kvModel, v.kvWPrec, v.kvPrec, v.seqK, v.batch);
        return m.oom
          ? `Total VRAM crossed ${v.chip.name}’s ${m.hbmGB} GB red OOM line! Switch KV precision to FP8 or INT4 to shrink the orange KV bar by 2×/4× and lift max concurrency from ${m.maxBatchFp16} to ${m.maxBatchInt4}.`
          : `Drag Context Length and Batch Size—or switch H100 (80 GB) / B200 (180 GB) / Rubin (288 GB)—to watch KV Cache overtake model weights as the #1 VRAM consumer.`;
      },
    },
    think: {
      zh: () => '为什么给 KV Cache 量化（FP8 / INT4）不仅能防 OOM，还能在长上下文 Decode 时直接提速？',
      en: () => 'Why does quantizing KV Cache (FP8 / INT4) not only prevent OOM, but also directly speed up long-context Decode?',
    },
    answer: {
      zh: () =>
        '长上下文 Decode 时，每生成 1 个新 token，Attention 都要把之前所有历史 token 的 K 和 V 从 HBM 完整扫一遍（同样是带宽受限）。KV Cache 降到 FP8 或 INT4 后，不仅能多塞 2× / 4× 并发请求把 GEMM 推向算力区，连单请求的 Attention HBM 读取流量也直接砍半或砍到 1/4！此外像 DeepSeek-V3 的 MLA 还能在量化前先通过低秩潜向量把 KV 再压缩一个量级。',
      en: () =>
        'During long-context Decode, every generated token streams the entire historical K and V cache from HBM (memory-bound). Quantizing KV to FP8 or INT4 cuts Attention HBM read traffic by 2×/4× while fitting 2×/4× larger batches to push GEMM toward compute saturation—and architectures like DeepSeek-V3 MLA compress KV via low-rank latents even before quantization.',
    },
  },
];

// Real-scale anchor strip under each step comparing H100, B200, and Rubin.
const CH3_ANCHORS = {
  bits: [
    {
      label: { zh: 'FP8 稠密算力', en: 'FP8 dense peak' },
      value: (c) => CHIPS[c].fp8,
      text: (n) => `${num(n, 2)} PFLOPS`,
    },
    {
      label: { zh: 'FP4 稠密算力', en: 'FP4 dense peak' },
      value: (c) => CHIPS[c].fp4,
      text: (n, c) => (CHIPS[c].fp4 === null ? ui('none') : `${num(n, 1)} PFLOPS`),
    },
  ],
  outlier: [
    {
      label: { zh: 'FP8 稠密峰值', en: 'FP8 dense peak' },
      value: (c) => CHIPS[c].fp8,
      text: (n) => `${num(n, 2)} PFLOPS`,
    },
    {
      label: { zh: 'HBM 带宽', en: 'HBM bandwidth' },
      value: (c) => CHIPS[c].bwTBs,
      text: (n) => `${n} TB/s`,
    },
  ],
  scaling: [
    {
      label: { zh: '硬件微块缩放', en: 'HW block scaling' },
      value: (c) => (CH3_CHIP_SPECS[c].hwBlockScale ? 1 : 0),
      text: (_, c) =>
        CH3_CHIP_SPECS[c].hwBlockScale
          ? lang === 'zh'
            ? '支持（NVFP4 1×16 硬件融合）'
            : 'Native (NVFP4 1×16 HW-fused)'
          : lang === 'zh'
            ? '无（需软件分块反缩放）'
            : 'None (software de-scale)',
    },
    {
      label: { zh: 'NVFP4 稠密峰值', en: 'NVFP4 dense peak' },
      value: (c) => CHIPS[c].fp4,
      text: (n, c) => (CHIPS[c].fp4 === null ? ui('none') : `${num(n, 1)} PFLOPS`),
    },
  ],
  regime: [
    {
      label: { zh: 'HBM 带宽（Decode）', en: 'HBM BW (Decode)' },
      value: (c) => CHIPS[c].bwTBs,
      text: (n) => `${n} TB/s`,
    },
    {
      label: { zh: '原生最低稠密精度', en: 'Fastest native dense' },
      value: (c) => CHIPS[c].fp4 ?? CHIPS[c].fp8,
      text: (n, c) => `${num(n, 2)} PFLOPS (${CHIPS[c].fp4 ? 'NVFP4' : 'FP8'})`,
    },
  ],
  accum: [
    {
      label: { zh: 'FP8 累加有效尾数', en: 'FP8 acc mantissa' },
      value: (c) => CH3_CHIP_SPECS[c].fp8AccumBits,
      text: (n, c) =>
        c === 'h100'
          ? lang === 'zh'
            ? '~14-bit（WGMMA 截断）'
            : '~14-bit (WGMMA trunc)'
          : c === 'rubin'
            ? ui('undisclosed')
            : lang === 'zh'
              ? '24-bit 完整 IEEE FP32 (TMEM)'
              : '24-bit full IEEE FP32 (TMEM)',
    },
    {
      label: { zh: 'MMA 累加存放位置', en: 'MMA accumulator' },
      value: () => 0,
      text: (_, c) =>
        CHIPS[c].accumulator === 'rf'
          ? lang === 'zh'
            ? '256 KB 寄存器堆'
            : '256 KB Register File'
          : c === 'rubin'
            ? lang === 'zh'
              ? 'TMEM（容量未公开）'
              : 'TMEM (size undisclosed)'
            : '256 KB TMEM',
    },
  ],
  kvcache: [
    {
      label: { zh: '单卡可用 HBM 容量', en: 'Usable HBM / GPU' },
      value: (c) => CHIPS[c].hbmGB,
      text: (n, c) => `${n} GB ${CHIPS[c].hbmType}`,
    },
    {
      label: { zh: 'HBM 带宽', en: 'HBM bandwidth' },
      value: (c) => CHIPS[c].bwTBs,
      text: (n) => `${n} TB/s`,
    },
  ],
};

const CH3_ANCHOR_NOTES = {
  bits: {
    zh: '遵循 IEEE-754、OCP FP8（E4M3 无 Inf 且仅 S.1111.111 为 NaN；E5M2 保留 Inf/NaN）与 NVIDIA Blackwell NVFP4 E2M1（无 Inf/NaN，全部 16 编码为有限值）。',
    en: 'Follows IEEE-754, OCP FP8 (E4M3 has no Inf and only S.1111.111 as NaN; E5M2 keeps Inf/NaN), and NVIDIA NVFP4 E2M1 (all 16 codes finite, no Inf/NaN).',
  },
  outlier: {
    zh: '对称量化 scale = max(|x|) / q_max（INT4 q_max=7，NVFP4 q_max=6，FP8 E4M3 q_max=448）。表格同时给出全局 SQNR 与 7 个正常激活的独立 SQNR，避免离群值自身零误差掩盖其余元素坍塌。',
    en: 'Symmetric quantization uses scale = max(|x|) / q_max (INT4=7, NVFP4=6, FP8 E4M3=448). Both overall SQNR and normal-element SQNR are shown so zero error on the outlier never hides collapse of normal values.',
  },
  scaling: {
    zh: '64 元素（2×32）演示块以 1×16 展示分块隔离；DeepSeek-V3 生产环境采用 1×128 激活块（8.25 bpe）与 128×128 权重块（8.002 bpe）；Blackwell NVFP4 为原生 1×16 FP8 E4M3 微块 + 全局 FP32 缩放（4.50 bpe）。',
    en: 'The 64-element (2×32) tile uses 1×16 toy blocks to illustrate isolation. DeepSeek-V3 uses 1×128 activation tiles (8.25 bpe) and 128×128 weight blocks (8.002 bpe); Blackwell NVFP4 natively fuses 1×16 FP8 E4M3 + global FP32 scales (4.50 bpe).',
  },
  regime: {
    zh: '以 Llama-3 70B 单个 FFN 投影（K=8192, N=28672，约 2.35 亿权重）估算。H100 无原生 FP4 Tensor Core（W4A4 需软件解包）；Rubin 稠密 BF16 峰值与每 SM CUDA Core 数尚未公开，Prefill 对应项如实标注“未公开”。',
    en: 'Modeled on one Llama-3 70B FFN projection (K=8192, N=28672, ~235M weights). H100 has no native FP4 Tensor Core (W4A4 requires software unpack); Rubin BF16 peak and per-SM CUDA Core counts are undisclosed and marked honestly.',
  },
  accum: {
    zh: 'Hopper FP8 WGMMA 内部累加器 ~14-bit 尾数截断及每 N_c=128（4 次 WGMMA）提升至 CUDA Core FP32 源自 DeepSeek-V3 论文（arXiv:2412.19437 §3.3.2）。Blackwell TMEM 支持完整 IEEE FP32 累加；Rubin 内部累加细节及 PTX ISA 尚未公开，选中 Rubin 时右侧代码以 Blackwell tcgen05 作示意。',
    en: 'Hopper FP8 WGMMA ~14-bit mantissa truncation and N_c=128 (4 WGMMA) promotion to CUDA Core FP32 follow DeepSeek-V3 (arXiv:2412.19437 §3.3.2). Blackwell TMEM supports full IEEE FP32 accumulation; Rubin accumulator internals and PTX ISA are undisclosed (code pane shows illustrative Blackwell tcgen05).',
  },
  kvcache: {
    zh: '显存容量与第一章严格对齐（十进制 GB：H100 80 GB、B200 软件可用 180 GB / 物理 192 GB HBM3e、Rubin 288 GB HBM4）。按标准 GQA 公式 2×L×n_kv×d_head×bytes×seq×batch 计算；注：DeepSeek-V3 等架构的 MLA 低秩潜向量会在量化前进一步压缩 KV。',
    en: 'Capacities match Chapter 1 (decimal GB: H100 80 GB, B200 180 GB usable / 192 GB physical HBM3e, Rubin 288 GB HBM4). Uses exact GQA KV formula 2×L×n_kv×d_head×bytes×seq×batch; note that DeepSeek-V3 MLA compresses KV further via low-rank latents before quantization.',
  },
};
