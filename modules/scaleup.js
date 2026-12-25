/* W3 Exclusive: Module D — Scale-Up Domains x MoE Parallelism Deployment View.
 * Compares 5 Scale-Up domains (Hopper HGX 8, Blackwell NVL72, Rubin NVL144/NVL576,
 * Google TPU v5p/v7 Ironwood Pod, Huawei Atlas A3 CloudMatrix 384), embeds all 3
 * interactive 2.5D / official hardware views, and proves interactively why
 * Pipeline Parallelism (PP) amortizes model weights but NEVER amortizes KV Cache VRAM. */
(() => {
  'use strict';

  const atlas = window.NVAtlas;
  const iso = window.NVIso;
  if (!atlas || !iso) return;

  const { svgEl } = iso;

  const DOMAINS = [
    {
      id: 'hgx8',
      tone: 'green',
      vendor: { zh: 'NVIDIA · 单节点', en: 'NVIDIA · Single Node' },
      name: { zh: 'Hopper HGX 8-GPU', en: 'Hopper HGX 8-GPU' },
      shortName: { zh: 'Hopper 8 卡', en: 'Hopper 8-GPU' },
      maxChips: 8,
      hbmPerChipGb: 80,
      domainHbmLabel: { zh: '640 GB (H100) / 1.13 TB (H200)', en: '640 GB (H100) / 1.13 TB (H200)' },
      perChipBwLabel: { zh: '900 GB/s (NVLink 4)', en: '900 GB/s (NVLink 4)' },
      aggBwLabel: { zh: '7.2 TB/s 节点内全互联', en: '7.2 TB/s Intra-Node Mesh' },
      scaleOutRatio: 8,
      topo: {
        zh: '4× NVSwitch 3 单机 8 卡全互联；跨机走 InfiniBand NDR，带宽骤降约 8–18×。',
        en: '4× NVSwitch 3 full mesh inside 1 server; leaving the node over InfiniBand NDR hits an ~8–18× bandwidth cliff.'
      },
      moeCeiling: {
        zh: '640 GB 单域显存是早期难以跑通万亿级稀疏 MoE（如 >1T 参数 + 长上下文 KV）的物理天花板，必须跨机切 PP 或降并发。',
        en: '640 GB per domain capped frontier MoE scale near ~1T parameters; larger models spill across nodes where EP All-to-All stalls.'
      },
      bottleneck: {
        zh: '从 8 卡节点形态跨越到整机柜形态前的传统边界。',
        en: 'Traditional 8-GPU tray boundary prior to rack-scale liquid-cooled fabrics.'
      },
      defaultIso: 'iso-nvl72-rack',
      atlasMatch: 'DGX H100'
    },
    {
      id: 'nvl72',
      tone: 'green',
      vendor: { zh: 'NVIDIA · 整机柜', en: 'NVIDIA · Rack Scale' },
      name: { zh: 'Blackwell GB200 NVL72', en: 'Blackwell GB200 NVL72' },
      shortName: { zh: 'Blackwell NVL72', en: 'Blackwell NVL72' },
      maxChips: 72,
      hbmPerChipGb: 192,
      domainHbmLabel: { zh: '13.8 TB (GB200) / 20.7 TB (GB300)', en: '13.8 TB (GB200) / 20.7 TB (GB300)' },
      perChipBwLabel: { zh: '1.8 TB/s (NVLink 5)', en: '1.8 TB/s (NVLink 5)' },
      aggBwLabel: { zh: '130 TB/s 全双工聚合', en: '130 TB/s Full-Duplex Aggregate' },
      scaleOutRatio: 8,
      topo: {
        zh: '上 10 + 下 8 共 18 个计算托盘夹持 9 个 NVSwitch 托盘，背部 5,000+ 无源铜缆实现 72 卡 2 跳全互联。',
        en: '18 compute trays (10 upper + 8 lower) flanking 9 NVSwitch trays over 5,000+ passive rear copper cables (2-hop full mesh).'
      },
      moeCeiling: {
        zh: '单域显存较 Hopper 8 卡跃升 ~21×（13.8–20.7 TB），使 2T–5T 超稀疏 MoE 得以把整层 EP All-to-All 完整锁进单个高速机柜。',
        en: '~21× larger domain HBM (13.8–20.7 TB) lets 2T–5T sparse MoE models lock entire EP All-to-All layers inside one rack.'
      },
      bottleneck: {
        zh: '无源铜缆密度、弯折半径、机柜重量与 ~120 kW 液冷散热同时逼近单机柜物理上限。',
        en: 'Copper cable density, bend radius, rack weight, and ~120 kW direct-to-chip liquid cooling jointly cap a single rack at 72 GPUs.'
      },
      defaultIso: 'iso-nvl72-rack',
      atlasMatch: 'GB200 NVL72'
    },
    {
      id: 'nvl576',
      tone: 'purple',
      vendor: { zh: 'NVIDIA · 官方路线图口径', en: 'NVIDIA · Official Roadmap' },
      name: { zh: 'Vera Rubin NVL144 / NVL576', en: 'Vera Rubin NVL144 / NVL576' },
      shortName: { zh: 'Rubin NVL144/576', en: 'Rubin NVL144/576' },
      maxChips: 576,
      hbmPerChipGb: 288,
      domainHbmLabel: { zh: '41.5 TB (144) → 165.9 TB (576, 路线图)', en: '41.5 TB (144) → 165.9 TB (576, Roadmap)' },
      perChipBwLabel: { zh: '3.6 TB/s (NVLink 6)', en: '3.6 TB/s (NVLink 6)' },
      aggBwLabel: { zh: '518 TB/s → ~2 PB/s（路线图口径）', en: '518 TB/s → ~2 PB/s (Roadmap)' },
      scaleOutRatio: 8,
      topo: {
        zh: 'NVLink 6 单卡带宽翻倍至 3.6 TB/s，HBM4 带宽升至 ~22 TB/s；NVL576 指向跨机柜超大规模 Scale-Up 新机架设计。',
        en: 'NVLink 6 doubles per-GPU interconnect to 3.6 TB/s alongside ~22 TB/s HBM4; NVL576 targets next-gen multi-rack Scale-Up packaging.'
      },
      moeCeiling: {
        zh: '更大 Scale-Up 域直接买到的是聚合权重带宽（N_up × BW_gpu）与单域 KV 容量上限，推高长上下文与极稀疏 MoE 吞吐天花板。',
        en: 'Wider Scale-Up domains buy aggregate memory bandwidth (N_up × BW_gpu) and single-domain KV headroom for long-context frontier MoE.'
      },
      bottleneck: {
        zh: '超越单机柜铜缆物理极限，需高密液冷新机架与光互连/共封装光学（CPO）协同演进。注：细项以官方最终白皮书为准。',
        en: 'Scaling beyond one copper rack demands new liquid-cooled rack mechanicals and optical interconnects. Note: roadmap specs subject to final whitepaper.'
      },
      defaultIso: 'iso-dual-die',
      defaultIsoGen: 'rubin',
      atlasMatch: 'VR200'
    },
    {
      id: 'tpupod',
      tone: 'blue',
      vendor: { zh: 'Google Cloud · 光重构 Pod', en: 'Google Cloud · Optical Pod' },
      name: { zh: 'Google TPU v5p / v7 Ironwood Pod', en: 'Google TPU v5p / v7 Ironwood Pod' },
      shortName: { zh: 'TPU v5p / v7 Pod', en: 'TPU v5p / v7 Pod' },
      maxChips: 9216,
      hbmPerChipGb: 192,
      domainHbmLabel: { zh: '851 TB (v5p 8,960 芯) / 1.77 PB (v7 9,216 芯)', en: '851 TB (v5p 8,960) / 1.77 PB (v7 9,216)' },
      perChipBwLabel: { zh: '1.2 TB/s ICI (v7) · 6 向直连', en: '1.2 TB/s ICI (v7) · 6 Direct Links' },
      aggBwLabel: { zh: '3D Torus + OCS 光路动态重构', en: '3D Torus + Optical OCS Reconfigurable' },
      scaleOutRatio: 6,
      topo: {
        zh: '无集中电交换机树：芯片经 ±X/±Y/±Z 直连构成 3D 环面，边界接入 MEMS 光电路交换机（OCS），故障切片毫秒级光路绕行。',
        en: 'No central electrical switch tree: chips link to 6 neighbors in a 3D Torus with boundary MEMS Optical Circuit Switches (OCS) for millisecond fault bypass.'
      },
      moeCeiling: {
        zh: '很早就具备千至万芯级统一 ICI 域，使超大规模预训练与 MoE 专家分布可跨数千芯直接协同，减少跨数据中心以太网切分。',
        en: 'Multi-thousand-chip unified ICI domains let frontier training and MoE routing scale without hitting an 8-chip or single-rack wall.'
      },
      bottleneck: {
        zh: '环面拓扑跳数随维度增长，需要 XLA 静态编译精细映射集合通信（AllReduce / All-to-All）到 3D 轴向。',
        en: 'Torus hop count scales with cube dimensions, relying on XLA static compilation to map collectives cleanly onto X/Y/Z axes.'
      },
      defaultIso: 'iso-tpu-torus',
      sisterPodIdx: 4
    },
    {
      id: 'atlasa3',
      tone: 'orange',
      vendor: { zh: '华为昇腾 · 超节点', en: 'Huawei Ascend · SuperPoD' },
      name: { zh: '华为昇腾 Atlas A3 超节点（CloudMatrix 384）', en: 'Huawei Atlas A3 SuperPoD (CloudMatrix 384)' },
      shortName: { zh: '昇腾 Atlas A3 (384)', en: 'Ascend Atlas A3 (384)' },
      maxChips: 384,
      hbmPerChipGb: 128,
      domainHbmLabel: { zh: '49.2 TB（384 × 昇腾 910C 双 Die 128 GB）', en: '49.2 TB (384 × Ascend 910C Dual-Die 128 GB)' },
      perChipBwLabel: { zh: 'UB 统一总线（灵衢）/ 高速 HCCS', en: 'UnifiedBus (UB) / High-Speed HCCS' },
      aggBwLabel: { zh: '384 NPU 统一高速超节点域', en: '384-NPU Unified Supernode Domain' },
      scaleOutRatio: 8,
      topo: {
        zh: '384 颗昇腾 910C NPU 通过 UB（UnifiedBus 灵衢）超节点总线组成单一扁平高速域，彻底打破传统 8 卡 PCIe / HCCS 节点墙。',
        en: '384 Ascend 910C NPUs connect over UnifiedBus (UB) into a flat high-speed supernode domain, breaking the legacy 8-card PCIe/HCCS wall.'
      },
      moeCeiling: {
        zh: '384 颗 NPU 与近 50 TB 聚合显存让 671B–万亿级 MoE 可在单个超节点内跑大 EP（如 EP=64/128/320）与 PD 分离部署。',
        en: '384 NPUs and ~49 TB aggregate HBM let 671B–trillion-scale MoE run wide EP (64/128/320) and prefill/decode disaggregation inside one supernode.'
      },
      bottleneck: {
        zh: '单 Die 实测算力/带宽相对 Blackwell 偏低，系统级靠超节点总卡数（384 芯）与高聚合显存带宽弥补单卡差距。',
        en: 'Per-die compute and HBM bandwidth trail Blackwell, so system-level competitiveness comes from pooling 384 NPUs into one high-bandwidth domain.'
      },
      defaultIso: 'fig-cloudmatrix384',
      defaultIsoGen: 'blackwell'
    }
  ];

  const KV_PROFILES = [
    {
      id: 'gqa256',
      kbPerToken: 256,
      label: { zh: '标准 GQA BF16 (~256 KB/tok)', en: 'Standard GQA BF16 (~256 KB/tok)' },
      short: { zh: 'GQA BF16 (256 KB)', en: 'GQA BF16 (256 KB)' }
    },
    {
      id: 'gqa128',
      kbPerToken: 128,
      label: { zh: 'FP8 GQA / 轻 GQA (~128 KB/tok)', en: 'FP8 GQA / Light GQA (~128 KB/tok)' },
      short: { zh: 'FP8 GQA (128 KB)', en: 'FP8 GQA (128 KB)' }
    },
    {
      id: 'mla35',
      kbPerToken: 35,
      label: { zh: 'MLA 压缩 / FP8 KV (~35 KB/tok)', en: 'MLA Compressed / FP8 KV (~35 KB/tok)' },
      short: { zh: 'MLA / 压缩 (35 KB)', en: 'MLA / Quant (35 KB)' }
    }
  ];

  const PRESETS = [
    {
      id: 'frontier4t',
      label: { zh: 'NVL72 · 4T 前沿 MoE（默认）', en: 'NVL72 · 4T Frontier MoE' },
      patch: { dom: 'nvl72', ep: 72, pp: 2, b: 640, seq: 65536, tot: 4000, kv: 'gqa256' }
    },
    {
      id: 'hgx671oom',
      label: { zh: 'HGX 8 卡 · 671B KV 爆显存', en: 'HGX 8-GPU · 671B KV OOM' },
      patch: { dom: 'hgx8', ep: 8, pp: 2, b: 84, seq: 32768, tot: 671, kv: 'gqa256' }
    },
    {
      id: 'ds671nvl72',
      label: { zh: 'NVL72 · DeepSeek 671B (MLA)', en: 'NVL72 · DeepSeek 671B (MLA)' },
      patch: { dom: 'nvl72', ep: 72, pp: 1, b: 1024, seq: 65536, tot: 671, kv: 'mla35' }
    },
    {
      id: 'atlas384',
      label: { zh: '昇腾 Atlas A3 · 384 卡大 EP', en: 'Ascend Atlas A3 · 384-NPU EP' },
      patch: { dom: 'atlasa3', ep: 128, pp: 2, b: 512, seq: 65536, tot: 2000, kv: 'gqa128' }
    }
  ];

  const ISO_TABS = [
    { id: 'iso-nvl72-rack', label: { zh: 'NVL72 机柜纵剖', en: 'NVL72 Rack Cutaway' } },
    { id: 'iso-dual-die', label: { zh: '双 Die + CoWoS-L + HBM', en: 'Dual-Die + CoWoS-L + HBM' } },
    { id: 'iso-tpu-torus', label: { zh: 'TPU 3D Torus + OCS', en: 'TPU 3D Torus + OCS' } },
    { id: 'fig-cloudmatrix384', label: { zh: '昇腾 CloudMatrix384', en: 'Ascend CloudMatrix384' } }
  ];

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return Math.min(hi, Math.max(lo, n));
  }

  function getDomain(id) {
    return DOMAINS.find((d) => d.id === id) || DOMAINS[1];
  }

  function getKvProfile(id) {
    return KV_PROFILES.find((k) => k.id === id) || KV_PROFILES[0];
  }

  function findAtlasProductIndex(hardware, matchText) {
    const list = hardware?.products;
    if (!Array.isArray(list) || !matchText) return null;
    const needle = matchText.toLowerCase();
    const idx = list.findIndex((p) => {
      const n = typeof p.name === 'object' ? (p.name.en || p.name.zh || '') : String(p.name || '');
      return n.toLowerCase().includes(needle);
    });
    return idx >= 0 ? idx : null;
  }

  function formatTok(n) {
    return n >= 1024 ? Math.round(n / 1024) + 'K' : String(n);
  }

  function parseInitialState(params) {
    const dom = getDomain(params.dom || 'nvl72');
    const validIso = new Set(ISO_TABS.map((x) => x.id));
    const isoId = validIso.has(params.iso) ? params.iso : dom.defaultIso;
    return {
      dom: dom.id,
      iso: isoId,
      isoGen: dom.defaultIsoGen || 'blackwell',
      tot: clamp(params.tot ?? 4000, 200, 6000),
      ep: clamp(params.ep ?? Math.min(dom.maxChips, 72), 4, 576),
      pp: clamp(params.pp ?? 2, 1, 8),
      b: clamp(params.b ?? 640, 16, 1536),
      seq: clamp(params.seq ?? 65536, 4096, 204800),
      kv: getKvProfile(params.kv || 'gqa256').id
    };
  }

  /* -------------------- Pure SVG Stacked VRAM Comparison Chart -------------------- */
  function renderVramChart({ state, domain, kvProf, t }) {
    const stages = [1, 2, 4, 8];
    const reqKvGb = (state.seq * kvProf.kbPerToken) / (1024 * 1024);
    const kvPerGpu = (state.b * reqKvGb) / state.ep;
    const hbmCap = domain.hbmPerChipGb;

    const rows = stages.map((p) => {
      const wPerGpu = state.tot / (state.ep * p);
      return {
        p,
        w: wPerGpu,
        kv: kvPerGpu,
        total: wPerGpu + kvPerGpu,
        active: p === state.pp,
        oom: wPerGpu + kvPerGpu > hbmCap
      };
    });

    // If user chose pp not in [1,2,4,8] (e.g., 3,5,6,7), include it in sorted order
    if (!stages.includes(state.pp)) {
      const wPerGpu = state.tot / (state.ep * state.pp);
      rows.push({
        p: state.pp,
        w: wPerGpu,
        kv: kvPerGpu,
        total: wPerGpu + kvPerGpu,
        active: true,
        oom: wPerGpu + kvPerGpu > hbmCap
      });
      rows.sort((a, b) => a.p - b.p);
    }

    const maxVal = Math.max(hbmCap * 1.18, ...rows.map((r) => r.total * 1.18), 40);
    const W = 640;
    const H = 304;
    const padL = 56;
    const padR = 148;
    const padT = 36;
    const padB = 54;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const plotRight = W - padR;
    const yOf = (gb) => +(padT + plotH * (1 - gb / maxVal)).toFixed(1);

    const svg = svgEl('svg', {
      class: 'mod-scale-chart tabular-nums',
      viewBox: `0 0 ${W} ${H}`,
      role: 'img',
      'aria-label': t(
        '不同流水线级数 P 下的单卡权重与 KV Cache 显存对比柱状图',
        'Per-GPU Weight vs KV Cache VRAM comparison across pipeline stages P'
      )
    });

    // Horizontal grid ticks
    const tickCount = 4;
    for (let i = 0; i <= tickCount; i++) {
      const val = (maxVal * i) / tickCount;
      const y = yOf(val);
      svg.append(
        svgEl('line', {
          x1: padL, y1: y, x2: plotRight, y2: y,
          stroke: 'var(--divider)', 'stroke-width': 1
        }),
        svgEl('text', {
          x: padL - 8, y: y + 4, 'text-anchor': 'end',
          'font-size': 10.5, fill: 'var(--subtle)'
        }, `${Math.round(val)} GB`)
      );
    }

    // Flat KV plateau guide line (label placed cleanly in right gutter — zero bar overlap!)
    const kvTopY = yOf(kvPerGpu);
    const hbmY = yOf(hbmCap);
    let hbmTagY = hbmY;
    let kvTagY = kvTopY;
    if (Math.abs(hbmTagY - kvTagY) < 22) {
      if (hbmTagY <= kvTagY) {
        hbmTagY = Math.max(padT + 8, hbmTagY - 11);
        kvTagY = Math.min(padT + plotH - 8, hbmTagY + 22);
      } else {
        kvTagY = Math.max(padT + 8, kvTagY - 11);
        hbmTagY = Math.min(padT + plotH - 8, kvTagY + 22);
      }
    }

    if (kvPerGpu > 0.5) {
      svg.append(svgEl('line', {
        x1: padL, y1: kvTopY, x2: plotRight + 6, y2: kvTopY,
        stroke: 'var(--orange)', 'stroke-width': 1.35,
        'stroke-dasharray': '4 3', opacity: 0.85
      }));
    }

    // Stacked bars: KV Cache at bottom (flat plateau!), Weights stacked on top (staircase dropping with P!)
    const slotW = plotW / rows.length;
    const barW = Math.min(64, slotW * 0.56);
    const baseY = yOf(0);

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const cx = padL + slotW * (i + 0.5);
      const bx = +(cx - barW / 2).toFixed(1);

      const kvH = Math.max(1, baseY - yOf(r.kv));
      const wTopY = yOf(r.total);
      const wH = Math.max(1, yOf(r.kv) - wTopY);

      const g = svgEl('g', {
        class: 'mod-scale-bar' + (r.active ? ' is-active' : '') + (r.oom ? ' is-oom' : '')
      });

      if (r.active) {
        g.append(svgEl('rect', {
          x: bx - 7, y: padT - 6, width: barW + 14, height: plotH + 12, rx: 8,
          fill: r.oom
            ? 'color-mix(in srgb, var(--mod-d-danger) 10%, transparent)'
            : 'color-mix(in srgb, var(--accent) 10%, transparent)',
          stroke: r.oom ? 'var(--mod-d-danger)' : 'var(--accent)',
          'stroke-width': 1.4
        }));
      }

      // KV Cache bottom block (flat across all P)
      g.append(svgEl('rect', {
        x: bx, y: +(baseY - kvH).toFixed(1), width: barW, height: +kvH.toFixed(1),
        rx: 3,
        fill: 'color-mix(in srgb, var(--orange) 74%, var(--background))',
        stroke: 'var(--orange)', 'stroke-width': 1.1
      }));

      // Weights top block (shrinks 1/P!)
      g.append(svgEl('rect', {
        x: bx, y: wTopY, width: barW, height: +wH.toFixed(1),
        rx: 3,
        fill: 'color-mix(in srgb, var(--blue) 68%, var(--background))',
        stroke: 'var(--blue)', 'stroke-width': 1.1
      }));

      // Total label above bar
      g.append(svgEl('text', {
        x: cx, y: Math.max(18, wTopY - 7), 'text-anchor': 'middle',
        'font-size': 11, 'font-weight': r.active ? 750 : 600,
        fill: r.oom ? 'var(--mod-d-danger)' : 'var(--foreground)',
        class: 'iso-text-halo'
      }, `${r.total.toFixed(1)} GB`));

      // Weight value inside weight block if tall enough
      if (wH >= 18) {
        g.append(svgEl('text', {
          x: cx, y: +(wTopY + wH / 2 + 4).toFixed(1), 'text-anchor': 'middle',
          'font-size': 10, 'font-weight': 650,
          fill: 'var(--foreground)', class: 'iso-text-halo'
        }, `W ${r.w.toFixed(1)}`));
      }
      // KV value inside KV block if tall enough
      if (kvH >= 18) {
        g.append(svgEl('text', {
          x: cx, y: +(baseY - kvH / 2 + 4).toFixed(1), 'text-anchor': 'middle',
          'font-size': 10, 'font-weight': 650,
          fill: 'var(--foreground)', class: 'iso-text-halo'
        }, `KV ${r.kv.toFixed(1)}`));
      }

      // X-axis label
      g.append(svgEl('text', {
        x: cx, y: baseY + 19, 'text-anchor': 'middle',
        'font-size': 11.5, 'font-weight': r.active ? 750 : 550,
        fill: r.active ? 'var(--foreground)' : 'var(--subtle)'
      }, `P = ${r.p}`));
      g.append(svgEl('text', {
        x: cx, y: baseY + 34, 'text-anchor': 'middle',
        'font-size': 9.8, fill: 'var(--muted-foreground)'
      }, t(`在途 B=${r.p * state.b}`, `In-flight B=${r.p * state.b}`)));

      svg.append(g);
    }

    // HBM Capacity Redline (dashed across plot, clean tag in right gutter!)
    svg.append(
      svgEl('line', {
        x1: padL, y1: hbmY, x2: plotRight + 6, y2: hbmY,
        stroke: 'var(--mod-d-danger)', 'stroke-width': 1.9,
        'stroke-dasharray': '6 4'
      }),
      svgEl('text', {
        x: plotRight + 10, y: hbmTagY + 3, 'text-anchor': 'start',
        'font-size': 10.5, 'font-weight': 700,
        fill: 'var(--mod-d-danger)'
      }, t(`HBM 红线 ${hbmCap} GB`, `HBM Cap ${hbmCap} GB`))
    );

    if (kvPerGpu > 0.5) {
      svg.append(
        svgEl('text', {
          x: plotRight + 10, y: kvTagY + 3, 'text-anchor': 'start',
          'font-size': 10.5, 'font-weight': 650,
          fill: 'var(--orange)'
        }, t(`KV 恒定 ${kvPerGpu.toFixed(1)} GB`, `Flat KV ${kvPerGpu.toFixed(1)} GB`))
      );
    }

    // Compact legend top-right above plot
    const legY = 14;
    svg.append(
      svgEl('rect', { x: padL, y: legY - 9, width: 11, height: 11, rx: 2, fill: 'color-mix(in srgb, var(--blue) 68%, var(--background))', stroke: 'var(--blue)' }),
      svgEl('text', { x: padL + 16, y: legY, 'font-size': 10.5, fill: 'var(--subtle)' }, t('权重 (随 P 摊薄)', 'Weights (÷ P)')),
      svgEl('rect', { x: padL + 132, y: legY - 9, width: 11, height: 11, rx: 2, fill: 'color-mix(in srgb, var(--orange) 74%, var(--background))', stroke: 'var(--orange)' }),
      svgEl('text', { x: padL + 148, y: legY, 'font-size': 10.5, fill: 'var(--subtle)' }, t('KV Cache (随 P 不变)', 'KV Cache (Flat)'))
    );

    return svg;
  }

  /* -------------------- Main Module Renderer -------------------- */
  function createModuleController(root, initialCtx) {
    let ctx = initialCtx;
    let state = parseInitialState(ctx.params);

    const syncUrl = () => {
      ctx.setParams({
        dom: state.dom,
        iso: state.iso,
        ep: state.ep,
        pp: state.pp,
        b: state.b,
        seq: state.seq,
        tot: state.tot,
        kv: state.kv
      });
    };

    // Dedicated sub-regions so dragging sliders only re-renders the sandbox outputs (zero flicker on 2.5D SVGs!)
    let domSection = null;
    let sandboxOutputsHost = null;

    const renderSandboxOutputs = () => {
      if (!sandboxOutputsHost) return;
      const t = ctx.t;
      const domain = getDomain(state.dom);
      const kvProf = getKvProfile(state.kv);

      const reqKvGb = (state.seq * kvProf.kbPerToken) / (1024 * 1024);
      const totalBatchB = state.pp * state.b;
      const weightPerGpu = state.tot / (state.ep * state.pp);
      const kvPerGpu = (state.b * reqKvGb) / state.ep;
      const totalPerGpu = weightPerGpu + kvPerGpu;
      const hbmCap = domain.hbmPerChipGb;
      const isOom = totalPerGpu > hbmCap;
      const kvAloneOom = kvPerGpu > hbmCap;
      const epOverflow = state.ep > domain.maxChips;

      // Cross-rack communication balance (Reiner Pope formula: t_up / t_out = (1/8) * k_act * 2 * (layers/P))
      const assumedLayers = 64;
      const assumedKAct = 8;
      const layersPerStage = Math.max(1, Math.round(assumedLayers / state.pp));
      const commRatio = (1 / domain.scaleOutRatio) * assumedKAct * 2 * layersPerStage;
      const hopLatencyMs = state.pp > 1 ? ((state.pp - 1) * 1.8).toFixed(1) : '0.0';

      const wrap = document.createElement('div');
      wrap.className = 'mod-scale-outputs';

      // 1. Hero Formula Cancellation Card (animated strikethrough on numerator P and denominator P!)
      const formulaCard = document.createElement('div');
      formulaCard.className = 'mod-scale-cancel-box';
      formulaCard.innerHTML =
        '<div class="mod-scale-cancel-head">' +
          '<span class="v2-badge v2-badge-orange">' + ctx.esc(t('核心推演 · 分子分母 P 抵消', 'Core Proof · P Cancels Out')) + '</span>' +
          '<span class="mod-scale-cancel-note">' + ctx.esc(t(
            `为了填满 ${state.pp} 级流水线气泡，集群必须同时在途 B = P × b = ${state.pp} × ${state.b} = ${totalBatchB} 条请求`,
            `To keep ${state.pp} pipeline stages busy, in-flight batch must be B = P × b = ${state.pp} × ${state.b} = ${totalBatchB} requests`
          )) + '</span>' +
        '</div>' +
        '<div class="mod-scale-eq tabular-nums">' +
          '<span class="mod-scale-eq-lhs">VRAM<sub>GPU</sub> =</span>' +
          '<span class="mod-scale-frac mod-scale-frac-w">' +
            '<span class="mod-scale-num">W (' + state.tot + ' GB)</span>' +
            '<span class="mod-scale-den">N<sub>up</sub> (' + state.ep + ') × <b>P (' + state.pp + ')</b></span>' +
          '</span>' +
          '<span class="mod-scale-op">+</span>' +
          '<span class="mod-scale-frac mod-scale-frac-kv">' +
            '<span class="mod-scale-num"><span class="mod-scale-strike" title="' + ctx.esc(t('P 份并发在途请求', 'P concurrent micro-batches')) + '">P=' + state.pp + '</span> × b (' + state.b + ') × K (' + reqKvGb.toFixed(2) + ' GB)</span>' +
            '<span class="mod-scale-den">N<sub>up</sub> (' + state.ep + ') × <span class="mod-scale-strike" title="' + ctx.esc(t('每级只存 1/P 层', '1/P layers per stage')) + '">P=' + state.pp + '</span></span>' +
          '</span>' +
          '<span class="mod-scale-res-group">' +
            '<span class="mod-scale-op">=</span>' +
            '<span class="mod-scale-res">' +
              '<strong class="mod-scale-res-w">' + weightPerGpu.toFixed(1) + ' GB</strong>' +
              ' + ' +
              '<strong class="mod-scale-res-kv">' + kvPerGpu.toFixed(1) + ' GB</strong>' +
              ' = <strong class="' + (isOom ? 'mod-scale-res-oom' : 'mod-scale-res-ok') + '">' + totalPerGpu.toFixed(1) + ' GB</strong>' +
            '</span>' +
          '</span>' +
        '</div>';

      // 2. KPI Strip
      const kpiRow = document.createElement('div');
      kpiRow.className = 'mod-scale-kpi-row';
      kpiRow.append(
        atlas.ui.kpi({
          label: { zh: '单卡权重显存 (÷ P)', en: 'Weight / Chip (÷ P)' },
          value: weightPerGpu.toFixed(1) + ' GB',
          sub: {
            zh: state.pp > 1 ? `比 P=1 摊薄 ${state.pp}×` : '未切跨机柜流水线',
            en: state.pp > 1 ? `${state.pp}× smaller than P=1` : 'No cross-rack PP split'
          },
          tone: 'blue'
        }),
        atlas.ui.kpi({
          label: { zh: '单卡 KV Cache (P 抵消)', en: 'KV Cache / Chip (Flat)' },
          value: kvPerGpu.toFixed(1) + ' GB',
          sub: {
            zh: `单请求 ${reqKvGb.toFixed(2)} GB · 随 P 不变`,
            en: `${reqKvGb.toFixed(2)} GB/req · invariant to P`
          },
          tone: 'orange'
        }),
        atlas.ui.kpi({
          label: { zh: `单卡总显存 / ${hbmCap} GB`, en: `Total / ${hbmCap} GB HBM` },
          value: `${totalPerGpu.toFixed(1)} GB (${Math.round((totalPerGpu / hbmCap) * 100)}%)`,
          sub: isOom
            ? { zh: '超出 HBM 上限，触发 OOM 红线', en: 'Exceeds HBM redline (OOM)' }
            : { zh: `余量 ${(hbmCap - totalPerGpu).toFixed(1)} GB（可用于激活/缓冲）`, en: `${(hbmCap - totalPerGpu).toFixed(1)} GB headroom left` },
          tone: isOom ? 'orange' : 'green'
        }),
        atlas.ui.kpi({
          label: { zh: '总部署规模 (N_up × P)', en: 'Total Chips (N_up × P)' },
          value: `${state.ep * state.pp} ${t('卡', 'chips')}`,
          sub: {
            zh: state.pp > 1 ? `跨 ${state.pp} 域 · 估增 ~${hopLatencyMs} ms/tok` : '单域闭环 · 零跨机柜跳数',
            en: state.pp > 1 ? `${state.pp} domains · ~+${hopLatencyMs} ms/tok hop` : 'Single domain · zero cross-rack hops'
          },
          tone: 'purple'
        })
      );

      // 3. Pure SVG Comparison Bar Chart
      const chartBox = document.createElement('div');
      chartBox.className = 'mod-scale-chart-wrap';
      chartBox.append(renderVramChart({ state, domain, kvProf, t }));

      // 4. Live Diagnostic Alerts (HBM Redline + EP Boundary + Cross-Rack PP Check)
      const diagGrid = document.createElement('div');
      diagGrid.className = 'mod-scale-diag-grid';

      // Alert A: HBM Status & Actionable Fix
      const hbmAlert = document.createElement('div');
      hbmAlert.className = 'mod-scale-alert ' + (isOom ? 'is-danger' : 'is-ok');
      hbmAlert.innerHTML =
        '<strong>' + ctx.esc(
          kvAloneOom
            ? t('显存告警：单 KV Cache 已爆单卡 HBM，继续加大 PP 无效', 'HBM Alert: KV Cache Alone Exceeds HBM — More PP Cannot Fix It')
            : isOom
              ? t(`显存告警：单卡需 ${totalPerGpu.toFixed(1)} GB > ${hbmCap} GB HBM`, `HBM Alert: ${totalPerGpu.toFixed(1)} GB > ${hbmCap} GB Per Chip`)
              : t(`显存安全：单卡占用 ${totalPerGpu.toFixed(1)} / ${hbmCap} GB`, `HBM Healthy: ${totalPerGpu.toFixed(1)} / ${hbmCap} GB`)
        ) + '</strong>' +
        '<p>' + ctx.esc(
          isOom
            ? t(
                '拉高 PP 只能压低蓝色权重块，压不动橙色 KV 平台。有效破局只有三条：扩大单域卡数 N_up（如从 8 卡升至 NVL72 / Atlas A3）、切换 MLA / FP8 KV 量化，或引入 Host/SSD KV Offload。',
                'Increasing PP only shrinks the blue weight block while orange KV stays flat. Only three levers fix KV OOM: widen Scale-Up N_up (e.g. NVL72 / Atlas A3), switch to MLA / FP8 KV quantization, or offload KV.'
              )
            : t(
                `即使把 P 从 ${state.pp} 拉高到 8，单卡 KV 仍固定在 ${kvPerGpu.toFixed(1)} GB。前沿推理因此优先把 EP 拉满单个高速 Scale-Up 域，PP 仅保留 1–2 级。`,
                `Even scaling P from ${state.pp} to 8 keeps per-chip KV pinned at ${kvPerGpu.toFixed(1)} GB. Frontier serving therefore maximizes EP inside one Scale-Up domain and keeps PP minimal (1–2).`
              )
        ) + '</p>';

      // Alert B: EP Lock-in vs Cross-Rack PP Placement Rule
      const topoAlert = document.createElement('div');
      topoAlert.className = 'mod-scale-alert ' + (epOverflow ? 'is-danger' : 'is-ok');
      topoAlert.innerHTML =
        '<strong>' + ctx.esc(
          epOverflow
            ? t(`边界越界：EP=${state.ep} 超出 ${t(domain.shortName)} 单域上限 (${domain.maxChips} 卡)`, `Domain Overflow: EP=${state.ep} Exceeds ${t(domain.shortName)} Cap (${domain.maxChips})`)
            : t(`拓扑匹配：EP/TP=${state.ep} 锁在单域内，跨域切 PP=${state.pp}`, `Valid Placement: EP/TP=${state.ep} Inside Domain, Cross-Rack PP=${state.pp}`)
        ) + '</strong>' +
        '<p>' + ctx.esc(
          epOverflow
            ? t(
                `All-to-All（EP）与 AllReduce（TP）跨出 Scale-Up 域会撞上 ~${domain.scaleOutRatio}× 带宽悬崖。请降低 N_up 至 ≤ ${domain.maxChips}，或切到更大 Scale-Up 域（NVL72 / Atlas A3 / TPU Pod）。`,
                `Spilling All-to-All (EP) or AllReduce (TP) across Scale-Out hits an ~${domain.scaleOutRatio}× bandwidth cliff. Lower N_up ≤ ${domain.maxChips} or switch to a larger Scale-Up domain.`
              )
            : t(
                `域内/域外通信比 t_up / t_out ≈ (1/${domain.scaleOutRatio}) × ${assumedKAct} 激活专家 × 2 × ${layersPerStage} 层/级 = ${commRatio.toFixed(1)}× ≥ 1，层边界切 PP 不卡通信带宽（仅增加 ~${hopLatencyMs} ms/tok 串行跳数延迟）。`,
                `Intra/inter-rack comm ratio t_up / t_out ≈ (1/${domain.scaleOutRatio}) × ${assumedKAct} active experts × 2 × ${layersPerStage} layers/stage = ${commRatio.toFixed(1)}× ≥ 1 — PP at layer boundaries avoids bandwidth stalls (~+${hopLatencyMs} ms/tok hop latency).`
              )
        ) + '</p>';

      diagGrid.append(hbmAlert, topoAlert);
      wrap.append(formulaCard, kpiRow, chartBox, diagGrid);
      sandboxOutputsHost.replaceChildren(wrap);
    };

    const renderAll = () => {
      const t = ctx.t;
      const domain = getDomain(state.dom);

      const container = document.createElement('div');
      container.className = 'mod-scale';

      // Module Header
      const headerActions = [];
      if (domain.sisterPodIdx !== undefined) {
        const sisterBtn = document.createElement('a');
        sisterBtn.className = 'v2-btn v2-btn-primary';
        sisterBtn.href = ctx.sisterUrl({ m: domain.sisterPodIdx, focus: 'system' });
        sisterBtn.target = '_blank';
        sisterBtn.rel = 'noopener';
        sisterBtn.textContent = t('在 TPU 姐妹站查看 Pod ↗', 'Open TPU Sister Pod ↗');
        headerActions.push(sisterBtn);
      }

      container.append(atlas.ui.header({
        title: { zh: 'Scale-Up 域 × MoE 并行部署', en: 'Scale-Up Domains & MoE Parallelism' },
        subtitle: {
          zh: '对比五大高速互联域的官方拓扑与物理边界，交互推导为何 PP 摊得掉权重却摊不掉 KV Cache。',
          en: 'Compare five Scale-Up domain topologies and prove why PP amortizes weights but not KV Cache.'
        },
        badge: { text: { zh: '集群与 MoE 并行', en: 'Scale-Up & MoE' }, tone: 'green' },
        actions: headerActions
      }));

      /* ============ SECTION 1: 5 SCALE-UP DOMAINS + 2.5D CUTAWAYS ============ */
      domSection = document.createElement('section');
      domSection.className = 'v2-card mod-scale-domains';

      const domHead = document.createElement('div');
      domHead.className = 'mod-scale-sec-head';
      const domH3 = document.createElement('h3');
      domH3.textContent = t('1. 五大 Scale-Up 域代际与跨厂商横评', '1. Five Scale-Up Domains Across Generations & Vendors');
      const domPills = atlas.ui.pills({
        items: DOMAINS.map((d) => ({ id: d.id, label: d.shortName })),
        active: state.dom,
        ariaLabel: { zh: '选择 Scale-Up 互联域', en: 'Select Scale-Up domain' },
        onSelect: (id) => {
          const next = getDomain(id);
          state.dom = next.id;
          state.iso = next.defaultIso;
          state.isoGen = next.defaultIsoGen || 'blackwell';
          if (state.ep > next.maxChips) {
            state.ep = Math.min(next.maxChips, next.id === 'tpupod' ? 256 : next.maxChips);
          }
          syncUrl();
          renderAll();
        }
      });
      domHead.append(domH3, domPills);

      // Asymmetric 2-column stage: Left = 2.5D Diagram Gallery, Right = Active Domain Specs
      const stageGrid = document.createElement('div');
      stageGrid.className = 'mod-scale-stage-grid';

      // Left: 2.5D Diagram Gallery
      const isoPanel = document.createElement('div');
      isoPanel.className = 'mod-scale-iso-panel';
      const isoBar = document.createElement('div');
      isoBar.className = 'mod-scale-iso-bar';
      const isoPills = atlas.ui.pills({
        items: ISO_TABS,
        active: state.iso,
        ariaLabel: { zh: '切换 2.5D 硬件结构图', en: 'Switch 2.5D hardware diagram' },
        onSelect: (id) => {
          state.iso = id;
          syncUrl();
          mountDiagram();
          for (const b of isoPills.querySelectorAll('.v2-pill')) {
            b.setAttribute('aria-selected', String(b.dataset.id === id));
          }
        }
      });
      isoBar.append(isoPills);

      const isoMount = document.createElement('div');
      isoMount.className = 'mod-scale-iso-mount';
      let showOcsDemo = false;
      const FIG_BY_ISO = {
        'iso-nvl72-rack': { figId: 'nvidia-gb200-nvl72-rack', terms: ['nvl72', 'nvswitch', 'nvlink', 'nvlink-c2c', 'ep-tp-pp'] },
        'iso-dual-die': { figId: state.isoGen === 'rubin' ? 'nvidia-rubin-chip' : 'nvidia-blackwell-dual-die', terms: ['nv-hbi', 'cowos', 'hbm', 'nvlink', 'nvlink-c2c'] },
        'iso-tpu-torus': { figId: 'google-tpu-v5p-torus', terms: ['ici', 'ocs', 'dcn', 'sparsecore', 'ep-tp-pp'] },
        'fig-cloudmatrix384': { figId: 'huawei-ascend-cloudmatrix384', terms: ['lingqu-ub', 'hccs', 'aic', 'aiv', 'ep-tp-pp'] }
      };
      const mountDiagram = () => {
        const spec = FIG_BY_ISO[state.iso] || FIG_BY_ISO['iso-nvl72-rack'];
        const stack = document.createElement('div');
        stack.style.display = 'grid';
        stack.style.gap = '10px';

        // Default strictly to official high-resolution vendor diagram; expose OCS fault-bypass animation on explicit toggle.
        if (state.iso === 'iso-tpu-torus' && showOcsDemo) {
          const demoWrap = document.createElement('div');
          const backBtn = document.createElement('button');
          backBtn.type = 'button';
          backBtn.className = 'v2-btn';
          backBtn.style.marginBottom = '8px';
          backBtn.textContent = t('← 返回 Google TPU 3D Torus 官方原图', '← Back to Official Google TPU Diagram');
          backBtn.addEventListener('click', () => { showOcsDemo = false; mountDiagram(); });
          const inner = document.createElement('div');
          atlas.renderDiagram('iso-tpu-torus', inner, { gen: state.isoGen, fault: true });
          const isoBtn = inner.querySelector('.iso-mode-switch button:nth-child(2)');
          if (isoBtn) isoBtn.click();
          demoWrap.append(backBtn, inner);
          isoMount.replaceChildren(demoWrap);
          return;
        }

        const figNode = atlas.ui?.officialFigure?.(spec.figId, { showCallouts: false, showSource: true });
        if (figNode) stack.append(figNode);
        if (state.iso === 'iso-tpu-torus') {
          const demoRow = document.createElement('div');
          demoRow.style.display = 'flex';
          demoRow.style.justifyContent = 'flex-end';
          const demoBtn = document.createElement('button');
          demoBtn.type = 'button';
          demoBtn.className = 'v2-btn';
          demoBtn.textContent = t('交互演示：OCS 光开关故障绕行 ↗', 'Interactive Demo: OCS Fault Bypass ↗');
          demoBtn.addEventListener('click', () => { showOcsDemo = true; mountDiagram(); });
          demoRow.append(demoBtn);
          stack.append(demoRow);
        }
        if (atlas.ui?.termChips && spec.terms?.length) {
          stack.append(atlas.ui.termChips(spec.terms));
        }
        isoMount.replaceChildren(stack);
      };
      mountDiagram();
      isoPanel.append(isoBar, isoMount);

      // Right: Domain Telemetry & Architecture Details
      const infoPanel = document.createElement('div');
      infoPanel.className = 'mod-scale-domain-detail v2-tone-' + domain.tone;

      const dTitleRow = document.createElement('div');
      dTitleRow.className = 'mod-scale-detail-head';
      const dTitle = document.createElement('h4');
      dTitle.textContent = t(domain.name);
      dTitleRow.append(dTitle, atlas.ui.badge(domain.vendor, domain.tone));

      const dKpis = document.createElement('div');
      dKpis.className = 'mod-scale-detail-kpis';
      dKpis.append(
        atlas.ui.kpi({
          label: { zh: '单域卡数上限', en: 'Max Chips / Domain' },
          value: atlas.fmt.num(domain.maxChips),
          tone: domain.tone
        }),
        atlas.ui.kpi({
          label: { zh: '单卡 HBM 容量', en: 'HBM / Chip' },
          value: domain.hbmPerChipGb + ' GB',
          tone: 'blue'
        }),
        atlas.ui.kpi({
          label: { zh: '单域聚合 HBM', en: 'Aggregate Domain HBM' },
          value: t(domain.domainHbmLabel),
          tone: 'green'
        }),
        atlas.ui.kpi({
          label: { zh: '域内互联带宽', en: 'Scale-Up Bandwidth' },
          value: t(domain.perChipBwLabel),
          sub: domain.aggBwLabel,
          tone: 'purple'
        })
      );

      const dList = document.createElement('dl');
      dList.className = 'mod-scale-dl';
      dList.innerHTML =
        `<dt>${ctx.esc(t('物理拓扑', 'Physical Topology'))}</dt><dd>${ctx.esc(t(domain.topo))}</dd>` +
        `<dt>${ctx.esc(t('对 MoE 的意义', 'MoE Impact'))}</dt><dd>${ctx.esc(t(domain.moeCeiling))}</dd>` +
        `<dt>${ctx.esc(t('物理瓶颈', 'Physical Wall'))}</dt><dd>${ctx.esc(t(domain.bottleneck))}</dd>`;

      const dActions = document.createElement('div');
      dActions.className = 'mod-scale-detail-actions';

      if (domain.sisterPodIdx !== undefined) {
        const a7 = document.createElement('a');
        a7.className = 'v2-btn v2-btn-primary';
        a7.href = ctx.sisterUrl({ m: 4, focus: 'system' });
        a7.target = '_blank';
        a7.rel = 'noopener';
        a7.textContent = t('TPU v7 Ironwood Pod 图鉴 ↗', 'TPU v7 Ironwood Pod ↗');

        const a5 = document.createElement('a');
        a5.className = 'v2-btn';
        a5.href = ctx.sisterUrl({ m: 2, focus: 'system' });
        a5.target = '_blank';
        a5.rel = 'noopener';
        a5.textContent = t('TPU v5p Pod (8,960 芯) ↗', 'TPU v5p Pod (8,960) ↗');
        dActions.append(a7, a5);
      } else if (domain.atlasMatch) {
        const idx = findAtlasProductIndex(ctx.hardware, domain.atlasMatch);
        if (idx !== null) {
          const openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'v2-btn';
          openBtn.textContent = t('在架构解剖中查看整机 ↗', 'Inspect System in Anatomy ↗');
          openBtn.addEventListener('click', () => ctx.openAtlas({ m: idx }));
          dActions.append(openBtn);
        }
      }

      const useEpBtn = document.createElement('button');
      useEpBtn.type = 'button';
      useEpBtn.className = 'v2-btn';
      useEpBtn.textContent = t('带入下方 MoE 沙盒', 'Load into MoE Sandbox');
      useEpBtn.addEventListener('click', () => {
        state.ep = Math.min(domain.maxChips, domain.id === 'tpupod' ? 256 : domain.maxChips);
        syncUrl();
        renderAll();
        document.getElementById('mod-scale-sandbox')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      dActions.append(useEpBtn);

      infoPanel.append(dTitleRow, dKpis, dList, dActions);
      stageGrid.append(isoPanel, infoPanel);

      // Compact 5-Domain Comparison Table (clickable rows)
      const tblWrap = document.createElement('div');
      tblWrap.className = 'v2-table-wrap mod-scale-table-wrap';
      const tbl = document.createElement('table');
      tbl.className = 'tabular-nums';
      tbl.innerHTML =
        '<thead><tr>' +
          `<th>${ctx.esc(t('Scale-Up 域', 'Scale-Up Domain'))}</th>` +
          `<th>${ctx.esc(t('单域卡数', 'Chips'))}</th>` +
          `<th>${ctx.esc(t('单域总 HBM', 'Aggregate HBM'))}</th>` +
          `<th>${ctx.esc(t('单卡互联', 'Per-Chip Link'))}</th>` +
          `<th>${ctx.esc(t('聚合带宽 / 拓扑', 'Aggregate BW / Fabric'))}</th>` +
        '</tr></thead>';
      const tbody = document.createElement('tbody');
      for (const d of DOMAINS) {
        const tr = document.createElement('tr');
        tr.className = d.id === state.dom ? 'is-selected' : '';
        tr.tabIndex = 0;
        tr.innerHTML =
          `<td><strong>${ctx.esc(t(d.name))}</strong></td>` +
          `<td>${ctx.esc(atlas.fmt.num(d.maxChips))}</td>` +
          `<td>${ctx.esc(t(d.domainHbmLabel))}</td>` +
          `<td>${ctx.esc(t(d.perChipBwLabel))}</td>` +
          `<td>${ctx.esc(t(d.aggBwLabel))}</td>`;
        const pick = () => {
          state.dom = d.id;
          state.iso = d.defaultIso;
          state.isoGen = d.defaultIsoGen || 'blackwell';
          if (state.ep > d.maxChips) state.ep = Math.min(d.maxChips, d.id === 'tpupod' ? 256 : d.maxChips);
          syncUrl();
          renderAll();
        };
        tr.addEventListener('click', pick);
        tr.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            pick();
          }
        });
        tbody.append(tr);
      }
      tbl.append(tbody);
      tblWrap.append(tbl);

      domSection.append(domHead, stageGrid, tblWrap);

      /* ============ SECTION 2: MoE PARALLELISM & PP KV-CANCELLATION SANDBOX ============ */
      const sbSection = document.createElement('section');
      sbSection.id = 'mod-scale-sandbox';
      sbSection.className = 'v2-card mod-scale-sandbox';

      const sbHead = document.createElement('div');
      sbHead.className = 'mod-scale-sec-head';
      const sbH3 = document.createElement('h3');
      sbH3.textContent = t(
        '2. MoE 并行部署决策沙盒：为什么 PP 摊得掉权重，摊不掉 KV Cache？',
        '2. MoE Parallelism Sandbox: Why PP Amortizes Weights but Never KV Cache'
      );

      // Placement rule strip (2 compact badges, zero filler prose)
      const ruleStrip = document.createElement('div');
      ruleStrip.className = 'mod-scale-rule-strip';
      ruleStrip.innerHTML =
        `<span class="mod-scale-rule mod-scale-rule-in">${ctx.esc(t('域内高速 Scale-Up：锁死 EP (All-to-All) + TP (AllReduce)', 'Intra-Domain Scale-Up: Lock EP (All-to-All) + TP (AllReduce)'))}</span>` +
        `<span class="mod-scale-rule mod-scale-rule-out">${ctx.esc(t('跨机柜 Scale-Out (IB/RoCE 慢 ~8×)：只切层边界 PP', 'Cross-Rack Scale-Out (~8× slower): Split Layers via PP Only'))}</span>`;

      sbHead.append(sbH3, ruleStrip);

      // Quick Scenario Presets
      const presetBar = document.createElement('div');
      presetBar.className = 'mod-scale-preset-bar';
      const presetLbl = document.createElement('span');
      presetLbl.className = 'mod-scale-preset-lbl';
      presetLbl.textContent = t('典型场景', 'Presets');
      const presetBtns = document.createElement('div');
      presetBtns.className = 'v2-pills';
      for (const p of PRESETS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'v2-pill';
        btn.textContent = t(p.label);
        btn.addEventListener('click', () => {
          const nextDom = getDomain(p.patch.dom);
          state = {
            ...state,
            ...p.patch,
            iso: nextDom.defaultIso,
            isoGen: nextDom.defaultIsoGen || 'blackwell'
          };
          syncUrl();
          renderAll();
        });
        presetBtns.append(btn);
      }
      presetBar.append(presetLbl, presetBtns);

      // 2-Column Sandbox Body: Left = Controls, Right = Formula + Stacked SVG Chart + Alerts
      const sbGrid = document.createElement('div');
      sbGrid.className = 'mod-scale-sb-grid';

      const controls = document.createElement('div');
      controls.className = 'mod-scale-controls';

      const onSlider = (key) => (val) => {
        state[key] = val;
        syncUrl();
        renderSandboxOutputs();
      };

      controls.append(
        atlas.ui.slider({
          id: 'mod-d-tot',
          label: { zh: '总权重显存 W (FP8)', en: 'Total Weights W (FP8)' },
          min: 200, max: 6000, step: 50, value: state.tot,
          formatValue: (v) => v >= 1000 ? `${(v / 1000).toFixed(2)} TB (${v} GB)` : `${v} GB`,
          onInput: onSlider('tot')
        }),
        atlas.ui.slider({
          id: 'mod-d-ep',
          label: { zh: `Scale-Up 域内卡数 N_up (EP×TP，当前域上限 ${domain.maxChips})`, en: `Scale-Up Chips N_up (EP×TP, domain max ${domain.maxChips})` },
          min: 4, max: 576, step: 4, value: state.ep,
          formatValue: (v) => `${v} ${t('卡', 'chips')}`,
          onInput: onSlider('ep')
        }),
        atlas.ui.slider({
          id: 'mod-d-pp',
          label: { zh: '跨机柜流水线级数 P (PP)', en: 'Cross-Rack Pipeline Stages P' },
          min: 1, max: 8, step: 1, value: state.pp,
          formatValue: (v) => `P = ${v} (${t('在途', 'B')} = ${v * state.b})`,
          onInput: (val) => {
            state.pp = val;
            const bOut = controls.querySelector('#mod-d-b')?.closest('.v2-slider')?.querySelector('output');
            if (bOut) bOut.textContent = `b = ${state.b} (${t('总 B', 'B')} = ${state.b * state.pp})`;
            syncUrl();
            renderSandboxOutputs();
          }
        }),
        atlas.ui.slider({
          id: 'mod-d-b',
          label: { zh: '单级微批并发 b（总 B = P×b）', en: 'Micro-Batch / Stage b (B = P×b)' },
          min: 16, max: 1536, step: 16, value: state.b,
          formatValue: (v) => `b = ${v} (${t('总 B', 'B')} = ${v * state.pp})`,
          onInput: (val) => {
            state.b = val;
            const ppOut = controls.querySelector('#mod-d-pp')?.closest('.v2-slider')?.querySelector('output');
            if (ppOut) ppOut.textContent = `P = ${state.pp} (${t('在途', 'B')} = ${state.pp * state.b})`;
            syncUrl();
            renderSandboxOutputs();
          }
        }),
        atlas.ui.slider({
          id: 'mod-d-seq',
          label: { zh: '单请求上下文长度 L (Tokens)', en: 'Context Length L (Tokens)' },
          min: 4096, max: 204800, step: 4096, value: state.seq,
          formatValue: (v) => {
            const prof = getKvProfile(state.kv);
            const gb = (v * prof.kbPerToken) / (1024 * 1024);
            return `${formatTok(v)} (${gb.toFixed(2)} GB/req)`;
          },
          onInput: onSlider('seq')
        })
      );

      // KV Precision / Attention Compression Selector
      const kvBlock = document.createElement('div');
      kvBlock.className = 'mod-scale-kv-block';
      const kvLbl = document.createElement('div');
      kvLbl.className = 'mod-scale-kv-lbl';
      kvLbl.textContent = t('KV Cache 压缩格式（单 token 显存）', 'KV Cache Format (Bytes / Token)');
      const kvPills = atlas.ui.pills({
        items: KV_PROFILES.map((k) => ({ id: k.id, label: k.short })),
        active: state.kv,
        ariaLabel: { zh: '选择 KV Cache 格式', en: 'Select KV Cache format' },
        onSelect: (id) => {
          state.kv = id;
          for (const b of kvPills.querySelectorAll('.v2-pill')) {
            b.setAttribute('aria-selected', String(b.dataset.id === id));
          }
          const seqOut = controls.querySelector('#mod-d-seq')?.closest('.v2-slider')?.querySelector('output');
          if (seqOut) {
            const prof = getKvProfile(state.kv);
            const gb = (state.seq * prof.kbPerToken) / (1024 * 1024);
            seqOut.textContent = `${formatTok(state.seq)} (${gb.toFixed(2)} GB/req)`;
          }
          syncUrl();
          renderSandboxOutputs();
        }
      });
      kvBlock.append(kvLbl, kvPills);
      controls.append(kvBlock);

      sandboxOutputsHost = document.createElement('div');
      sandboxOutputsHost.className = 'mod-scale-outputs-host';

      sbGrid.append(controls, sandboxOutputsHost);
      sbSection.append(sbHead, presetBar, sbGrid);

      container.append(domSection, sbSection);
      root.replaceChildren(container);
      renderSandboxOutputs();
    };

    renderAll();

    return {
      update(nextCtx) {
        ctx = nextCtx;
        renderAll();
      }
    };
  }

  let controller = null;

  atlas.registerModule('scaleup', {
    order: 4,
    stub: false,
    label: { zh: 'Scale-Up 与 MoE', en: 'Scale-Up & MoE' },
    subtitle: {
      zh: 'Hopper 8 卡 → Blackwell NVL72 → Rubin NVL576 → TPU 3D Torus → 昇腾 Atlas A3，演示为何 PP 摊得掉权重显存、摊不掉 KV Cache。',
      en: 'Hopper 8-GPU → NVL72 → NVL576 → TPU 3D Torus → Ascend Atlas A3, plus interactive proof that PP amortizes weights but not KV Cache.'
    },
    params: ['dom', 'iso', 'ep', 'pp', 'b', 'seq', 'tot', 'kv'],
    mount(root, ctx) {
      controller = createModuleController(root, ctx);
    },
    update(root, ctx) {
      if (controller) controller.update(ctx);
      else controller = createModuleController(root, ctx);
    },
    unmount() {
      controller = null;
    }
  });
})();
