// The quiz's questions and what each answer means: its effect on the state the engine scores (D66), what "Browse" carries
// over, and how answers travel in a link (D86). The screens are in wizard.js.
import { lineTypes } from '../engine.js';
import { fresh, toggleIn } from '../state.js';

// Filled from the data in setupQuestions: line ids for each line type (see lineTypes), and the reverse.
let LINE_TYPES = {};
let TYPE_OF = {};
// Ask about evening style only once the data has dress codes to score it against (D82), and about accessible cabins
// only once ships have accessible-cabin counts (D85).
let HAS_DRESS_CODES = false;
let HAS_ACCESS_DATA = false;
const add = (list, values) => values.reduce((acc, v) => toggleIn(acc, v, true), list);
// Fares are estimates (D57), so a budget limit has leeway rather than cutting off a line for a few dollars (D64).
const BUDGET_LEEWAY = 1.15;

// show(answers) decides whether a question is asked; apply(answer, state) writes its effect; axes(answer, answers)
// returns compass positions the answer stands for. Several answers on one axis average (stateFromAnswers).
export const QUESTIONS = [
  { id: 'who', title: 'Are any kids coming?', options: [['family', 'Yes'], ['adults', 'No, just adults']],
    apply: (a, s) => { if (a === 'family') s.amen = add(s.amen, ['kids_club']); },
    axes: (a) => (a === 'family' ? { adults: 10 } : {}) },
  { id: 'cabin_size', title: 'How many people will share one cabin?', help: 'Prices still assume two per cabin.',
    show: (ans) => ans.who === 'family', options: [['3', 'Three'], ['4', 'Four'], ['5', 'Five'], ['6', 'Six or more']],
    apply: (a, s) => { s.guests = Number(a); } },
  // D85: a ship with no wheelchair-accessible cabin misses this answer (−15, D77); unknown costs as usual.
  { id: 'access', title: 'Do you need a wheelchair-accessible cabin?', show: () => HAS_ACCESS_DATA,
    options: [['yes', 'Yes'], ['no', 'No']],
    apply: (a, s) => { if (a === 'yes') s.amen = add(s.amen, ['accessible_cabins']); } },
  { id: 'adults_only', title: 'How do you feel about kids on board?',
    show: (ans) => ans.who !== 'family',
    options: [['yes', 'Adults only, please'], ['mostly', 'A few are fine, but I want a grown-up feel'], ['no', "Doesn't matter"]],
    apply: (a, s) => { s.adults = a === 'yes'; },
    // D83: "a grown-up feel" is a mild lean (70, still counted twice by D75) so premium lines with a kids' club aren't
    // marked down 20-50 points against adults-only lines.
    axes: (a) => ({ yes: { adults: 95 }, mostly: { adults: 70 } })[a] ?? {} },
  { id: 'vibe', title: 'What should the ship feel like?', options: [
      ['party', 'Lively and late: pool parties, bars, nightlife'], ['lively', 'Fun, but not wild'],
      ['quiet', 'Calm and grown-up: talks, wine, early nights']],
    // D88: "lively and late" is about the evenings, so it is scored on the line's nightlife. How much there is to do on
    // deck, and a big ship, are the next question but one.
    apply: (a, s) => { s.lateNights = a === 'party'; },
    // D83: "fun, but not wild" votes nothing; as Action 65 it made the middle a sharp target that a few ships hit exactly.
    axes: (a, ans) => ({ quiet: { action: 10, ...(ans.who === 'family' ? {} : { adults: 80 }) } })[a] ?? {} },
  // D82: evening style is a quiz-only preference scored against each line's dress code (0-3), not a compass axis.
  { id: 'style', title: "What's your style in the evening?", show: () => HAS_DRESS_CODES, options: [
      ['dressy', 'Dress up: formal nights, ballroom, classic elegance'], ['smart', 'Smart casual is fine'],
      ['relaxed', 'Relaxed: no dress code']],
    apply: (a, s) => { s.style = a === 'smart' ? null : a; } },
  { id: 'focus', title: 'Is the ship the destination, or the places you visit?', options: [
      ['ship', 'The ship: I want lots to do on board'], ['both', 'A bit of both'], ['ports', 'The places: more time ashore, smaller ships']],
    apply: () => {},
    axes: (a) => ({ ship: { size: 85, action: 80 }, ports: { size: 15 } })[a] ?? {} },
  { id: 'regions', title: 'Where would you like to go?', help: 'Skip for anywhere. Ships confirmed to sail there rank higher.', multi: true,
    options: [['Caribbean', 'Caribbean & Bahamas'], ['Alaska', 'Alaska'], ['Mediterranean', 'Mediterranean'], ['Northern Europe', 'Northern Europe'],
      ['Asia', 'Asia'], ['Australia & Pacific', 'Australia & South Pacific'], ['Mexico & Pacific Coast', 'Mexico & Pacific Coast'], ['Bermuda & Canada', 'Bermuda & Canada'], ['Hawaii', 'Hawaii'],
      ['South America', 'South America']],
    apply: (a, s) => { s.regions = [...a]; } },
  { id: 'food', title: 'How much does the food matter?', options: [
      ['highlight', 'A highlight: great restaurants included in the fare'], ['good', 'Good food is enough; paying extra for a special dinner is fine']],
    apply: () => {},
    axes: (a) => (a === 'highlight' ? { inclusive: 85 } : {}) },
  // D78 (amends D67): pick the kinds that appeal, as a tick list reads; lines of other kinds score lower (D77), nothing
  // is hidden, and skipping (or picking every kind) keeps them all even.
  { id: 'line_type', title: 'Which kinds of cruise line appeal to you?', multi: true,
    help: "Pick any; lines of other kinds score a little lower. Skip if you're open to all. Every line includes a buffet and a main dining room with waiters.",
    options: [
      // The lines in each kind are added from the data in setupQuestions, so the list is always complete.
      ['mainstream', 'Mainstream', 'Big ships with the most to do; specialty restaurants extra.'],
      ['premium', 'Premium', 'A step up in food and service; specialty restaurants extra.'],
      ['specialty_included', 'Premium, every restaurant included', 'Specialty restaurants and Wi-Fi in the fare.'],
      ['luxury', 'Luxury, nearly everything included', 'Smaller ships; dining, drinks, tips and Wi-Fi included.']],
    apply: (a, s) => {
      const liked = a.flatMap((k) => LINE_TYPES[k] ?? []);
      if (liked.length && liked.length < Object.values(LINE_TYPES).flat().length) s.lines = liked;
    } },
  { id: 'cabin', title: 'What kind of cabin?', options: [
      ['interior', 'Inside is fine'], ['oceanview', 'I want a window'], ['balcony', 'A balcony'],
      ['suite', 'A suite with perks'], ['all', 'Not sure yet']],
    // D86: the answer is the least that will do, so a better cabin always counts as a match. An inside cabin is the least
    // there is, so "Inside is fine" costs no cabin anything; ties already go to the cheapest one (D48).
    apply: (a, s) => { if (a !== 'interior' && a !== 'all') s.minCabin = a; },
    axes: (a) => (a === 'suite' ? { suite: 90 } : {}) },
  { id: 'suite_perks', title: 'Which suite perks matter?', multi: true,
    show: (ans) => ans.cabin === 'suite',
    options: [['laundry', 'Free laundry'], ['butler', 'A butler'], ['private_restaurant', 'A suites-only restaurant'],
      ['private_lounge', 'A private lounge'], ['priority_boarding', 'Priority boarding']],
    apply: (a, s) => {
      for (const p of a) {
        if (p === 'private_restaurant') s.privRest = true;
        else s.perks = add(s.perks, [p]);
      }
    } },
  { id: 'drinks', title: 'What do you usually drink?', options: [
      ['none', 'Water, coffee, tea'], ['soft', 'Soda and juice'], ['alcohol', 'Cocktails, beer or wine']],
    apply: (a, s) => { s.drinks = a; } },
  // D70 (amends D42 for the quiz): "rather it were included" is a preference, not the free-Wi-Fi filter. Wi-Fi is priced
  // into the all-in fare either way, and the filter emptied about a third of the quizzes that ended with nothing.
  // D74: the preference is its own term in the fit (Wi-Fi included or not), not a vote on the whole All-inclusive axis.
  { id: 'wifi', title: 'Do you need Wi-Fi?', options: [
      ['free', "Yes, and I'd rather it were included"], ['pay', "Yes, I'll pay for it"], ['no', "I don't need it"]],
    apply: (a, s) => {
      s.wifi = a !== 'no';
      s.wifiPref = a === 'free';
    } },
  { id: 'budget', title: 'What can you spend per person, per night, all-in?',
    help: 'Fare plus tips and the drinks and Wi-Fi you picked. Fares are estimates for now, so each limit has some leeway.',
    options: [['200', 'Up to about $200'], ['400', 'About $200–400'], ['800', 'About $400–800'],
      ['top', 'More than $800: I want the best'], ['none', 'No set limit']],
    apply: (a, s) => {
      s.maxPrice = a === 'none' || a === 'top' ? null : Math.round(Number(a) * BUDGET_LEEWAY);
      s.w.price = { 200: 5, 400: 4, 800: 2, top: 1, none: 1 }[a];
    },
    // D71: "the best" is the quiz's luxury lever (price is the plainest signal of it); "No set limit" stays neutral.
    axes: (a) => ({ 200: { budget: 15 }, 800: { budget: 75 }, top: { budget: 90 } })[a] ?? {} },
  // D66: seasickness ranks bigger ships higher instead of hiding every ship under 120,000 GT.
  { id: 'motion', title: 'Do you get seasick?', help: 'Bigger ships usually roll less. The route and a low, midship cabin matter too.',
    // D69: "A little" changed nothing once the compass was set, and a mild vote for size cost small ships too much.
    options: [['easily', 'Yes, easily'], ['no', 'No, or only a little']],
    apply: (a, s) => { s.w.gt = { easily: 4, no: 1 }[a]; },
    axes: (a) => (a === 'easily' ? { size: 85 } : {}) },
  { id: 'activities', title: 'Anything you want on the ship?', help: 'Ships confirmed to have them rank higher.', multi: true,
    options: [['adults_only_pool', 'Adults-only pool'], ['covered_pool', 'Covered or indoor pool'],
      ['promenade_deck', 'Walk-around promenade deck'], ['running_track', 'Running track'], ['pickleball', 'Pickleball'],
      ['thermal_free', 'Free thermal spa'], ['self_laundry', 'Self-service laundry'], ['new_ship', 'A new or recently refitted ship']],
    apply: (a, s) => { s.amen = add(s.amen, a.filter((x) => x !== 'new_ship')); },
    axes: (a) => (a.includes('new_ship') ? { newness: 85 } : {}) },
  { id: 'kids', title: 'Anything for the kids?', multi: true, show: (ans) => ans.who === 'family',
    options: [['water_slides', 'Water slides'], ['splash_area', 'Splash area for little ones'], ['teen_club', 'Teen club']],
    apply: (a, s) => { s.amen = add(s.amen, a); } },
  { id: 'shares', title: 'Do you own 100 or more shares of a cruise company?', help: 'Shareholders get onboard credit.',
    multi: true, options: [['CCL', 'Carnival Corp (CCL)'], ['RCL', 'Royal Caribbean Group (RCL)'], ['NCLH', 'Norwegian Cruise Line Holdings (NCLH)']],
    apply: (a, s) => { s.tickers = [...a]; } },
];

