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
console.log('ok');
