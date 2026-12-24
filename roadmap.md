# Your Kind of Cruise — Spec & Roadmap

Status: **M2 done 2026-11-14 (19 lines, 207 ships, 97 tiers, 1,066 rows) → M3 amenity gaps + cabin sizes next** (work is committed to `main` as it lands) · Drafted 2026-11-14

A public static site that compares **ship × cabin tier** combinations by hard, quantifiable characteristics and an **all-in price per person per night**. Itinerary search is out of scope: once a user picks a ship + tier, they follow a link to the line's own ship page to find sailings.

---

## 1. Principles

1. **Quantify or drop it.** Every filter maps to a number, an enum, or a boolean with a written definition. No vibes.
2. **All-in price is the headline number.** Base fare alone misranks lines; add-ons can nearly double a mainstream fare (see §5.4).
3. **Unknown ≠ No.** Missing data is shown as unknown and the user decides whether unknowns pass filters.
4. **Every fact is sourced and dated.** Each data row carries `source_url` + `last_verified`. Inclusion policies change often (Virgin unbundled gratuities Oct 7 2025; Viking raised its daily charge $17→$20 on Jan 1 2026).
5. **Few options, high signal.** Features that don't vary across ships, or that users rarely filter on, are cut (see §3.3).

---

## 2. Decisions log (from the grill, 2026-11-14)

