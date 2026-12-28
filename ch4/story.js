// Chapter 4 story (6 steps), real-scale anchor strip configs, and anchor notes.
// Every step follows ask -> gist -> look -> think/answer with zero baseline contradictions,
// 100% bilingual purity (zh / en), and honest Rubin undisclosed labeling.

const CH4_STEPS = [
  {
    id: 'ladder',
    name: { zh: '带宽阶梯', en: 'BW Ladder' },
    target: '.ladder-sel',
    ask: {
      zh: () => '一张卡装不下 671B 模型时，数据怎么跨卡飞，为什么通信经常反客为主？',
      en: () => 'When a 671B model won’t fit on one GPU, how does data fly across cards—and why does comm take over?',
    },
    gist: {
      zh: (v) => {
        const m = ladderMetrics(v.sizeMB, v.chipId);
        const s = m.selectedRow;
        const rubinNote =
          v.chipId === 'rubin'
            ? '（Rubin NIC / SHARP 微架构细节未公开，此处对比已公开的 NVLink 6 域内带宽）。'
            : '。';
        return (
          `单向传一张 <b>${m.sizeMB} MB</b> 激活张量：${v.chip.name} 的 ${s.short.zh} 单向带宽 <b>${num(s.unidirGBs)} GB/s</b>` +
          `（双向合计 ${num(s.bidirGBs)} GB/s），只需 <b>${num(s.timeUs, 1)} µs</b>；` +
          `而跨机 IB NDR 400G（单向 50 GB/s）要 <b>${num(m.ndrRow.timeUs, 1)} µs</b>，慢 <b>${num(s.vsNdr, 1)}×</b>` +
          `（比主机 PCIe Gen5 ×16 单向 64 GB/s 快 <b>${num(s.vsPcie, 1)}×</b>）${rubinNote}`
        );
      },
      en: (v) => {
        const m = ladderMetrics(v.sizeMB, v.chipId);
        const s = m.selectedRow;
        const rubinNote =
          v.chipId === 'rubin'
            ? ' (Rubin NIC / SHARP microarchitecture is undisclosed; only published NVLink 6 bandwidth is shown).'
            : '.';
        return (
          `Sending one <b>${m.sizeMB} MB</b> activation tensor one way takes <b>${num(s.timeUs, 1)} µs</b> on ${v.chip.name}’s ${s.short.en}` +
          ` (<b>${num(s.unidirGBs)} GB/s</b> unidir, ${num(s.bidirGBs)} GB/s bidir aggregate),` +
          ` versus <b>${num(m.ndrRow.timeUs, 1)} µs</b> on cross-node IB NDR 400G (50 GB/s unidir) — a <b>${num(s.vsNdr, 1)}×</b> gap` +
          ` (and <b>${num(s.vsPcie, 1)}×</b> faster than PCIe Gen5 ×16’s 64 GB/s unidir)${rubinNote}`
        );
      },
    },
    look: {
      zh: (v) => {
        const m = ladderMetrics(v.sizeMB, v.chipId);
        return `对比最上方橙色跨机链路（IB NDR ${num(m.ndrRow.timeUs, 1)} µs）与高亮绿色 ${v.chip.name} 域内链路（${num(m.selectedRow.timeUs, 1)} µs），再拖动下方张量大小滑块。`;
      },
      en: (v) => {
        const m = ladderMetrics(v.sizeMB, v.chipId);
        return `Compare the orange Scale-Out IB NDR bar (${num(m.ndrRow.timeUs, 1)} µs) against the green ${v.chip.name} Scale-Up bar (${num(m.selectedRow.timeUs, 1)} µs), then adjust tensor size below.`;
      },
    },
    think: {
      zh: () => '为什么官方手册写的“H100 NVLink 900 GB/s”用来算单向张量搬运时间时，必须先除以 2？NVL72 又改变了什么？',
      en: () => 'Why must we halve H100’s spec-sheet “900 GB/s NVLink” when timing a one-way tensor transfer, and what does NVL72 change?',
    },
    answer: {
      zh: () =>
        '手册标称的 900 GB/s（B200 1.8 TB/s、Rubin 3.6 TB/s）是发送 + 接收双向合计带宽；单向发一张张量只用到一半（450 / 900 / 1,800 GB/s）。' +
        '而域规模从 NVL8（8 卡）扩大到 NVL72（72 卡整机柜 NVSwitch 全互联），意味着整个 671B 模型的张量并行与专家并行都能装进高速 Scale-Up 域内，无需跨越慢 9–36× 的跨机网络。',
      en: () =>
        'Spec sheets quote aggregate bidirectional bandwidth (900 GB/s on H100, 1.8 TB/s on B200, 3.6 TB/s on Rubin); a single-direction transfer uses half (450 / 900 / 1,800 GB/s). ' +
        'Expanding the NVSwitch Scale-Up domain from NVL8 (8 GPUs) to NVL72 (72 GPUs) lets an entire 671B MoE model run TP + EP inside NVLink without hitting a 9–36× slower Scale-Out wall.',
    },
  },

  {
    id: 'collectives',
    name: { zh: '集合通信', en: 'Collectives' },
    target: '.coll-grid',
    ask: {
      zh: () => '四张卡怎么交换数据：All-Reduce、All-Gather、Reduce-Scatter 和 All-to-All 有什么区别？',
      en: () => 'How do 4 GPUs exchange tensors: All-Reduce, All-Gather, Reduce-Scatter, and All-to-All?',
    },
    gist: {
      zh: (v) => {
        const s = collectiveState(v.collOp, v.collTopo, v.collTick);
        if (v.collOp === 'allreduce') {
          if (v.collTopo === 'sharp') {
            return (
              `<b>All-Reduce（NVSwitch SHARP 网内规约）</b>只需 <b>2 跳</b>（上传交换机求和 → 组播回发），每卡只发 <b>1.0 S</b>、收 <b>1.0 S</b>：` +
              `相比 Ring 4 卡省 <b>${percent(s.traffic4.savingsVsRing, 1)}</b> 线缆流量，到 NVL72（72 卡）逼近省 <b>${percent(s.traffic72.savingsVsRing, 1)}（近 50% 流量减半）</b>！` +
              (v.collTick === 0
                ? '当前在第 0 拍初始状态，点“播放”或“单步 +1”看网内规约。'
                : `当前第 ${s.tick}/${s.maxTick} 拍。`)
            );
          }
          if (v.collTopo === 'tree') {
            return (
              `<b>All-Reduce（二叉树 Tree）</b>只需 <b>2·log₂(N) = 4 拍</b>（64 卡也只需 12 拍，远少于 Ring 的 126 拍），` +
              `小消息低延迟场景完胜 Ring；` +
              (v.collTick === 0
                ? '当前在第 0 拍初始状态，点“播放”看树状汇聚再广播。'
                : `当前第 ${s.tick}/${s.maxTick} 拍。`)
            );
          }
          return (
            `<b>All-Reduce（Ring 环形）= Reduce-Scatter（前 3 拍）+ All-Gather（后 3 拍）</b>，共 <b>2(N−1) = 6 拍</b>：` +
            `每卡发送 <b>2(N−1)/N · S = ${num(s.traffic4.sendMult, 2)} S</b>（收同样 ${num(s.traffic4.recvMult, 2)} S；大 N 如 NVL72 逼近 <b>2.0 S</b> 发 + 2.0 S 收）。` +
            (v.collTick === 0
              ? '当前在第 0 拍初始状态，点“播放”或“单步 +1”逐拍核对列和 [4, 5, 6, 9]。'
              : `当前第 ${s.tick}/${s.maxTick} 拍。`)
          );
        }
        if (v.collOp === 'reducescatter') {
          return (
            `<b>Reduce-Scatter</b> 是 Ring All-Reduce 的前半段（<b>N−1 = 3 拍</b>，每卡发 <b>0.75 S</b>）：` +
            `把四卡同名分片求和后，每张卡只保留属于自己的 1 份完整结果（GPU k 拿走 Sk）。` +
            (v.collTick === 0 ? '当前在第 0 拍初始状态。' : `当前第 ${s.tick}/${s.maxTick} 拍。`)
          );
        }
        if (v.collOp === 'allgather') {
          return (
            `<b>All-Gather</b> 是 Ring All-Reduce 的后半段（<b>N−1 = 3 拍</b>，每卡发 <b>0.75 S</b>）：` +
            `每张卡只带着自己的 1 个分片出发，沿环转发 3 拍后四卡都拼齐 [10, 20, 30, 40]。` +
            (v.collTick === 0 ? '当前在第 0 拍初始状态。' : `当前第 ${s.tick}/${s.maxTick} 拍。`)
          );
        }
        return (
          `<b>All-to-All</b> 本质是跨卡<b>矩阵转置</b>（<b>N−1 = 3 拍</b>，每卡发 <b>0.75 S</b>）：` +
          `每张卡把第 e 槽的 token 精准投递给 GPU e 上的专家，MoE 路由分发与合并全靠它。` +
          (v.collTick === 0 ? '当前在第 0 拍初始状态。' : `当前第 ${s.tick}/${s.maxTick} 拍。`)
        );
      },
      en: (v) => {
        const s = collectiveState(v.collOp, v.collTopo, v.collTick);
        if (v.collOp === 'allreduce') {
          if (v.collTopo === 'sharp') {
            return (
              `<b>All-Reduce (NVSwitch SHARP)</b> finishes in <b>2 hops</b> (reduce in switch → multicast back), sending just <b>1.0 S</b> + receiving <b>1.0 S</b> per GPU: ` +
              `<b>${percent(s.traffic4.savingsVsRing, 1)}</b> less wire traffic than Ring at N=4, approaching <b>${percent(s.traffic72.savingsVsRing, 1)} (~50% / 2× halving)</b> at NVL72! ` +
              (v.collTick === 0 ? 'At tick 0 (initial state)—press Play or Step +1.' : `Currently at tick ${s.tick}/${s.maxTick}.`)
            );
          }
          if (v.collTopo === 'tree') {
            return (
              `<b>All-Reduce (Binary Tree)</b> completes in <b>2·log₂(N) = 4 ticks</b> (only 12 hops at N=64 vs Ring’s 126), winning on latency-bound small messages. ` +
              (v.collTick === 0 ? 'At tick 0 (initial state)—press Play to trace reduce + broadcast.' : `Currently at tick ${s.tick}/${s.maxTick}.`)
            );
          }
          return (
            `<b>Ring All-Reduce = Reduce-Scatter (ticks 1–3) + All-Gather (ticks 4–6)</b> in <b>2(N−1) = 6 ticks</b>: ` +
            `each GPU sends <b>2(N−1)/N · S = ${num(s.traffic4.sendMult, 2)} S</b> and receives ${num(s.traffic4.recvMult, 2)} S (approaching <b>2.0 S</b> each way at NVL72). ` +
            (v.collTick === 0 ? 'At tick 0—press Play or Step +1 to verify sums [4, 5, 6, 9] by eye.' : `Currently at tick ${s.tick}/${s.maxTick}.`)
          );
        }
        if (v.collOp === 'reducescatter') {
          return (
            `<b>Reduce-Scatter</b> is the first half of Ring All-Reduce (<b>N−1 = 3 ticks</b>, <b>0.75 S</b> send per GPU): ` +
            `it sums matching shards across all GPUs so GPU k ends up owning only its reduced shard Sk. ` +
            (v.collTick === 0 ? 'At tick 0 (initial state).' : `Currently at tick ${s.tick}/${s.maxTick}.`)
          );
        }
        if (v.collOp === 'allgather') {
          return (
            `<b>All-Gather</b> is the second half of Ring All-Reduce (<b>N−1 = 3 ticks</b>, <b>0.75 S</b> send per GPU): ` +
            `each GPU starts with one shard and collects [10, 20, 30, 40] after 3 ring hops. ` +
            (v.collTick === 0 ? 'At tick 0 (initial state).' : `Currently at tick ${s.tick}/${s.maxTick}.`)
          );
        }
        return (
          `<b>All-to-All</b> is a distributed <b>matrix transpose</b> (<b>N−1 = 3 ticks</b>, <b>0.75 S</b> send per GPU): ` +
          `every GPU routes slot e directly to Expert e on GPU e—the core engine of MoE Dispatch & Combine. ` +
          (v.collTick === 0 ? 'At tick 0 (initial state).' : `Currently at tick ${s.tick}/${s.maxTick}.`)
        );
      },
    },
    look: {
      zh: () => '点“播放”或“单步 +1”，盯着四卡数字逐拍相加、收集或转置；在 All-Reduce 下切换 Ring / Tree / NVSwitch SHARP 对比线缆流量。',
      en: () => 'Press Play or Step +1 to watch the 4×4 numbers sum, gather, or transpose tick-by-tick; under All-Reduce compare Ring, Tree, and NVSwitch SHARP.',
    },
    think: {
      zh: () => '同样是 All-Reduce，为什么 NVSwitch SHARP 在大集群能把每张卡的链路流量几乎砍半？',
      en: () => 'For the same All-Reduce, why does NVSwitch SHARP cut per-GPU wire traffic nearly in half at large N?',
    },
    answer: {
      zh: () =>
        'Ring 必须先做一遍 Reduce-Scatter（发 (N−1)/N·S），再做一遍 All-Gather（再发 (N−1)/N·S），每卡总发送量逼近 2.0 S；' +
        '而 NVSwitch SHARP 直接在交换机芯片里的 ALU 做加法，每卡只需发 1.0 S 上去，再接收交换机硬件组播回来的 1.0 S 最终结果——4 卡省 33.3%，到 NVL72（72 卡）实省 49.3%（接近减半）。',
      en: () =>
        'Ring passes data twice—Reduce-Scatter plus All-Gather—so each GPU sends 2(N−1)/N · S (approaching 2.0 S at large N). ' +
        'NVSwitch SHARP performs the sum inside switch silicon: each GPU sends only 1.0 S up and receives 1.0 S multicast back—saving 33.3% at N=4 and 49.3% (~50% / 2×) at NVL72.',
    },
  },

  {
    id: 'parallel',
    name: { zh: 'TP/PP/EP', en: 'TP / PP / EP' },
    target: '.par-hotspot',
    ask: {
      zh: () => 'TP、PP、EP 三种并行怎么切分 Transformer，各自的通信热点在哪？',
      en: () => 'How do TP, PP, and EP slice a Transformer—and where does each stall?',
    },
    gist: {
      zh: (v) => {
        const m = parallelMetrics(v.parMode, v.chipId, v.ppMicrobatches, v.epSkew);
        if (v.parMode === 'tp') {
          return (
            `<b>TP（张量并行）</b>把每层 Attention 和 FFN 权重按列/行切到 4 卡，每层关键路径上必须跑 <b>2 次同步 All-Reduce</b>：` +
            `${v.chip.name} ${m.spec.nvlinkGen} 域内仅需 <b>${num(m.tpNvlinkLayerUs, 1)} µs/层</b>，` +
            `一旦跨出域走 IB NDR 400G 会暴涨到 <b>${num(m.tpNdrLayerUs, 0)} µs/层</b>（慢 <b>${num(m.tpSlowdownRatio, 1)}×</b>）——所以 TP 必须死守 NVLink 域内！`
          );
        }
        if (v.parMode === 'pp') {
          if (v.ppMicrobatches === 4) {
            return (
              `<b>PP（流水线并行）</b>把层按阶段切到 4 张卡，卡间只传轻量点对点激活；` +
              `但在当前基线 <b>m = 4</b> 个微批次下，1F1B 流水线气泡 (p−1)/(m+p−1) 高达 <b>${percent(m.ppBubble, 1)}</b>（仅 ${percent(m.ppActive, 1)} 时间在干活），切换 m = 8 或 16 看气泡怎么被压扁。`
            );
          }
          return (
            `<b>PP（流水线并行）</b>把微批次增加到 <b>m = ${m.ppMicrobatches}</b> 后，1F1B 气泡从 m=4 基线的 <b>${percent(m.ppBaseBubble, 1)}</b> 压低到 <b>${percent(m.ppBubble, 1)}</b>` +
            `（有效算力占比升至 <b>${percent(m.ppActive, 1)}</b>），代价是首阶段需要暂存更多前向激活。`
          );
        }
        if (v.epSkew === 'balanced') {
          return (
            `<b>EP（专家并行）</b>把 4 个 MoE 专家分到 4 卡，经 <b>All-to-All Dispatch + Combine</b> 交换 token：` +
            `当前处于<b>负载均衡基线</b>（每专家恰好 4 个 token），无慢卡拖尾，4 卡有效利用率 <b>100%</b>（0% 等待浪费）。切换“热点倾斜”看木桶效应！`
          );
        }
        return (
          `<b>EP（专家并行）遭遇热点倾斜</b>：GPU 1 上的 E1 涌入 <b>10/16（62.5%）</b> 个 token，是均值的 <b>${num(m.epStragglerMult, 1)}×</b>！` +
          `其余 3 张卡做完后只能在 Combine 栅栏前干等，整组 4 卡平均算力利用率骤降到 <b>${percent(m.epUtil, 1)}</b>（<b>${percent(m.epIdleShare, 1)}</b> 算力白白空转）。`
        );
      },
      en: (v) => {
        const m = parallelMetrics(v.parMode, v.chipId, v.ppMicrobatches, v.epSkew);
        if (v.parMode === 'tp') {
          return (
            `<b>TP (Tensor Parallelism)</b> shards every Attention and FFN weight across 4 GPUs, forcing <b>2 synchronous All-Reduces per layer</b> on the critical path: ` +
            `<b>${num(m.tpNvlinkLayerUs, 1)} µs/layer</b> on ${v.chip.name}’s ${m.spec.nvlinkGen} vs <b>${num(m.tpNdrLayerUs, 0)} µs/layer</b> over IB NDR 400G (<b>${num(m.tpSlowdownRatio, 1)}×</b> slower)—so TP must stay inside NVLink!`
          );
        }
        if (v.parMode === 'pp') {
          if (v.ppMicrobatches === 4) {
            return (
              `<b>PP (Pipeline Parallelism)</b> splits layers into 4 stages with cheap P2P handoffs, ` +
              `but at the baseline <b>m = 4</b> microbatches, the 1F1B bubble (p−1)/(m+p−1) stalls <b>${percent(m.ppBubble, 1)}</b> of GPU time (only ${percent(m.ppActive, 1)} active). Switch to m = 8 or 16 to shrink it.`
            );
          }
          return (
            `<b>PP (Pipeline Parallelism)</b> with <b>m = ${m.ppMicrobatches}</b> microbatches cuts the 1F1B bubble from the m=4 baseline of <b>${percent(m.ppBaseBubble, 1)}</b> down to <b>${percent(m.ppBubble, 1)}</b> ` +
            `(<b>${percent(m.ppActive, 1)}</b> active compute), at the cost of holding more in-flight activations.`
          );
        }
        if (v.epSkew === 'balanced') {
          return (
            `<b>EP (Expert Parallelism)</b> places one MoE expert per GPU with <b>All-to-All Dispatch + Combine</b>: ` +
            `at this <b>balanced baseline</b> (4 tokens per expert), all 4 GPUs finish together at <b>100%</b> utilization (0% straggler idle). Toggle Skewed Hot Expert to see the straggler wall!`
          );
        }
        return (
          `<b>EP Straggler Wall</b>: Expert E1 on GPU 1 absorbs <b>10/16 (62.5%)</b> tokens—<b>${num(m.epStragglerMult, 1)}×</b> the average load! ` +
          `GPUs 0, 2, and 3 stall at the Combine barrier, slashing cluster utilization to <b>${percent(m.epUtil, 1)}</b> (<b>${percent(m.epIdleShare, 1)}</b> compute wasted waiting).`
        );
      },
    },
    look: {
      zh: () => '切换上方 TP / PP / EP 标签：在 PP 下切换微批次数 m = 4 / 8 / 16 观察灰色气泡收缩；在 EP 下切换“负载均衡 / 热点倾斜”看橙色慢卡栅栏。',
      en: () => 'Switch between TP, PP, and EP above: test m = 4 / 8 / 16 under PP to watch gray bubbles shrink, and toggle Balanced vs Skewed under EP to see the straggler barrier.',
    },
    think: {
      zh: () => '为什么 DeepSeek-V3 等超大 MoE 模型宁愿用跨机 EP + 轻量负载均衡损失，也不把 TP 跨出 8 卡节点？',
      en: () => 'Why do frontier MoE models like DeepSeek-V3 run EP across nodes with load balancing instead of stretching TP past an 8-GPU node?',
    },
    answer: {
      zh: () =>
        'TP 每层有 2 次强同步 All-Reduce 踩在主计算路径上，跨机 IB NDR 带宽比 NVLink 慢 9–36×，延迟直接吞没算力；' +
        '而 EP 的 All-to-All 只搬运被路由到的稀疏 token（例如 Top-8/256），且更容易与 Attention/Shared-Expert 计算重叠（见第 5 步 DualPipe），只要控住热点倾斜就能高效扩展到数十上百张卡。',
      en: () =>
        'TP puts two blocking All-Reduces on every layer’s critical path, where a 9–36× slower cross-node IB link destroys MFU. ' +
        'EP All-to-All moves only sparse routed tokens and overlaps cleanly with Attention/MLP compute (Step 5 DualPipe)—scaling across dozens or hundreds of GPUs once hot-expert skew is controlled.',
    },
  },

  {
    id: 'smcontention',
    name: { zh: 'SM 争抢', en: 'SM Contention' },
    target: '.sm-grid-box',
    ask: {
      zh: () => '通信不是走独立网口吗，为什么还会“抢”走 GPU 的 GEMM 算力？',
      en: () => 'If NVLink and RDMA have dedicated links, why does communication steal GEMM TFLOPS?',
    },
    gist: {
      zh: (v) => {
        const m = smContentionMetrics(v.chipId, v.smStrat, v.ncclSMs);
        const rubinTag = m.rubinUndisclosed ? '（Rubin 默认 NCCL 通道与 NIC/IBGDA 微架构未公开，此处沿用同模型演示）' : '';
        if (v.smStrat === 'nccl_sm') {
          return (
            `<b>传统 NCCL SM Kernel</b> 需要常驻占用 <b>${m.commSMs} / ${m.totalSMs} 个 SM（${percent(m.smLossShare, 1)}）</b>来跑规约与搬运 Warp，` +
            `${v.chip.name} 留给并发 GEMM 的有效 FP8 算力直接少掉 <b>${num(m.lostFp8Tflops, 0)} TFLOPS</b>（仅剩 ${num(m.effFp8Tflops, 0)} / ${num(m.peakFp8Tflops, 0)} TFLOPS）${rubinTag}。`
          );
        }
        if (v.smStrat === 'ce_sharp') {
          return (
            `<b>Copy Engine (CE) + NVSwitch SHARP</b> 把点对点 DMA 交给专用搬运引擎、把加法交给交换机硅片：` +
            `仅需 <b>0–2 个 SM</b>（按 ${m.commSMs} SM 计，占 ${percent(m.smLossShare, 1)}），比 16-SM NCCL 抢回 <b>${m.reclaimedSMs} 个 SM</b>，GEMM 保住 <b>${percent(m.gemmShare, 1)}</b> 峰值算力${rubinTag}。`
          );
        }
        return (
          `<b>DeepEP / NVSHMEM IBGDA（GPU 直驱 RDMA）</b>让 GPU Warp 直接敲响网卡门铃，绕过 CPU 代理线程：` +
          `仅用 <b>${m.commSMs} 个轻量 SM</b>（留出 <b>${percent(m.gemmShare, 1)}</b> 算力给 GEMM），示意模型下把 MoE 低延迟 Decode 启动抖动从 ~24 µs 压到 <b>~${m.launchJitterUs} µs</b>${rubinTag}。`
        );
      },
      en: (v) => {
        const m = smContentionMetrics(v.chipId, v.smStrat, v.ncclSMs);
        const rubinTag = m.rubinUndisclosed ? ' (Rubin default NCCL channels & NIC/IBGDA details are undisclosed; modeled with Rubin’s 224 SMs)' : '';
        if (v.smStrat === 'nccl_sm') {
          return (
            `<b>Classic NCCL SM Kernels</b> reserve <b>${m.commSMs} of ${m.totalSMs} SMs (${percent(m.smLossShare, 1)})</b> for copy and reduction warps, ` +
            `directly shaving <b>${num(m.lostFp8Tflops, 0)} TFLOPS</b> off ${v.chip.name}’s concurrent FP8 GEMM peak (leaving ${num(m.effFp8Tflops, 0)} / ${num(m.peakFp8Tflops, 0)} TFLOPS)${rubinTag}.`
          );
        }
        if (v.smStrat === 'ce_sharp') {
          return (
            `<b>Copy Engine (CE) + NVSwitch SHARP</b> offloads P2P DMA to hardware copy engines and sums inside switch silicon: ` +
            `only <b>0–2 SMs</b> needed (modeled at ${m.commSMs}, ${percent(m.smLossShare, 1)}), reclaiming <b>${m.reclaimedSMs} SMs</b> vs 16-SM NCCL and keeping <b>${percent(m.gemmShare, 1)}</b> of GEMM compute${rubinTag}!`
          );
        }
        return (
          `<b>DeepEP / NVSHMEM IBGDA</b> lets GPU warps ring InfiniBand NIC doorbells directly without a CPU proxy thread: ` +
          `using just <b>${m.commSMs} lightweight SMs</b> (preserving <b>${percent(m.gemmShare, 1)}</b> GEMM capacity) while cutting illustrative MoE Decode launch jitter from ~24 µs down to <b>~${m.launchJitterUs} µs</b>${rubinTag}.`
        );
      },
    },
    look: {
      zh: (v) => `观察 ${v.chip.name} 整片 ${v.chip.sms} 颗 SM 网格里的橙色通信占格；拖动 NCCL SM 滑块，再切换到 Copy Engine + SHARP 或 DeepEP IBGDA 看橙格瞬间清空。`,
      en: (v) => `Watch the orange comm SMs inside ${v.chip.name}’s ${v.chip.sms}-SM grid; drag the NCCL SM slider, then switch to Copy Engine + SHARP or DeepEP IBGDA to reclaim those SMs.`,
    },
    think: {
      zh: () => '如果把通信卸载给 Copy Engine 这么好，为什么训练和推理框架里仍然经常看到 NCCL 占 SM，甚至 DeepSeek-V3 要专门为通信留 20 个 SM？',
      en: () => 'If Copy Engine offload saves so many SMs, why do NCCL kernels still claim SMs—and why did DeepSeek-V3 explicitly dedicate 20 SMs to comm?',
    },
    answer: {
      zh: () =>
        '纯 Copy Engine 只会“原样搬运”，不会做归约加法，也无法执行 MoE All-to-All 所需的动态 token 打包/路由索引；' +
        '在没有 SHARP 硬件覆盖跨机 RDMA 时，必须由 SM 里的 Warp 完成打包、规约与 IBGDA 门铃触发。DeepSeek-V3 正是权衡后精确拨出 20/132 个 SM 跑全异步通信，换取剩余 112 个 SM 几乎零停顿地满载跑 GEMM。',
      en: () =>
        'Copy Engines only move contiguous bytes—they cannot run reduction math or pack dynamic MoE All-to-All token indices. ' +
        'For cross-node RDMA where NVSwitch SHARP does not reach, GPU warps must handle packing and IBGDA doorbells. DeepSeek-V3 explicitly budgets 20/132 SMs for asynchronous comm so the remaining 112 SMs run GEMM nearly stall-free.',
    },
  },

  {
    id: 'overlap',
    name: { zh: '计算通信重叠', en: 'Overlap & DualPipe' },
    target: '.ov-timeline',
    ask: {
      zh: () => '怎么把通信藏进计算后面：分块流水线（Chunked Overlap）与 DualPipe 怎么做到的？',
      en: () => 'How do we hide communication behind compute: Chunked Overlap and DualPipe?',
    },
    gist: {
      zh: (v) => {
        const m = overlapMetrics(v.ovMode, v.ovChunks);
        if (v.ovMode === 'dualpipe') {
          return (
            `<b>DualPipe（DeepSeek-V3 双向流水线）</b>让前向微批次与反向微批次双向交错：` +
            `Attention / MLP 计算（${m.tComp} µs）与 All-to-All Dispatch / Combine（${m.tComm} µs）双流互掩，` +
            `总耗时从串行基线 <b>${m.serialUs} µs</b> 压到 <b>${m.makespanUs} µs</b>（提速 <b>${num(m.speedup, 2)}×</b>），隐藏 <b>${percent(m.hiddenShare, 1)}</b> 跨机通信！`
          );
        }
        if (m.chunks === 1) {
          return (
            `当前处于<b>串行基线（1 块未切分）</b>：必须等全部 <b>${m.tComp} µs</b> GEMM 算完才能启动 <b>${m.tComm} µs</b> Reduce-Scatter，` +
            `总耗时 <b>${m.serialUs} µs</b>，<b>100%</b> 通信时间暴露在外（提速 <b>1.00×</b>）。把切块数调到 2 / 4 / 8 看两条流开始重叠！`
          );
        }
        return (
          `把张量切成 <b>${m.chunks} 块</b>后，第 0 块刚算完就立刻发往通信流，与后续计算并行：` +
          `总耗时从串行基线 <b>${m.serialUs} µs</b> 降到 <b>${num(m.makespanUs, 0)} µs</b>（提速 <b>${num(m.speedup, 2)}×</b>），` +
          `通信暴露率降到 <b>${percent(m.exposedShare, 1)}</b>（含 ${m.launchOverheadUs} µs 切块启动开销）。`
        );
      },
      en: (v) => {
        const m = overlapMetrics(v.ovMode, v.ovChunks);
        if (v.ovMode === 'dualpipe') {
          return (
            `<b>DualPipe (DeepSeek-V3 Bidirectional Pipeline)</b> pairs a forward microbatch with a backward microbatch: ` +
            `Attention/MLP compute (${m.tComp} µs) hides cross-node All-to-All Dispatch/Combine (${m.tComm} µs) in both directions, ` +
            `cutting wall time from <b>${m.serialUs} µs</b> to <b>${m.makespanUs} µs</b> (<b>${num(m.speedup, 2)}×</b> speedup, <b>${percent(m.hiddenShare, 1)}</b> comm hidden)!`
          );
        }
        if (m.chunks === 1) {
          return (
            `At this <b>serial baseline (1 unchunked block)</b>, all <b>${m.tComp} µs</b> of GEMM finish before <b>${m.tComm} µs</b> of Reduce-Scatter even starts—` +
            `<b>${m.serialUs} µs</b> total with <b>100%</b> communication exposed (<b>1.00×</b>). Increase chunks to 2 / 4 / 8 to watch the two streams overlap!`
          );
        }
        return (
          `Splitting into <b>${m.chunks} chunks</b> launches chunk 0’s Reduce-Scatter while chunks 1..${m.chunks - 1} are still computing: ` +
          `wall time drops from the <b>${m.serialUs} µs</b> serial baseline to <b>${num(m.makespanUs, 0)} µs</b> (<b>${num(m.speedup, 2)}×</b> speedup), ` +
          `cutting exposed comm to <b>${percent(m.exposedShare, 1)}</b> (including ${m.launchOverheadUs} µs chunk launch overhead).`
        );
      },
    },
    look: {
      zh: () => '盯着时间轴上绿蓝“计算流”与橙色“通信流”的垂直重叠区间：把切块数从 1 拖到 4 再到 8，观察 8 块时启动开销如何造成收益递减，再切到 DualPipe。',
      en: () => 'Watch the vertical overlap between the compute lane and orange comm lane: drag chunks from 1 → 4 → 8 to see launch overhead create diminishing returns, then switch to DualPipe.',
    },
    think: {
      zh: () => '是不是把张量切得越细（比如 64 块）重叠效果就越好？为什么存在最优切块数？',
      en: () => 'Does slicing into ever more chunks (say 64) always improve overlap—why is there a sweet spot?',
    },
    answer: {
      zh: () =>
        '不是。每多切 1 块就会增加一次 Kernel 启动、Event 同步和通信包头开销（本图按每增 1 块 +4 µs 建模），而且单个 GEMM 分块变小后会导致 Tensor Core 波次利用率下降、带宽打不满。' +
        '生产中通常 2–4 块就接近最优；跨机 MoE 则用 DualPipe 把整段前/反向计算拿来掩盖通信，避免过度切碎单个 GEMM。',
      en: () =>
        'No. Each extra chunk adds kernel launch, CUDA event sync, and network framing overhead (+4 µs per extra chunk here), while tiny GEMM tiles under-utilize Tensor Core waves and link bandwidth. ' +
        'In practice 2–4 chunks hit the sweet spot; for cross-node MoE, DualPipe overlaps whole forward/backward blocks instead of over-fragmenting GEMMs.',
    },
  },

  {
    id: 'pd',
    name: { zh: 'PD 分离收束', en: 'PD Disaggregation' },
    target: '.pd-stage-box',
    ask: {
      zh: () => '全站收束：为什么 Prefill 和 Decode 必须拆到不同 GPU 池（PD 分离）？',
      en: () => 'Series Synthesis: Why split Prefill and Decode onto separate GPU pools (PD Disaggregation)?',
    },
    gist: {
      zh: (v) => {
        const m = pdMetrics(v.chipId, v.pdMode, v.pdSeqK, v.pdKvPrec, v.pdFabric);
        const precLbl = v.pdKvPrec === 'fp8' ? 'FP8 (1B)' : 'FP16 (2B)';
        if (v.pdMode === 'colocated') {
          if (m.sloViolated) {
            return (
              `当前处于<b>混部同卡基线（Colocated）</b>：无跨池 KV 传输（<b>0 ms</b>），但每来一条 ${m.seqK}K 新请求的 Prefill（线性层约 ${num(m.prefillComputeMs, 1)} ms）就会抢占整组算力，` +
              `把在线 Decode 用户的 P99 ITL 从 ${num(m.baseItlMs, 1)} ms 顶爆到 <b>${num(m.itlP99Ms, 1)} ms</b>（远超 ${m.itlSloMs} ms SLO）！切到“PD 分离”看算存解耦。`
            );
          }
          return (
            `当前处于<b>混部同卡基线（Colocated）</b>：无跨池 KV 传输（<b>0 ms</b>），短上下文下 P99 ITL 为 <b>${num(m.itlP99Ms, 1)} ms</b>（尚在 ${m.itlSloMs} ms SLO 内），` +
            `但每来一条 ${m.seqK}K Prefill 仍会把 Decode 延迟从 <b>${num(m.baseItlMs, 1)} ms</b> 瞬间拉高到 <b>${num(m.itlP99Ms, 1)} ms</b>——调高上下文到 32K/64K 即可看到它击穿 SLO！`
          );
        }
        const nvl8Note =
          m.fabricId === 'nvlink' && !m.fabric.inDomainPd
            ? '（注：H100 NVL8 整机共 8 卡，两组 TP8 跨节点仍需 IB，此处按同域 NVLink 4 带宽示意；NVL72 才可同域容纳两组 TP8）'
            : '';
        return (
          `<b>PD 分离（Disaggregated）</b>把算力受限的 Prefill（Ch1）与带宽受限的 Decode 拆到独立 TP8 池：` +
          `Decode P99 ITL 稳在 <b>${num(m.itlP99Ms, 1)} ms</b>（轻松达标 ${m.itlSloMs} ms SLO）；` +
          `8 卡各自并行经独立 ${m.fabric.name.zh} 通道（共 ${num(m.aggUnidirGBs)} GB/s）传 1/8 分片（${num(m.perGpuKvGB, 2)} GB/卡，总 KV ${num(m.kvGB, 2)} GB ${precLbl}），只需 <b>${num(m.kvTransferMs, 2)} ms</b>` +
          (v.pdKvPrec === 'fp16'
            ? `（切到 FP8 KV 可立刻减半到 ${num(m.fp8TransferMs, 2)} ms）${nvl8Note}。`
            : `（相比 FP16 的 ${num(m.fp16TransferMs, 2)} ms 已减半）${nvl8Note}。`)
        );
      },
      en: (v) => {
        const m = pdMetrics(v.chipId, v.pdMode, v.pdSeqK, v.pdKvPrec, v.pdFabric);
        const precLbl = v.pdKvPrec === 'fp8' ? 'FP8 (1B)' : 'FP16 (2B)';
        if (v.pdMode === 'colocated') {
          if (m.sloViolated) {
            return (
              `At this <b>Colocated baseline</b>, KV transfer is <b>0 ms</b> (same GPUs), but each arriving ${m.seqK}K Prefill (~${num(m.prefillComputeMs, 1)} ms linear-layer compute) hijacks compute and ` +
              `spikes active Decode P99 ITL from ${num(m.baseItlMs, 1)} ms to <b>${num(m.itlP99Ms, 1)} ms</b> (blowing past the ${m.itlSloMs} ms SLO)! Switch to PD Disaggregated to decouple them.`
            );
          }
          return (
            `At this <b>Colocated baseline</b>, KV transfer is <b>0 ms</b> and short-context P99 ITL (<b>${num(m.itlP99Ms, 1)} ms</b>) stays under the ${m.itlSloMs} ms SLO—` +
            `yet each arriving ${m.seqK}K Prefill still spikes Decode latency from <b>${num(m.baseItlMs, 1)} ms</b> to <b>${num(m.itlP99Ms, 1)} ms</b> (raise context to 32K/64K to see it breach SLO!).`
          );
        }
        const nvl8Note =
          m.fabricId === 'nvlink' && !m.fabric.inDomainPd
            ? ' (Note: H100 NVL8 has 8 GPUs total, so 2×TP8 spans nodes over IB; NVL72 fits both TP8 pools inside one NVLink domain)'
            : '';
        return (
          `<b>PD Disaggregated</b> splits compute-bound Prefill (Ch1) and HBM-bound Decode onto separate TP8 pools: ` +
          `Decode P99 ITL stays smooth at <b>${num(m.itlP99Ms, 1)} ms</b> (under the ${m.itlSloMs} ms SLO), ` +
          `while all 8 GPUs ship their 1/8 KV shard (${num(m.perGpuKvGB, 2)} GB/GPU; ${num(m.kvGB, 2)} GB ${precLbl} total) in parallel over 8× ${m.fabric.name.en} rails (${num(m.aggUnidirGBs)} GB/s agg) in <b>${num(m.kvTransferMs, 2)} ms</b>` +
          (v.pdKvPrec === 'fp16'
            ? ` (FP8 KV halves this to ${num(m.fp8TransferMs, 2)} ms)${nvl8Note}.`
            : ` (halved from FP16’s ${num(m.fp16TransferMs, 2)} ms)${nvl8Note}.`)
        );
      },
    },
    look: {
      zh: () => '先切到“PD 分离”看 Decode ITL 尖峰被抹平；再把 KV 精度从 FP16 切到 FP8（呼应 Ch3）、把互连切到域内 NVLink，看 8 路并行 KV 传输耗时跌到毫秒级！',
      en: () => 'Switch to PD Disaggregated to flatten the Decode ITL spike; then flip KV from FP16 to FP8 (Ch3 callback) and switch fabric to NVLink to watch 8-rail KV transfer collapse!',
    },
    think: {
      zh: () => '把四章串起来：为什么说 Ch1 Roofline、Ch2 SM、Ch3 FP8 KV 和 Ch4 NVLink/RDMA 共同决定了 PD 分离能不能落地？',
      en: () => 'Tying all 4 chapters together: how do Ch1 Roofline, Ch2 SMs, Ch3 FP8 KV, and Ch4 NVLink/RDMA jointly make PD Disaggregation work?',
    },
    answer: {
      zh: () =>
        'Ch1 告诉我们 Prefill 受算力限制、Decode 受 HBM 带宽限制，混部必然互相拖累；Ch2 帮两个池子各自压榨满 Tensor Core 与访存；' +
        'Ch3 的 FP8 KV Cache 直接把跨池搬运的 KV 字节数砍半；Ch4 的高带宽 RDMA（IB XDR）或 NVLink 5/6 NVL72 域内直传把 KV 搬运压到几毫秒甚至亚毫秒级，彻底消除了 PD 分离的通信税。',
      en: () =>
        'Ch1 showed why Prefill is compute-bound while Decode is HBM-bound—colocating them hurts both. Ch2 maximizes kernel efficiency inside each pool. ' +
        'Ch3’s FP8 KV Cache cuts the bytes shipped between pools in half, and Ch4’s fast RDMA (IB XDR) or intra-rack NVLink 5/6 NVL72 shrinks KV transfer to milliseconds—or sub-millisecond—making PD Disaggregation pay off.',
    },
  },
];

