/* Ambient drifting starfield and cursor flybys behind the opaque hardware diagrams. */
(() => {
  'use strict';
  const canvas = document.getElementById('particles');
  const toggle = document.getElementById('motion');
  const catalog = document.getElementById('catalog');
  const schemeMeta = document.querySelector('meta[name="color-scheme"]');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const darkMedia = matchMedia('(prefers-color-scheme: dark)');
  const key = 'nvidia-hardware.particles';
  let enabled = !reduce.matches;
  try {
    enabled = enabled && localStorage.getItem(key) !== 'off';
  } catch { /* Persistence optional when storage is restricted. */ }

  const tau = 2 * Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a);
  const nodes = [];
  const dust = [];
  const edges = new Map();
  const well = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };
  let w = 0, h = 0, range = 0, radius = 0, last = 0, time = 0, frame = 0, timer = 0;

  const allowed = () => enabled && !document.hidden && !catalog.open;

  function isDarkMode() {
    const content = schemeMeta ? schemeMeta.content.trim() : 'light dark';
    if (content === 'dark') return true;
    if (content === 'light') return false;
    return darkMedia.matches;
  }

  function makeSprite(hex) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const brush = tile.getContext('2d');
    const glow = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [stop, a] of [[0, 'ef'], [.12, '77'], [.25, '2e'], [.5, '0d'], [1, '00']]) {
      glow.addColorStop(stop, hex + a);
    }
    brush.fillStyle = glow;
    brush.fillRect(0, 0, 64, 64);
    return tile;
  }

  const sprites = {
    dark: makeSprite('#ffffff'),
    light: makeSprite('#2c6b54')
  };

  function point(x, y, near) {
    const a = rand(0, tau);
    const speed = near ? rand(3.5, 10.5) : rand(.45, 2.5);
    const bright = Math.random() ** 3.5;
    return {
      x, y, near, phase: rand(0, tau), a, speed,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      alpha: near ? .63 + bright * .37 : .14 + bright * .59,
      r: near ? rand(.83, 1.36) + bright * .69 : rand(.32, .68) + bright * .39,
      pass: 0, cool: 0, heat: 0, trail: [], neighbors: []
    };
  }

  function build() {
    if (!enabled) return;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4100000 / (w * h)));
    canvas.width = Math.round(w * density);
    canvas.height = Math.round(h * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    nodes.length = dust.length = 0;
    edges.clear();
    const step = Math.max(68, Math.min(89, w / 17), Math.sqrt(w * h / 355));
    range = step * 1.63;
    radius = Math.min(235, Math.max(125, Math.min(w, h) * .27));
    const nx = Math.ceil(w / step);
    const ny = Math.ceil(h / step);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const x = (i + rand(-.06, 1.06)) * w / nx;
        const y = (j + rand(-.06, 1.06)) * h / ny;
        nodes.push(point(x, y, true));
      }
    }
    const count = Math.min(2400, Math.round(w * h / 920));
    for (let i = 0; i < count; i++) {
      dust.push(point(rand(0, w), rand(0, h), false));
    }
    paint(0);
  }

  function launch(p, dx, dy, d) {
    const size = radius / 215;
    const mu = 1230000 * size ** 3;
    const peri = Math.min(d * .74, rand(19, 51) * size);
    const excess = rand(78, 125) * size;
    const soft = 14 * size;
    const speed2 = r => excess * excess + 2 * mu / Math.hypot(r, soft);
    const tangential = peri * Math.sqrt(speed2(peri)) / d;
    const inward = Math.sqrt(Math.max(0, speed2(d) - tangential * tangential));
    const spin = Math.random() < .79 ? 1 : -1;
    p.vx = (dx * inward - dy * spin * tangential) / d;
    p.vy = (dy * inward + dx * spin * tangential) / d;
    p.pass = 1.48;
    p.cool = rand(3.6, 6.4);
  }

  function advance(p, dt) {
    const dx = well.x - p.x;
    const dy = well.y - p.y;
    const d2 = dx * dx + dy * dy;
    p.cool = Math.max(0, p.cool - dt);
    if (well.active && !p.cool && d2 < radius * radius && d2 > 625) {
      const rate = (p.near ? 1.8 : 1.15) * (1 - d2 / (radius * radius)) ** 1.4;
      if (Math.random() < rate * dt) launch(p, dx, dy, Math.sqrt(d2));
    }
    if (p.pass > 0) {
      const s = radius / 215;
      const mu = 1230000 * s ** 3;
      const soft2 = (14 * s) ** 2;
      const steps = Math.max(1, Math.ceil(dt / .009));
      const delta = dt / steps;
      for (let i = 0; i < steps; i++) {
        const ax = well.x - p.x;
        const ay = well.y - p.y;
        const k = mu * well.strength * delta / (ax * ax + ay * ay + soft2) ** 1.5;
        p.vx += ax * k;
        p.vy += ay * k;
        p.x += p.vx * delta;
        p.y += p.vy * delta;
      }
      p.pass -= dt;
      if (!well.active || d2 > radius * radius || Math.hypot(p.vx, p.vy) > 460 * s) p.pass = 0;
    } else {
      const angle = p.a + .7 * Math.sin(.088 * time + p.phase) + .36 * Math.cos(p.y * .008 + time * .061);
      const damping = 1 - Math.exp(-dt * (p.cool > 0 ? 2.2 : .7));
      p.vx += (Math.cos(angle) * p.speed - p.vx) * damping;
      p.vy += (Math.sin(angle) * p.speed - p.vy) * damping;
      p.x += dt * p.vx;
      p.y += dt * p.vy;
    }
    const v2 = p.vx * p.vx + p.vy * p.vy;
    p.heat = Math.min(1, Math.max(0, (Math.sqrt(v2) - 20) / 145));
    if (p.x < -15 || p.x > w + 15 || p.y < -15 || p.y > h + 15) {
      p.x = (p.x + w + 45) % (w + 30) - 15;
      p.y = (p.y + h + 45) % (h + 30) - 15;
      p.trail.length = 0;
      p.pass = 0;
    }
    if (p.heat > .1) {
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 6) p.trail.shift();
    } else {
      p.trail.length = 0;
    }
  }

  function linkStars(dt, opacityScale) {
    const limit = range * range;
    for (const p of nodes) p.neighbors.length = 0;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = dx * dx + dy * dy;
        if (distance >= limit || distance < 36) continue;
        a.neighbors.push({ id: j, distance });
        b.neighbors.push({ id: i, distance });
      }
    }
    for (const edge of edges.values()) edge.target = 0;
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      const candidates = p.neighbors;
      candidates.sort((a, b) => a.distance - b.distance);
      for (let k = 0; k < Math.min(3, candidates.length); k++) {
        const { id, distance } = candidates[k];
        if (k === 2 && distance > limit * .39) break;
        const edgeKey = Math.min(i, id) * nodes.length + Math.max(i, id);
        const target = (1 - distance / limit) ** 1.32 * (k === 2 ? .43 : 1);
        let edge = edges.get(edgeKey);
        if (!edge) {
          edge = { a: p, b: nodes[id], brightness: dt ? 0 : target, target: 0 };
          edges.set(edgeKey, edge);
        }
        edge.target = Math.max(edge.target, target);
      }
    }
    ctx.lineWidth = .84;
    for (const [edgeKey, e] of edges) {
      const { a, b } = e;
      const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
      const heat = Math.max(a.heat, b.heat);
      e.brightness += (e.target - e.brightness) * (1 - Math.exp(-dt * (5 + 12 * heat)));
      if (d2 > limit * 1.3 || (!e.target && e.brightness < .014)) {
        edges.delete(edgeKey);
        continue;
      }
      ctx.globalAlpha = e.brightness * (.35 + heat * .17) * opacityScale;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  function paintPoint(p, sprite, opacityScale) {
    const { x, y, r, heat, trail } = p;
    if (x < -10 || x > w + 10 || y < -10 || y > h + 10) return;
    const brightness = p.alpha * (.95 + .05 * Math.sin(time * .78 + p.phase));
    const opacity = Math.min(1, brightness + heat * .35) * opacityScale;
    if (trail.length > 1) {
      ctx.lineWidth = p.near ? .94 : .64;
      for (let i = 1; i < trail.length; i++) {
        ctx.globalAlpha = opacity * heat * .58 * i / trail.length;
        ctx.beginPath();
        ctx.moveTo(...trail[i - 1]);
        ctx.lineTo(...trail[i]);
        ctx.stroke();
      }
    }
    if (p.near || heat > .2) {
      const halo = r * (4.9 + 2.6 * heat);
      ctx.globalAlpha = opacity * (.55 + .35 * heat);
      ctx.drawImage(sprite, x - halo, y - halo, 2 * halo, 2 * halo);
    }
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.arc(x, y, r * (1 + .15 * heat), 0, tau);
    ctx.fill();
  }

  function paint(dt) {
    time += dt;
    ctx.clearRect(0, 0, w, h);
    const dark = isDarkMode();
    const ink = dark ? '#ffffff' : '#2a5f50';
    const sprite = dark ? sprites.dark : sprites.light;
    const opacityScale = dark ? 1 : .52;
    ctx.fillStyle = ctx.strokeStyle = ink;
    const follow = 1 - Math.exp(-dt * 16);
    well.x += (well.tx - well.x) * follow;
    well.y += (well.ty - well.y) * follow;
    well.strength += ((well.active ? 1 : 0) - well.strength) * (1 - Math.exp(-dt * 7));
    for (const p of dust) {
      advance(p, dt);
      paintPoint(p, sprite, opacityScale);
    }
    for (const p of nodes) advance(p, dt);
    linkStars(dt, opacityScale);
    for (const p of nodes) paintPoint(p, sprite, opacityScale);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    if (!allowed()) return;
    if (now - last < 14.5) {
      frame = requestAnimationFrame(tick);
      return;
    }
    paint(Math.min(.085, Math.max(0, (now - last) / 1000)));
    last = now;
    const wait = well.active || well.strength > .04 ? 0 : w < 690 ? 70 : 34;
    timer = setTimeout(() => {
      timer = 0;
      frame = requestAnimationFrame(tick);
    }, wait);
  }

  function wake() {
    if (allowed() && !frame && !timer) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function release() { well.active = false; }

  function sync() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    timer = frame = 0;
    release();
    well.strength = 0;
    if (allowed()) wake();
  }

  function move(event) {
    if (!allowed()) return;
    if (event.pointerType === 'touch' || event.target.closest('.plate,header,.toolbar,#picker,nav,footer,button,select,dialog')) {
      release();
      return;
    }
    well.tx = event.clientX;
    well.ty = event.clientY;
    if (!well.strength) {
      well.x = well.tx;
      well.y = well.ty;
    }
    well.active = true;
  }

  function isEnglish() {
    return document.documentElement.lang.toLowerCase().startsWith('en');
  }

  function updateToggleTitle() {
    if (isEnglish()) {
      toggle.title = enabled ? 'Disable background particles' : 'Enable background particles';
    } else {
      toggle.title = enabled ? '关闭背景粒子' : '开启背景粒子';
    }
  }

  function apply() {
    canvas.hidden = !enabled;
    toggle.setAttribute('aria-pressed', String(enabled));
    updateToggleTitle();
    if (enabled) build();
    else {
      dust.length = nodes.length = 0;
      edges.clear();
      canvas.width = canvas.height = 0;
    }
    sync();
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Optional. */ }
    apply();
  });
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      enabled = false;
      apply();
    }
  });
  darkMedia.addEventListener('change', () => { if (enabled) paint(0); });
  if (schemeMeta) {
    new MutationObserver(() => { if (enabled) paint(0); }).observe(schemeMeta, {
      attributes: true,
      attributeFilter: ['content']
    });
  }
  addEventListener('pointermove', move, { passive: true });
  addEventListener('blur', release);
  document.documentElement.addEventListener('pointerleave', release);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(catalog, { attributes: true, attributeFilter: ['open'] });
  new MutationObserver(updateToggleTitle).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang']
  });
  new ResizeObserver(() => {
    if (enabled && (canvas.clientWidth !== w || canvas.clientHeight !== h)) build();
  }).observe(canvas);
  apply();
})();