| # | Decision | Outcome |
|---|---|---|
| D1 | Audience | **Public** site |
| D2 | Unit of comparison | **Ship × cabin tier**; tier boundaries drawn where perks change (e.g. Celebrity Sky Suite vs Royal Suite) |
| D3 | Scope | ~20 ocean lines, mainstream → luxury; **no river, no expedition** |
| D4 | Price basis | **US market**, cruise fare only (taxes/port fees excluded), **median lowest fare per tier over next 12 months**, with as-of date |
| D5 | Shareholder input | **Ticker checkboxes only** (assumes ≥100 shares) → onboard credit applied as price adjustment, not a filter |
| D6 | Ranking | **Both**: hard filters + sortable columns **and** a user-weighted score |
| D7 | Unknowns | **Toggle** include/exclude unknowns in filters |
| D8 | Data refresh | **One-time** load, visible `last_updated` timestamp |
| D9 | Tech | Vanilla JS + JSON on GitHub Pages, filter state in URL, mobile-first |
| D10 | Suite gratuity rates | **Modeled per tier** |
| D11 | Itinerary | **Out.** Filter ship × cabin only; link to the line's official ship page for sailings |
| D12 | Fine dining | Expressed as an **"Included dining" dropdown** (buffet/MDR only → some specialty → all restaurants), not a boolean |
| D13 | Ship size | Gross tonnage kept as a **seasickness proxy** (bigger generally = less motion) |
| D14 | Repo visibility | **Private** until launch; made public together with GitHub Pages |
| D15 | Price source | **CruisePlum optional.** `prices.csv` is source-agnostic (`source` column); source chosen at M4. Rows show "fare pending" until then |
| D16 | "Find sailings" link | Line's **official ship page** (no third-party dependency) |
| D17 | Drinks granularity | `none / soft / alcohol` is enough |
| D18 | Default trip length | **7 nights** |
| D19 | CCL credit after 2026 | Shown as **"expected, unconfirmed"** for sailings after Dec 31 2026 |
| D20 | Hosting | **Default GitHub Pages URL** |
| D21 | Data sourcing | **Deterministic pipeline**: scripted fetchers write dated snapshots; hand-curated CSVs hold sourced facts; `build.py` produces byte-identical `dataset.json` / `dataset.csv` (`--check` in CI) |
| D22 | Modes | **Three modes on one engine**: Simple (default), Detailed, Help me choose (wizard). See §7.1 |
| D23 | Code quality gate | `aislop scan` (pinned version) + `ruff` on every change |
| D24 | Audience & business model | **Public hobby site.** No affiliate links or monetization (keeps the ranking neutral). **No analytics** |
| D25 | Regions & home ports | **Added back (reverses part of the #31 cut)** as ship-level tags (regions, US home ports, months), **derived from the user's CruisePlum export** by script, not hand-curated |
| D26 | Perk & amenity checkboxes | **Must have / Nice to have** two-state control: must = filter, nice = adds to score |
| D27 | Families | **In scope** ("anyone can use it"): `max_guests` per tier → "sleeps N" filter; wizard family path uses it |
| D28 | Presets | One-click weight presets: **Foodie, Smooth seas, Value, Spa & wellness, Active** |
| D29 | Freshness | **Monthly automated CDC refresh** (scores + outbreaks) via GitHub Action; "may be stale" badge on rows not verified in 6 months |
| D30 | Work order | **Data breadth first** (M2/M3, all 19 lines) → fares + regions (M4) → features (M5) → launch (M6) |
| D31 | Loyalty status perks | v2 (user holds no status that changes priority) |
| D32 | CI | **None.** Quality gate runs locally before each commit (no Actions minutes) |
| D33 | CruisePlum automation | **No scraping or Cloudflare workarounds**; manual export, permissioned feed, or user-run copy helper only |
| D34 | Shore excursions | **Not modeled**; dropped from backlog |
| D35 | Attractions | **Free, common only**: water slides, mini golf, kids' splash area |
| D36 | Accessibility, solo | **Stay cut** (reconfirmed) |
| D37 | Automation | **No CI, no scheduled refresh**, even when public; `fetch_cdc.py` run manually |
| D38 | Pre-export order | M3 sizes/max guests → attractions → fare-independent M5 → compare |
| D39 | Landing mode | **Help me choose** first and default (supersedes D22's Simple default) |
| D40 | Quiz results | Live re-rank: priority chips, sort, fine-tune weights; "What matters most?" question |
| D41 | Food question | Buffet + main dining room vs specialty included |
| D42 | Wi-Fi | Quiz asks if it must be free; "Wi-Fi included" filter everywhere (quiz: a preference since D70) |
| D43 | Declutter | Simple: 3 controls + 3 toggles, rest under "More options"; budget hidden until fares; compact cards; quiz top 5, folded answers/weights |
| D44 | Name | **Your Kind of Cruise** (was Cruise Cabin Finder): the name should say results follow your preferences |
| D45 | Simpler Simple | No sliders in Simple (chips only); self-labelled menus; toggles drawn as chips |
| D46 | Presets | Value, Foodie, Smooth seas replace Simple's priority chips and sit in Detailed; Spa & wellness and Active wait for ~80% amenity coverage |
| D47 | Card labels | Inside / Ocean view / Balcony on cards; line's own tier name in the detail panel |
| D48 | One card per ship | Simple + quiz group by ship (best cabin leads, "+N more" inside); ties go to the cheaper cabin; Detailed stays per cabin |
| D49 | Food question | Three answers: buffet + MDR / plus paid specialty dinners / specialty included (no tier is `some_specialty`) |
| D50 | Line-type question | Quiz: Mainstream / Premium / Premium with every restaurant included / Luxury (pick any), grouped from segment + entry-cabin dining; replaces the food question |
| D51 | Amenity sourcing | Class-level pass from official pages; a "no" needs a source; new `promenade_deck`, `covered_pool` |
| D52 | Confirmed first | Rows matching on known data rank above rows passing on unknowns |
| D53 | Quiz amenities | Adults-only pool, covered pool, promenade, track, pickleball, free thermal spa, laundry; kids question for families |
| D54 | Amenity research | Paused; strict sourcing kept; promenade and covered pool stay confirmed-first |
| D55 | Must / Nice | Detailed perks and amenities: Must filters, Nice adds a nice-to-haves score measure |
| D56 | Stale badge | "May be out of date" when the oldest check date is over 183 days old |
| D57 | Fare estimates | Line × cabin-type estimates (tracker for 8 lines, lead-in fares for 11) until the export; shown with ~; budget and Value use them |
| D58 | Regions now | Curated regions/home ports for 64 ships from line announcements; region filter in all modes; sailing links; no per-sailing data |
| D59 | Cruise compass | 7 two-ended axes, quiz sliders, fit = closeness; ranks Best match when set; results map + per-axis bars |
| D60 | Publishing | GitHub Pages, deploy from branch `main` /docs; no Actions; `.nojekyll` |
| D61 | Line sweep | 19 → 24 lines (Windstar, Margaritaville, Paul Gauguin, SeaDream, Four Seasons); expedition, river/coastal and non-US lines stay out |
| D62 | Quiz pick cues | Round markers + "Pick one" vs tick boxes + "Pick all that apply"; river/coastal/expedition stay out |
| D63 | Quiz result card | "Your kind of cruise": best line, playful type name from your leanings, chips, runner-ups; Copy and Share link to the quiz |
| D64 | Quiz audit fixes | Budget leeway 15%; known-over-budget fails; typical drinks/Wi-Fi prices with ~; evidence-only Family↔Adults; unknown axis ≥25 away; strong leans are "at least" |
| D65 | Unconfirmed in Best match | −12 points instead of ranking last (amends D52); per-card "Not confirmed" note |
| D66 | Quiz questions | Plain vibe / ship-or-places / food questions replace the slider screen (amends D59); answers set compass positions; nights dropped; seasick ranks, doesn't filter |
| D67 | Line type | "Any kind of line you'd rule out?" (amends D50) |
| D68 | Quiz results | ≤2 ships per line lead the list; empty results offer to drop the most restrictive answer (empty state gone since D77) |
| D69 | Quiz round 2 | Exact-fit ranking; card % = ranked match; type name from shared leanings; Hawaii; new-ship option; dead options merged; drop suggestion prefers confirmed ships |
| D70 | Quiz Wi-Fi | "Rather it were included" is a preference (All-inclusive 70), not the free-Wi-Fi filter |
| D71 | Luxury lever | Budget "More than $800: I want the best" → Budget 90, no cap |
| D72 | Region penalty | Unconfirmed region −20, other unknowns −12 (Best match) |
| D73 | Tie-break | Ties between ships: further along your ship-level leanings first, then cheaper (amends D48); cabin ties within a ship still cheaper |
| D74 | Quiz round 3 | Wi-Fi preference is its own fit term; luxury suites not penalised for ship-wide venues; "best" ties go to the more luxurious ship; South America option |
| D75 | Grown-up weight | Adults gap counts twice at Adults 70+ (amends D59) |
| D76 | Every cruise line | Quiz results list all lines by % (best ship), ruled-out lines with reason; open a line for per-axis differences; tick two to compare |
| D77 | Quiz scores, never filters | Each missed answer −15 (budget −5…−40 by how far over); unknown capped at −15; reasons on every card and line; Simple/Detailed keep filters |
| D78 | Line kinds | "Which kinds of cruise line appeal to you?"; unpicked kinds −15; options list every line |
| D79 | Wider sources | Third-party ship pages may fill blanks, marked "third-party"; blogs/forums leads only |
| D80 | Thermal suite | A free sauna or steam room counts (included / paid / none) |
| D81 | Required fees | Ship `fees_pppd` (e.g. Margaritaville Paradise fuel supplement $15) added to the all-in price |
| D82 | Evening style | Quiz-only question scored against line `formality` 0-3 (dress up −20/step, relaxed −15/step) |
| D83 | Quiz round 4 | Dress up ×2; grown-up feel Adults 70; fun-not-wild votes nothing; line `nightlife` in the action axis; seasonal kids' programmes = no data |
| D84 | Fares and nightlife | Estimates stay with a CruisePlum link for real fares; nightlife lively/mixed/quiet |
| D85 | Accessibility | Quiz: wheelchair-accessible cabin (yes/no); ship `accessible_cabins`; no accessible cabin −15 |
| D86 | Review fixes | A better cabin counts as a match; quiz state separate from Simple/Detailed; Browse carries budget, cabin, region; top 8 lines; links reopen results; `guest_note` |
| D87 | Quiz scorecard | Cited travellers in `tests/travellers.json`, about half held out from tuning |
| D88 | Nightlife | "Lively and late" scored on line `nightlife` (lively 0 / mixed 25 / quiet 50), counted twice |
| D89 | Details and dead ends | Short lists in plain words; one-tap fixes when nothing matches |
| D90 | Drinks with meals | Own level `meals`; drinkers still pay for the package |
| D91 | Refits | A major refit counts halfway to new |

---

## 3. Scope

### 3.1 Lines (24)

| Line | Segment | Parent | Shareholder ticker |
|---|---|---|---|
| Royal Caribbean | Mainstream | Royal Caribbean Group | RCL |
| Celebrity | Premium | Royal Caribbean Group | RCL |
| Silversea | Luxury | Royal Caribbean Group | RCL — *benefit coverage unconfirmed → unknown* |
| Carnival | Mainstream | Carnival Corp & plc | CCL / CUK |
| Princess | Premium | Carnival Corp & plc | CCL / CUK |
| Holland America | Premium | Carnival Corp & plc | CCL / CUK |
| Cunard | Premium | Carnival Corp & plc | CCL / CUK |
| Seabourn | Luxury | Carnival Corp & plc | CCL / CUK |
| Norwegian (NCL) | Mainstream | Norwegian Cruise Line Holdings | NCLH |
| Oceania | Upper premium | NCLH | NCLH |
| Regent Seven Seas | Luxury | NCLH | NCLH |
| MSC | Mainstream | MSC Group (private) | — |
| Disney | Mainstream | Walt Disney Co. | — (no cruise benefit found) |
| Virgin Voyages | Premium | Private | — |
| Viking (ocean) | Premium | Viking Holdings | — (VIK: no benefit found) |
| Azamara | Premium | Private | — |
| Explora Journeys | Luxury | MSC Group (private) | — |
| Ritz-Carlton Yacht Collection | Luxury | Private | — |
| Crystal | Luxury | A&K Travel Group (private) | — |
| Windstar | Premium | Xanterra Travel Collection (private) | — (added D61) |
| Margaritaville at Sea | Mainstream | Private | — (added D61) |
| Paul Gauguin | Luxury | PONANT (private) | — (added D61) |
| SeaDream Yacht Club | Luxury | Private | — (added D61) |
| Four Seasons Yachts | Luxury | Four Seasons (private) | — (added D61) |

Found in the D61 sweep but not added yet: Celestyal (Greek islands; guest capacities not confirmed), Star Clippers (tall ships), Emerald yachts, Orient Express Corinthian (status not confirmed). Out of scope: Scenic, Ponant, Atlas, Lindblad (expedition); American Cruise Lines (river/coastal); P&O Cruises, Costa, AIDA, Marella, TUI (not sold to the US market, D4).

Ships: ocean ships in service as of the data snapshot. Expedition ships (e.g. Silversea expedition fleet, Seabourn Venture/Pursuit, Viking Octantis/Polaris) are excluded.

### 3.2 Features in scope (v1)

| Group | Feature | Level | Used as |
|---|---|---|---|
| Cost | Base fare $/pp/night | Ship×Tier | Price input |
| Cost | Gratuities $/pp/day (0 = included) | Tier | Price input + filter "gratuities included" |
| Cost | Drinks included: `none` / `soft` / `alcohol` | Tier | Price input |
| Cost | Wi-Fi included: `none` / `included` | Tier | Price input |
| Cost | Specialty dinners included per cruise (`0`, N, `unlimited`) | Tier | Price input |
| Cost | Shareholder onboard credit | Parent company | Price adjustment |
| Cost | Fare bundles (e.g. HAL Have It All) and what they cover | Line | Price optimizer (§5.3) |
| Dining | Included dining level (dropdown, §4.4) | Tier | Filter |
| Dining | Private suite restaurant | Tier | Filter |
| Dining | Specialty restaurants on board (count) | Ship | Display/sort/score |
| Ship | Gross tonnage | Ship | Filter (min) + score |
| Ship | Passenger capacity (double occupancy), space ratio (derived) | Ship | Display/sort/score |
| Ship | Year built, last major refit | Ship | Display/sort/score |
| Ship | CDC VSP latest score + date | Ship | Display/sort/score |
| Cabin | Typical cabin size (sq ft, interior incl. balcony noted separately) | Tier (ship override) | Display/sort/score |
| Cabin | Max guests per cabin (`max_guests`, the most any cabin in the tier sleeps) | Tier (ship override) | Filter "sleeps N" (D27) |
| Cabin | Suite enclave: private lounge, private sundeck/pool | Tier | Filter |
| Cabin | Laundry perk: `none` / `pressing` / `limited` / `unlimited` | Tier | Filter |
| Cabin | Butler, concierge, priority boarding | Tier | Filter |
| Amenity | Pickleball, sports court, running track | Ship | Filter |
| Amenity | Self-service laundry: `none` / `paid` / `free` | Ship | Filter |
| Amenity | Thermal suite: `none` / `paid` / `included` (tier may include it) | Ship (+Tier) | Filter |
| Amenity | Adults-only pool/solarium, pool count | Ship | Filter / display |
| Amenity | Kids club, teen club | Ship | Filter |
| Vibe | Minimum guest age (18 = adults-only ship) | Line | Filter "adults-only" |

### 3.3 Cut from v1 (decided, with reason)

| Feature | Reason |
|---|---|
| Gym | Every ocean ship has one → filters nothing |
| Solo cabins / single supplement | User decision |
| Passenger-to-crew ratio | User decision |
| Fuel (LNG / shore power) | User decision |
| Main dining fixed vs open seating | User decision |
| Smoking policy, onboard currency, market | User decision |
| Accessible cabin counts | User decision |
| Itinerary data (regions, ports, sea days, tenders, private island) | User decision — sailings found via the line's ship page |
| Third-party ratings (Cruise Critic, Berlitz) | Copyright/licensing; user decision |

### 3.4 Backlog (v2+)

- Taxes & port fees per sailing
- Formal nights per 7 nights (dress code)
- Cap shareholder credit at estimated eligible onboard spend (§5.2)
- Score presets: Value, Foodie, Smooth seas shipped (D46); Spa & wellness and Active after amenity coverage reaches ~80%
- Side-by-side compare view (2–4 rows)
- Scheduled data refresh (GitHub Action) + stale-field report
- Solo occupancy pricing

---

## 4. Data model

### 4.1 Entities

```
Line 1──* Tier            (tier = line-defined cabin class with a fixed perk set)
Line 1──* ShipClass 1──* Ship
Ship ×  Tier → Row        (a Row exists if the ship sells that tier; defaults to all line tiers)
Row  1──* PriceObservation (from price import, aggregated to median $/pp/night)
```

Amenities are stored at **ShipClass** level with **Ship** overrides (refits change ships within a class).

### 4.2 Files (`data/`, CSV, UTF-8, one header row)

**`lines.csv`**

| Column | Type | Notes |
|---|---|---|
| `line_id` | slug | e.g. `celebrity` |
| `name` | text | |
| `segment` | enum `mainstream`/`premium`/`luxury` | |
| `parent` | text | |
| `ticker` | enum `RCL`/`CCL`/`NCLH`/blank | blank = no shareholder benefit |
| `shareholder_benefit` | enum `yes`/`no`/`unknown` | Silversea = `unknown` until confirmed |
| `min_age` | int | 18 = adults-only ship; else 0 |
| `drink_pkg_pppd` | $ | Cheapest alcoholic package incl. service charge, per person per day |
| `soft_pkg_pppd` | $ | Soft-drink package, per person per day |
| `wifi_pppd` | $ | Cheapest streaming-capable plan, 1 device, per day |
| `specialty_meal_price` | $ | Typical per-person specialty dinner cost |
| `source_urls` | text | `;`-separated |
| `last_verified` | date | |

**`bundles.csv`** — optional fare add-ons (NCL More at Sea, Celebrity All Included, Princess Plus/Premier, HAL Have It All, Virgin VoyageFair tiers, …)

| Column | Type | Notes |
|---|---|---|
| `bundle_id`, `line_id`, `name` | | |
| `price_pppd` | $ | per person per day, incl. any service charge |
| `covers_drinks` | enum `none`/`soft`/`alcohol` | |
| `covers_wifi` | bool | |
| `covers_specialty_meals` | int / `unlimited` | per cruise |
| `covers_gratuities` | bool | |
| `applies_to_tiers` | text | `all` or `;`-separated tier_ids |
| `source_urls`, `last_verified` | | |

**`tiers.csv`**

| Column | Type | Notes |
|---|---|---|
| `tier_id` | slug | e.g. `celebrity-retreat-royal` |
| `line_id` | FK | |
| `name` | text | Line's own name, e.g. "The Retreat – Royal Suite & above" |
| `tier_type` | enum | `interior` / `oceanview` / `balcony` / `junior_suite` / `perk_class` / `suite` / `top_suite` — cross-line normalized |
| `rank` | int | Order within the line (1 = cheapest) |
| `gratuity_pppd` | $ | 0 if included |
| `drinks_included` | enum `none`/`soft`/`meals`/`alcohol` | `meals` = wine and beer with lunch and dinner only (D90) |
| `wifi_included` | bool | |
| `specialty_meals_included` | int / `unlimited` | per cruise |
| `included_dining` | enum `main_only` / `some_specialty` / `all` | §4.4 |
| `private_restaurant` | bool | |
| `private_lounge` | bool | |
| `private_sundeck_pool` | bool | |
| `laundry_perk` | enum `none`/`pressing`/`limited`/`unlimited` | |
| `butler` | bool | |
| `concierge` | bool | |
| `priority_boarding` | bool | |
| `thermal_suite_included` | bool | e.g. Celebrity AquaClass |
| `sqft_min`, `sqft_max` | int | Typical interior sq ft (ship overrides allowed) |
| `ships` | text | `all` or `;`-separated ship_ids (where the tier exists) |
| `guest_note` | text | Shown to visitors as "Good to know" (D86); `notes` is research only |
| `source_urls`, `last_verified` | | |

**`ship_classes.csv`** and **`ships.csv`** — amenity columns live on the class; any non-blank ship value overrides.

| Column | Type | Level |
|---|---|---|
| `ship_id`, `line_id`, `name`, `class_id` | | Ship |
| `official_url` | url | Ship ("Find sailings" link) |
| `year_built`, `last_refit` | int | Ship. `last_refit` = last finished refit that added or rebuilt cabins or public rooms; blank = none found |
| `gt` | int | Ship |
| `pax_double` | int | Ship |
| `cdc_score`, `cdc_date` | int, date | Ship (blank if no US-port inspection) |
| `specialty_restaurants` | int | Class/Ship |
| `pickleball`, `sports_court`, `running_track` | bool | Class/Ship |
| `self_laundry` | enum `none`/`paid`/`free` | Class/Ship |
| `thermal_suite` | enum `none`/`paid`/`included` | Class/Ship |
| `adults_only_pool` | bool | Class/Ship |
| `pools` | int | Class/Ship |
| `kids_club`, `teen_club` | bool | Class/Ship |
| `source_urls`, `last_verified` | | both |

**`prices.csv`** (generated by `scripts/import_prices.py` from a raw price export, never hand-edited)

| Column | Notes |
|---|---|
| `ship_id`, `tier_id` | |
| `fare_pppn_median` | Median of lowest fare per sailing ÷ nights, per person, double occupancy |
| `n_sailings` | Sample size behind the median |
| `fare_basis` | `cruise_only` or a `bundle_id` if the source price includes one |
| `as_of` | Export date |
| `source` | e.g. `cruiseplum-manual`, `line-website-manual` |

### 4.3 Encoding rules

- Booleans: `1` / `0` / blank (= unknown). Enums: listed values or blank (= unknown). Never write `0` for "didn't check".
- `$` fields: USD, numeric, no symbols.
- Derived at build time, never stored by hand: `space_ratio = gt / pax_double`, `age_years`, all-in price components.

### 4.4 "Included dining" levels (dropdown)

| Value | Label | Definition |
|---|---|---|
| `main_only` | Main dining + buffet only | No specialty restaurant included in fare |
| `some_specialty` | Some specialty included | ≥1 specialty venue or meal included, others surcharged |
| `all` | All restaurants included | All venues included, at most one surcharged premium venue |

Filter semantics: "at least" (choosing `some_specialty` also shows `all`). A separate checkbox filters for a **private suite restaurant**.

---

## 5. Pricing model

### 5.1 User inputs (not filters)

| Input | Control | Default |
|---|---|---|
| Trip length (nights) | Select: 3–5 / 6 / 7 / 10 / 14+ | 7 |
| Shareholder of | Checkboxes: CCL/CUK, RCL, NCLH | none |
| Drinks | Select: none / soft drinks / alcohol package | none |
| Wi-Fi | Checkbox | off |
| Specialty dinners per cruise | Number 0–14 | 0 |

Occupancy is fixed at **2 guests per cabin** in v1.

### 5.2 Formula (per person per night)

```
fare            = prices.fare_pppn_median
gratuity        = tier.gratuity_pppd
drinks          = 0 if tier covers requested level else line.{soft|drink}_pkg_pppd
wifi            = 0 if !wantWifi or tier.wifi_included else line.wifi_pppd
specialty       = max(0, dinners - tier.included) * line.specialty_meal_price / nights
fees            = ship.fees_pppd or 0      (required surcharges such as a fuel supplement; no bundle covers them, D81)
a_la_carte      = gratuity + drinks + wifi + specialty + fees
extras          = min(a_la_carte, min over applicable bundles of (bundle.price_pppd + items the bundle doesn't cover))   (§5.3)
shareholder_obc = obc_tier(parent, nights) / 2 guests / nights      (0 if ticker unchecked or benefit != yes)
ALL_IN          = fare + extras − shareholder_obc
```

- The UI always shows the breakdown: fare · gratuities · add-ons · −OBC.
- If `fare` is unknown, the row shows **"add-ons: $X/night"** so users can still see the cost of inclusions, and the price filter treats the row as unknown.
- Shareholder credit tiers (per stateroom, USD; verified 2026-11-14):

| Parent | Short | Mid | Long | Notes |
|---|---|---|---|---|
| Carnival Corp (CCL/CUK) | ≤6 days $50 | 7–13 $100 | 14+ $250 | Valid for sailings **through Dec 31 2026**; reviewed annually. Not usable for casino or gratuities. Brands in scope: Carnival, Princess, HAL, Seabourn, Cunard |
| Royal Caribbean Group (RCL) | ≤5 nights $50 | 6–13 $100 | 14+ $250 | $1,000 world cruise. Bookings on/after Jun 1 2023. Not for service charges or pre-purchased items. RCI + Celebrity confirmed; Silversea unconfirmed |
| NCLH | ≤6 days $50 | 7–14 $100 | 15+ $250 | Not for service charges or pre-purchased items. NCL, Oceania, Regent |

- **Assumption (shown in tooltip):** the credit is fully used on eligible onboard spend. On RCL/NCLH it can't pay for pre-purchased packages, so it effectively offsets onboard purchases. v2 may cap it.

### 5.3 Bundle optimizer

For each row, compute à-la-carte add-on cost and the cost of each applicable bundle that satisfies the user's selections; take the minimum and label which one was chosen (e.g. "cheapest via Have It All"). This matters because bundles are often cheaper than buying the items separately, and Celebrity sells the "All Included" fare by default in the US.

### 5.4 Sanity example (illustrative inputs, not live prices)

7 nights, 2 guests: a $150 mainstream fare + $20 gratuities + $85 drinks + $20 Wi-Fi + one $60 specialty dinner = **$283.57/pp/night** (add-ons = 89% of fare), versus a $290 fully-inclusive fare. A $100 shareholder credit = **$7.14/pp/night** (≈5% of a $150 fare).

---

## 6. Filters, sorting, score

### 6.1 Filters (v1)

| Filter | Control | Semantics |
|---|---|---|
| Line / segment | Multi-select chips | OR within, AND across |
| Cabin type | Multi-select (`tier_type`) | OR |
| Max all-in $/pp/night | Slider | ≤ |
| Min ship size (GT) | Slider, with "bigger = less motion" hint | ≥ |
| Included dining | Dropdown (§4.4) | at least |
| Private suite restaurant | Checkbox | = 1 |
| Gratuities included | Checkbox | gratuity_pppd = 0 |
| Adults-only ship | Checkbox | min_age ≥ 18 |
| Cabin perks | Checkboxes: laundry (any / unlimited), butler, concierge, private lounge, private sundeck/pool, priority boarding | = 1 |
| Ship amenities | Checkboxes: pickleball, sports court, running track, self-service laundry, thermal suite, adults-only pool, kids club | = 1 / ≠ none |
| Unknowns | Toggle: include / exclude | Applies to every active filter |

### 6.2 Sorting

Any numeric column, ascending/descending: all-in price, GT, space ratio, year built, cabin sq ft, specialty restaurants, CDC score, score.

### 6.3 Weighted score

- User sets weights 0–5 on: **all-in price** (lower better), **GT**, **newness** (year built, moved halfway to the last major refit, D91), **space ratio**, **cabin sq ft**, **specialty restaurants**, **CDC score**.
- Each metric is converted to a **percentile rank within the currently filtered rows** (0–100; price inverted), then `score = Σ(wᵢ·pᵢ) / Σwᵢ` over the metrics **known for that row**.
- The row shows "based on k of n metrics" and a hover breakdown. No hidden weights. Defaults: price 3, everything else 1.

---

## 7. UX spec

- **Layout:** filter drawer (left on desktop, bottom sheet on mobile) · input bar on top (trip length, shareholder, add-ons) · results as a table (≥900px) or cards (<900px).
- **Row content:** Ship · Line · Tier name · tier-type badge · **all-in $/pp/night** with expandable breakdown · GT · year · cabin sq ft · perk icons · score · "Find sailings →" (line's official ship page).
- **URL state:** every input, filter, sort and weight is encoded in the query string, so links are shareable.
- **Footer:** `Data last updated <timestamp>`, sources page, price-source attribution, disclaimer ("policies change; verify with the line before booking").
- **Accessibility:** keyboard-operable controls, labels on every input, WCAG AA contrast, light/dark themes.
- **Performance budget:** ≤1,500 rows, `data.json` ≤ 500 KB gzipped, filter response < 50 ms on a mid-range phone.

---

### 7.1 Modes

All three modes read and write the **same state** (inputs, filters, weights) and use the same filter/score/price engine, so the same answers always give the same results. The active mode is in the URL (`mode=simple|detailed|wizard`). Switching modes keeps state.

| | Simple | Detailed | Help me choose (wizard, default) |
|---|---|---|---|
| For | Most visitors | Power users, analysts | First-time cruisers, undecided |
| Controls | Cabin type, guests, 3 toggles; the rest under "More options" | Every filter, weights, sort | One question per screen |
| Results | One card per ship (D48), 12 ships at a time, quick sorts | Table/cards per cabin, full breakdown, 8 sorts | Top 5 ships + "Show 5 more", priority chips, sort, "See all" |

**Simple mode controls** (D43): visible: cabin (Inside / Ocean view / Balcony / Suite) · guests · toggles adults only, tips included, free Wi-Fi · budget (Any / $200 / $400 / $800, shown only once fares exist). Under "More options": trip length · included dining · shareholder ticker · drinks package · less motion (≥120k GT) · "Rank for" presets (D46; no sliders, D45). Menus carry their own wording ("4 guests", "Any dining") instead of labels. If filters set elsewhere can't be shown in Simple, a one-line note shows how many and offers "Clear".

Cabin mapping in Simple: Inside = `interior`; Ocean view = `oceanview`; Balcony = `balcony`, `junior_suite`, `perk_class`; Suite = `suite`, `top_suite`.

**Wizard decision tree** (D66; in the quiz every "filter" below is scored, never applied: a missed answer costs 15, budget 5–40, D77; questions skip based on earlier answers; "→ axis" = compass position the answer votes for, averaged per axis):

| # | Question | Shown when | Sets |
|---|---|---|---|
| 1 | Are any kids coming? (yes / no) | always | yes → `kids_club` amenity, Family 10 |
| 2 | How many people will share one cabin? | kids coming | guests per cabin |
| 2b | Do you need a wheelchair-accessible cabin? (yes / no, D85) | once counts exist | yes → `accessible_cabins` answer: a ship with none −15 |
| 3 | How do you feel about kids on board? (adults only / a grown-up feel, a few are fine / doesn't matter) | no kids | adults-only → Adults 95; grown-up → Adults 70 (D83); both counted twice (D75) |
| 4 | What should the ship feel like? (lively and late / fun, not wild / calm and grown-up) | always | line `nightlife`, counted twice (D88) / nothing (D83) / Action 10 (+ Adults 80 without kids) |
| 4b | What's your style in the evening? (dress up / smart casual / relaxed, D82) | once dress codes exist | dress up −20 per step below formal; relaxed −15 per step above none (line `formality` 0-3) |
| 5 | Is the ship the destination, or the places you visit? | always | ship → Size 85 + Action 80; places → Size 15 |
| 6 | Where would you like to go? (multi, incl. Hawaii and South America) | always | regions (untagged ships lose 20, D72) |
| 7 | How much does the food matter? (a highlight / good is enough) | always | a highlight → All-inclusive 85 |
| 8 | Which kinds of cruise line appeal to you? (multi, D78) | always | lines of kinds not picked score −15 (nothing hidden); skip = all even |
| 9 | What kind of cabin? | always | the least cabin that will do (`minCabin`, D86): a better one is a match, a lesser one −15; suite → Suite 90; inside → nothing |
| 10 | Which suite perks matter? (multi) | suite | perk filters |
| 11 | What do you usually drink? | always | drinks input |
| 12 | Do you need Wi-Fi? (rather included / will pay / no) | always | Wi-Fi input; rather included → a Wi-Fi-included term in the fit, no filter (D70, D74) |
| 13 | What can you spend per person, per night, all-in? | always | max price ×1.15 (D64) + price weight; ≤$200 → Budget 15, $400–800 → Budget 75, more than $800 → Budget 90, no cap (D71) |
| 14 | Do you get seasick? (yes, easily / no, or only a little) | always | size weight; easily → Size 85 (no size filter) |
| 15 | Anything you want on the ship? (multi) | always | amenity filters; a new or refitted ship → Brand-new 85 (D69) |
| 16 | Anything for the kids? (multi) | kids coming | amenity filters |
| 17 | Own 100+ shares of a cruise company? (multi) | always | tickers |

Results: the "Your kind of cruise" card (D63), "Every cruise line" (top 8, then "Show all", D86) with each line's %, what it misses and compare-two (D76, D77), then ships by match with at most two per line leading (D68), the compass panel, "Your answers" with Change links, and "Adjust your compass" sliders. Nothing is ever empty: every ship is scored (D77).

## 8. Architecture

```
roadmap.md
README.md
data/                 # source of truth (CSV)
  lines.csv  bundles.csv  tiers.csv  ship_classes.csv  ships.csv  prices.csv
  raw/                # raw price exports — gitignored (licensing, §9.2)
scripts/
  build.py            # validate CSVs → derive fields → docs/data.json (+ last_updated)
  import_prices.py    # raw price export → data/prices.csv (median per ship×tier)
docs/                 # GitHub Pages root (static)
  index.html  styles.css  data.json  pricing.js
  app.js              # bootstrap + mode switch
  js/dom.js           # auto-escaping html`` template, single DOM sink
  js/state.js         # defaults, URL encode/decode, constants
  js/engine.js        # filters, percentile score, compute (shared by all modes)
  js/views/*.js       # simple, detailed, wizard
```

- No framework, no runtime dependencies; Python 3 standard library only for scripts.
- Fetchers (`fetch_cdc.py`, `fetch_wikidata.py`) write dated snapshots to `data/snapshots/` (committed). Curated facts live in `data/curated/*.csv`. `build.py` is a pure function of those inputs.
- `pricing.js` is the single pricing engine for the site; `scripts/pricing.py` mirrors it for analysis, and `tests/test_pipeline.py` checks both agree on 432 input combinations.
- `build.py` fails on validation errors: unknown enum values, out-of-range numbers (GT 1,000–260,000; year 1985–2027; $ ≥ 0), broken foreign keys, missing `source_urls`/`last_verified`, or a tier with no `tier_type`.
- `build.py` prints a coverage report (% known per field per line), so gaps are visible before publishing.
- Hosting: GitHub Pages from `/docs` (enable in repo Settings → Pages).

---

## 9. Data sourcing

### 9.1 Source priority

1. Line's official pages: fare/inclusion FAQs, suite program pages, deck plans, ship fact sheets
2. Parent company investor-relations pages (shareholder benefits)
3. CDC Vessel Sanitation Program Green Sheet (public domain)
4. Wikipedia / Wikidata for ship specs (seed only; attribute CC BY-SA / CC0)
5. Reputable trade press (Cruise Critic news, Travel Market Report) for change dates
6. Forums and blogs: leads only, never the sole source

Measured on 2026-11-14: Wikidata has 640 active cruise-ship items, with GT on 76% and capacity on 70%, but operator tagging is weak (e.g. only 1 of Virgin's 4 ships and 2 of Oceania's 8 are complete). So Wikidata is a seed, and every ship gets checked against the line's fact sheet.

### 9.2 Prices (source TBD at M4; CruisePlum optional)

- Whatever the source, prices enter only through `scripts/import_prices.py` → `data/prices.csv` with a `source` column.
- If CruisePlum is used: the user loads data manually. Its `robots.txt` disallows `/data/` and the site sits behind a Cloudflare bot challenge, so **no automated scraping**.
- **Licensing:** a manual export isn't a licence to republish. The public site and public repo publish **only derived medians** per ship × tier, with attribution; raw exports stay in gitignored `data/raw/`. Their terms couldn't be read (Cloudflare blocked access) and need a manual check before launch.
- **Import format needed** (one row per sailing × cabin category):
  `line, ship, sail_date, nights, cabin_category, price_pp, currency, includes_taxes, fare_basis, export_date`
  `import_prices.py` maps `cabin_category` → `tier_id` via a mapping table (`data/category_map.csv`).

---

## 10. Milestones

| Milestone | Deliverable | Done when |
|---|---|---|
| **M0 Spec** ✅ | This document | Signed off 2026-11-14 |
| **M1 Vertical slice** ✅ | Pipeline, three modes, Celebrity end-to-end | Done 2026-11-14 |
| **M2 Line policies + tiers** ✅ | `lines.csv`, `tiers.csv`, `bundles.csv` for all 19 lines | Done 2026-11-14: gratuity 99%, drinks 99%, Wi-Fi 97%, dining 100% known; `max_guests` and cabin sizes deferred to M3 |
| **M3 Ships + amenities** (in progress) | Done 2026-11-14: cabin sizes 77% of rows, `max_guests` 50%, guests-per-cabin filter, D35 attractions (slides 45 ships, splash 49, mini golf 31). 2026-11-14 amenity passes (D51): running track 77% of ships, slides 63%, adults-only pool 63%, pickleball 53%, sports court 54%, splash 50%, thermal 45%, covered pool 44%, promenade 24%. Left: promenade and covered-pool "no" values (lines rarely publish them), pickleball on MSC/Viking/Disney/Princess Grand class, luxury-line amenities; Explora III | All ships have GT/pax/year (done: 207/207); amenity coverage ≥ 80% |
| **M4 Fares + regions** | User's CruisePlum export → `import_prices.py` (fares) + ship region/home-port tags | ≥ 70% of rows priced; regions on ≥ 90% of ships |
| **M5 Features** | Must/Nice controls, presets, sleeps-N filter, CDC outbreak history, shortlist + compare, "what changed" feed, methodology + coverage page, report-an-error link, stale badge, monthly CDC refresh Action | Each feature covered by an e2e check |
| **M6 QA + launch** | 10% random audit against sources, link check, Lighthouse ≥ 90, repo public, Pages live | Audit error rate < 5%; site public |

## 11. Open questions

Resolved 2026-11-14 → see D14–D20. Remaining:

1. **CruisePlum export format (M4):** user will export and share. Needed columns: ship, sail date, nights, cabin category, price, and ideally taxes/fees flag, itinerary region and departure port (regions come from this file, D25).
2. **Silversea shareholder coverage:** confirm with RCG Investor Relations; until then `unknown`.

## 12. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Inclusions and gratuities change (Virgin 2025, Viking 2026, Carnival Apr 2026, Princess Mar 2026, HAL Jun 2026) | Wrong all-in prices | Per-row `last_verified`; one-time snapshot clearly dated; v2 refresh job |
| Price basis ambiguity (bundled vs cruise-only fares) | Double-counting add-ons | `fare_basis` on every price row; optimizer subtracts covered items |
| GT is a crude seasickness proxy | Over-promising comfort | Label it "bigger generally = less motion"; motion also depends on route, length, cabin location (low/midship) |
| Space ratio is a heuristic, not a validated crowding measure | Misleading precision | Display-only with an explanatory tooltip |
| Shareholder credit restrictions | Overstated savings | Tooltip on assumptions; date-limited (CCL through 2026) |
| MSC gratuity varies by region | Wrong gratuity | Store the US/Caribbean rate; note it in the tier |
| Amenity data gaps | Filters hide good options | Unknown toggle; coverage report; class-level defaults |
| Price-source licensing | Takedown/legal | Medians only, attribution, raw kept private; check terms before launch |
| No price source yet | Price filter/score unusable | Add-on cost still shown; M4 decides source |

---

## Appendix A — Seed facts collected 2026-11-14 (to verify at M2)

**Gratuities, $/person/day (US)** — two 2026 guides; conflicts flagged ⚠

| Line | Standard | Suite / perk class | Note |
|---|---|---|---|
| Royal Caribbean | 18.50 | 21.00 | |
| Carnival | 17.00 | 19.00 | From Apr 2 2026 |
| NCL | 20.00 | 25.00 (Haven & suites) | |
| MSC | 16.00 | 20.00 (Yacht Club) | Caribbean/US rate |
| Disney | 16.00 | 27.25 (Concierge) | |
| Virgin | 20 prepaid / 22 onboard | same | Unbundled Oct 7 2025 |
| Celebrity | 18.00 | 19 Concierge/AquaClass; 23 Retreat | |
| Princess | 18.00 | 19 mini-suite/Club; 20 suites | From Mar 8 2026; in Plus/Premier bundles |
| Holland America | 17 or 18 ⚠ | 19 or 20 ⚠ | One source: +$1 from Jun 1 2026 |
| Viking | 20.00 | 20.00 | Discretionary; from Jan 1 2026 |
| Oceania, Regent, Silversea, Seabourn, Explora | included | included | Spa excluded |
| Cunard, Azamara, Ritz-Carlton, Crystal | ⚠ TBD | | |

**Bundles** (blog-sourced unless noted; verify): HAL Have It All $60/pp/day before summer 2027, $65 after (official page); Princess Plus $70 / Premier $105 from Oct 13 2026 ($75/$110 on Sun/Star Princess); Celebrity All Included ~$90 Classic ⚠; NCL More at Sea ⚠ unclear.

**Suite laundry examples** (official): Celebrity Retreat — laundry & pressing from **Royal Suite and above** only; Royal Caribbean — laundry listed for **Star Class** (top tier) only; Princess — Reserve Collection **suites** include laundry, mini-suites don't. NCL Haven: "expedited laundry" (Cruise Critic) ⚠.

### Sources
- Carnival Corp shareholder benefit — https://www.carnivalcorp.com/investors/shareholder-information/shareholder-benefit/
- RCG shareholder FAQ — https://rclinvestor.com/faqs/shareholder-benefit
- NCLH shareholder benefits — https://www.nclhltd.com/investors/shareholder-benefits
- Gratuities 2026 — https://www.gocruisetravel.com/en/guides/cruise-gratuities-comparison-2026 · https://eatsleepcruise.com/cruise-gratuities-explained/
- Virgin VoyageFair Choices — https://www.cruisecritic.com/news/virgin-voyages-structures-fares-into-three-options-removes-gratuities
- Viking $20 notice — https://boards.cruisecritic.com/topic/3069051-gratuitiesdaily-service-charge-increasing/page/3/
- HAL Have It All — https://www.hollandamerica.com/en/us/cruise-deals/have-it-all
- Celebrity Retreat — https://www.celebritycruises.com/things-to-do-onboard/staterooms/suite-class
- Royal Suite Class — https://www.royalcaribbean.com/gbr/en/faq/questions/what-are-the-benefits-of-royal-suite-class
- Princess Reserve Collection — https://www.princess.com/staterooms/reserve-collection
- CDC VSP Green Sheet — https://wwwn.cdc.gov/inspectionquerytool/InspectionGreenSheetRpt.aspx
- What cruisers weigh (research summary): CLIA via NerdWallet https://www.nerdwallet.com/travel/learn/cruise-demand-record · TMR 2025 https://www.travelmarketreport.com/media/Outlooks/OceanCruiseOutlook2025.pdf · Zhang, Ye, Song & Liu (2015) *Current Issues in Tourism* 18(5):450–464 · Hosany & Witham (2010) *Journal of Travel Research* 49(3):351–364
