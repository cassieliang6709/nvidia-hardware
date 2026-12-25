/* W2 Exclusive: Module C — 3-Vendor Interactive Roofline + 2:4 Sparsity Truth + Inference Economics.
 * Replace this stub with the full interactive implementation; keep registerModule('roofline', ...). */
(() => {
  'use strict';
  window.NVAtlas?.registerModule('roofline', {
    order: 3,
    stub: true,
    label: { zh: '推理经济学', en: 'Roofline & Econ' },
    subtitle: {
      zh: 'NVIDIA / Google TPU / 华为昇腾交互式 Roofline、2:4 稀疏真相、Latency vs Cost 双曲线与 15–20ms HBM 火车。',
      en: 'NVIDIA / Google TPU / Huawei Ascend interactive Roofline, 2:4 sparsity truth, Latency vs. Cost curves & 15–20ms HBM drain cycle.'
    },
    params: ['vendor', 'chip', 'bs', 'ctx', 'moe', 'prec', 'sparse']
  });
})();
