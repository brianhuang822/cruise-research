// Rendering pieces shared by all modes. Everything goes through html``, which escapes values.
import { AXES } from '../axes.js';
import { html } from '../dom.js';
import { AMENITIES, METRICS, PERKS, ranksByQuiz, store, TIER_TYPES } from '../state.js';

export const fmt$ = (v) => (v == null ? '—' : '$' + Math.round(v).toLocaleString('en-US'));
export const fmt$2 = (v) => (v == null ? '—' : '$' + v.toFixed(2));
export const fmtN = (v) => (v == null ? '—' : Number(v).toLocaleString('en-US'));
export const typeLabel = (t) => (TIER_TYPES.find(([k]) => k === t) || [t, t])[1];
const unknown = (text = 'unknown') => html`<span class="unk">${text}</span>`;
const enumText = (v) => (v == null ? unknown() : String(v).replace(/_/g, ' '));

export function perkChips(row, ship) {
  const chips = [
    [row.gratuity_pppd === 0, 'Tips incl.'],
    [row.drinks_included === 'alcohol', 'Drinks incl.'],
    [row.drinks_included === 'soft', 'Soft drinks incl.'],
    [row.drinks_included === 'meals', 'Wine with meals incl.'],
    [row.wifi_included, 'Wi-Fi incl.'],
    [row.included_dining === 'all', 'All dining incl.'],
    [row.included_dining === 'some_specialty', 'Some specialty incl.'],
    [row.private_restaurant, 'Private restaurant'],
    [row.laundry_perk === 'unlimited', 'Laundry unlimited'],
    [row.laundry_perk === 'limited' || row.laundry_perk === 'pressing', `Laundry ${row.laundry_perk}`],
    [row.butler, 'Butler'],
    [row.private_lounge, 'Lounge'],
    [row.private_sundeck_pool, 'Sundeck'],
    [row.thermal_suite_included, 'Thermal suite'],
    [ship.pickleball, 'Pickleball'],
    [ship.water_slides, 'Water slides'],
  ];
  return chips.filter(([on]) => on === true).map(([, label]) => label);
}

export const QUICK_SORTS = [['score', 'Best match'], ['price', 'Lowest price'], ['gt', 'Biggest ship'], ['newness', 'Newest or refitted'], ['sqft', 'Biggest cabin']];
// One-tap weight presets (D28, D46). A preset sets every weight; the active one is read back from the weights,
// so links and the sliders stay the source of truth. "Spa & wellness" and "Active" wait on amenity coverage (M3).
const BASE_METRICS = METRICS.filter(([k]) => k !== 'nice');
const DEFAULT_W = Object.fromEntries(BASE_METRICS.map(([k, , d]) => [k, d]));
export const PRESETS = [
  ['value', 'Value', { price: 5, gt: 0, newness: 0, space: 0, sqft: 2, dining: 0, cdc: 1 }],
  ['foodie', 'Foodie', { price: 2, gt: 0, newness: 0, space: 0, sqft: 0, dining: 5, cdc: 2 }],
  ['smooth', 'Smooth seas', { price: 2, gt: 5, newness: 0, space: 1, sqft: 0, dining: 0, cdc: 0 }],
];
const presetWeights = (k) => PRESETS.find(([id]) => id === k)[2];
export const activePreset = (w) => PRESETS.find(([, , pw]) => BASE_METRICS.every(([k]) => w[k] === pw[k]))?.[0] ?? null;
// Tapping the active preset again goes back to the default weights. Presets leave the nice-to-have weight alone.
export const applyPreset = (w, k) => ({ ...w, ...(activePreset(w) === k ? DEFAULT_W : presetWeights(k)) });

// "Value" ranks mostly on price, so it is hidden until fares are loaded.
export function presetChips(w, priced) {
  const on = activePreset(w);
  return html`<span class="rank-label">Rank for</span>
    ${PRESETS.filter(([k]) => priced || k !== 'value').map(([k, l]) => html`<button type="button" class="chip" data-preset="${k}" aria-pressed="${String(on === k)}">${l}</button>`)}`;
}

