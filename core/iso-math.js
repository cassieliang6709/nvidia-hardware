/* Lightweight 2.5D isometric SVG projection & primitive helpers (zero dependencies).
 * Exposed as window.NVIso (and aliased to window.NVAtlas.iso).
 * Palette uses CSS custom properties so light/dark themes adapt automatically. */
(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const COS30 = 0.8660254;
  const SIN30 = 0.5;

  const TONE_VAR = {
    green: 'var(--green)',
    blue: 'var(--blue)',
    purple: 'var(--purple)',
    orange: 'var(--orange)',
    accent: 'var(--accent)',
    neutral: 'var(--subtle)'
  };

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  /**
   * Create an SVG DOM element with attributes and optional children (strings or Nodes).
   */
  function svgEl(tag, attrs = {}, children = []) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      el.setAttribute(k, String(v));
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === undefined || child === null || child === false) continue;
      el.append(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return el;
  }

  /**
   * Project 3D coordinates (x, y, z) to 2D isometric SVG space.
   * origin: { ox = 320, oy = 200, scale = 1, ratio = 1 }
   */
  function isoPoint(x, y, z, origin = {}) {
    const ox = origin.ox ?? 320;
    const oy = origin.oy ?? 200;
    const s = origin.scale ?? 1;
    const r = origin.ratio ?? 1;
    return {
      x: round1(ox + (x - y) * COS30 * s),
      y: round1(oy + (x + y) * SIN30 * r * s - z * s)
    };
  }

  function ptsAttr(pts) {
    return pts.map((p) => p.x + ',' + p.y).join(' ');
  }

  /**
   * Return theme-adaptive shaded face fills & strokes for a named semantic tone.
   * tones: 'green' | 'blue' | 'purple' | 'orange' | 'accent' | 'neutral'
   */
  function isoPalette(tone = 'green') {
    const base = TONE_VAR[tone] || tone;
    return {
      top: `color-mix(in srgb, ${base} 22%, var(--background))`,
      left: `color-mix(in srgb, ${base} 34%, var(--background))`,
      right: `color-mix(in srgb, ${base} 48%, var(--background))`,
      stroke: `color-mix(in srgb, ${base} 72%, var(--foreground))`,
      ink: 'var(--foreground)'
    };
  }

  function applyGroupAttrs(g, opts) {
    if (opts.id) g.setAttribute('id', opts.id);
    if (opts.className) g.setAttribute('class', 'iso-part ' + opts.className);
    else g.setAttribute('class', 'iso-part');
    if (opts.dataset) {
      for (const [k, v] of Object.entries(opts.dataset)) {
        g.setAttribute('data-' + k, String(v));
      }
    }
    if (opts.interactive) {
      g.classList.add('iso-interactive');
      g.setAttribute('tabindex', '0');
      if (opts.ariaLabel) g.setAttribute('aria-label', opts.ariaLabel);
    }
    if (opts.title) g.append(svgEl('title', {}, opts.title));
  }

  /**
   * Render a 3D isometric box from (x, y, z) with size (dx, dy, dz).
   */
  function isoBox(opts) {
    const {
      x = 0, y = 0, z = 0,
      dx = 40, dy = 40, dz = 16,
      origin = {},
      tone = 'green',
      palette,
      strokeWidth = 1.1,
      opacity
    } = opts;
    const pal = palette || isoPalette(tone);
    const p = (px, py, pz) => isoPoint(px, py, pz, origin);

    const p000 = p(x, y, z);
    const p100 = p(x + dx, y, z);
    const p110 = p(x + dx, y + dy, z);
    const p010 = p(x, y + dy, z);
    const p001 = p(x, y, z + dz);
    const p101 = p(x + dx, y, z + dz);
    const p111 = p(x + dx, y + dy, z + dz);
    const p011 = p(x, y + dy, z + dz);

    const g = svgEl('g', { opacity });
    applyGroupAttrs(g, opts);

    const common = { stroke: pal.stroke, 'stroke-width': strokeWidth, 'stroke-linejoin': 'round' };
    // Right face (facing +x), left face (facing +y), top face (+z)
    g.append(
      svgEl('polygon', { ...common, class: 'iso-face-left', points: ptsAttr([p010, p110, p111, p011]), fill: pal.left }),
      svgEl('polygon', { ...common, class: 'iso-face-right', points: ptsAttr([p100, p110, p111, p101]), fill: pal.right }),
      svgEl('polygon', { ...common, class: 'iso-face-top', points: ptsAttr([p001, p101, p111, p011]), fill: pal.top })
    );
    void p000;
    return g;
  }

  /**
   * Render a thin isometric wafer / interposer / substrate slab with optional subtle grid lines.
   */
  function isoSlab(opts) {
    const g = isoBox({ dz: 6, tone: 'neutral', ...opts });
    const { x = 0, y = 0, z = 0, dx = 80, dy = 80, dz = 6, origin = {}, gridStep = 0, tone = 'neutral' } = opts;
    if (gridStep > 0) {
      const pal = opts.palette || isoPalette(tone);
      const topZ = z + dz;
      for (let gx = x + gridStep; gx < x + dx; gx += gridStep) {
        const a = isoPoint(gx, y, topZ, origin);
        const b = isoPoint(gx, y + dy, topZ, origin);
        g.append(svgEl('line', {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          stroke: pal.stroke, 'stroke-width': 0.55, opacity: 0.35
        }));
      }
      for (let gy = y + gridStep; gy < y + dy; gy += gridStep) {
        const a = isoPoint(x, gy, topZ, origin);
        const b = isoPoint(x + dx, gy, topZ, origin);
        g.append(svgEl('line', {
          x1: a.x, y1: a.y, x2: b.x, y2: b.y,
          stroke: pal.stroke, 'stroke-width': 0.55, opacity: 0.35
        }));
      }
    }
    return g;
  }

  /**
   * Render a vertical multi-layer stack (e.g. HBM DRAM die stack or rack tray stack).
   */
  function isoStack(opts) {
    const {
      x = 0, y = 0, z = 0,
      dx = 22, dy = 22,
      layers = 6, layerHeight = 3.2, gap = 1.4,
      origin = {},
      tone = 'blue',
      strokeWidth = 0.85
    } = opts;
    const g = svgEl('g');
    applyGroupAttrs(g, opts);
    for (let i = 0; i < layers; i++) {
      const lz = z + i * (layerHeight + gap);
      const box = isoBox({
        x, y, z: lz, dx, dy, dz: layerHeight,
        origin, tone, strokeWidth
      });
      box.removeAttribute('class');
      g.append(box);
    }
    return g;
  }

  /**
   * Render a 3D projected polyline / interconnect trace.
   */
  function isoPolyline(points3D, opts = {}) {
    const {
      origin = {},
      tone = 'accent',
      stroke,
      strokeWidth = 1.8,
      dashed = false,
      animated = false,
      opacity = 1,
      className = ''
    } = opts;
    const color = stroke || TONE_VAR[tone] || tone;
    const projected = points3D.map(([x, y, z]) => isoPoint(x, y, z, origin));
    const cls = ['iso-trace', animated ? 'iso-pulse' : '', className].filter(Boolean).join(' ');
    return svgEl('polyline', {
      class: cls,
      points: ptsAttr(projected),
      fill: 'none',
      stroke: color,
      'stroke-width': strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'stroke-dasharray': dashed || animated ? '5 4' : undefined,
      opacity
    });
  }

  /**
   * Render a 3D projected directed arrow between two 3D points (optionally bidirectional).
   */
  function isoArrow(from3D, to3D, opts = {}) {
    const {
      origin = {},
      tone = 'accent',
      stroke,
      strokeWidth = 1.8,
      headSize = 6,
      both = false,
      dashed = false,
      animated = false,
      className = ''
    } = opts;
    const color = stroke || TONE_VAR[tone] || tone;
    const a = isoPoint(from3D[0], from3D[1], from3D[2], origin);
    const b = isoPoint(to3D[0], to3D[1], to3D[2], origin);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);

    const makeHead = (tip, dir) => {
      const spread = 0.45;
      const p1 = { x: round1(tip.x - headSize * Math.cos(dir - spread)), y: round1(tip.y - headSize * Math.sin(dir - spread)) };
      const p2 = { x: round1(tip.x - headSize * Math.cos(dir + spread)), y: round1(tip.y - headSize * Math.sin(dir + spread)) };
      return svgEl('polygon', { points: ptsAttr([tip, p1, p2]), fill: color });
    };

    const g = svgEl('g', { class: ['iso-arrow', className].filter(Boolean).join(' ') });
    g.append(
      svgEl('line', {
        class: animated ? 'iso-pulse' : undefined,
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        stroke: color,
        'stroke-width': strokeWidth,
        'stroke-linecap': 'round',
        'stroke-dasharray': dashed || animated ? '5 4' : undefined
      }),
      makeHead(b, angle)
    );
    if (both) g.append(makeHead(a, angle + Math.PI));
    return g;
  }

  /**
   * Render a projected callout label with optional leader line and legible text halo.
   */
  function isoLabel(point3D, text, opts = {}) {
    const {
      origin = {},
      dx = 0, dy = 0,
      anchor = 'middle',
      size = 11.5,
      weight = 600,
      tone,
      leader = false,
      subText = '',
      className = ''
    } = opts;
    const base = isoPoint(point3D[0], point3D[1], point3D[2], origin);
    const tx = round1(base.x + dx);
    const ty = round1(base.y + dy);
    const fill = tone ? (TONE_VAR[tone] || tone) : 'var(--foreground)';

    const g = svgEl('g', { class: ['iso-label', className].filter(Boolean).join(' ') });
    if (leader && (dx !== 0 || dy !== 0)) {
      g.append(
        svgEl('circle', { cx: base.x, cy: base.y, r: 2.3, fill }),
        svgEl('line', {
          x1: base.x, y1: base.y, x2: tx, y2: ty - 3,
          stroke: 'var(--outline)', 'stroke-width': 1, 'stroke-dasharray': '2.5 2'
        })
      );
    }
    g.append(svgEl('text', {
      x: tx, y: ty,
      'text-anchor': anchor,
      'font-size': size,
      'font-weight': weight,
      fill,
      class: 'iso-text-halo'
    }, text));
    if (subText) {
      g.append(svgEl('text', {
        x: tx, y: round1(ty + size + 2),
        'text-anchor': anchor,
        'font-size': round1(size - 1.5),
        'font-weight': 450,
        fill: 'var(--subtle)',
        class: 'iso-text-halo'
      }, subText));
    }
    return g;
  }

  /**
   * Create a responsive isometric SVG canvas container.
   */
  function createCanvas(width = 640, height = 380, ariaLabel = '2.5D Hardware Diagram') {
    return svgEl('svg', {
      class: 'iso-svg tabular-nums',
      viewBox: `0 0 ${width} ${height}`,
      role: 'img',
      'aria-label': ariaLabel
    });
  }

  window.NVIso = Object.freeze({
    SVG_NS,
    COS30,
    SIN30,
    svgEl,
    createCanvas,
    isoPoint,
    isoPalette,
    isoBox,
    isoSlab,
    isoStack,
    isoPolyline,
    isoArrow,
    isoLabel
  });
})();
