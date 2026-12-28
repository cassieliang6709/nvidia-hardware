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

// --- Shared chapter switcher checks ---
const chSource = readFileSync(new URL('../chapters.js', import.meta.url), 'utf8');
const chMod = vm.runInNewContext(chSource + '\n({ CHAPTERS, chaptersHtml, chapterCtaHtml })', { URLSearchParams });
assert.ok(chMod.CHAPTERS.length >= 2);
for (const language of ['zh', 'en']) {
  for (const id of ['ch1', 'ch2']) {
    const html = chMod.chaptersHtml(id, language, 'h100') + chMod.chapterCtaHtml(id, language, 'h100');
    assert.doesNotMatch(html, /undefined|NaN|\[object/, `chapters/${language}/${id}`);
    if (language === 'en') assert.doesNotMatch(html, HAN, `chapters/en/${id}`);
  }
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

console.log('ok');
