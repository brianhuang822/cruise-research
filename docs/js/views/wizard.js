// "Help me choose": one question at a time, then the results. What the answers mean is in questions.js.
import { $, html, mount } from '../dom.js';
import { ranksByQuiz, store, toggleIn } from '../state.js';
import { byShip, fareCheck, rankSummary, shipCards, sortSelect, tallyText } from './common.js';
import { bindMapTooltip, compassPanel, compassSliders, isSet } from './compass.js';
import { lineList, MAX_COMPARE } from './lines.js';
import { onPersonaClick, personaCard } from './persona.js';
import { answersFromParams, answerText, browseState, paramsFromAnswers, setupQuestions, stateFromAnswers, typeLabel, visible } from './questions.js';

let answers = {};
let step = 0;
// While one answer is being changed from the results (D86): the questions still to show and the answers to go back to.
let edit = null;

const questions = () => visible(answers);
const current = () => (edit ? questions().find((q) => q.id === edit.ids[0]) : questions()[step]);
export const onResults = () => !current();

function navButtons(q, index, total) {
  const answered = answers[q.id] != null;
  const next = edit ? 'Save' : index + 1 === total ? 'See my matches' : 'Next';
  return html`<div class="quiz-nav">
    ${edit ? html`<button type="button" class="link" id="q-cancel">Cancel</button>` : html`<button type="button" class="link" id="q-back" ${index === 0 ? html`disabled` : ''}>Back</button>`}
    <button type="button" class="link" id="q-skip">${edit ? 'Remove my answer' : 'Skip'}</button>
    ${q.multi || answered ? html`<button type="button" class="btn-primary" id="q-next">${next}</button>` : ''}
  </div>`;
}

