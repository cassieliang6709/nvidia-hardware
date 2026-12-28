// Content and math checks. Run: node scripts/check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const files = ['data', 'i18n', 'story', 'code', 'canvas', 'charts', 'inspector', 'drawers'];
const source = files
  .map((name) => readFileSync(new URL(`../${name}.js`, import.meta.url), 'utf8'))
  .join('\n');
const exported =
  '({ TOY, CHIPS, CHIP_IDS, SCENES, STEPS, UI, ANCHORS, CODE_TABS, outputValue, kneeOf, utilization, macBudget, decodeCeiling, setLangForTest: (l) => (lang = l), stage: (v) => v.step.id === "roof" ? rooflineSvg(v) : v.step.id === "scale" ? scaleSvg(v) : pipelineSvg(v), inspectorHtml, anchorHtml, drawerHtml, DRAWERS })';
const app = vm.runInNewContext(source + '\n' + exported);

const outputs = (sparse) => [0, 1, 2, 3].map((r) => app.outputValue(r, 0, sparse));
assert.deepEqual(outputs(false), [7, 11, 12, 9]);
assert.deepEqual(outputs(true), [5, 11, 11, 8]);

assert.equal(Math.round(app.kneeOf(app.CHIPS.h100)), 591);
assert.equal(app.macBudget(app.CHIPS.h100, 4), 1181);
assert.equal(Math.round(app.decodeCeiling(app.CHIPS.h100)), 48);
for (const id of app.CHIP_IDS) {
  assert.ok(app.utilization(app.CHIPS[id], 1) < 0.01, `${id}: single-request Decode under 1%`);
  assert.equal(app.utilization(app.CHIPS[id], 2048), 1, `${id}: 2,048-token Prefill compute-bound`);
}

for (const [key, pair] of Object.entries(app.UI)) {
  assert.ok(pair.zh && pair.en, `UI.${key} needs both languages`);
}

const stepIds = app.STEPS.map((step) => step.id);
assert.equal(stepIds.length, 8);
for (const chip of Object.values(app.CHIPS)) {
  for (const [tab, { lines }] of Object.entries(app.CODE_TABS)) {
    const covered = new Set(lines(chip).flatMap(([, owners]) => owners));
    assert.deepEqual([...covered].sort(), [...stepIds].sort(), `${tab} on ${chip.name} covers 8 steps`);
  }
}

