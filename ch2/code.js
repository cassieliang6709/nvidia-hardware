// Chapter 2 code listings: PyTorch, Triton, CUDA/PTX.
// Every line is kept <= 52 chars (enforced in scripts/check.mjs) to stay crisp at all widths.
// PTX qualifiers (.sync.aligned, .b32) are abbreviated for readability.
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
  ['# Branch divergence inside kernel hurts SIMT', ['warp']],
  ['# Fused kernels avoid extra HBM round-trips', []],
  ['@torch.compile(mode="max-autotune")', ['regs', 'mem', 'fuse']],
  ['def ffn_block(A, W, bias, gamma):', ['fuse']],
  ['    t = A @ W + bias      # fused epilogue', ['fuse']],
  ['    t = rms_norm(t, gamma)# stays on chip', ['mem', 'fuse']],
  ['    return F.silu(t)      # 1 HBM write', ['warp', 'regs', 'fuse']],
];

const CH2_TRITON = [
  ['@triton.jit  # 1 CTA/SM, num_warps=4..8', ['sm', 'warp']],
  ['def fused_kernel(A, W, Y, N, BM: tl.constexpr,', ['sm']],
  ['               BN: tl.constexpr, BK: tl.constexpr):', []],
  ['    # Coalesced 128B load; SMEM auto-swizzled', ['mem']],
  ['    acc = tl.zeros((BM, BN), dtype=tl.float32)', ['regs']],
  ['    for k in tl.range(0, N, BK, num_stages=3):', ['pipe']],
  ['        a = tl.load(A_ptr)  # async TMA/cp', ['mem', 'pipe']],
  ['        w = tl.load(W_ptr)', ['mem', 'pipe']],
  ['        acc += tl.dot(a, w) # Tensor Core', ['gap']],
  ['    # Non-GEMM: SFU exp2 + FP32 reductions', ['softmax']],
  ['    m = tl.max(acc, axis=1)[:, None]', ['softmax']],
  ['    p = tl.math.exp2((acc - m) * 1.442695)', ['softmax']],
  ['    # Fused epilogue in RF: 0 extra HBM', ['fuse']],
  ['    y = p * tl.sigmoid(acc) # CUDA Core', ['gap', 'fuse']],
  ['    tl.store(Y_ptr, y)      # 1 HBM write', ['fuse']],
  ['# num_warps=8, num_stages=3, maxnreg=128', ['warp', 'regs', 'pipe']],
];

const CH2_CUDA_HEAD = [
  ['// 1 SM = 4 Sub-cores, 64KB RF, 256KB SMEM', ['sm']],
  ['__global__ __launch_bounds__(256, 2) // <=128r', ['sm', 'regs']],
  ['void sm_kernel(const half* A, float* Y) {', []],
  ['  // 32-thread lockstep warp; avoid if/else', ['warp']],
  ['  int lane = threadIdx.x & 31;', ['warp']],
  ['  // Coalesced load + XOR swizzle SMEM', ['mem']],
  ['  int swz = col ^ row;  // 0 bank conflicts', ['mem']],
  ['  __shared__ alignas(128) half smem[3][TILE];', ['sm', 'mem', 'pipe']],
  ['', []],
];

const CH2_CUDA_HOPPER = [
  ['  // Hopper Warp Spec (PTX quals abbreviated)', ['pipe']],
  ['  if (wg == 0) { // Producer WG: TMA, 40 regs', ['pipe', 'regs']],
  ['    setmaxnreg.dec.sync.aligned.u32 40;', ['regs', 'pipe']],
  ['    cp.async.bulk.tensor.2d [smem],[A],[bar];', ['mem', 'pipe']],
  ['  } else {       // Consumer WG: 232 regs', ['pipe', 'regs']],
  ['    setmaxnreg.inc.sync.aligned.u32 232;', ['regs', 'pipe']],
  ['    wgmma.mma_async.m64n64k16 acc, dA, dB;', ['gap', 'pipe']],
  ['    // Non-GEMM: SFU MUFU.EX2 (16/cyc/SM)', ['softmax']],
  ['    ex2.approx.ftz.f32 s, acc; // CUDA+SFU', ['gap', 'softmax']],
  ['    // Fused epilogue in RF -> 1 HBM write', ['fuse']],
  ['    st.global.v4.f32 [Y + i], silu(norm(s));', ['mem', 'fuse']],
  ['  }', []],
  ['}', []],
];

const CH2_CUDA_BLACKWELL = [
  ['  // Blackwell: 256KB TMEM holds MMA accums', ['sm', 'regs']],
  ['  // (PTX qualifiers abbreviated; Rubin uses', ['sm']],
  ['  //  Blackwell excerpt as ISA is undisclosed)', []],
  ['  tcgen05.alloc.cta_group::1 [tmem], 128;', ['sm', 'regs']],
  ['  if (role == PROD) { // TMA producer warp', ['pipe']],
  ['    cp.async.bulk.tensor.2d [smem],[A],[bar];', ['mem', 'pipe']],
  ['  } else if (role == MMA && lane == 0) {', ['pipe']],
  ['    // 1-thread issue; acc stays in TMEM', ['gap', 'pipe']],
  ['    tcgen05.mma.cta_group::1 [tmem], dA, dB;', ['gap', 'pipe']],
  ['  } else {            // Epilogue warps', ['pipe', 'regs']],
  ['    tcgen05.ld.32x32b.x1 {acc}, [tmem];', ['regs']],
  ['    ex2.approx.ftz.f32 s, acc; // SFU tax', ['gap', 'softmax']],
  ['    st.global.v4.f32 [Y + i], silu(norm(s));', ['mem', 'fuse']],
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
