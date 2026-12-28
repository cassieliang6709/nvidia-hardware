/* Compact real Triton/PyTorch and CUDA/PTX kernel views with exact bidirectional step & hardware block mapping. */
window.NV_CODE = (() => {
  const DIALECTS = {
    triton: {
      filename: 'decode_gemm.py',
      lines: [
        { text: 'import torch, triton, triton.language as tl', step: null, hw: null },
        { text: '', step: null, hw: null },
        { text: '@triton.jit', step: null, hw: null },
        { text: 'def linear_kernel(X, W, Y, M, N, K,', step: 0, hw: 'hbm' },
        { text: '                  BM: tl.constexpr, BN: tl.constexpr,', step: 0, hw: 'hbm' },
        { text: '                  BK: tl.constexpr):', step: 0, hw: 'hbm' },
        { text: '    # 01 HBM: locate tile in Global Memory', step: 0, hw: 'hbm' },
        { text: '    pid_m = tl.program_id(0)', step: 0, hw: 'hbm' },
        { text: '    pid_n = tl.program_id(1)', step: 0, hw: 'hbm' },
        { text: '    rm = pid_m * BM + tl.arange(0, BM)', step: 0, hw: 'hbm' },
        { text: '    rn = pid_n * BN + tl.arange(0, BN)', step: 0, hw: 'hbm' },
        { text: '', step: null, hw: null },
        { text: '    # 04 RF/TMEM: FP32 accumulator in Registers', step: 3, hw: 'rf' },
        { text: '    acc = tl.zeros((BM, BN), dtype=tl.float32)', step: 3, hw: 'rf' },
        { text: '', step: null, hw: null },
        { text: '    for k in range(0, K, BK):', step: 2, hw: 'smem' },
        { text: '        # 02 L2: 128B coalesced cache-line fetch', step: 1, hw: 'l2' },
        { text: '        rk = k + tl.arange(0, BK)', step: 1, hw: 'l2' },
        { text: '        x_ptrs = X + rm[:, None]*K + rk[None, :]', step: 1, hw: 'l2' },
        { text: '        w_ptrs = W + rk[:, None]*N + rn[None, :]', step: 1, hw: 'l2' },
        { text: '', step: null, hw: null },
        { text: '        # 03 SMEM/TMA: async tile stage -> SMEM', step: 2, hw: 'smem' },
        { text: '        x_tile = tl.load(x_ptrs)  # via TMA', step: 2, hw: 'smem' },
        { text: '        w_tile = tl.load(w_ptrs)  # via TMA', step: 2, hw: 'smem' },
        { text: '', step: null, hw: null },
        { text: '        # 04 RF -> 05 Tensor Core MMA (BF16/FP8/FP4)', step: 4, hw: 'tc' },
        { text: '        acc = tl.dot(x_tile, w_tile, acc)', step: 4, hw: 'tc' },
        { text: '', step: null, hw: null },
        { text: '    # 06 Writeback: cast FP32 -> out dtype', step: 5, hw: 'wb' },
        { text: '    y_out = acc.to(Y.dtype.element_ty)', step: 5, hw: 'wb' },
        { text: '    tl.store(Y + rm[:, None]*N + rn[None, :], y_out)', step: 5, hw: 'wb' },
        { text: '', step: null, hw: null },
        { text: '# 07 Roofline: M=1 Memory-Bound; M>=256 Compute', step: 6, hw: 'roofline' },
        { text: 'def launch_linear(x: torch.Tensor, w: torch.Tensor):', step: 6, hw: 'roofline' },
        { text: '    M, K = x.shape; _, N = w.shape', step: 6, hw: 'roofline' },
        { text: '    # 08 Scale: fan out across 132..224 SMs / NVL72', step: 7, hw: 'scale' },
        { text: '    grid = (triton.cdiv(M, 64), triton.cdiv(N, 64))', step: 7, hw: 'scale' },
        { text: '    y = torch.empty((M, N), device="cuda")', step: 7, hw: 'scale' },
        { text: '    linear_kernel[grid](x, w, y, M, N, K, 64, 64, 32)', step: 7, hw: 'scale' },
        { text: '    return y', step: 7, hw: 'scale' },
      ],
    },
    cuda: {
      filename: 'decode_gemm.cu',
      lines: [
        { text: '#include <cuda_bf16.h>', step: null, hw: null },
        { text: '#include <cuda/barrier>', step: null, hw: null },
        { text: '', step: null, hw: null },
        { text: '__global__ void gemm_tma(', step: 0, hw: 'hbm' },
        { text: '    const CUtensorMap tmaX, const CUtensorMap tmaW,', step: 0, hw: 'hbm' },
        { text: '    __nv_bfloat16* __restrict__ Y, int M, int N, int K) {', step: 0, hw: 'hbm' },
        { text: '  // 01 HBM: TensorMap points to off-chip HBM', step: 0, hw: 'hbm' },
        { text: '  // 02 L2: shared L2 caches 128B lines across SMs', step: 1, hw: 'l2' },
        { text: '  __shared__ alignas(128) __nv_bfloat16 sX[2][BM*BK];', step: 2, hw: 'smem' },
        { text: '  __shared__ alignas(128) __nv_bfloat16 sW[2][BK*BN];', step: 2, hw: 'smem' },
        { text: '', step: null, hw: null },
        { text: '  // 04 RF / TMEM: FP32 accum (TMEM on Blackwell+)', step: 3, hw: 'rf' },
        { text: '  float acc[4] = {0.f, 0.f, 0.f, 0.f};', step: 3, hw: 'rf' },
        { text: '', step: null, hw: null },
        { text: '  for (int k = 0; k < K; k += BK) {', step: 2, hw: 'smem' },
        { text: '    // 03 SMEM/TMA: async HBM/L2 -> SMEM (skip RF)', step: 2, hw: 'smem' },
        { text: '    if (threadIdx.x == 0) {', step: 2, hw: 'smem' },
        { text: '      cp_async_bulk_tensor_2d(sX[st], &tmaX, k, m0);', step: 2, hw: 'smem' },
        { text: '      cp_async_bulk_tensor_2d(sW[st], &tmaW, n0, k);', step: 2, hw: 'smem' },
        { text: '    }', step: 2, hw: 'smem' },
        { text: '    __syncthreads();', step: 2, hw: 'smem' },
        { text: '', step: null, hw: null },
        { text: '    // 04 RF: SMEM -> 1-cycle Warp Registers', step: 3, hw: 'rf' },
        { text: '    uint32_t fragA = ldmatrix_x1(sX[st]);', step: 3, hw: 'rf' },
        { text: '    uint32_t fragB = ldmatrix_x1(sW[st]);', step: 3, hw: 'rf' },
        { text: '', step: null, hw: null },
        { text: '    // 05 Tensor Core: wgmma / tcgen05.mma (.sp)', step: 4, hw: 'tc' },
        { text: '    asm volatile("wgmma.mma_async.m64n64k16 ...");', step: 4, hw: 'tc' },
        { text: '  }', step: 4, hw: 'tc' },
        { text: '', step: null, hw: null },
        { text: '  // 06 Writeback: cast FP32 -> BF16/FP8 -> HBM', step: 5, hw: 'wb' },
        { text: '  Y[row * N + col] = __float2bfloat16(acc[0]);', step: 5, hw: 'wb' },
        { text: '}', step: 5, hw: 'wb' },
        { text: '', step: null, hw: null },
        { text: '// 07 Roofline: AI = 2*M*N*K / Bytes', step: 6, hw: 'roofline' },
        { text: '// 08 Scale: <<<grid(132..224 SMs), 128>>>', step: 7, hw: 'scale' },
        { text: 'gemm_tma<<<dim3(N/BN, M/BM), 128>>>(tmaX, tmaW, Y);', step: 7, hw: 'scale' },
      ],
    },
  };

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlightLine(text, dialect) {
    if (!text) return ' ';
    const esc = escapeHtml(text);
    const trimmed = esc.trimStart();
    if ((dialect === 'triton' && trimmed.startsWith('#')) || (dialect === 'cuda' && trimmed.startsWith('//'))) {
      return '<span class="tk-com">' + esc + '</span>';
    }
    const comMarker = dialect === 'triton' ? '  #' : ' //';
    const comIdx = esc.indexOf(comMarker);
    const codePart = comIdx >= 0 ? esc.slice(0, comIdx) : esc;
    const comPart = comIdx >= 0 ? '<span class="tk-com">' + esc.slice(comIdx) + '</span>' : '';

    let out = codePart;
    out = out.replace(/(&quot;|")([^"]*?)(")/g, '<span class="tk-str">"$2"</span>');
    const kwRegex = dialect === 'triton'
      ? /\b(import|as|def|for|in|range|return|None)\b/g
      : /\b(__global__|__shared__|__restrict__|const|void|int|float|for|if|asm|volatile|alignas)\b/g;
    out = out.replace(kwRegex, '<span class="tk-kw">$1</span>');
    out = out.replace(/(@triton\.jit|tl\.constexpr|tl\.float32|torch\.Tensor|CUtensorMap|__nv_bfloat16|uint32_t|dim3)/g, '<span class="tk-type">$1</span>');
    out = out.replace(/\b(tl\.load|tl\.dot|tl\.store|tl\.zeros|tl\.arange|tl\.program_id|cp_async_bulk_tensor_2d|ldmatrix_x1|__syncthreads|__float2bfloat16)\b/g, '<span class="tk-fn">$1</span>');
    out = out.replace(/\b(\d+\.?\d*f?)\b/g, '<span class="tk-num">$1</span>');
    return out + comPart;
  }

  return { DIALECTS, highlightLine };
})();