export function sortSelect(id, current) {
  const options = QUICK_SORTS.some(([v]) => v === current) ? QUICK_SORTS : [...QUICK_SORTS, [current, 'Custom (from Detailed)']];
  return html`<label class="sortbox" for="${id}">Sort
    <select id="${id}">${options.map(([v, l]) => html`<option value="${v}" ${current === v ? html`selected` : ''}>${l}</option>`)}</select></label>`;
}

// Weight sliders, shared by every mode. app.js commits a change on release (the 'change' event).
// The nice-to-have slider only appears once something is marked Nice.
export function weightSliders(w, prefix, showNice = false) {
  return html`<div class="weights-grid">${METRICS.filter(([k]) => showNice || k !== 'nice').map(([k, label]) => html`<label for="${prefix}-w-${k}"><span>${label}</span>
    <output id="${prefix}-wo-${k}">${w[k]}</output>
    <input type="range" id="${prefix}-w-${k}" data-weight="${k}" min="0" max="5" step="1" value="${w[k]}"></label>`)}</div>`;
}

const SHORT = { price: 'price', gt: 'ship size', newness: 'newness', space: 'space per guest', sqft: 'cabin size', dining: 'restaurants', cdc: 'cleanliness', nice: 'nice-to-haves' };
export function rankSummary(w, hasNice = false) {
  const on = METRICS.filter(([k]) => w[k] > 0 && (k !== 'nice' || hasNice)).sort((a, b) => w[b[0]] - w[a[0]]);
  return on.length ? `Ranked by ${on.map(([k]) => `${SHORT[k]} ×${w[k]}`).join(', ')}.` : 'No ranking weights set; results are in default order.';
}

export const chipList = (labels) => html`<div class="perks">${labels.map((p) => html`<span class="perk">${p}</span>`)}</div>`;

// Why a price carries "~": an estimated fare (D57), a typical drinks or Wi-Fi price (D64), or both.
function estTitle(p) {
  const extras = p.extras_est?.length ? `a typical ${p.extras_est.join(' and ').replace('wifi', 'Wi-Fi')} price (this line doesn't publish one)` : '';
  if (p.estimated) return `Estimated typical fare for this line and cabin type, plus your extras${extras ? `, including ${extras}` : ''}`;
  return `Includes ${extras}`;
}

export function priceCell(p) {
  if (p.all_in != null) {
    const guess = p.estimated || p.extras_est?.length > 0;
    const how = `${guess ? 'estimate · ' : ''}${p.method !== 'a_la_carte' ? 'via bundle' : 'fare + extras'}${p.obc ? ' − credit' : ''}`;
    return html`<span class="price">${guess ? html`<abbr class="est" title="${estTitle(p)}">~</abbr>` : ''}${fmt$(p.all_in)}</span><small>${how}</small>`;
  }
  if (p.extras != null) return html`<span class="pending">Fare pending</span><small>${p.extras ? `+${fmt$(p.extras)}/night extras` : 'No extras to add'}</small>`;
  const names = [...new Set(p.missing.filter((m) => m !== 'fare').map((m) => MISSING_LABELS[m] ?? m.replace(/_/g, ' ')))];
  const gaps = names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : (names[0] ?? '');
  const head = p.missing.includes('fare') ? 'Fare pending' : 'Price unknown';
  return html`<span class="pending unk">${head}</span>${gaps ? html`<small>${gaps[0].toUpperCase() + gaps.slice(1)} cost unknown</small>` : ''}`;
}

// Plain names for the pricing inputs priceCell can report as missing.
const MISSING_LABELS = {
  gratuity: 'tips', drinks_included: 'drinks', drink_pkg_pppd: 'drinks', soft_pkg_pppd: 'drinks',
  wifi_included: 'Wi-Fi', wifi_pppd: 'Wi-Fi', specialty_meals_included: 'dinners', specialty_meal_price: 'dinners',
};

const PART_LABELS = { gratuity: 'Gratuities', drinks: 'Drinks', wifi: 'Wi-Fi', specialty: 'Specialty dinners', fees: 'Required fees (e.g. fuel supplement)', bundle: 'Bundle' };

