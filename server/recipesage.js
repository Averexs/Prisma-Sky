// Keeps Prisma Sky's recipes in step with a RecipeSage account (one way:
// RecipeSage → Prisma Sky).
//
// Two ways to connect:
//  - Sign in with the RecipeSage email and password. Prisma Sky signs in once
//    through RecipeSage's public API (/compat/v2/users/login), keeps only the
//    sign-in token RecipeSage hands back (never the password), and reads
//    recipes through the same API. This works on recipesage.com today.
//  - An access token (RecipeSage → Settings → Connected Apps), read through
//    RecipeSage's MCP endpoint. That page is in RecipeSage's code but not yet
//    released on recipesage.com; self-hosted servers built from recent code
//    have it.
//
// Each synced recipe remembers its RecipeSage id and last-change time, so a
// sync only downloads recipes that are new or changed since the last one.
const store = require('./store');
const recipes = require('./recipes');

const VERSION = require('../package.json').version;
const DEFAULT_API = 'https://api.recipesage.com/';
const PROTOCOL = '2025-06-18';
const AUTO_EVERY = 6 * 60 * 60 * 1000;

const db = () => store.get();
function cfg() {
  // Kept outside "settings" — settings are sent to every tablet, the token must not be.
  const d = db();
  if (!d.recipeSage || typeof d.recipeSage !== 'object') d.recipeSage = {};
  const c = d.recipeSage;
  if (c.token === undefined) c.token = '';
  if (c.mode === undefined) c.mode = c.token ? 'token' : 'login';
  if (c.api === undefined) c.api = '';
  if (c.auto === undefined) c.auto = true;
  if (c.removeDeleted === undefined) c.removeDeleted = false;
  if (!Array.isArray(c.skipped)) c.skipped = [];
  return c;
}
function apiBase(c) {
  let base = String(c.api || process.env.RECIPESAGE_API_URL || DEFAULT_API).trim();
  // No http(s):// typed: home-network addresses are usually plain http.
  if (!/^https?:\/\//i.test(base)) base = (/^(localhost|\d{1,3}(\.\d{1,3}){3}|[^\/:]+\.(local|lan|home|internal))([:\/]|$)/i.test(base) ? 'http://' : 'https://') + base;
  return base.replace(/\/+$/, '').replace(/\/(mcp|compat(\/v2)?)$/i, '');
}
const endpoint = c => apiBase(c) + '/mcp';

// ---------------------------------------------------------------- MCP client
// Streamable HTTP: JSON-RPC over POST; the answer comes back as JSON or as a
// short server-sent-events stream.
class RsError extends Error { constructor(msg, code) { super(msg); this.code = code; } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

function readRpc(text, type, id) {
  if (/text\/event-stream/i.test(type)) {
    let found = null;
    text.split(/\r?\n\r?\n/).forEach(ev => {
      const data = ev.split(/\r?\n/).filter(l => /^data:/.test(l)).map(l => l.replace(/^data:\s?/, '')).join('\n');
      if (!data) return;
      try { const m = JSON.parse(data); if (m && m.id === id) found = m; } catch (e) {}
    });
    return found;
  }
  if (!text.trim()) return null;
  const m = JSON.parse(text);
  return Array.isArray(m) ? m.find(x => x && x.id === id) : m;
}

function client(token, url) {
  let session = '', nextId = 1, ready = null;
  async function post(msg, tries) {
    tries = tries || 0;
    const headers = {
      'Content-Type': 'application/json', Accept: 'application/json, text/event-stream',
      Authorization: 'Bearer ' + token, 'MCP-Protocol-Version': PROTOCOL,
      'User-Agent': 'PrismaSky/' + VERSION + ' (+https://github.com/Averexs/prisma-sky)'
    };
    if (session) headers['Mcp-Session-Id'] = session;
    let r;
    try { r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(msg), signal: AbortSignal.timeout(60000) }); }
    catch (e) {
      const why = e.cause && e.cause.code || e.message;
      throw new RsError(url.indexOf('api.recipesage.com') > 0
        ? 'Couldn’t reach RecipeSage (' + why + '). Check that the Prisma Sky server can reach the internet.'
        : 'Couldn’t reach ' + url + ' (' + why + '). Check the RecipeSage API address.', 'network');
    }
    if (r.status === 401 || r.status === 403) throw new RsError('RecipeSage didn’t accept the access token. It may have expired or been deleted — create a new one in RecipeSage and paste it here.', 'auth');
    if (r.status === 429 && tries < 3) {
      const wait = Math.min(60, parseInt(r.headers.get('retry-after'), 10) || 10);
      await sleep(wait * 1000);
      return post(msg, tries + 1);
    }
    if (r.status === 429) throw new RsError('RecipeSage is limiting requests right now. Try again in a few minutes.', 'busy');
    if (r.status === 404) throw new RsError('No RecipeSage server was found at ' + url + '.', 'notfound');
    if (r.status >= 500) throw new RsError('RecipeSage had a problem (HTTP ' + r.status + '). Try again later.', 'server');
    const sid = r.headers.get('mcp-session-id'); if (sid) session = sid;
    const text = await r.text();
    if (msg.id === undefined) return null;
    if (!r.ok) throw new RsError('RecipeSage answered HTTP ' + r.status + '.', 'http');
    let m;
    try { m = readRpc(text, r.headers.get('content-type') || '', msg.id); } catch (e) { m = null; }
    if (!m) throw new RsError('RecipeSage sent an answer Prisma Sky couldn’t read.', 'proto');
    if (m.error) throw new RsError('RecipeSage: ' + (m.error.message || 'request failed'), 'rpc');
    return m.result;
  }
  function init() {
    if (!ready) ready = (async () => {
      await post({ jsonrpc: '2.0', id: nextId++, method: 'initialize', params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'prisma-sky', title: 'Prisma Sky', version: VERSION } } });
      await post({ jsonrpc: '2.0', method: 'notifications/initialized' });
    })().catch(e => { ready = null; throw e; });
    return ready;
  }
  async function tool(name, args) {
    await init();
    const res = await post({ jsonrpc: '2.0', id: nextId++, method: 'tools/call', params: { name, arguments: args || {} } });
    const text = ((res && res.content) || []).filter(x => x && x.type === 'text').map(x => x.text).join('\n');
    if (res && res.isError) {
      if (/scope|permission|not allowed|forbidden/i.test(text)) throw new RsError('The token can’t read recipes. Create a new token with “See your recipes and labels” ticked.', 'scope');
      throw new RsError('RecipeSage: ' + (text || 'request failed'), 'tool');
    }
    if (res && res.structuredContent) return res.structuredContent;
    try { return JSON.parse(text); } catch (e) { throw new RsError('RecipeSage sent an answer Prisma Sky couldn’t read.', 'proto'); }
  }
  return { tool };
}