export const visible = (ans) => QUESTIONS.filter((q) => !q.show || q.show(ans));
const average = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

export function stateFromAnswers(ans) {
  const s = fresh();
  const votes = {};
  for (const q of visible(ans)) {
    if (ans[q.id] == null) continue;
    q.apply(ans[q.id], s);
    for (const [k, v] of Object.entries(q.axes?.(ans[q.id], ans) ?? {})) (votes[k] ||= []).push(v);
  }
  s.compass = Object.fromEntries(Object.entries(votes).map(([k, vs]) => [k, average(vs)]));
  return s;
}

// "Browse and filter" (D86): Simple filters hard, so only budget, cabin and region come along as filters; every other
// answer would hide ships there. Drinks, Wi-Fi and shares come too because they set the price, not what is shown.
const AT_LEAST = {
  oceanview: ['oceanview', 'balcony', 'junior_suite', 'perk_class', 'suite', 'top_suite'],
  balcony: ['balcony', 'junior_suite', 'perk_class', 'suite', 'top_suite'],
  suite: ['suite', 'top_suite'],
};
export function browseState(ans) {
  const quiz = stateFromAnswers(ans);
  return { ...fresh(), types: [...(AT_LEAST[quiz.minCabin] ?? [])], regions: quiz.regions, maxPrice: quiz.maxPrice == null ? null : Number(ans.budget),
    drinks: quiz.drinks, wifi: quiz.wifi, tickers: quiz.tickers };
}