function priceBlock(it, data) {
  const { row, priced: p } = it;
  const bundle = data.bundles.find((b) => b.bundle_id === p.method);
  const parts = Object.entries(p.parts).filter(([, v]) => v > 0);
  // An estimate isn't good to the cent, so it is shown like the card: rounded, with "~".
  const rough = (v, guess) => (guess ? `~${fmt$(v)}` : fmt$2(v));
  const guessed = p.estimated || p.extras_est?.length > 0;
  return html`<div>
    <h3>Price per person per night</h3>
    <dl>
      <dt>${p.estimated ? 'Estimated fare' : 'Median fare'}</dt><dd>${p.fare == null ? unknown('pending') : rough(p.fare, p.estimated)}</dd>
      ${parts.map(([k, v]) => html`<dt>${PART_LABELS[k] || k}${p.extras_est?.includes(k) ? ' (typical price)' : ''}</dt><dd>${rough(v, p.extras_est?.includes(k))}</dd>`)}
      ${parts.length === 1 ? '' : html`<dt>Extras subtotal</dt><dd>${p.extras == null ? unknown() : rough(p.extras, p.extras_est?.length > 0)}</dd>`}
      ${p.obc ? html`<dt>Shareholder credit</dt><dd>−${fmt$2(p.obc)}</dd>` : ''}
      <span class="sep"></span>
      <dt>All-in</dt><dd class="total">${p.all_in == null ? '—' : rough(p.all_in, guessed)}</dd>
    </dl>
    ${bundle ? html`<p class="hint">Cheapest option for your extras is ${bundle.name}.</p>` : ''}
    ${p.obc_note ? html`<p class="hint">${p.obc_note}</p>` : ''}
    ${p.obc_status === 'unknown' ? html`<p class="hint">We couldn't confirm the shareholder credit for this line.</p>` : ''}
    ${row.fare_as_of ? html`<p class="hint">Fare: median of ${row.fare_n_sailings} sailings, ${row.fare_source}, as of ${row.fare_as_of}.</p>` : ''}
    ${p.estimated ? estimateNote(row, data) : ''}
    ${p.extras_est?.length ? html`<p class="hint">This line doesn't publish a ${p.extras_est.join(' or ').replace('wifi', 'Wi-Fi')} package price, so we use the typical price across lines that do. Check the line's own price before you book.</p>` : ''}
  </div>`;
}

// Where an estimated fare came from (D57). Estimates are per line and cabin type, not per ship or sailing.
function estimateNote(row, data) {
  const e = data.fare_estimates?.lines.find((x) => x.line_id === row.line_id);
  if (!e) return '';
  const urls = e.sources.map((id) => data.sources[id]).filter(Boolean);
  return html`<p class="hint">Estimated fare: a typical price for this line and cabin type, not this ship or a specific sailing.
    Based on: ${e.samples}. ${e.notes || ''}
    ${urls.map((u, i) => html`<a href="${u}" target="_blank" rel="noopener">source ${i + 1}</a> `)}
    For real fares on actual sailings, <a href="${CRUISEPLUM}" target="_blank" rel="noopener">search CruisePlum →</a></p>`;
}

// Prices are estimates for comparing lines (D57); real fares for given dates are one search away (D84).
export const CRUISEPLUM = 'https://www.cruiseplum.com/search';
export const fareCheck = (items) => (items.some((it) => it.priced.estimated)
  ? html`<p class="notice fare-check">Prices are estimates to compare lines, not quotes. For real fares on your dates, search <a href="${CRUISEPLUM}" target="_blank" rel="noopener">CruisePlum →</a></p>`
  : '');

// Fares on the site: real medians, estimates, or none yet.
export const fareState = (data) =>
  data.rows.some((r) => r.fare_pppn_median != null) ? 'real' : data.rows.some((r) => r.fare_est_pppn != null) ? 'estimate' : 'none';

// The data's own words, spelled out for the details panel.
const WORDS = {
  drinks: { none: 'Not included', soft: 'Soft drinks', meals: 'Wine and beer with lunch and dinner', alcohol: 'Alcohol and soft drinks' },
  dining: { main_only: 'Buffet and main dining room', some_specialty: 'Some specialty restaurants', all: 'Every restaurant' },
  laundry: { none: 'Not included', limited: 'Some included', pressing: 'Pressing only', unlimited: 'Unlimited' },
  selfLaundry: { none: 'No', paid: 'Yes, paid', free: 'Yes, free' },
  thermal: { none: 'None', paid: 'Extra charge', included: 'Included' },
};
const words = (kind, v) => (v == null ? unknown() : WORDS[kind][v] ?? enumText(v));

// Yes/no facts as up to three lines (has, doesn't have, no data) instead of a row each (D89).
function yesNoRows(facts, yesLabel, noLabel) {
  const pick = (test) => facts.filter(([v]) => test(v)).map(([, label], i) => (i ? label : label[0].toUpperCase() + label.slice(1))).join(', ');
  const rows = [[yesLabel, pick((v) => v === true)], [noLabel, pick((v) => v === false)], ['No data', pick((v) => v == null)]];
  return rows.filter(([, text]) => text).map(([label, text]) => html`<dt class="full">${label}</dt><dd class="full">${label === 'No data' ? unknown(text) : text}</dd>`);
}

function tierBlock(row) {
  const meals = row.specialty_meals_included === 'unlimited' ? 'Unlimited' : row.specialty_meals_included;
  const grat = row.gratuity_pppd == null ? unknown() : row.gratuity_pppd === 0 ? 'Included' : `${fmt$2(row.gratuity_pppd)}/day`;
  const perks = [
    [row.private_restaurant, 'private restaurant'], [row.butler, 'butler'], [row.concierge, 'concierge'], [row.private_lounge, 'private lounge'],
    [row.private_sundeck_pool, 'private sundeck'], [row.priority_boarding, 'priority boarding'], [row.thermal_suite_included, 'thermal suite'],
  ];
  return html`<div>
    <h3>Included with this cabin</h3>
    <dl>
      <dt>Line's name</dt><dd class="words">${row.name}</dd>
      <dt>Gratuities</dt><dd>${grat}</dd>
      <dt>Drinks</dt><dd class="words">${words('drinks', row.drinks_included)}</dd>
      <dt>Wi-Fi</dt><dd class="words">${row.wifi_included == null ? unknown() : row.wifi_included ? 'Included' : 'Not included'}</dd>
      <dt>Dining</dt><dd class="words">${words('dining', row.included_dining)}</dd>
      <dt>Specialty dinners</dt><dd class="words">${meals == null ? unknown() : meals === 0 ? 'None included' : meals}</dd>
      <dt>Laundry</dt><dd class="words">${words('laundry', row.laundry_perk)}</dd>
      <dt>Sleeps up to</dt><dd>${row.max_guests ?? unknown()}</dd>
      ${yesNoRows(perks, 'Also included', 'Not included')}
    </dl>
  </div>`;
}

// CDC inspections: 86 or higher of 100 passes. Ships are only inspected when they call at US ports.
const CDC_PASS = 86;

function shipBlock(ship, line) {
  const cdc = ship.cdc_score == null ? unknown('no recent US inspection') : `${ship.cdc_score}/100${ship.cdc_score < CDC_PASS ? ', failed' : ''} (${ship.cdc_date})`;
  const amenities = [
    [ship.pickleball, 'pickleball'], [ship.sports_court, 'sports court'], [ship.running_track, 'running track'], [ship.mini_golf, 'mini golf'],
    [ship.water_slides, 'water slides'], [ship.splash_area, 'splash area'], [ship.kids_club, 'kids club'], [ship.teen_club, 'teen club'],
    [ship.adults_only_pool, 'adults-only pool'], [ship.covered_pool, 'covered pool'], [ship.promenade_deck, 'promenade deck'],
  ];
  return html`<div>
    <h3>Ship · ${ship.class_name || ''}</h3>
    <dl>
      <dt>Gross tonnage</dt><dd>${fmtN(ship.gt)}</dd>
      <dt>Guests, two per cabin</dt><dd>${fmtN(ship.pax_double)}</dd>
      <dt>Space per guest (GT ÷ guests)</dt><dd>${ship.space_ratio}</dd>
      <dt>Built</dt><dd>${ship.year_built}</dd>
      ${ship.last_refit ? html`<dt>Last major refit</dt><dd>${ship.last_refit}</dd>` : ''}
      <dt>Pools</dt><dd>${ship.pools ?? unknown()}</dd>
      <dt>Specialty restaurants</dt><dd>${ship.specialty_restaurants ?? unknown()}</dd>
      <dt>Thermal suite</dt><dd class="words">${words('thermal', ship.thermal_suite)}</dd>
      <dt>Self-service laundry</dt><dd class="words">${words('selfLaundry', ship.self_laundry)}</dd>
      <dt>Wheelchair-accessible cabins</dt><dd>${ship.accessible_cabins ?? unknown()}</dd>
      <dt>CDC cleanliness score</dt><dd class="words">${cdc}</dd>
      ${yesNoRows(amenities, 'On board', 'Not on board')}
      <dt class="full">Sails${ship.deployment_basis === 'curated' ? ' (approx.)' : ''}</dt><dd class="full">${ship.regions ? ship.regions.join(', ') : unknown()}</dd>
      ${ship.homeports ? html`<dt class="full">US home ports</dt><dd class="full">${ship.homeports.join(', ')}</dd>` : ''}
    </dl>
    <p class="sailings"><a href="${ship.official_url}" target="_blank" rel="noopener">See sailings on ${line.name} →</a>
      <a href="${CRUISEPLUM}" target="_blank" rel="noopener">Compare sailing prices on CruisePlum →</a></p>
  </div>`;
}

// What each evening-style answer and each dress code (0-3) reads like.
const DRESS = ['no dress code', 'smart casual every night', 'one or two dress-up nights a week', 'formal and gala nights'];
export const dressText = (line) => DRESS[line.formality] ?? 'no data';
const NIGHTS = { lively: 'lively, open late', mixed: 'some late nights', quiet: 'quiet evenings' };
export const nightText = (line) => NIGHTS[line.nightlife] ?? 'no data';
export const wifiText = (row) => (row.wifi_included === true ? 'included' : row.wifi_included === false ? 'not included' : 'no data');

// When the quiz ranks (D59), the breakdown compares the visitor with this cabin on everything that counts toward the fit.
function fitBreakdown(it, { compass, style, lateNights, wifiPref }) {
  const set = AXES.filter(([k]) => compass[k] != null);
  return html`<h3>Fit with your answers ${it.fit ?? '—'}</h3>
    <dl>${style ? html`<dt>Evening dress</dt><dd>you ${style === 'dressy' ? 'dress up' : 'no dress code'} · this line ${dressText(it.line)}</dd>` : ''}
      ${lateNights ? html`<dt>Nightlife</dt><dd>you lively and late · this line ${nightText(it.line)}</dd>` : ''}
      ${wifiPref ? html`<dt>Wi-Fi in the fare</dt><dd>you prefer it · ${wifiText(it.row)}</dd>` : ''}
      ${set.map(([k, left, right]) => html`<dt>${left} ↔ ${right}</dt><dd>you ${compass[k]} · this ${it.ax[k] ?? unknown('no data, not counted as a match')}</dd>`)}</dl>`;
}

function aboutBlock(it, engine, state) {
  const { row, ship, line } = it;
  const tier = engine.TIERS[row.tier_id];
  const weights = state.w;
  const byFit = ranksByQuiz(state);
  const scored = byFit ? [] : METRICS.filter(([k]) => weights[k] > 0 && (k !== 'nice' || state.nice.length));
  const urls = [...new Set([...row.sources, ...ship.sources, ...line.sources])].map((id) => engine.data.sources[id]).filter(Boolean).sort();
  return html`<div>
    ${byFit ? fitBreakdown(it, state) : ''}
    ${scored.length ? html`<h3>Score breakdown (${it.used} of ${it.of} measures)</h3>
      <dl>${scored.map(([k, label]) => html`<dt>${label}</dt><dd>${it.parts[k] == null ? unknown('no data') : `beats ${Math.round(it.parts[k])}%`}</dd>`)}</dl>` : ''}
    ${tier?.guest_note ? html`<h3 class="gap">Good to know</h3><p>${tier.guest_note}</p>` : ''}
    ${row.overridden.length ? html`<p class="hint">Different on this ship: ${row.overridden.join(', ').replace(/_/g, ' ')}.</p>` : ''}
    <details class="sources-fold"><summary>Sources (${urls.length}) · checked ${row.last_verified}</summary>
      <ul class="sources">${urls.map((u) => html`<li><a href="${u}" target="_blank" rel="noopener">${u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 80)}</a></li>`)}</ul>
    </details>
  </div>`;
}

// withShip is false for the extra cabins listed inside a ship's card, which already shows the ship once.
export function detailHtml(it, engine, state, withShip = true) {
  return html`<div class="detail">${priceBlock(it, engine.data)}${tierBlock(it.row)}${withShip ? shipBlock(it.ship, it.line) : ''}${aboutBlock(it, engine, state)}</div>`;
}

// One card per ship (D48). Items arrive sorted, so the first cabin seen for a ship is its best match.
export const tallyText = (ships, cabins) =>
  ships === cabins ? `${ships.toLocaleString('en-US')} ships` : `${ships.toLocaleString('en-US')} ships · ${cabins.toLocaleString('en-US')} cabins`;

// Cards for a list of ship groups, with a divider where ships that pass only on unknown data begin (D52).
// When unconfirmed ships all follow the confirmed ones (every sort but Best match, D52), one divider marks the
// change; in Best match they can mix (D65), so each unconfirmed card carries its own note instead.
export function shipCards(groups) {
  const cut = groups.findIndex((g) => g.it.partial);
  const split = cut > 0 && groups.slice(cut).every((g) => g.it.partial);
  const card = (g, i) => html`${split && i === cut ? html`<p class="cards-divider">These may also fit, but we can't confirm everything you picked (for example the region or an amenity).</p>` : ''}${cardHtml(g, !split)}`;
  return html`<div class="cards">${groups.map(card)}</div>`;
}

export function byShip(items) {
  const groups = new Map();
  for (const it of items) {
    const g = groups.get(it.ship.ship_id);
    if (g) g.more += 1;
    else groups.set(it.ship.ship_id, { it, more: 0 });
  }
  return [...groups.values()];
}

const factsLine = (it) => [
  it.score == null ? null : `Match ${Math.round(it.score)}`,
  `${(it.ship.gt / 1000).toFixed(0)}k GT`,
  `Built ${it.ship.year_built}${it.ship.last_refit ? `, refit ${it.ship.last_refit}` : ''}`,
  it.row.sqft_min == null ? null : `${it.row.sqft_min}+ sq ft`,
].filter(Boolean).join(' · ');

// The other cabins on a card's ship, in the current sort order; each opens to its own breakdown.
export function otherCabinsHtml(list) {
  return html`<div class="others">
    <h3>Other cabins on this ship</h3>
    ${list.map((it) => html`<details class="cabin" data-id="${it.row.row_id}"><summary>
      <span class="cabin-name">${cardTitle(it.row)}</span>
      <span class="cabin-price">${priceCell(it.priced)}</span>
      <span class="cabin-facts">${[it.score == null ? null : `Match ${Math.round(it.score)}`, it.row.sqft_min == null ? null : `${it.row.sqft_min}+ sq ft`].filter(Boolean).join(' · ')}</span>
    </summary></details>`)}
  </div>`;
}

export function scoreCell(it) {
  if (it.score == null) return unknown('—');
  const s = Math.round(it.score);
  return html`${s}<span class="bar"><i style="width:${s}%"></i></span>`;
}

// Regions present in the data, in a fixed geographic order (D58).
const REGION_ORDER = ['Caribbean', 'Bermuda & Canada', 'Alaska', 'Mexico & Pacific Coast', 'Hawaii', 'Mediterranean',
  'Northern Europe', 'Asia', 'Australia & Pacific', 'South America'];
export function regionOptions(data) {
  const present = new Set(data.ships.flatMap((s) => s.regions || []));
  return REGION_ORDER.filter((r) => present.has(r)).map((r) => [r, r]);
}

// Stale badge (D56): the oldest of the tier, ship and line check dates is more than six months old.
const STALE_DAYS = 183;
export function staleDate(it, now = Date.now()) {
  const oldest = [it.row.last_verified, it.ship.last_verified, it.line.last_verified].filter(Boolean).sort()[0];
  return oldest && (now - Date.parse(oldest)) / 864e5 > STALE_DAYS ? oldest : null;
}
export const staleBadge = (it) => {
  const d = staleDate(it);
  return d ? html`<span class="stale" title="Some details were last checked ${d}. Confirm with the cruise line.">May be out of date</span>` : '';
};

// Card used by Simple and Wizard modes.
// Cards use one label for the basic cabin types, which lines spell differently ("Oceanview", "Verandah"),
// and drop the parenthetical category list from other tier names. The detail panel keeps the line's own name.
const PLAIN_TYPES = { interior: 'Inside', oceanview: 'Ocean view', balcony: 'Balcony' };
const cardTitle = (row) => PLAIN_TYPES[row.tier_type] ?? row.name.replace(/\s*\(.*\)\s*$/, '');

// Why a card scores lower (D77): each answer it misses with its cost, then answers it has no data for.
const NO_CABIN = { oceanview: 'no window', balcony: 'no balcony', suite: 'not a suite' };
const FEATURE = Object.fromEntries([...PERKS, ...AMENITIES, ['teen_club', 'Teen club']]);
const feature = (key) => (FEATURE[key] ?? key.replace(/_/g, ' ')).toLowerCase();

const KIND = { mainstream: 'mainstream lines', premium: 'premium lines', specialty_included: 'premium lines with every restaurant included', luxury: 'luxury lines' };

function missText(name, state, line) {
  const [kind, key] = name.split(':');
  if (kind === 'perk' || kind === 'amen') return `no ${feature(key)}`;
  return {
    segments: 'not a kind of line you picked', lines: `not a kind you picked (${KIND[line.kind] ?? 'this kind of line'})`, cabin: NO_CABIN[state.minCabin],
    regions: "doesn't sail where you picked", maxPrice: 'over your budget', minGt: 'ship too small', dining: 'restaurants not included',
    privRest: 'no suites-only restaurant', grat: 'tips not included', wifiFree: 'Wi-Fi not included', adults: 'not adults-only',
    guests: `cabins don't sleep ${state.guests}`,
  }[kind] ?? kind;
}

