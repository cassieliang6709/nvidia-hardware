// Code listings. Each line is [text, step ids it runs on]. An empty list means scaffolding.
// CUDA is an excerpt of the inline PTX a kernel issues; barrier setup and descriptors are left out.

// Shapes match the diagram everywhere: W is M x N, x is N x P (P tokens), y = W·x is M x P.
// Keep lines under about 52 characters so they clear the step badge at 1440px.

const CODE_PYTORCH = [
  ['# W: M x N, h: N x S (one column per token)', []],
  ['W = torch.load("w.pt").to("cuda")  # FP8', ['hbm']],
  ['x = h[:, -1:] if decoding else h  # P = 1 or S', ['hbm']],
  ['', []],
  ['# one line hides steps 2 to 6', []],
  ['y = W @ x', ['l2', 'smem', 'rf', 'tc', 'wb']],
  ['', []],
  ['flops = 2 * W.numel() * x.shape[1]', ['roof']],
  ['intensity = flops / W.nbytes  # FLOP/byte', ['roof']],
  ['', []],
  ['dist.all_reduce(y)  # NVLink', ['scale']],
];

const CODE_TRITON = [
  ['@triton.jit', []],
  ['def matmul(W, X, Y, N, P, BM: tl.constexpr,', []],
  ['           BN: tl.constexpr, BP: tl.constexpr):', []],
  ['    row = tl.program_id(0) * BM + tl.arange(0, BM)', []],
  ['    tok = tl.program_id(1) * BP + tl.arange(0, BP)', []],
  ['    acc = tl.zeros((BM, BP), dtype=tl.float32)', ['rf']],
  ['    for n in range(0, N, BN):', []],
  ['        k = n + tl.arange(0, BN)', []],
  ['        w = tl.load(', ['hbm', 'l2', 'smem']],
  ['            W + row[:, None] * N + k[None, :])', ['hbm', 'l2', 'smem']],
  ['        x = tl.load(', ['hbm', 'l2', 'smem']],
  ['            X + k[:, None] * P + tok[None, :])', ['hbm', 'l2', 'smem']],
  ['        acc += tl.dot(w, x)', ['tc']],
  ['    tl.store(', ['wb']],
  ['        Y + row[:, None] * P + tok[None, :], acc)', ['wb']],
  ['', []],
  ['# host side', []],
  ['(M, N), P = W.shape, X.shape[1]', ['roof']],
  ['intensity = 2 * M * N * P / (M * N)  # = 2P', ['roof']],
  ['dist.all_reduce(Y)  # NVLink', ['scale']],
];

const CUDA_HEAD = [
  ['// W: M x N, x: N x P, y: M x P', []],
  ['cudaMalloc(&W, M * N);  // FP8, 1 byte each', ['hbm']],
  ['', []],
  ['// TMA: HBM -> L2 -> shared memory', []],
  ['cp.async.bulk.tensor.2d.shared::cluster.global', ['l2', 'smem']],
  ['  .mbarrier::complete_tx::bytes', ['l2', 'smem']],
  ['  [smem], [W, {c, r}], [bar];', ['l2', 'smem']],
  ['mbarrier.try_wait.parity.shared::cta.b64', ['smem']],
  ['  ok, [bar], 0;', ['smem']],
  ['', []],
];

const CUDA_TAIL = [
  ['', []],
  ['double intensity = 2.0 * M * N * P / (M * N);', ['roof']],
  ['ncclAllReduce(y, y, M * P, ncclFloat,', ['scale']],
  ['              ncclSum, comm, stream);', ['scale']],
];

const CUDA_HOPPER = [
  ['// running sum in registers', []],
  ['float d0 = 0, d1 = 0, d2 = 0, d3 = 0;', ['rf']],
  ['wgmma.mma_async.sync.aligned.m64n8k32.f32.e4m3.e4m3', ['tc']],
  ['  {d0, d1, d2, d3}, descW, descX, 1, 1, 1;', ['tc']],
  ['wgmma.commit_group.sync.aligned;', ['tc']],
  ['wgmma.wait_group.sync.aligned 0;', ['tc']],
  ['y[i] = d0;  // same for d1 to d3', ['wb']],
];

const CUDA_BLACKWELL = [
  ['// running sum in TMEM, 32 columns', []],
  ['tcgen05.alloc.cta_group::1.sync.aligned', ['rf']],
  ['  .shared::cta.b32 [slot], 32;', ['rf']],
  ['tcgen05.mma.cta_group::1.kind::f8f6f4', ['tc']],
  ['  [tmem], descW, descX, idesc, 1;', ['tc']],
  ['tcgen05.commit.cta_group::1', ['tc']],
  ['  .mbarrier::arrive::one.b64 [bar];', ['tc']],
  ['tcgen05.ld.sync.aligned.32x32b.x1.b32 {r}, [tmem];', ['wb']],
  ['y[i] = r;', ['wb']],
];

const CODE_TABS = {
  pytorch: { name: 'PyTorch', lines: () => CODE_PYTORCH },
  triton: { name: 'Triton', lines: () => CODE_TRITON },
  cuda: {
    name: 'CUDA',
    lines: (chip) => {
      const middle = chip.accumulator === 'rf' ? CUDA_HOPPER : CUDA_BLACKWELL;
      return [...CUDA_HEAD, ...middle, ...CUDA_TAIL];
    },
  },
};

const CODE_TOKEN =
  /(#.*|\/\/.*)|("[^"]*")|(@[\w.]+)|\b(import|def|for|in|if|else|return|float|double)\b|\b(\d+(?:\.\d+)?)\b/g;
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

// A line that spans several steps advances through them on repeated clicks.
function nextStepForLine(owners, currentId) {
  const at = owners.indexOf(currentId);
  return owners[(at + 1) % owners.length];
}
