// Shared state for all three modes, plus URL encoding so any view can be linked.

export const MODES = ['wizard', 'simple', 'detailed'];
export const DEFAULT_MODE = 'wizard';

export const TIER_TYPES = [
  ['interior', 'Interior'], ['oceanview', 'Ocean view'], ['balcony', 'Balcony'], ['junior_suite', 'Junior suite'],
  ['perk_class', 'Perk class'], ['suite', 'Suite'], ['top_suite', 'Top suite'],
];
export const SEGMENTS = [['mainstream', 'Mainstream'], ['premium', 'Premium'], ['luxury', 'Luxury']];
export const PERKS = [
  ['laundry', 'Free laundry (any)'], ['laundry_unlimited', 'Unlimited laundry'], ['butler', 'Butler'],
  ['concierge', 'Concierge'], ['private_lounge', 'Private lounge'], ['private_sundeck_pool', 'Private sundeck / pool'],
  ['priority_boarding', 'Priority boarding'],
];
export const AMENITIES = [
  ['pickleball', 'Pickleball'], ['sports_court', 'Sports / basketball court'], ['running_track', 'Running track'],
  ['self_laundry', 'Self-service laundry'], ['thermal_suite', 'Thermal suite'], ['adults_only_pool', 'Adults-only pool'],
  ['kids_club', 'Kids club'], ['water_slides', 'Water slides'], ['mini_golf', 'Mini golf'], ['splash_area', 'Kids splash area'],
  ['thermal_free', 'Free thermal spa'], ['promenade_deck', 'Walk-around promenade deck'], ['covered_pool', 'Covered or indoor pool'],
  ['accessible_cabins', 'Wheelchair-accessible cabins'],
];
export const METRICS = [
  ['price', 'All-in price (lower is better)', 3],
  ['gt', 'Ship size (GT)', 1],
  ['newness', 'Newest build or refit', 1],
  ['space', 'Space ratio (GT ÷ guests)', 1],
  ['sqft', 'Cabin size', 1],
  ['dining', 'Specialty restaurants', 1],
  ['cdc', 'CDC sanitation score', 1],
  ['nice', 'Nice-to-haves you picked', 3],
];
export const DINING_RANK = { main_only: 0, some_specialty: 1, all: 2 };

export const DEFAULTS = Object.freeze({
  nights: 7, tickers: [], drinks: 'none', wifi: false, dinners: 0,
  segments: [], lines: [], types: [], regions: [], maxPrice: null, minGt: 0, dining: 'any', privRest: false,
  minCabin: null,  // quiz only (D86): the least cabin that will do; any better cabin counts as a match
  grat: false, wifiFree: false, wifiPref: false, style: null, lateNights: false, adults: false, guests: 2, perks: [], amen: [], nice: [], unknowns: 'include', sort: 'score',
  compass: Object.freeze({}),  // D59: axis key -> 0-100, only for axes the visitor set
  w: Object.freeze(Object.fromEntries(METRICS.map(([k, , d]) => [k, d]))),
});

export const fresh = () => structuredClone({ ...DEFAULTS, w: { ...DEFAULTS.w } });

// The quiz ranks by more than the compass: evening style (D82), late nights (D88) and the Wi-Fi preference (D74) count
// too. Anything that asks "is the quiz ranking on?" or turns it off uses these two, so none is left behind (D86).
export const ranksByQuiz = (s) => Object.keys(s.compass).length > 0 || !!s.style || !!s.lateNights || !!s.wifiPref;
export const noQuizRanking = () => ({ compass: {}, style: null, lateNights: false, wifiPref: false });

// The quiz keeps its own state; Simple and Detailed share the other (D86), so filtering a list never rewrites a result.
const side = (mode) => (mode === 'wizard' ? 'quiz' : 'browse');

