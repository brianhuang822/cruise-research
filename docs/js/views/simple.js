// Simple mode: the most-used filters in one bar, results as cards.
import { $, html, mount } from '../dom.js';
import { fresh, noQuizRanking, ranksByQuiz, store, toggleIn } from '../state.js';
import { applyPreset, byShip, fareCheck, fareState, presetChips, regionOptions, shipCards, sortSelect, tallyText } from './common.js';
import { bindEmpty, emptyHtml } from './empty.js';

const PAGE = 12;
let shown = PAGE;
let engine;

export const CABIN_GROUPS = [
  ['inside', 'Inside', ['interior']],
  ['window', 'Ocean view', ['oceanview']],
  ['balcony', 'Balcony', ['balcony', 'junior_suite', 'perk_class']],
  ['suite', 'Suite', ['suite', 'top_suite']],
];
// Same steps as the quiz's budget question, so "Browse" shows the answer here (D86).
const BUDGETS = [['', 'Any budget'], ['200', 'Up to $200/night'], ['400', 'Up to $400/night'], ['800', 'Up to $800/night']];
const CALM_GT = 120000;
// A menu always shows the value in use, even one that only Detailed or a link can set, so no limit is ever hidden (D86).
const withCurrent = (options, value, label) => (value === '' || options.some(([v]) => v === String(value)) ? options : [...options, [String(value), label]]);

const groupOn = (types, g) => g[2].every((t) => types.includes(t));
const hasFares = () => fareState(engine.data) !== 'none';

// Filters set in Detailed mode that this bar can't show.
function hiddenFilters(s) {
  const grouped = CABIN_GROUPS.filter((g) => groupOn(s.types, g)).flatMap((g) => g[2]);
  const strayTypes = s.types.filter((t) => !grouped.includes(t)).length;
  return (
    // A line or segment list is one filter however many it names.
    Math.sign(s.segments.length) + Math.sign(s.lines.length) + s.perks.length + s.amen.length + s.nice.length + strayTypes +
    [s.privRest, s.minGt > 0 && s.minGt !== CALM_GT, s.unknowns === 'exclude', s.dining === 'some_specialty'].filter(Boolean).length
  );
}

function controls() {
  const s = store.state;
  // Each menu's options name themselves ("2 guests", "Any dining"), so there is no visible label.
  const sel = (id, options, value, label) => html`<select class="pick" id="${id}" aria-label="${label}">
    ${options.map(([v, l]) => html`<option value="${v}" ${String(value) === v ? html`selected` : ''}>${l}</option>`)}</select>`;
  const toggle = (id, label, on) => html`<label class="toggle"><input type="checkbox" id="${id}" ${on ? html`checked` : ''}><span>${label}</span></label>`;
  const tickers = [...new Set(engine.data.shareholder_benefits.map((b) => b.ticker))].sort();
  const priced = hasFares();
  return html`<div class="simple-bar">
    <div class="simple-row">
      <div class="chips" id="s-cabins" role="group" aria-label="Cabin type">
        ${CABIN_GROUPS.map((g) => html`<button type="button" class="chip" data-g="${g[0]}" aria-pressed="${String(groupOn(s.types, g))}">${g[1]}</button>`)}
      </div>
      ${sel('s-guests', [['2', '2 guests'], ['3', '3 guests'], ['4', '4 guests'], ['5', '5 guests'], ['6', '6+ guests']], s.guests, 'Guests')}
      ${priced ? sel('s-budget', withCurrent(BUDGETS, s.maxPrice ?? '', `Up to $${s.maxPrice}/night`), s.maxPrice ?? '', 'Budget per night') : ''}
    </div>
    <div class="toggles">
      ${toggle('s-adults', 'Adults only', s.adults)}
      ${toggle('s-grat', 'Tips included', s.grat)}
      ${toggle('s-wififree', 'Free Wi-Fi', s.wifiFree)}
    </div>
    <details class="more-options" id="s-more-options" ${s.regions.length || s.dining !== 'any' || s.minGt === CALM_GT ? html`open` : ''}>
      <summary>More options</summary>
      <div class="more-body">
      <div class="simple-row">
        ${sel('s-nights', [['4', '3–5 nights'], ['6', '6 nights'], ['7', '7 nights'], ['10', '10 nights'], ['14', '14+ nights']], s.nights, 'Trip length')}
        ${sel('s-dining', [['any', 'Any dining'], ['all', 'Specialty dining included']], s.dining, 'Included dining')}
        ${sel('s-ticker', [['', 'No cruise shares'], ...tickers.map((t) => [t, `I own ${t} shares`])], s.tickers[0] ?? '', 'Shareholder of')}
        ${sel('s-region', withCurrent([['', 'Any region'], ...regionOptions(engine.data)], s.regions.join(','), s.regions.join(' or ')), s.regions.join(','), 'Region')}
      </div>
      <div class="toggles">
        ${toggle('s-drinks', 'Add a drinks package', s.drinks === 'alcohol')}
        ${toggle('s-calm', 'Less motion (120k+ GT)', s.minGt === CALM_GT)}
      </div>
      <div class="chips" id="s-presets">${presetChips(s.w, priced)}</div>
      </div>
    </details>
  </div>`;
}