// ---------- Real-Scale Anchor Strip per Step ----------
const CH4_ANCHORS = {
  ladder: [
    {
      label: { zh: 'NVLink 单向 / 双向', en: 'NVLink Unidir / Bidir' },
      value: (id) => CH4_CHIP_SPECS[id].nvlinkUnidirGBs,
      text: (v, id) => `${num(v)} / ${num(CH4_CHIP_SPECS[id].nvlinkBidirGBs)} GB/s`,
    },
    {
      label: { zh: 'Scale-Up 全互联域', en: 'Scale-Up Domain' },
      value: (id) => CH4_CHIP_SPECS[id].domainGPUs,
      text: (v, id) => `${v} GPUs (${CH4_CHIP_SPECS[id].domainName})`,
    },
  ],
  collectives: [
    {
      label: { zh: 'NVSwitch SHARP', en: 'NVSwitch SHARP' },
      value: (id) => (CH4_CHIP_SPECS[id].sharpGen ? CH4_CHIP_SPECS[id].domainGPUs : null),
      text: (_, id) => CH4_CHIP_SPECS[id].sharpGen,
    },
    {
      label: { zh: '域内每卡单向带宽', en: 'Per-GPU Unidir BW' },
      value: (id) => CH4_CHIP_SPECS[id].nvlinkUnidirGBs,
      text: (v) => `${num(v)} GB/s`,
    },
  ],
  parallel: [
    {
      label: { zh: '无跨机 TP/EP 上限', en: 'Max In-Domain GPUs' },
      value: (id) => CH4_CHIP_SPECS[id].domainGPUs,
      text: (v, id) => `${v} GPUs (${CH4_CHIP_SPECS[id].domainName})`,
    },
    {
      label: { zh: '单层 TP4 NVLink 耗时', en: 'TP4 Layer Comm (NVLink)' },
      value: (id) => Math.round(parallelMetrics('tp', id, 4, 'balanced').tpNvlinkLayerUs * 10) / 10,
      text: (v) => `${num(v, 1)} µs`,
    },
  ],
  smcontention: [
    {
      label: { zh: '芯片总 SM 数', en: 'Total SMs' },
      value: (id) => CHIPS[id].sms,
      text: (v) => `${v} SMs`,
    },
    {
      label: { zh: '16-SM NCCL 占比', en: '16-SM NCCL Share' },
      value: (id) => (CH4_CHIP_SPECS[id].defaultNcclSMs === null ? null : (16 / CHIPS[id].sms) * 100),
      text: (v) => `${num(v, 1)}%`,
    },
  ],
  overlap: [
    {
      label: { zh: 'FP8 稠密算力', en: 'Dense FP8 Peak' },
      value: (id) => CHIPS[id].fp8 * 1000,
      text: (v) => `${num(v, 0)} TFLOPS`,
    },
    {
      label: { zh: 'NVLink 单向带宽', en: 'NVLink Unidir BW' },
      value: (id) => CH4_CHIP_SPECS[id].nvlinkUnidirGBs,
      text: (v) => `${num(v)} GB/s`,
    },
  ],
  pd: [
    {
      label: { zh: 'HBM 显存与带宽', en: 'HBM Capacity & BW' },
      value: (id) => CHIPS[id].bwTBs,
      text: (v, id) => `${CHIPS[id].hbmGB} GB · ${v} TB/s`,
    },
    {
      label: { zh: 'Scale-Up 域与单向 NVLink', en: 'Domain & Unidir NVLink' },
      value: (id) => CH4_CHIP_SPECS[id].nvlinkUnidirGBs,
      text: (v, id) => `${CH4_CHIP_SPECS[id].domainName} · ${num(v)} GB/s`,
    },
  ],
};