// ---------------------------------------------------------------- public API (sign in with email)
async function rest(base, method, pathq, body, token, tries) {
  tries = tries || 0;
  const headers = { Accept: 'application/json', 'User-Agent': 'PrismaSky/' + VERSION + ' (+https://github.com/Averexs/prisma-sky)' };
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const url = base + '/compat/v2' + pathq;
  let r;
  try { r = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000) }); }
  catch (e) {
    const why = e.cause && e.cause.code || e.message;
    throw new RsError(/api\.recipesage\.com/.test(base)
      ? 'Couldn’t reach RecipeSage (' + why + '). Check that the Prisma Sky server can reach the internet.'
      : 'Couldn’t reach ' + base + ' (' + why + '). Check the RecipeSage API address.', 'network');
  }
  if (r.status === 429 && tries < 3) {
    await sleep(Math.min(60, parseInt(r.headers.get('retry-after'), 10) || 10) * 1000);
    return rest(base, method, pathq, body, token, tries + 1);
  }
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) {}
  if (r.ok) return data;
  const msg = data && (data.message || (data.error && data.error.message)) || '';
  if (r.status === 429) throw new RsError('RecipeSage is limiting requests right now. Try again in a few minutes.', 'busy');
  if (r.status === 404 && !msg) throw new RsError('No RecipeSage server was found at ' + base + '. Check the RecipeSage API address.', 'notfound');
  if (r.status >= 500) throw new RsError('RecipeSage had a problem (HTTP ' + r.status + '). Try again later.', 'server');
  const e = new RsError(msg || 'RecipeSage answered HTTP ' + r.status + '.', r.status === 401 ? 'auth' : 'http');
  e.status = r.status; throw e;
}

