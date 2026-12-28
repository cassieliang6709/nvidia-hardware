// Chapter 4 code listings: PyTorch / NCCL, Triton / DeepEP, CUDA / NVSHMEM.
// Every line is kept <= 52 chars (enforced in scripts/check.mjs) for crisp mobile & desktop display.
// Every tab covers all 6 steps: ladder, collectives, parallel, smcontention, overlap, pd.

const CH4_PYTORCH = [
  ['# 1. Scale-Up NVLink vs Scale-Out IB process group', ['ladder']],
  ['tp_pg = dist.new_group(ranks=range(8))  # NVLink', ['ladder', 'parallel']],
  ['ep_pg = dist.new_group(ranks=all_nodes) # IB RDMA', ['ladder', 'parallel']],
  ['', []],
  ['# 2. Four collective primitives (PyTorch + NCCL)', ['collectives']],
  ['dist.all_reduce(y, op=ReduceOp.SUM, group=tp_pg)', ['collectives', 'parallel']],
  ['dist.reduce_scatter_tensor(out, inp, group=tp_pg)', ['collectives', 'overlap']],
  ['dist.all_gather_into_tensor(full, shard, tp_pg)', ['collectives']],
  ['dist.all_to_all_single(recv, send, group=ep_pg)', ['collectives', 'parallel']],
  ['', []],
  ['# 4. Cap NCCL SM channels to protect GEMM TFLOPS', ['smcontention']],
  ['os.environ["NCCL_MAX_NCHANNELS"] = "8"  # vs 16-24', ['smcontention']],
  ['os.environ["NCCL_NVLS_ENABLE"] = "1"    # SHARP', ['collectives', 'smcontention']],
  ['', []],
  ['# 5. Overlap K chunks on compute + comm streams', ['overlap']],
  ['for ck in x.chunk(K, dim=0):', ['overlap']],
  ['    y_ck = ck @ W_row  # compute stream', ['overlap']],
  ['    with torch.cuda.stream(comm_s):', ['overlap']],
  ['        dist.reduce_scatter_tensor(o, y_ck, tp_pg)', ['overlap']],
  ['', []],
  ['# 6. PD Disaggregation: transfer FP8 KV Cache', ['pd']],
  ['kv_fp8 = prefill_kv.to(torch.float8_e4m3fn)', ['pd']],
  ['dist.isend(kv_fp8, dst=decode_rank)  # P -> D', ['pd']],
];

const CH4_TRITON = [
  ['# 1-2. DeepEP / Triton MoE All-to-All & NVLink', ['ladder', 'collectives']],
  ['def moe_layer(x, router, experts, ep_group):', ['parallel']],
  ['    # 3. EP Dispatch: tokens routed to E0..E3', ['parallel', 'collectives']],
  ['    recv_x, handle = deepep.dispatch(', ['collectives', 'parallel', 'smcontention']],
  ['        x, router.topk_idx, async_finish=True)', ['overlap']],
  ['    # 4. IBGDA rings NIC doorbell directly on GPU', ['smcontention']],
  ['    #    (no CPU proxy jitter; ~2 lightweight SMs)', ['smcontention']],
  ['    y_local = experts(recv_x)  # GEMM on free SMs', ['parallel', 'smcontention']],
  ['    out = deepep.combine(y_local, handle)', ['collectives', 'parallel']],
  ['', []],
  ['# 5. DualPipe: overlap Fwd/Bwd with All-to-All', ['overlap']],
  ['def dualpipe_step(f_mb, b_mb, comm_s):', ['overlap']],
  ['    with torch.cuda.stream(comm_s):', ['overlap']],
  ['        h_f = deepep.dispatch(f_mb, async_op=True)', ['overlap']],
  ['    mlp_bwd(b_mb)      # hides Fwd Dispatch', ['overlap']],
  ['    attn_fwd(h_f.wait())', ['overlap']],
  ['', []],
  ['# 6. PD Disagg: async RDMA / NVLink KV push', ['pd']],
  ['@triton.jit  # Pack FP8 KV blocks for zero-copy TX', ['pd']],
  ['def pack_kv_fp8(K_src, K_tx, scale):', ['pd']],
  ['    tl.store(K_tx, (tl.load(K_src)/scale).to(fp8))', ['pd']],
];