const CH4_ANCHOR_NOTES = {
  ladder: {
    zh: '注：H100 (NVLink 4)、B200 (NVLink 5)、Rubin (NVLink 6) 的双向合计带宽分别为 900 / 1,800 / 3,600 GB/s，单向有效传输带宽为一半；Rubin 配套 NIC 规格未公开。',
    en: 'Note: Aggregate bidirectional NVLink bandwidth is 900 / 1,800 / 3,600 GB/s on H100 / B200 / Rubin (unidirectional transfer uses half); Rubin NIC details are undisclosed.',
  },
  collectives: {
    zh: '注：H100 的第 3 代 NVSwitch（NVLink SHARP）与 B200 的 NVLink Switch（FP8 SHARP）支持网内规约，NVL72 下每卡流量比 Ring 降低近 50%；Rubin SHARP 细节未公开。',
    en: 'Note: H100’s 3rd-gen NVSwitch (NVLink SHARP) and B200’s NVLink Switch (FP8 SHARP) cut per-GPU wire traffic by ~50% vs Ring at NVL72; Rubin SHARP details are undisclosed.',
  },
  parallel: {
    zh: '注：TP4 单层耗时按 2048 token × 8192 hidden × BF16（33.55 MB 激活，2 次 Ring All-Reduce）计算。NVL72 允许在单机柜内直接做大范围 TP+EP。',
    en: 'Note: TP4 per-layer latency models 2048 tokens × 8192 hidden × BF16 (33.55 MB activation, 2 Ring All-Reduces). NVL72 keeps wide TP+EP inside one rack.',
  },
  smcontention: {
    zh: '注：H100 共 132 SM，B200 共 148 SM，Rubin 共 224 SM。Rubin 的默认 NCCL 通道数与 IBGDA/NIC 细节未公开。',
    en: 'Note: Total SM counts are 132 (H100), 148 (B200), and 224 (Rubin). Rubin default NCCL channels and NIC/IBGDA details are undisclosed.',
  },
  overlap: {
    zh: '注：算力从 H100 → B200 → Rubin 暴涨 8.8×，而 NVLink 仅涨 4×，计算耗时缩短让通信更难被隐藏——分块重叠与 DualPipe 越来越关键。',
    en: 'Note: Compute grows 8.8× from H100 to Rubin while NVLink grows 4×—shorter GEMMs make comm harder to hide, raising the value of chunked overlap and DualPipe.',
  },
  pd: {
    zh: '注：KV 字节数与 Ch3 第 6 步 Llama-3 70B GQA（80 层 × 8 KV 头 × 128 维）一致：FP16 = 320 KiB/tok，FP8 = 160 KiB/tok；TP8 下每卡持 1/8 分片并行走 8 条独立链路。Prefill 耗时按线性层 2·P·tokens 估算（未计长上下文二次 Attention FLOPs）。',
    en: 'Note: KV bytes match Ch3 Step 6 Llama-3 70B GQA (80L × 8 KV heads × 128 dim): 320 KiB/tok FP16, 160 KiB/tok FP8; TP8 ships 1/8 shard per GPU across 8 parallel rails. Prefill time models linear-layer 2·P·tokens FLOPs (excluding quadratic attention FLOPs).',
  },
};