function bind() {
  const root = $('mode-simple');
  root.onchange = (e) => {
    const t = e.target;
    const actions = {
      's-nights': () => store.set({ nights: Number(t.value) }),
      's-guests': () => store.set({ guests: Number(t.value) }),
      's-budget': () => store.set({ maxPrice: t.value ? Number(t.value) : null }),
      's-dining': () => store.set({ dining: t.value }),
      's-ticker': () => store.set({ tickers: t.value ? [t.value] : [] }),
      's-region': () => store.set({ regions: t.value.split(',').filter(Boolean) }),
      's-grat': () => store.set({ grat: t.checked }),
      's-wififree': () => store.set({ wifiFree: t.checked }),
      's-adults': () => store.set({ adults: t.checked }),
      's-drinks': () => store.set({ drinks: t.checked ? 'alcohol' : 'none' }),
      's-calm': () => store.set({ minGt: t.checked ? CALM_GT : 0 }),
      's-sort': () => store.set({ sort: t.value }),
    };
    if (actions[t.id]) {
      shown = PAGE;
      actions[t.id]();
    }
  };
  root.onclick = (e) => {
    const preset = e.target.closest('[data-preset]');
    if (preset) {
      shown = PAGE;
      store.set({ w: applyPreset(store.state.w, preset.dataset.preset), sort: 'score', ...noQuizRanking() });
      mount($('s-presets'), presetChips(store.state.w, hasFares()));
      return;
    }
    const chip = e.target.closest('[data-g]');
    if (chip) {
      const g = CABIN_GROUPS.find(([k]) => k === chip.dataset.g);
      const on = !groupOn(store.state.types, g);
      const types = g[2].reduce((acc, t) => toggleIn(acc, t, on), store.state.types);
      chip.setAttribute('aria-pressed', String(on));
      shown = PAGE;
      store.set({ types });
    }
    if (e.target.id === 's-clear-hidden') {
      const s = store.state;
      const d = fresh();
      const grouped = CABIN_GROUPS.filter((gr) => groupOn(s.types, gr)).flatMap((gr) => gr[2]);
      store.set({ segments: d.segments, lines: d.lines, perks: d.perks, amen: d.amen, nice: d.nice, privRest: false, unknowns: 'include',
        types: s.types.filter((t) => grouped.includes(t)), minGt: s.minGt === CALM_GT ? CALM_GT : 0 });
      onSimpleShow();
    }
    if (e.target.id === 's-more') { shown += PAGE; renderSimple(lastItems); }
    if (e.target.id === 's-clear-compass') store.set(noQuizRanking());
  };
}

let lastItems = [];

export function renderSimple(items) {
  lastItems = items;
  const s = store.state;
  const hidden = hiddenFilters(s);
  const ships = byShip(items);
  mount($('s-results'), html`
    <div class="results-head">
      <p class="tally">${tallyText(ships.length, items.length)}</p>
      ${sortSelect('s-sort', s.sort)}
    </div>
    ${fareCheck(items)}
    ${ranksByQuiz(s) ? html`<p class="notice">Best match uses your answers from Help me choose. <button type="button" class="link" id="s-clear-compass">Clear</button></p>` : ''}
    ${hidden ? html`<p class="notice">+${hidden} more setting${hidden === 1 ? '' : 's'} from other modes. <button type="button" class="link" id="s-clear-hidden">Clear</button></p>` : ''}
    ${items.length
      ? html`${shipCards(ships.slice(0, shown))}
        ${ships.length > shown ? html`<button type="button" class="btn-more" id="s-more">Show ${Math.min(PAGE, ships.length - shown)} more ships</button>` : ''}`
      : emptyHtml(engine, s)}`);
}

export function onSimpleShow() {
  shown = PAGE;
  mount($('s-controls'), controls());
}

export function initSimple(eng) {
  engine = eng;
  bind();
  bindEmpty($('s-results'), onSimpleShow);
}