// Answers as link parameters, one per question, e.g. who=adults&regions=Alaska,Asia. Reading ignores anything that isn't
// a current question or option, so an old or edited link can't break the quiz.
export const paramsFromAnswers = (ans) => visible(ans).filter((q) => ans[q.id] != null).map((q) => [q.id, [ans[q.id]].flat().join(',')]);

export function answersFromParams(params) {
  const out = {};
  for (const q of QUESTIONS) {
    if (!params.has(q.id)) continue;
    const given = params.get(q.id).split(',').filter((v) => q.options.some(([k]) => k === v));
    if (q.multi) out[q.id] = given;
    else if (given.length) [out[q.id]] = given;
  }
  return out;
}

// What an answer reads like in "Your answers".
export function answerText(q, a) {
  if (Array.isArray(a)) return a.length ? a.map((v) => q.options.find(([k]) => k === v)?.[1]).join(', ') : 'None';
  return q.options.find(([k]) => k === a)?.[1] ?? 'Skipped';
}

// "Celebrity Cruises" -> "Celebrity", for the lists of lines under each kind.
const shortName = (name) => name.replace(/^The /, '').replace(/ \(ocean\)$/, '').replace(/ (Cruise Line|Cruises|Line|Journeys|Yacht Collection|Yacht Club|Yachts|Voyages|at Sea)$/, '');

const lineTypeQuestion = () => QUESTIONS.find((q) => q.id === 'line_type');

// The quiz's own name for a line's type (D50), e.g. "Premium, every restaurant included".
export const typeLabel = (lineId) => lineTypeQuestion().options.find(([k]) => k === TYPE_OF[lineId])?.[1] ?? '';

export function setupQuestions(data) {
  LINE_TYPES = lineTypes(data);
  TYPE_OF = Object.fromEntries(Object.entries(LINE_TYPES).flatMap(([type, ids]) => ids.map((id) => [id, type])));
  HAS_DRESS_CODES = data.lines.some((l) => l.formality != null);
  HAS_ACCESS_DATA = data.ships.some((s) => s.accessible_cabins != null);
  const names = Object.fromEntries(data.lines.map((l) => [l.line_id, shortName(l.name)]));
  const q = lineTypeQuestion();
  q.options = q.options.map(([k, label, blurb]) => [k, label, `${(LINE_TYPES[k] ?? []).map((id) => names[id]).sort().join(', ')}. ${blurb}`]);
}