// One mutable store; views call store.set(...) and every subscriber re-renders.
export const store = {
  state: fresh(),
  mode: DEFAULT_MODE,
  listeners: new Set(),
  saved: {},  // the state of the side that isn't showing: { quiz } or { browse }
  quizParams: null,  // set by the quiz: its answers as [name, value] pairs, so a link reopens the result
  set(patch) {
    Object.assign(this.state, patch);
    this.emit();
  },
  replace(next) {
    this.state = next;
    this.emit();
  },
  setMode(mode) {
    const next = MODES.includes(mode) ? mode : DEFAULT_MODE;
    if (side(next) !== side(this.mode)) {
      this.saved[side(this.mode)] = this.state;
      this.state = this.saved[side(next)] ?? fresh();
    }
    this.mode = next;
    this.emit();
  },
  emit() {
    writeUrl();
    this.listeners.forEach((fn) => fn());
  },
};

const LIST_KEYS = ['tickers', 'segments', 'lines', 'types', 'regions', 'perks', 'amen', 'nice'];
const STRING_KEYS = ['drinks', 'dining', 'unknowns', 'sort', 'style'];
// Values a link may carry for each of these; anything else keeps the default.
const ALLOWED = {
  drinks: ['none', 'soft', 'alcohol'], dining: ['any', 'some_specialty', 'all'], unknowns: ['include', 'exclude'],
  sort: ['score', ...METRICS.map(([k]) => k)], style: ['dressy', 'relaxed'],
};
const NUMBER_KEYS = ['nights', 'dinners', 'minGt', 'guests'];
const BOOL_KEYS = ['wifi', 'privRest', 'grat', 'wifiFree', 'wifiPref', 'lateNights', 'adults'];

export function readUrl() {
  let q;
  try { q = new URLSearchParams(location.search); } catch { return; }
  const s = fresh();
  for (const k of LIST_KEYS) if (q.has(k)) s[k] = q.get(k).split(',').filter(Boolean);
  for (const k of STRING_KEYS) if (ALLOWED[k].includes(q.get(k))) s[k] = q.get(k);
  for (const k of NUMBER_KEYS) if (q.has(k)) s[k] = Number(q.get(k)) || 0;
  for (const k of BOOL_KEYS) if (q.has(k)) s[k] = q.get(k) === '1';
  if (q.has('maxPrice')) s.maxPrice = Number(q.get('maxPrice')) || null;
  if (q.has('compass')) {
    for (const pair of q.get('compass').split(',')) {
      const [k, v] = pair.split('.');
      if (k && Number.isFinite(Number(v))) s.compass[k] = Math.max(0, Math.min(100, Number(v)));
    }
  }
  if (q.has('w')) {
    const vals = q.get('w').split(',').map(Number);
    METRICS.forEach(([k], i) => { if (Number.isFinite(vals[i])) s.w[k] = Math.max(0, Math.min(5, vals[i])); });
  }
  store.state = s;
  store.mode = MODES.includes(q.get('mode')) ? q.get('mode') : DEFAULT_MODE;
}

export function urlFor(state, mode) {
  const q = new URLSearchParams();
  if (mode === 'wizard' && store.quizParams) {
    for (const [k, v] of store.quizParams(state)) q.set(k, v);
    return location.pathname + (q.size ? `?${q}` : '');
  }
  if (mode !== DEFAULT_MODE) q.set('mode', mode);
  for (const [k, v] of Object.entries(state)) {
    const d = DEFAULTS[k];
    if (k === 'compass') {
      const enc = Object.entries(v).map(([a, n]) => `${a}.${n}`).join(',');
      if (enc) q.set('compass', enc);
    } else if (k === 'w') {
      const enc = METRICS.map(([m]) => state.w[m]).join(',');
      if (enc !== METRICS.map(([m]) => d[m]).join(',')) q.set('w', enc);
    } else if (Array.isArray(v)) {
      if (v.length) q.set(k, v.join(','));
    } else if (v !== d && v != null) {
      q.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
    }
  }
  const qs = q.toString();
  return location.pathname + (qs ? '?' + qs : '');
}

function writeUrl() {
  try { history.replaceState(null, '', urlFor(store.state, store.mode)); } catch { /* sandboxed preview frames */ }
}

export function toggleIn(list, value, on) {
  return on ? [...new Set([...list, value])] : list.filter((x) => x !== value);
}
