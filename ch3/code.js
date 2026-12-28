// Chapter 3 code listings: PyTorch, Triton, CUDA/PTX.
// Every line is kept <= 52 chars (enforced in scripts/check.mjs) for crisp mobile & desktop display.
// Every tab covers all 6 steps: bits, outlier, scaling, regime, accum, kvcache.

const CH3_PYTORCH = [
  ['# 1. Float bit layouts: BF16 / E4M3 / E5M2 / FP4', ['bits']],
  ['w_e4m3 = w.to(torch.float8_e4m3fn)  # fwd max 448', ['bits']],
  ['g_e5m2 = g.to(torch.float8_e5m2)    # bwd grad', ['bits']],
  ['', []],
  ['# 2. Per-tensor scale collapses under outliers', ['outlier']],
  ['s = x.abs().amax() / 448.0', ['outlier']],
  ['x_q = (x / s).clamp(-448, 448)', ['outlier']],
  ['', []],
  ['# 3. Fine-grained 1x16 NVFP4 / 1x128 FP8 scales', ['scaling']],
  ['s_blk = x.view(-1, 16).abs().amax(dim=-1) / 6.0', ['scaling']],
  ['# 4. Native scaled_mm avoids W4A16 unpack tax', ['regime']],
  ['out = torch._scaled_mm(a_fp8, b_fp8.T,', ['regime', 'accum']],
  ['    scale_a=sa, scale_b=sb, out_dtype=bf16)', ['scaling', 'regime']],
  ['', []],
  ['# 5. DeepSeek-V3: promote every 128 K-elems', ['accum']],
  ['acc_fp32 += partial_wgmma_fp32 * scale_blk', ['accum']],
  ['', []],
  ['# 6. KV Cache quant: 2x/4x batch concurrency', ['kvcache']],
  ['k_cache = (k / k_scale).to(torch.float8_e4m3fn)', ['kvcache']],
  ['v_cache = (v / v_scale).to(torch.float8_e4m3fn)', ['kvcache']],
];

const CH3_TRITON = [
  ['@triton.jit  # Block-scaled FP8 GEMM + Promotion', ['scaling', 'accum']],
  ['def fp8_gemm(A, B, SA, SB, Y, K, BK: tl.constexpr):', ['bits', 'scaling']],
  ['    # True IEEE FP32 outer accumulator in RF', ['accum']],
  ['    acc_hi = tl.zeros((BM, BN), dtype=tl.float32)', ['accum']],
  ['    for k in range(0, K, BK):  # BK=128 = 4 WGMMA', ['scaling', 'accum']],
  ['        a = tl.load(A_ptr)     # FP8 E4M3 tile', ['bits', 'regime']],
  ['        b = tl.load(B_ptr)     # FP8 E4M3 tile', ['bits', 'regime']],
  ['        # Per-block scale isolates outliers', ['outlier', 'scaling']],
  ['        s = tl.load(SA_ptr) * tl.load(SB_ptr)', ['outlier', 'scaling']],
  ['        # Inner WGMMA (~14b on H100) -> promote', ['accum']],
  ['        part = tl.dot(a, b, out_dtype=tl.float32)', ['regime', 'accum']],
  ['        acc_hi += part * s     # CUDA Core FP32', ['accum']],
  ['    tl.store(Y_ptr, acc_hi.to(tl.bfloat16))', ['bits']],
  ['', []],
  ['@triton.jit  # Quantized KV Cache append kernel', ['kvcache']],
  ['def store_kv_fp8(K, K_out, k_scale):', ['kvcache']],
  ['    k_q = (tl.load(K) / k_scale).to(tl.float8e4nv)', ['bits', 'kvcache']],
  ['    tl.store(K_out, k_q)  # 2x less HBM traffic', ['kvcache']],
];

