// When nothing matches in Simple or Detailed: which single filter is in the way, as one-tap fixes (D89).
import { html } from '../dom.js';
import { fresh, store, TIER_TYPES } from '../state.js';
import { byShip } from './common.js';

const names = (keys, options) => keys.map((k) => options.find(([v]) => v === k)?.[1] ?? k).join(', ');

// Every filter in use, in words, with the change that lifts it.
function active(s) {
  const d = fresh();
  const off = (...keys) => Object.fromEntries(keys.map((k) => [k, d[k]]));
  return [
    [s.maxPrice != null, `the $${s.maxPrice}/night limit`, off('maxPrice')],
    [s.types.length, `cabin type (${names(s.types, TIER_TYPES)})`, off('types')],
    [s.regions.length, `region (${s.regions.join(', ')})`, off('regions')],
    [s.lines.length || s.segments.length, 'cruise line', off('lines', 'segments')],
    [s.guests > 2, `${s.guests} guests in one cabin`, off('guests')],
    [s.adults, 'adults only', off('adults')],
    [s.grat, 'tips included', off('grat')],
    [s.wifiFree, 'free Wi-Fi', off('wifiFree')],
    [s.dining !== 'any' || s.privRest, 'included dining', off('dining', 'privRest')],
    [s.minGt > 0, 'ship size', off('minGt')],
    [s.perks.length, 'cabin perks', off('perks')],
    [s.amen.length, 'ship amenities', off('amen')],
    [s.unknowns !== d.unknowns, 'hiding cabins with missing data', off('unknowns')],
  ].filter(([on]) => on).map(([, label, patch]) => ({ label, patch }));
}

// The filters whose removal alone brings ships back, most ships first.
export function relaxations(engine, state) {
  return active(state)
    .map((r) => ({ ...r, ships: byShip(engine.compute({ ...state, ...r.patch })).length }))
    .filter((r) => r.ships > 0)
    .sort((a, b) => b.ships - a.ships);
}

const everyFilterOff = (state) => Object.assign({}, ...active(state).map((r) => r.patch));

let fixes = [];
export function emptyHtml(engine, state) {
  const found = relaxations(engine, state).slice(0, 4);
  fixes = [...found.map((r) => r.patch), everyFilterOff(state)];
  return html`<div class="empty"><p>${found.length ? 'Nothing matches all of these together. Drop one:' : 'Nothing matches, and dropping one filter isn’t enough.'}</p>
    <div class="chips">${found.map((r, i) => html`<button type="button" class="chip" data-relax="${i}">Drop ${r.label} · ${r.ships} ship${r.ships === 1 ? '' : 's'}</button>`)}
      <button type="button" class="chip" data-relax="${found.length}">Clear all filters</button></div></div>`;
}

// One listener per results area; redraw puts the controls back in step with the filters.
export function bindEmpty(root, redraw) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-relax]');
    if (!b) return;
    store.set(fixes[Number(b.dataset.relax)]);
    redraw();
  });
}
