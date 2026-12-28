// Shared chapter registry and navigation renderer. Append future chapters (Ch3, Ch4) here.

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
];

const CHAPTER_NAV_LABEL = { zh: '章节', en: 'Chapters' };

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
  if (next) {
    const url = chapterUrl(next.href, currentLang, chipId);
    const heading =
      currentLang === 'zh'
        ? `下一章：${next.title.zh}`
        : `Next chapter: ${next.title.en}`;
    const desc =
      currentLang === 'zh'
        ? '把刚刚那颗深绿色 SM 放到显微镜下：4 个 Sub-core、30× 算力鸿沟、Warp、寄存器悬崖与算子融合。'
        : 'Put that dark-green SM under the microscope: 4 sub-cores, the 30× compute gap, warps, occupancy cliffs, and kernel fusion.';
    const btn = currentLang === 'zh' ? '进入 Ch2 →' : 'Open Ch2 →';
    return `<div><b>${heading}</b><p>${desc}</p></div><a href="${url}">${btn}</a>`;
  }
  const prev = CHAPTERS[0];
  const url = chapterUrl(prev.href, currentLang, chipId, { step: 7 });
  const heading =
    currentLang === 'zh'
      ? '回到第一章 · Roofline 全局视角'
      : 'Back to Chapter 1 · Global Roofline view';
  const desc =
    currentLang === 'zh'
      ? '结合第一章第 7 步的 Roofline 图，看算子融合与 Batching 如何把算术强度推过拐点。'
      : 'Revisit Chapter 1 Step 7 to see how kernel fusion and batching push arithmetic intensity past the ridge point.';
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
