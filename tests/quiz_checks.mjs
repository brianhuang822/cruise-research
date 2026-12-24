// Quiz invariants, run by tests/test_quiz.py (node). Each check names the decision it protects; a failure throws.
import fs from 'fs';
import { gap } from '../docs/js/axes.js';
import { createEngine, MISS_COST, sortItems } from '../docs/js/engine.js';
import { fresh, noQuizRanking, ranksByQuiz } from '../docs/js/state.js';
import { byShip } from '../docs/js/views/common.js';
import { relaxations } from '../docs/js/views/empty.js';
import { personaFor } from '../docs/js/views/persona.js';
import { answersFromParams, browseState, paramsFromAnswers, QUESTIONS, stateFromAnswers } from '../docs/js/views/questions.js';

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
  if (a.ship === b.ship && a.rankScore === b.rankScore && a.priced.all_in != null && b.priced.all_in != null) {
    check('D48 tied cabins of a ship go cheaper first', a.priced.all_in <= b.priced.all_in, `${a.row.row_id} / ${b.row.row_id}`);
  }
}

// D63/D69: the result card's line is the first ship of the ranked list, with the same % it is ranked by.
const items = quiz({ compass: { adults: 80, size: 15 }, wifiPref: true });
const { best } = personaFor(items, { compass: { adults: 80, size: 15 } });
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

// D88: "lively and late" is scored on the line's nightlife, counted twice, and votes for nothing on the compass.
const NIGHT = { lively: 0, mixed: 25, quiet: 50 };
for (const it of quiz({ lateNights: true, compass: { size: SIZE } })) {
  if (it.ax.size == null) continue;
  const expected = 100 - (gap('size', SIZE, it.ax.size) + 2 * (NIGHT[it.line.nightlife] ?? 25)) / 3;
  check('D88 late nights weighting', Math.abs(it.score - expected) < 1e-6, `${it.row.row_id} ${it.score} vs ${expected}`);
}
const late = stateFromAnswers({ vibe: 'party' });
check('D88 lively and late sets late nights only', late.lateNights === true && !Object.keys(late.compass).length, JSON.stringify(late.compass));
const owl = { ...fresh(), sort: 'score', ...stateFromAnswers({ vibe: 'party', food: 'highlight' }) };
const owlCard = personaFor(quiz(owl), owl);
check('D88 a night owl gets a lively line and the name', owlCard.best.line.nightlife === 'lively' && owlCard.name.endsWith('Night Owl'), `${owlCard.best.line.line_id} ${owlCard.name}`);

// D75: leaning grown-up (70 or more) counts that gap twice; below 70 it counts once.
for (const [want, weight] of [[80, 2], [70, 2], [60, 1]]) {
  for (const it of quiz({ compass: { adults: want, size: SIZE } })) {
    if (it.ax.adults == null || it.ax.size == null) continue;
    const expected = 100 - (gap('size', SIZE, it.ax.size) + weight * gap('adults', want, it.ax.adults)) / (1 + weight);
    check(`D75 Adults ${want} counts ${weight}x`, Math.abs(it.score - expected) < 1e-6, `${it.row.row_id} ${it.score} vs ${expected}`);
  }
}

// Answer mappings (D66, D70, D82, D83).
const s1 = stateFromAnswers({ adults_only: 'mostly', vibe: 'lively' });
check('D83 grown-up feel votes Adults 70', s1.compass.adults === 70, JSON.stringify(s1.compass));
check('D83 fun-not-wild votes nothing', s1.compass.action == null, JSON.stringify(s1.compass));
const s2 = stateFromAnswers({ wifi: 'free', style: 'smart' });
check('D70 rather-included Wi-Fi is a preference, not a filter', s2.wifiPref === true && s2.wifiFree === false);
check('D82 smart casual sets no style', s2.style == null);
// The style question only shows once setupQuestions has seen dress codes in the data (D82), so test its answer directly.
const styled = fresh();
QUESTIONS.find((q) => q.id === 'style').apply('dressy', styled);
check('D82 dress up sets the style', styled.style === 'dressy');
const access = fresh();
QUESTIONS.find((q) => q.id === 'access').apply('yes', access);
check('D85 accessible cabin is an answer to score', access.amen.includes('accessible_cabins'));

