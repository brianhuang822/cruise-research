// Scores the quiz against tests/travellers.json: does it pick a line that published guides recommend for that traveller?
// Run: node tests/score_travellers.mjs [-v]. tests/test_quiz.py runs it with --check, which fails below the floors.
import fs from 'fs';
import { createEngine } from '../docs/js/engine.js';
import { personaFor } from '../docs/js/views/persona.js';
import { answersFromParams, paramsFromAnswers, setupQuestions, stateFromAnswers } from '../docs/js/views/questions.js';

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const data = read('../docs/data.json');
const { sources, travellers, floors } = read('travellers.json');
const engine = createEngine(data);
setupQuestions(data);
const lineIds = new Set(data.lines.map((l) => l.line_id));

function score(t) {
  const params = new URLSearchParams(t.answers.replace(/ & /g, ' %26 '));
  const answers = answersFromParams(params);
  // A typo in the file would silently skip a question, so every answer has to survive the round trip.
  const kept = new Map(paramsFromAnswers(answers));
  for (const [k, v] of params) if (kept.get(k) !== v) throw new Error(`${t.id}: ${k}=${v} is not a current question or answer`);
  const expected = new Set(t.sources.flatMap((s) => sources[s].lines).filter((l) => !(t.except ?? []).includes(l)));
  for (const l of expected) if (!lineIds.has(l)) throw new Error(`${t.id}: unknown line ${l}`);
  const state = { ...stateFromAnswers(answers), sort: 'score' };
  const { best, rest } = personaFor(engine.compute(state, { soft: true }), state.compass);
  const picks = [best, ...rest].slice(0, 3);
  return { t, expected, picks, first: expected.has(best.line.line_id), top3: picks.some((p) => expected.has(p.line.line_id)), chance: expected.size / lineIds.size };
}

const results = travellers.map(score);
const pct = (rs, f) => Math.round((100 * rs.reduce((sum, r) => sum + Number(f(r)), 0)) / rs.length);
const groups = { open: results.filter((r) => !r.t.holdout), holdout: results.filter((r) => r.t.holdout) };
let failed = false;
for (const [name, rs] of Object.entries(groups)) {
  const got = { first: pct(rs, (r) => r.first), top3: pct(rs, (r) => r.top3) };
  console.log(`${name.padEnd(8)} ${rs.length} travellers: right line first ${got.first}%, in the top three ${got.top3}% (picking at random: ${pct(rs, (r) => r.chance)}% first)`);
  for (const k of ['first', 'top3']) if (floors?.[name]?.[k] > got[k]) { failed = true; console.error(`  below the floor for ${k}: ${got[k]}% < ${floors[name][k]}%`); }
}
if (process.argv.includes('-v')) {
  for (const r of results) {
    const mark = r.first ? 'ok  ' : r.top3 ? 'top3' : 'MISS';
    console.log(`${mark} ${r.t.holdout ? 'H' : ' '} ${r.t.id.padEnd(24)} ${r.picks.map((p) => `${p.line.line_id} ${p.fit}`).join(', ')}${r.first ? '' : `   expected: ${[...r.expected].join(', ')}`}`);
  }
}
if (failed && process.argv.includes('--check')) process.exit(1);