const CH4_CUDA_HOPPER = [
  ['// Hopper H100: NVLink 4 (450 GB/s unidir, NVL8)', ['ladder']],
  ['// 2. NVSwitch Gen3 SHARP: 1.0x wire vs 1.5x Ring', ['collectives']],
  ['multimem.ld_reduce.relaxed.sys.add.f16x2', ['collectives', 'smcontention']],
  ['    r0, [nvls_mc_ptr];  // in-switch SHARP sum', ['collectives', 'smcontention']],
  ['multimem.st.relaxed.sys.f16x2 [nvls_mc_ptr], r0;', ['collectives']],
  ['', []],
  ['// 3-4. Copy Engine DMA avoids stealing GEMM SMs', ['parallel', 'smcontention']],
  ['cudaMemcpyPeerAsync(dst, d1, src, d0, sz, comm_s);', ['ladder', 'smcontention']],
  ['', []],
  ['// 4. NVSHMEM IBGDA: GPU warp rings NIC doorbell', ['smcontention']],
  ['nvshmemx_putmem_nbi_warp(dst, src, bytes, peer);', ['collectives', 'smcontention']],
  ['nvshmem_quiet();  // wait for RDMA wire ack', ['smcontention', 'parallel']],
  ['', []],
  ['// 5. Event-chained chunked GEMM + Comm overlap', ['overlap']],
  ['for (int i = 0; i < K; ++i) {', ['overlap']],
  ['  gemm_chunk<<<grid, blk, 0, comp_s>>>(i);', ['overlap']],
  ['  cudaEventRecord(ev[i], comp_s);', ['overlap']],
  ['  cudaStreamWaitEvent(comm_s, ev[i], 0);', ['overlap']],
  ['  ncclReduceScatter(y[i], out[i], n/K, comm_s);', ['collectives', 'overlap']],
  ['}', []],
  ['// 6. PD Disagg: push FP8 KV page P -> D over IB', ['pd']],
  ['nvshmem_putmem_nbi(d_kv_fp8, p_kv_fp8, kv_sz, d);', ['pd']],
];

const CH4_CUDA_BLACKWELL = [
  ['// Blackwell B200: NVLink 5 (900 GB/s, NVL72)', ['ladder']],
  ['// (Rubin NIC/SHARP ISA undisclosed; B200 shown)', ['ladder', 'smcontention']],
  ['// 2. NVSwitch Gen4 SHARP: 50% less wire at NVL72', ['collectives']],
  ['multimem.ld_reduce.relaxed.sys.add.bf16x2', ['collectives', 'smcontention']],
  ['    r0, [nvl72_mc_ptr]; // 72-GPU switch reduce', ['collectives', 'smcontention']],
  ['multimem.st.relaxed.sys.bf16x2 [nvl72_mc_ptr], r0;', ['collectives']],
  ['', []],
  ['// 3-4. CE DMA + NVL72 fabric leaves SMs for GEMM', ['parallel', 'smcontention']],
  ['cudaMemcpyPeerAsync(dst, d1, src, d0, sz, comm_s);', ['ladder', 'smcontention']],
  ['// 4. IBGDA GPU-initiated RDMA (zero CPU proxy)', ['smcontention']],
  ['nvshmemx_putmem_nbi_warp(dst, src, bytes, peer);', ['collectives', 'smcontention']],
  ['', []],
  ['// 5. Chunked overlap / DualPipe stream sync', ['overlap']],
  ['for (int i = 0; i < K; ++i) {', ['overlap']],
  ['  tcgen05_gemm_chunk(i, comp_s);', ['overlap']],
  ['  cudaEventRecord(ev[i], comp_s);', ['overlap']],
  ['  cudaStreamWaitEvent(comm_s, ev[i], 0);', ['overlap']],
  ['  ncclReduceScatter(y[i], out[i], n/K, comm_s);', ['collectives', 'overlap']],
  ['}', []],
  ['// 6. PD Disagg inside NVL72: sub-12ms FP8 KV TX', ['pd']],
  ['cudaMemcpyPeerAsync(d_kv, d_gpu, p_kv, p_gpu, sz);', ['pd']],
];

const CH4_CODE_TABS = {
  pytorch: { name: 'PyTorch / NCCL', lines: () => CH4_PYTORCH },
  triton: { name: 'Triton / DeepEP', lines: () => CH4_TRITON },
  cuda: {
    name: 'CUDA / NVSHMEM',
    lines: (chip) => (chip.accumulator === 'rf' ? CH4_CUDA_HOPPER : CH4_CUDA_BLACKWELL),
  },
};

const CODE_TOKEN =
  /(#.*|\/\/.*)|("[^"]*")|(@[\w.]+)|\b(def|for|in|if|else|return|with|int|const|float)\b|\b(\d+(?:\.\d+)?)\b/g;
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
