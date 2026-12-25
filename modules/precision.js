/* W1 Exclusive: Module B — Full Precision Bit-Width Bar & NVFP4 vs MXFP4 Block-Scaling Dissector.
 * Replace this stub with the full interactive implementation; keep registerModule('precision', ...). */
(() => {
  'use strict';
  window.NVAtlas?.registerModule('precision', {
    order: 2,
    stub: true,
    label: { zh: '精度与 FP4', en: 'Precision & FP4' },
    subtitle: {
      zh: 'FP32 / TF32 / BF16 / FP16 / FP8 / MXFP4 / NVFP4 位宽交互条与块级离群值量化沙盒。',
      en: 'Interactive bit-field bar across FP32 to NVFP4 plus live MXFP4 vs. NVFP4 outlier quantization sandbox.'
    },
    params: ['fmt', 'outlier', 'cmp']
  });
})();
