/* W3 Exclusive: Three Lightweight 2.5D Isometric SVG Renderers (powered by window.NVIso).
 * Registered via NVAtlas.registerDiagram('iso-dual-die' | 'iso-nvl72-rack' | 'iso-tpu-torus', renderFn).
 * Supports Official High-Res Figure + Bilingual Annotations when NVAtlas.ui.officialFigure is available,
 * with one-click toggle to minimalist, high-contrast 2.5D Interactive Schematic Mode.
 * Zero Three.js, zero external dependencies, 100% light/dark & ZH/EN reactive. */
(() => {
  'use strict';

  const atlas = window.NVAtlas;
  const iso = window.NVIso;
  if (!atlas || !iso) return;

  const {
    svgEl,
    createCanvas,
    isoPoint,
    isoBox,
    isoSlab,
    isoStack,
    isoPolyline,
    isoArrow
  } = iso;

  const t = (zh, en) => atlas.t(zh, en);

  function hasOfficialRenderer() {
    return Boolean(atlas.ui && typeof atlas.ui.officialFigure === 'function');
  }

  function addCallout(svg, anchorPt, labelX, labelY, anchor, title, sub, toneVar) {
    const g = svgEl('g', { class: 'iso-callout' });
    const strokeCol = toneVar || 'var(--outline)';
    // Measure approximate visual text span so the diagonal leader exits from the inner edge
    // and NEVER crosses any title or subtitle characters.
    const estWidth = (str, px) => {
      let w = 0;
      for (const ch of String(str || '')) w += /[\u4e00-\u9fff]/.test(ch) ? px : px * 0.58;
      return w;
    };
    const span = Math.min(148, Math.max(76, estWidth(title, 11.5), estWidth(sub, 9.6)) + 6);
    const innerX = anchor === 'start' ? labelX + span : labelX - span;
    const ruleY = labelY;

    g.append(
      svgEl('circle', { cx: anchorPt.x, cy: anchorPt.y, r: 2.8, fill: strokeCol }),
      svgEl('polyline', {
        points: `${labelX},${ruleY} ${innerX},${ruleY} ${anchorPt.x},${anchorPt.y}`,
        fill: 'none',
        stroke: strokeCol,
        'stroke-width': 1.1,
        'stroke-dasharray': '3 2.5',
        opacity: 0.85
      }),
      svgEl('text', {
        x: labelX,
        y: ruleY - 6,
        'text-anchor': anchor,
        'font-size': 11.5,
        'font-weight': 650,
        fill: 'var(--foreground)',
        class: 'iso-text-halo'
      }, title)
    );
    if (sub) {
      g.append(svgEl('text', {
        x: labelX,
        y: ruleY + 13,
        'text-anchor': anchor,
        'font-size': 10,
        'font-weight': 500,
        fill: 'var(--subtle)',
        class: 'iso-text-halo'
      }, sub));
    }
    svg.append(g);
  }

  function makeInspector(part) {
    const el = document.createElement('div');
    el.className = 'iso-inspector';
    const top = document.createElement('div');
    top.className = 'iso-inspector-head';

    const title = document.createElement('strong');
    title.className = 'iso-inspector-title';
    title.textContent = t(part.title);

    const badge = atlas.ui.badge(part.metric, part.tone || 'neutral');
    top.append(title, badge);

    const body = document.createElement('p');
    body.className = 'iso-inspector-body';
    body.textContent = t(part.detail);

    el.append(top, body);
    return el;
  }

  function bindInteractiveGroups(svg, state, partsById, onPartChange) {
    const groups = [...svg.querySelectorAll('[data-part]')];
    const applyHighlight = (activeId) => {
      for (const g of groups) {
        const pid = g.getAttribute('data-part');
        g.classList.toggle('iso-is-active', Boolean(activeId && pid === activeId));
        g.classList.toggle('iso-is-dim', Boolean(activeId && pid !== activeId));
      }
      if (activeId && partsById[activeId]) onPartChange(partsById[activeId]);
    };

    for (const g of groups) {
      const pid = g.getAttribute('data-part');
      if (!pid) continue;
      g.addEventListener('mouseenter', () => {
        state.hover = pid;
        applyHighlight(pid);
      });
      g.addEventListener('mouseleave', () => {
        state.hover = null;
        applyHighlight(state.selected);
      });
      g.addEventListener('click', () => {
        state.selected = pid;
        applyHighlight(pid);
      });
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          state.selected = pid;
          applyHighlight(pid);
        }
      });
    }
    applyHighlight(state.selected);
    return applyHighlight;
  }

  /**
   * Renders Official High-Res Figure (via NVAtlas.ui.officialFigure when present)
   * paired with interactive bilingual engineering annotations. Falls back cleanly
   * to the 2.5D interactive schematic if the image fails to load.
   */
  function buildOfficialView({ officialSpec, parts, state, onFallbackToIso }) {
    const host = document.createElement('div');
    host.className = 'iso-official-wrap';

    let figNode = null;
    try {
      figNode = atlas.ui.officialFigure({
        id: officialSpec.id,
        key: officialSpec.key,
        title: t(officialSpec.title),
        caption: t(officialSpec.caption),
        source: t(officialSpec.source),
        alt: t(officialSpec.title),
        zoomable: true
      });
    } catch {
      figNode = null;
    }

    if (!figNode) {
      onFallbackToIso();
      return null;
    }

    const img = figNode.querySelector && figNode.querySelector('img');
    if (img) {
      img.addEventListener('error', () => {
        onFallbackToIso();
      }, { once: true });
    }

    const annBar = document.createElement('div');
    annBar.className = 'iso-chip-row';
    const inspectorHost = document.createElement('div');
    inspectorHost.className = 'iso-inspector-host';

    const keys = Object.keys(parts);
    const selectPart = (pid) => {
      state.selected = pid;
      const part = parts[pid] || parts[keys[0]];
      if (part) inspectorHost.replaceChildren(makeInspector(part));
      for (const b of annBar.querySelectorAll('.iso-chip')) {
        b.setAttribute('aria-pressed', String(b.dataset.partId === pid));
      }
    };

    for (const pid of keys) {
      const p = parts[pid];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'iso-chip';
      b.dataset.partId = pid;
      b.textContent = t(p.shortLabel || p.title);
      b.addEventListener('click', () => selectPart(pid));
      annBar.append(b);
    }

    selectPart(state.selected && parts[state.selected] ? state.selected : keys[0]);
    host.append(figNode, annBar, inspectorHost);
    return host;
  }

  function makeModeSwitch(state, onChange) {
    if (!hasOfficialRenderer()) return null;
    return atlas.ui.pills({
      items: [
        { id: 'official', label: { zh: '官方原图 + 标注', en: 'Official + Callouts' } },
        { id: 'iso', label: { zh: '2.5D 交互结构', en: '2.5D Interactive' } }
      ],
      active: state.renderMode,
      ariaLabel: { zh: '切换官方原图与 2.5D 结构图', en: 'Switch between official diagram and 2.5D schematic' },
      onSelect: (id) => {
        state.renderMode = id;
        onChange();
      }
    });
  }

  /* =========================================================================
   * DIAGRAM 1: iso-dual-die
   * Blackwell / Rubin Dual-Die + CoWoS-L + 10 TB/s NV-HBI + 8x HBM Cutaway
   * ========================================================================= */
  function renderDualDie(container, opts = {}) {
    const state = {
      gen: opts.gen === 'rubin' || opts.arch === 'rubin' ? 'rubin' : 'blackwell',
      explode: typeof opts.explode === 'number' ? opts.explode : 0.44,
      selected: opts.selected || 'nvhbi',
      hover: null,
      renderMode: opts.mode || (hasOfficialRenderer() ? 'official' : 'iso')
    };

    const wrap = document.createElement('div');
    wrap.className = 'iso-widget iso-dual-die';

    const getParts = () => {
      const isRubin = state.gen === 'rubin';
      return {
        dies: {
          id: 'dies',
          tone: 'green',
          shortLabel: { zh: '双光罩 Die', en: 'Dual Dies' },
          title: {
            zh: isRubin ? '双光罩极限算力 Die（Vera Rubin R200）' : '双光罩极限算力 Die（Blackwell B200）',
            en: isRubin ? 'Dual Reticle-Limit Compute Dies (Vera Rubin R200)' : 'Dual Reticle-Limit Compute Dies (Blackwell B200)'
          },
          metric: { zh: '~858 mm² × 2 · 单一逻辑 GPU', en: '~858 mm² × 2 · Single Logical GPU' },
          detail: {
            zh: isRubin
              ? '光刻机单次曝光上限约 858 mm²，单裸片已碰物理天花板。Rubin 延续双光罩合封路线，升级第六代 Tensor Core 与 NVLink 6（3.6 TB/s/GPU），软件视角依然是无 NUMA 割裂的单颗 GPU。'
              : 'EUV 光刻单次曝光上限约 858 mm²，单 Die 面积无法继续放大。Blackwell 将两颗接近光罩极限的裸片合封为 2,080 亿晶体管，通过统一缓存一致性对外呈现为 1 颗逻辑 GPU。',
            en: isRubin
              ? 'EUV reticle area caps monolithic silicon near ~858 mm². Vera Rubin continues dual-reticle packaging with 6th-gen Tensor Cores and NVLink 6 (3.6 TB/s/GPU), presented to software as one logical GPU.'
              : 'EUV lithography caps a single die near ~858 mm². Blackwell pairs two reticle-limit dies (208B transistors total) into one cache-coherent logical GPU with zero cross-die NUMA split.'
          }
        },
        nvhbi: {
          id: 'nvhbi',
          tone: 'orange',
          shortLabel: { zh: 'NV-HBI 10 TB/s', en: 'NV-HBI 10 TB/s' },
          title: { zh: 'NV-HBI 片间高速桥接通道', en: 'NV-HBI Die-to-Die Coherent Bridge' },
          metric: { zh: '10 TB/s 双向全一致带宽', en: '10 TB/s Bidirectional Coherent' },
          detail: {
            zh: '为什么双芯不会退化成两张卡？中央 NV-HBI 提供 10 TB/s 缓存一致带宽（高于整卡 8 TB/s 的 HBM3e 带宽），让两颗 Die 共享 L2 与全局显存空间，算子开发无需感知双芯边界。',
            en: 'Why do two dies act like one GPU instead of two? The 10 TB/s cache-coherent NV-HBI bridge exceeds aggregate HBM3e bandwidth (8 TB/s), unifying L2 and HBM so kernels never handle a split-GPU boundary.'
          }
        },
        cowos: {
          id: 'cowos',
          tone: 'purple',
          shortLabel: { zh: 'CoWoS-L 硅桥', en: 'CoWoS-L LSI' },
          title: { zh: 'CoWoS-L 局部硅桥中介层（LSI）', en: 'CoWoS-L Local Silicon Bridge Interposer' },
          metric: { zh: '有机 RDL + 嵌入式高密硅桥', en: 'Organic RDL + Embedded LSI Bridges' },
          detail: {
            zh: '整片超大 CoWoS-S 硅中介层在 3.3× 光罩尺寸下良率骤降且易翘曲。CoWoS-L 改用有机 RDL 承载主体面积，仅在双 Die 接缝与 HBM 边缘嵌入局部硅桥（LSI），兼顾走线密度与量产良率。',
            en: 'Monolithic CoWoS-S silicon interposers suffer warpage and yield loss at 3.3× reticle size. CoWoS-L embeds dense Local Silicon Interconnect (LSI) bridges inside an organic RDL carrier strictly where ultra-fine traces are needed.'
          }
        },
        hbm: {
          id: 'hbm',
          tone: 'blue',
          shortLabel: { zh: isRubin ? '8× HBM4' : '8× HBM3e', en: isRubin ? '8× HBM4' : '8× HBM3e' },
          title: {
            zh: isRubin ? '8 组 HBM4 垂直堆叠显存' : '8 组 HBM3e 垂直堆叠显存',
            en: isRubin ? '8× HBM4 Vertical DRAM Stacks' : '8× HBM3e Vertical DRAM Stacks'
          },
          metric: {
            zh: isRubin ? '288 GB · ~22 TB/s · NVLink 6' : '192 GB · 8.0 TB/s · NVLink 5',
            en: isRubin ? '288 GB · ~22 TB/s · NVLink 6' : '192 GB · 8.0 TB/s · NVLink 5'
          },
          detail: {
            zh: isRubin
              ? '升级 HBM4（2048-bit 宽接口）后单卡带宽跃升至 ~22 TB/s，全显存排空周期压缩到 ~13–15 ms，直接抬高长上下文 MoE Decode 的带宽下界。'
              : '两侧对称排布 8 组垂直 TSV 堆叠 HBM3e（每侧 4 组），合计 192 GB（B300 达 288 GB）与 8.0 TB/s 带宽，紧贴双算力 Die 缩短访存走线距离。',
            en: isRubin
              ? 'Upgrading to HBM4 (2048-bit per stack) raises bandwidth toward ~22 TB/s, cutting full-HBM drain time to ~13–15 ms and easing long-context MoE decode bottlenecks.'
              : 'Eight symmetric vertical TSV HBM3e stacks (4 per flank) deliver 192 GB (288 GB on B300) at 8.0 TB/s, positioned millimeters from the compute dies.'
          }
        },
        substrate: {
          id: 'substrate',
          tone: 'neutral',
          shortLabel: { zh: '封装基板', en: 'Substrate' },
          title: { zh: '高密有机封装基板（Substrate）', en: 'Organic Package Substrate' },
          metric: { zh: '1,000–1,400W 供电 + NVLink 引出', en: '1,000–1,400W Power + NVLink I/O' },
          detail: {
            zh: '底层多层高密基板垂直稳压供给千瓦级大电流，并将外部 NVLink 5/6 与 PCIe Gen6 高速差分通道扇出到计算主板。',
            en: 'Multi-layer organic substrate delivers kilowatt-class current vertically to both dies while routing high-speed NVLink 5/6 and PCIe Gen6 lanes to the board.'
          }
        }
      };
    };

    const draw = () => {
      const isRubin = state.gen === 'rubin';
      const parts = getParts();

      const toolbar = document.createElement('div');
      toolbar.className = 'iso-toolbar';

      const genPills = atlas.ui.pills({
        items: [
          { id: 'blackwell', label: { zh: 'Blackwell B200 (HBM3e)', en: 'Blackwell B200 (HBM3e)' } },
          { id: 'rubin', label: { zh: 'Vera Rubin R200 (HBM4)', en: 'Vera Rubin R200 (HBM4)' } }
        ],
        active: state.gen,
        ariaLabel: { zh: '切换芯片封装代际', en: 'Select package generation' },
        onSelect: (id) => {
          state.gen = id;
          draw();
        }
      });

      const modeSwitch = makeModeSwitch(state, draw);
      toolbar.append(genPills);

      if (state.renderMode === 'official' && hasOfficialRenderer()) {
        if (modeSwitch) toolbar.append(modeSwitch);
        const officialNode = buildOfficialView({
          officialSpec: {
            id: isRubin ? 'rubin-dual-die' : 'blackwell-dual-die',
            key: isRubin ? 'rubin-dual-die' : 'blackwell-dual-die',
            title: isRubin
              ? { zh: 'Vera Rubin 双 Die + HBM4 官方架构图', en: 'Vera Rubin Dual-Die + HBM4 Official Diagram' }
              : { zh: 'Blackwell 双 Die + CoWoS-L + 10 TB/s NV-HBI 官方架构图', en: 'Blackwell Dual-Die + CoWoS-L + 10 TB/s NV-HBI Official Diagram' },
            caption: isRubin
              ? { zh: '双光罩极限算力 Die + 8× HBM4（~22 TB/s）+ NVLink 6（3.6 TB/s）', en: 'Dual reticle-limit compute dies + 8× HBM4 (~22 TB/s) + NVLink 6 (3.6 TB/s)' }
              : { zh: '双光罩极限算力 Die + 10 TB/s NV-HBI + CoWoS-L 硅桥 + 8× HBM3e', en: 'Dual reticle-limit dies + 10 TB/s NV-HBI + CoWoS-L bridge + 8× HBM3e' },
            source: { zh: '来源：NVIDIA Technical Blog / GTC 架构发布', en: 'Source: NVIDIA Technical Blog / GTC Architecture' }
          },
          parts,
          state,
          onFallbackToIso: () => {
            state.renderMode = 'iso';
            draw();
          }
        });
        if (officialNode) {
          wrap.replaceChildren(toolbar, officialNode);
          return;
        }
      }

      const explodeWrap = document.createElement('label');
      explodeWrap.className = 'iso-mini-slider';
      const explodeText = document.createElement('span');
      explodeText.textContent = t('分层展开', 'Explode');
      const explodeRange = document.createElement('input');
      explodeRange.type = 'range';
      explodeRange.min = '0';
      explodeRange.max = '100';
      explodeRange.step = '5';
      explodeRange.value = String(Math.round(state.explode * 100));
      explodeRange.setAttribute('aria-label', t('分层展开比例', 'Layer explode ratio'));
      explodeRange.addEventListener('input', () => {
        state.explode = Number(explodeRange.value) / 100;
        renderSvgOnly();
      });
      explodeWrap.append(explodeText, explodeRange);
      toolbar.append(explodeWrap);
      if (modeSwitch) toolbar.append(modeSwitch);

      const layerBar = document.createElement('div');
      layerBar.className = 'iso-chip-row';
      const layerOrder = ['dies', 'nvhbi', 'cowos', 'hbm', 'substrate'];

      const stage = document.createElement('div');
      stage.className = 'iso-stage';
      const inspectorHost = document.createElement('div');
      inspectorHost.className = 'iso-inspector-host';

      let applyHighlight = () => {};
      const updateInspector = (part) => {
        inspectorHost.replaceChildren(makeInspector(part));
        for (const btn of layerBar.querySelectorAll('.iso-chip')) {
          btn.setAttribute('aria-pressed', String(btn.dataset.partId === part.id));
        }
      };

      for (const pid of layerOrder) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'iso-chip';
        b.dataset.partId = pid;
        b.setAttribute('aria-pressed', String(state.selected === pid));
        b.textContent = t(parts[pid].shortLabel);
        b.addEventListener('click', () => {
          state.selected = pid;
          applyHighlight(pid);
        });
        layerBar.append(b);
      }

      const renderSvgOnly = () => {
        const curSpread = state.explode * 26;
        const origin = { ox: 360, oy: 266, scale: 0.94, ratio: 0.88 };
        const zSub = 0;
        const zCowos = 15 + curSpread * 0.95;
        const zTop = 27 + curSpread * 2.0;

        const svg = createCanvas(720, 416, t(
          'Blackwell / Rubin 双 Die + CoWoS-L + 8 组 HBM 2.5D 剖面图',
          'Blackwell / Rubin Dual-Die + CoWoS-L + 8x HBM 2.5D Cutaway'
        ));

        // Soft ground plane shadow
        const shPts = [
          isoPoint(-130, -98, -5, origin),
          isoPoint(130, -98, -5, origin),
          isoPoint(130, 98, -5, origin),
          isoPoint(-130, 98, -5, origin)
        ].map((p) => `${p.x},${p.y}`).join(' ');
        svg.append(svgEl('polygon', { points: shPts, class: 'iso-drop-shadow' }));

        // Layer 1: Organic Package Substrate
        const subGroup = svgEl('g', {
          class: 'iso-part iso-interactive',
          'data-part': 'substrate',
          tabindex: '0',
          'aria-label': t(parts.substrate.title)
        });
        subGroup.append(isoSlab({
          x: -126, y: -96, z: zSub, dx: 252, dy: 192, dz: 11,
          gridStep: 32, origin, tone: 'neutral', strokeWidth: 1.1
        }));
        for (let bx = -108; bx <= 108; bx += 24) {
          const p = isoPoint(bx, 96, zSub - 2.4, origin);
          subGroup.append(svgEl('circle', { cx: p.x, cy: p.y, r: 1.7, fill: 'var(--outline)', opacity: 0.7 }));
        }
        for (let by = -78; by <= 78; by += 24) {
          const p = isoPoint(126, by, zSub - 2.4, origin);
          subGroup.append(svgEl('circle', { cx: p.x, cy: p.y, r: 1.7, fill: 'var(--outline)', opacity: 0.7 }));
        }
        svg.append(subGroup);

        // Layer 2: CoWoS-L Interposer + Embedded LSI Silicon Bridges
        const cowosGroup = svgEl('g', {
          class: 'iso-part iso-interactive',
          'data-part': 'cowos',
          tabindex: '0',
          'aria-label': t(parts.cowos.title)
        });
        cowosGroup.append(isoSlab({
          x: -112, y: -84, z: zCowos, dx: 224, dy: 168, dz: 7,
          gridStep: 28, origin, tone: 'purple', strokeWidth: 1.0
        }));
        for (const ly of [-44, -11, 22]) {
          cowosGroup.append(isoBox({
            x: -13, y: ly, z: zCowos + 2, dx: 26, dy: 22, dz: 6.2,
            origin, tone: 'orange', strokeWidth: 0.9
          }));
        }
        svg.append(cowosGroup);

        // Layer 3 & 4: Painter's order (increasing x + y)
        const hbmYPositions = [-72, -33, 6, 45];
        const hbmLayers = isRubin ? 8 : 6;
        const hbmTone = isRubin ? 'accent' : 'blue';
        const items = [];

        for (let i = 0; i < 4; i++) {
          const y = hbmYPositions[i];
          items.push({
            sort: -92 + (y + 13),
            node: isoStack({
              x: -106, y, z: zTop, dx: 26, dy: 26,
              layers: hbmLayers, layerHeight: 2.5, gap: 1.35,
              origin, tone: hbmTone, strokeWidth: 0.85,
              interactive: true, dataset: { part: 'hbm' },
              ariaLabel: t(parts.hbm.title)
            })
          });
          items.push({
            sort: 92 + (y + 13),
            node: isoStack({
              x: 80, y, z: zTop, dx: 26, dy: 26,
              layers: hbmLayers, layerHeight: 2.5, gap: 1.35,
              origin, tone: hbmTone, strokeWidth: 0.85,
              interactive: true, dataset: { part: 'hbm' },
              ariaLabel: t(parts.hbm.title)
            })
          });
        }

        const buildDie = (x0, labelText) => {
          const g = svgEl('g', {
            class: 'iso-part iso-interactive',
            'data-part': 'dies',
            tabindex: '0',
            'aria-label': t(parts.dies.title)
          });
          g.append(isoBox({
            x: x0, y: -60, z: zTop, dx: 56, dy: 120, dz: 14,
            origin, tone: 'green', strokeWidth: 1.15
          }));
          const tz = zTop + 14;
          for (let gx = x0 + 19; gx < x0 + 54; gx += 19) {
            const a = isoPoint(gx, -56, tz, origin);
            const b = isoPoint(gx, 56, tz, origin);
            g.append(svgEl('line', {
              x1: a.x, y1: a.y, x2: b.x, y2: b.y,
              stroke: 'var(--green)', 'stroke-width': 0.6, opacity: 0.36
            }));
          }
          for (let gy = -32; gy <= 32; gy += 32) {
            const a = isoPoint(x0 + 3, gy, tz, origin);
            const b = isoPoint(x0 + 53, gy, tz, origin);
            g.append(svgEl('line', {
              x1: a.x, y1: a.y, x2: b.x, y2: b.y,
              stroke: 'var(--green)', 'stroke-width': 0.6, opacity: 0.36
            }));
          }
          const c = isoPoint(x0 + 28, 0, tz + 1, origin);
          g.append(svgEl('text', {
            x: c.x, y: c.y + 3, 'text-anchor': 'middle',
            'font-size': 11, 'font-weight': 700,
            fill: 'var(--foreground)', class: 'iso-text-halo'
          }, labelText));
          return g;
        };

        items.push({ sort: -37, node: buildDie(-65, 'Die 0') });
        items.push({ sort: 37, node: buildDie(9, 'Die 1') });

        const buildNvHbi = () => {
          const g = svgEl('g', {
            class: 'iso-part iso-interactive',
            'data-part': 'nvhbi',
            tabindex: '0',
            'aria-label': t(parts.nvhbi.title)
          });
          g.append(isoBox({
            x: -9, y: -54, z: zTop + 2, dx: 18, dy: 108, dz: 10,
            origin, tone: 'orange', strokeWidth: 1.15, opacity: 0.96
          }));
          for (const ty of [-38, -13, 13, 38]) {
            g.append(isoPolyline([[-18, ty, zTop + 14], [18, ty, zTop + 14]], {
              origin, tone: 'orange', strokeWidth: 2.4, animated: true
            }));
          }
          return g;
        };
        items.push({ sort: 1, node: buildNvHbi() });

        items.sort((a, b) => a.sort - b.sort);
        for (const it of items) svg.append(it.node);

        // Generous outer-margin callout labels (zero overlap, zero edge clipping)
        addCallout(
          svg,
          isoPoint(-93, -54, zTop + hbmLayers * 3.8, origin),
          18, 78, 'start',
          isRubin ? t('8× HBM4 堆栈', '8× HBM4 Stacks') : t('8× HBM3e 堆栈', '8× HBM3e Stacks'),
          isRubin ? '288 GB · ~22 TB/s' : '192 GB · 8.0 TB/s',
          isRubin ? 'var(--accent)' : 'var(--blue)'
        );
        addCallout(
          svg,
          isoPoint(-110, 42, zCowos + 4, origin),
          18, 212, 'start',
          t('CoWoS-L 硅桥', 'CoWoS-L + LSI'),
          t('局部硅桥 · 稳良率', 'Local silicon bridges'),
          'var(--purple)'
        );
        addCallout(
          svg,
          isoPoint(-114, 88, zSub + 5, origin),
          18, 342, 'start',
          t('有机封装基板', 'Package Substrate'),
          isRubin ? 'NVLink 6 · 3.6 TB/s' : 'NVLink 5 · 1.8 TB/s',
          'var(--subtle)'
        );

        addCallout(
          svg,
          isoPoint(0, -44, zTop + 14, origin),
          702, 74, 'end',
          '10 TB/s NV-HBI',
          t('双芯一致高速桥', 'Coherent die bridge'),
          'var(--orange)'
        );
        addCallout(
          svg,
          isoPoint(52, -18, zTop + 14, origin),
          702, 200, 'end',
          t('Die 0 + Die 1', 'Dual Reticle Dies'),
          t('~858 mm² 光罩 × 2', '~858 mm² reticle × 2'),
          'var(--green)'
        );
        addCallout(
          svg,
          isoPoint(93, 50, zTop + 12, origin),
          702, 332, 'end',
          isRubin ? t('HBM4 2048-bit', 'HBM4 2048-bit') : t('对称 8 通道 HBM', 'Symmetric HBM3e'),
          isRubin ? t('~13–15 ms 排空周期', '~13–15 ms full drain') : t('每侧 4 组贴紧算力核', '4 stacks per flank'),
          isRubin ? 'var(--accent)' : 'var(--blue)'
        );

        stage.replaceChildren(svg);
        applyHighlight = bindInteractiveGroups(svg, state, parts, updateInspector);
      };

      wrap.replaceChildren(toolbar, layerBar, stage, inspectorHost);
      renderSvgOnly();
    };

    draw();
    if (container) container.replaceChildren(wrap);
    return wrap;
  }

  /* =========================================================================
   * DIAGRAM 2: iso-nvl72-rack
   * GB200 NVL72 Rack Cutaway (10+8=18 Compute + 9 Switch + Rear Copper + Cooling)
   * ========================================================================= */
  function renderNvl72Rack(container, opts = {}) {
    const state = {
      selected: opts.selected || 'backplane',
      traffic: opts.traffic === 'scaleout' ? 'scaleout' : 'alltoall',
      hover: null,
      renderMode: opts.mode || (hasOfficialRenderer() ? 'official' : 'iso')
    };

    const wrap = document.createElement('div');
    wrap.className = 'iso-widget iso-nvl72-rack';

    const getParts = () => ({
      compute: {
        id: 'compute',
        tone: 'green',
        shortLabel: { zh: '计算托盘 (18)', en: 'Compute (18)' },
        title: { zh: '18 个计算托盘（上 10 + 下 8）', en: '18 Compute Trays (10 Upper + 8 Lower)' },
        metric: { zh: '72 GPU · 36 Grace · 13.8 TB HBM3e', en: '72 GPUs · 36 Grace · 13.8 TB HBM3e' },
        detail: {
          zh: '每 1U 托盘含 2 Grace CPU + 4 Blackwell GPU。上下分置把 9 个交换托盘夹在正中，将最远 GPU 到 NVSwitch 的铜缆走线长度砍半。',
          en: 'Each 1U tray houses 2 Grace CPUs + 4 Blackwell GPUs. Splitting 10 upper and 8 lower trays around the 9 mid-rack switch trays halves worst-case copper trace reach.'
        }
      },
      switch: {
        id: 'switch',
        tone: 'purple',
        shortLabel: { zh: '交换托盘 (9)', en: 'NVSwitch (9)' },
        title: { zh: '9 个 NVLink 交换托盘（机柜中段）', en: '9 NVLink Switch Trays (Mid-Rack)' },
        metric: { zh: '18 颗 NVSwitch 5 · 任意两卡 2 跳直达', en: '18× NVSwitch 5 · 2-Hop Full Mesh' },
        detail: {
          zh: '18 颗第五代 NVSwitch 构成无阻塞单域全互联矩阵并支持在网计算 SHARP，MoE 的 All-to-All 专家路由完全不经过主机 CPU 或跨机柜网卡。',
          en: '18 NVSwitch 5 ASICs form a non-blocking single-domain crossbar with SHARP in-network collectives, keeping MoE All-to-All dispatch completely inside the rack.'
        }
      },
      backplane: {
        id: 'backplane',
        tone: 'orange',
        shortLabel: { zh: '背部铜缆背板', en: 'Copper Backplane' },
        title: { zh: '背部无源铜缆背板（Copper Cartridge）', en: 'Rear Passive Copper Backplane Cartridge' },
        metric: { zh: '5,000+ 铜缆 · 130 TB/s · 1.8 TB/s/GPU', en: '5,000+ Cables · 130 TB/s · 1.8 TB/s/GPU' },
        detail: {
          zh: '无源铜缆零光模块功耗与光电延迟，但线缆密度、弯折半径与重量在 72 卡处逼近极限；一旦出机柜走 IB/RoCE，单卡互联带宽骤降约 8 倍。',
          en: 'Passive copper avoids optical transceiver power and latency, yet cable density and bend radius hit physical limits at 72 GPUs—outside the rack, Scale-Out drops ~8× in bandwidth.'
        }
      },
      cooling: {
        id: 'cooling',
        tone: 'blue',
        shortLabel: { zh: '液冷歧管', en: 'Liquid Cooling' },
        title: { zh: '直连芯片液冷歧管（Direct-to-Chip）', en: 'Direct-to-Chip Liquid Cooling Manifold' },
        metric: { zh: '~120 kW 单机柜热设计功耗', en: '~120 kW Rack Thermal Envelope' },
        detail: {
          zh: '高密度堆叠 72 颗 GPU 换来短距铜缆互联，代价格外集中：单机柜功耗达 ~120 kW，必须采用垂直供/回液歧管直连每个冷板散热。',
          en: 'Packing 72 GPUs tightly enough for passive copper concentrates ~120 kW per rack, far beyond air cooling and requiring vertical supply/return liquid manifolds to every cold plate.'
        }
      }
    });

    const draw = () => {
      const parts = getParts();
      const toolbar = document.createElement('div');
      toolbar.className = 'iso-toolbar';
      const modeSwitch = makeModeSwitch(state, draw);

      if (state.renderMode === 'official' && hasOfficialRenderer()) {
        if (modeSwitch) toolbar.append(modeSwitch);
        const officialNode = buildOfficialView({
          officialSpec: {
            id: 'gb200-nvl72-rack',
            key: 'gb200-nvl72-rack',
            title: { zh: 'GB200 NVL72 机柜与背部铜缆背板官方图', en: 'GB200 NVL72 Rack & Copper Backplane Official Diagram' },
            caption: { zh: '上 10 + 下 8 共 18 计算托盘（72 GPU）夹持中段 9 个 NVSwitch 托盘，背部 5,000+ 铜缆聚合 130 TB/s', en: '18 compute trays (10 upper + 8 lower = 72 GPUs) flanking 9 NVSwitch trays, 5,000+ rear copper cables (130 TB/s)' },
            source: { zh: '来源：NVIDIA GB200 NVL72 Architecture / GTC', en: 'Source: NVIDIA GB200 NVL72 Architecture / GTC' }
          },
          parts,
          state,
          onFallbackToIso: () => {
            state.renderMode = 'iso';
            draw();
          }
        });
        if (officialNode) {
          wrap.replaceChildren(toolbar, officialNode);
          return;
        }
      }

      const highlightPills = atlas.ui.pills({
        items: [
          { id: 'compute', label: { zh: '计算托盘 (18)', en: 'Compute (18)' } },
          { id: 'switch', label: { zh: '交换托盘 (9)', en: 'NVSwitch (9)' } },
          { id: 'backplane', label: { zh: '铜缆背板', en: 'Copper Mesh' } },
          { id: 'cooling', label: { zh: '液冷歧管', en: 'Liquid Cooling' } }
        ],
        active: state.selected,
        ariaLabel: { zh: '高亮机柜部位', en: 'Highlight rack subsystem' },
        onSelect: (id) => {
          state.selected = id;
          draw();
        }
      });

      const trafficPills = atlas.ui.pills({
        items: [
          { id: 'alltoall', label: { zh: '域内 EP All-to-All', en: 'Intra-Rack EP' } },
          { id: 'scaleout', label: { zh: '跨机柜 PP', en: 'Cross-Rack PP' } }
        ],
        active: state.traffic,
        ariaLabel: { zh: '切换通信流量视图', en: 'Switch traffic flow overlay' },
        onSelect: (id) => {
          state.traffic = id;
          draw();
        }
      });

      toolbar.append(highlightPills, trafficPills);
      if (modeSwitch) toolbar.append(modeSwitch);

      const stage = document.createElement('div');
      stage.className = 'iso-stage';
      const inspectorHost = document.createElement('div');
      inspectorHost.className = 'iso-inspector-host';

      const origin = { ox: 344, oy: 378, scale: 0.93, ratio: 0.82 };
      const svg = createCanvas(720, 438, t(
        'GB200 NVL72 机柜 2.5D 纵剖图：18 计算托盘 + 9 交换托盘 + 背部铜缆背板 + 液冷歧管',
        'GB200 NVL72 Rack 2.5D Cutaway: 18 Compute + 9 Switch Trays + Rear Copper Backplane + Liquid Cooling'
      ));

      // Subtle base plinth (no noisy hollow outer cage!)
      svg.append(isoSlab({
        x: -64, y: -74, z: -2, dx: 128, dy: 132, dz: 6,
        origin, tone: 'neutral', strokeWidth: 0.9, opacity: 0.8
      }));

      // Rear Passive Copper Backplane Cartridge (drawn behind rack trays in painter's order)
      const bpGroup = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'backplane',
        tabindex: '0',
        'aria-label': t(parts.backplane.title)
      });
      bpGroup.append(isoBox({
        x: -48, y: -72, z: 8, dx: 96, dy: 12, dz: 274,
        origin, tone: 'orange', strokeWidth: 1.15
      }));
      for (let cx = -36; cx <= 36; cx += 18) {
        bpGroup.append(isoPolyline([[cx, -60, 14], [cx, -60, 276]], {
          origin, tone: 'orange', strokeWidth: 1.1, opacity: 0.65
        }));
      }
      if (state.traffic === 'alltoall') {
        const busTracks = [
          [[-30, -57, 258], [-30, -57, 134], [-30, -57, 36]],
          [[0, -57, 266], [0, -57, 138], [0, -57, 24]],
          [[30, -57, 244], [30, -57, 128], [30, -57, 50]]
        ];
        for (const track of busTracks) {
          bpGroup.append(isoPolyline(track, {
            origin, tone: 'orange', strokeWidth: 2.5, animated: true
          }));
        }
      }
      svg.append(bpGroup);

      // Liquid Cooling Vertical Manifolds on left-side spine
      const coolGroup = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'cooling',
        tabindex: '0',
        'aria-label': t(parts.cooling.title)
      });
      coolGroup.append(isoBox({
        x: -76, y: 12, z: 8, dx: 8, dy: 9, dz: 274,
        origin, tone: 'blue', strokeWidth: 1.05
      }));
      coolGroup.append(isoBox({
        x: -76, y: 27, z: 8, dx: 8, dy: 9, dz: 274,
        origin, tone: 'orange', strokeWidth: 1.0, opacity: 0.88
      }));
      for (const tz of [32, 66, 118, 152, 206, 240, 268]) {
        coolGroup.append(isoPolyline([[-68, 17, tz], [-54, 17, tz]], {
          origin, tone: 'blue', strokeWidth: 1.45
        }));
        coolGroup.append(isoPolyline([[-68, 31, tz], [-54, 31, tz]], {
          origin, tone: 'orange', strokeWidth: 1.25, opacity: 0.8
        }));
      }
      svg.append(coolGroup);

      // 8 Lower Compute Trays
      const lowerCompute = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'compute',
        tabindex: '0',
        'aria-label': t(parts.compute.title)
      });
      for (let i = 0; i < 8; i++) {
        lowerCompute.append(isoBox({
          x: -50, y: -44, z: 10 + i * 9.5, dx: 100, dy: 88, dz: 6.8,
          origin, tone: 'green', strokeWidth: 0.85
        }));
      }
      svg.append(lowerCompute);

      // 9 Middle NVSwitch Trays
      const switchGroup = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'switch',
        tabindex: '0',
        'aria-label': t(parts.switch.title)
      });
      for (let i = 0; i < 9; i++) {
        switchGroup.append(isoBox({
          x: -50, y: -44, z: 92 + i * 9.5, dx: 100, dy: 88, dz: 6.8,
          origin, tone: 'purple', strokeWidth: 0.85
        }));
      }
      svg.append(switchGroup);

      // 10 Upper Compute Trays (top tray reveals 2 Grace + 4 Blackwell chips cleanly)
      const upperCompute = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'compute',
        tabindex: '0',
        'aria-label': t(parts.compute.title)
      });
      for (let i = 0; i < 10; i++) {
        const tz = 184 + i * 9.5;
        upperCompute.append(isoBox({
          x: -50, y: -44, z: tz, dx: 100, dy: 88, dz: 6.8,
          origin, tone: 'green', strokeWidth: 0.85
        }));
        if (i === 9) {
          const topZ = tz + 7;
          for (const gy of [-22, 8]) {
            upperCompute.append(isoBox({
              x: -34, y: gy, z: topZ, dx: 17, dy: 17, dz: 3.5,
              origin, tone: 'purple', strokeWidth: 0.75
            }));
          }
          for (const gx of [-5, 21]) {
            for (const gy of [-24, 8]) {
              upperCompute.append(isoBox({
                x: gx, y: gy, z: topZ, dx: 19, dy: 19, dz: 4.5,
                origin, tone: 'green', strokeWidth: 0.8
              }));
            }
          }
        }
      }
      svg.append(upperCompute);

      // Scale-Out Egress Arrow
      const isOut = state.traffic === 'scaleout';
      svg.append(isoArrow([42, -44, 286], [104, -80, 314], {
        origin,
        tone: isOut ? 'orange' : 'neutral',
        strokeWidth: isOut ? 2.6 : 1.35,
        dashed: true,
        animated: isOut,
        both: true
      }));

      // Left-margin callout labels (x = 18, wide whitespace separation)
      addCallout(
        svg,
        isoPoint(-50, 38, 232, origin),
        18, 108, 'start',
        t('上 10 × 计算托盘', '10× Upper Compute'),
        t('每 1U：2 Grace + 4 GPU', '2 Grace + 4 GPUs / 1U'),
        'var(--green)'
      );
      addCallout(
        svg,
        isoPoint(-76, 24, 152, origin),
        18, 228, 'start',
        t('液冷供/回液歧管', 'Liquid Cooling'),
        t('直连冷板 · ~120 kW', 'Direct cold plate · ~120 kW'),
        'var(--blue)'
      );
      addCallout(
        svg,
        isoPoint(-50, 42, 48, origin),
        18, 348, 'start',
        t('下 8 × 计算托盘', '8× Lower Compute'),
        t('共 18 托盘 = 72 GPU', '18 trays = 72 GPUs'),
        'var(--green)'
      );

      // Right-margin callout labels (x = 702, wide whitespace separation)
      addCallout(
        svg,
        isoPoint(86, -70, 306, origin),
        702, 62, 'end',
        t('Scale-Out 跨机柜', 'Cross-Rack Scale-Out'),
        t('IB/RoCE · 带宽降 ~8×', 'IB/RoCE · ~8× slower'),
        isOut ? 'var(--orange)' : 'var(--subtle)'
      );
      addCallout(
        svg,
        isoPoint(44, -66, 210, origin),
        702, 166, 'end',
        t('背部无源铜缆背板', 'Rear Copper Backplane'),
        t('5,000+ 铜缆 · 130 TB/s', '5,000+ cables · 130 TB/s'),
        'var(--orange)'
      );
      addCallout(
        svg,
        isoPoint(50, 12, 134, origin),
        702, 272, 'end',
        t('中 9 × 交换托盘', '9× NVSwitch Trays'),
        t('18× NVSwitch 5 · 1.8 TB/s', '18× NVSwitch 5 · 1.8 TB/s'),
        'var(--purple)'
      );
      addCallout(
        svg,
        isoPoint(48, -56, 52, origin),
        702, 370, 'end',
        t('单域 All-to-All', 'Intra-Domain All-to-All'),
        t('EP 专家路由锁单机柜', 'MoE EP stays in 1 rack'),
        'var(--accent)'
      );

      stage.replaceChildren(svg);
      const updateInspector = (part) => {
        inspectorHost.replaceChildren(makeInspector(part));
      };
      bindInteractiveGroups(svg, state, parts, updateInspector);
      wrap.replaceChildren(toolbar, stage, inspectorHost);
    };

    draw();
    if (container) container.replaceChildren(wrap);
    return wrap;
  }

  /* =========================================================================
   * DIAGRAM 3: iso-tpu-torus
   * TPU Pod 3D Torus (3x3x3) + Side Optical OCS MEMS Dynamic Fault Bypass
   * ========================================================================= */
  function renderTpuTorus(container, opts = {}) {
    const state = {
      fault: Boolean(opts.fault),
      selected: opts.selected || 'ocs',
      hover: null,
      renderMode: opts.mode || (hasOfficialRenderer() ? 'official' : 'iso')
    };

    const wrap = document.createElement('div');
    wrap.className = 'iso-widget iso-tpu-torus';

    const getParts = () => ({
      torus: {
        id: 'torus',
        tone: 'blue',
        shortLabel: { zh: '3D Torus 网格', en: '3D Torus Mesh' },
        title: { zh: '3D Torus 立方体直连网（ICI）', en: '3D Torus Direct-Neighbor Mesh (ICI)' },
        metric: { zh: '6 向短距直连 · 环形回绕', en: '6 Direct ICI Links · Closed Wrap' },
        detail: {
          zh: '每颗 TPU 只连 ±X / ±Y / ±Z 六个直连邻居，首尾回绕闭合成 3D 环面，彻底省掉昂贵且耗电的多层电交换机树（Fat-Tree / NVSwitch）。',
          en: 'Each TPU links directly to 6 neighbors (±X, ±Y, ±Z) with wrap-around edges, avoiding expensive multi-tier electrical switch trees across thousands of chips.'
        }
      },
      ocs: {
        id: 'ocs',
        tone: state.fault ? 'orange' : 'purple',
        shortLabel: { zh: 'OCS 微镜光交换', en: 'OCS Optical Switch' },
        title: {
          zh: state.fault ? 'OCS 微镜偏转：光路已绕过故障切片' : 'OCS 光电路交换机（MEMS 微镜阵列）',
          en: state.fault ? 'OCS Mirrors Tilted: Live Optical Fault Bypass' : 'Optical Circuit Switch (MEMS Mirrors)'
        },
        metric: {
          zh: state.fault ? '免拆机 · 毫秒级重连闭环' : '纯光反射 · 零光电转换 · 最高 9,216 芯',
          en: state.fault ? 'Zero Recabling · ms Reconfiguration' : 'All-Optical · Zero O-E-O · Up to 9,216 Chips'
        },
        detail: {
          zh: state.fault
            ? '节点 (1,1,2) 失效后，OCS 内部微镜实时偏转，把来自 (0,1,2) 的光束直接反射接驳至 (2,1,2)，逻辑上绕开死节点，健康切片维持完整 3D Torus，无需重跑全 Pod 通信域。'
            : 'Google 用纯光学微镜（OCS）动态连接 3D Torus 边界光缆：按作业重塑拓扑，并在故障时直接光路绕行——这就是 TPU Pod 不用巨型电交换机也能做到上万芯单域的原因。',
          en: state.fault
            ? 'With node (1,1,2) faulted, MEMS mirrors inside the OCS tilt to reflect light from (0,1,2) directly to (2,1,2)—bypassing the failed slice in milliseconds without rebuilding the whole Pod fabric.'
            : 'MEMS optical mirrors steer raw light beams across torus boundaries without O-E-O conversion, letting Google scale a fault-tolerant 9,216-chip domain without massive electrical switch trees.'
        }
      },
      faultNode: {
        id: 'faultNode',
        tone: 'orange',
        shortLabel: { zh: '切片 (1,1,2)', en: 'Slice (1,1,2)' },
        title: {
          zh: state.fault ? '故障节点 (1,1,2) 已隔离' : '监控节点 (1,1,2) 正常在线',
          en: state.fault ? 'Faulted Slice (1,1,2) Isolated' : 'Monitored Slice (1,1,2) Healthy'
        },
        metric: {
          zh: state.fault ? '原 ICI 断开 → 橙色 OCS 旁路接管' : '点击按钮触发 OCS 光路绕行',
          en: state.fault ? 'ICI Severed → Orange OCS Bypass Active' : 'Click Fault Button to Trigger Bypass'
        },
        detail: {
          zh: state.fault
            ? '万卡规模集群里单卡故障是常态。固定拓扑坏一颗卡就会卡死整条环；OCS 光路绕行隔离坏点，保住绝大部分有效算力。'
            : '在 8,960–9,216 芯级 Pod 中，器件故障频繁发生。切到「模拟节点故障」即可直观看到微镜偏转与橙色旁路光束绕行。',
          en: 'At ~10,000-chip scale, faults are routine. Static meshes stall the whole collective ring on one bad node; optical bypass isolates the fault while keeping healthy slices running.'
        }
      }
    });

    const draw = () => {
      const parts = getParts();
      const toolbar = document.createElement('div');
      toolbar.className = 'iso-toolbar';
      const modeSwitch = makeModeSwitch(state, draw);

      if (state.renderMode === 'official' && hasOfficialRenderer()) {
        if (modeSwitch) toolbar.append(modeSwitch);
        const officialNode = buildOfficialView({
          officialSpec: {
            id: 'tpu-torus-ocs',
            key: 'tpu-torus-ocs',
            title: { zh: 'Google TPU Pod 3D Torus + OCS 光开关官方架构图', en: 'Google TPU Pod 3D Torus + Optical OCS Official Diagram' },
            caption: { zh: '3D Torus 直连 ICI + 光学微镜 OCS 动态绕行，单域扩展至 8,960–9,216 芯', en: '3D Torus direct ICI + MEMS Optical Circuit Switches (OCS) scaling a single domain to 8,960–9,216 chips' },
            source: { zh: '来源：Google Cloud Blog / TPU v4–v7 Ironwood 论文与发布', en: 'Source: Google Cloud Blog / TPU v4–v7 Ironwood Publications' }
          },
          parts,
          state,
          onFallbackToIso: () => {
            state.renderMode = 'iso';
            draw();
          }
        });
        if (officialNode) {
          wrap.replaceChildren(toolbar, officialNode);
          return;
        }
      }

      const origin = { ox: 226, oy: 278, scale: 0.94, ratio: 0.88 };
      const step = 54;
      const nodeSize = 18;
      const coord = (ix, iy, iz) => [
        (ix - 1) * step,
        (iy - 1) * step,
        14 + iz * 56
      ];
      const centerOf = (ix, iy, iz) => {
        const [x, y, z] = coord(ix, iy, iz);
        return [x + nodeSize / 2, y + nodeSize / 2, z + nodeSize / 2];
      };
      const isFaultNode = (ix, iy, iz) => state.fault && ix === 1 && iy === 1 && iz === 2;

      const faultBtn = document.createElement('button');
      faultBtn.type = 'button';
      faultBtn.className = 'v2-btn iso-fault-btn' + (state.fault ? ' is-fault' : ' v2-btn-primary');
      faultBtn.setAttribute('aria-pressed', String(state.fault));
      faultBtn.textContent = state.fault
        ? t('恢复正常拓扑', 'Restore Healthy Torus')
        : t('模拟节点故障 → OCS 光路绕行', 'Simulate Node Fault → OCS Bypass');
      faultBtn.addEventListener('click', () => {
        state.fault = !state.fault;
        state.selected = state.fault ? 'ocs' : 'torus';
        draw();
      });

      const legend = document.createElement('div');
      legend.className = 'iso-axis-legend';
      legend.innerHTML =
        '<span class="iso-leg-dot iso-leg-x">X · ICI</span>' +
        '<span class="iso-leg-dot iso-leg-y">Y · ICI</span>' +
        '<span class="iso-leg-dot iso-leg-z">Z · ICI</span>' +
        '<span class="iso-leg-dot iso-leg-ocs">' + atlas.esc(t('OCS 光路', 'OCS Optical')) + '</span>';

      toolbar.append(faultBtn, legend);
      if (modeSwitch) toolbar.append(modeSwitch);

      const stage = document.createElement('div');
      stage.className = 'iso-stage';
      const inspectorHost = document.createElement('div');
      inspectorHost.className = 'iso-inspector-host';

      const svg = createCanvas(720, 418, t(
        'TPU Pod 3D Torus 网格与 OCS 光电路交换机动态故障绕行图',
        'TPU Pod 3D Torus Mesh and Optical Circuit Switch Dynamic Fault Bypass'
      ));

      const torusGroup = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'torus',
        tabindex: '0',
        'aria-label': t(parts.torus.title)
      });

      // Torus wrap-around dashed curves
      const pX0 = isoPoint(...centerOf(0, 2, 0), origin);
      const pX2 = isoPoint(...centerOf(2, 2, 0), origin);
      torusGroup.append(svgEl('path', {
        d: `M ${pX0.x} ${pX0.y} Q ${(pX0.x + pX2.x) / 2 - 22} ${Math.max(pX0.y, pX2.y) + 40} ${pX2.x} ${pX2.y}`,
        fill: 'none', stroke: 'var(--blue)', 'stroke-width': 1.35, 'stroke-dasharray': '4 3', opacity: 0.72
      }));
      const pY0 = isoPoint(...centerOf(2, 0, 0), origin);
      const pY2 = isoPoint(...centerOf(2, 2, 0), origin);
      torusGroup.append(svgEl('path', {
        d: `M ${pY0.x} ${pY0.y} Q ${Math.max(pY0.x, pY2.x) + 38} ${(pY0.y + pY2.y) / 2 + 22} ${pY2.x} ${pY2.y}`,
        fill: 'none', stroke: 'var(--green)', 'stroke-width': 1.35, 'stroke-dasharray': '4 3', opacity: 0.72
      }));
      const pZ0 = isoPoint(...centerOf(0, 2, 0), origin);
      const pZ2 = isoPoint(...centerOf(0, 2, 2), origin);
      torusGroup.append(svgEl('path', {
        d: `M ${pZ0.x} ${pZ0.y} Q ${pZ0.x - 40} ${(pZ0.y + pZ2.y) / 2} ${pZ2.x} ${pZ2.y}`,
        fill: 'none', stroke: 'var(--purple)', 'stroke-width': 1.35, 'stroke-dasharray': '4 3', opacity: 0.72
      }));

      const linkTouchesFault = (a, b) => state.fault && (isFaultNode(...a) || isFaultNode(...b));

      for (let ix = 0; ix < 3; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          for (let iz = 0; iz < 3; iz++) {
            const c0 = centerOf(ix, iy, iz);
            const neighbors = [
              { n: [ix + 1, iy, iz], tone: 'blue' },
              { n: [ix, iy + 1, iz], tone: 'green' },
              { n: [ix, iy, iz + 1], tone: 'purple' }
            ];
            for (const { n, tone } of neighbors) {
              if (n[0] > 2 || n[1] > 2 || n[2] > 2) continue;
              const broken = linkTouchesFault([ix, iy, iz], n);
              torusGroup.append(isoPolyline([c0, centerOf(...n)], {
                origin,
                tone: broken ? 'neutral' : tone,
                strokeWidth: broken ? 1.1 : 1.5,
                dashed: broken,
                opacity: broken ? 0.28 : 0.76
              }));
            }
          }
        }
      }

      const nodes = [];
      for (let ix = 0; ix < 3; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          for (let iz = 0; iz < 3; iz++) {
            nodes.push({ ix, iy, iz, sort: (ix + iy) * 10 + iz });
          }
        }
      }
      nodes.sort((a, b) => a.sort - b.sort);

      const faultPalette = {
        top: 'color-mix(in srgb, var(--mod-d-danger) 38%, var(--background))',
        left: 'color-mix(in srgb, var(--mod-d-danger) 58%, var(--background))',
        right: 'color-mix(in srgb, var(--mod-d-danger) 76%, var(--background))',
        stroke: 'var(--mod-d-danger)',
        ink: 'var(--foreground)'
      };

      let faultNodeGroup = null;
      for (const n of nodes) {
        const [x, y, z] = coord(n.ix, n.iy, n.iz);
        const faulted = isFaultNode(n.ix, n.iy, n.iz);
        const isMonitored = n.ix === 1 && n.iy === 1 && n.iz === 2;
        const isBypassEndpoint = state.fault && n.iy === 1 && n.iz === 2 && (n.ix === 0 || n.ix === 2);

        const box = isoBox({
          x, y, z, dx: nodeSize, dy: nodeSize, dz: nodeSize,
          origin,
          tone: isBypassEndpoint ? 'orange' : 'blue',
          palette: faulted ? faultPalette : undefined,
          strokeWidth: faulted || isBypassEndpoint ? 1.5 : 0.95
        });

        if (isMonitored) {
          box.setAttribute('data-part', 'faultNode');
          box.classList.add('iso-interactive');
          box.setAttribute('tabindex', '0');
          box.setAttribute('aria-label', t(parts.faultNode.title));
          if (faulted) {
            const topCenter = isoPoint(x + nodeSize / 2, y + nodeSize / 2, z + nodeSize + 1, origin);
            box.append(svgEl('text', {
              x: topCenter.x, y: topCenter.y + 4, 'text-anchor': 'middle',
              'font-size': 12.5, 'font-weight': 800,
              fill: 'var(--mod-d-danger)', class: 'iso-text-halo'
            }, '✕'));
          }
          faultNodeGroup = box;
          continue;
        }
        torusGroup.append(box);
      }

      svg.append(torusGroup);
      if (faultNodeGroup) svg.append(faultNodeGroup);

      // Side OCS MEMS Mirror Chassis
      const ocsGroup = svgEl('g', {
        class: 'iso-part iso-interactive',
        'data-part': 'ocs',
        tabindex: '0',
        'aria-label': t(parts.ocs.title)
      });

      const ocsOrigin = { ox: 568, oy: 226, scale: 0.92, ratio: 0.86 };
      ocsGroup.append(isoBox({
        x: -44, y: -44, z: -26, dx: 88, dy: 88, dz: 64,
        origin: ocsOrigin,
        tone: state.fault ? 'orange' : 'purple',
        strokeWidth: 1.25
      }));

      const mirrorZ = 40;
      const mirrorCenters = [];
      for (let mx = -28; mx <= 24; mx += 26) {
        for (let my = -28; my <= 24; my += 26) {
          const mc = isoPoint(mx + 6, my + 6, mirrorZ, ocsOrigin);
          mirrorCenters.push(mc);
          const tilt = state.fault ? -28 : 14;
          const activeMirror = state.fault && mx === -2 && my === -2;
          ocsGroup.append(svgEl('rect', {
            x: mc.x - 8, y: mc.y - 5, width: 16, height: 10, rx: 2,
            transform: `rotate(${tilt} ${mc.x} ${mc.y})`,
            fill: activeMirror
              ? 'var(--orange)'
              : 'color-mix(in srgb, var(--purple) 36%, var(--background))',
            stroke: activeMirror ? 'var(--foreground)' : 'var(--purple)',
            'stroke-width': activeMirror ? 1.55 : 1.0
          }));
        }
      }
      const ocsMirrorFocus = mirrorCenters[4] || { x: 568, y: 189 };

      const portA = isoPoint(...centerOf(0, 1, 2), origin);
      const portB = isoPoint(...centerOf(2, 1, 2), origin);
      const portC = isoPoint(...centerOf(2, 0, 1), origin);
      const ocsInTop = { x: 494, y: 154 };
      const ocsInMid = { x: 494, y: 200 };
      const ocsInBot = { x: 494, y: 246 };

      ocsGroup.append(
        svgEl('path', {
          d: `M ${portC.x} ${portC.y} C 408 ${portC.y}, 434 ${ocsInBot.y}, ${ocsInBot.x} ${ocsInBot.y}`,
          fill: 'none', stroke: 'var(--purple)', 'stroke-width': 1.3, 'stroke-dasharray': '4 3', opacity: 0.62
        }),
        svgEl('path', {
          d: `M ${portB.x} ${portB.y} C 404 ${portB.y}, 436 ${ocsInMid.y}, ${ocsInMid.x} ${ocsInMid.y}`,
          fill: 'none', stroke: state.fault ? 'var(--orange)' : 'var(--purple)',
          'stroke-width': state.fault ? 2.8 : 1.35,
          'stroke-dasharray': state.fault ? '6 4' : '4 3',
          class: state.fault ? 'iso-pulse' : '',
          opacity: state.fault ? 1 : 0.7
        })
      );

      if (state.fault) {
        ocsGroup.append(
          svgEl('path', {
            d: `M ${portA.x} ${portA.y} C ${portA.x + 76} ${portA.y - 68}, 436 ${ocsInTop.y - 26}, ${ocsMirrorFocus.x} ${ocsMirrorFocus.y}`,
            fill: 'none', stroke: 'var(--orange)', 'stroke-width': 2.9,
            'stroke-dasharray': '6 4', class: 'iso-pulse'
          }),
          svgEl('path', {
            d: `M ${ocsMirrorFocus.x} ${ocsMirrorFocus.y} C 474 ${ocsInMid.y + 18}, 412 ${portB.y + 20}, ${portB.x} ${portB.y}`,
            fill: 'none', stroke: 'var(--orange)', 'stroke-width': 2.9,
            'stroke-dasharray': '6 4', class: 'iso-pulse'
          }),
          svgEl('circle', {
            cx: ocsMirrorFocus.x, cy: ocsMirrorFocus.y, r: 7,
            fill: 'none', stroke: 'var(--orange)', 'stroke-width': 2
          })
        );
      } else {
        ocsGroup.append(svgEl('path', {
          d: `M ${portA.x} ${portA.y} C ${portA.x + 74} ${portA.y - 54}, 436 ${ocsInTop.y - 16}, ${ocsInTop.x} ${ocsInTop.y}`,
          fill: 'none', stroke: 'var(--purple)', 'stroke-width': 1.3, 'stroke-dasharray': '4 3', opacity: 0.56
        }));
      }
      svg.append(ocsGroup);

      // Generous non-overlapping outer callouts
      addCallout(
        svg,
        isoPoint(...centerOf(0, 0, 2), origin),
        18, 46, 'start',
        t('3D Torus 网格', '3D Torus Lattice'),
        t('6 向直连 + 环绕闭环', '6-way ICI + wrap arcs'),
        'var(--blue)'
      );
      addCallout(
        svg,
        isoPoint(...centerOf(1, 1, 2), origin),
        18, 376, 'start',
        state.fault ? t('故障节点 (1,1,2) 已隔离', 'Faulted (1,1,2) Isolated') : t('节点 (1,1,2) 正常', 'Node (1,1,2) Healthy'),
        state.fault ? t('橙色光路绕行闭环', 'Live OCS optical bypass') : t('点击上方按钮模拟故障', 'Click fault button above'),
        state.fault ? 'var(--mod-d-danger)' : 'var(--green)'
      );
      addCallout(
        svg,
        { x: ocsMirrorFocus.x, y: ocsMirrorFocus.y - 12 },
        702, 50, 'end',
        t('OCS 微镜光交换', 'Optical Circuit Switch'),
        state.fault ? t('微镜偏转 · 毫秒旁路', 'MEMS tilted · live bypass') : t('MEMS 纯光反射 · 零电转', 'All-optical MEMS mirrors'),
        state.fault ? 'var(--orange)' : 'var(--purple)'
      );
      addCallout(
        svg,
        { x: 568, y: 278 },
        702, 376, 'end',
        t('为何可扩至上万芯？', 'Why ~10k Chips Single Domain?'),
        t('短距直连 + 光镜绕行，免电交换树', 'Direct ICI + OCS, no switch tree'),
        'var(--accent)'
      );

      stage.replaceChildren(svg);
      const updateInspector = (part) => {
        inspectorHost.replaceChildren(makeInspector(part));
      };
      bindInteractiveGroups(svg, state, parts, updateInspector);
      wrap.replaceChildren(toolbar, stage, inspectorHost);
    };

    draw();
    if (container) container.replaceChildren(wrap);
    return wrap;
  }

  atlas.registerDiagram('iso-dual-die', renderDualDie);
  atlas.registerDiagram('iso-nvl72-rack', renderNvl72Rack);
  atlas.registerDiagram('iso-tpu-torus', renderTpuTorus);
})();
