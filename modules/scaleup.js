/* W3 Exclusive: Module D — Scale-Up Domains x MoE Parallelism Deployment View.
 * Replace this stub with the full interactive implementation; keep registerModule('scaleup', ...). */
(() => {
  'use strict';
  window.NVAtlas?.registerModule('scaleup', {
    order: 4,
    stub: true,
    label: { zh: 'Scale-Up 与 MoE', en: 'Scale-Up & MoE' },
    subtitle: {
      zh: 'Hopper 8 卡 → Blackwell NVL72 → Rubin NVL576 → TPU 3D Torus → 昇腾 Atlas A3，演示为何 PP 摊得掉权重显存、摊不掉 KV Cache。',
      en: 'Hopper 8-GPU → NVL72 → NVL576 → TPU 3D Torus → Ascend Atlas A3, plus interactive proof that PP amortizes weights but not KV Cache.'
    },
    params: ['dom', 'ep', 'pp', 'b', 'seq', 'tot']
  });
})();