const CH3_CUDA_HOPPER = [
  ['// Hopper (sm_90a): Native FP8, NO native FP4 TC', ['bits', 'regime']],
  ['// 1. E4M3 (max 448) vs E5M2 (grad range 57,344)', ['bits']],
  ['// 2. Per-tensor scale fails -> use 1x128 blocks', ['outlier', 'scaling']],
  ['float s_blk = block_absmax(x, 128) / 448.0f;', ['outlier', 'scaling']],
  ['', []],
  ['// 4. W4A16 unpack tax runs on scalar CUDA Cores', ['regime']],
  ['//    (fast in Decode, stalls Prefill M-tiles)', ['regime']],
  ['uint32_t w4 = ld_global_u32(W_packed + idx);', ['regime']],
  ['half2 w16 = unpack_lop3_i4_to_f16x2(w4, scale);', ['regime']],
  ['', []],
  ['// 5. Hopper FP8 WGMMA (~14b internal acc):', ['accum']],
  ['//    promote every N_c=128 (4 WGMMA) to FP32', ['accum']],
  ['float acc_hi[64] = {0.f}; // true IEEE FP32 RF', ['accum']],
  ['for (int kb = 0; kb < K; kb += 128) {', ['scaling', 'accum']],
  ['  // 4 x k32 WGMMA into inner acc_lo (~14b)', ['accum']],
  ['  wgmma.mma_async.m64n64k32.f32.e4m3.e4m3', ['bits', 'regime', 'accum']],
  ['      acc_lo, dA, dB;', ['accum']],
  ['  // Promote + block de-scale on CUDA Core FP32', ['scaling', 'accum']],
  ['  fma.rn.f32 acc_hi[i], acc_lo[i], s_blk, acc_hi;', ['accum']],
  ['}', []],
  ['// 6. Store FP8 KV Cache to cut HBM footprint 2x', ['kvcache']],
  ['cvt.rn.satfinite.e4m3x2.f32 k_fp8, k0, k1;', ['bits', 'kvcache']],
  ['st.global.u16 [K_cache + pos], k_fp8;', ['kvcache']],
];

const CH3_CUDA_BLACKWELL = [
  ['// Blackwell (sm_100a): Native NVFP4 + 2-Lvl Scale', ['bits', 'scaling']],
  ['// (Rubin PTX ISA undisclosed; Blackwell shown)', ['regime', 'accum']],
  ['// 1. NVFP4 E2M1: 16 finite values, no Inf/NaN', ['bits']],
  ['// 2. 1x16 E4M3 scale isolates outliers in HW', ['outlier', 'scaling']],
  ['cvt.rn.satfinite.e2m1x2.f32 q4, x0/s, x1/s;', ['bits', 'outlier']],
  ['', []],
  ['// 3-4. Hardware-fused NVFP4 MMA: 0 unpack tax!', ['scaling', 'regime']],
  ['//      reads FP4 tiles + 1x16 E4M3 scale tensor', ['scaling', 'regime']],
  ['tcgen05.alloc.cta_group::1 [tmem], 128;', ['accum']],
  ['tcgen05.mma.cta_group::1.kind::mxf4nvf4', ['bits', 'scaling', 'regime']],
  ['    [tmem], dA_f4, dB_f4, dScaleA_e4m3, dScaleB;', ['scaling', 'regime']],
  ['', []],
  ['// 5. Full IEEE FP32 acc in TMEM (no 14b trunc)', ['accum']],
  ['tcgen05.ld.32x32b.x1 {acc_fp32}, [tmem];', ['accum']],
  ['mul.f32 acc_fp32, acc_fp32, global_scale_fp32;', ['scaling', 'accum']],
  ['', []],
  ['// 6. Quantize KV Cache (FP8/INT4) to avoid OOM', ['kvcache']],
  ['cvt.rn.satfinite.e4m3x2.f32 k_fp8, k0, k1;', ['kvcache']],
  ['st.global.u16 [K_cache + pos], k_fp8;', ['kvcache']],
];

const CH3_CODE_TABS = {
  pytorch: { name: 'PyTorch', lines: () => CH3_PYTORCH },
  triton: { name: 'Triton', lines: () => CH3_TRITON },
  cuda: {
    name: 'CUDA',
    lines: (chip) => (chip.accumulator === 'rf' ? CH3_CUDA_HOPPER : CH3_CUDA_BLACKWELL),
  },
};

const CODE_TOKEN =
  /(#.*|\/\/.*)|("[^"]*")|(@[\w.]+)|\b(def|for|in|if|else|return|void|int|uint32_t|const|float|half2)\b|\b(\d+(?:\.\d+)?)\b/g;
const TOKEN_CLASS = ['com', 'str', 'dec', 'kw', 'num'];

function highlightCode(text) {
  let html = '';
  let last = 0;
  for (const match of text.matchAll(CODE_TOKEN)) {
    const kind = TOKEN_CLASS[match.slice(1).findIndex(Boolean)];
    html += escapeHtml(text.slice(last, match.index));
    html += `<i class="tk-${kind}">${escapeHtml(match[0])}</i>`;
    last = match.index + match[0].length;
  }
  return html + escapeHtml(text.slice(last));
}

function nextStepForLine(owners, currentId) {
  const at = owners.indexOf(currentId);
  return owners[(at + 1) % owners.length];
}
