/* Prisma Sky date picker: dates always show as mm/dd/yyyy.
 *
 * A browser's own date box shows the date the way the device's language says
 * (a Raspberry Pi set to English (UK) shows 20/12/2026, some show 2026-12-20),
 * so Prisma Sky uses this picker everywhere instead. Dates are still stored
 * as YYYY-MM-DD.
 *
 * Plain ES5 so it runs on old iPads (iOS 9).
 *
 *   PrismaDate.mdy('2026-12-20')            -> '12/20/2026'
 *   PrismaDate.open('2026-12-20', { weekStart: 0, clear: true, onPick: function (iso) {} })
 *
 * Times work the same way, in 12-hour or 24-hour form (Settings → Clock):
 *   PrismaDate.time('13:30', true)          -> '1:30 PM'
 *   PrismaDate.openTime('13:30', { h12: true, onPick: function (hhmm) {} })
 */
(function () {
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m + 1) + '-' + pad(d); }
  function parse(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null;
  }
  function mdy(v) { var p = parse(v); return p ? pad(p.m + 1) + '/' + pad(p.d) + '/' + p.y : ''; }
  function fmtTime(v, h12) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(v || ''));
    if (!m) return '';
    var h = +m[1];
    if (!h12) return pad(h) + ':' + m[2];
    return (h % 12 || 12) + ':' + m[2] + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function today() { var t = new Date(); return iso(t.getFullYear(), t.getMonth(), t.getDate()); }

  var css = '' +
    '#dpk{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2000;background:rgba(0,0,0,.45);display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-align:center;-webkit-align-items:center;align-items:center;-webkit-box-pack:center;-webkit-justify-content:center;justify-content:center;font-family:inherit}' +
    '#dpk .dp{background:var(--surface,var(--panel,#fff));color:var(--text,#1d2433);border-radius:18px;box-shadow:0 18px 60px rgba(0,0,0,.35);padding:14px;width:22rem;max-width:94vw;-webkit-user-select:none;user-select:none}' +
    '#dpk .dp-h{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-align:center;-webkit-align-items:center;align-items:center;margin-bottom:8px}' +
    '#dpk .dp-t{-webkit-box-flex:1;-webkit-flex:1;flex:1;text-align:center;font-weight:700;font-size:1.15rem}' +
    '#dpk .dp-b{cursor:pointer;min-width:2.6rem;height:2.6rem;line-height:2.6rem;text-align:center;border-radius:10px;font-size:1.2rem;color:var(--accent,#5b7cfa)}' +
    '#dpk .dp-g{display:table;width:100%;border-collapse:separate;border-spacing:3px;table-layout:fixed}' +
    '#dpk .dp-r{display:table-row}' +
    '#dpk .dp-w,#dpk .dp-d{display:table-cell;text-align:center;vertical-align:middle}' +
    '#dpk .dp-w{font-size:.75rem;opacity:.6;padding:4px 0;font-weight:600}' +
    '#dpk .dp-d{cursor:pointer;height:2.6rem;border-radius:10px;font-size:1.05rem}' +
    '#dpk .dp-d.o{opacity:.35}' +
    '#dpk .dp-d.t{box-shadow:inset 0 0 0 2px var(--accent,#5b7cfa)}' +
    '#dpk .dp-d.s{background:var(--accent,#5b7cfa);color:#fff;font-weight:700}' +
    '#dpk .dp-b:active,#dpk .dp-d:active,#dpk .dp-f span:active{background:rgba(127,127,127,.2)}' +
    '#dpk .dp-f{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-box-pack:justify;-webkit-justify-content:space-between;justify-content:space-between;margin-top:10px}' +
    '#dpk .dp-f span{cursor:pointer;padding:10px 14px;border-radius:10px;font-weight:600;color:var(--accent,#5b7cfa)}' +
    '#dpk .dp-yrs{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;max-height:16rem;overflow-y:auto;-webkit-overflow-scrolling:touch}' +
    '#dpk .dp-yrs span{cursor:pointer;width:25%;text-align:center;padding:12px 0;border-radius:10px}' +
    '#dpk .dp-yrs span.s{background:var(--accent,#5b7cfa);color:#fff;font-weight:700}' +
    '#dpk .tp-now{text-align:center;font-size:2rem;font-weight:800;margin:2px 0 10px;font-variant-numeric:tabular-nums}' +
    '#dpk .tp-l{font-size:.75rem;font-weight:700;opacity:.6;margin:8px 2px 4px;text-transform:uppercase;letter-spacing:.04em}' +
    '#dpk .tp-g{display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;margin:0 -2px}' +
    '#dpk .tp-g span{cursor:pointer;width:16.666%;-webkit-box-sizing:border-box;box-sizing:border-box;border:2px solid transparent;background-clip:padding-box;text-align:center;padding:9px 0;border-radius:12px;font-size:1.05rem;font-variant-numeric:tabular-nums}' +
    '#dpk .tp-g span.s{background-color:var(--accent,#5b7cfa);color:#fff;font-weight:700}' +
    '#dpk .tp-ap{display:-webkit-box;display:-webkit-flex;display:flex;margin-top:8px}' +
    '#dpk .tp-ap span{cursor:pointer;-webkit-box-flex:1;-webkit-flex:1;flex:1;text-align:center;padding:10px 0;border-radius:12px;font-weight:700;background:rgba(127,127,127,.12);margin:0 3px}' +
    '#dpk .tp-ap span.s{background:var(--accent,#5b7cfa);color:#fff}' +
    '#dpk .dp-f span.go{background:var(--accent,#5b7cfa);color:#fff}';
  var styled = false, box = null, st = null;

  function close() {
    if (box && box.parentNode) box.parentNode.removeChild(box);
    box = null; st = null;
  }
  function drawTime() {
    var h = st.h, mi = st.mi, h12 = st.h12, out = '<div class="tp-now">' + fmtTime(pad(h) + ':' + pad(mi), h12) + '</div><div class="tp-l">Hour</div><div class="tp-g">', i;
    if (h12) for (i = 1; i <= 12; i++) out += '<span data-dp="th" data-v="' + i + '"' + ((h % 12 || 12) === i ? ' class="s"' : '') + '>' + i + '</span>';
    else for (i = 0; i < 24; i++) out += '<span data-dp="th" data-v="' + i + '"' + (h === i ? ' class="s"' : '') + '>' + pad(i) + '</span>';
    out += '</div>';
    if (h12) out += '<div class="tp-ap"><span data-dp="tap" data-v="am"' + (h < 12 ? ' class="s"' : '') + '>AM</span><span data-dp="tap" data-v="pm"' + (h >= 12 ? ' class="s"' : '') + '>PM</span></div>';
    out += '<div class="tp-l">Minutes</div><div class="tp-g">';
    for (i = 0; i < 60; i += 5) out += '<span data-dp="tm" data-v="' + i + '"' + (mi === i ? ' class="s"' : '') + '>:' + pad(i) + '</span>';
    out += '</div><div class="dp-f"><span data-dp="close">Cancel</span><span class="go" data-dp="tdone">Done</span></div>';
    box.firstChild.innerHTML = out;
  }
  function draw() {
    if (st.time) return drawTime();
    var ws = st.weekStart || 0, y = st.y, m = st.m, h = '';
    if (st.years) {
      h += '<div class="dp-h"><span class="dp-t">Pick a year</span></div><div class="dp-yrs" id="dp-yrs">';
      var now = new Date().getFullYear();
      for (var yy = now + 10; yy >= 1900; yy--) h += '<span data-dp="year" data-v="' + yy + '"' + (yy === y ? ' class="s"' : '') + '>' + yy + '</span>';
      h += '</div><div class="dp-f"><span data-dp="back">Back</span><span></span></div>';
    } else {
      h += '<div class="dp-h"><span class="dp-b" data-dp="prev" aria-label="Previous month">&#8249;</span>' +
        '<span class="dp-t dp-b" data-dp="years" style="color:inherit">' + MONTHS[m] + ' ' + y + ' &#9662;</span>' +
        '<span class="dp-b" data-dp="next" aria-label="Next month">&#8250;</span></div><div class="dp-g"><div class="dp-r">';
      for (var i = 0; i < 7; i++) h += '<span class="dp-w">' + DAYS[(i + ws) % 7] + '</span>';
      h += '</div>';
      var first = new Date(y, m, 1), off = (first.getDay() - ws + 7) % 7, t = today();
      var d = new Date(y, m, 1 - off);
      for (var r = 0; r < 6; r++) {
        h += '<div class="dp-r">';
        for (var c = 0; c < 7; c++) {
          var v = iso(d.getFullYear(), d.getMonth(), d.getDate());
          h += '<span class="dp-d' + (d.getMonth() !== m ? ' o' : '') + (v === t ? ' t' : '') + (v === st.value ? ' s' : '') + '" data-dp="pick" data-v="' + v + '">' + d.getDate() + '</span>';
          d.setDate(d.getDate() + 1);
        }
        h += '</div>';
      }
      h += '</div><div class="dp-f"><span data-dp="today">Today</span>' +
        (st.clear ? '<span data-dp="clear">Clear</span>' : '') + '<span data-dp="close">Cancel</span></div>';
    }
    box.firstChild.innerHTML = h;
    if (st.years) {
      var sel = box.querySelector('.dp-yrs .s'), list = document.getElementById('dp-yrs');
      if (sel && list) list.scrollTop = sel.offsetTop - list.offsetTop - 96;
    }
  }
  function pick(v) { var cb = st && st.onPick; close(); if (cb) cb(v); }
  function act(el) {
    var a = el.getAttribute('data-dp');
    if (a === 'prev') { st.m--; if (st.m < 0) { st.m = 11; st.y--; } draw(); }
    else if (a === 'next') { st.m++; if (st.m > 11) { st.m = 0; st.y++; } draw(); }
    else if (a === 'years') { st.years = true; draw(); }
    else if (a === 'year') { st.y = +el.getAttribute('data-v'); st.years = false; draw(); }
    else if (a === 'back') { st.years = false; draw(); }
    else if (a === 'pick') pick(el.getAttribute('data-v'));
    else if (a === 'today') pick(today());
    else if (a === 'clear') pick('');
    else if (a === 'close') close();
    else if (a === 'th') { var v = +el.getAttribute('data-v'); st.h = st.h12 ? (v % 12) + (st.h >= 12 ? 12 : 0) : v; draw(); }
    else if (a === 'tap') { var pm = el.getAttribute('data-v') === 'pm'; if (pm && st.h < 12) st.h += 12; if (!pm && st.h >= 12) st.h -= 12; draw(); }
    else if (a === 'tm') { st.mi = +el.getAttribute('data-v'); draw(); }
    else if (a === 'tdone') pick(pad(st.h) + ':' + pad(st.mi));
  }
  function open(value, opts) {
    opts = opts || {};
    var p = parse(value) || parse(opts.around) || parse(today());
    show({ y: p.y, m: p.m, value: parse(value) ? String(value).slice(0, 10) : '', weekStart: opts.weekStart || 0, clear: !!opts.clear, onPick: opts.onPick, years: false });
  }
  function openTime(value, opts) {
    opts = opts || {};
    var m = /^(\d{1,2}):(\d{2})/.exec(String(value || '')) || [0, 9, 0];
    show({ time: true, h: Math.min(23, +m[1]), mi: Math.min(59, +m[2]), h12: !!opts.h12, onPick: opts.onPick });
  }
  function show(state) {
    if (!styled) { var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); styled = true; }
    close();
    st = state;
    box = document.createElement('div');
    box.id = 'dpk';
    box.innerHTML = '<div class="dp"></div>';
    var downOnBg = false;
    // Taps: handle on touchend (fast on iPads) and on click (mouse), without doing both.
    var lastTouch = 0;
    function target(e) {
      var el = e.target;
      while (el && el !== box) { if (el.getAttribute && el.getAttribute('data-dp')) return el; el = el.parentNode; }
      return el === box ? box : null;
    }
    var tStart = null;
    box.addEventListener('touchstart', function (e) { var t = e.touches[0]; tStart = { x: t.clientX, y: t.clientY }; downOnBg = e.target === box; }, false);
    box.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0];
      if (!tStart || Math.abs(t.clientX - tStart.x) > 12 || Math.abs(t.clientY - tStart.y) > 12) return;
      var el = target(e);
      lastTouch = new Date().getTime();
      if (!el) return;
      e.preventDefault();
      // Act a moment later, after the page's own touch handling has seen this
      // tap land on the picker (so nothing underneath it gets tapped too).
      setTimeout(function () {
        if (el === box) { if (downOnBg) close(); return; }
        act(el);
      }, 0);
    }, false);
    // Let the year list scroll even where the page blocks scrolling.
    box.addEventListener('touchmove', function (e) { e.stopPropagation(); }, false);
    box.addEventListener('mousedown', function (e) { downOnBg = e.target === box; }, false);
    box.addEventListener('click', function (e) {
      e.stopPropagation();
      if (new Date().getTime() - lastTouch < 700) return;
      var el = target(e);
      if (!el) return;
      if (el === box) { if (downOnBg) close(); return; }
      act(el);
    }, false);
    document.body.appendChild(box);
    draw();
  }
  function onKey(e) { if (box && (e.key === 'Escape' || e.keyCode === 27)) close(); }
  document.addEventListener('keydown', onKey, false);

  window.PrismaDate = { open: open, openTime: openTime, time: fmtTime, close: close, mdy: mdy, isOpen: function () { return !!box; } };
})();
