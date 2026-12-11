// Quiz invariants, run by tests/test_quiz.py (node). Each check names the decision it protects; a failure throws.
import fs from 'fs';
import { gap } from '../docs/js/axes.js';
import { createEngine, MISS_COST, sortItems } from '../docs/js/engine.js';
import { fresh } from '../docs/js/state.js';
import { byShip } from '../docs/js/views/common.js';
import { personaFor } from '../docs/js/views/persona.js';
import { QUESTIONS, stateFromAnswers } from '../docs/js/views/wizard.js';

const data = JSON.parse(fs.readFileSync(new URL('../docs/data.json', import.meta.url), 'utf8'));
const engine = createEngine(data);
const failures = [];
const check = (name, ok, detail = '') => { if (!ok) failures.push(`${name}${detail ? `: ${detail}` : ''}`); };
const quiz = (state) => engine.compute({ ...fresh(), sort: 'score', ...state }, { soft: true });

// D77: the quiz never rules anything out, even for answers no cabin can meet.
const impossible = { maxPrice: 60, regions: ['Alaska'], types: ['suite', 'top_suite'], adults: true, guests: 6, compass: { action: 10 } };
const soft = quiz(impossible);
check('D77 every cabin is scored', soft.length === data.rows.length, `${soft.length} of ${data.rows.length}`);
const hard = engine.compute({ ...fresh(), sort: 'score', ...impossible });
check('Simple/Detailed still filter', hard.length < data.rows.length && hard.every((it) => it.misses.length === 0));

// D77: a missed answer costs 15 (budget 5-40), missing data never costs more than a miss.
check('D77 a missed answer costs 15', MISS_COST === 15, String(MISS_COST));
for (const it of soft) {
  for (const [k, c] of it.misses) {
    if (k === 'maxPrice') check('D77 budget cost in 5-40', c >= 5 && c <= 40, `${it.row.row_id} ${c}`);
    else check('D77 miss costs MISS_COST', c === MISS_COST, `${it.row.row_id} ${k} ${c}`);
  }
  check('D77 unknown cost capped at a miss', it.unknownCost <= MISS_COST, it.row.row_id);
  check('D77 score is never negative', it.score >= 0, it.row.row_id);
}
const budget = soft.filter((it) => it.misses.some(([k]) => k === 'maxPrice') && it.priced.all_in != null)
  .map((it) => [it.priced.all_in, it.misses.find(([k]) => k === 'maxPrice')[1]]).sort((a, b) => a[0] - b[0]);
check('D77 budget cost grows with price', budget.every(([, c], i) => i === 0 || c >= budget[i - 1][1]));

// D48 + D73/D74: tie-break keys are the same for every cabin of a ship, and tied cabins of one ship go cheaper first.
const lean = new Map();
for (const it of soft) {
  const key = [it.lean, it.leanUp].join('/');
  if (!lean.has(it.ship.ship_id)) lean.set(it.ship.ship_id, key);
  check('D73 lean keys are per ship', lean.get(it.ship.ship_id) === key, it.ship.ship_id);
}
const sorted = sortItems([...soft], 'score');
for (let i = 1; i < sorted.length; i++) {
  const [a, b] = [sorted[i - 1], sorted[i]];
  if (a.ship === b.ship && a.score === b.score && a.priced.all_in != null && b.priced.all_in != null) {
    check('D48 tied cabins of a ship go cheaper first', a.priced.all_in <= b.priced.all_in, `${a.row.row_id} / ${b.row.row_id}`);
  }
}

// D63/D69: the result card's line is the first ship of the ranked list, with the same % it is ranked by.
const items = quiz({ compass: { adults: 80, size: 15 }, wifiPref: true });
const { best } = personaFor(items, { adults: 80, size: 15 });
const first = byShip(sortItems([...items], 'score'))[0].it;
check('D69 card line = first ship line', best.line.line_id === first.line.line_id);
check('D69 card % = ranked score', best.fit === Math.round(first.score));

// D82/D83: evening style is scored against the line's dress code; "dress up" counts twice. Doubling only shows next to
// another term, so each check pairs the style with one compass axis and recomputes the weighted mean.
const SIZE = 60;
for (const [style, perStep, weight] of [['dressy', 20, 2], ['relaxed', 15, 1]]) {
  for (const it of quiz({ style, compass: { size: SIZE } })) {
    const f = it.line.formality;
    if (f == null || it.ax.size == null || it.partial || it.misses.length) continue;
    const styleCost = style === 'dressy' ? (3 - f) * perStep : f * perStep;
    const expected = 100 - (gap('size', SIZE, it.ax.size) + weight * styleCost) / (1 + weight);
    check(`D82/D83 ${style} weighting`, Math.abs(it.score - expected) < 1e-6, `${it.row.row_id} ${it.score} vs ${expected}`);
  }
}

// Answer mappings (D66, D70, D82, D83).
const s1 = stateFromAnswers({ adults_only: 'mostly', vibe: 'lively' });
check('D83 grown-up feel votes Adults 70', s1.compass.adults === 70, JSON.stringify(s1.compass));
check('D83 fun-not-wild votes nothing', s1.compass.action == null, JSON.stringify(s1.compass));
const s2 = stateFromAnswers({ wifi: 'free', style: 'smart' });
check('D70 rather-included Wi-Fi is a preference, not a filter', s2.wifiPref === true && s2.wifiFree === false);
check('D82 smart casual sets no style', s2.style == null);
// The style question only shows once initWizard has seen dress codes in the data (D82), so test its answer directly.
const styled = fresh();
QUESTIONS.find((q) => q.id === 'style').apply('dressy', styled);
check('D82 dress up sets the style', styled.style === 'dressy');
const access = fresh();
QUESTIONS.find((q) => q.id === 'access').apply('yes', access);
check('D85 accessible cabin is an answer to score', access.amen.includes('accessible_cabins'));

if (failures.length) {
  console.error(`${failures.length} quiz check(s) failed:\n${[...new Set(failures)].slice(0, 20).join('\n')}`);
  process.exit(1);
}
console.log(`quiz checks passed (${soft.length} cabins)`);
