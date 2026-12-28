// Chapter 2 code listings: PyTorch, Triton, CUDA/PTX.
// Every line is kept <= 52 chars so it clears the step badge at 1440px.
// Every tab covers all 8 steps: sm, gap, softmax, warp, regs, mem, pipe, fuse.

const CH2_PYTORCH = [
  ['# 1 SM runs many thread blocks & warps', ['sm']],
  ['# MatMul -> Tensor Core (~30x faster)', ['gap']],
  ['S = (Q @ K.T) * scale', ['gap', 'pipe']],
  ['', []],
  ['# Softmax -> CUDA Core + SFU (MUFU.EX2)', ['softmax']],
  ['P = torch.softmax(S, dim=-1)', ['softmax']],
  ['O = P @ V', ['gap', 'pipe']],
  ['', []],
  ['# Dynamic branch inside custom kernel hurts SIMT', ['warp']],
  ['# Large tensors / fused ops avoid HBM round-trips', []],
  ['@torch.compile(mode="max-autotune")', ['regs', 'mem', 'fuse']],
  ['def ffn_block(A, W, bias, gamma):', ['fuse']],
  ['    t = A @ W + bias           # fused epilogue', ['fuse']],
  ['    t = rms_norm(t, gamma)     # stays on chip', ['mem', 'fuse']],
  ['    return F.silu(t)           # 1 HBM write', ['warp', 'regs', 'fuse']],
];

const CH2_TRITON = [
  ['@triton.jit  # 1 CTA per SM, num_warps=4..8', ['sm', 'warp']],
  ['def fused_kernel(A, W, Y, N, BM: tl.constexpr,', ['sm']],
  ['                 BN: tl.constexpr, BK: tl.constexpr):', []],
  ['    # Coalesced 128B load; compiler swizzles SMEM', ['mem']],
  ['    acc = tl.zeros((BM, BN), dtype=tl.float32)', ['regs']],
  ['    for k in tl.range(0, N, BK, num_stages=3):', ['pipe']],
  ['        a = tl.load(A_ptr)     # async TMA/cp', ['mem', 'pipe']],
  ['        w = tl.load(W_ptr)', ['mem', 'pipe']],
  ['        acc += tl.dot(a, w)    # Tensor Core', ['gap']],
  ['    # Non-GEMM: SFU exp2 + FP32 reductions', ['softmax']],
  ['    m = tl.max(acc, axis=1)[:, None]', ['softmax']],
  ['    p = tl.math.exp2((acc - m) * 1.442695)', ['softmax']],
  ['    # Epilogue fused in RF: 0 extra HBM trips', ['fuse']],
  ['    y = p * tl.sigmoid(acc)    # CUDA Core', ['gap', 'fuse']],
  ['    tl.store(Y_ptr, y)         # 1 HBM write', ['fuse']],
  ['# Launch: num_warps=8, num_stages=3, maxnreg=128', ['warp', 'regs', 'pipe']],
];

const CH2_CUDA_HEAD = [
  ['// 1 SM = 4 Sub-cores, 64KB RF each, 256KB SMEM', ['sm']],
  ['__global__ __launch_bounds__(256, 2) // <=128 reg', ['sm', 'regs']],
  ['void sm_kernel(const half* A, float* Y) {', []],
  ['  // 32-thread lockstep warp; avoid if/else split', ['warp']],
  ['  int lane = threadIdx.x & 31;', ['warp']],
  ['  // Coalesced global load + XOR swizzle SMEM', ['mem']],
  ['  int swz = col ^ row;  // 0 bank conflicts', ['mem']],
  ['  __shared__ alignas(128) half smem[3][TILE];', ['sm', 'mem', 'pipe']],
  ['', []],
];

const CH2_CUDA_HOPPER = [
  ['  // Warp Specialization: Producer vs Consumer', ['pipe']],
  ['  if (wg == 0) { // Producer WG: TMA + 40 regs', ['pipe', 'regs']],
  ['    setmaxnreg.dec.sync.aligned.u32 40;', ['regs', 'pipe']],
  ['    cp.async.bulk.tensor.2d [smem], [A], [bar];', ['mem', 'pipe']],
  ['  } else {       // Consumer WG: 232 regs', ['pipe', 'regs']],
  ['    setmaxnreg.inc.sync.aligned.u32 232;', ['regs', 'pipe']],
  ['    wgmma.mma_async.m64n64k16 acc, descA, descB;', ['gap', 'pipe']],
  ['    // Non-GEMM tax: SFU MUFU.EX2 (16/cyc/SM)', ['softmax']],
  ['    ex2.approx.ftz.f32 s, acc; // CUDA + SFU', ['gap', 'softmax']],
  ['    // Fused epilogue in RF -> 1 HBM write', ['fuse']],
  ['    st.global.v4.f32 [Y + idx], silu(norm(s));', ['mem', 'fuse']],
  ['  }', []],
  ['}', []],
];

const CH2_CUDA_BLACKWELL = [
  ['  // Blackwell: 256KB TMEM + 256KB RF per SM', ['sm', 'regs']],
  ['  tcgen05.alloc.cta_group::1 [tmem], 128;', ['sm', 'regs']],
  ['  if (wg == 0) { // Producer WG: TMA async', ['pipe', 'regs']],
  ['    setmaxnreg.dec.sync.aligned.u32 40;', ['regs', 'pipe']],
  ['    cp.async.bulk.tensor.2d [smem], [A], [bar];', ['mem', 'pipe']],
  ['  } else {       // Consumer WG: TMEM MMA', ['pipe', 'regs']],
  ['    setmaxnreg.inc.sync.aligned.u32 232;', ['regs', 'pipe']],
  ['    tcgen05.mma.cta_group::1 [tmem], dA, dB;', ['gap', 'pipe']],
  ['    tcgen05.ld.32x32b.x1 {acc}, [tmem];', ['regs']],
  ['    ex2.approx.ftz.f32 s, acc; // SFU bottleneck', ['gap', 'softmax']],
  ['    // Fused epilogue -> -75% act HBM traffic', ['fuse']],
  ['    st.global.v4.f32 [Y + idx], silu(norm(s));', ['mem', 'fuse']],
  ['  }', []],
  ['}', []],
];

const CH2_CODE_TABS = {
  pytorch: { name: 'PyTorch', lines: () => CH2_PYTORCH },
  triton: { name: 'Triton', lines: () => CH2_TRITON },
  cuda: {
    name: 'CUDA',
    lines: (chip) => {
      const body = chip.accumulator === 'rf' ? CH2_CUDA_HOPPER : CH2_CUDA_BLACKWELL;
      return [...CH2_CUDA_HEAD, ...body];
    },
  },
};

const CODE_TOKEN =
  /(#.*|\/\/.*)|("[^"]*")|(@[\w.]+)|\b(def|for|in|if|else|return|void|int|const|float|half|__global__|__shared__|__launch_bounds__|alignas)\b|\b(\d+(?:\.\d+)?)\b/g;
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