function unknownText(name) {
  const [kind, key] = name.split(':');
  if (kind === 'perk' || kind === 'amen') return feature(key);
  return { regions: 'where it sails', cabin: 'a balcony', maxPrice: 'the full price', guests: 'cabin size', adults: 'minimum age', privRest: 'a suites-only restaurant', dining: 'included dining', grat: 'tips', wifiFree: 'Wi-Fi' }[kind] ?? kind;
}

export function costNote(it, state = store.state) {
  const parts = (it.misses ?? []).map(([k, c]) => `${missText(k, state, it.line)} −${c}`);
  if (it.partial && it.unknowns?.length) parts.push(`no data on ${[...new Set(it.unknowns.map(unknownText))].join(', ')} −${it.unknownCost}`);
  const text = parts.join(' · ');
  return text && text[0].toUpperCase() + text.slice(1);
}

export function cardHtml({ it, more }, flagUnconfirmed = false) {
  const { row, ship, line, priced } = it;
  const chips = perkChips(row, ship).slice(0, 3);
  return html`<details class="card" data-id="${row.row_id}">
    <summary>
      <div class="card-top">
        <div class="card-head">
          <h3 class="card-title">${cardTitle(row)}</h3>
          <p class="ship-name">${ship.name} · ${line.name}</p>
          ${(flagUnconfirmed && it.partial) || it.misses?.length ? html`<p class="unconfirmed">${costNote(it)}</p>` : ''}
          ${staleBadge(it)}
        </div>
        <div class="card-price">${priceCell(priced)}</div>
      </div>
      <p class="card-facts">${factsLine(it)}</p>
      ${chips.length ? chipList(chips) : ''}
      ${more ? html`<p class="card-more">+${more} more cabin${more === 1 ? '' : 's'} on this ship</p>` : ''}
    </summary>
  </details>`;
}
