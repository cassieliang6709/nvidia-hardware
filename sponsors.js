// Centralized sponsor & affiliate slots (zero-build, AdBlock-friendly).
// Add your real Cloud GPU affiliate URL (RunPod / Vast.ai / AutoDL) when ready.
window.ATLAS_PARTNERS = {
  featured: [
    {
      id: 'utter',
      badge: { zh: '作者自研', en: 'Maker' },
      title: { zh: 'Utter', en: 'Utter' },
      copy: {
        zh: 'Mac 本机离线语音输入与 AI 润色 · 0.44s 出字，隐私不出端',
        en: 'On-device Mac dictation & AI polish · 0.44s local latency, 100% offline'
      },
      cta: { zh: '了解 Utter ↗', en: 'Try Utter ↗' },
      url: 'https://utter.cassieliang.com/?utm_source=nvidia-hardware&utm_medium=partner-bar'
    }
    // Cloud GPU affiliate template (uncomment after adding your real referral URL):
    // {
    //   id: 'cloud-gpu',
    //   badge: { zh: '云算力', en: 'Cloud GPU' },
    //   title: { zh: 'RunPod', en: 'RunPod' },
    //   copy: { zh: '按秒租用 H100 / B200 / RTX 5090 跑推理与微调', en: 'Rent H100 / B200 / RTX 5090 GPUs by the second' },
    //   cta: { zh: '去租卡 ↗', en: 'Rent GPU ↗' },
    //   url: 'https://runpod.io?ref=YOUR_REF'
    // }
  ],
  // Optional cloud rental link rendered directly inside the Memory & Bottleneck Estimator card:
  // estimatorCloud: {
  //   label: { zh: '去云端租卡实测 ↗', en: 'Rent Cloud GPU ↗' },
  //   url: 'https://runpod.io?ref=YOUR_REF'
  // },
  estimatorCloud: null,
  advertise: {
    label: { zh: '投放赞助 ↗', en: 'Sponsor ↗' },
    url: 'mailto:cassie@cassieliang.com?subject=Sponsor%20NVIDIA-Hardware%20%2F%20TPU-Hardware'
  },
  dismissLabel: { zh: '关闭赞助条', en: 'Dismiss partner bar' },
  estimatorNote: {
    zh: '由 Utter 赞助维护 · 欢迎云算力 / AI Infra 工具投放赞助',
    en: 'Supported by Utter · Cloud GPU & AI Infra sponsorships open'
  }
};
