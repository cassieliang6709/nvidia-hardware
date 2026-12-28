// Shared chapter registry and navigation renderer across all 4 chapters (Ch1–Ch4).

const CHAPTERS = [
  {
    id: 'ch1',
    href: './index.html',
    short: { zh: 'Ch1 芯片', en: 'Ch1 GPU' },
    title: { zh: 'Ch1 · 跟着 1 个 token 穿过 GPU', en: 'Ch1 · Follow one token through a GPU' },
  },
  {
    id: 'ch2',
    href: './ch2.html',
    short: { zh: 'Ch2 SM', en: 'Ch2 SM' },
    title: { zh: 'Ch2 · 拆开 1 个 SM', en: 'Ch2 · Inside 1 SM' },
  },
  {
    id: 'ch3',
    href: './ch3.html',
    short: { zh: 'Ch3 量化', en: 'Ch3 Quant' },
    title: {
      zh: 'Ch3 · 精度与量化：BF16 → FP8 → NVFP4',
      en: 'Ch3 · Precision & Quantization: BF16 → FP8 → NVFP4',
    },
  },
  {
    id: 'ch4',
    href: './ch4.html',
    short: { zh: 'Ch4 通信', en: 'Ch4 Comm' },
    title: {
      zh: 'Ch4 · 走出单卡：NVLink、集合通信与 PD 分离',
      en: 'Ch4 · Stepping Off One GPU: NVLink, Collectives & PD Disaggregation',
    },
  },
];

const CHAPTER_NAV_LABEL = { zh: '章节', en: 'Chapters' };

const CHAPTER_CTA_COPY = {
  ch2: {
    desc: {
      zh: '把刚刚那颗深绿色 SM 放到显微镜下：4 个 Sub-core、30× 算力鸿沟、Warp、寄存器悬崖与算子融合。',
      en: 'Put that dark-green SM under the microscope: 4 sub-cores, the 30× compute gap, warps, occupancy cliffs, and kernel fusion.',
    },
    btn: { zh: '进入 Ch2 →', en: 'Open Ch2 →' },
  },
  ch3: {
    desc: {
      zh: '位宽从 BF16 砍到 FP8 再砍到 NVFP4：可点翻 Bit、Outlier 灾难、两级缩放、解包税、FP32 累加陷阱与 KV Cache 显存账本。',
      en: 'Cut bit-width from BF16 to FP8 to NVFP4: bit flipping, outlier collapse, two-level scaling, unpack tax, FP32 accumulation traps, and the KV Cache ledger.',
    },
    btn: { zh: '进入 Ch3 →', en: 'Open Ch3 →' },
  },
  ch4: {
    desc: {
      zh: '当 671B 模型装不进一张卡：NVLink 物理带宽阶梯、四大集合通信逐拍动图、TP/PP/EP 热点、SM 争抢、计算-通信重叠与 PD 分离全站收束。',
      en: 'When a 671B model overflows one GPU: the NVLink bandwidth ladder, 4 collectives tick-by-tick, TP/PP/EP hotspots, SM contention, DualPipe overlap, and PD Disaggregation.',
    },
    btn: { zh: '进入 Ch4 →', en: 'Open Ch4 →' },
  },
};

function chapterUrl(href, currentLang, chipId, extraQuery) {
  const params = new URLSearchParams({ lang: currentLang });
  if (chipId) params.set('chip', chipId);
  if (extraQuery) {
    for (const [k, v] of Object.entries(extraQuery)) params.set(k, String(v));
  }
  return `${href}?${params}`;
}

function chaptersHtml(currentId, currentLang, chipId) {
  const links = CHAPTERS.map((ch) => {
    const active = ch.id === currentId;
    const url = chapterUrl(ch.href, currentLang, chipId);
    const current = active ? ' aria-current="page"' : '';
    return `<a href="${url}" title="${ch.title[currentLang]}"${current}>${ch.short[currentLang]}</a>`;
  });
  return `<span class="seg" role="group" aria-label="${CHAPTER_NAV_LABEL[currentLang]}">${links.join('')}</span>`;
}

function chapterCtaHtml(currentId, currentLang, chipId) {
  const idx = CHAPTERS.findIndex((c) => c.id === currentId);
  const next = CHAPTERS[idx + 1];
  if (next && CHAPTER_CTA_COPY[next.id]) {
    const url = chapterUrl(next.href, currentLang, chipId);
    const heading =
      currentLang === 'zh'
        ? `下一章：${next.title.zh}`
        : `Next chapter: ${next.title.en}`;
    const copy = CHAPTER_CTA_COPY[next.id];
    return `<div><b>${heading}</b><p>${copy.desc[currentLang]}</p></div><a href="${url}">${copy.btn[currentLang]}</a>`;
  }
  const prev = CHAPTERS[0];
  const url = chapterUrl(prev.href, currentLang, chipId, { step: 7 });
  const heading =
    currentLang === 'zh'
      ? '全系列收束 · 回到第一章 Roofline 全局视角'
      : 'Full-Series Recap · Back to Chapter 1 Roofline';
  const desc =
    currentLang === 'zh'
      ? '四章贯通：Ch1 屋顶线 → Ch2 SM 与 Warp → Ch3 低精度量化与 KV 账本 → Ch4 NVLink 互联与 PD 分离。回到 Ch1 第 7 步重看全局。'
      : 'All four chapters connected: Ch1 Roofline → Ch2 SM & Warps → Ch3 Precision & KV Ledger → Ch4 NVLink & PD Disaggregation. Revisit Ch1 Step 7 for the full picture.';
  const btn = currentLang === 'zh' ? '← 看 Ch1 Roofline' : '← Ch1 Roofline';
  return `<div><b>${heading}</b><p>${desc}</p></div><a href="${url}">${btn}</a>`;
}

function renderChapters(currentId, currentLang, chipId, showCta) {
  const nav = document.getElementById('chapters');
  if (nav) {
    nav.setAttribute('aria-label', CHAPTER_NAV_LABEL[currentLang]);
    nav.innerHTML = chaptersHtml(currentId, currentLang, chipId);
  }
  const cta = document.getElementById('chapter-cta');
  if (cta) {
    cta.innerHTML = showCta ? chapterCtaHtml(currentId, currentLang, chipId) : '';
  }
}