function questionView(q, index, total) {
  const answer = answers[q.id];
  const picked = (v) => (q.multi ? (answer || []).includes(v) : answer === v);
  // A radio group is one tab stop: the picked option, or the first (arrow keys move between them).
  const stop = q.multi ? null : answer ?? q.options[0][0];
  const pct = Math.round((index / total) * 100);
  return html`<div class="quiz">
    ${edit ? '' : html`<div class="quiz-bar" role="progressbar" aria-label="Question ${index + 1} of ${total}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`}
    <h2 class="quiz-title" id="q-title" tabindex="-1">${q.title}</h2>
    ${q.help ? html`<p class="quiz-help">${q.help}</p>` : ''}
    <p class="quiz-kind">${q.multi ? 'Pick all that apply' : 'Pick one'}</p>
    <div class="quiz-options" role="${q.multi ? 'group' : 'radiogroup'}" aria-labelledby="q-title">
      ${q.options.map(([v, l, sub]) => html`<button type="button" class="quiz-option" data-v="${v}" role="${q.multi ? 'checkbox' : 'radio'}" tabindex="${q.multi || v === stop ? '0' : '-1'}" aria-checked="${String(picked(v))}"><span>${l}</span>${sub ? html`<small>${sub}</small>` : ''}</button>`)}
    </div>
    ${navButtons(q, index, total)}
  </div>`;
}

const TOP = 5;
const PER_LINE = 2;
let shown = TOP;

// In Best match, at most two ships of a line lead the list so it shows real alternatives (ships of a line share
// one estimated fare, so they tie); the rest follow in order (D68).
function spread(groups) {
  const count = {};
  const first = [];
  const later = [];
  for (const g of groups) {
    const id = g.it.line.line_id;
    count[id] = (count[id] || 0) + 1;
    (count[id] <= PER_LINE ? first : later).push(g);
  }
  return [...first, ...later];
}

const FIT_SUMMARY = 'Ranked by how closely each ship fits your answers. Nothing is hidden: a ship that misses an answer scores lower, and its card says why.';

function answersFold() {
  return html`<details class="fold" id="q-answers" ${open.answers ? html`open` : ''}>
    <summary>Your answers</summary>
    <dl class="answers">${questions().map((q) => html`<div><dt>${q.title}</dt><dd>${answerText(q, answers[q.id])}
      <button type="button" class="link" data-edit="${q.id}" aria-label="Change: ${q.title}">Change</button></dd></div>`)}</dl>
  </details>`;
}

function resultsView(items) {
  const s = store.state;
  const byFit = ranksByQuiz(s);
  const groups = byShip(items);
  const ships = s.sort === 'score' ? spread(groups) : groups;
  return html`<div class="quiz-results">
    ${personaCard(items, s.compass, typeLabel)}
    ${byFit ? lineList({ items, state: s, typeLabel, compare, open: openLines, all: allLines }) : ''}
    <div class="results-head">
      <h2 class="quiz-title">Your matches</h2>
      <p class="tally">${tallyText(ships.length, items.length)}</p>
    </div>
    <div class="rerank">
      <p class="rank-summary">${byFit ? FIT_SUMMARY : `${rankSummary(s.w, false)} Answer more questions, or set your compass below, to rank by fit.`}</p>
      ${sortSelect('q-sort', s.sort)}
    </div>
    ${fareCheck(items)}
    ${isSet(s.compass) && items.length ? compassPanel(ships, s.compass) : ''}
    ${shipCards(ships.slice(0, shown))}
    ${ships.length > shown ? html`<button type="button" class="btn-more" id="q-more">Show 5 more ships</button>` : ''}
    <div class="quiz-actions">
      <button type="button" class="btn-primary" id="q-browse">Browse and filter all ships</button>
      <button type="button" class="link" id="q-restart">Start over</button>
    </div>
    ${answersFold()}
    <details class="fold" id="q-finetune" ${open.weights ? html`open` : ''}>
      <summary>Adjust your compass</summary>
      <p class="hint">Your answers set these. Slide to fine-tune; "Any" means that one doesn't matter.</p>
      ${compassSliders(s.compass, 'rc')}
    </details>
  </div>`;
}

let lastItems = [];
const open = { answers: false, weights: false };
// "Every cruise line" (D76): lines ticked to compare, rows the visitor opened, and whether all lines are listed (D86).
let compare = [];
const openLines = new Set();
let allLines = false;

export function renderWizard(items) {
  lastItems = items;
  // Keep the folded panels as the user left them across re-renders.
  if ($('q-answers')) open.answers = $('q-answers').open;
  if ($('q-finetune')) open.weights = $('q-finetune').open;
  const rows = document.querySelectorAll('#mode-wizard details[data-line]');
  if (rows.length) {
    openLines.clear();
    for (const d of rows) if (d.open) openLines.add(d.dataset.line);
  }
  const q = current();
  mount($('mode-wizard'), q ? questionView(q, questions().indexOf(q), questions().length) : resultsView(items));
}

// Re-score with the current answers, then put the reader (and keyboard focus) at the top of what is now on screen.
function commit() {
  shown = TOP;
  store.replace({ ...stateFromAnswers(answers), sort: 'score' });
  $('mode-wizard').scrollIntoView({ block: 'start' });
  ($('q-title') ?? $('persona-line'))?.focus({ preventScroll: true });
}

// Leave the current question. Changing one answer goes straight back to the results, unless the new answer opens
// questions that weren't asked before (kids coming: how many share a cabin?), which come first.
function advance(seen) {
  if (edit) {
    edit.ids.shift();
    edit.ids.push(...questions().map((q) => q.id).filter((id) => !seen.has(id)));
    edit.ids = edit.ids.filter((id) => questions().some((q) => q.id === id));
    // Back to the results, however many questions the new answer added or removed.
    if (!edit.ids.length) { edit = null; step = questions().length; }
  } else step += 1;
  commit();
}

function answerWith(id, value) {
  const seen = new Set(questions().map((q) => q.id));
  if (value == null) delete answers[id];
  else answers[id] = value;
  advance(seen);
}

function onOption(q, opt) {
  if (q.multi) {
    answers[q.id] = toggleIn(answers[q.id] || [], opt.dataset.v, opt.getAttribute('aria-checked') !== 'true');
    renderWizard(lastItems);
  } else answerWith(q.id, opt.dataset.v);
}

function restart() {
  answers = {};
  step = 0;
  edit = null;
  compare = [];
  allLines = false;
  Object.assign(open, { answers: false, weights: false });
  openLines.clear();
  // Drop the old results first, or renderWizard would read their opened rows back in.
  mount($('mode-wizard'), html``);
  commit();
}

function startEdit(id) {
  edit = { ids: [id], before: structuredClone(answers) };
  commit();
}

function onClick(e, goTo) {
  if (onPersonaClick(e)) return;
  const q = current();
  const opt = e.target.closest('.quiz-option');
  if (opt && q) { onOption(q, opt); return; }
  const any = e.target.closest('[data-any]');
  if (any) { toggleAny(any); return; }
  if (e.target.dataset.edit) { startEdit(e.target.dataset.edit); return; }
  const actions = {
    'q-next': () => answerWith(q.id, answers[q.id] ?? []),
    'q-skip': () => answerWith(q.id, null),
    'q-back': () => { step = Math.max(0, step - 1); commit(); },
    'q-cancel': () => { answers = edit.before; edit = null; step = questions().length; commit(); },
    'q-restart': restart,
    'q-more': () => { shown += TOP; renderWizard(lastItems); },
    'q-all-lines': () => { allLines = !allLines; renderWizard(lastItems); },
    'q-browse': () => { store.saved.browse = browseState(answers); goTo('simple'); },
  };
  actions[e.target.id]?.();
}

function onChange(e) {
  if (e.target.id === 'q-sort') store.set({ sort: e.target.value });
  const { cmp, axis } = e.target.dataset;
  if (cmp) {
    compare = e.target.checked ? [...compare, cmp].slice(-MAX_COMPARE) : compare.filter((x) => x !== cmp);
    renderWizard(lastItems);
  }
  // Results page: commit a compass slider on release and re-rank.
  if (axis) store.set({ compass: { ...store.state.compass, [axis]: Number(e.target.value) }, sort: 'score' });
}

// Arrow keys move between the options of a pick-one question. They don't pick, because picking moves to the next question.
const ARROWS = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
function onKey(e) {
  const group = ARROWS[e.key] && e.target.closest('[role="radiogroup"]');
  if (!group) return;
  e.preventDefault();
  const list = [...group.querySelectorAll('[role="radio"]')];
  const next = list[(list.indexOf(e.target) + ARROWS[e.key] + list.length) % list.length];
  for (const o of list) o.tabIndex = o === next ? 0 : -1;
  next.focus();
}

// The quiz's part of a link (D86): the answers, where the visitor is, and a compass or sort they changed on the results.
function linkParams(state) {
  const params = paramsFromAnswers(answers);
  if (!onResults()) return params.length || step ? [...params, ['at', (edit ? questions()[0] : current()).id]] : [];
  const compass = (c) => Object.entries(c).map(([k, v]) => `${k}.${v}`).join(',');
  const own = compass(state.compass);
  return [...params, ['at', 'result'], ...(own === compass(stateFromAnswers(answers).compass) ? [] : [['compass', own]]), ...(state.sort === 'score' ? [] : [['sort', state.sort]])];
}

// Open a link: the same answers, on the same question or on the result.
function restore() {
  const params = new URLSearchParams(location.search);
  if (!params.has('at')) return;
  answers = answersFromParams(params);
  const at = questions().findIndex((q) => q.id === params.get('at'));
  step = params.get('at') === 'result' ? questions().length : Math.max(0, at);
  const { compass, sort } = store.state;
  store.state = { ...stateFromAnswers(answers), sort, ...(params.has('compass') ? { compass } : {}) };
}

export function initWizard(goTo, data) {
  setupQuestions(data);
  store.quizParams = linkParams;
  if (store.mode === 'wizard') restore();
  const root = $('mode-wizard');
  root.onclick = (e) => onClick(e, goTo);
  root.onchange = onChange;
  root.onkeydown = onKey;
  // While dragging, a moved slider is no longer "Any".
  root.oninput = (e) => {
    if (e.target.dataset.axis) e.target.parentElement.querySelector('[data-any]').setAttribute('aria-pressed', 'false');
  };
  bindMapTooltip(root);
}

// "Any" on: drop that axis. "Any" off: use the slider's current value.
function toggleAny(btn) {
  const k = btn.dataset.any;
  const nowAny = btn.getAttribute('aria-pressed') !== 'true';
  const out = { ...store.state.compass };
  if (nowAny) delete out[k];
  else out[k] = Number(btn.parentElement.querySelector('[data-axis]').value);
  store.set({ compass: out, sort: 'score' });
}