// D86: a cabin answer is the least that will do. A better cabin is never marked down for it, a lesser one always is.
const LADDER = ['interior', 'oceanview', 'balcony', 'junior_suite', 'perk_class', 'suite', 'top_suite'];
for (const [cabin, tooLow] of [['interior', []], ['oceanview', LADDER.slice(0, 1)], ['balcony', LADDER.slice(0, 2)], ['suite', LADDER.slice(0, 5)]]) {
  for (const it of quiz(stateFromAnswers({ cabin }))) {
    const missed = it.misses.some(([k]) => k === 'cabin');
    check(`D86 "${cabin}" marks down only lesser cabins`, missed === tooLow.includes(it.row.tier_type), `${it.row.row_id} ${missed}`);
  }
}
const plain = quiz(stateFromAnswers({ food: 'highlight' }));
const inside = quiz(stateFromAnswers({ food: 'highlight', cabin: 'interior' }));
check('D86 "Inside is fine" changes no score', plain.every((it, i) => it.row.row_id === inside[i].row.row_id && it.score === inside[i].score));

// D86: every part of the quiz ranking is seen, and cleared, together.
for (const part of [{ compass: { size: 10 } }, { style: 'dressy' }, { lateNights: true }, { wifiPref: true }]) {
  const s = { ...fresh(), ...part };
  check('D86 quiz ranking is noticed', ranksByQuiz(s), JSON.stringify(part));
  check('D86 clearing leaves no quiz ranking', !ranksByQuiz({ ...s, ...noQuizRanking() }), JSON.stringify(part));
}

// D86: "Browse" filters on budget, cabin and region only; a link carries the answers and ignores what it doesn't know.
const all = { who: 'family', cabin_size: '4', access: 'yes', vibe: 'party', style: 'dressy', regions: ['Alaska', 'Australia & Pacific'], food: 'highlight', cabin: 'balcony',
  drinks: 'alcohol', wifi: 'free', budget: '400', activities: ['pickleball'], kids: ['teen_club'], shares: ['RCL'] };
const browse = browseState(all);
const changed = Object.keys(browse).filter((k) => JSON.stringify(browse[k]) !== JSON.stringify(fresh()[k])).sort();
check('D86 Browse carries only budget, cabin, region and price inputs', changed.join() === 'drinks,maxPrice,regions,tickers,types,wifi', changed.join());
check('D86 Browse budget is a step on the Simple menu', browse.maxPrice === 400, String(browse.maxPrice));
const shown = { ...all };
if (!QUESTIONS.find((q) => q.id === 'style').show()) { delete shown.style; delete shown.access; }
const link = new URLSearchParams(paramsFromAnswers(all));
check('D86 a link brings back the same answers', JSON.stringify(answersFromParams(link)) === JSON.stringify(shown), link.toString());
check('D86 a link ignores unknown answers', JSON.stringify(answersFromParams(new URLSearchParams('who=martians&cabin=balcony&zzz=1&regions=Moon,Alaska'))) === '{"regions":["Alaska"],"cabin":"balcony"}');

// D91: a refit takes a ship halfway to new, so an old ship with a new refit never ties with a new ship.
for (const s of data.ships) {
  check('D91 a refit counts halfway', s.newest_year === (s.year_built + (s.last_refit ?? s.year_built)) / 2, `${s.ship_id} ${s.newest_year}`);
}

// D89: when nothing matches, every suggested fix brings back exactly the ships it promises.
const stuck = { ...fresh(), maxPrice: 200, types: ['top_suite'], regions: ['Alaska'] };
const fixes = relaxations(engine, stuck);
check('D89 an empty result', engine.compute(stuck).length === 0);
check('D89 offers a way out', fixes.length > 0);
for (const f of fixes) check('D89 a fix brings ships back', f.ships > 0 && f.ships === byShip(engine.compute({ ...stuck, ...f.patch })).length, f.label);

if (failures.length) {
  console.error(`${failures.length} quiz check(s) failed:\n${[...new Set(failures)].slice(0, 20).join('\n')}`);
  process.exit(1);
}
console.log(`quiz checks passed (${soft.length} cabins)`);