// Render every step × scenario × chip × language and look for holes and mixed languages.
const HAN = /\p{Script=Han}/u;
for (const language of ['zh', 'en']) {
  app.setLangForTest(language);
  for (const step of app.STEPS)
    for (const [scene, { toyTokens, realTokens }] of Object.entries(app.SCENES))
      for (const chipId of app.CHIP_IDS) {
        const chip = app.CHIPS[chipId];
        const v = { step, scene, chipId, chip, toyTokens, tokens: realTokens, row: 0, token: 0, sparse: false, compact: false };
        assert.doesNotMatch(app.inspectorHtml({ ...v, sparse: true }), /undefined|NaN/, step.id);
        const parts = ['ask', 'gist', 'look', 'think', 'answer'].map((part) => step[part][language](v));
        const html = [...parts, app.stage(v), app.inspectorHtml(v), app.anchorHtml(v)].join('\n');
        const where = `${language}/${step.id}/${scene}/${chipId}`;
        assert.ok(parts.every(Boolean), `${where}: missing lesson part`);
        assert.doesNotMatch(html, /undefined|NaN|\bnull\b|\[object/, where);
        if (language === 'en') assert.doesNotMatch(html, HAN, where);
      }
  for (const name of Object.keys(app.DRAWERS)) {
    const html = app.drawerHtml(name, 'h100');
    assert.doesNotMatch(html, /undefined|NaN|\[object/, `${language}/${name}`);
    if (language === 'en') assert.doesNotMatch(html, HAN, name);
  }
}

// Step 5 copy must follow the 2:4 switch, the selected row and the chip.
const tensorStep = app.STEPS.find((step) => step.id === 'tc');
for (const language of ['zh', 'en']) {
  app.setLangForTest(language);
  const base = { step: tensorStep, scene: 'decode', chipId: 'h100', chip: app.CHIPS.h100, toyTokens: 1, token: 0 };
  for (const row of [0, 1, 2, 3]) {
    const v = { ...base, row, sparse: true };
    assert.doesNotMatch(tensorStep.look[language](v), /切到|Switch/);
    assert.ok(tensorStep.look[language](v).includes(`= ${app.outputValue(row, 0, true)}`));
    assert.ok(tensorStep.answer[language](v).includes(`y[${row}]`), `answer names y[${row}]`);
  }
  const sparseOn = (chipId) => app.inspectorHtml({ ...base, chipId, chip: app.CHIPS[chipId], row: 0, sparse: true });
  assert.match(sparseOn('rubin'), /1\.43/);
  assert.doesNotMatch(sparseOn('b200'), /not 2×|不是 2 倍/);
}

// --- Shared chapter switcher checks (Full 4-Chapter Navigation) ---
const chSource = readFileSync(new URL('../chapters.js', import.meta.url), 'utf8');
const chMod = vm.runInNewContext(chSource + '\n({ CHAPTERS, chaptersHtml, chapterCtaHtml })', { URLSearchParams });
assert.equal(chMod.CHAPTERS.length, 4, 'Must register all 4 chapters');
assert.deepEqual(
  [...chMod.CHAPTERS.map((c) => c.id)],
  ['ch1', 'ch2', 'ch3', 'ch4'],
);
for (const language of ['zh', 'en']) {
  for (const id of ['ch1', 'ch2', 'ch3', 'ch4']) {
    const navHtml = chMod.chaptersHtml(id, language, 'h100');
    const ctaHtml = chMod.chapterCtaHtml(id, language, 'h100');
    const html = navHtml + ctaHtml;
    assert.doesNotMatch(html, /undefined|NaN|\[object/, `chapters/${language}/${id}`);
    if (language === 'en') assert.doesNotMatch(html, HAN, `chapters/en/${id}`);
    assert.ok(navHtml.includes('./ch4.html'), `chapters/${language}/${id}: must link to ch4.html`);
  }
  assert.ok(chMod.chapterCtaHtml('ch3', language, 'h100').includes('./ch4.html'), `ch3 CTA must flow to ch4 (${language})`);
  assert.ok(chMod.chapterCtaHtml('ch4', language, 'h100').includes('./index.html?lang='), `ch4 CTA must link back to Ch1 (${language})`);
}

// --- Chapter 2 checks (SM Microscope) ---
const ch2Files = ['data.js', 'ch2/data.js', 'ch2/i18n.js', 'ch2/story.js', 'ch2/code.js', 'ch2/toys.js'];
const ch2Source = ch2Files
  .map((name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'))
  .join('\n');
const ch2Exported =
  '({ CHIPS, CHIP_IDS, LATENCY, SM_SPECS, SM_UNITS, CH2_STEPS, CH2_UI, CH2_ANCHORS, CH2_CODE_TABS, CH2_DRAWERS, GAP_BARS, raceOutput, flashAttentionMetrics, warpHidingMetrics, occupancyMetrics, coalescingMetrics, smemBankMetrics, pipelineMetrics, fusionMetrics, setLangForTest: (l) => (lang = l), stageHtml, inspectorHtml, anchorHtml, drawerHtml })';
const ch2 = vm.runInNewContext(ch2Source + '\n' + ch2Exported);

// Math assertions for Chapter 2
assert.equal(ch2.raceOutput(0, 0), 5); // 1*2 + 2*1 + 0*0 + 1*1 = 5
assert.equal(ch2.raceOutput(1, 2), 5); // 2*1 + 0*0 + 1*2 + 1*1 = 5
assert.ok(Math.abs(ch2.GAP_BARS[1].ratio - 14.76) < 0.05);
assert.ok(Math.abs(ch2.GAP_BARS[2].ratio - 29.54) < 0.05);

// Step 3: FlashAttention Softmax non-GEMM tax
const faBf16 = ch2.flashAttentionMetrics(128, 'bf16');
assert.equal(faBf16.qkCyc, 1024);
assert.equal(faBf16.sfuCyc, 1024);
assert.equal(faBf16.fp32Cyc, 640);
assert.ok(faBf16.smFlopShare < 0.02 && faBf16.smCycShare > 0.44);
const faFp8 = ch2.flashAttentionMetrics(128, 'fp8');
assert.equal(faFp8.qkCyc, 512);
assert.ok(faFp8.smCycShare > 0.61);

// Step 4: Warp latency hiding (HBM = 646 cycles consistent with Ch1)
assert.equal(ch2.LATENCY.hbm, 646);
assert.equal(ch2.warpHidingMetrics(16, false).activeShare, 1);
assert.equal(ch2.warpHidingMetrics(4, true).laneEff, 0.5);
assert.equal(ch2.warpHidingMetrics(4, true).branchMult, 2);

// Step 5: Exact H100 256 KB RF Occupancy Cliff & Register Spilling
assert.equal(ch2.occupancyMetrics(32).activeWarps, 64);
assert.equal(ch2.occupancyMetrics(33).activeWarps, 48); // 25% cliff
assert.equal(ch2.occupancyMetrics(64).activeWarps, 32);
assert.equal(ch2.occupancyMetrics(65).activeWarps, 28);
assert.equal(ch2.occupancyMetrics(128).activeWarps, 16);
assert.equal(ch2.occupancyMetrics(255).activeWarps, 8);
assert.equal(ch2.occupancyMetrics(255).spillRegs, 0);
assert.equal(ch2.occupancyMetrics(272).spillRegs, 17);
assert.equal(ch2.occupancyMetrics(272).spillBytes, 68);

// Step 6: Coalescing & 32-bank XOR Swizzle
assert.equal(ch2.coalescingMetrics(1).tx, 1);
assert.equal(ch2.coalescingMetrics(1).efficiency, 1);
assert.equal(ch2.coalescingMetrics(32).tx, 32);
assert.equal(ch2.coalescingMetrics(32).efficiency, 1 / 32);
const plainBank = ch2.smemBankMetrics(false);
const swizBank = ch2.smemBankMetrics(true);
assert.equal(plainBank.maxWaves, 8);
assert.equal(plainBank.activeBanks, 4);
assert.equal(swizBank.maxWaves, 1);
assert.equal(swizBank.activeBanks, 32);

// Step 7: 3-mode pipeline Gantt
assert.equal(ch2.pipelineMetrics('sync').total, 44);
assert.equal(ch2.pipelineMetrics('dbuf').total, 32);
assert.equal(ch2.pipelineMetrics('wspec').total, 23);

// Step 8: Kernel Fusion exact 75% activation HBM reduction + Roofline crossing
const fuseH100 = ch2.fusionMetrics(4096, ch2.CHIPS.h100);
assert.equal(fuseH100.unfusedActMiB, 256);
assert.equal(fuseH100.fusedActMiB, 64);
assert.equal(fuseH100.actReduction, 0.75);
assert.ok(fuseH100.aiUnfused < fuseH100.knee && fuseH100.aiFused > fuseH100.knee);

// Ch2 UI bilingual parity
for (const [key, pair] of Object.entries(ch2.CH2_UI)) {
  assert.ok(pair.zh && pair.en, `CH2_UI.${key} needs both languages`);
}

// Ch2 code tab step coverage & max line length <= 52 chars
const ch2StepIds = ch2.CH2_STEPS.map((s) => s.id);
assert.equal(ch2StepIds.length, 8);
for (const chip of Object.values(ch2.CHIPS)) {
  for (const [tab, { lines }] of Object.entries(ch2.CH2_CODE_TABS)) {
    const list = lines(chip);
    const covered = new Set(list.flatMap(([, owners]) => owners));
    assert.deepEqual([...covered].sort(), [...ch2StepIds].sort(), `ch2 ${tab} on ${chip.name} covers 8 steps`);
    for (const [text] of list) {
      assert.ok(text.length <= 52, `ch2 ${tab} line too long (${text.length} > 52): ${text}`);
    }
    if (tab === 'cuda' && chip.accumulator === 'tmem') {
      assert.ok(
        !list.some(([text]) => text.includes('setmaxnreg')),
        `ch2 cuda on ${chip.name} should not use Hopper setmaxnreg for TMEM accumulators`,
      );
    }
  }
}

// Render every Ch2 step × chip × language × interactive variants
const STRAY_EN_IN_ZH = /\b(4 trips|lines\)|Read A|Write Y|Spill!|Shared Pool|Elementwise ALU|warps max|banks \(|tx\)|vs Sync|Pass 1|Pass 2)\b/;
const ch2Variants = [
  { unit: 'tc', raceStep: 4, racePlaying: false, headDim: 128, prec: 'bf16', warpsPerSub: 4, divergent: false, regs: 32, stride: 1, swizzle: false, pipeMode: 'sync', fuseView: 'both', fuseRows: 4096 },
  { unit: 'tmem', raceStep: 16, racePlaying: true, headDim: 64, prec: 'fp8', warpsPerSub: 16, divergent: true, regs: 272, stride: 32, swizzle: true, pipeMode: 'wspec', fuseView: 'fused', fuseRows: 1024 },
];
for (const language of ['zh', 'en']) {
  ch2.setLangForTest(language);
  for (const step of ch2.CH2_STEPS)
    for (const chipId of ch2.CHIP_IDS)
      for (const variant of ch2Variants) {
        const v = { ...variant, step, chipId, chip: ch2.CHIPS[chipId] };
        const parts = ['ask', 'gist', 'look', 'think', 'answer'].map((p) => step[p][language](v));
        const html = [...parts, ch2.stageHtml(v), ch2.inspectorHtml(v), ch2.anchorHtml(v)].join('\n');
        const where = `ch2/${language}/${step.id}/${chipId}`;
        assert.ok(parts.every(Boolean), `${where}: missing lesson part`);
        assert.doesNotMatch(html, /undefined|NaN|\bnull\b|\[object/, where);
        if (language === 'en') assert.doesNotMatch(html, HAN, where);
        if (language === 'zh') assert.doesNotMatch(html, STRAY_EN_IN_ZH, `${where}: stray English UI phrase in zh`);
        if (step.id === 'sm' && chipId === 'rubin') {
          assert.match(html, language === 'zh' ? /未公开/ : /Undisclosed/, `${where}: Rubin must disclose unknown internals`);
          const insp = ch2.inspectorHtml(v);
          assert.doesNotMatch(insp, /256 KB|1,979/, `${where}: Rubin Step 1 inspector must not show H100/B200 numbers`);
        }
        if (step.id === 'sm' && chipId === 'b200' && variant.unit === 'tc') {
          assert.match(ch2.inspectorHtml(v), /4,500/, `${where}: B200 TC inspector must show B200 specs`);
        }
        if (step.id === 'pipe') {
          assert.match(ch2.anchorHtml(v), /tcgen05/, `${where}: Step 7 anchor note must mention tcgen05`);
        }
      }
  for (const name of Object.keys(ch2.CH2_DRAWERS)) {
    const html = ch2.drawerHtml(name, 'h100');
    assert.doesNotMatch(html, /undefined|NaN|\[object/, `ch2/${language}/${name}`);
    if (language === 'en') assert.doesNotMatch(html, HAN, `ch2/${language}/${name}`);
  }
}

// --- Chapter 3 checks (Precision & Quantization: BF16 -> FP8 -> NVFP4) ---
const ch3Files = ['data.js', 'ch3/data.js', 'ch3/i18n.js', 'ch3/story.js', 'ch3/code.js', 'ch3/toys.js'];
const ch3Source = ch3Files
  .map((name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'))
  .join('\n');
const ch3Exported =
  '({ CHIPS, CHIP_IDS, CH3_CHIP_SPECS, FLOAT_FORMATS, FLOAT_FORMAT_IDS, NVFP4_CODEBOOK, E4M3_CODEBOOK, CH3_STEPS, CH3_UI, CH3_ANCHORS, CH3_CODE_TABS, CH3_DRAWERS, bitsFromString, makePresetBits, decodeFloatBits, outlierMetrics, scalingMetrics, regimeMetrics, swampingMetrics, promotionErrorFor, kvLedgerMetrics, setLangForTest: (l) => (lang = l), stageHtml, inspectorHtml, anchorHtml, drawerHtml })';
const ch3 = vm.runInNewContext(ch3Source + '\n' + ch3Exported);

// Step 1 math assertions: exact bit decoding for FP32, BF16, FP16, FP8 E4M3, FP8 E5M2, NVFP4 E2M1
assert.deepEqual([...ch3.NVFP4_CODEBOOK], [-6, -4, -3, -2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 3, 4, 6]);
assert.equal(ch3.decodeFloatBits('fp8_e4m3', ch3.makePresetBits('fp8_e4m3', 'max')).value, 448);
assert.equal(ch3.decodeFloatBits('fp8_e4m3', ch3.makePresetBits('fp8_e4m3', 'minSub')).value, 2 ** -9);
assert.equal(ch3.decodeFloatBits('fp8_e4m3', ch3.makePresetBits('fp8_e4m3', 'special')).kind, 'nan');
assert.equal(ch3.decodeFloatBits('fp8_e5m2', ch3.makePresetBits('fp8_e5m2', 'max')).value, 57344);
assert.equal(ch3.decodeFloatBits('fp8_e5m2', ch3.bitsFromString('01111100')).kind, 'inf');
assert.equal(ch3.decodeFloatBits('fp16', ch3.makePresetBits('fp16', 'max')).value, 65504);
assert.equal(ch3.decodeFloatBits('nvfp4', ch3.makePresetBits('nvfp4', 'max')).value, 6);
assert.equal(ch3.decodeFloatBits('nvfp4', ch3.makePresetBits('nvfp4', 'minSub')).value, 0.5);
assert.equal(ch3.decodeFloatBits('nvfp4', ch3.makePresetBits('nvfp4', 'special')).kind, 'zero');
for (const fmtId of ch3.FLOAT_FORMAT_IDS) {
  assert.equal(ch3.decodeFloatBits(fmtId, ch3.makePresetBits(fmtId, 'one')).value, 1, `${fmtId} preset 1.0`);
}

// Step 2 math assertions: Outlier collapse
const outClean = ch3.outlierMetrics(0.8, 'int4');
const outDisaster = ch3.outlierMetrics(12.0, 'int4');
assert.equal(outClean.zeroedCount, 0);
assert.equal(outDisaster.zeroedCount, 7); // all 7 normal activations crushed to 0 at 12.0
assert.ok(outClean.normalSqnrDb > 24 && outDisaster.normalSqnrDb < 0.1);
const outNv4 = ch3.outlierMetrics(12.0, 'nvfp4');
assert.ok(outNv4.zeroedCount < outDisaster.zeroedCount, 'NVFP4 zeros fewer normals than uniform INT4');

// Step 3 math assertions: Block scaling & NVFP4 2-level scaling
const scTensor = ch3.scalingMetrics('per_tensor');
const scChan = ch3.scalingMetrics('per_channel');
const scNv4 = ch3.scalingMetrics('nvfp4');
const scDs = ch3.scalingMetrics('ds_block');
assert.equal(scNv4.effBits, 4.5);
assert.equal(scDs.effBits, 8.25);
assert.ok(scTensor.sqnrDb < scChan.sqnrDb && scChan.sqnrDb < scNv4.sqnrDb && scNv4.sqnrDb < scDs.sqnrDb);
assert.ok(scTensor.zeroed > scChan.zeroed && scChan.zeroed > scNv4.zeroed && scDs.zeroed === 0);

// Step 4 math assertions: W4A16 wins Decode, loses Prefill; H100 has no native FP4; Rubin BF16 undisclosed
const regH100Dec = ch3.regimeMetrics('h100', 'decode');
assert.equal(regH100Dec.winner.id, 'w4a16');
const regH100Pre = ch3.regimeMetrics('h100', 'prefill');
assert.equal(regH100Pre.winner.id, 'w8a8');
const regH100W4 = regH100Pre.rows.find((r) => r.id === 'w4a16');
const regH100Bf = regH100Pre.rows.find((r) => r.id === 'bf16');
assert.ok(regH100W4.totalUs > regH100Bf.totalUs, 'W4A16 slower than BF16 in Prefill due to unpack tax');
assert.equal(regH100Pre.rows.find((r) => r.id === 'w4a4').native, false);
const regB200Pre = ch3.regimeMetrics('b200', 'prefill');
assert.equal(regB200Pre.winner.id, 'w4a4');
const regRubinPre = ch3.regimeMetrics('rubin', 'prefill');
assert.equal(regRubinPre.winner.id, 'w4a4');
assert.equal(regRubinPre.rows.find((r) => r.id === 'bf16').computeUndisclosed, true);

// Step 5 math assertions: Swamping & DeepSeek-V3 promotion
const sw = ch3.swampingMetrics(1024, 0.0625);
assert.equal(sw.trueSum, 1040);
assert.equal(sw.fp16.sum, 1024);
assert.equal(sw.hopper14.sum, 1024);
assert.equal(sw.fp32.sum, 1040);
const pr128 = ch3.promotionErrorFor(128);
const pr4096 = ch3.promotionErrorFor(4096);
assert.ok(pr128.relErr < 0.001 && pr4096.relErr > 0.01, 'DeepSeek-V3 N_c=128 collapses K=4096 error');

// Step 6 math assertions: KV Cache VRAM ledger (decimal GB consistent with Ch1 data.js)
const kvH100Fp16 = ch3.kvLedgerMetrics('h100', 'llama70b', 'w4', 'fp16', 32, 8);
const kvH100Int4 = ch3.kvLedgerMetrics('h100', 'llama70b', 'w4', 'int4', 32, 8);
assert.equal(kvH100Fp16.bytesPerToken, 327680);
assert.equal(kvH100Fp16.hbmGB, 80);
assert.equal(kvH100Fp16.oom, true);
assert.equal(kvH100Int4.oom, false);
assert.ok(kvH100Int4.maxBatch >= kvH100Fp16.maxBatch * 4);
assert.equal(ch3.kvLedgerMetrics('b200', 'llama70b', 'w4', 'fp16', 32, 8).hbmGB, 180);
assert.equal(ch3.kvLedgerMetrics('rubin', 'llama70b', 'w4', 'fp16', 32, 8).hbmGB, 288);

// Ch3 UI bilingual parity
for (const [key, pair] of Object.entries(ch3.CH3_UI)) {
  assert.ok(pair.zh && pair.en, `CH3_UI.${key} needs both languages`);
}

// Ch3 code tab step coverage, line length <= 52, and ISA accuracy
const ch3StepIds = ch3.CH3_STEPS.map((s) => s.id);
assert.equal(ch3StepIds.length, 6);
for (const chip of Object.values(ch3.CHIPS)) {
  for (const [tab, { lines }] of Object.entries(ch3.CH3_CODE_TABS)) {
    const list = lines(chip);
    const covered = new Set(list.flatMap(([, owners]) => owners));
    assert.deepEqual([...covered].sort(), [...ch3StepIds].sort(), `ch3 ${tab} on ${chip.name} covers 6 steps`);
    for (const [text] of list) {
      assert.ok(text.length <= 52, `ch3 ${tab} line too long (${text.length} > 52): ${text}`);
    }
    if (tab === 'cuda' && chip.accumulator === 'rf') {
      assert.ok(
        !list.some(([text]) => text.includes('tcgen05')),
        `ch3 cuda on H100 must not emit Blackwell tcgen05 instructions`,
      );
    }
    if (tab === 'cuda' && chip.accumulator === 'tmem') {
      assert.ok(
        list.some(([text]) => text.includes('tcgen05.mma') && text.includes('mxf4nvf4')),
        `ch3 cuda on ${chip.name} must show tcgen05.mma mxf4nvf4`,
      );
    }
  }
}

// Render every Ch3 step x chip x language x interactive variants
const CH3_STRAY_EN_IN_ZH = /\b(Click any bit|Max Finite|Min Subnormal|No native HW|Outlier slot|True FP32|Part A|Part B|Blast radius|Best for regime|Fits in HBM|Out of Memory|up to \d+ concurrent)\b/;
const ch3Variants = [
  {
    bitFmt: 'fp8_e4m3',
    bits: ch3.bitsFromString(ch3.FLOAT_FORMATS.fp8_e4m3.defaultBits),
    outFmt: 'int4',
    outlierVal: 8.0,
    scaleScheme: 'per_tensor',
    regime: 'decode',
    bigSum: 1024,
    smallDelta: 0.0625,
    promoNc: 4096,
    kvModel: 'llama70b',
    kvWPrec: 'w4',
    kvPrec: 'fp16',
    seqK: 32,
    batch: 8,
  },
  {
    bitFmt: 'nvfp4',
    bits: ch3.makePresetBits('nvfp4', 'special'),
    outFmt: 'nvfp4',
    outlierVal: 12.0,
    scaleScheme: 'nvfp4',
    regime: 'prefill',
    bigSum: 4096,
    smallDelta: 0.05,
    promoNc: 128,
    kvModel: 'llama8b',
    kvWPrec: 'fp8',
    kvPrec: 'int4',
    seqK: 128,
    batch: 32,
  },
];
for (const language of ['zh', 'en']) {
  ch3.setLangForTest(language);
  for (const step of ch3.CH3_STEPS)
    for (const chipId of ch3.CHIP_IDS)
      for (const variant of ch3Variants) {
        const v = { ...variant, step, chipId, chip: ch3.CHIPS[chipId] };
        const parts = ['ask', 'gist', 'look', 'think', 'answer'].map((p) => step[p][language](v));
        const html = [...parts, ch3.stageHtml(v), ch3.inspectorHtml(v), ch3.anchorHtml(v)].join('\n');
        const where = `ch3/${language}/${step.id}/${chipId}`;
        assert.ok(parts.every(Boolean), `${where}: missing lesson part`);
        assert.doesNotMatch(html, /undefined|\[object|\bnull\b/, where);
        // Step 1 intentionally displays NaN when inspecting NaN bits, so only forbid accidental NaN outside Step 1.
        if (step.id !== 'bits') assert.doesNotMatch(html, /\bNaN\b/, where);
        if (language === 'en') assert.doesNotMatch(html, HAN, where);
        if (language === 'zh') assert.doesNotMatch(html, CH3_STRAY_EN_IN_ZH, `${where}: stray English in zh`);
        if (chipId === 'rubin' && (step.id === 'regime' || step.id === 'accum')) {
          assert.match(html, language === 'zh' ? /未公开/ : /Undisclosed/i, `${where}: Rubin must mark undisclosed details`);
        }
        if (step.id === 'accum' && variant.promoNc === 4096) {
          const gist = step.gist[language](v);
          assert.doesNotMatch(gist, /1\.05%.*1\.054%|从 1\.05% 压到 1\.054%/, `${where}: N_c=4096 baseline must not claim error reduction`);
          assert.match(gist, language === 'zh' ? /未启用周期提升/ : /without periodic promotion/, `${where}: N_c=4096 must state no-promotion baseline`);
        }
      }
  for (const name of Object.keys(ch3.CH3_DRAWERS)) {
    const html = ch3.drawerHtml(name, 'h100');
    assert.doesNotMatch(html, /undefined|\[object|\bnull\b/, `ch3/${language}/${name}`);
    if (language === 'en') assert.doesNotMatch(html, HAN, `ch3/${language}/${name}`);
  }
}

// --- Chapter 4 checks (Multi-GPU Communication & PD Disaggregation) ---
const ch4Files = ['data.js', 'ch4/data.js', 'ch4/i18n.js', 'ch4/story.js', 'ch4/code.js', 'ch4/toys.js'];
const ch4Source = ch4Files
  .map((name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'))
  .join('\n');
const ch4Exported =
  '({ CHIPS, CHIP_IDS, CH4_CHIP_SPECS, INTERCONNECT_LINKS, COLL_INIT_GRID, COLL_SUMS, CH4_STEPS, CH4_UI, CH4_ANCHORS, CH4_CODE_TABS, CH4_DRAWERS, ladderMetrics, collectiveTraffic, collectiveMaxTick, collectiveState, parallelMetrics, smContentionMetrics, overlapMetrics, pdMetrics, setLangForTest: (l) => (lang = l), stageHtml, inspectorHtml, anchorHtml, drawerHtml })';
const ch4 = vm.runInNewContext(ch4Source + '\n' + ch4Exported);

// Step 1 math assertions: explicit Unidir vs Bidir bandwidth & transfer times for 16 MB
const lad16 = ch4.ladderMetrics(16, 'h100');
const byId = Object.fromEntries(lad16.rows.map((r) => [r.id, r]));
assert.equal(byId.ib_ndr.unidirGBs, 50);
assert.equal(byId.ib_ndr.bidirGBs, 100);
assert.equal(byId.ib_ndr.timeUs, 320);
assert.equal(byId.pcie5.unidirGBs, 64);
assert.equal(byId.pcie5.bidirGBs, 128);
assert.equal(byId.pcie5.timeUs, 250);
assert.equal(byId.ib_xdr.unidirGBs, 100);
assert.equal(byId.ib_xdr.timeUs, 160);
assert.equal(byId.nvl4.unidirGBs, 450);
assert.equal(byId.nvl4.bidirGBs, 900);
assert.ok(Math.abs(byId.nvl4.timeUs - (16 / 450) * 1000) < 1e-6);
assert.equal(byId.nvl5.unidirGBs, 900);
assert.equal(byId.nvl5.bidirGBs, 1800);
assert.ok(Math.abs(byId.nvl5.timeUs - (16 / 900) * 1000) < 1e-6);
assert.equal(byId.nvl6.unidirGBs, 1800);
assert.equal(byId.nvl6.bidirGBs, 3600);
assert.ok(Math.abs(byId.nvl6.timeUs - (16 / 1800) * 1000) < 1e-6);

// Step 2 math assertions: Collectives exact end-states & Ring vs SHARP traffic (N=4 and N=72)
for (const topo of ['ring', 'tree', 'sharp']) {
  const maxT = ch4.collectiveMaxTick('allreduce', topo);
  const done = ch4.collectiveState('allreduce', topo, maxT);
  for (let g = 0; g < 4; g++) {
    assert.deepEqual(
      [...done.grid[g].map((c) => c.val)],
      [4, 5, 6, 9],
      `All-Reduce (${topo}) GPU ${g} must finish with exact column sums [4,5,6,9]`,
    );
  }
}
const rsDone = ch4.collectiveState('reducescatter', 'ring', 3);
for (let g = 0; g < 4; g++) {
  assert.equal(rsDone.grid[g][g].val, ch4.COLL_SUMS[g], `Reduce-Scatter GPU ${g} owns shard ${g}`);
}
const agDone = ch4.collectiveState('allgather', 'ring', 3);
for (let g = 0; g < 4; g++) {
  assert.deepEqual([...agDone.grid[g].map((c) => c.val)], [10, 20, 30, 40], `All-Gather GPU ${g}`);
}
const a2aDone = ch4.collectiveState('alltoall', 'mesh', 3);
for (let g = 0; g < 4; g++) {
  for (let s = 0; s < 4; s++) {
    assert.equal(a2aDone.grid[g][s].val, ch4.COLL_INIT_GRID[s][g], `All-to-All exact transpose [${g}][${s}]`);
  }
}
const ring4 = ch4.collectiveTraffic('allreduce', 'ring', 4);
const sharp4 = ch4.collectiveTraffic('allreduce', 'sharp', 4);
const sharp72 = ch4.collectiveTraffic('allreduce', 'sharp', 72);
assert.equal(ring4.sendMult, 1.5);
assert.equal(sharp4.sendMult, 1.0);
assert.ok(Math.abs(sharp4.savingsVsRing - 1 / 3) < 1e-6);
assert.ok(Math.abs(sharp72.savingsVsRing - 35 / 71) < 1e-6, 'SHARP saves 49.3% (~50%) at NVL72');

// Step 3 math assertions: TP / PP 1F1B bubble / EP skew straggler
const pp4 = ch4.parallelMetrics('pp', 'h100', 4, 'balanced');
const pp8 = ch4.parallelMetrics('pp', 'h100', 8, 'balanced');
const pp16 = ch4.parallelMetrics('pp', 'h100', 16, 'balanced');
assert.ok(Math.abs(pp4.ppBubble - 3 / 7) < 1e-6);
assert.ok(Math.abs(pp8.ppBubble - 3 / 11) < 1e-6);
assert.ok(Math.abs(pp16.ppBubble - 3 / 19) < 1e-6);
const epBal = ch4.parallelMetrics('ep', 'h100', 4, 'balanced');
const epSkw = ch4.parallelMetrics('ep', 'h100', 4, 'skewed');
assert.equal(epBal.epStragglerMult, 1);
assert.equal(epBal.epIdleShare, 0);
assert.equal(epSkw.epStragglerMult, 2.5);
assert.ok(Math.abs(epSkw.epUtil - 0.4) < 1e-6);

// Step 4 math assertions: SM contention across H100 (132), B200 (148), Rubin (224)
assert.equal(ch4.smContentionMetrics('h100', 'nccl_sm', 16).totalSMs, 132);
assert.ok(Math.abs(ch4.smContentionMetrics('h100', 'nccl_sm', 16).smLossShare - 16 / 132) < 1e-6);
assert.equal(ch4.smContentionMetrics('b200', 'nccl_sm', 16).totalSMs, 148);
assert.equal(ch4.smContentionMetrics('rubin', 'nccl_sm', 16).totalSMs, 224);
assert.equal(ch4.smContentionMetrics('h100', 'ce_sharp', 16).commSMs, 2);
assert.equal(ch4.smContentionMetrics('h100', 'ibgda', 16).launchJitterUs, 6);

// Step 5 math assertions: Chunked Overlap & DualPipe exact makespan
const ov1 = ch4.overlapMetrics('chunked', 1);
const ov2 = ch4.overlapMetrics('chunked', 2);
const ov4 = ch4.overlapMetrics('chunked', 4);
const ov8 = ch4.overlapMetrics('chunked', 8);
const ovDp = ch4.overlapMetrics('dualpipe', 4);
assert.equal(ov1.makespanUs, 400);
assert.equal(ov1.exposedShare, 1);
assert.equal(ov1.speedup, 1);
assert.equal(ov2.makespanUs, 324);
assert.equal(ov4.makespanUs, 292);
assert.equal(ov8.makespanUs, 288);
assert.equal(ovDp.makespanUs, 252);
const dpCompSum = ovDp.compBlocks.reduce((acc, b) => acc + (b.end - b.start), 0);
const dpCommSum = ovDp.commBlocks.reduce((acc, b) => acc + (b.end - b.start), 0);
const dpCompEnd = Math.max(...ovDp.compBlocks.map((b) => b.end));
const dpCommEnd = Math.max(...ovDp.commBlocks.map((b) => b.end));
assert.equal(dpCompSum, ovDp.tComp, 'DualPipe compute blocks must sum to exact tComp (240 us)');
assert.equal(dpCommSum, ovDp.tComm, 'DualPipe comm blocks must sum to exact tComm (160 us)');
assert.equal(dpCommEnd - dpCompEnd, ovDp.exposedUs, 'DualPipe exposedUs must match commEnd - compEnd exactly');
assert.equal(ovDp.exposedUs, 12);
assert.ok(Math.abs(ovDp.hiddenShare - (1 - 12 / 160)) < 1e-9);

// Step 6 math assertions: PD Disaggregation KV bytes match Ch3 Step 6 + TP8 8-rail parallel transfer + chip-aware NVLink
const pdCol = ch4.pdMetrics('h100', 'colocated', 32, 'fp16', 'ib_ndr');
const pdDis16 = ch4.pdMetrics('h100', 'disagg', 32, 'fp16', 'ib_ndr');
const pdDis8 = ch4.pdMetrics('h100', 'disagg', 32, 'fp8', 'ib_ndr');
const pdNvlH100 = ch4.pdMetrics('h100', 'disagg', 32, 'fp8', 'nvlink');
const pdNvlB200 = ch4.pdMetrics('b200', 'disagg', 32, 'fp8', 'nvlink');
const pdNvlRubin = ch4.pdMetrics('rubin', 'disagg', 32, 'fp8', 'nvlink');
assert.equal(pdCol.bytesPerToken, 327680, 'Ch4 Step 6 FP16 KV bytes/tok must match Ch3 Step 6');
assert.equal(pdDis8.bytesPerToken, 163840, 'Ch4 Step 6 FP8 KV bytes/tok must halve FP16');
assert.equal(pdDis16.rails, 8, 'TP8 must transfer across 8 parallel rails');
assert.equal(pdDis16.aggUnidirGBs, 400, '8 x 50 GB/s IB NDR = 400 GB/s aggregate');
assert.ok(Math.abs(pdDis16.perGpuKvGB - pdDis16.kvGB / 8) < 1e-9);
assert.ok(Math.abs(pdDis16.kvTransferMs - (pdDis16.perGpuKvGB / 50) * 1000) < 1e-6);
assert.equal(pdCol.kvTransferMs, 0);
assert.equal(pdCol.sloViolated, true);
assert.equal(pdDis16.sloViolated, false);
assert.ok(Math.abs(pdDis16.kvTransferMs / pdDis8.kvTransferMs - 2) < 1e-6);
assert.equal(pdNvlH100.fabric.unidirGBs, 450, 'H100 NVLink option must use NVLink 4 (450 GB/s)');
assert.equal(pdNvlB200.fabric.unidirGBs, 900, 'B200 NVLink option must use NVLink 5 (900 GB/s)');
assert.equal(pdNvlRubin.fabric.unidirGBs, 1800, 'Rubin NVLink option must use NVLink 6 (1,800 GB/s)');
assert.ok(pdNvlB200.kvTransferMs < 1.0, '32K FP8 KV over 8-rail NVLink 5 NVL72 must be sub-millisecond');

// Ch4 UI bilingual parity
for (const [key, pair] of Object.entries(ch4.CH4_UI)) {
  assert.ok(pair.zh && pair.en, `CH4_UI.${key} needs both languages`);
}

// Ch4 code tab step coverage & max line length <= 52 chars
const ch4StepIds = ch4.CH4_STEPS.map((s) => s.id);
assert.equal(ch4StepIds.length, 6);
for (const chip of Object.values(ch4.CHIPS)) {
  for (const [tab, { lines }] of Object.entries(ch4.CH4_CODE_TABS)) {
    const list = lines(chip);
    const covered = new Set(list.flatMap(([, owners]) => owners));
    assert.deepEqual([...covered].sort(), [...ch4StepIds].sort(), `ch4 ${tab} on ${chip.name} covers 6 steps`);
    for (const [text] of list) {
      assert.ok(text.length <= 52, `ch4 ${tab} line too long (${text.length} > 52): ${text}`);
    }
  }
}

// Render every Ch4 step x chip x language x interactive variants (including all baselines!)
const CH4_STRAY_EN_IN_ZH =
  /\b(One-way|vs IB NDR|1\.0× base|Tick \d|Barrier stall|Double Binary Tree|Balanced|Skewed Hot Expert|Active compute|Pipeline bubble|Effective Concurrent|Serial baseline|Exposed comm|Meets ITL SLO|Violates ITL SLO|Time to First Token|in-switch sum)\b/;
const ch4Variants = [
  {
    sizeMB: 16,
    collOp: 'allreduce',
    collTopo: 'ring',
    collTick: 0,
    collPlaying: false,
    parMode: 'pp',
    ppMicrobatches: 4,
    epSkew: 'balanced',
    smStrat: 'nccl_sm',
    ncclSMs: 16,
    ovMode: 'chunked',
    ovChunks: 1,
    pdMode: 'colocated',
    pdSeqK: 32,
    pdKvPrec: 'fp16',
    pdFabric: 'ib_ndr',
  },
  {
    sizeMB: 64,
    collOp: 'allreduce',
    collTopo: 'sharp',
    collTick: 2,
    collPlaying: false,
    parMode: 'ep',
    ppMicrobatches: 16,
    epSkew: 'skewed',
    smStrat: 'ce_sharp',
    ncclSMs: 24,
    ovMode: 'dualpipe',
    ovChunks: 8,
    pdMode: 'disagg',
    pdSeqK: 4,
    pdKvPrec: 'fp8',
    pdFabric: 'nvlink',
  },
  {
    sizeMB: 4,
    collOp: 'alltoall',
    collTopo: 'tree',
    collTick: 3,
    collPlaying: false,
    parMode: 'tp',
    ppMicrobatches: 8,
    epSkew: 'balanced',
    smStrat: 'ibgda',
    ncclSMs: 8,
    ovMode: 'chunked',
    ovChunks: 4,
    pdMode: 'disagg',
    pdSeqK: 64,
    pdKvPrec: 'fp16',
    pdFabric: 'ib_xdr',
  },
];

for (const language of ['zh', 'en']) {
  ch4.setLangForTest(language);
  for (const step of ch4.CH4_STEPS)
    for (const chipId of ch4.CHIP_IDS)
      for (const variant of ch4Variants) {
        const v = { ...variant, step, chipId, chip: ch4.CHIPS[chipId] };
        const parts = ['ask', 'gist', 'look', 'think', 'answer'].map((p) => step[p][language](v));
        const html = [...parts, ch4.stageHtml(v), ch4.inspectorHtml(v), ch4.anchorHtml(v)].join('\n');
        const where = `ch4/${language}/${step.id}/${chipId}`;
        assert.ok(parts.every(Boolean), `${where}: missing lesson part`);
        assert.doesNotMatch(html, /undefined|NaN|\bnull\b|\[object/, where);
        if (language === 'en') assert.doesNotMatch(html, HAN, where);
        if (language === 'zh') assert.doesNotMatch(html, CH4_STRAY_EN_IN_ZH, `${where}: stray English in zh`);

        // Honest Rubin undisclosed check
        if (chipId === 'rubin' && (step.id === 'ladder' || step.id === 'collectives' || step.id === 'smcontention')) {
          assert.match(html, language === 'zh' ? /未公开/ : /Undisclosed/i, `${where}: Rubin must disclose unknown NIC/SHARP/channel details`);
        }

        // Baseline-gist sanity checks (never claim reduction from X to X)
        if (step.id === 'overlap' && variant.ovMode === 'chunked' && variant.ovChunks === 1) {
          const gist = step.gist[language](v);
          assert.doesNotMatch(gist, /400 µs.*降到.*400 µs|from.*400 µs.*to.*400 µs/, `${where}: chunks=1 baseline must not claim reduction`);
          assert.match(gist, language === 'zh' ? /串行基线/ : /serial baseline/, `${where}: chunks=1 must state serial baseline`);
        }
        if (step.id === 'parallel' && variant.parMode === 'pp' && variant.ppMicrobatches === 4) {
          const gist = step.gist[language](v);
          assert.doesNotMatch(gist, /42\.9%.*压低到.*42\.9%|42\.9%.*down to.*42\.9%/, `${where}: m=4 baseline must not claim bubble reduction`);
        }
        if (step.id === 'pd' && variant.pdMode === 'colocated') {
          const gist = step.gist[language](v);
          assert.match(gist, /0 ms/, `${where}: colocated baseline must note 0 ms KV transfer`);
        }
        assert.doesNotMatch(html, /CE\/TMA|SHARP v3|SHARP v4/, `${where}: technical accuracy P2 guard`);
      }
  // Step 6 Colocated SLO consistency across ALL chips x ALL seqK (4, 16, 32, 64)
  const pdStep = ch4.CH4_STEPS.find((s) => s.id === 'pd');
  for (const chipId of ch4.CHIP_IDS) {
    for (const seqK of [4, 16, 32, 64]) {
      const m = ch4.pdMetrics(chipId, 'colocated', seqK, 'fp16', 'ib_ndr');
      const v = {
        ...ch4Variants[0],
        step: pdStep,
        chipId,
        chip: ch4.CHIPS[chipId],
        pdMode: 'colocated',
        pdSeqK: seqK,
      };
      const copy = pdStep.gist[language](v) + '\n' + ch4.inspectorHtml(v);
      const tag = `ch4/${language}/pd-colocated/${chipId}/${seqK}K`;
      if (!m.sloViolated) {
        assert.doesNotMatch(
          copy,
          /远超|顶爆|blowing past|breaching the 50 ms SLO/,
          `${tag}: sloViolated=false must NEVER claim SLO is violated`,
        );
      } else {
        assert.match(
          copy,
          language === 'zh' ? /远超|超过/ : /blowing past|breaching/,
          `${tag}: sloViolated=true must note SLO breach`,
        );
      }
    }
  }
  for (const name of Object.keys(ch4.CH4_DRAWERS)) {
    const html = ch4.drawerHtml(name, 'h100');
    assert.doesNotMatch(html, /undefined|NaN|\bnull\b|\[object/, `ch4/${language}/${name}`);
    if (language === 'en') assert.doesNotMatch(html, HAN, `ch4/${language}/${name}`);
  }
}

console.log('ok');
