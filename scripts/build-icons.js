#!/usr/bin/env node
// Builds Prisma Sky's icon files from Phosphor Icons (MIT, https://phosphoricons.com).
//
//   npm i --no-save @phosphor-icons/core@2      (or install it anywhere)
//   node scripts/build-icons.js [path/to/node_modules/@phosphor-icons/core]
//
// Writes:
//   public/shared/icons.js      the icons the dashboard and admin use (light and
//                               regular weights), the emoji→icon map for icons
//                               people picked as emoji before 2.0, and the ES5
//                               helper that draws them
//   public/shared/icons-all.js  every icon (light) with its search words, loaded
//                               only when someone opens the icon picker
//
// The icons used are found by scanning the code for ic('name') / data-ic="name",
// plus the picker's starter set and every icon the emoji map points to.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CORE = process.argv[2] || path.join(ROOT, 'node_modules/@phosphor-icons/core');
const assets = w => path.join(CORE, 'assets', w);
if (!fs.existsSync(assets('light'))) { console.error('Phosphor not found at ' + CORE); process.exit(1); }

const readPaths = (name, weight) => {
  const f = path.join(assets(weight), name + (weight === 'regular' ? '' : '-' + weight) + '.svg');
  if (!fs.existsSync(f)) return null;
  const svg = fs.readFileSync(f, 'utf8');
  return [...svg.matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(' ');
};
const all = fs.readdirSync(assets('light')).filter(f => f.endsWith('-light.svg')).map(f => f.replace(/-light\.svg$/, ''));
const allSet = new Set(all);

(async () => {
// --- metadata (names, tags) for search and emoji matching
const meta = (await import(require('url').pathToFileURL(path.join(CORE, 'dist/index.mjs')).href)).icons || [];
const tags = {};
meta.forEach(i => { tags[i.name] = (i.tags || []).filter(t => !/^\*/.test(t)).map(t => t.toLowerCase()); });

// --- icons the code uses
const scan = ['public/tablet/app.js', 'public/admin/admin.js', 'public/shared/osk.js', 'public/shared/datepick.js', 'public/tablet/index.html', 'public/admin/index.html', 'server/store.js', 'server/index.js', 'server/weather.js', 'server/homeassistant.js'];
const used = new Set();
scan.forEach(f => {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return;
  const s = fs.readFileSync(p, 'utf8');
  for (const m of s.matchAll(/\bic\(\s*'([a-z0-9-]+)'/g)) used.add(m[1]);
  for (const m of s.matchAll(/data-ic="([a-z0-9-]+)"/g)) used.add(m[1]);
  for (const m of s.matchAll(/'ph:([a-z0-9-]+)'/g)) used.add(m[1]);
  for (const m of s.matchAll(/icon:\s*'([a-z0-9-]+)'/g)) used.add(m[1]);
  for (const m of s.matchAll(/\/\*ic\*\/\s*'([a-z0-9-]+)'/g)) used.add(m[1]);
  // fallbacks: nameFor(v, 'name') and uic(v, cls, 'name')
  for (const m of s.matchAll(/\b(?:nameFor|uic)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g))
    for (const q of m[1].matchAll(/'([a-z0-9-]+)'/g)) used.add(q[1]);
  // lookup tables such as TAB_ICON = { home: 'house', … } or HA_DC = { … }
  for (const m of s.matchAll(/\b(?:[A-Z_]*ICONS?|HA_[A-Z]+)\s*=\s*\{([\s\S]*?)\}/g))
    for (const q of m[1].matchAll(/'([a-z0-9-]+)'/g)) used.add(q[1]);
});

// --- the picker's starter set (shown before searching), grouped
const PICKER = {
  'Home & chores': 'house broom bed bathtub shower toilet washing-machine t-shirt trash recycle plant flower-tulip drop lightbulb couch armchair door key lock-simple wrench hammer paint-roller tree leaf garage car bicycle',
  'People & pets': 'user users-three baby person-simple-walk person-simple-run smiley heart hand-heart dog cat bird fish paw-print horse',
  'Food': 'fork-knife cooking-pot hamburger pizza bread egg cookie cake ice-cream coffee tea-bag wine beer-bottle carrot orange-slice apple-logo popcorn bowl-food pepper avocado grains shrimp',
  'School & work': 'backpack book-open books pencil-simple notebook graduation-cap calculator laptop desktop briefcase chalkboard-teacher exam ruler palette music-notes piano-keys guitar microphone-stage',
  'Fun & rewards': 'star trophy medal gift game-controller puzzle-piece film-slate popcorn ticket television-simple device-mobile headphones balloon confetti crown sparkle magic-wand rocket smiley-wink',
  'Sports & outside': 'soccer-ball basketball football baseball tennis-ball volleyball barbell bicycle person-simple-swim sneaker-move mountains tent campfire sun umbrella snowflake swimming-pool',
  'Health': 'tooth first-aid pill heartbeat bandaids thermometer drop-half eye hand-soap moon-stars alarm',
  'Calendar & time': 'calendar-dots calendar-check calendar-star clock timer hourglass alarm bell sun-horizon moon',
  'Travel & places': 'airplane car bus train boat suitcase map-pin globe-hemisphere-west house-line buildings storefront church hospital',
  'Holidays': 'tree-evergreen snowflake gift heart flower-lotus egg-crack ghost confetti cake clover flag'
};

// --- emoji → icon: hand-picked first, then a match on the emoji's name
const MANUAL = {
  '🏠': 'house', '🏡': 'house-line', '📅': 'calendar-dots', '📆': 'calendar-dots', '🗓': 'calendar-dots', '✅': 'check-circle', '☑': 'check-square', '✔': 'check',
  '⭐': 'star', '🌟': 'star', '✨': 'sparkle', '🍽': 'fork-knife', '📖': 'book-open-text', '📚': 'books', '📝': 'note-pencil', '🖼': 'images', '📷': 'camera', '📸': 'camera',
  '💡': 'lightbulb', '⚙': 'gear-six', '🛒': 'shopping-cart', '📌': 'push-pin', '📍': 'map-pin', '🛏': 'bed', '🦷': 'tooth', '🐶': 'dog', '🐕': 'dog', '🐱': 'cat', '🐈': 'cat',
  '🗑': 'trash', '🌱': 'plant', '🪴': 'plant', '🌷': 'flower-tulip', '🌸': 'flower', '🍦': 'ice-cream', '🍨': 'ice-cream', '📱': 'device-mobile', '🎬': 'film-slate', '🎥': 'video-camera',
  '🎉': 'confetti', '🎊': 'confetti', '🥳': 'confetti', '🎁': 'gift', '🏆': 'trophy', '🥇': 'medal', '🎮': 'game-controller', '🧩': 'puzzle-piece', '📺': 'television-simple',
  '🧹': 'broom', '🧽': 'broom', '🧺': 'basket', '👕': 't-shirt', '🧦': 't-shirt', '🚿': 'shower', '🛁': 'bathtub', '🚽': 'toilet', '🧼': 'hand-soap', '🪥': 'tooth',
  '🍳': 'cooking-pot', '🥘': 'cooking-pot', '🍲': 'cooking-pot', '🍕': 'pizza', '🍔': 'hamburger', '🌮': 'bowl-food', '🍝': 'bowl-food', '🥗': 'bowl-food', '🍜': 'bowl-food', '🍞': 'bread',
  '🥚': 'egg', '🍪': 'cookie', '🎂': 'cake', '🍰': 'cake', '🧁': 'cake', '☕': 'coffee', '🍵': 'tea-bag', '🍷': 'wine', '🍺': 'beer-bottle', '🥕': 'carrot', '🍎': 'apple-logo', '🍊': 'orange-slice', '🥑': 'avocado', '🍿': 'popcorn', '🥞': 'bowl-food', '🥣': 'bowl-food',
  '🎒': 'backpack', '✏': 'pencil-simple', '📓': 'notebook', '📒': 'notebook', '🎓': 'graduation-cap', '💻': 'laptop', '🖥': 'desktop', '💼': 'briefcase', '🎨': 'palette', '🎵': 'music-notes', '🎶': 'music-notes', '🎹': 'piano-keys', '🎸': 'guitar', '🎤': 'microphone-stage',
  '⚽': 'soccer-ball', '🏀': 'basketball', '🏈': 'football', '⚾': 'baseball', '🎾': 'tennis-ball', '🏐': 'volleyball', '🏋': 'barbell', '🚴': 'bicycle', '🚲': 'bicycle', '🏊': 'person-simple-swim', '🏃': 'person-simple-run', '🚶': 'person-simple-walk', '⛺': 'tent', '🏕': 'tent', '🔥': 'fire', '🏔': 'mountains', '⛰': 'mountains',
  '☀': 'sun', '🌤': 'cloud-sun', '⛅': 'cloud-sun', '🌥': 'cloud-sun', '☁': 'cloud', '🌧': 'cloud-rain', '🌦': 'cloud-rain', '⛈': 'cloud-lightning', '🌩': 'cloud-lightning', '🌨': 'cloud-snow', '❄': 'snowflake', '🌫': 'cloud-fog', '🌙': 'moon', '🌛': 'moon', '🌜': 'moon', '🌈': 'rainbow', '☔': 'umbrella', '🌂': 'umbrella', '💨': 'wind', '💧': 'drop', '🌡': 'thermometer-simple',
  '💊': 'pill', '🩹': 'bandaids', '🏥': 'hospital', '🩺': 'stethoscope', '😷': 'mask-happy',
  '⏰': 'alarm', '⏱': 'timer', '⏲': 'timer', '⌛': 'hourglass', '⏳': 'hourglass', '🕒': 'clock', '🔔': 'bell', '📣': 'megaphone', '📢': 'megaphone',
  '✈': 'airplane', '🚗': 'car', '🚙': 'car', '🚌': 'bus', '🚆': 'train', '🚂': 'train', '⛵': 'boat', '🚤': 'boat', '🧳': 'suitcase', '🌍': 'globe-hemisphere-east', '🌎': 'globe-hemisphere-west', '🌏': 'globe-hemisphere-east', '🏫': 'buildings', '🏢': 'buildings', '🏪': 'storefront', '⛪': 'church',
  '🎄': 'tree-evergreen', '⛄': 'snowflake', '☃': 'snowflake', '🎃': 'ghost', '👻': 'ghost', '🐣': 'egg-crack', '🐰': 'rabbit', '🎆': 'sparkle', '🎇': 'sparkle', '☘': 'clover', '🍀': 'clover', '🚩': 'flag', '🏁': 'flag-checkered', '🎈': 'balloon', '👑': 'crown', '🪄': 'magic-wand', '🚀': 'rocket',
  '❤': 'heart', '💕': 'heart', '💖': 'heart', '🤍': 'heart', '💙': 'heart', '💚': 'heart', '💛': 'heart', '🧡': 'heart', '💜': 'heart', '🖤': 'heart', '😀': 'smiley', '🙂': 'smiley', '😊': 'smiley', '😉': 'smiley-wink', '😎': 'smiley',
  '👨': 'user', '👩': 'user', '👦': 'user', '👧': 'user', '🧑': 'user', '👶': 'baby', '👪': 'users-three', '👨‍👩‍👧‍👦': 'users-three', '👥': 'users', '🙋': 'hand-waving', '👋': 'hand-waving',
  '🔒': 'lock-simple', '🔓': 'lock-simple-open', '🔑': 'key', '🚪': 'door', '🪟': 'frame-corners', '🛋': 'couch', '🔌': 'plug', '🔋': 'battery-high', '🌀': 'fan', '♨': 'thermometer-hot', '🚰': 'drop', '🚨': 'siren', '🛡': 'shield-check', '🤖': 'robot', '📶': 'wifi-high', '🔊': 'speaker-high',
  '📋': 'clipboard-text', '📈': 'chart-line-up', '📜': 'scroll', '📁': 'folder', '🔗': 'link', '🔎': 'magnifying-glass', '🔍': 'magnifying-glass', '💬': 'chat-circle-text', '✍': 'pencil-simple', '✎': 'pencil-simple', '🖊': 'pen', '💰': 'coins', '💵': 'money', '💳': 'credit-card',
  '🧭': 'compass', '🗂': 'squares-four', '💾': 'floppy-disk', '🔄': 'arrows-clockwise', '⚠': 'warning', '❌': 'x-circle', '✕': 'x', '⚡': 'lightning', '🔘': 'radio-button', '🔲': 'square', '🔢': 'hash', '🔤': 'text-aa', '⌨': 'keyboard', '🎯': 'target', '🧪': 'flask', '🔬': 'microscope', '🌐': 'globe', '🗺': 'map-trifold',
  '🐾': 'paw-print', '🐦': 'bird', '🐟': 'fish', '🐠': 'fish', '🐴': 'horse', '🦋': 'butterfly', '🐞': 'bug', '🍔️': 'hamburger', '🥤': 'pint-glass', '🧃': 'pint-glass', '🥛': 'pint-glass', '🍼': 'baby-carriage',
  '🧸': 'baby', '🪀': 'game-controller', '📦': 'package', '✉': 'envelope', '📧': 'envelope', '📞': 'phone', '☎': 'phone', '📰': 'newspaper', '🗞': 'newspaper', '🧘': 'person-simple-tai-chi', '💤': 'moon-stars', '😴': 'moon-stars'
};
const strip = e => e.replace(/[\uFE0F\u200D]|\uD83C[\uDFFB-\uDFFF]/g, '');
const emojiMap = {};
// food, so recipes and meals get a fitting picture (these win over the list above)
Object.assign(MANUAL, {
  '🍋': 'orange-slice', '🍊': 'orange-slice', '🥗': 'leaf', '🥬': 'leaf', '🍝': 'bowl-steam', '🍜': 'bowl-steam', '🥘': 'cooking-pot', '🍲': 'cooking-pot',
  '🥚': 'egg', '🍳': 'egg-crack', '🧀': 'cheese', '🍤': 'shrimp', '🐟': 'fish-simple', '🍣': 'fish-simple', '🥕': 'carrot', '🥑': 'avocado', '🌶': 'pepper',
  '🍿': 'popcorn', '🍰': 'cake', '🎂': 'cake', '🧁': 'cake', '☕': 'coffee', '🥐': 'bread', '🥖': 'bread', '🥯': 'bread', '🥨': 'bread', '🌮': 'pepper', '🌯': 'pepper',
  '🥞': 'grains', '🧇': 'grains', '🍚': 'grains', '🌾': 'grains', '🍗': 'fork-knife', '🍖': 'fork-knife', '🥩': 'fork-knife', '🥓': 'fork-knife',
});
Object.keys(MANUAL).forEach(e => { if (allSet.has(MANUAL[e])) emojiMap[strip(e)] = MANUAL[e]; else console.warn('missing icon for ' + e + ': ' + MANUAL[e]); });
// automatic: an icon whose name (or a tag) is a word of the emoji's name
try {
  global.window = {};
  require(path.join(ROOT, 'public/shared/emoji-data.js'));
  const groups = global.window.PS_EMOJI.groups;
  const stop = new Set(['face', 'with', 'and', 'of', 'the', 'a', 'button', 'symbol', 'sign', 'mark', 'light', 'medium', 'dark', 'skin', 'tone', 'person', 'man', 'woman', 'flag', 'mid']);
  groups.forEach(g => g.e.forEach(([e, name]) => {
    const k = strip(e);
    if (emojiMap[k] || g.n === 'Flags' || g.n === 'Smileys & Emotion' && !/^(red heart|heart)/.test(name)) return;
    const words = name.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w && !stop.has(w));
    if (!words.length) return;
    const joined = words.join('-');
    let hit = allSet.has(joined) ? joined : null;
    if (!hit) hit = words.map(w => allSet.has(w) ? w : null).find(Boolean);
    if (!hit) {
      const w = words[words.length - 1];
      hit = all.find(n => (tags[n] || []).indexOf(w) >= 0 && n.indexOf('-') < 0) || null;
    }
    if (hit) emojiMap[k] = hit;
  }));
} catch (e) { console.warn('emoji matching skipped: ' + e.message); }

Object.values(PICKER).forEach(s => s.split(' ').forEach(n => used.add(n)));
Object.values(emojiMap).forEach(n => used.add(n));
['circle', 'sparkle', 'question'].forEach(n => used.add(n));
const missing = [...used].filter(n => !allSet.has(n));
if (missing.length) console.warn('not in Phosphor (ignored): ' + missing.join(', '));
const list = [...used].filter(n => allSet.has(n)).sort();

const light = {}, regular = {};
list.forEach(n => { light[n] = readPaths(n, 'light'); regular[n] = readPaths(n, 'regular'); });
// The dashboard uses the light weight (icons are large there); the admin pages,
// with smaller icons, use the regular weight. One file each.
const picker = {};
Object.keys(PICKER).forEach(g => { picker[g] = PICKER[g].split(' ').filter(n => allSet.has(n)); });

const helper = fs.readFileSync(path.join(__dirname, 'icons-helper.js'), 'utf8');
const write = (file, paths, weight) => {
  const out = '/* Prisma Sky icons (' + weight + ' weight): Phosphor Icons 2 (MIT licence, (c) Phosphor Icons, https://phosphoricons.com).\n' +
    ' * Generated by scripts/build-icons.js: edit that, not this file. ' + list.length + ' icons. */\n' +
    '(function () {\nvar P = ' + JSON.stringify(paths) + ';\nvar EMOJI = ' + JSON.stringify(emojiMap) + ';\nvar PICKER = ' + JSON.stringify(picker) + ';\n' +
    helper + '\n})();\n';
  fs.writeFileSync(path.join(ROOT, 'public/shared', file), out);
  console.log(file + ': ' + list.length + ' icons, ' + Object.keys(emojiMap).length + ' emoji mapped, ' + Math.round(out.length / 1024) + ' KB');
};
write('icons.js', light, 'light');
write('icons-regular.js', regular, 'regular');

const full = all.map(n => [n, (tags[n] || []).join(' '), readPaths(n, 'light')]);
fs.writeFileSync(path.join(ROOT, 'public/shared/icons-all.js'),
  '/* Every Phosphor icon (light) with search words, for the icon picker. Phosphor Icons 2, MIT licence, https://phosphoricons.com.\n * Generated by scripts/build-icons.js. */\nwindow.PS_ICONS_ALL = ' + JSON.stringify(full) + ';\n');
console.log('icons-all.js: ' + full.length + ' icons, ' + Math.round(fs.statSync(path.join(ROOT, 'public/shared/icons-all.js')).size / 1024) + ' KB; tags for ' + Object.keys(tags).length);
})();
