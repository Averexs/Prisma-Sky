/* Prisma Sky admin console */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
let DB = null;
let APP_VERSION = '';
let section = location.hash.slice(1) || 'layout';

// ---------------------------------------------------------------- api
// 03/12/2015 (or 3/12/2015) → 2015-03-12; null if it isn't a real date
function parseMdy(v) {
  const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(String(v || ''));
  if (!m) return null;
  const mo = +m[1], d = +m[2], y = +m[3], dt = new Date(y, mo - 1, d);
  if (y < 1900 || dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
// 2015-03-12 → 03/12/2015 (dates are stored as YYYY-MM-DD)
function mdy(v) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? `${m[2]}/${m[3]}/${m[1]}` : (v || ''); }
// A number box made for touch: big − and + buttons, and a plain text box that only takes
// numbers (a browser number box has tiny arrows and loses "0." while you type a decimal).
function numBox(attrs, v, min, max, step) {
  return `<span class="numbox"><button type="button" class="nb-btn" data-nb="-1" aria-label="Less" tabindex="-1">−</button>` +
    `<input type="text" inputmode="decimal" autocomplete="off" ${attrs} value="${esc(v ?? '')}" data-min="${min ?? ''}" data-max="${max ?? ''}" data-step="${step && step !== 'any' ? step : 1}">` +
    `<button type="button" class="nb-btn" data-nb="1" aria-label="More" tabindex="-1">+</button></span>`;
}
function dateBtn(id, v) {
  return `<button type="button" class="datef" data-dpf="${id}">${v ? esc(PrismaDate.mdy(v)) : '<span class="ph">mm/dd/yyyy</span>'}<span class="cal">📅</span></button>`;
}
// Time boxes follow Settings → Clock (12- or 24-hour).
const h12 = () => !(DB && DB.settings && DB.settings.timeFormat === '24');
function timeBtn(id, v, inPair) {
  return `<button type="button" class="datef timef" data-tpf="${id}"${inPair ? ' data-pair="1"' : ''}>${v ? esc(PrismaDate.time(v, h12())) : '<span class="ph">' + (h12() ? '--:-- --' : '--:--') + '</span>'}<span class="cal">🕒</span></button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-tpf]');
  if (!b) return;
  e.preventDefault();
  const inp = document.getElementById(b.dataset.tpf);
  if (!inp) return;
  const pair = inp.dataset.t === 'datetime';
  PrismaDate.openTime(pair ? inp.value.slice(11, 16) : inp.value, { h12: h12(), onPick: v => {
    inp.value = pair ? (inp.value.slice(0, 10) || ymd(new Date())) + 'T' + v : v;
    b.innerHTML = esc(PrismaDate.time(v, h12())) + '<span class="cal">🕒</span>';
    if (pair) { const db = document.querySelector(`[data-dpf="${inp.id}"]`); if (db && db.querySelector('.ph')) db.innerHTML = esc(PrismaDate.mdy(inp.value.slice(0, 10))) + '<span class="cal">📅</span>'; }
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  } });
});
// Date boxes: tap to pick; keeps the hidden YYYY-MM-DD (or date + time) value up to date.
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-dpf]');
  if (!b) return;
  e.preventDefault();
  const inp = document.getElementById(b.dataset.dpf);
  if (!inp) return;
  const isDT = inp.dataset.t === 'datetime';
  PrismaDate.open(inp.value.slice(0, 10), { weekStart: (DB && DB.settings && DB.settings.weekStart) || 0, clear: !isDT, onPick: v => {
    if (isDT) {
      if (!v) return;
      inp.value = v + 'T' + (inp.value.slice(11, 16) || '09:00');
      const tb = document.querySelector(`[data-tpf="${inp.id}"]`);
      if (tb && tb.querySelector('.ph')) tb.innerHTML = esc(PrismaDate.time(inp.value.slice(11, 16), h12())) + '<span class="cal">🕒</span>';
    } else inp.value = v;
    b.innerHTML = v ? esc(PrismaDate.mdy(v)) + '<span class="cal">📅</span>' : '<span class="ph">mm/dd/yyyy</span><span class="cal">📅</span>';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  } });
});
function parseNum(s) { const t = String(s ?? '').trim().replace(',', '.'); if (t === '' || t === '-' || t === '.') return null; const n = Number(t); return isFinite(n) ? n : null; }
function nbClamp(el, n) {
  const min = el.dataset.min === '' ? -Infinity : Number(el.dataset.min), max = el.dataset.max === '' ? Infinity : Number(el.dataset.max);
  return Math.min(max, Math.max(min, n));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.nb-btn'); if (!b) return;
  e.preventDefault();
  const el = b.parentNode.querySelector('input'), step = Number(el.dataset.step) || 1;
  const cur = parseNum(el.value);
  const base = cur === null ? (el.dataset.min !== '' ? Number(el.dataset.min) : 0) : cur;
  const next = nbClamp(el, Math.round((base + Number(b.dataset.nb) * step) / step) * step);
  el.value = String(+next.toFixed(4));
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
});
// only number characters; out-of-range values snap back when you leave the box
document.addEventListener('input', e => {
  const el = e.target; if (!el.closest || !el.closest('.numbox')) return;
  const clean = el.value.replace(/[^0-9.,-]/g, ''); if (clean !== el.value) el.value = clean;
}, true);
document.addEventListener('focusout', e => {
  const el = e.target; if (!el.closest || !el.closest('.numbox')) return;
  const n = parseNum(el.value); if (n === null) return;
  const c = nbClamp(el, n); if (c !== n) { el.value = String(c); el.dispatchEvent(new Event('change', { bubbles: true })); }
}, true);

async function api(method, url, body) {
  const opts = { method, headers: {} };
  if (body instanceof FormData) opts.body = body;
  else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  const res = await fetch(url, opts);
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (res.status === 401 && url !== '/api/admin/login') { showLogin(); throw new Error('Please sign in'); }
  if (!res.ok) throw Object.assign(new Error((data && data.error) || 'Error ' + res.status), { data });
  return data;
}
async function reload() { DB = await api('GET', '/api/admin/db'); if (window.PrismaOSK) window.PrismaOSK.setMode(DB.settings.keyboard || 'auto'); applyLook(); }
// The admin wears the same look as the dashboard: light or dark (Auto follows
// this device's setting here), with the same accent color.
const LOOK_ACCENT = { sky: ['#8ab4ff', '#3b6ef5'], mint: ['#7ee0c3', '#0f9f7a'], amber: ['#ffb86b', '#d9691a'], violet: ['#c4a5ff', '#7c5cf0'], rose: ['#ff9fb6', '#d63d68'], graphite: ['#e6eaf2', '#1e293b'] };
const darkQuery = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
function applyLook(L) {
  L = L || (DB && DB.settings.look) || {};
  const mode = L.mode || 'auto';
  const dark = mode === 'dark' || (mode === 'auto' && darkQuery && darkQuery.matches);
  const P = LOOK_ACCENT[L.preset] || LOOK_ACCENT.sky;
  const accent = L.custom && /^#[0-9a-f]{6}$/i.test(L.accent || '') ? L.accent : P[dark ? 0 : 1];
  const r = parseInt(accent.slice(1, 3), 16), g = parseInt(accent.slice(3, 5), 16), b = parseInt(accent.slice(5, 7), 16);
  const st = document.documentElement.style;
  st.setProperty('--accent', accent);
  st.setProperty('--accent-soft', `rgba(${r},${g},${b},${dark ? 0.16 : 0.1})`);
  st.setProperty('--accent-text', (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#0b1020' : '#ffffff');
  document.body.classList.toggle('dark', dark);
  document.body.classList.toggle('light', !dark);
  const tc = document.querySelector('meta[name=theme-color]'); if (tc) tc.setAttribute('content', dark ? '#07090e' : '#eef1f6');
}
if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', () => applyLook());
applyLook();
function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.className = 'on' + (bad ? ' bad' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = '', 2600);
}
async function run(fn, okMsg) {
  try { const r = await fn(); if (okMsg) toast(okMsg); return r; }
  catch (e) { toast(e.message, true); throw e; }
}

// ---------------------------------------------------------------- back to the dashboard
// Opened from the dashboard's ⚙️ Settings button, or running as a home-screen
// app (no browser tabs): dashboard links go back in the same window.
const RETURN_TO_DASH = (function () {
  const fromDash = /[?&]from=dashboard\b/.test(location.search) || sessionStorage.getItem('ps_from_dash') === '1';
  const standalone = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  if (fromDash) try { sessionStorage.setItem('ps_from_dash', '1'); } catch (e) {}
  if (/[?&]from=dashboard\b/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  if (!fromDash && !standalone) return false;
  document.querySelectorAll('a[href="/"]').forEach(a => {
    a.removeAttribute('target');
    a.textContent = a.classList.contains('top-open') ? '← Dashboard' : '← Back to dashboard';
  });
  return true;
})();

// Login screen opened from the dashboard (e.g. someone tapped ⚙️ Settings on the
// kitchen iPad): go back to the dashboard after 30 seconds without typing.
const LOGIN_TIMEOUT_S = 30;
let loginTimer = null, loginLeft = LOGIN_TIMEOUT_S;
function showLoginCountdown() {
  const el = $('#login-timeout');
  el.textContent = 'Going back to the dashboard in ' + loginLeft + ' second' + (loginLeft === 1 ? '' : 's');
  el.classList.toggle('soon', loginLeft <= 10);
}
function startLoginTimeout() {
  if (!RETURN_TO_DASH) return;
  stopLoginTimeout();
  loginLeft = LOGIN_TIMEOUT_S;
  $('#login-timeout').classList.remove('hidden');
  showLoginCountdown();
  loginTimer = setInterval(() => {
    loginLeft--;
    if (loginLeft <= 0) { stopLoginTimeout(); location.href = '/'; return; }
    showLoginCountdown();
  }, 1000);
}
function resetLoginTimeout() { if (loginTimer) { loginLeft = LOGIN_TIMEOUT_S; showLoginCountdown(); } }
function stopLoginTimeout() { clearInterval(loginTimer); loginTimer = null; $('#login-timeout').classList.add('hidden'); }
['input', 'keydown', 'pointerdown', 'focusin'].forEach(t => $('#login').addEventListener(t, resetLoginTimeout));

// ---------------------------------------------------------------- auth
function showLogin() { $('#shell').classList.add('hidden'); $('#login').classList.remove('hidden'); $('#login-pw').focus(); startLoginTimeout(); }
$('#login-form').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('POST', '/api/admin/login', { password: $('#login-pw').value });
    stopLoginTimeout();
    $('#login').classList.add('hidden'); start();
  } catch (err) { $('#login-err').textContent = err.message; }
});
$('#logout').addEventListener('click', async () => { await api('POST', '/api/admin/logout'); location.reload(); });

// Sign out by itself after a stretch without a tap or keypress (Settings →
// Admin sign-out; 1 hour by default), so a guest can't wander into an admin
// page someone left open. While you're using the page, the sign-in is kept alive.
const idle = { ms: 0, last: Date.now(), ping: 0, timer: null };
function idleStart(minutes) {
  idle.ms = minutes > 0 ? minutes * 60000 : 0;
  idle.last = Date.now(); idle.ping = Date.now();
  clearInterval(idle.timer);
  if (idle.ms) idle.timer = setInterval(idleCheck, 15000);
}
function idleCheck() {
  if (!idle.ms || $('#shell').classList.contains('hidden')) return;
  if (Date.now() - idle.last < idle.ms) return;
  clearInterval(idle.timer); idle.timer = null;
  try { closeTerminal(); } catch (e) {}
  document.querySelectorAll('.dlg-bg').forEach(d => d.remove());
  fetch('/api/admin/logout', { method: 'POST' }).catch(() => {}).then(() => {
    const m = idle.ms / 60000;
    $('#login-err').textContent = 'Signed out after ' + (m % 60 ? m + ' minutes' : (m / 60) + (m === 60 ? ' hour' : ' hours')) + ' without use.';
    $('#login-pw').value = '';
    showLogin();
  });
}
function idleTouch() {
  if (!idle.ms || $('#shell').classList.contains('hidden')) return;
  idleCheck();
  if (!idle.timer) return;
  idle.last = Date.now();
  // Tell the server you're still here, at most every 5 minutes.
  if (Date.now() - idle.ping > 5 * 60000) { idle.ping = Date.now(); fetch('/api/admin/keepalive', { method: 'POST' }).catch(() => {}); }
}
['pointerdown', 'keydown', 'wheel', 'touchstart', 'input'].forEach(t => document.addEventListener(t, idleTouch, { capture: true, passive: true }));
// Timers pause while a tablet sleeps or the tab is hidden; check when it comes back.
document.addEventListener('visibilitychange', () => { if (!document.hidden) idleCheck(); });
window.addEventListener('focus', idleCheck);

// ---------------------------------------------------------------- helpers
const memberOpts = (blank = 'Everyone') => [['', blank]].concat((DB.members || []).map(m => [m.id, m.name]));
const memberById = id => DB.members.find(m => m.id === id);
const avatar = m => !m ? '' : m.photo ? `<span class="av photo" style="border-color:${esc(m.color)};background-image:url('${esc(m.photo)}')"></span>`
  : `<span class="av" style="background:${esc(m.color)};color:${inkOn(m.color)}">${esc(initials(m.name))}</span>`;
// Initials, as the dashboard shows them: "Emma" → E, "Mary Jo" → MJ.
function initials(name) { const w = String(name || '?').trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 1)).toUpperCase(); }
function inkOn(hex) { const h = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!h) return '#fff'; const n = parseInt(h[1], 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 165 ? '#0b1020' : '#fff'; }
const getPath = (o, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
function setPath(o, p, v) {
  const ks = p.split('.'); let cur = o;
  ks.slice(0, -1).forEach(k => { if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {}; cur = cur[k]; });
  cur[ks[ks.length - 1]] = v;
}
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dtLocal = ms => { const d = new Date(ms); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const fmtDT = ms => { const d = new Date(ms); return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + PrismaDate.time(`${pad(d.getHours())}:${pad(d.getMinutes())}`, h12()); };

/* Field definitions: { k: 'path.to.key', l: 'Label', t: type, ... }
   types: text, emoji, color, number, date, datetime, time, select, checkbox, textarea, weekdays, members, url, password */
function fieldHtml(f, obj) {
  if (f.show && !f.show(obj)) return '';
  let v = getPath(obj, f.k);
  if (v === undefined) v = f.def;
  const id = 'f_' + f.k.replace(/\./g, '_');
  const wide = f.wide || f.t === 'textarea' || f.t === 'members' ? ' wide' : '';
  let input;
  switch (f.t) {
    case 'checkbox':
      return `<div class="f${wide}"><label>&nbsp;</label><label class="check"><input type="checkbox" data-k="${f.k}" data-t="checkbox" ${v ? 'checked' : ''}> ${esc(f.l)}</label>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
    case 'select': {
      const opts = typeof f.o === 'function' ? f.o() : f.o;
      input = `<select id="${id}" data-k="${f.k}" data-t="${f.num ? 'number' : 'text'}">${opts.map(o => {
        const [val, lab] = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(val)}" ${String(val) === String(v ?? '') ? 'selected' : ''}>${esc(lab)}</option>`;
      }).join('')}</select>`; break;
    }
    case 'textarea': input = `<textarea id="${id}" data-k="${f.k}" data-t="text" placeholder="${esc(f.ph || '')}">${esc(v || '')}</textarea>`; break;
    case 'color': { const cv = v || f.def || '#5b7cfa'; input = `<div class="row"><input type="color" id="${id}" data-k="${f.k}" data-t="text" value="${esc(cv)}"><input type="text" value="${esc(cv)}" data-mirror="${id}" style="width:110px"></div>`; break; }
    case 'number': input = numBox(`id="${id}" data-k="${f.k}" data-t="number"`, v, f.min, f.max, f.step); break;
    // Dates always show as mm/dd/yyyy (the browser's own date box follows the
    // device's language); the picker is /shared/datepick.js.
    case 'date':
      input = `<input type="hidden" id="${id}" data-k="${f.k}" data-t="text" value="${esc(v || '')}">${dateBtn(id, v)}`; break;
    case 'datetime': {
      const dv = v ? dtLocal(v) : '';
      input = `<div class="row dt-pair"><input type="hidden" id="${id}" data-k="${f.k}" data-t="datetime" value="${dv}">${dateBtn(id, dv.slice(0, 10))}` +
        `${timeBtn(id, dv.slice(11, 16), true)}</div>`; break;
    }
    case 'time':
      input = `<input type="hidden" id="${id}" data-k="${f.k}" data-t="text" value="${esc(v || '')}">${timeBtn(id, v)}`; break;
    case 'weekdays':
      input = `<div class="days">${DAYS.map((d, i) => `<label><input type="checkbox" data-k="${f.k}" data-t="weekdays" value="${i}" ${(v || []).includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div>`; break;
    case 'members':
      input = `<div class="days chips">${DB.members.map(m => `<label><input type="checkbox" data-k="${f.k}" data-t="members" value="${m.id}" ${(v || []).includes(m.id) ? 'checked' : ''}><i class="dot" style="background:${esc(m.color)}"></i>${esc(m.name)}</label>`).join('') || '<span class="hint">Add family members first</span>'}</div>`; break;
    case 'emoji':
      input = emojiField(id, `data-k="${f.k}" data-t="text"`, v); break;
    case 'mdy': // a date typed as mm/dd/yyyy (stored as YYYY-MM-DD)
      input = `<input type="text" id="${id}" data-k="${f.k}" data-t="mdy" value="${esc(mdy(v))}" placeholder="mm/dd/yyyy" inputmode="numeric" maxlength="10" autocomplete="off">`; break;
    default:
      input = `<input type="${f.t || 'text'}" id="${id}" data-k="${f.k}" data-t="text" value="${esc(v ?? '')}" placeholder="${esc(f.ph || '')}">`;
  }
  return `<div class="f${wide}"><label for="${id}">${esc(f.l)}</label>${input}${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</div>`;
}
function formHtml(fields, obj) { return `<div class="form-grid">${fields.map(f => fieldHtml(f, obj)).join('')}</div>`; }
function readForm(root, base) {
  const out = JSON.parse(JSON.stringify(base || {}));
  const multi = {};
  $$('[data-k]', root).forEach(el => {
    const k = el.dataset.k, t = el.dataset.t;
    if (t === 'checkbox') setPath(out, k, el.checked);
    else if (t === 'weekdays' || t === 'members') {
      if (!multi[k]) { multi[k] = []; }
      if (el.checked) multi[k].push(t === 'weekdays' ? Number(el.value) : el.value);
    } else if (t === 'number') { const n = parseNum(el.value); setPath(out, k, n === null ? '' : n); }
    else if (t === 'datetime') setPath(out, k, el.value ? new Date(el.value).getTime() : null);
    else if (t === 'mdy') setPath(out, k, parseMdy(el.value) || '');
    else setPath(out, k, el.value);
  });
  Object.keys(multi).forEach(k => setPath(out, k, multi[k]));
  return out;
}
function wireForm(root, fields, obj, onChange, redraw) {
  root.addEventListener('input', e => {
    if (e.target.dataset.t === 'mdy' && !(e.inputType || '').startsWith('delete')) {
      // add the slashes as you type: 0312 → 03/12/
      const d = e.target.value.replace(/\D/g, '').slice(0, 8);
      e.target.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}${d.length === 4 ? '/' : ''}` : d + (d.length === 2 ? '/' : '');
      e.target.classList.remove('bad');
    }
    const m = e.target.dataset.mirror;
    if (m) { const c = $('#' + m, root); if (/^#[0-9a-f]{6}$/i.test(e.target.value)) c.value = e.target.value; }
    if (e.target.type === 'color') { const t = $(`[data-mirror="${e.target.id}"]`, root); if (t) t.value = e.target.value; }
  });
  if (fields.some(f => f.show)) {
    root.addEventListener('change', e => {
      // Only selects/checkboxes can toggle conditional fields; re-rendering on text
      // changes would steal focus from the next field the user taps.
      if (!(e.target.tagName === 'SELECT' || e.target.type === 'checkbox')) return;
      const cur = readForm(root, obj);
      if (redraw) redraw(cur); // grouped pages redraw each card with its own fields
      else root.querySelector('.form-grid').outerHTML = formHtml(fields, cur);
      onChange && onChange(cur);
    });
  }
}

function dialog(title, bodyHtml, { onSave, onDelete, saveLabel = 'Save', wide } = {}) {
  const bg = document.createElement('div');
  bg.className = 'dlg-bg';
  bg.innerHTML = `<div class="dlg" ${wide ? 'style="width:860px"' : ''}><header><h2>${esc(title)}</h2><button class="btn ghost" data-x>✕</button></header><div class="body">${bodyHtml}</div>
    <footer>${onDelete ? '<button class="btn danger" data-del>Delete</button>' : ''}<span class="spacer"></span><button class="btn" data-x>Cancel</button>${onSave ? `<button class="btn primary" data-save>${esc(saveLabel)}</button>` : ''}</footer></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
  $$('[data-x]', bg).forEach(b => b.onclick = close);
  if (onSave) $('[data-save]', bg).onclick = async () => { try { if (await onSave($('.body', bg)) !== false) close(); } catch (e) {} };
  if (onDelete) $('[data-del]', bg).onclick = async () => { if (confirm('Delete this? This cannot be undone.')) { await onDelete(); close(); } };
  const first = $('input[type=text],textarea', bg); if (first) first.focus();
  return bg;
}

// ---------------------------------------------------------------- icon picker
// An icon field = a button showing the current icon (opens the picker). The
// value is saved as "ph:name". Emoji saved by older versions still show, as
// the closest icon. The hidden text box keeps the value for the form.
const ic = (n, cls) => window.PSIcon ? PSIcon.svg(n, cls) : '';
const uic = (v, cls, fb) => window.PSIcon ? PSIcon.user(v, cls, fb) : esc(v || '');
function emojiField(id, attrs, v) {
  return `<div class="emo-field"><button type="button" class="emo-btn" data-emo-for="${id}" title="Choose an icon">${v ? uic(v) : ic('plus', 'emo-ph')}</button>` +
    `<input type="hidden" id="${id}" ${attrs} value="${esc(v ?? '')}" class="emo-text"></div>`;
}
const RECENT_KEY = 'ps_recent_icons';
function recentIcons() { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').filter(n => PSIcon.has(n)); } catch (e) { return []; } }
function pushRecent(n) { try { const r = [n].concat(recentIcons().filter(x => x !== n)).slice(0, 24); localStorage.setItem(RECENT_KEY, JSON.stringify(r)); } catch (x) {} }
// The full set (1,500 icons with search words) loads only when someone searches.
let allIcons = null, allIconsWaiting = [];
function withAllIcons(cb) {
  if (allIcons) return cb(allIcons);
  allIconsWaiting.push(cb);
  if (allIconsWaiting.length > 1) return;
  const s = document.createElement('script'); s.src = '/shared/icons-all.js?v=1';
  s.onload = () => { allIcons = window.PS_ICONS_ALL || []; allIconsWaiting.splice(0).forEach(f => f(allIcons)); };
  document.head.appendChild(s);
}
function openEmojiPicker(current, onPick) {
  const cur = PSIcon.nameFor(current, '');
  const GROUP_ICON = { 'Home & chores': 'house', 'People & pets': 'user', 'Food': 'fork-knife', 'School & work': 'backpack', 'Fun & rewards': 'star', 'Sports & outside': 'soccer-ball', 'Health': 'tooth', 'Calendar & time': 'calendar-dots', 'Travel & places': 'airplane', 'Holidays': 'tree-evergreen' };
  const groups = Object.keys(PSIcon.picker || {}).map(n => ({ n, e: PSIcon.picker[n], i: GROUP_ICON[n] || 'sparkle' }));
  const bg = dialog('Choose an icon', `
    <div class="emo-top"><label class="emo-search">${ic('magnifying-glass')}<input type="text" id="emo-q" placeholder="Search icons: dog, pizza, star, soccer…" autocomplete="off"></label></div>
    <div class="emo-cats">${groups.map((g, i) => `<button type="button" class="btn small" data-emo-cat="${i}" title="${esc(g.n)}">${ic(g.i)}<span>${esc(g.n)}</span></button>`).join('')}</div>
    <div class="emo-grid" id="emo-grid"></div>
    <div class="emo-foot"><span id="emo-hover" class="hint">Point at an icon to see its name</span></div>`, {});
  bg.classList.add('emo-dlg');
  const grid = $('#emo-grid', bg);
  const cell = n => `<button type="button" class="emo${n === cur ? ' cur' : ''}" data-e="${esc(n)}" title="${esc(n.replace(/-/g, ' '))}">${ic(n)}</button>`;
  function draw() {
    const q = $('#emo-q', bg).value.trim().toLowerCase();
    if (q) {
      withAllIcons(all => {
        if ($('#emo-q', bg).value.trim().toLowerCase() !== q) return;
        const words = q.split(/\s+/), hits = [];
        all.forEach(x => { const hay = x[0] + ' ' + x[1]; if (words.every(w => hay.indexOf(w) >= 0)) { hits.push(x[0]); PSIcon.add(x[0], x[2]); } });
        grid.innerHTML = hits.length ? `<div class="emo-h">${hits.length} match${hits.length === 1 ? '' : 'es'}</div><div class="emo-set">${hits.slice(0, 240).map(cell).join('')}</div>` : '<div class="empty">No icons match that search.</div>';
        grid.scrollTop = 0;
      });
      return;
    }
    let h = '';
    const rec = recentIcons();
    if (rec.length) h += `<div class="emo-h">Recently used</div><div class="emo-set">${rec.map(cell).join('')}</div>`;
    groups.forEach((g, i) => { h += `<div class="emo-h" id="emo-g${i}">${esc(g.n)}</div><div class="emo-set">${g.e.filter(n => PSIcon.has(n)).map(cell).join('')}</div>`; });
    grid.innerHTML = h; grid.scrollTop = 0;
  }
  draw();
  $('#emo-q', bg).addEventListener('input', draw);
  $$('[data-emo-cat]', bg).forEach(b => b.onclick = () => {
    $('#emo-q', bg).value = ''; draw();
    const t = $('#emo-g' + b.dataset.emoCat, bg);
    if (t) grid.scrollTop = t.offsetTop - grid.offsetTop;
  });
  grid.addEventListener('mouseover', e => { const b = e.target.closest('.emo'); if (b) $('#emo-hover', bg).textContent = b.title; });
  grid.addEventListener('click', e => {
    const b = e.target.closest('.emo'); if (!b) return;
    pushRecent(b.dataset.e); onPick('ph:' + b.dataset.e); bg.remove();
  });
  $('#emo-q', bg).focus();
}
// ---------------------------------------------------------------- emoji → icons
// Admin text was written with emoji in it (buttons, headings, tips) and saved
// data can hold emoji too (chore and list icons from older versions). As
// things appear on screen, each emoji is drawn as the matching icon instead,
// in the same color as the text around it.
const EMOJI_RE = /(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?(?:\u200D\p{Extended_Pictographic}[\uFE0E\uFE0F]?\p{Emoji_Modifier}?)*)|[☰✕✓＋]/gu;
const KEEP_TEXT = /^[©®™]\uFE0F?$/;
const SYMBOL_ICON = { '☰': 'list', '✕': 'x', '✓': 'check', '✔': 'check', '✔️': 'check', '＋': 'plus', '↗': 'arrow-up-right', '↗️': 'arrow-up-right', '▶': 'play', '▶️': 'play', '⚠': 'warning', '⚠️': 'warning', '↔': 'arrows-left-right', '↔️': 'arrows-left-right', '⬆️': 'arrow-up', '⬆': 'arrow-up', '⬇️': 'arrow-down', '⬇': 'arrow-down', '💔': 'heart-break', '🌆': 'buildings', '👨‍👩‍👧': 'users-three' };
const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, PRE: 1, CODE: 1, SVG: 1, svg: 1, use: 1 };
function iconName(e) { return SYMBOL_ICON[e] || SYMBOL_ICON[e.replace(/\uFE0F/g, '')] || PSIcon.nameFor(e, 'sparkle'); }
// True when the text has an emoji to swap (©, ® and ™ stay as text). Text with
// nothing to swap must be left alone: rewriting it would wake the observer
// below, which would rewrite it again, and so on until the page freezes.
function hasSwap(t) { EMOJI_RE.lastIndex = 0; let m; while ((m = EMOJI_RE.exec(t))) if (!KEEP_TEXT.test(m[0])) return true; return false; }
function iconizeText(node) {
  const t = node.nodeValue;
  if (!t || !hasSwap(t)) return;
  const par = node.parentNode;
  if (!par) return;
  if (par.nodeName === 'OPTION' || par.nodeName === 'TITLE') { // can't hold pictures: just drop the emoji
    const v = t.replace(EMOJI_RE, m => KEEP_TEXT.test(m) ? m : '').replace(/^\s+/, '');
    if (v !== t) node.nodeValue = v;
    return;
  }
  const frag = document.createDocumentFragment();
  let last = 0, m;
  EMOJI_RE.lastIndex = 0;
  while ((m = EMOJI_RE.exec(t))) {
    if (KEEP_TEXT.test(m[0])) continue;
    let before = t.slice(last, m.index), at = 'eic-m';
    if (!before.trim()) at = 'eic-l'; else if (!t.slice(m.index + m[0].length).trim()) at = 'eic-t';
    if (at === 'eic-t') before = before.replace(/\s+$/, '');
    if (before) frag.appendChild(document.createTextNode(before));
    const w = document.createElement('span'); w.className = 'eic ' + at; w.innerHTML = ic(iconName(m[0]));
    frag.appendChild(w);
    last = m.index + m[0].length;
    if (at === 'eic-l' && t[last] === ' ') last++;
  }
  if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
  par.replaceChild(frag, node);
}
function iconize(root) {
  if (!root || !window.PSIcon) return;
  if (root.nodeType === 3) { if (!skipNode(root.parentNode)) iconizeText(root); return; }
  if (root.nodeType !== 1 || skipNode(root)) return;
  ['placeholder', 'title', 'aria-label'].forEach(a => $$('[' + a + ']', root).concat(root.hasAttribute && root.hasAttribute(a) ? [root] : []).forEach(el => {
    const v = el.getAttribute(a);
    if (v && hasSwap(v)) { const n = v.replace(EMOJI_RE, m => KEEP_TEXT.test(m) ? m : '').replace(/\s{2,}/g, ' ').trim(); if (n !== v) el.setAttribute(a, n); }
  }));
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => skipNode(n.parentNode) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const list = []; let n; while ((n = walk.nextNode())) list.push(n);
  list.forEach(iconizeText);
}
function skipNode(el) {
  for (; el && el !== document.body; el = el.parentNode) {
    if (SKIP_TAGS[el.nodeName] || (el.classList && (el.classList.contains('no-ic') || el.classList.contains('xterm'))) || el.isContentEditable) return true;
  }
  return false;
}
new MutationObserver(muts => muts.forEach(mu => {
  if (mu.type === 'characterData') iconize(mu.target);
  else mu.addedNodes.forEach(iconize);
})).observe(document.body, { childList: true, subtree: true, characterData: true });
document.addEventListener('DOMContentLoaded', () => iconize(document.body));
iconize(document.body);
document.title = document.title.replace(EMOJI_RE, '').trim();

// Any icon button anywhere in the admin opens the picker for its field.
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-emo-for]');
  if (!btn) return;
  e.preventDefault();
  const input = document.getElementById(btn.dataset.emoFor);
  openEmojiPicker(input.value, v => {
    input.value = v;
    btn.innerHTML = uic(v);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
});

// ---------------------------------------------------------------- collection definitions
const COLS = {
  members: {
    title: 'Family', icon: '👨‍👩‍👧‍👦', single: 'family member',
    lead: 'Profiles color-code calendar events and own chores, stars and rewards.',
    fields: [
      { k: 'name', l: 'Name' },
      { k: 'color', l: 'Color', t: 'color', def: '#5b7cfa' }, { k: 'birthday', l: 'Birthday', t: 'mdy', hint: 'mm/dd/yyyy · shows on the calendar every year' },
      { k: 'stars', l: 'Stars', t: 'number', def: 0, min: 0 }
    ],
    cols: [['', m => avatar(m)], ['Name', m => esc(m.name)], ['Color', m => `<span class="dot" style="background:${esc(m.color)}"></span>${esc(m.color)}`], ['Birthday', m => esc(mdy(m.birthday) || '—')], ['Stars', m => '⭐ ' + (m.stars || 0)]],
    reorder: true
  },
  calendars: {
    title: 'Calendars', icon: '🔗', single: 'calendar',
    lead: 'Subscribe to any iCal / ICS feed: Google Calendar ("Secret address in iCal format"), iCloud (public calendar link), Outlook ("Publish calendar" → ICS link), school & sports calendars. Events sync every few minutes. Events you create on the tablet are stored locally in Prisma Sky.',
    fields: [
      { k: 'name', l: 'Name', ph: 'Mom’s work' },
      { k: 'url', l: 'ICS / webcal URL', wide: true, ph: 'https://calendar.google.com/calendar/ical/…/basic.ics' },
      { k: 'memberId', l: 'Belongs to', t: 'select', o: () => memberOpts('Whole family') },
      { k: 'color', l: 'Color (overrides member color)', t: 'color', def: '#5b7cfa' },
      { k: 'enabled', l: 'Enabled', t: 'checkbox', def: true }
    ],
    cols: [['', c => `<span class="dot" style="background:${esc(c.color)}"></span>`], ['Name', c => esc(c.name)], ['Member', c => { const m = memberById(c.memberId); return m ? avatar(m) + ' ' + esc(m.name) : 'Family'; }],
      ['Status', c => { const s = (DB.calendarStatus || []).find(x => x.id === c.id); if (c.enabled === false) return '<span class="tag">Disabled</span>'; if (!s || !s.fetchedAt) return '<span class="tag">Pending</span>'; return s.error ? `<span class="tag err" title="${esc(s.error)}">Error: ${esc(s.error.slice(0, 40))}</span>` : `<span class="tag ok">${s.count} events</span>`; }]],
    extraButtons: '<button class="btn" id="cal-refresh">↻ Refresh all now</button>',
    dialogExtra: '<div class="row" style="margin-top:12px"><button class="btn small" id="cal-test" type="button">Test URL</button><span id="cal-test-res" class="hint"></span></div>'
  },
  events: {
    title: 'Events', icon: '📆', single: 'event',
    lead: 'Family events stored in Prisma Sky (also creatable from the tablet). Subscribed calendars are read-only and not listed here.',
    fields: [
      { k: 'title', l: 'Title', wide: true },
      { k: 'allDay', l: 'All-day event', t: 'checkbox', def: false },
      { k: 'startDate', l: 'Start date', t: 'date', show: o => o.allDay }, { k: 'endDate', l: 'End date', t: 'date', show: o => o.allDay },
      { k: 'start', l: 'Starts', t: 'datetime', show: o => !o.allDay }, { k: 'end', l: 'Ends', t: 'datetime', show: o => !o.allDay },
      { k: 'repeat', l: 'Repeat', t: 'select', def: 'none', o: [['none', 'Does not repeat'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['biweekly', 'Every 2 weeks'], ['monthly', 'Monthly'], ['yearly', 'Yearly']] },
      { k: 'repeatUntil', l: 'Repeat until', t: 'date', show: o => o.repeat && o.repeat !== 'none' },
      { k: 'memberIds', l: 'Who', t: 'members' },
      { k: 'location', l: 'Location' }, { k: 'color', l: 'Color (optional)', t: 'text', ph: '#ff8800' },
      { k: 'notes', l: 'Notes', t: 'textarea' }
    ],
    sort: (a, b) => (a.start || Date.parse(a.startDate)) - (b.start || Date.parse(b.startDate)),
    cols: [['When', e => e.allDay ? esc(mdy(e.startDate) + (e.endDate && e.endDate !== e.startDate ? ' → ' + mdy(e.endDate) : '')) : esc(fmtDT(e.start))], ['Title', e => esc(e.title)],
      ['Repeat', e => e.repeat && e.repeat !== 'none' ? `<span class="tag">${esc(e.repeat)}</span>` : ''], ['Who', e => (e.memberIds || []).map(id => avatar(memberById(id))).join('')]],
    newDefaults: () => { const s = new Date(); s.setMinutes(0, 0, 0); s.setHours(s.getHours() + 1); return { allDay: false, start: s.getTime(), end: s.getTime() + 3600000, startDate: ymd(s), endDate: ymd(s), repeat: 'none', memberIds: [] }; }
  },
  chores: {
    title: 'Chores & Routines', icon: '✅', single: 'chore',
    lead: 'Chores appear on each person’s chore chart. Completing them earns stars, which can be spent on rewards. Use “time of day” to build morning / evening routines.',
    fields: [
      { k: 'title', l: 'Chore' }, { k: 'icon', l: 'Icon (emoji)', t: 'emoji' },
      { k: 'memberId', l: 'Assigned to', t: 'select', o: () => memberOpts('— choose —') },
      { k: 'stars', l: 'Stars earned', t: 'number', def: 1, min: 0 },
      { k: 'timeOfDay', l: 'Time of day', t: 'select', def: 'anytime', o: [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['anytime', 'Anytime']] },
      { k: 'repeat.type', l: 'Repeats', t: 'select', def: 'daily', o: [['daily', 'Every day'], ['weekly', 'On certain weekdays'], ['monthly', 'Monthly'], ['once', 'Once']] },
      { k: 'repeat.days', l: 'Weekdays', t: 'weekdays', show: o => getPath(o, 'repeat.type') === 'weekly', wide: true },
      { k: 'repeat.dayOfMonth', l: 'Day of month', t: 'number', min: 1, max: 31, def: 1, show: o => getPath(o, 'repeat.type') === 'monthly' },
      { k: 'repeat.date', l: 'Date', t: 'date', show: o => getPath(o, 'repeat.type') === 'once' }
    ],
    cols: [['', c => `<span style="font-size:20px">${esc(c.icon || '•')}</span>`], ['Chore', c => esc(c.title)], ['Who', c => { const m = memberById(c.memberId); return m ? avatar(m) + ' ' + esc(m.name) : '—'; }],
      ['Schedule', c => { const r = c.repeat || {}; return esc(r.type === 'weekly' ? (r.days || []).map(d => DAYS[d]).join(', ') : r.type === 'once' ? 'Once · ' + (r.date || '') : r.type === 'monthly' ? 'Monthly on ' + (r.dayOfMonth || 1) : 'Daily'); }],
      ['When', c => esc(c.timeOfDay || 'anytime')], ['Stars', c => '⭐ ' + (c.stars || 0)]],
    reorder: true,
    newDefaults: () => ({ repeat: { type: 'daily', days: [] }, stars: 1, timeOfDay: 'anytime' })
  },
  rewards: {
    title: 'Rewards', icon: '🎁', single: 'reward',
    lead: 'Kids redeem stars for rewards on the tablet. Set a Parent PIN under Settings to require approval.',
    fields: [{ k: 'title', l: 'Reward' }, { k: 'icon', l: 'Icon (emoji)', t: 'emoji', def: '🎁' }, { k: 'cost', l: 'Cost (stars)', t: 'number', def: 10, min: 0 }, { k: 'memberId', l: 'Only for', t: 'select', o: () => memberOpts('Anyone') }],
    cols: [['', r => `<span style="font-size:20px">${esc(r.icon)}</span>`], ['Reward', r => esc(r.title)], ['Cost', r => '⭐ ' + r.cost], ['For', r => { const m = memberById(r.memberId); return m ? esc(m.name) : 'Anyone'; }]],
    reorder: true
  },
  meals: {
    title: 'Meal Plan', icon: '🍽️', single: 'meal',
    lead: 'Plan meals here or on the tablet. Meal slots (breakfast, lunch…) are configured under Settings.',
    fields: [{ k: 'date', l: 'Date', t: 'date' }, { k: 'slot', l: 'Meal', t: 'select', o: () => DB.settings.mealSlots }, { k: 'title', l: 'Dish' },
      { k: 'recipeId', l: 'Recipe', t: 'select', o: () => [['', '—']].concat(DB.recipes.map(r => [r.id, r.title])) }, { k: 'notes', l: 'Notes', t: 'textarea' }],
    sort: (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : DB.settings.mealSlots.indexOf(a.slot) - DB.settings.mealSlots.indexOf(b.slot),
    filterRows: rows => rows.filter(m => m.date >= ymd(new Date(Date.now() - 7 * 864e5))),
    cols: [['Date', m => esc(new Date(m.date + 'T12:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }))], ['Meal', m => esc(m.slot)], ['Dish', m => { const r = m.recipeId && DB.recipes.find(x => x.id === m.recipeId); return (r ? esc(r.icon || '📖') + ' ' : '') + esc(m.title); }]],
    newDefaults: () => ({ date: ymd(new Date()), slot: 'Dinner' })
  },
  lists: {
    title: 'Lists', icon: '📝', single: 'list',
    lead: 'Grocery, to-do, packing lists — anything. Items are added and checked off on the tablet; you can also manage them here.',
    fields: [{ k: 'name', l: 'Name' }, { k: 'icon', l: 'Icon', t: 'emoji', def: '📝' }, { k: 'color', l: 'Color', t: 'color', def: '#2a9d8f' }],
    cols: [['', l => esc(l.icon)], ['List', l => esc(l.name)], ['Items', l => `${l.items.filter(i => !i.done).length} open · ${l.items.filter(i => i.done).length} done`]],
    reorder: true,
    rowActions: l => `<button class="btn small" data-items="${l.id}">Items</button>`
  },
  countdowns: {
    title: 'Countdowns', icon: '⏳', single: 'countdown',
    fields: [{ k: 'title', l: 'Title' }, { k: 'date', l: 'Date', t: 'date' }, { k: 'icon', l: 'Icon', t: 'emoji', def: '🎉' }],
    sort: (a, b) => a.date < b.date ? -1 : 1,
    cols: [['', c => esc(c.icon)], ['Title', c => esc(c.title)], ['Date', c => esc(mdy(c.date))], ['Days left', c => Math.round((new Date(c.date + 'T00:00') - new Date(ymd(new Date()) + 'T00:00')) / 864e5)]]
  },
  notes: {
    title: 'Message Board', icon: '💬', single: 'message',
    fields: [{ k: 'text', l: 'Message', t: 'textarea' }, { k: 'memberId', l: 'From', t: 'select', o: () => memberOpts('—') }],
    cols: [['Message', n => (n.drawing ? `<img src="${esc(n.drawing)}" alt="Drawing" style="height:54px;border-radius:6px;background:#fff;box-shadow:0 0 0 1px #ddd;vertical-align:middle;margin-right:8px">` : '') + esc(n.text)], ['From', n => { const m = memberById(n.memberId); return m ? avatar(m) : ''; }], ['Posted', n => n.at ? esc(fmtDT(n.at)) : '']],
    newDefaults: () => ({ at: Date.now() })
  }
};

// ---------------------------------------------------------------- menu
const MENU = [
  ['Dashboard'], ['layout', '🧩', 'Home layout'], ['appearance', '🎨', 'Appearance'], ['tabs', '🗂️', 'Navigation tabs'],
  ['Family'], ['members'], ['calendars'], ['events'], ['chores'], ['rewards'],
  ['Home'], ['meals'], ['recipes', '📖', 'Recipes'], ['lists'], ['countdowns'], ['notes'], ['photos', '🖼️', 'Photos'], ['smarthome', '💡', 'Smart Home'],
  ['System'], ['settings', '⚙️', 'Settings'], ['sleep', '🌙', 'Sleep & screensaver'], ['backup', '💾', 'Backup & restore'], ['setup', '📱', 'iPad & iPhone setup']
];
function renderMenu() {
  $('#menu').innerHTML = MENU.map(m => {
    if (m.length === 1 && !COLS[m[0]]) return `<div class="grp">${m[0]}</div>`;
    const [id, ic, lab] = COLS[m[0]] ? [m[0], COLS[m[0]].icon, COLS[m[0]].title] : m;
    return `<a href="#${id}" class="${section === id ? 'on' : ''}"><span class="ic">${ic}</span>${esc(lab)}</a>`;
  }).join('');
}
const SECTIONS_LATE = {};
// ---------------------------------------------------------------- Pi terminal
// Only on the Raspberry Pi: the kiosk installer adds a small terminal helper
// that listens on the Pi itself (127.0.0.1:7682) and only answers this admin
// page. When it answers, "🖥️ Pi terminal" appears in the menu.
const PI_TERM = 'http://127.0.0.1:7682';
let piTerm = null;
// Chromium on a Pi calls itself "Linux x86_64", so look on every Linux browser
// (not Android, iPads, Windows or Macs). Only a Pi with the helper answers.
(function findPiTerminal(tries) {
  const ua = navigator.userAgent || '';
  if (!/Linux|CrOS/.test(ua) || /Android/.test(ua)) return;
  const ctl = new AbortController(); setTimeout(() => ctl.abort(), 2500);
  fetch(PI_TERM + '/ping', { signal: ctl.signal, cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(info => {
    if (!info || !info.ok || piTerm) return;
    piTerm = info;
    MENU.push(['terminal', '🖥️', 'Pi terminal']);
    renderMenu();
    if (section === 'terminal') render();
  }).catch(() => { if (tries < 2) setTimeout(() => findPiTerminal(tries + 1), 5000); });
})(0);
let term = null;
function loadXterm() {
  if (window.Terminal && window.FitAddon) return Promise.resolve();
  const add = (tag, attrs) => new Promise((ok, fail) => { const el = document.createElement(tag); Object.assign(el, attrs); el.onload = ok; el.onerror = () => fail(new Error('Couldn’t load the terminal')); document.head.appendChild(el); });
  return Promise.all([
    add('link', { rel: 'stylesheet', href: '/shared/vendor/xterm/xterm.css?v=6.0.0' }),
    add('script', { src: '/shared/vendor/xterm/xterm.js?v=6.0.0' }).then(() => add('script', { src: '/shared/vendor/xterm/addon-fit.js?v=0.11.0' }))
  ]);
}
function closeTerminal() {
  if (!term) return;
  try { term.ws && term.ws.close(); } catch (e) {}
  try { term.ro && term.ro.disconnect(); } catch (e) {}
  try { term.x.dispose(); } catch (e) {}
  term = null;
}
window.addEventListener('hashchange', () => { if (location.hash !== '#terminal') closeTerminal(); });
SECTIONS_LATE.terminal = c => {
  closeTerminal();
  if (!piTerm) {
    c.innerHTML = `<div class="panel"><h2>Pi terminal</h2><p class="hint">The Pi terminal shows up only on the Raspberry Pi's own screen, after running the kiosk installer (version 1.24 or newer) on the Pi.</p></div>`;
    return;
  }
  const KEYS = [['Esc', '\x1b'], ['Tab', '\t'], ['Ctrl', 'ctrl'], ['↑', '\x1b[A'], ['↓', '\x1b[B'], ['←', '\x1b[D'], ['→', '\x1b[C'], ['Home', '\x1b[H'], ['End', '\x1b[F'], ['PgUp', '\x1b[5~'], ['PgDn', '\x1b[6~'], ['Ctrl-C', '\x03'], ['Ctrl-D', '\x04'], ['|', '|'], ['~', '~'], ['/', '/'], ['-', '-']];
  c.innerHTML = `<div class="pt-wrap">
    <div class="pt-top"><span class="hint" style="margin:0">Shell on <b>${esc(piTerm.host)}</b> as <b>${esc(piTerm.user)}</b> <span id="pt-state"></span></span>
      <span class="pt-btns"><button class="btn small" id="pt-smaller" title="Smaller text">A−</button><button class="btn small" id="pt-bigger" title="Bigger text">A+</button><button class="btn small" id="pt-new">New session</button></span></div>
    <div class="pt-keys">${KEYS.map(k => `<button class="btn small pt-key" data-k="${esc(k[1])}">${esc(k[0])}</button>`).join('')}</div>
    <div id="pt-term" class="pt-term"></div>
    <p class="hint" style="margin:6px 0 0">Tap the terminal to bring up the keyboard. Type <code>exit</code> to end the session. Commands run as ${esc(piTerm.user)} on the Pi; use <code>sudo</code> for admin tasks.</p></div>`;
  const box = $('#pt-term', c), stateEl = $('#pt-state', c);
  const setState = (t, bad) => { stateEl.textContent = t ? '· ' + t : ''; stateEl.style.color = bad ? 'var(--danger,#d33)' : 'var(--muted)'; };
  let size = +(localStorage.getItem('ps_term_size') || 15), ctrl = false;
  loadXterm().then(() => {
    const x = new window.Terminal({ fontSize: size, cursorBlink: true, scrollback: 5000, convertEol: false, fontFamily: 'ui-monospace, "DejaVu Sans Mono", Menlo, Consolas, monospace', theme: { background: '#111318' } });
    const fit = new window.FitAddon.FitAddon();
    x.loadAddon(fit); x.open(box);
    term = { x, fit, ws: null, ro: null };
    const ta = box.querySelector('textarea');
    const sendKeys = d => {
      if (ctrl && d.length === 1 && /[a-z@\[\\\]^_ ]/i.test(d)) { d = String.fromCharCode(d.toUpperCase().charCodeAt(0) & 31); setCtrl(false); }
      if (term && term.ws && term.ws.readyState === 1) term.ws.send(JSON.stringify({ i: d }));
    };
    if (ta) { ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocorrect', 'off'); ta.__oskSink = sendKeys; }
    const setCtrl = on => { ctrl = on; const b = c.querySelector('.pt-key[data-k="ctrl"]'); if (b) b.classList.toggle('primary', on); };
    x.onData(sendKeys);
    const resize = () => { try { fit.fit(); } catch (e) {} if (term && term.ws && term.ws.readyState === 1) term.ws.send(JSON.stringify({ r: [x.cols, x.rows] })); };
    term.ro = new ResizeObserver(() => resize()); term.ro.observe(box);
    const connect = () => {
      if (term.ws) { try { term.ws.close(); } catch (e) {} }
      setState('connecting…');
      const ws = new WebSocket(PI_TERM.replace(/^http/, 'ws') + '/ws');
      ws.binaryType = 'arraybuffer'; term.ws = ws;
      ws.onopen = () => { setState('connected'); resize(); x.focus(); };
      ws.onmessage = e => x.write(typeof e.data === 'string' ? e.data : new Uint8Array(e.data));
      ws.onclose = () => { if (term && term.ws === ws) { setState('session ended — tap “New session” to start another', true); x.write('\r\n\x1b[2m[session ended]\x1b[0m\r\n'); } };
      ws.onerror = () => setState('couldn’t connect to the terminal helper on this Pi', true);
    };
    connect();
    $('#pt-new', c).onclick = () => { x.reset(); connect(); };
    const zoom = d => { size = Math.max(9, Math.min(28, size + d)); localStorage.setItem('ps_term_size', size); x.options.fontSize = size; resize(); };
    $('#pt-smaller', c).onclick = () => zoom(-1);
    $('#pt-bigger', c).onclick = () => zoom(1);
    c.querySelectorAll('.pt-key').forEach(b => {
      // Keep the keyboard and the terminal's focus when a key-bar button is tapped.
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
      const go = () => { const k = b.dataset.k; if (k === 'ctrl') setCtrl(!ctrl); else { const was = ctrl; ctrl = false; setCtrl(false); if (was && k.length === 1) { ctrl = true; sendKeys(k); } else sendKeys(k); } x.focus(); };
      b.addEventListener('touchend', e => { e.preventDefault(); go(); });
      b.addEventListener('click', go);
    });
  }, e => { box.innerHTML = `<p class="hint">${esc(e.message)}</p>`; });
};

window.addEventListener('hashchange', () => { section = location.hash.slice(1) || 'layout'; render(); window.scrollTo(0, 0); $('#content').scrollTop = 0; });
$('#menu-btn').addEventListener('click', () => document.body.classList.toggle('drawer-open'));
$('#scrim').addEventListener('click', closeDrawer);

function closeDrawer() { document.body.classList.remove('drawer-open'); }
function render() {
  closeDrawer();
  renderMenu();
  const item = MENU.find(m => m[0] === section);
  $('#top-title').textContent = item ? (COLS[section] ? COLS[section].title : item[2]) : 'Prisma Sky';
  const c = $('#content');
  if (COLS[section]) return renderCollection(section, c);
  const fn = SECTIONS[section] || SECTIONS.layout;
  fn(c);
}

// ---------------------------------------------------------------- generic collection page
function renderCollection(col, c) {
  const def = COLS[col];
  let rows = DB[col].slice();
  if (def.filterRows) rows = def.filterRows(rows);
  if (def.sort) rows.sort(def.sort);
  c.innerHTML = `<div class="row"><h1>${def.icon} ${esc(def.title)}</h1><span class="spacer"></span>${def.extraButtons || ''}<button class="btn primary" id="add">＋ Add ${esc(def.single)}</button></div>
    ${def.lead ? `<p class="lead">${def.lead}</p>` : '<p></p>'}
    ${rows.length ? `<table class="items"><thead><tr>${def.cols.map(x => `<th>${x[0]}</th>`).join('')}<th></th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr data-id="${r.id}">${def.cols.map(x => `<td data-label="${esc(x[0])}">${x[1](r)}</td>`).join('')}<td class="act">${def.rowActions ? def.rowActions(r) : ''}
        ${def.reorder ? `<button class="btn small ghost" data-up="${r.id}" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn small ghost" data-down="${r.id}" ${i === rows.length - 1 ? 'disabled' : ''}>↓</button>` : ''}
        <button class="btn small" data-edit="${r.id}">Edit</button></td></tr>`).join('')}</tbody></table>`
      : `<div class="panel empty">Nothing here yet. Click “Add ${esc(def.single)}”.</div>`}`;
  $('#add').onclick = () => editItem(col, null);
  $$('[data-edit]', c).forEach(b => b.onclick = () => editItem(col, DB[col].find(x => x.id === b.dataset.edit)));
  $$('[data-up],[data-down]', c).forEach(b => b.onclick = async () => {
    const id = b.dataset.up || b.dataset.down, ids = DB[col].map(x => x.id), i = ids.indexOf(id), j = i + (b.dataset.up ? -1 : 1);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await run(() => api('POST', '/api/admin/reorder/' + col, { ids })); await reload(); render();
  });
  if (col === 'calendars') $('#cal-refresh').onclick = async () => { await run(() => api('POST', '/api/admin/calendar-refresh'), 'Calendars refreshed'); await reload(); render(); };
  if (col === 'lists') $$('[data-items]', c).forEach(b => b.onclick = () => editListItems(b.dataset.items));
}

function editItem(col, item) {
  const def = COLS[col];
  const obj = item ? JSON.parse(JSON.stringify(item)) : Object.assign({}, def.newDefaults ? def.newDefaults() : {});
  if (!item) def.fields.forEach(f => { if (f.def !== undefined && getPath(obj, f.k) === undefined) setPath(obj, f.k, f.def); });
  // family members: optional photo instead of the emoji
  let avFile = null, avRemove = false;
  const photoRow = col === 'members' ? `<div class="rc-photo-row av-row"><span class="av-prev" id="av-prev"></span>
      <div><label class="btn small">Choose photo<input type="file" id="av-file" accept="image/*" hidden></label>
      <button class="btn small ghost danger ${obj.photo ? '' : 'hidden'}" id="av-rm" type="button">Remove photo</button>
      <div class="hint" style="color:var(--muted);font-size:12px;margin-top:6px">Optional. Shown instead of the initials everywhere on the dashboard. It’s cropped to a circle automatically.</div></div></div>` : '';
  const dlg = dialog((item ? 'Edit ' : 'New ') + def.single, `${photoRow}<div class="formroot">${formHtml(def.fields, obj)}</div>${def.dialogExtra || ''}`, {
    onSave: async body => {
      const badDate = $$('[data-t="mdy"]', body).find(el => el.value.trim() && !parseMdy(el.value));
      if (badDate) { badDate.classList.add('bad'); badDate.focus(); toast('Enter the date as mm/dd/yyyy, e.g. 03/12/2015', true); return false; }
      const data = readForm($('.formroot', body), obj);
      if (col === 'members') {
        if (!String(data.name || '').trim()) { toast('Enter a name', true); return false; }
        const saved = await run(() => item ? api('PUT', `/api/admin/members/${item.id}`, data) : api('POST', '/api/admin/members', data));
        if (avFile) { const fd = new FormData(); fd.append('photo', avFile); await run(() => api('POST', `/api/admin/members/${saved.id}/photo`, fd)); }
        else if (avRemove && item && item.photo) await run(() => api('DELETE', `/api/admin/members/${item.id}/photo`));
        toast('Saved'); await reload(); render(); return;
      }
      if (col === 'events' && !data.allDay && !data.start) { toast('Pick a start time', true); return false; }
      if (col === 'chores' && !data.memberId) { toast('Choose who the chore is for', true); return false; }
      if (col === 'chores' && data.repeat && data.repeat.type === 'weekly' && !(data.repeat.days || []).length) { toast('Pick at least one weekday', true); return false; }
      await run(() => item ? api('PUT', `/api/admin/${col}/${item.id}`, data) : api('POST', `/api/admin/${col}`, data), 'Saved');
      await reload(); render();
    },
    onDelete: item ? async () => { await run(() => api('DELETE', `/api/admin/${col}/${item.id}`), 'Deleted'); await reload(); render(); } : null
  });
  const root = $('.formroot', dlg);
  wireForm(root, def.fields, obj, cur => Object.assign(obj, cur));
  if (col === 'members') {
    const prev = $('#av-prev', dlg);
    const draw = () => {
      const src = avFile ? URL.createObjectURL(avFile) : (!avRemove && obj.photo) || '';
      const color = ($('[data-k=color]', dlg) || {}).value || obj.color || '#5b7cfa';
      const name = ($('[data-k=name]', dlg) || {}).value || obj.name || '?';
      prev.style.borderColor = 'transparent';
      prev.style.backgroundImage = src ? `url('${src}')` : '';
      prev.style.backgroundColor = src ? '' : color;
      prev.style.color = inkOn(color);
      prev.textContent = src ? '' : initials(name);
      $('#av-rm', dlg).classList.toggle('hidden', !src);
    };
    $('#av-file', dlg).onchange = e => { const f = e.target.files[0]; if (f) { avFile = f; avRemove = false; draw(); } };
    $('#av-rm', dlg).onclick = () => { avFile = null; avRemove = true; $('#av-file', dlg).value = ''; draw(); };
    dlg.addEventListener('input', draw); dlg.addEventListener('change', draw); dlg.addEventListener('click', () => setTimeout(draw, 50));
    draw();
  }
  if (col === 'calendars') {
    $('#cal-test', dlg).onclick = async () => {
      const url = $('[data-k=url]', dlg).value; $('#cal-test-res').textContent = 'Testing…';
      try { const r = await api('POST', '/api/admin/calendar-test', { url }); $('#cal-test-res').textContent = `✅ Found ${r.events} events${r.name ? ' in “' + r.name + '”' : ''}`; const n = $('[data-k=name]', dlg); if (r.name && !n.value) n.value = r.name; }
      catch (e) { $('#cal-test-res').textContent = '❌ ' + e.message; }
    };
  }
}

function editListItems(listId) {
  const l = DB.lists.find(x => x.id === listId);
  const body = () => `<div id="li-rows">${l.items.map(i => `<div class="row" style="padding:5px 0;border-bottom:1px solid var(--line)"><label class="check" style="flex:1"><input type="checkbox" data-done="${i.id}" ${i.done ? 'checked' : ''}> ${esc(i.text)}</label><button class="btn small ghost danger" data-rm="${i.id}">✕</button></div>`).join('') || '<div class="empty">Empty list</div>'}</div>
    <div class="f" style="margin-top:14px"><label>Add items (one per line)</label><textarea id="li-new"></textarea></div>`;
  const dlg = dialog(`${l.icon || ''} ${l.name}`, body(), {
    saveLabel: 'Add items',
    onSave: async () => {
      const lines = $('#li-new').value.split('\n').map(s => s.trim()).filter(Boolean);
      for (const t of lines) await api('POST', `/api/lists/${l.id}/items`, { text: t });
      if (lines.length) toast(`Added ${lines.length} item(s)`);
      await reload(); render();
    }
  });
  dlg.addEventListener('click', async e => {
    const rm = e.target.dataset.rm;
    if (rm) { await api('DELETE', `/api/lists/${l.id}/items/${rm}`); l.items = l.items.filter(i => i.id !== rm); e.target.closest('.row').remove(); }
  });
  dlg.addEventListener('change', async e => {
    const d = e.target.dataset.done;
    if (d) await api('PATCH', `/api/lists/${l.id}/items/${d}`, { done: e.target.checked });
  });
}
// ---------------------------------------------------------------- settings save helper
async function saveSettings(patch, msg = 'Saved') {
  await run(() => api('PUT', '/api/admin/settings', patch), msg);
  await reload();
}
function settingsPage(c, title, lead, fields, keyMap) {
  const obj = JSON.parse(JSON.stringify(DB.settings));
  c.innerHTML = `<h1>${title}</h1><p class="lead">${lead}</p><div class="panel formroot">${formHtml(fields, obj)}</div><button class="btn primary" id="save">Save changes</button>`;
  wireForm($('.formroot', c), fields, obj, cur => Object.assign(obj, cur));
  $('#save').onclick = async () => {
    const data = readForm($('.formroot', c), obj);
    const patch = {};
    keyMap.forEach(k => { patch[k] = data[k]; });
    await saveSettings(patch); render();
  };
}

// ---------------------------------------------------------------- grouped settings pages
// Settings laid out as cards, one per topic, so related options sit together:
// a card can have an on/off switch in its header (its other options dim while
// it's off). A search box filters cards and options; one save bar sticks to the
// bottom of the screen and says when there are unsaved changes.
//   groups: [{ id, icon, title, desc, toggle: 'path.enabled', fields: [...], extra: html, wide }]
let unsavedCheck = () => false;
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href') === '#' + section || !unsavedCheck()) return;
  if (!confirm('You have unsaved changes on this page. Leave without saving?')) { e.preventDefault(); e.stopPropagation(); }
  else unsavedCheck = () => false;
}, true);
function cardField(f, obj) {
  if (f.t !== 'checkbox') return fieldHtml(f, obj);
  if (f.show && !f.show(obj)) return '';
  const v = getPath(obj, f.k) ?? f.def;
  return `<label class="sw-row f wide"><span class="sw-txt"><b>${esc(f.l)}</b>${f.hint ? `<span class="hint">${f.hint}</span>` : ''}</span>` +
    `<span class="sw"><input type="checkbox" data-k="${f.k}" data-t="checkbox" ${v ? 'checked' : ''}><i></i></span></label>`;
}
function groupedPage(c, { title, lead, groups, keys, onSave, after }) {
  const obj = JSON.parse(JSON.stringify(DB.settings));
  const card = g => {
    const on = g.toggle ? !!getPath(obj, g.toggle) : true;
    return `<section class="set-card${g.wide ? ' wide' : ''}${on ? '' : ' off'}" data-card="${g.id}" data-kw="${esc(g.keywords || '')}">
      <header><span class="ic">${String(g.icon).indexOf('ph:') === 0 ? uic(g.icon) : g.icon}</span><div class="tt"><h2>${esc(g.title)}</h2>${g.desc ? `<p>${g.desc}</p>` : ''}</div>
        ${g.toggle ? `<label class="sw big" title="On / off"><input type="checkbox" data-k="${g.toggle}" data-t="checkbox" data-card-toggle ${on ? 'checked' : ''}><i></i></label>` : ''}</header>
      <div class="set-body"><div class="form-grid">${(g.fields || []).map(f => cardField(f, obj)).join('')}</div>${g.extra || ''}</div></section>`;
  };
  c.innerHTML = `<div class="set-head"><div><h1>${title}</h1><p class="lead">${lead}</p></div>
      <input type="search" id="set-find" class="set-find" placeholder="🔎  Find a setting…" autocomplete="off"></div>
    <div id="set-top"></div>
    <div class="set-grid formroot">${groups.map(card).join('')}</div>
    <p class="hint set-none hidden" id="set-none">No settings match.</p>
    <div class="save-bar"><span id="save-state" class="hint">All changes saved</span><button class="btn primary" id="save">Save changes</button></div>`;
  const root = $('.formroot', c);
  const cardGrid = (g, o) => `<div class="form-grid">${(g.fields || []).map(f => cardField(f, o)).join('')}</div>`;
  wireForm(root, groups.flatMap(g => g.fields || []), obj, cur => Object.assign(obj, cur), cur => {
    groups.forEach(g => { const grid = root.querySelector(`[data-card="${g.id}"] .set-body > .form-grid`); if (grid) grid.outerHTML = cardGrid(g, cur); });
  });
  let dirty = false;
  const mark = v => { dirty = v; $('#save-state', c).textContent = v ? 'You have unsaved changes' : 'All changes saved'; c.querySelector('.save-bar').classList.toggle('dirty', v); };
  root.addEventListener('input', () => mark(true));
  root.addEventListener('change', e => {
    mark(true);
    if (e.target.hasAttribute('data-card-toggle')) e.target.closest('.set-card').classList.toggle('off', !e.target.checked);
  });
  // Find a setting: matches card titles, descriptions, option names and hints.
  $('#set-find', c).addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    let any = false;
    // Option names and hints count; the choices inside drop-downs don't (too many false hits).
    const words = el => $$('label, .sw-txt, .hint', el).map(x => x.textContent).join(' ').toLowerCase();
    $$('.set-card', c).forEach(card => {
      const head = (card.querySelector('header').textContent + ' ' + card.dataset.kw).toLowerCase();
      const fields = $$('.form-grid > .f, .form-grid > .sw-row', card);
      let hit = !q || head.includes(q);
      fields.forEach(f => {
        const m = !q || hit || words(f).includes(q);
        f.classList.toggle('set-hide', !m);
        if (m && q && !head.includes(q)) hit = true;
      });
      if (q && head.includes(q)) fields.forEach(f => f.classList.remove('set-hide'));
      card.classList.toggle('hidden', !hit);
      card.classList.toggle('found', !!q && hit);
      any = any || hit;
    });
    $('#set-none', c).classList.toggle('hidden', any);
  });
  $('#save', c).onclick = async () => {
    const data = readForm(root, obj);
    const patch = {};
    keys.forEach(k => { patch[k] = data[k]; });
    const extra = onSave ? await onSave(data, patch) : null;
    if (extra === false) return;
    await saveSettings(Object.assign(patch, extra || {}));
    mark(false); render();
  };
  // Leaving with unsaved changes asks first (see the click guard below).
  unsavedCheck = () => dirty && document.body.contains(root);
  if (after) after(c, root, () => mark(true));
}

// ---------------------------------------------------------------- widget catalog
const WIDGETS = {
  clock: { icon: '🕒', name: 'Clock', size: [4, 2], fields: [{ k: 'showDate', l: 'Show date', t: 'checkbox', def: true }, { k: 'greeting', l: 'Show greeting', t: 'checkbox', def: true }, { k: 'name', l: 'Greeting name', ph: 'Smith family' }, { k: 'align', l: 'Alignment', t: 'select', def: 'left', o: [['left', 'Left'], ['center', 'Center'], ['right', 'Right']] }] },
  weather: { icon: '⛅', name: 'Weather', size: [4, 2], fields: [{ k: 'days', l: 'Forecast days', t: 'number', def: 4, min: 0, max: 6 }, { k: 'showLocation', l: 'Show location name', t: 'checkbox', def: true }] },
  agenda: { icon: '🗓️', name: 'Agenda', size: [4, 5], fields: [{ k: 'title', l: 'Title', def: 'Coming Up' }, { k: 'days', l: 'Days to show', t: 'number', def: 3, min: 1, max: 30 }, { k: 'memberId', l: 'Only for', t: 'select', o: () => memberOpts('Everyone') }, { k: 'hidePast', l: 'Hide finished events', t: 'checkbox', def: true }] },
  minical: { icon: '📅', name: 'Month calendar', size: [4, 4], fields: [{ k: 'title', l: 'Title (blank = month name)' }] },
  chores: { icon: '✅', name: 'Chores', size: [4, 4], fields: [{ k: 'title', l: 'Title', def: "Today's Chores" }, { k: 'memberId', l: 'Only for', t: 'select', o: () => memberOpts('Everyone') }] },
  meals: { icon: '🍽️', name: "Today's meals", size: [3, 3], fields: [{ k: 'title', l: 'Title', def: "Today's Meals" }, { k: 'hideEmpty', l: 'Hide empty meal slots', t: 'checkbox', def: true }] },
  list: { icon: '🛒', name: 'List', size: [3, 3], fields: [{ k: 'listId', l: 'List', t: 'select', o: () => DB.lists.map(l => [l.id, l.icon + ' ' + l.name]) }, { k: 'max', l: 'Max items', t: 'number', def: 8, min: 1 }, { k: 'showDone', l: 'Show checked items', t: 'checkbox', def: false }] },
  countdowns: { icon: '⏳', name: 'Countdowns', size: [4, 2], fields: [{ k: 'title', l: 'Title', def: 'Countdowns' }, { k: 'max', l: 'Max shown', t: 'number', def: 3, min: 1 }] },
  photos: { icon: '🖼️', name: 'Photo frame', size: [4, 3], fields: [{ k: 'intervalSeconds', l: 'Seconds per photo', t: 'number', def: 10, min: 3 }, { k: 'fit', l: 'How photos fit', t: 'select', def: 'smart', o: [['smart', 'Automatic (recommended)'], ['cover', 'Fill the frame (crops around faces)'], ['contain', 'Whole photo']] }, { k: 'captions', l: 'Show captions', t: 'checkbox', def: true }] },
  notes: { icon: '💬', name: 'Message board', size: [4, 3], fields: [{ k: 'title', l: 'Title', def: 'Message Board' }] },
  stars: { icon: '⭐', name: 'Star chart', size: [3, 3], fields: [{ k: 'title', l: 'Title', def: 'Stars' }] },
  members: { icon: '👨‍👩‍👧', name: 'Family', size: [4, 2], fields: [] },
  text: { icon: '🔤', name: 'Text / note', size: [3, 2], fields: [{ k: 'title', l: 'Heading' }, { k: 'text', l: 'Text', t: 'textarea', ph: 'Wi-Fi: HomeNet / pw: …' }, { k: 'size', l: 'Font size', t: 'number', def: 1.1, step: 0.1, min: 0.5, max: 6 }, { k: 'align', l: 'Align', t: 'select', def: 'left', o: ['left', 'center', 'right'] }] },
  smarthome: { icon: '💡', name: 'Smart Home', size: [4, 3], fields: [{ k: 'title', l: 'Title', def: 'Smart Home' }], hint: 'Shows the favorite devices you pick under Smart Home in this admin console.' },
  iframe: { icon: '🌐', name: 'Web embed', size: [4, 4], fields: [{ k: 'url', l: 'URL', wide: true, ph: 'http://homeassistant.local:8123/…' }, { k: 'scroll', l: 'Allow scrolling', t: 'checkbox', def: false }], hint: 'The site must allow being embedded (no X-Frame-Options: DENY).' }
};

// ---------------------------------------------------------------- sections
const SECTIONS = Object.assign({}, SECTIONS_LATE);

SECTIONS.layout = c => {
  const L = JSON.parse(JSON.stringify(DB.settings.layout));
  let sel = null;
  c.innerHTML = `<div class="row"><h1>🧩 Home layout</h1><span class="spacer"></span>
    <button class="btn" id="le-reset">Reset to default</button><button class="btn primary" id="le-save">Save layout</button></div>
    <p class="lead">Drag widgets to move them, drag the corner to resize. Widgets snap to a ${L.columns}×${L.rows} grid shaped like a landscape iPad. In portrait, widgets stack automatically.</p>
    <div class="le"><div class="le-canvas-wrap"><div class="le-canvas" id="canvas"></div>
      <div class="row" style="margin-top:12px"><label>Columns ${numBox('id="le-cols"', L.columns, 4, 24, 1)}</label>
      <label>Rows ${numBox('id="le-rows"', L.rows, 4, 16, 1)}</label>
      <label>Gap (px) ${numBox('id="le-gap"', L.gap, 0, 40, 2)}</label></div></div>
    <div class="le-side"><div class="panel"><h2>Add a widget</h2><div class="palette">${Object.entries(WIDGETS).map(([k, w]) => `<button class="btn small" data-add="${k}">${w.icon} ${esc(w.name)}</button>`).join('')}</div></div>
      <div class="panel" id="le-props"></div></div></div>`;
  const canvas = $('#canvas');

  function draw() { drawCanvas(); props(); }
  function drawCanvas() {
    let h = '';
    for (let i = 1; i < L.columns; i++) h += `<div class="gl" style="left:${i / L.columns * 100}%;top:0;bottom:0;width:1px"></div>`;
    for (let i = 1; i < L.rows; i++) h += `<div class="gl" style="top:${i / L.rows * 100}%;left:0;right:0;height:1px"></div>`;
    L.widgets.forEach(w => {
      const d = WIDGETS[w.type] || { icon: '?', name: w.type };
      const label = (w.options && (w.options.title || (w.type === 'list' && (DB.lists.find(l => l.id === w.options.listId) || {}).name))) || d.name;
      h += `<div class="le-w${sel === w.id ? ' sel' : ''}" data-id="${w.id}" style="left:calc(${w.x / L.columns * 100}% + 3px);top:calc(${w.y / L.rows * 100}% + 3px);width:calc(${w.w / L.columns * 100}% - 6px);height:calc(${w.h / L.rows * 100}% - 6px)">
        <div class="ic">${d.icon}</div><div class="nm">${esc(label)}</div><div class="sz">${w.w}×${w.h}</div><div class="rs" data-rs></div></div>`;
    });
    canvas.innerHTML = h;
  }
  function props() {
    const w = L.widgets.find(x => x.id === sel), p = $('#le-props');
    if (!w) { p.innerHTML = '<h2>Widget settings</h2><p class="hint" style="color:var(--muted)">Select a widget on the canvas to edit it.</p>'; return; }
    const d = WIDGETS[w.type];
    // Text size (%): older layouts kept it as "scale" (with auto-size off) or, for the clock, "size"
    w.options = w.options || {};
    if (w.options.textSize == null) {
      const legacy = w.type === 'clock' ? Number(w.options.size) : (w.options.autoscale === false ? Number(w.options.scale) : 0);
      if (legacy > 0 && legacy !== 1) w.options.textSize = Math.round(legacy * 100);
    }
    const textSize = { k: 'options.textSize', l: 'Text size (%)', t: 'number', def: 100, step: 10, min: 30, max: 400, hint: '100 is normal. Higher makes this widget’s text bigger, lower makes it smaller.' };
    // text size first, so it's there without scrolling (the note widget's own Font size with it)
    const own = d.fields.map(f => Object.assign({}, f, { k: 'options.' + f.k }));
    const fontFirst = w.type === 'text' ? own.filter(f => f.k === 'options.size') : [];
    const fields = (['photos', 'iframe'].includes(w.type) ? [] : [textSize]).concat(fontFirst)
      .concat([{ k: 'x', l: 'Column', t: 'number', min: 0 }, { k: 'y', l: 'Row', t: 'number', min: 0 }, { k: 'w', l: 'Width', t: 'number', min: 1 }, { k: 'h', l: 'Height', t: 'number', min: 1 }])
      .concat(own.filter(f => !fontFirst.includes(f)))
      .concat(['photos', 'iframe', 'clock'].includes(w.type) ? [] : [
        { k: 'options.autoscale', l: 'Auto-size to fit the widget', t: 'checkbox', def: true, hint: 'Text and icons grow or shrink with the widget’s size; Text size then makes them bigger or smaller from there.' }
      ]);
    p.innerHTML = `<div class="row"><h2 style="margin:0">${d.icon} ${esc(d.name)}</h2><span class="spacer"></span><button class="btn small danger" id="le-del">Remove</button></div>
      ${d.hint ? `<p class="hint" style="color:var(--muted)">${d.hint}</p>` : ''}<div class="formroot" style="margin-top:12px">${formHtml(fields, w)}</div>`;
    const root = $('.formroot', p);
    const apply = () => {
      const data = readForm(root, w);
      Object.assign(w, data); clamp(w);
      drawCanvas();
    };
    root.addEventListener('input', apply); root.addEventListener('change', apply);
    $('#le-del').onclick = () => { L.widgets = L.widgets.filter(x => x.id !== sel); sel = null; draw(); };
  }
  function clamp(w) {
    w.w = Math.max(1, Math.min(L.columns, Math.round(w.w))); w.h = Math.max(1, Math.min(L.rows, Math.round(w.h)));
    w.x = Math.max(0, Math.min(L.columns - w.w, Math.round(w.x))); w.y = Math.max(0, Math.min(L.rows - w.h, Math.round(w.y)));
  }
  // drag & resize with pointer events
  let drag = null;
  canvas.addEventListener('pointerdown', e => {
    const el = e.target.closest('.le-w'); if (!el) { sel = null; draw(); return; }
    const w = L.widgets.find(x => x.id === el.dataset.id);
    if (sel !== w.id) { sel = w.id; draw(); }
    const r = canvas.getBoundingClientRect();
    drag = { w, mode: e.target.dataset.rs !== undefined ? 'resize' : 'move', sx: e.clientX, sy: e.clientY, ox: w.x, oy: w.y, ow: w.w, oh: w.h, cw: r.width / L.columns, ch: r.height / L.rows };
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = Math.round((e.clientX - drag.sx) / drag.cw), dy = Math.round((e.clientY - drag.sy) / drag.ch), w = drag.w;
    if (drag.mode === 'move') { w.x = drag.ox + dx; w.y = drag.oy + dy; } else { w.w = drag.ow + dx; w.h = drag.oh + dy; }
    clamp(w);
    const el = $(`.le-w[data-id="${w.id}"]`, canvas);
    el.style.left = `calc(${w.x / L.columns * 100}% + 3px)`; el.style.top = `calc(${w.y / L.rows * 100}% + 3px)`;
    el.style.width = `calc(${w.w / L.columns * 100}% - 6px)`; el.style.height = `calc(${w.h / L.rows * 100}% - 6px)`;
    $('.sz', el).textContent = `${w.w}×${w.h}`; el.classList.add('dragging');
  });
  const end = () => { if (drag) { drag = null; draw(); } };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  $$('[data-add]', c).forEach(b => b.onclick = () => {
    const t = b.dataset.add, d = WIDGETS[t];
    const w = { id: 'w' + Math.random().toString(36).slice(2, 8), type: t, x: 0, y: 0, w: d.size[0], h: d.size[1], options: {} };
    d.fields.forEach(f => { if (f.def !== undefined) w.options[f.k] = f.def; });
    if (t === 'list' && DB.lists[0]) w.options.listId = DB.lists[0].id;
    // find first free spot
    const occ = (x, y) => L.widgets.some(o => x < o.x + o.w && x + w.w > o.x && y < o.y + o.h && y + w.h > o.y);
    let found = false;
    outer: for (let y = 0; y <= L.rows - w.h; y++) for (let x = 0; x <= L.columns - w.w; x++) if (!occ(x, y)) { w.x = x; w.y = y; found = true; break outer; }
    if (!found) toast('No free space for that size — it was placed on top. Shrink or move widgets to make room.', true);
    L.widgets.push(w); sel = w.id; draw();
  });
  ['cols', 'rows', 'gap'].forEach(k => $('#le-' + k).onchange = e => {
    const v = Number(e.target.value);
    if (k === 'cols') L.columns = v; else if (k === 'rows') L.rows = v; else L.gap = v;
    L.widgets.forEach(clamp); draw();
  });
  $('#le-save').onclick = async () => { await saveSettings({ layout: L }, 'Layout saved — the iPad updates within a few seconds'); };
  $('#le-reset').onclick = async () => { if (!confirm('Reset the home layout to the default?')) return; await run(() => api('POST', '/api/admin/settings/reset-layout')); await reload(); render(); };
  draw();
};

SECTIONS.appearance = c => {
  const photoOpts = () => [['', 'None']].concat(DB.photos.map(p => [p.id, p.original || p.file]));
  const PRESETS = [['sky', 'Sky'], ['mint', 'Mint'], ['amber', 'Amber'], ['violet', 'Violet'], ['rose', 'Rose'], ['graphite', 'Graphite']];
  const swatches = `<div class="look-sw">${PRESETS.map(([id, n]) => `<button type="button" class="look-p" data-look-p="${id}" title="${n}">
      <span class="lp-dot" style="background:linear-gradient(135deg, ${LOOK_ACCENT[id][0]} 50%, ${LOOK_ACCENT[id][1]} 50%)"></span><span>${n}</span></button>`).join('')}</div>`;
  groupedPage(c, {
    title: 'Appearance',
    lead: 'How the dashboard looks. Changes show on every screen after you save. The preview at the bottom updates when you save.',
    keys: ['title', 'theme', 'look'],
    groups: [
      { id: 'look', icon: '🎨', title: 'Look', keywords: 'light dark auto night mode color preset accent glass blur font geist',
        desc: 'Light, dark, or Auto (dark during the sleep schedule), plus the accent color used for highlights and buttons.',
        fields: [
          { k: 'look.mode', l: 'Mode', t: 'select', def: 'auto', o: [['light', 'Light'], ['dark', 'Dark'], ['auto', 'Auto (dark at night)']] },
          { k: 'look.preset', l: 'Color', t: 'select', def: 'sky', o: PRESETS },
          { k: 'look.glass', l: 'Glass (0 solid, 1 clearest)', t: 'number', step: 0.05, min: 0, max: 1, def: 0.7, hint: 'How see-through the panels are over the background.' },
          { k: 'look.font', l: 'Font', t: 'select', def: 'geist', o: [['geist', 'Geist (default)'], ['system', 'System'], ['rounded', 'Rounded'], ['serif', 'Serif'], ['mono', 'Monospace']] }
        ],
        extra: swatches },
      { id: 'own', icon: 'ph:paint-brush', title: 'Your own colors', toggle: 'look.custom', keywords: 'custom accent background panel card text color',
        desc: 'Turn on to pick the exact colors instead of the preset. Turn off to go back to the preset.',
        fields: [
          { k: 'look.accent', l: 'Accent', t: 'color', def: '#3b6ef5' },
          { k: 'look.background', l: 'Background', t: 'color', def: '#eef1f6' },
          { k: 'look.panel', l: 'Panels', t: 'color', def: '#ffffff' },
          { k: 'look.text', l: 'Text', t: 'color', def: '#0f172a' }
        ] },
      { id: 'menu', icon: '🧭', title: 'Menu', keywords: 'menu side left right nav text color',
        desc: 'Where the dashboard’s menu sits, and its text color.',
        fields: [
          { k: 'theme.navSide', l: 'Menu side', t: 'select', def: 'left', o: [['left', 'Left'], ['right', 'Right']], hint: 'On a tall (portrait) screen or a phone it stays along the bottom. To change one screen only, add ?menu=left or ?menu=right to its address.' },
          { k: 'theme.navTextOn', l: 'Own color for the menu text', t: 'checkbox', hint: 'The labels in the menu and its clock. Nothing else changes.' },
          { k: 'theme.navText', l: 'Menu text color', t: 'color', def: '#6b7280', show: o => !!(o.theme && o.theme.navTextOn) }
        ] },
      { id: 'text', icon: '🔤', title: 'Name, text and shape', keywords: 'title name size font scale corner radius round background photo',
        desc: 'The dashboard’s name, text size, how round the corners are, and an optional background photo (shown softly blurred behind the panels).',
        fields: [
          { k: 'title', l: 'Dashboard name' },
          { k: 'theme.fontScale', l: 'Text size', t: 'number', step: 0.05, min: 0.6, max: 1.8, def: 1, hint: '1 = default. Bigger for viewing across the room.' },
          { k: 'theme.radius', l: 'Corner roundness (px)', t: 'number', min: 0, max: 40, def: 22 },
          { k: 'theme.backgroundImage', l: 'Background photo', t: 'select', o: photoOpts }
        ] }
    ],
    after: (c, root, dirty) => {
      const sel = () => $('[data-k="look.preset"]', root);
      const mark = () => $$('[data-look-p]', root).forEach(b => b.classList.toggle('on', b.dataset.lookP === sel().value));
      $$('[data-look-p]', root).forEach(b => b.onclick = () => { const x = sel(); x.value = b.dataset.lookP; x.dispatchEvent(new Event('change', { bubbles: true })); });
      root.addEventListener('change', () => { mark(); try { applyLook(readForm(root, JSON.parse(JSON.stringify(DB.settings))).look); } catch (e) {} });
      mark();
      c.insertAdjacentHTML('beforeend', `<h2 style="margin-top:30px">Preview</h2><iframe class="preview-frame" src="/" style="max-width:960px"></iframe>`);
    }
  });
};

SECTIONS.tabs = c => {
  const tabs = JSON.parse(JSON.stringify(DB.settings.tabs));
  const draw = () => {
    c.innerHTML = `<h1>🗂️ Navigation tabs</h1><p class="lead">Choose which screens appear in the tablet’s side bar, their order, names and icons. The first enabled tab is the start screen.</p>
      <div class="panel tabs-list">${tabs.map((t, i) => `<div class="tab-row"><input type="checkbox" data-en="${i}" ${t.enabled !== false ? 'checked' : ''}>
        ${emojiField('tab-ic-' + i, `data-ic="${i}"`, t.icon)}<input type="text" data-lb="${i}" value="${esc(t.label)}" style="width:200px">
        <span class="tag">${t.id}</span><span class="spacer"></span>
        <button class="btn small ghost" data-mv="${i}" data-d="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn small ghost" data-mv="${i}" data-d="1" ${i === tabs.length - 1 ? 'disabled' : ''}>↓</button></div>`).join('')}</div>
      <h2>Tablet permissions</h2><div class="panel formroot">${formHtml([
        { k: 'tabletEditing.events', l: 'Add / edit events on tablet', t: 'checkbox' },
        { k: 'tabletEditing.chores', l: 'Check off & add chores', t: 'checkbox' },
        { k: 'tabletEditing.meals', l: 'Plan meals', t: 'checkbox' },
        { k: 'tabletEditing.lists', l: 'Edit lists', t: 'checkbox' },
        { k: 'tabletEditing.notes', l: 'Post messages', t: 'checkbox' },
        { k: 'showSettingsButton', l: 'Show ⚙️ Settings button (opens this admin console)', t: 'checkbox', def: true }], DB.settings)}</div>
      <button class="btn primary" id="save">Save</button>`;
    $$('[data-mv]', c).forEach(b => b.onclick = () => { sync(); const i = +b.dataset.mv, j = i + +b.dataset.d;[tabs[i], tabs[j]] = [tabs[j], tabs[i]]; draw(); });
    $('#save').onclick = async () => { sync(); const f = readForm($('.formroot', c), {}); await saveSettings({ tabs, tabletEditing: f.tabletEditing, showSettingsButton: f.showSettingsButton !== false }); };
  };
  const sync = () => tabs.forEach((t, i) => { t.enabled = $(`[data-en="${i}"]`).checked; t.icon = $(`[data-ic="${i}"]`).value; t.label = $(`[data-lb="${i}"]`).value; });
  draw();
};

SECTIONS.settings = c => {
  const isWin = window.PS_ABOUT && window.PS_ABOUT.platform === 'windows';
  groupedPage(c, {
    title: '⚙️ Settings',
    lead: 'General options for the dashboard and the admin pages.',
    keys: ['timeFormat', 'weekStart', 'defaultCalendarView', 'calendarRefreshMinutes', 'keyboard', 'adminTimeoutMinutes', 'parentPin', 'location'],
    groups: [
      { keywords: 'clock 12-hour 24-hour am pm date format mm/dd/yyyy monday sunday', id: 'time', icon: '🕒', title: 'Date & time', desc: 'How times and weeks show on every screen. Dates always show as mm/dd/yyyy.',
        fields: [
          { k: 'timeFormat', l: 'Clock', t: 'select', o: [['12', '12-hour (3:30 PM)'], ['24', '24-hour (15:30)']] },
          { k: 'weekStart', l: 'Week starts on', t: 'select', num: true, o: [[0, 'Sunday'], [1, 'Monday'], [6, 'Saturday']] }
        ] },
      { keywords: 'sync refresh google icloud outlook ics view day week month list', id: 'cal', icon: '📅', title: 'Calendar', desc: 'What the Calendar page opens to, and how often linked calendars are checked for changes.',
        fields: [
          { k: 'defaultCalendarView', l: 'Opens in', t: 'select', o: [['day', 'Day (columns per person)'], ['week', 'Week'], ['month', 'Month'], ['schedule', 'List']] },
          { k: 'calendarRefreshMinutes', l: 'Check linked calendars every (minutes)', t: 'number', min: 1, max: 1440 }
        ],
        extra: '<p class="hint" style="margin:10px 0 0">Add or remove linked calendars under <a href="#calendars">Calendars</a>.</p>' },
      { keywords: 'city zip postcode location temperature fahrenheit celsius forecast', id: 'weather', icon: '⛅', title: 'Weather location', desc: 'Where the weather comes from (Open-Meteo, free, no account needed).',
        fields: [
          { k: 'location.name', l: 'Name shown on the dashboard' },
          { k: 'location.units', l: 'Units', t: 'select', o: [['fahrenheit', '°F / mph'], ['celsius', '°C / km/h']] },
          { k: 'location.lat', l: 'Latitude', t: 'number' }, { k: 'location.lon', l: 'Longitude', t: 'number' }
        ],
        extra: `<div class="row" style="margin-top:12px"><input type="text" id="geo-q" placeholder="Find a city or ZIP code…" style="flex:1;min-width:180px"><button class="btn" id="geo-go" type="button">Search</button></div><div id="geo-res" style="margin-top:8px"></div>` },
      { keywords: 'breakfast lunch dinner snack meal plan', id: 'meals', icon: '🍽️', title: 'Meals', desc: 'The meal times on the meal plan, in order.',
        fields: [{ k: 'mealSlotsText', l: 'Meal slots (separate with commas)', wide: true }] },
      { keywords: 'osk type touch raspberry pi', id: 'kb', icon: '⌨️', title: 'On-screen keyboard', desc: 'For touchscreens without a keyboard, such as a Raspberry Pi. iPads and phones use their own keyboard.',
        fields: [{ k: 'keyboard', l: 'Show it', t: 'select', wide: true, o: [['auto', 'Automatically on touchscreens without a keyboard'], ['on', 'Always'], ['off', 'Never']],
          hint: 'To change it on one screen only, add ?keyboard=on or ?keyboard=off to that screen’s address.' }] },
      { keywords: 'password pin lock guest kids logout sign out timeout', id: 'sec', icon: '🔒', title: 'Privacy & security', desc: 'Keep guests and kids out of the admin pages and away from rewards.',
        fields: [
          { k: 'adminTimeoutMinutes', l: 'Sign out of admin', t: 'select', num: true, o: [[15, 'After 15 minutes without use'], [30, 'After 30 minutes without use'], [60, 'After 1 hour without use'], [240, 'After 4 hours without use'], [1440, 'After 1 day without use'], [43200, 'After 30 days without use']],
            hint: 'Works when an admin password is set.' },
          { k: 'parentPin', l: 'Parent PIN', t: 'password', hint: 'Optional, 3–8 digits. Needed on the dashboard to redeem rewards and delete events or messages.' }
        ] },
      { keywords: 'appearance colors theme menu backup restore windows tabs', id: 'more', icon: '🧭', title: 'More settings', desc: 'Other pages with settings.',
        extra: `<div class="set-links">
          <a href="#appearance">🎨 Appearance <span>light or dark, colors, fonts, menu</span></a>
          <a href="#sleep">🌙 Sleep &amp; screensaver <span>photo frame, dimming, night</span></a>
          <a href="#tabs">🗂️ Navigation tabs <span>which pages show in the menu</span></a>
          <a href="#backup">💾 Backup &amp; restore <span>save or move your data</span></a>
          ${isWin ? '<a href="#windows">🪟 Windows settings <span>port, password, firewall</span></a>' : ''}</div>` }
    ],
    onSave: async d => {
      if (d.parentPin && !/^\d{3,8}$/.test(d.parentPin)) { toast('The parent PIN must be 3–8 digits', true); return false; }
      if (idle.ms) idleStart(Number(d.adminTimeoutMinutes) || 60);
      return {
        weekStart: Number(d.weekStart), calendarRefreshMinutes: d.calendarRefreshMinutes || 15,
        adminTimeoutMinutes: Number(d.adminTimeoutMinutes) || 60, keyboard: d.keyboard || 'auto',
        mealSlots: String(d.mealSlotsText || '').split(',').map(x => x.trim()).filter(Boolean),
        location: Object.assign({}, DB.settings.location, d.location)
      };
    },
    after: (c, root, changed) => {
      $('[data-k=mealSlotsText]', c).value = DB.settings.mealSlots.join(', ');
      const go = async () => {
        const q = $('#geo-q', c).value.trim(); if (!q) return;
        const res = await run(() => api('GET', '/api/admin/geocode?q=' + encodeURIComponent(q)));
        $('#geo-res', c).innerHTML = res && res.length ? res.map((r, i) => `<button class="btn small" type="button" data-geo="${i}" style="margin:2px">${esc(r.name)}</button>`).join('') : '<span class="hint">No matches</span>';
        $$('[data-geo]', c).forEach(b => b.onclick = () => {
          const r = res[b.dataset.geo];
          $('[data-k="location.name"]', c).value = r.name; $('[data-k="location.lat"]', c).value = r.lat; $('[data-k="location.lon"]', c).value = r.lon;
          $('#geo-res', c).innerHTML = `<span class="hint">✓ ${esc(r.name)} — remember to save</span>`; changed();
        });
      };
      $('#geo-go', c).onclick = go;
      $('#geo-q', c).onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    }
  });
};

SECTIONS.sleep = c => { sleepPage(c); sleepClock(c); };
// Shows the clock that decides sleep (the server's) next to this computer's, so a
// wrong time zone is easy to spot.
async function sleepClock(c) {
  let v; try { v = await api('GET', '/api/version'); } catch (e) { return; }
  const k = v.clock || {}, mine = new Date(), pad = n => String(n).padStart(2, '0');
  const myHM = pad(mine.getHours()) + ':' + pad(mine.getMinutes());
  const myTZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
  const fmt = hm => hm ? PrismaDate.time(hm, h12()) : '';
  const mins = hm => { const [h, m] = (hm || '0:0').split(':').map(Number); return h * 60 + m; };
  const off = Math.abs(mins(k.time) - mins(myHM)) % 1440;
  const mismatch = Math.min(off, 1440 - off) > 2;
  const sl = DB.settings.sleep || {};
  let msg;
  if (!k.tz) msg = `<div class="warn">⚠️ The server doesn’t know your time zone, so it’s using UTC (it thinks it’s <b>${esc(fmt(k.time))}</b>). Add <code>- TZ=${esc(myTZ || 'America/New_York')}</code> under <code>environment:</code> in Prisma Sky’s docker-compose file and restart it. Until then, each screen sleeps by its own clock.</div>`;
  else if (mismatch) msg = `<div class="warn">⚠️ The server’s time zone is <b>${esc(k.tz)}</b> (it’s <b>${esc(fmt(k.time))}</b> there), but this computer says <b>${esc(fmt(myHM))}</b>${myTZ ? ' (' + esc(myTZ) + ')' : ''}. Screens follow the server, so if that’s the wrong time zone, ${k.platform === 'windows' ? 'change the time zone on the PC that runs Prisma Sky (Settings → Time &amp; language), then restart the “Prisma Sky” service or the PC' : 'change <code>TZ</code> in Prisma Sky’s docker-compose file and restart it'}.</div>`;
  else msg = `<p class="hint" style="margin:0">🕒 Screens follow the server’s clock: it’s <b>${esc(fmt(k.time))}</b> (${esc(k.tz)}). ${!sl.enabled ? 'Nightly sleep is off.' : k.asleep ? `The dashboard is asleep now, until ${esc(fmt(sl.end))}.` : `The dashboard goes to sleep at ${esc(fmt(sl.start))}.`} After a tap, a screen stays awake for ${Number(sl.wakeMinutes) || 2} minute${(Number(sl.wakeMinutes) || 2) === 1 ? '' : 's'} before it goes back to sleep.</p>`;
  const box = document.createElement('div'); box.className = 'panel set-note'; box.innerHTML = msg;
  const top = $('#set-top', c); if (top) top.appendChild(box); else { const lead = $('.lead', c); if (lead) lead.after(box); }
}
const sleepPage = c => groupedPage(c, {
  title: '🌙 Sleep & screensaver',
  lead: 'What the screens do when nobody is using them, in the evening, and overnight.',
  keys: ['screensaver', 'dimming', 'sleep'],
  groups: [
    { keywords: 'photo frame slideshow idle crop cut off heads fit fill whole', id: 'saver', icon: '🖼️', title: 'Photo screensaver', toggle: 'screensaver.enabled',
      desc: 'When nobody has touched a screen for a while, it becomes a photo frame. A tap brings the dashboard back.',
      fields: [
        { k: 'screensaver.idleMinutes', l: 'Start after (minutes without a tap)', t: 'number', min: 1 },
        { k: 'screensaver.intervalSeconds', l: 'Seconds per photo', t: 'number', min: 3 },
        { k: 'screensaver.fit', l: 'How photos fit the screen', t: 'select', def: 'smart', wide: true, o: [
          ['smart', 'Automatic (recommended)'], ['fill', 'Fill the screen'], ['whole', 'Whole photo']],
          hint: '<b>Automatic</b> fills the screen, but shows a photo whole when its shape is very different (like a tall photo on a wide screen). <b>Fill</b> crops every photo around the part with people in it, so heads stay in view. <b>Whole</b> never crops, with soft blurred edges. If a photo still gets cut off, open <a href="#photos">Photos</a> and tap 🎯 Crop on it.' },
        { k: 'screensaver.showClock', l: 'Show the clock and weather on the photos', t: 'checkbox' },
        { k: 'screensaver.shuffle', l: 'Shuffle photos', t: 'checkbox', hint: 'Off shows them in the order they were added.' }
      ],
      extra: DB.photos.length ? '' : '<p class="warn" style="margin:12px 0 0">No photos yet: add some under <a href="#photos">Photos</a>, or the screensaver has nothing to show.</p>' },
    { keywords: 'brightness night evening dark', id: 'dim', icon: '🌆', title: 'Evening dimming', toggle: 'dimming.enabled',
      desc: 'Darkens the dashboard during these hours so it isn’t glaring at night. It fades gently in and out.',
      fields: [
        { k: 'dimming.start', l: 'Dim from', t: 'time' }, { k: 'dimming.end', l: 'Until', t: 'time' },
        { k: 'dimming.level', l: 'Brightness while dimmed (%)', t: 'number', min: 10, max: 90, step: 10, def: 40, hint: '100 would be normal brightness. Lower is darker.' },
        { k: 'dimming.brightenOnTap', l: 'Brighten while someone is using it', t: 'checkbox', hint: 'Back to full brightness after a tap, then dims again once nobody has touched it for the “stay awake” time under Nightly sleep.' }
      ] },
    { keywords: 'night bedtime wake screen off monitor dark black', id: 'sleep', icon: '🌙', title: 'Nightly sleep', toggle: 'sleep.enabled',
      desc: 'Overnight the dashboard goes to sleep. An iPad can only show a dark screen (web apps can’t switch its backlight off). A Raspberry Pi can turn its monitor fully off with the display helper (see prisma-sky.com → Raspberry Pi).',
      fields: [
        { k: 'sleep.start', l: 'Sleep at', t: 'time' }, { k: 'sleep.end', l: 'Wake at', t: 'time' },
        { k: 'sleep.mode', l: 'While asleep show', t: 'select', wide: true, o: [['clock', 'Dim clock'], ['dim', 'Darkened screen with clock'], ['black', 'Black screen'], ['photos', 'Photo slideshow'], ['off', 'Turn the screen off (Raspberry Pi with the Prisma Sky display helper)']] },
        { k: 'sleep.wakeMinutes', l: 'After a tap at night, stay awake for (minutes)', t: 'number', min: 1, max: 60, def: 2 }
      ] }
  ]
});

// ---------------------------------------------------------------- Smart Home (Home Assistant)
const HA_ICON = { light: '💡', switch: '🔌', input_boolean: '🔘', fan: '🌀', climate: '🌡️', cover: '🪟', lock: '🔒', scene: '🎬', script: '📜', button: '🔲', input_button: '🔲',
  automation: '🤖', media_player: '📺', camera: '📷', sensor: '📈', binary_sensor: '🚪', weather: '⛅', vacuum: '🧹', person: '🧑', device_tracker: '📍', input_number: '🔢',
  number: '🔢', input_select: '📋', select: '📋', alarm_control_panel: '🛡️', sun: '☀️', update: '⬆️', siren: '🚨', humidifier: '💧', water_heater: '♨️', valve: '🚰', lawn_mower: '🌱' };
const haIcon = id => HA_ICON[String(id).split('.')[0]] || '•';
let HA = null, HA_ENTS = null;
async function haLoad() {
  HA = await api('GET', '/api/admin/ha');
  HA_ENTS = HA.status.state === 'connected' ? await api('GET', '/api/admin/ha/entities').catch(() => []) : [];
}
const haName = id => { const e = (HA_ENTS || []).find(x => x.id === id); return e ? e.name : id; };
async function haSave(patch, quiet) {
  const r = await api('PUT', '/api/admin/ha', patch);
  HA.config = r.config; HA.status = r.status;
  if (!quiet) toast('Saved');
  return r;
}
function haChip(id, extra) {
  return `<span class="ha-chip" data-id="${esc(id)}"><span>${haIcon(id)}</span><span class="n">${esc(haName(id))}</span>${extra || ''}</span>`;
}
// Device picker: search + tick boxes, grouped by kind.
function haPicker(title, selected, onPick) {
  const sel = new Set(selected);
  const list = HA_ENTS || [];
  const dlg = dialog(title, `<input type="search" id="hp-q" placeholder="Search ${list.length} devices and sensors" style="margin-bottom:10px">
    <div class="hp-list" id="hp-list">${list.map(e => `<label class="hp-row" data-t="${esc((e.name + ' ' + e.id).toLowerCase())}"><input type="checkbox" value="${esc(e.id)}" ${sel.has(e.id) ? 'checked' : ''}>
      <span class="ic">${haIcon(e.id)}</span><span class="n">${esc(e.name)}<small>${esc(e.id)}</small></span><span class="st">${esc(e.state + (e.unit ? ' ' + e.unit : ''))}</span></label>`).join('') || '<div class="empty">No devices found.</div>'}</div>`, {
    saveLabel: 'Done',
    onSave: async body => {
      const picked = $$('input[type=checkbox]', body).filter(x => x.checked).map(x => x.value);
      // keep the existing order, add new ones at the end
      const order = selected.filter(x => picked.includes(x)).concat(picked.filter(x => !selected.includes(x)));
      await onPick(order);
      return true;
    }
  });
  const q = $('#hp-q', dlg);
  q.oninput = () => { const v = q.value.toLowerCase(); $$('.hp-row', dlg).forEach(r => r.style.display = r.dataset.t.includes(v) ? '' : 'none'); };
  setTimeout(() => q.focus(), 50);
}

SECTIONS.smarthome = async c => {
  c.innerHTML = '<h1>💡 Smart Home</h1><p class="lead">Loading…</p>';
  try { await haLoad(); } catch (e) { c.innerHTML = `<h1>💡 Smart Home</h1><div class="panel">${esc(e.message)}</div>`; return; }
  const cf = HA.config, st = HA.status, connected = st.state === 'connected';
  const pill = !st.configured ? '<span class="ha-pill off">Not connected</span>'
    : connected ? `<span class="ha-pill ok">● Connected · Home Assistant ${esc(st.version)} · ${st.entities} entities</span>`
    : st.state === 'connecting' ? '<span class="ha-pill wait">Connecting…</span>'
    : `<span class="ha-pill bad">⚠ ${esc(st.error || 'Not connected')}</span>`;
  const hasPin = !!DB.settings.parentPin;
  c.innerHTML = `<h1>💡 Smart Home</h1>
    <p class="lead">Control your Home Assistant devices from the Smart Home tab and a Home screen widget. Prisma Sky’s server connects to Home Assistant — the iPad never sees your token, and it can only control the devices you choose here.</p>
    <div class="panel"><div class="row" style="align-items:center"><h2 style="margin:0">1. Connect to Home Assistant</h2><span class="spacer"></span>${pill}</div>
      <div class="ha-form">
        <label class="f"><span>Home Assistant address</span><input type="url" id="ha-url" value="${esc(cf.url)}" placeholder="http://homeassistant.local:8123"></label>
        <label class="f"><span>Long-lived access token</span><input type="password" id="ha-token" autocomplete="off" placeholder="${cf.tokenSet ? 'Saved (' + esc(cf.tokenHint) + ') — paste a new one to replace it' : 'Paste the token here'}"></label>
      </div>
      <details class="hint" style="margin:6px 0 0"><summary>How do I get a token?</summary>
        <ol style="margin:8px 0 0;padding-left:20px;line-height:1.6">
          <li>In Home Assistant, click your name at the bottom of the left sidebar.</li>
          <li>Open the <b>Security</b> tab and scroll to <b>Long-lived access tokens</b>.</li>
          <li>Click <b>Create token</b>, name it “Prisma Sky”, and copy it — it’s only shown once.</li>
        </ol>
        <p style="margin:8px 0 0">Use the address you’d type into a browser on your home network. A local <b>http://</b> address is the most reliable; Home Assistant behind HTTPS needs a valid certificate.</p></details>
      <div class="row" style="margin-top:12px"><button class="btn" id="ha-test">Test connection</button><button class="btn primary" id="ha-save">${st.configured ? 'Save' : 'Save & connect'}</button>
        <span id="ha-msg" class="hint" style="margin:0"></span>${cf.tokenSet ? '<span class="spacer"></span><button class="btn ghost danger small" id="ha-forget">Disconnect</button>' : ''}</div></div>
    <div id="ha-more"></div>`;
  const msg = (t, bad) => { const m = $('#ha-msg'); m.textContent = t; m.style.color = bad ? 'var(--danger,#d33)' : 'var(--muted)'; };
  $('#ha-test').onclick = async () => {
    msg('Connecting…');
    try { const r = await api('POST', '/api/admin/ha/test', { url: $('#ha-url').value, token: $('#ha-token').value }); msg(`✅ Connected to Home Assistant ${r.version} — ${r.entities} entities found.`); }
    catch (e) { msg(e.message, true); }
  };
  $('#ha-save').onclick = async () => {
    const url = $('#ha-url').value.trim(), token = $('#ha-token').value.trim();
    if (!url) return msg('Enter your Home Assistant address', true);
    if (!token && !cf.tokenSet) return msg('Paste a long-lived access token', true);
    msg('Connecting…');
    try {
      await api('POST', '/api/admin/ha/test', { url, token });
      await haSave({ url, token }, true);
      for (let i = 0; i < 20 && HA.status.state !== 'connected'; i++) { await new Promise(r => setTimeout(r, 400)); HA = await api('GET', '/api/admin/ha'); }
      await reload(); toast('Connected to Home Assistant'); SECTIONS.smarthome(c);
    } catch (e) { msg(e.message, true); }
  };
  if ($('#ha-forget')) $('#ha-forget').onclick = async () => {
    if (!confirm('Disconnect from Home Assistant? Your layout choices are kept.')) return;
    await haSave({ clearToken: true }, true); await reload(); SECTIONS.smarthome(c);
  };
  if (!st.configured) return;
  if (!connected) {
    $('#ha-more').innerHTML = '<div class="panel"><p class="hint" style="margin:0">Once Prisma Sky can reach Home Assistant, you can choose what appears on the tablet here.</p></div>';
    return;
  }

  const more = $('#ha-more');
  more.innerHTML = `<div class="panel"><h2>2. Choose what appears in the Smart Home tab</h2>
      <div class="ha-src">
        <label class="ha-opt ${cf.source === 'lovelace' ? 'on' : ''}"><input type="radio" name="ha-src" value="lovelace" ${cf.source === 'lovelace' ? 'checked' : ''}><b>Use a Home Assistant dashboard</b><small>Design it in Home Assistant; edits show up on the tablet automatically.</small></label>
        <label class="ha-opt ${cf.source === 'manual' ? 'on' : ''}"><input type="radio" name="ha-src" value="manual" ${cf.source === 'manual' ? 'checked' : ''}><b>Pick devices here</b><small>Choose devices and sort them into groups in this console.</small></label>
      </div>
      <div id="ha-src-body"></div></div>
    <div class="panel"><h2>3. Home screen widget</h2>
      <p class="hint" style="margin-top:0">Favorite devices for the <b>💡 Smart Home</b> widget. Add the widget under <a href="#layout">Home layout</a>.</p>
      <div class="ha-chips" id="ha-favs">${(cf.favorites || []).map(id => haChip(id, `<button class="x" data-rm="${esc(id)}" title="Remove">✕</button>`)).join('') || '<span class="hint">No favorites yet.</span>'}</div>
      <div class="row" style="margin-top:10px"><button class="btn small" id="ha-fav-add">＋ Choose favorites</button></div></div>
    <div class="panel"><h2>4. Ask for the parent PIN</h2>
      <p class="hint" style="margin-top:0">${hasPin ? 'The tablet asks for the parent PIN before these actions. Locking and closing never ask.' : 'Set a parent PIN under <a href="#settings">Settings</a> to protect these actions.'}</p>
      <label class="check"><input type="checkbox" data-pin="locks" ${cf.pin.locks ? 'checked' : ''}> Unlocking doors</label>
      <label class="check"><input type="checkbox" data-pin="garage" ${cf.pin.garage ? 'checked' : ''}> Opening garage doors and gates</label>
      <label class="check"><input type="checkbox" data-pin="alarm" ${cf.pin.alarm ? 'checked' : ''}> Disarming the alarm</label></div>
    <div class="panel"><h2>5. Smooth live video <small class="hint" style="font-weight:600">optional · for Frigate</small></h2>
      <p class="hint" style="margin-top:0">Tapping a camera opens live video. Through Home Assistant, Frigate cameras only send a couple of pictures a second. If you use Frigate, enter its go2rtc address for smooth live view straight from Frigate. Screens that play video well get go2rtc’s video. Old iPads and the Raspberry Pi 3 get a full-speed picture stream instead, which Prisma Sky shrinks to fit the screen. To choose for one screen, add <code>?live=video</code> or <code>?live=pictures</code> to its dashboard address (<code>?live=auto</code> goes back to automatic). You need port <b>1984</b> open on Frigate (<code>- "1984:1984"</code> under <code>ports:</code> in its Docker compose file).</p>
      <div class="row" style="align-items:flex-end"><label class="f" style="flex:1;max-width:420px"><span>go2rtc address</span><input type="url" id="g2-url" value="${esc((cf.live || {}).url || '')}" placeholder="http://192.168.1.4:1984"></label>
        <button class="btn" id="g2-check">Check</button><button class="btn primary" id="g2-save">Save</button></div>
      <p id="g2-msg" class="hint"></p>
      <div id="g2-cams"></div></div>`;
  $$('input[name=ha-src]', more).forEach(r => r.onchange = async () => { await haSave({ source: r.value }); SECTIONS.smarthome(c); });
  $$('[data-pin]', more).forEach(x => x.onchange = () => haSave({ pin: Object.assign({}, cf.pin, { [x.dataset.pin]: x.checked }) }));
  $('#ha-fav-add').onclick = () => haPicker('Favorites for the Home screen', cf.favorites || [], async ids => { await haSave({ favorites: ids }); SECTIONS.smarthome(c); });
  $$('#ha-favs [data-rm]').forEach(b => b.onclick = async () => { await haSave({ favorites: cf.favorites.filter(x => x !== b.dataset.rm) }); SECTIONS.smarthome(c); });

  // smooth live video: go2rtc address + which stream each camera uses
  const g2msg = (t, bad) => { const m = $('#g2-msg'); m.textContent = t; m.style.color = bad ? 'var(--danger,#d33)' : 'var(--muted)'; };
  const camIds = (() => {
    const all = [];
    ((HA.layout && HA.layout.views) || []).forEach(v => v.groups.forEach(g => g.items.forEach(i => all.push(i.e))));
    (cf.favorites || []).forEach(e => all.push(e));
    return [...new Set(all.filter(e => e && e.indexOf('camera.') === 0))];
  })();
  const showCams = streams => {
    const live = cf.live || { streams: {} }, box = $('#g2-cams'), list = streams || [];
    if (!camIds.length) { box.innerHTML = '<p class="hint">No cameras on the Smart Home layout yet.</p>'; return; }
    const videoOf = id => (live.streams || {})[id] || id.replace(/^camera\./, '');
    const autoPic = id => [videoOf(id) + '_mjpeg', id.replace(/^camera\./, '') + '_mjpeg'].find(n => list.includes(n)) || '';
    const rows = camIds.map(id => {
      const cur = (live.streams || {})[id] || '', pcur = (live.pictures || {})[id] || '';
      const opts = [`<option value="">Automatic (${esc(id.replace(/^camera\./, ''))})</option>`].concat(list.map(n => `<option ${n === cur ? 'selected' : ''}>${esc(n)}</option>`));
      if (cur && !list.includes(cur)) opts.push(`<option selected>${esc(cur)}</option>`);
      const ap = autoPic(id);
      const popts = [`<option value="">Automatic (${ap ? esc(ap) : 'Home Assistant'})</option>`, `<option value="ha" ${pcur === 'ha' ? 'selected' : ''}>Home Assistant (a couple of pictures a second)</option>`]
        .concat(list.map(n => `<option ${n === pcur ? 'selected' : ''}>${esc(n)}</option>`));
      if (pcur && pcur !== 'ha' && !list.includes(pcur)) popts.push(`<option selected>${esc(pcur)}</option>`);
      const hasPic = pcur ? pcur !== 'ha' : !!ap;
      return `<div class="g2-cam"><div class="g2-name">📷 ${esc(haName(id))} ${hasPic ? '<span class="pill ok">smooth on every screen</span>' : '<span class="pill">old iPads &amp; Pi 3: Home Assistant</span>'}</div>
        <div class="row"><label class="f" style="flex:1;min-width:200px"><span>Video (newer screens)</span><select data-g2cam="${esc(id)}">${opts.join('')}</select></label>
        <label class="f" style="flex:1;min-width:200px"><span>Picture stream (old iPads, Pi 3)</span><select data-g2pic="${esc(id)}">${popts.join('')}</select></label></div></div>`;
    }).join('');
    // Frigate config for cameras without a picture stream: go2rtc converts the video with FFmpeg
    const missing = list.length ? camIds.filter(id => !(live.pictures || {})[id] && !autoPic(id)) : [];
    const sub = id => { const v = videoOf(id); return list.includes(v + '_sub') ? v + '_sub' : v; };
    const yaml = missing.length ? `go2rtc:\n  streams:\n${missing.map(id => `    ${videoOf(id)}_mjpeg:\n      - "ffmpeg:${sub(id)}#video=mjpeg#width=1280#hardware"`).join('\n')}` : '';
    box.innerHTML = rows + (missing.length ? `<div class="g2-help"><b>Make it smooth on old iPads and the Raspberry Pi 3</b>
      <p class="hint">Those screens need a <i>picture stream</i>. go2rtc only makes one when you ask it to convert the camera’s video. In Frigate, open <b>Settings → Configuration editor</b> and add these lines under the existing <code>go2rtc: streams:</code> section (keep your current streams). Then click <b>Save &amp; Restart</b> and press <b>Check</b> here. <code>#hardware</code> lets Frigate use the computer’s graphics chip for the conversion.</p>
      <pre class="g2-yaml">${esc(yaml)}</pre><button class="btn small" id="g2-copy">Copy</button></div>` : '');
    const save = async () => {
      const streams2 = {}, pics = {};
      $$('[data-g2cam]', box).forEach(x => { if (x.value) streams2[x.dataset.g2cam] = x.value; });
      $$('[data-g2pic]', box).forEach(x => { if (x.value) pics[x.dataset.g2pic] = x.value; });
      await haSave({ live: { streams: streams2, pictures: pics } }); cf.live = Object.assign({}, cf.live, { streams: streams2, pictures: pics }); toast('Saved'); showCams(list);
    };
    $$('[data-g2cam], [data-g2pic]', box).forEach(sel => sel.onchange = save);
    const cp = $('#g2-copy', box);
    if (cp) cp.onclick = () => { navigator.clipboard.writeText(yaml).then(() => toast('Copied'), () => toast('Select the text and copy it', true)); };
  };
  const g2check = async quiet => {
    const url = $('#g2-url').value.trim();
    if (!url) { if (!quiet) g2msg('Enter the go2rtc address, e.g. http://192.168.1.4:1984', true); showCams([]); return null; }
    if (!quiet) g2msg('Checking…');
    try {
      const r = await api('GET', '/api/admin/ha/go2rtc?url=' + encodeURIComponent(url));
      g2msg(`✅ Found go2rtc with ${r.streams.length} stream${r.streams.length === 1 ? '' : 's'}: ${r.streams.join(', ')}`);
      const missing = camIds.filter(id => !(cf.live && cf.live.streams && cf.live.streams[id]) && !r.streams.includes(id.replace(/^camera\./, '')));
      if (missing.length) g2msg(`✅ Found go2rtc with ${r.streams.length} streams. Pick a stream for: ${missing.map(haName).join(', ')}`);
      showCams(r.streams); return r.streams;
    } catch (e) { g2msg(e.message, true); showCams([]); return null; }
  };
  $('#g2-check').onclick = () => g2check(false);
  $('#g2-save').onclick = async () => {
    const url = $('#g2-url').value.trim();
    if (url && !(await g2check(false))) return;
    await haSave({ live: { url } }); cf.live = Object.assign({}, cf.live, { url }); await reload(); toast(url ? 'Smooth live video is on' : 'Smooth live video is off');
  };
  if ((cf.live || {}).url) g2check(true); else showCams([]);

  const body = $('#ha-src-body');
  if (cf.source === 'lovelace') {
    body.innerHTML = `<div class="row" style="align-items:flex-end;margin-top:12px"><label class="f" style="flex:1;max-width:420px"><span>Dashboard</span><select id="ha-dash"><option>Loading…</option></select></label>
      <button class="btn small" id="ha-reload" title="Read the dashboard again">↻ Refresh</button></div>
      <p class="hint">Tip: in Home Assistant, go to <b>Settings → Dashboards → Add dashboard</b> and make one just for Prisma Sky. Every card’s devices become tiles here; headings and titles become groups, and each view becomes a tab.</p>
      <div id="ha-preview"></div>`;
    let dashes = [];
    try { dashes = await api('GET', '/api/admin/ha/dashboards'); } catch (e) {}
    $('#ha-dash').innerHTML = dashes.map(d => `<option value="${esc(d.url_path)}" ${d.url_path === (cf.dashboard || '') ? 'selected' : ''}>${esc(d.title)}</option>`).join('');
    const showPreview = async () => {
      const pv = $('#ha-preview'); pv.innerHTML = '<p class="hint">Reading the dashboard…</p>';
      let L;
      try { L = (await api('POST', '/api/admin/ha/refresh', {})).layout; } catch (e) { pv.innerHTML = `<div class="warn">${esc(e.message)}</div>`; return; }
      const hidden = new Set(HA.config.hidden || []);
      pv.innerHTML = (L.warnings || []).map(w => `<div class="warn">${esc(w)}</div>`).join('') +
        (L.views.length ? `<p class="hint">Tap a device to hide it from the tablet. ${hidden.size ? hidden.size + ' hidden.' : ''}</p>` : '') +
        L.views.map(v => `<div class="ha-view"><div class="ha-vt">${esc(v.title)}</div>${v.groups.map(g => `<div class="ha-group">${g.title ? `<div class="ha-gt">${esc(g.title)}</div>` : ''}<div class="ha-chips">${
          g.items.map(i => i.e ? haChip(i.e).replace('class="ha-chip"', `class="ha-chip toggle${hidden.has(i.e) ? ' hid' : ''}" title="${hidden.has(i.e) ? 'Hidden — click to show' : 'Click to hide'}"`).replace(`<span class="n">${esc(haName(i.e))}</span>`, `<span class="n">${esc(i.name || haName(i.e))}</span>`) : `<span class="ha-chip text">📝 ${esc((i.text || '').slice(0, 40))}</span>`).join('')}</div></div>`).join('')}</div>`).join('');
      $$('.ha-chip.toggle', pv).forEach(ch => ch.onclick = async () => {
        const id = ch.dataset.id, h = new Set(HA.config.hidden || []);
        h.has(id) ? h.delete(id) : h.add(id);
        await haSave({ hidden: [...h] }, true);
        ch.classList.toggle('hid', h.has(id));
      });
    };
    $('#ha-dash').onchange = async e => { await haSave({ dashboard: e.target.value }, true); showPreview(); };
    $('#ha-reload').onclick = showPreview;
    showPreview();
  } else {
    const groups = (cf.manual || []).map(g => ({ title: g.title, entities: g.entities.slice() }));
    const saveGroups = async () => { await haSave({ manual: groups }, true); drawGroups(); };
    const drawGroups = () => {
      body.innerHTML = groups.map((g, gi) => `<div class="ha-mgroup" data-gi="${gi}"><div class="row" style="align-items:center">
          <input type="text" class="ha-gtitle" value="${esc(g.title)}" placeholder="Group name (e.g. Living Room)" style="max-width:320px">
          <span class="spacer"></span>${gi > 0 ? '<button class="btn small ghost" data-up title="Move up">↑</button>' : ''}<button class="btn small" data-add>＋ Devices</button><button class="btn small ghost danger" data-del title="Remove group">✕</button></div>
        <div class="ha-chips" style="margin-top:8px">${g.entities.map((id, ei) => haChip(id, `${ei > 0 ? `<button class="x" data-left="${ei}" title="Move left">‹</button>` : ''}<button class="x" data-rm="${ei}" title="Remove">✕</button>`)).join('') || '<span class="hint">No devices yet.</span>'}</div></div>`).join('') +
        `<div class="row" style="margin-top:12px"><button class="btn small" id="ha-gadd">＋ Add a group</button></div>`;
      $$('.ha-mgroup', body).forEach(el => {
        const g = groups[+el.dataset.gi];
        $('.ha-gtitle', el).onchange = e => { g.title = e.target.value; saveGroups(); };
        $('[data-add]', el).onclick = () => haPicker('Devices for ' + (g.title || 'this group'), g.entities, async ids => { g.entities = ids; await saveGroups(); });
        $('[data-del]', el).onclick = () => { if (g.entities.length && !confirm('Remove this group?')) return; groups.splice(+el.dataset.gi, 1); saveGroups(); };
        const up = $('[data-up]', el); if (up) up.onclick = () => { const i = +el.dataset.gi; groups.splice(i - 1, 0, groups.splice(i, 1)[0]); saveGroups(); };
        $$('[data-rm]', el).forEach(b => b.onclick = () => { g.entities.splice(+b.dataset.rm, 1); saveGroups(); });
        $$('[data-left]', el).forEach(b => b.onclick = () => { const i = +b.dataset.left; g.entities.splice(i - 1, 0, g.entities.splice(i, 1)[0]); saveGroups(); });
      });
      $('#ha-gadd').onclick = () => { groups.push({ title: '', entities: [] }); drawGroups(); $$('.ha-gtitle', body).pop().focus(); };
    };
    if (!groups.length) groups.push({ title: '', entities: [] });
    drawGroups();
  }
};

const focusPos = p => { const f = p.focus || { x: 50, y: 40 }; return f.x + '% ' + f.y + '%'; };
// Same crop as the dashboard: focus a little below the middle, never past the photo's edges.
function cropPos(pw, ph, f, fw, fh) {
  if (!pw || !ph || !fw || !fh) return f.x + '% ' + f.y + '%';
  const k = Math.max(fw / pw, fh / ph), sw = pw * k, sh = ph * k;
  const axis = (focus, size, view, at) => size - view < 1 ? 50 : Math.round(Math.max(0, Math.min(1, (focus / 100 * size - at * view) / (size - view))) * 1000) / 10;
  return axis(f.x, sw, fw, 0.5) + '% ' + axis(f.y, sh, fh, 0.6) + '%';
}
// Pick the part of a photo that must stay in view when it's cropped to fill a
// screen (the screensaver and photo frames). Tap the photo; the previews show
// how it'll look on a wide screen, an iPad and a tall frame.
function focusDialog(p) {
  if (!p) return;
  let f = Object.assign({ x: 50, y: 40 }, p.focus || {}), auto = !p.focusManual;
  const url = '/photos/' + p.file;
  const body = `<p class="hint" style="margin-top:0">Tap the part that should always stay in view, such as people’s faces. Prisma Sky finds a spot on its own (“Automatic”); set one here when it guesses wrong.</p>
    <div class="fc-wrap"><div class="fc-pick" id="fc-pick"><img src="${esc(url)}" alt="" draggable="false"><div class="fc-dot" id="fc-dot"></div></div>
      <div class="fc-prev"><div><div class="fc-box" style="aspect-ratio:16/9"></div><span class="hint">Wide screen (Raspberry Pi)</span></div>
        <div><div class="fc-box" style="aspect-ratio:4/3"></div><span class="hint">iPad</span></div>
        <div><div class="fc-box" style="aspect-ratio:3/4;width:55%"></div><span class="hint">Tall photo frame</span></div></div></div>
    <p class="hint" id="fc-state" style="margin-bottom:0"></p>`;
  const dlg = dialog('Crop: what stays in view', body, { wide: true, saveLabel: 'Save', onSave: async () => {
    await run(() => api('PUT', '/api/admin/photos/' + p.id, { focus: auto ? null : f }), auto ? 'Back to automatic' : 'Saved');
    await reload(); render();
  } });
  const foot = $('footer', dlg);
  const autoBtn = document.createElement('button'); autoBtn.className = 'btn'; autoBtn.textContent = 'Use automatic';
  foot.insertBefore(autoBtn, foot.firstChild);
  const draw = () => {
    $('#fc-dot', dlg).style.left = f.x + '%'; $('#fc-dot', dlg).style.top = f.y + '%';
    $$('.fc-box', dlg).forEach(b => { b.style.backgroundImage = `url('${url}')`; b.style.backgroundPosition = cropPos(p.w, p.h, f, b.clientWidth, b.clientHeight); });
    $('#fc-state', dlg).textContent = auto ? (p.focusManual ? 'Automatic: saved photos get their spot worked out again.' : 'Automatic spot (worked out by Prisma Sky).') : 'Your spot.';
    autoBtn.disabled = auto;
  };
  const pick = $('#fc-pick', dlg);
  const setFrom = e => {
    const r = $('img', pick).getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
    f = { x: Math.round(Math.max(0, Math.min(1, (t.clientX - r.left) / r.width)) * 100), y: Math.round(Math.max(0, Math.min(1, (t.clientY - r.top) / r.height)) * 100) };
    auto = false; draw();
  };
  let down = false;
  pick.addEventListener('pointerdown', e => { down = true; pick.setPointerCapture(e.pointerId); setFrom(e); });
  pick.addEventListener('pointermove', e => { if (down) setFrom(e); });
  pick.addEventListener('pointerup', () => { down = false; });
  autoBtn.onclick = () => { auto = true; if (!p.focusManual && p.focus) f = Object.assign({}, p.focus); draw(); };
  draw();
}
SECTIONS.photos = c => {
  c.innerHTML = `<h1>🖼️ Photos</h1><p class="lead">Photos are used by the Photo frame widget, the Photos tab and the screensaver. Large photos are automatically resized so older iPads don’t run out of memory. (HEIC: export as JPEG first.)</p>
    <div class="drop" id="drop">Drag photos here or <label class="btn" style="margin-left:6px">Choose files<input type="file" id="file" accept="image/*" multiple hidden></label><div id="up-status" style="margin-top:8px"></div></div>
    <div class="photo-grid">${DB.photos.map(p => `<div class="photo"><div class="img" style="background-image:url('/photos/${esc(p.file)}');background-position:${cropPos(p.w, p.h, p.focus || { x: 50, y: 40 }, 4, 3)}">
        <button class="ph-focus-btn" data-focus="${p.id}" title="Choose which part stays in view when the photo is cropped">🎯 Crop${p.focusManual ? ' ✓' : ''}</button></div>
      <div class="meta"><input type="text" value="${esc(p.caption || '')}" placeholder="Caption" data-cap="${p.id}"><button class="btn small danger" data-del="${p.id}">✕</button></div></div>`).join('')}</div>
    ${DB.photos.length ? '' : '<div class="panel empty">No photos yet.</div>'}`;
  const upload = async files => {
    files = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    for (let i = 0; i < files.length; i += 10) {
      $('#up-status').textContent = `Uploading ${Math.min(i + 10, files.length)} of ${files.length}…`;
      const fd = new FormData(); files.slice(i, i + 10).forEach(f => fd.append('photos', f));
      await run(() => api('POST', '/api/admin/photos', fd));
    }
    toast(`Uploaded ${files.length} photo(s)`); await reload(); render();
  };
  $('#file').onchange = e => upload(e.target.files);
  const drop = $('#drop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); upload(e.dataTransfer.files); };
  $$('[data-cap]', c).forEach(i => i.onchange = () => run(() => api('PUT', '/api/admin/photos/' + i.dataset.cap, { caption: i.value }), 'Caption saved'));
  $$('[data-focus]', c).forEach(b => b.onclick = () => focusDialog(DB.photos.find(p => p.id === b.dataset.focus)));
  $$('[data-del]', c).forEach(b => b.onclick = async () => { if (!confirm('Delete this photo?')) return; await run(() => api('DELETE', '/api/admin/photos/' + b.dataset.del)); await reload(); render(); });
};

SECTIONS.backup = c => {
  c.innerHTML = `<h1>💾 Backup & restore</h1><p class="lead">Everything (settings, family, chores, lists, meals, local events) lives in <code>/data/db.json</code> inside the Docker volume. Photos are in <code>/data/photos</code>.</p>
    <div class="panel"><h2>Download backup</h2><p>Saves all data except photo files as JSON.</p><a class="btn primary" href="/api/admin/backup">Download backup</a></div>
    <div class="panel"><h2>Restore</h2><p>Replaces all current data with a backup file.</p><input type="file" id="restore" accept="application/json,.json"></div>
    <div class="panel"><h2>Reset stars</h2><p>Set every family member’s stars back to zero (e.g. at the start of a new week).</p><button class="btn danger" id="reset-stars">Reset all stars</button></div>`;
  $('#restore').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!confirm('Replace ALL current data with this backup?')) return;
    let data; try { data = JSON.parse(await f.text()); } catch (err) { return toast('Not a valid JSON file', true); }
    await run(() => api('POST', '/api/admin/restore', data), 'Restored'); await reload(); render();
  };
  $('#reset-stars').onclick = async () => { if (!confirm('Reset all stars to 0?')) return; await run(() => api('POST', '/api/admin/reset-stars'), 'Stars reset'); await reload(); };
};

SECTIONS.setup = c => {
  const url = location.origin + '/';
  c.innerHTML = `<h1>📱 iPad setup</h1><p class="lead">Turn an old iPad into a full-screen family dashboard.</p>
  <div class="panel"><h2>1. Install as a web app</h2><ol>
    <li>On the iPad, open <b>Safari</b> and go to <code>${esc(url)}</code></li>
    <li>Tap the <b>Share</b> button → <b>Add to Home Screen</b> → <b>Add</b>.</li>
    <li>Launch <b>Prisma Sky</b> from the home screen. It opens full-screen with no Safari toolbars.</li></ol>
    <p class="hint">Tip: give the server a fixed IP (DHCP reservation in your router) so the bookmark keeps working.</p></div>
  <div class="panel"><h2>2. Keep the screen on</h2><ul>
    <li><b>Settings → Display & Brightness → Auto-Lock → Never</b>.</li>
    <li>Keep the iPad plugged in. On iPadOS 17+, consider <b>Settings → Battery → Battery Health → Optimized Charging</b>, or a smart plug on a schedule to protect the battery.</li></ul></div>
  <div class="panel"><h2>3. Lock it to the dashboard (optional)</h2><ul>
    <li><b>Settings → Accessibility → Guided Access</b> → turn on, set a passcode.</li>
    <li>Open Prisma Sky and triple-click the Home (or top) button → <b>Start</b>. Kids can’t leave the app.</li>
    <li>In Guided Access options you can also set <b>Display Auto-Lock: Never</b>.</li></ul></div>
  <div class="panel"><h2>4. Night time</h2><p>Web apps can’t turn off the backlight, so use <b>Sleep & screensaver</b> to show a dim clock or a black screen at night, and optionally lower brightness with a <b>Shortcuts → Automation → Time of Day → Set Brightness</b> automation (iPadOS 13+).</p></div>
  <div class="panel"><h2>On your iPhone</h2><p>Open <code>${esc(url)}</code> in Safari on your phone. The dashboard switches to a phone layout automatically: tabs at the bottom (extra tabs under <b>More</b>), full-size text, and screens that scroll. Tap Share → <b>Add to Home Screen</b> for an app icon. This admin console also works on a phone — use the ☰ menu at the top.</p><p class="hint" style="color:var(--muted)">The first four enabled tabs go in the phone's bottom bar, so put the ones you use most on your phone first under <a href="#tabs">Navigation tabs</a>.</p></div>
  <div class="panel"><h2>Version</h2><p>You are running <b>Prisma Sky v${esc(APP_VERSION)}</b>. See <a href="https://github.com/Averexs/prisma-sky/releases" target="_blank" rel="noopener">what’s new</a>. To update: <code>docker compose pull &amp;&amp; docker compose up -d</code></p></div>
  <div class="panel"><h2>Compatibility</h2><p>The dashboard is written for Safari on iOS 9.3 and later (iPad 2/3/4, iPad mini 1–4, iPad Air 1–2 and every newer iPad). Older iOS versions may not show some newer emoji — pick classic emoji for icons on very old devices.</p></div>`;
};

// ---------------------------------------------------------------- recipes
const fmtMins = m => { if (!m) return ''; const h = Math.floor(m / 60), mm = m % 60; return h ? `${h} hr${mm ? ' ' + mm + ' min' : ''}` : `${mm} min`; };
const recipeThumb = r => r.image ? `<span class="rthumb" style="background-image:url('${esc(r.image)}')"></span>` : `<span class="rthumb emoji">${esc(r.icon || '🍽️')}</span>`;
// ---- "Save to Prisma Sky" from the user's own browser -----------------------
// Many large recipe sites only allow real browser visits. The bookmarklet sends
// the page the user is already looking at to the dashboard, which opens the
// review form. (Same code as the tablet app's.)
function bookmarkletCode() {
  const H = location.origin;
  return "javascript:(function(){var H='" + H + "',w=window.open(H+'/#import','prismasky');" +
    "if(!w){alert('Please allow pop-ups for this site, then tap Save to Prisma Sky again.');return}" +
    "var d={type:'prisma-sky-import',html:document.documentElement.outerHTML,url:location.href},n=0," +
    "t=setInterval(function(){try{w.postMessage(d,H)}catch(e){}if(++n>60)clearInterval(t)},500);" +
    "window.addEventListener('message',function(e){if(e.origin===H&&e.data==='prisma-sky-received')clearInterval(t)})})();";
}
function copyText(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  if (!ok && navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text); ok = true; }
  return ok;
}
function browserImportPanel() {
  const endpoint = location.origin + '/api/recipes/import-html';
  // iPhone/iPad Safari won't run a bookmark link tapped on a page ("Cannot Run Script"), so
  // only show the drag-to-bookmarks button on computers
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return `<div id="bm-panel" style="margin-top:12px">
    <p>Some recipe sites don’t let apps read their pages. Pasting the recipe text always works, but if you save recipes from such sites often, a bookmark or Share-menu shortcut is quicker: it sends the page you are looking at to Prisma Sky.</p>
    <div class="bm-grid">
      ${ios ? '' : `<div><h3>💻 On a computer</h3><p>Drag this button to your browser’s bookmarks bar. On a recipe page, click it.</p>
        <p><a class="bm-btn" id="bm-link" href="${esc(bookmarkletCode())}">🌈 Save to Prisma Sky</a></p></div>`}
      <div><h3>📱 On iPhone or iPad (Safari)</h3><ol>
        <li><button class="btn small" id="bm-copy" type="button">📋 Copy bookmark code</button></li>
        <li>Bookmark any page (Share → <b>Add Bookmark</b>) and name it <b>Save to Prisma Sky</b>.</li>
        <li>Open Bookmarks → <b>Edit</b> → that bookmark, and replace its address with the copied code.</li>
        <li>On a recipe page, open Bookmarks and tap <b>Save to Prisma Sky</b>. Prisma Sky opens with the recipe ready to review.</li></ol>
        <p class="hint" style="color:var(--muted)">Run it from the Bookmarks list while the recipe page is open. Tapping a bookmark link on a web page, or running it from Safari’s start page, gives “Cannot Run Script”.</p>
        <textarea id="bm-code" class="bm-code hidden" readonly>${esc(bookmarkletCode())}</textarea></div>
    </div>
    <details class="bm-shortcut"><summary>Optional: add it to the iPhone Share menu with a Shortcut</summary>
      <p>This saves recipes straight from Safari’s <b>Share</b> button, without a review step.</p><ol>
        <li>On the iPhone or iPad, open <b>Settings → Apps → Shortcuts → Advanced</b> and turn on <b>Allow Running Scripts</b>. (Without it, the shortcut can’t read the page.)</li>
        <li>In the <b>Shortcuts</b> app, create a new shortcut.</li>
        <li>Tap ⓘ (or the shortcut name) → turn on <b>Show in Share Sheet</b>, and set it to receive <b>Safari web pages</b>.</li>
        <li>Add <b>Run JavaScript on Web Page</b> and replace its code with:<br><code>completion(document.documentElement.outerHTML);</code></li>
        <li>Add <b>Get Contents of URL</b>: URL <code>${esc(endpoint)}</code>, Method <b>POST</b>, Request Body <b>JSON</b> with three fields — <code>html</code> (Text) = <i>JavaScript Result</i>, <code>url</code> (Text) = <i>Shortcut Input</i>, <code>save</code> (Boolean) = <b>True</b>.</li>
        <li>Add <b>Get Dictionary Value</b> for key <code>message</code>, then <b>Show Notification</b> with that value.</li>
        <li>Name it <b>Save to Prisma Sky</b>. On a recipe in Safari, tap Share → <b>Save to Prisma Sky</b>.</li></ol>
      <p class="hint" style="color:var(--muted)">The phone has to be on the same network as Prisma Sky (or connected through your VPN).</p></details>
  </div>`;
}
function wireBrowserImportPanel(c) {
  const link = $('#bm-link', c);
  if (link) link.addEventListener('click', e => { e.preventDefault(); toast('Drag this button to your bookmarks bar — then click it on a recipe page'); });
  const copy = $('#bm-copy', c);
  if (copy) copy.onclick = () => {
    if (copyText(bookmarkletCode())) toast('Copied — now paste it into the bookmark’s address');
    else { const t = $('#bm-code', c); t.classList.remove('hidden'); t.focus(); t.select(); toast('Select the code and copy it', true); }
  };
  const go = $('#rc-goto-bm', c);
  if (go) go.onclick = e => { e.preventDefault(); $('#bm-panel').scrollIntoView({ behavior: 'smooth' }); };
}

// RecipeSage sync: recipes come over from a RecipeSage account (one way),
// using an access token the user creates in RecipeSage.
let rsPoll = null;
function wireRecipeSage(c) {
  const box = $('#rs-body', c);
  if (!box) return;
  const when = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : mdy(ymd(new Date(t))); };
  const draw = st => {
    if (!document.body.contains(box)) return;
    const busy = st.running;
    const prog = busy && st.status ? `${esc(st.status.phase || 'Syncing…')}${st.status.total ? ` ${st.status.done} of ${st.status.total}` : ''}` : '';
    const last = st.last ? `<p class="hint" style="margin:10px 0 0;color:${st.last.ok ? 'var(--muted)' : 'var(--danger,#d33)'}">${st.last.ok ? '✓' : '⚠️'} Last sync ${when(st.last.at)}: ${esc(st.last.message)}</p>` : '';
    if (!st.tokenSet) {
      box.innerHTML = `<p class="hint" style="margin-top:0">Bring your RecipeSage recipes over automatically and keep them up to date — no export files. Changes go one way: RecipeSage → Prisma Sky.</p>
        <div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">
          <div class="f"><label>RecipeSage email</label><input type="email" id="rs-email" autocomplete="off" value="${esc(st.email || '')}"></div>
          <div class="f"><label>RecipeSage password</label><input type="password" id="rs-pass" autocomplete="off"></div></div>
        <div class="row" style="margin-top:10px;align-items:center"><button class="btn primary" id="rs-login">Sign in and sync</button><span class="hint" id="rs-msg" style="margin:0;color:var(--muted)"></span></div>
        <p class="hint" style="margin:10px 0 0">Prisma Sky signs in to RecipeSage once and keeps only the sign-in RecipeSage gives back — your password isn’t saved. The sign-in stays on this server and is never sent to the tablets. It lasts as long as Prisma Sky keeps syncing; signing out of all devices in RecipeSage ends it.</p>
        <details style="margin-top:10px"><summary class="hint" style="cursor:pointer">Self-hosted RecipeSage?</summary>
          <div class="f" style="margin-top:8px"><label>RecipeSage API address</label><input id="rs-api" placeholder="${esc(st.defaultApi)}" value="${esc(st.api)}"><span class="hint">Leave empty for recipesage.com. For your own server, use its API address, e.g. http://192.168.1.20:3000/api/</span></div></details>
        <details style="margin-top:6px"><summary class="hint" style="cursor:pointer">Use an access token instead</summary>
          <p class="hint" style="margin:8px 0">Newer RecipeSage versions can create read-only access tokens under <b>Settings → Connected Apps</b> (not on recipesage.com yet). Tick only <b>See your recipes and labels</b>.</p>
          <div class="row"><input type="password" id="rs-token" placeholder="Paste a RecipeSage access token" autocomplete="off" style="flex:1;min-width:220px"><button class="btn" id="rs-save">Connect with token</button></div></details>
        ${last}`;
      const go = async (btn, fn) => {
        btn.disabled = true; $('#rs-msg', box).textContent = 'Signing in…';
        try { draw(await fn()); follow(); }
        catch (e) { $('#rs-msg', box).textContent = ''; toast(e.message, true); btn.disabled = false; }
      };
      $('#rs-login', box).onclick = e => {
        const email = $('#rs-email', box).value.trim(), password = $('#rs-pass', box).value;
        if (!email || !password) { toast('Enter your RecipeSage email and password', true); return; }
        go(e.target, () => api('POST', '/api/admin/recipesage/login', { email, password, api: $('#rs-api', box).value }));
      };
      $('#rs-pass', box).onkeydown = e => { if (e.key === 'Enter') $('#rs-login', box).click(); };
      $('#rs-save', box).onclick = e => {
        const token = $('#rs-token', box).value.trim();
        if (!token) { toast('Paste the access token first', true); return; }
        go(e.target, async () => { await api('PUT', '/api/admin/recipesage', { token, api: $('#rs-api', box).value }); return api('POST', '/api/admin/recipesage/sync', {}); });
      };
      return;
    }
    const who = st.mode === 'login' ? `Signed in as <b>${esc(st.email)}</b>` : `Connected with token <code>${esc(st.tokenHint)}</code>`;
    box.innerHTML = `<p class="hint" style="margin-top:0">${who}${st.api ? ' on ' + esc(st.api) : ''} · ${st.linked} recipe${st.linked === 1 ? '' : 's'} from RecipeSage.
        Changes go one way: edit recipes in RecipeSage — edits made here are replaced the next time that recipe changes in RecipeSage.</p>
      <div class="row" style="align-items:center"><button class="btn primary" id="rs-sync" ${busy ? 'disabled' : ''}>🔄 Sync now</button><span class="hint" style="margin:0;color:var(--muted)">${prog}</span></div>
      ${last}
      <label class="check" style="margin-top:12px"><input type="checkbox" id="rs-auto" ${st.auto ? 'checked' : ''}> Sync automatically every 6 hours</label>
      <label class="check"><input type="checkbox" id="rs-rm" ${st.removeDeleted ? 'checked' : ''}> Remove recipes here when they’re deleted in RecipeSage</label>
      ${st.skipped ? `<p class="hint" style="margin:8px 0 0">${st.skipped} RecipeSage recipe${st.skipped === 1 ? '' : 's'} you deleted here won’t come back. <a href="#" id="rs-restore">Bring them back</a></p>` : ''}
      <div class="row" style="margin-top:12px"><button class="btn small" id="rs-new">${st.mode === 'login' ? 'Sign in again' : 'Use a different token'}</button><button class="btn small ghost danger" id="rs-off">Disconnect</button></div>`;
    $('#rs-sync', box).onclick = async () => { try { draw(await api('POST', '/api/admin/recipesage/sync', {})); follow(); } catch (e) { toast(e.message, true); } };
    $('#rs-auto', box).onchange = e => api('PUT', '/api/admin/recipesage', { auto: e.target.checked }).then(() => toast(e.target.checked ? 'Automatic sync is on' : 'Automatic sync is off'), err => toast(err.message, true));
    $('#rs-rm', box).onchange = e => api('PUT', '/api/admin/recipesage', { removeDeleted: e.target.checked }).catch(err => toast(err.message, true));
    const rest = $('#rs-restore', box);
    if (rest) rest.onclick = async e => { e.preventDefault(); try { draw(await api('POST', '/api/admin/recipesage/restore', {})); follow(); } catch (err) { toast(err.message, true); } };
    $('#rs-new', box).onclick = () => draw(Object.assign({}, st, { tokenSet: false }));
    $('#rs-off', box).onclick = async () => {
      if (!confirm('Disconnect RecipeSage? Your recipes stay in Prisma Sky; they just stop syncing.')) return;
      try { draw(await api('POST', '/api/admin/recipesage/disconnect', {})); toast('RecipeSage disconnected'); } catch (e) { toast(e.message, true); }
    };
  };
  // While a sync runs, check on it every 2 seconds and refresh the recipe grid at the end.
  const follow = () => {
    clearTimeout(rsPoll);
    rsPoll = setTimeout(async () => {
      if (!document.body.contains(box)) return;
      let st; try { st = await api('GET', '/api/admin/recipesage'); } catch (e) { return; }
      if (st.running) { draw(st); follow(); return; }
      if (st.last) toast(st.last.ok ? 'RecipeSage: ' + st.last.message : st.last.message, !st.last.ok);
      if (document.querySelector('.dlg-bg')) { draw(st); return; }
      const y = window.scrollY; await reload(); render(); window.scrollTo(0, y);
    }, 2000);
  };
  api('GET', '/api/admin/recipesage').then(st => { draw(st); if (st.running) follow(); }, e => { box.innerHTML = `<p class="hint">${esc(e.message)}</p>`; });
}

// Recipe files exported from other apps (RecipeSage JSON-LD, Tandoor, …)
function wireFileImport(c) {
  const input = $('#fi-file', c), drop = $('#fi-drop', c), out = $('#fi-preview', c);
  const preview = async file => {
    out.innerHTML = `<p class="hint">Reading ${esc(file.name)}…</p>`;
    const fd = new FormData(); fd.append('file', file);
    let d;
    try { d = await api('POST', '/api/recipes/import-file/preview', fd); }
    catch (e) { out.innerHTML = `<p class="hint" style="color:var(--danger,#d33)">${esc(e.message)}</p>`; return; }
    const fresh = d.count - d.duplicates;
    out.innerHTML = `<p style="margin:12px 0 8px"><b>${d.count} recipe${d.count === 1 ? '' : 's'}</b> found in ${esc(d.fileName)}${d.duplicates ? ` · ${d.duplicates} you already have` : ''}${d.withPhotos ? ` · ${d.withPhotos} with photos` : ''}</p>
      <div class="fi-list">${d.titles.map(t => `<div class="fi-row${t.dup ? ' dup' : ''}"><span>${esc(t.title)}</span><span class="hint">${t.dup ? 'already added' : (t.photo ? '📷 ' : '') + t.ingredients + ' ingredients'}</span></div>`).join('')}
      ${d.count > d.titles.length ? `<div class="fi-row"><span class="hint">…and ${d.count - d.titles.length} more</span></div>` : ''}</div>
      ${d.duplicates ? '<label class="check" style="margin-top:10px"><input type="checkbox" id="fi-dup"> Also import the ones I already have</label>' : ''}
      <div class="row" style="margin-top:12px"><button class="btn primary" id="fi-go">${fresh ? `Import ${fresh} recipe${fresh === 1 ? '' : 's'}` : 'Import'}</button><button class="btn" id="fi-cancel">Cancel</button></div>`;
    $('#fi-cancel').onclick = () => { out.innerHTML = ''; };
    $('#fi-go').onclick = async () => {
      const inc = !!($('#fi-dup') && $('#fi-dup').checked);
      if (!inc && !fresh) { toast('You already have all of these recipes'); out.innerHTML = ''; return; }
      $('#fi-go').disabled = true;
      try {
        const r = await api('POST', '/api/recipes/import-file/commit', { token: d.token, includeDuplicates: inc });
        toast(`Imported ${r.imported} recipe${r.imported === 1 ? '' : 's'}`);
        await reload(); render();
        if (r.photos) watchPhotos(r.job, r.photos);
      } catch (e) { toast(e.message, true); $('#fi-go').disabled = false; }
    };
  };
  $('#fi-sharpen', c).onclick = async e => {
    e.target.disabled = true;
    try {
      const r = await api('POST', '/api/recipes/sharpen-photos', {});
      if (!r.count) { toast('All recipe photos with a website link are already sharp'); e.target.disabled = false; return; }
      watchPhotos(r.job, r.count, true);
    } catch (err) { toast(err.message, true); e.target.disabled = false; }
  };
  input.onchange = () => { const f = input.files[0]; input.value = ''; if (f) preview(f); };
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) preview(f); });
}
// Photos download in the background after a file import; refresh the grid as they arrive.
function watchPhotos(job, total, sharpening) {
  const tick = async () => {
    let st; try { st = await api('GET', '/api/recipes/import-file/status/' + job); } catch (e) { return; }
    if ($('#fi-panel') && !document.querySelector('.dlg-bg') && !$('#fi-preview').innerHTML) {
      const y = window.scrollY, f = $('#rc-filter') && $('#rc-filter').value;
      await reload(); render(); window.scrollTo(0, y);
      if (f) { $('#rc-filter').value = f; $('#rc-filter').oninput({ target: $('#rc-filter') }); }
    }
    if (st.finished) {
      const b = $('#fi-sharpen'); if (b) b.disabled = false;
      const parts = [];
      if (st.improved) parts.push(`${st.improved} sharper photo${st.improved === 1 ? '' : 's'} from the original websites`);
      else if (sharpening) parts.push('No sharper photos were found on the original websites');
      if (st.failed) parts.push(`${st.failed} photo${st.failed === 1 ? '' : 's'} couldn’t be downloaded`);
      if (parts.length) toast(parts.join(' · '), !st.improved && !!st.failed);
      return;
    }
    setTimeout(tick, 4000);
  };
  toast(sharpening ? `Looking for sharper photos for ${total} recipe${total === 1 ? '' : 's'}… this runs in the background` : `Getting photos for ${total} recipe${total === 1 ? '' : 's'} in the background…`);
  setTimeout(tick, 3000);
}

SECTIONS.recipes = c => {
  const rs = DB.recipes.slice().sort((a, b) => a.title.localeCompare(b.title));
  c.innerHTML = `<div class="row"><h1>📖 Recipes</h1><span class="spacer"></span><button class="btn primary" id="rc-new">＋ Type in a recipe</button></div>
    <p class="lead">Recipes appear in the Recipes tab on the iPad and phone, can be planned as meals with one tap, and their ingredients can be sent to a shopping list.</p>
    <div class="panel"><h2>Add a recipe</h2>
      <label class="f"><span style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em">Paste a recipe link or the recipe text</span>
      <textarea id="rc-url" rows="4" placeholder="https://www.example.com/best-lasagna&#10;&#10;— or paste the recipe itself: title, ingredients and steps"></textarea></label>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="rc-import">Add recipe</button><span id="rc-busy" class="hint" style="color:var(--muted)"></span></div>
      <p class="hint" id="rc-msg" style="margin:10px 0 0;color:var(--muted)">Prisma Sky opens the page like a browser and reads the recipe. You can check everything before saving.</p></div>
    <div class="panel" id="rs-panel"><h2>Sync with RecipeSage</h2><div id="rs-body"><p class="hint">Loading…</p></div></div>
    <div class="panel" id="fi-panel"><h2>Import from another app</h2>
      <p class="hint" style="margin-top:0">Moving from RecipeSage, Tandoor or another recipe app? Export your recipes as <b>JSON-LD</b> and bring them all in at once.
      In RecipeSage: <b>Settings → Export Recipe Data → JSON-LD</b>.</p>
      <label class="fi-drop" id="fi-drop"><input type="file" id="fi-file" accept=".json,.jsonld,.txt,.html,.htm,application/json,application/ld+json">
        <span>📁 <b>Choose an export file</b> or drop it here</span></label>
      <div id="fi-preview"></div>
      <div class="row" style="margin-top:14px;align-items:center"><button class="btn small" id="fi-sharpen">✨ Get sharper photos</button>
        <span class="hint" style="margin:0;color:var(--muted)">Replaces small or blurry recipe photos with the full-size photo from each recipe’s original website.</span></div>
      <p class="hint" style="margin:12px 0 0">Going the other way? <a href="/api/recipes/export.jsonld" download>Download all ${DB.recipes.length} recipes as JSON-LD</a> — RecipeSage, Tandoor and Prisma Sky can all import it.</p></div>
    <details class="panel adv" id="bm-details"><summary><b>Advanced:</b> save recipes from your browser with a bookmark</summary>${browserImportPanel()}</details>
    <div class="row" style="margin-bottom:12px"><input type="search" id="rc-filter" placeholder="Search ${rs.length} recipe${rs.length === 1 ? '' : 's'}" style="max-width:340px"></div>
    <div class="rc-grid" id="rc-grid">${rs.map(r => {
      const planned = DB.meals.filter(m => m.recipeId === r.id && m.date >= ymd(new Date())).length;
      return `<div class="rc-card" data-id="${r.id}" data-t="${esc((r.title + ' ' + (r.tags || []).join(' ')).toLowerCase())}">${recipeThumb(r)}
        <div class="rc-body"><div class="rc-t">${r.favorite ? '❤️ ' : ''}${esc(r.title)}</div>
        <div class="rc-m">${[r.totalTime ? '⏱ ' + fmtMins(r.totalTime) : '', r.servings ? '🍽 ' + r.servings : '', (r.ingredients || []).length + ' ingredients', planned ? '📅 planned ' + planned + '×' : ''].filter(Boolean).join(' · ')}</div>
        ${(r.tags || []).length ? `<div>${r.tags.slice(0, 4).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}</div></div>`;
    }).join('') || '<div class="panel empty">No recipes yet — import one above or type one in.</div>'}</div>`;
  $('#rc-new').onclick = () => editRecipe({}, true);
  const doImport = async () => {
    const t = $('#rc-url').value.trim(), msg = $('#rc-msg');
    if (!t) { msg.textContent = 'Paste a link to a recipe, or copy the recipe’s text and paste it here.'; return; }
    const isLink = t.length < 400 && t.split('\n').length <= 3 && /https?:\/\/\S+|^[a-z0-9-]+(\.[a-z0-9-]+)+\/\S*$/i.test(t);
    const btn = $('#rc-import'); btn.disabled = true;
    $('#rc-busy').textContent = isLink ? 'Opening the recipe page… this can take up to 30 seconds' : 'Reading the recipe…';
    try {
      const r = isLink ? await api('POST', '/api/recipes/import', { url: t }) : Object.assign(await api('POST', '/api/recipes/parse-text', { text: t }), { fromText: true });
      msg.textContent = 'Prisma Sky opens the page like a browser and reads the recipe. You can check everything before saving.';
      editRecipe(r, true);
    } catch (e) {
      const why = e.data && e.data.details ? `<div style="margin-top:6px;font-size:12px">Why: ${esc(e.data.details)}</div>` : '';
      if (/doesn’t allow apps/.test(e.message)) {
        msg.innerHTML = '<b style="color:var(--text)">That website turned Prisma Sky away.</b> Open the recipe, copy the ingredients and steps, and paste them in the box above instead of the link.' + why;
        $('#rc-url').value = ''; $('#rc-url').focus();
      } else { msg.innerHTML = esc(e.message) + why; }
    } finally { btn.disabled = false; $('#rc-busy').textContent = ''; }
  };
  $('#rc-import').onclick = doImport;
  wireFileImport(c);
  wireBrowserImportPanel(c);
  wireRecipeSage(c);
  $('#rc-url').onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) doImport(); };
  $('#rc-filter').oninput = e => { const q = e.target.value.toLowerCase(); $$('.rc-card', c).forEach(x => x.style.display = x.dataset.t.includes(q) ? '' : 'none'); };
  $$('.rc-card', c).forEach(el => el.onclick = async () => editRecipe(await api('GET', '/api/recipes/' + el.dataset.id), false));
};
function editRecipe(r, isNew) {
  const img = r.image || '';
  let file = null, removeImage = false;
  const fields = [
    { k: 'title', l: 'Recipe name', wide: true }, { k: 'icon', l: 'Icon', t: 'emoji' },
    { k: 'servings', l: 'Servings', t: 'number', min: 1 }, { k: 'prepTime', l: 'Prep (minutes)', t: 'number', min: 0 }, { k: 'cookTime', l: 'Cook (minutes)', t: 'number', min: 0 },
    { k: 'description', l: 'Short description', t: 'textarea' },
    { k: 'ingredientsText', l: 'Ingredients — one per line', t: 'textarea' },
    { k: 'stepsText', l: 'Steps — one per line (start a line with ## for a section heading)', t: 'textarea' },
    { k: 'notes', l: 'Notes', t: 'textarea' },
    { k: 'tagsText', l: 'Tags (comma separated)', ph: 'dinner, chicken, quick' }, { k: 'url', l: 'Source link', t: 'url' }
  ];
  const obj = Object.assign({}, r, { ingredientsText: (r.ingredients || []).join('\n'), stepsText: (r.steps || []).join('\n'), tagsText: (r.tags || []).join(', ') });
  const synced = r.recipeSage && r.recipeSage.id ? '<div class="hint" style="margin:0 0 10px;color:var(--muted)">🔄 Synced from RecipeSage. Edits here are replaced the next time this recipe changes in RecipeSage.</div>' : '';
  const warn = isNew && r.archived ? `<div class="warn">That website turned Prisma Sky away, so this recipe comes from the Internet Archive’s copy of the page, saved ${esc(r.archived)}. Check it matches the current recipe before saving.</div>`
    : isNew && r.url && r.complete === false ? '<div class="warn">Couldn’t find full recipe details on that page — fill in what’s missing.</div>'
    : isNew && r.clipped ? '<div class="warn">This page had no recipe card, so Prisma Sky read it from the page. Please check the ingredients and steps.</div>'
    : isNew && r.fromText ? '<div class="warn">Check that the ingredients and steps landed in the right boxes, then save.</div>' : '';
  const dlg = dialog(isNew ? (r.url ? 'Imported recipe — review & save' : 'New recipe') : 'Edit recipe', `${synced}${warn}
    <div class="rc-photo-row">${img ? `<span class="rthumb big" id="rc-img" style="background-image:url('${esc(img)}')"></span>` : `<span class="rthumb big emoji" id="rc-img">📷</span>`}
      <div><label class="btn small">Choose photo<input type="file" id="rc-file" accept="image/*" hidden></label>
      ${img ? '<button class="btn small ghost danger" id="rc-rm" type="button">Remove photo</button>' : ''}
      <div class="hint" style="color:var(--muted);font-size:12px;margin-top:6px">${isNew && img ? 'Photo from the website will be saved with the recipe.' : 'JPEG or PNG. Large photos are resized automatically.'}</div></div></div>
    <div class="formroot">${formHtml(fields, obj)}</div>
    ${!isNew ? `<div class="row" style="margin-top:14px"><button class="btn small" id="rc-tolist" type="button">🛒 Add ingredients to a list</button><a class="btn small" href="/api/recipes/export.jsonld?id=${encodeURIComponent(r.id)}" download>⬇️ Export</a><button class="btn small" id="rc-fav" type="button">${r.favorite ? '💔 Remove from favorites' : '❤️ Add to favorites'}</button></div>` : ''}`, {
    saveLabel: 'Save recipe',
    onSave: async body => {
      const d = readForm($('.formroot', body), obj);
      if (!String(d.title || '').trim()) { toast('Give the recipe a name', true); return false; }
      const payload = {
        title: d.title, icon: d.icon, servings: d.servings, prepTime: d.prepTime, cookTime: d.cookTime, description: d.description,
        ingredients: d.ingredientsText, steps: d.stepsText, notes: d.notes, tags: d.tagsText, url: d.url,
        source: r.source || (d.url ? (d.url.match(/^https?:\/\/(?:www\.)?([^/]+)/) || [])[1] || '' : ''), author: r.author || '', yieldText: r.yieldText || ''
      };
      if (isNew && r.image && /^https?:/.test(r.image) && !removeImage) payload.imageUrl = r.image;
      if (removeImage) payload.removeImage = true;
      const saved = await run(() => isNew ? api('POST', '/api/recipes', payload) : api('PUT', '/api/recipes/' + r.id, payload));
      if (file) { const fd = new FormData(); fd.append('photo', file); await run(() => api('POST', `/api/recipes/${saved.id}/photo`, fd)); }
      toast('Recipe saved'); await reload(); render();
    },
    onDelete: isNew ? null : async () => { await run(() => api('DELETE', '/api/recipes/' + r.id), 'Recipe deleted'); await reload(); render(); }
  });
  $('#rc-file', dlg).onchange = e => {
    file = e.target.files[0]; removeImage = false;
    if (file) { const t = $('#rc-img', dlg); t.classList.remove('emoji'); t.textContent = ''; t.style.backgroundImage = `url('${URL.createObjectURL(file)}')`; }
  };
  const rm = $('#rc-rm', dlg);
  if (rm) rm.onclick = () => { removeImage = true; file = null; const t = $('#rc-img', dlg); t.style.backgroundImage = ''; t.classList.add('emoji'); t.textContent = '📷'; rm.remove(); };
  const tl = $('#rc-tolist', dlg);
  if (tl) tl.onclick = () => {
    if (!DB.lists.length) return toast('Create a list first', true);
    const groc = DB.lists.find(l => /grocer|shop/i.test(l.name)) || DB.lists[0];
    dialog('Add ingredients to a list', `<div class="f"><label>List</label><select id="g-list">${DB.lists.map(l => `<option value="${l.id}" ${l === groc ? 'selected' : ''}>${esc((l.icon || '') + ' ' + l.name)}</option>`).join('')}</select></div>
      <div class="f" style="margin-top:12px"><label>Ingredients (untick what you already have)</label><div class="ing-picks">${(r.ingredients || []).filter(x => !x.startsWith('## ')).map((x, i) => `<label class="check"><input type="checkbox" checked value="${esc(x)}"> ${esc(x)}</label>`).join('')}</div></div>`, {
      saveLabel: 'Add to list', onSave: async b2 => {
        const items = $$('.ing-picks input:checked', b2).map(x => x.value);
        const out = await run(() => api('POST', `/api/recipes/${r.id}/to-list`, { listId: $('#g-list', b2).value, items }));
        toast(out.added ? `Added ${out.added} item(s) to ${out.list}` : `Everything is already on ${out.list}`); await reload();
      }
    });
  };
  const fv = $('#rc-fav', dlg);
  if (fv) fv.onclick = async () => { await run(() => api('PUT', '/api/recipes/' + r.id, { favorite: !r.favorite }), r.favorite ? 'Removed from favorites' : 'Added to favorites'); dlg.remove(); await reload(); render(); };
}

// Windows install: show the address tablets should open, and a newer installer when there is one
function winInfo(a) {
  const box = document.createElement('div'); box.className = 'win-info';
  box.innerHTML = (a.urls.length ? `<div class="hint">📱 On tablets, open</div>${a.urls.map(u => `<div class="win-url">${esc(u)}</div>`).join('')}` : '') +
    `<a class="btn block" href="#windows">🪟 Windows settings</a>` +
    (a.update ? `<a class="btn block primary" href="${esc(a.update.url)}" target="_blank" rel="noopener">⬇️ Update to ${esc(a.update.version)}</a><div class="hint">Run the download to update. Your data stays.</div>` : '');
  const foot = $('.side-foot'); foot.insertBefore(box, foot.firstChild);
}

// Windows install: port, admin password, keeping the PC awake
SECTIONS.windows = async c => {
  $('#top-title').textContent = 'Windows settings';
  let w;
  try { w = await api('GET', '/api/admin/windows'); } catch (e) { c.innerHTML = '<p class="lead">These settings are only for Prisma Sky installed with the Windows installer.</p>'; return; }
  c.innerHTML = `<h1>🪟 Windows settings</h1><p class="lead">Settings for the PC that runs Prisma Sky. They take effect straight away.</p>
    <div class="panel"><h2>Admin password</h2>
      <p class="hint" style="margin-top:0">${w.passwordSet ? '🔒 This console is protected by a password.' : '⚠️ No password is set, so anyone on your home network can open this console.'}</p>
      ${w.passwordFromEnv ? '<p class="hint">The password is set by the ADMIN_PASSWORD environment variable.</p>' : `
      <div class="row" style="align-items:flex-end"><label class="f" style="flex:1;max-width:320px"><span>${w.passwordSet ? 'New password' : 'Password'}</span><input type="password" id="wp-pw" autocomplete="new-password"></label>
      <button class="btn primary" id="wp-pw-save">${w.passwordSet ? 'Change' : 'Set password'}</button>${w.passwordSet ? '<button class="btn" id="wp-pw-clear">Remove password</button>' : ''}</div>`}</div>
    <div class="panel"><h2>Keep this PC awake</h2>
      <label class="check"><input type="checkbox" id="wp-awake" ${w.keepAwake ? 'checked' : ''}> Don’t let this PC go to sleep while it’s plugged in</label>
      <p class="hint">If the PC sleeps, tablets can’t load the dashboard. When you turn this off, Windows goes back to sleeping after 30 minutes.</p></div>
    <div class="panel"><h2>Port</h2>
      ${w.portFromEnv ? '<p class="hint">The port is set by the PORT environment variable.</p>' : `
      <p class="hint" style="margin-top:0">Prisma Sky answers on port <b>${w.port}</b>. Only change it if another program needs this one. Tablets and screens will then need the new address.</p>
      <div class="row" style="align-items:flex-end"><label class="f" style="max-width:160px"><span>Port</span>${numBox('id="wp-port"', w.port, 1, 65535, 1)}</label><button class="btn" id="wp-port-save">Change port</button></div>`}</div>
    <p class="hint">Saved in <code>${esc(w.iniPath)}</code>.</p>`;
  const put = body => api('PUT', '/api/admin/windows', body);
  const pwSave = $('#wp-pw-save', c);
  if (pwSave) pwSave.onclick = async () => {
    const pw = $('#wp-pw', c).value;
    if (pw.length < 4) return toast('Use at least 4 characters', true);
    try { await put({ password: pw }); toast('Password saved'); SECTIONS.windows(c); } catch (e) { toast(e.message, true); }
  };
  const pwClear = $('#wp-pw-clear', c);
  if (pwClear) pwClear.onclick = async () => {
    if (!confirm('Remove the admin password? Anyone on your home network will be able to open this console.')) return;
    try { await put({ password: '' }); toast('Password removed'); SECTIONS.windows(c); } catch (e) { toast(e.message, true); }
  };
  $('#wp-awake', c).onchange = async e => {
    try { await put({ keepAwake: e.target.checked }); toast(e.target.checked ? 'This PC will stay awake while plugged in' : 'This PC can sleep again'); } catch (err) { toast(err.message, true); e.target.checked = !e.target.checked; }
  };
  const portSave = $('#wp-port-save', c);
  if (portSave) portSave.onclick = async () => {
    const port = parseInt($('#wp-port', c).value, 10);
    if (port === w.port) return toast('That’s already the port');
    if (!confirm(`Switch Prisma Sky to port ${port}? Tablets and screens will need the new address, ending in :${port}.`)) return;
    try {
      await put({ port });
      toast('Switching to port ' + port + '…');
      setTimeout(() => { location.href = location.protocol + '//' + location.hostname + ':' + port + '/admin/#windows'; }, 1200);
    } catch (e) { toast(e.message, true); }
  };
};

// ---------------------------------------------------------------- boot
async function start() {
  try {
    const s = await api('GET', '/api/admin/session');
    if (!s.loggedIn) return showLogin();
    $('#login-err').textContent = '';
    idleStart(s.passwordSet ? s.timeoutMinutes || 60 : 0);
    await reload();
    APP_VERSION = s.version || '';
    if (APP_VERSION) $('#app-ver').textContent = 'Prisma Sky v' + APP_VERSION + ' · What’s new ↗';
    $('#shell').classList.remove('hidden');
    render();
    const about = await api('GET', '/api/admin/about').catch(() => null); window.PS_ABOUT = about;
    if (about && about.platform === 'windows') winInfo(about);
    if (!s.passwordSet) toast(about && about.platform === 'windows' ? 'Tip: set an admin password under 🪟 Windows settings to protect this console' : 'Tip: set ADMIN_PASSWORD in docker-compose.yml to protect this console');
  } catch (e) { if (!$('#login').classList.contains('hidden')) return; toast(e.message, true); }
}
start();
