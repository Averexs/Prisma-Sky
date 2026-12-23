// --- PSIcon: draws Phosphor icons in one colour (the text colour). Plain ES5 so
// it runs on old iPads. Each icon's shape is added to a hidden <svg> the first
// time it's used, then drawn with <use>, so a page only carries the icons it shows.
var NS = 'http://www.w3.org/2000/svg', XL = 'http://www.w3.org/1999/xlink';
var sheet = null, made = {};
function strip(e) { return String(e || '').replace(/[\uFE0F\u200D]|\uD83C[\uDFFB-\uDFFF]/g, ''); }
function ensure(name) {
  var id = 'i-' + name;
  if (made[id]) return id;
  var d = P[name];
  if (!d) return null;
  if (!sheet) {
    sheet = document.createElementNS(NS, 'svg');
    sheet.setAttribute('aria-hidden', 'true');
    sheet.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
    (document.body || document.documentElement).appendChild(sheet);
  }
  var sym = document.createElementNS(NS, 'symbol');
  sym.setAttribute('id', id);
  sym.setAttribute('viewBox', '0 0 256 256');
  var p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  sym.appendChild(p);
  sheet.appendChild(sym);
  made[id] = 1;
  return id;
}
// Extra icons (from the picker's full set) can be added at run time.
function add(name, d) { if (!P[name]) P[name] = d; }
function svg(name, cls) {
  var id = ensure(name) || ensure('circle');
  return '<svg class="ic' + (cls ? ' ' + cls : '') + '" fill="currentColor" aria-hidden="true" focusable="false"><use xlink:href="#' + id + '" href="#' + id + '"></use></svg>';
}
// The icon name for an icon someone picked: "ph:name" (2.0 and later), a bare
// Phosphor name, or an emoji from before 2.0 (shown as the closest icon).
function nameFor(v, fallback) {
  v = String(v || '');
  if (v.indexOf('ph:') === 0) v = v.slice(3);
  if (P[v]) return v;
  var e = EMOJI[strip(v)];
  if (e) return e;
  // first emoji of a longer string, e.g. "🛒 Groceries"
  var m = /^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\u2B00-\u2BFF\u2300-\u23FF])/.exec(v);
  if (m && EMOJI[strip(m[1])]) return EMOJI[strip(m[1])];
  return fallback || 'sparkle';
}
function user(v, cls, fallback) { return svg(nameFor(v, fallback), cls); }
window.PSIcon = { svg: svg, user: user, nameFor: nameFor, has: function (n) { return !!P[n]; }, add: add, picker: PICKER, emoji: EMOJI };
