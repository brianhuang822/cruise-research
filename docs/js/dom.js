// Safe HTML: every ${value} in html`` is escaped unless it is itself html`` output.
// mount()/append() are the only places markup enters the DOM.

const RAW = Symbol('raw');
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escape = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const trusted = (s) => ({ [RAW]: s });

function part(v) {
  if (v == null || v === false) return '';
  if (Array.isArray(v)) return v.map(part).join('');
  if (typeof v === 'object' && RAW in v) return v[RAW];
  return escape(v);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => { out += part(v) + strings[i + 1]; });
  return trusted(out);
}

const fragment = (markup) => document.createRange().createContextualFragment(part(markup));

// Re-rendering replaces the focused control, which drops keyboard and screen-reader users at the top of the page. Find
// the same control in the new markup, by its id or the data attribute that names it, and focus it again (D86).
const FOCUS_KEYS = ['cmp', 'any', 'axis', 'edit', 'preset', 'v', 'weight'];
function focusKey(el) {
  const a = document.activeElement;
  if (!a || a === el || !el.contains?.(a)) return null;
  if (a.id) return `#${CSS.escape(a.id)}`;
  const line = a.closest('details[data-line]');
  if (a.matches('summary') && line) return `details[data-line="${CSS.escape(line.dataset.line)}"] > summary`;
  const parts = [...FOCUS_KEYS, 'level'].filter((k) => a.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(a.dataset[k])}"]`);
  return parts.length ? parts.join('') : null;
}

export function mount(el, markup) {
  const key = focusKey(el);
  el.replaceChildren(fragment(markup));
  if (key) el.querySelector(key)?.focus({ preventScroll: true });
}

export const append = (el, markup) => el.append(fragment(markup));
export const $ = (id) => document.getElementById(id);