// Signs in and returns { token, userId, email }. The password is not kept.
async function signIn(email, password, conf) {
  const base = apiBase(conf);
  try {
    const s = await rest(base, 'POST', '/users/login', { email: String(email).trim(), password: String(password) });
    if (!s || !s.token) throw new RsError('RecipeSage didn’t send back a sign-in token.', 'proto');
    return { token: s.token, userId: s.userId || '', email: s.email || String(email).trim() };
  } catch (e) {
    if (e.status === 404 || /not found/i.test(e.message)) throw new RsError('RecipeSage doesn’t know that email address.', 'login');
    if (e.status === 403 || /password provided is incorrect/i.test(e.message)) throw new RsError('That password isn’t right. Check it and try again.', 'login');
    if (e.status === 409 || /SSO|password setup/i.test(e.message)) throw new RsError('This RecipeSage account signs in with Google or Apple and has no password. In RecipeSage, open Settings → Account and set a password, then sign in here with it.', 'login');
    throw e;
  }
}

function restSource(conf) {
  const base = apiBase(conf), token = conf.token;
  const call = async (method, pathq, body) => {
    try { return await rest(base, method, pathq, body, token); }
    catch (e) {
      if (e.code === 'auth') throw new RsError('RecipeSage signed Prisma Sky out (the sign-in may have expired, or you signed out everywhere). Sign in again.', 'auth');
      throw e;
    }
  };
  // RecipeSage keeps photos either as full web addresses or as paths on its API server.
  const imageUrl = loc => {
    if (!loc) return '';
    if (/^https?:\/\//i.test(loc)) return loc;
    try { return new URL(loc.replace(/^api\//, ''), base + '/').toString(); } catch (e) { return ''; }
  };
  const shape = x => Object.assign({}, x, {
    labels: (x.recipeLabels || []).map(l => l && l.label && l.label.title).filter(Boolean),
    images: (x.recipeImages || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0))
      .map(i => ({ url: imageUrl(i && i.image && i.image.location) })).filter(i => i.url),
    isOwnRecipe: !conf.userId || !x.userId || x.userId === conf.userId
  });
  return {
    async list() {
      const out = []; let offset = 0, total = Infinity;
      while (offset < total && offset < 20000) {
        const page = await call('POST', '/recipes/getRecipes', { folder: 'main', orderBy: 'updatedAt', orderDirection: 'desc', offset, limit: 200 });
        const rs = (page && page.recipes) || [];
        total = page && typeof page.totalCount === 'number' ? page.totalCount : offset + rs.length;
        out.push(...rs.map(shape)); offset += rs.length;
        status.phase = 'Looking at your RecipeSage recipes…'; status.done = out.length; status.total = total;
        if (!rs.length) break;
      }
      return { list: out, complete: out.length >= total };
    },
    async get(ids) {
      const got = []; let i = 0;
      const worker = async () => {
        while (i < ids.length) {
          const id = ids[i++];
          try { got.push(shape(await call('GET', '/recipes/getRecipe?id=' + encodeURIComponent(id)))); }
          catch (e) { if (e.status === 404) continue; throw e; }
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      return got;
    }
  };
}
function mcpSource(conf) {
  const c = client(conf.token, endpoint(conf));
  return {
    async list() {
      const out = []; let offset = 0, total = Infinity;
      while (offset < total && offset < 20000) {
        const page = await c.tool('list_recipes', { folder: 'main', orderBy: 'updatedAt', orderDirection: 'desc', offset, limit: 100 });
        const rs = page.recipes || [];
        total = typeof page.totalCount === 'number' ? page.totalCount : offset + rs.length;
        out.push(...rs); offset += rs.length;
        status.phase = 'Looking at your RecipeSage recipes…'; status.done = out.length; status.total = total;
        if (!rs.length) break;
      }
      return { list: out, complete: out.length >= total };
    },
    async get(ids) {
      const got = [];
      for (let i = 0; i < ids.length; i += 50) got.push(...((await c.tool('get_recipes', { ids: ids.slice(i, i + 50) })).recipes || []));
      return got;
    }
  };
}

// ---------------------------------------------------------------- mapping
const lines = s => String(s || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
// RecipeSage section headers are "[Sauce]"; Prisma Sky's are "## Sauce".
const hdr = l => { const m = /^\[(.+)\]$/.exec(l); return m ? '## ' + m[1].trim() : l; };
function toRecipe(x) {
  const servings = (/(\d+)/.exec(x.yield || '') || [])[1];
  const url = /^https?:\/\//i.test(x.url || '') ? x.url : '';
  let source = String(x.source || '').trim();
  if (!source && url) { try { source = new URL(url).hostname.replace(/^www\./, ''); } catch (e) {} }
  const prep = recipes.isoMinutes(x.activeTime), total = recipes.isoMinutes(x.totalTime);
  return {
    title: String(x.title || '').trim() || 'Untitled recipe',
    description: String(x.description || '').trim(),
    ingredients: lines(x.ingredients).map(hdr),
    steps: lines(x.instructions).map(hdr),
    notes: String(x.notes || '').trim(),
    url, source,
    servings: servings ? +servings : null,
    yieldText: String(x.yield || '').trim(),
    prepTime: prep, cookTime: prep && total && total > prep ? total - prep : null, totalTime: total,
    tags: (x.labels || []).map(l => typeof l === 'string' ? l : l && l.title).filter(Boolean)
  };
}

// ---------------------------------------------------------------- sync
let running = null, lastAuto = 0, timer = null;
const status = { state: 'idle', phase: '', done: 0, total: 0 };

async function doSync(why) {
  const conf = cfg();
  if (!conf.token) throw new RsError('Sign in to RecipeSage first.', 'notoken');
  const src = conf.mode === 'token' ? mcpSource(conf) : restSource(conf);
  Object.assign(status, { state: 'running', phase: 'Connecting to RecipeSage…', done: 0, total: 0, why });
  const { list, complete } = await src.list();
  const skipped = new Set(conf.skipped);
  const mine = list.filter(s => s.isOwnRecipe !== false);
  const wanted = mine.filter(s => !skipped.has(s.id));
  const local = db().recipes;
  const byRs = new Map(local.filter(r => r.recipeSage && r.recipeSage.id).map(r => [r.recipeSage.id, r]));
  const unlinked = new Map();
  local.filter(r => !(r.recipeSage && r.recipeSage.id)).forEach(r => { const k = recipes.dedupeKey(r); if (k && !unlinked.has(k)) unlinked.set(k, r); });

  // Recipes added before syncing (e.g. from a RecipeSage export file) are linked
  // by title instead of being added a second time.
  let linked = 0;
  wanted.forEach(s => {
    if (byRs.has(s.id)) return;
    const k = recipes.dedupeKey({ title: s.title }), r = k && unlinked.get(k);
    if (r) { r.recipeSage = { id: s.id, updatedAt: '' }; byRs.set(s.id, r); unlinked.delete(k); linked++; }
  });
  const need = wanted.filter(s => { const r = byRs.get(s.id); return !r || r.recipeSage.updatedAt !== String(s.updatedAt); });

  const res = { added: 0, updated: 0, removed: 0, unchanged: wanted.length - need.length, skipped: mine.length - wanted.length, linked, photosFailed: 0, total: mine.length };
  status.phase = need.length ? 'Downloading recipes…' : 'Everything is up to date'; status.done = 0; status.total = need.length;
  const photos = [];
  for (let i = 0; i < need.length; i += 50) {
    const got = await src.get(need.slice(i, i + 50).map(s => s.id));
    for (const x of got) {
      const data = toRecipe(x);
      let r = byRs.get(x.id);
      const all = db().recipes;
      if (r && all.indexOf(r) < 0) r = all.find(y => y.recipeSage && y.recipeSage.id === x.id);
      if (r) {
        const keep = { id: r.id, createdAt: r.createdAt, favorite: r.favorite, icon: r.icon, image: r.image, author: r.author };
        const n = recipes.normalize(data, keep);
        n.recipeSage = Object.assign({}, r.recipeSage, { id: x.id, updatedAt: String(x.updatedAt) });
        all[all.indexOf(r)] = n; r = n; res.updated++;
      } else {
        r = recipes.normalize(data, { id: store.uid(), createdAt: Date.now() });
        r.recipeSage = { id: x.id, updatedAt: String(x.updatedAt) };
        all.push(r); res.added++;
      }
      const img = (x.images || []).map(i2 => i2 && i2.url).find(u => /^https?:\/\//i.test(u || '')) || '';
      if (img && (img !== r.recipeSage.image || !r.image)) photos.push({ id: r.id, url: img });
      else if (!img && r.recipeSage.image) { recipes.deleteImage(r.image); r.image = ''; r.recipeSage.image = ''; }
      status.done++;
    }
    store.touch();
  }

  if (conf.removeDeleted && complete) {
    const keepIds = new Set(mine.map(s => s.id));
    const d = db();
    const gone = d.recipes.filter(r => r.recipeSage && r.recipeSage.id && !keepIds.has(r.recipeSage.id));
    gone.forEach(r => {
      recipes.deleteImage(r.image);
      d.meals.forEach(m => { if (m.recipeId === r.id) m.recipeId = ''; });
    });
    if (gone.length) { const ids = new Set(gone.map(r => r.id)); d.recipes = d.recipes.filter(r => !ids.has(r.id)); res.removed = gone.length; }
  }
  if (res.added || res.updated || res.removed || linked) store.touch();

  status.phase = photos.length ? 'Downloading photos…' : ''; status.done = 0; status.total = photos.length;
  let pi = 0;
  const apiHost = new URL(endpoint(conf)).host;
  async function worker() {
    while (pi < photos.length) {
      const p = photos[pi++];
      try {
        const file = await getImage(p.url, p.id, apiHost);
        const r = db().recipes.find(y => y.id === p.id);
        if (!r) { recipes.deleteImage(file); continue; }
        if (r.image && r.image !== file) recipes.deleteImage(r.image);
        r.image = file; r.recipeSage.image = p.url;
      } catch (e) { res.photosFailed++; }
      status.done++;
      if (status.done % 10 === 0) store.touch();
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  if (photos.length) store.touch();
  return res;
}

// Photos are public links. A self-hosted RecipeSage on the home network serves
// them from a local address, which the general importer refuses; trust that
// one server (the address the admin typed), and nothing else local.
async function getImage(url, id, apiHost) {
  if (new URL(url).host !== apiHost) return recipes.downloadImage(url, id);
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 25 * 1024 * 1024) throw new Error('Photo too large');
  return recipes.saveImageBuffer(buf, id);
}

function summaryText(r) {
  const parts = [];
  if (r.added) parts.push(r.added + ' added');
  if (r.updated) parts.push(r.updated + ' updated');
  if (r.removed) parts.push(r.removed + ' removed');
  if (!parts.length) parts.push('everything was already up to date');
  if (r.skipped) parts.push(r.skipped + ' you deleted here skipped');
  if (r.photosFailed) parts.push(r.photosFailed + ' photo' + (r.photosFailed === 1 ? '' : 's') + ' couldn’t be downloaded');
  return r.total + ' recipe' + (r.total === 1 ? '' : 's') + ' in RecipeSage · ' + parts.join(' · ');
}

function sync(why) {
  if (running) return running;
  const conf = cfg();
  running = doSync(why || 'manual').then(res => {
    conf.last = { at: Date.now(), ok: true, message: summaryText(res), result: res };
    return res;
  }, e => {
    conf.last = { at: Date.now(), ok: false, message: e.message, code: e.code || '' };
    throw e;
  }).finally(() => {
    Object.assign(status, { state: 'idle', phase: '', done: 0, total: 0 });
    store.touch(); running = null;
  });
  return running;
}

// A synced recipe deleted in Prisma Sky stays deleted: later syncs skip it.
function forget(id) { const c = cfg(); if (c.skipped.indexOf(id) < 0) c.skipped.push(id); if (c.skipped.length > 5000) c.skipped.shift(); store.touch(); }
function restoreSkipped() { cfg().skipped = []; store.touch(); }
function adminConfig() {
  const c = cfg();
  return {
    tokenSet: !!c.token, tokenHint: c.token ? '…' + c.token.slice(-4) : '', mode: c.mode, email: c.mode === 'login' ? (c.email || '') : '',
    api: c.api || '', defaultApi: DEFAULT_API, auto: !!c.auto, removeDeleted: !!c.removeDeleted, skipped: c.skipped.length,
    last: c.last || null, linked: db().recipes.filter(r => r.recipeSage && r.recipeSage.id).length,
    running: !!running, status: Object.assign({}, status)
  };
}
function saveConfig(b) {
  const c = cfg();
  const before = c.token + '|' + c.api;
  if (typeof b.token === 'string' && b.token.trim()) { c.token = b.token.trim().replace(/^Bearer\s+/i, ''); c.mode = 'token'; c.email = ''; c.userId = ''; }
  if (b.clearToken) { c.token = ''; c.email = ''; c.userId = ''; c.last = null; c.skipped = []; }
  if (typeof b.api === 'string') c.api = b.api.trim().slice(0, 300);
  if (b.auto !== undefined) c.auto = !!b.auto;
  if (b.removeDeleted !== undefined) c.removeDeleted = !!b.removeDeleted;
  if (before !== c.token + '|' + c.api) c.last = null;
  store.touch();
}
async function login(b) {
  const c = cfg();
  if (!b.email || !b.password) throw new RsError('Enter your RecipeSage email and password.', 'login');
  const probe = Object.assign({}, c, { api: typeof b.api === 'string' ? b.api.trim() : c.api });
  const s = await signIn(b.email, b.password, probe);
  const old = c.token, oldMode = c.mode, oldBase = apiBase(c);
  Object.assign(c, { api: probe.api, mode: 'login', token: s.token, userId: s.userId, email: s.email, last: null });
  store.touch();
  // Sign the previous Prisma Sky session out on RecipeSage's side; it isn't needed any more.
  if (old && oldMode === 'login' && old !== s.token) rest(oldBase, 'POST', '/users/logout', {}, old).catch(() => {});
}
async function disconnect() {
  const c = cfg();
  if (c.token && c.mode === 'login') await rest(apiBase(c), 'POST', '/users/logout', {}, c.token).catch(() => {});
  saveConfig({ clearToken: true });
}

// Forget which recipes came from RecipeSage (they stay as ordinary recipes).
function unlink() {
  let n = 0;
  db().recipes.forEach(r => { if (r.recipeSage) { delete r.recipeSage; n++; } });
  store.touch();
  return n;
}

function start() {
  if (timer) return;
  const tick = () => {
    const c = cfg();
    if (!c.token || !c.auto || running) return;
    const last = (c.last && c.last.at) || 0;
    if (Date.now() - Math.max(last, lastAuto) < AUTO_EVERY) return;
    lastAuto = Date.now();
    sync('auto').catch(e => console.log('RecipeSage sync:', e.message));
  };
  setTimeout(tick, 60 * 1000).unref();
  timer = setInterval(tick, 10 * 60 * 1000); timer.unref();
}

module.exports = { login, disconnect, apiBase, forget, restoreSkipped, sync, adminConfig, saveConfig, unlink, start, toRecipe, endpoint, client, _status: status };
