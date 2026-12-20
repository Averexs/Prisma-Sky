// Finds where the interesting part of a photo is (usually faces), so a photo
// cropped to fill a screen keeps it in view instead of cutting heads off.
//
// Uses sharp's "attention" crop, which looks for skin tones, saturation and
// detail. It's a good guess, not face recognition, so a focus point can also
// be set by hand in Admin → Photos.
let sharp = null;
try { sharp = require('sharp'); } catch (e) {}

// Returns { x, y } in percent of the photo's width and height.
async function focusPoint(file) {
  if (!sharp) return null;
  const small = await sharp(file).rotate().resize(240, 240, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
  const w = small.info.width, h = small.info.height;
  if (w < 8 || h < 8) return null;
  // A thin strip across the photo, placed by attention, says how far down the interest is;
  // a thin strip down the photo says how far across.
  const sh = Math.max(4, Math.round(h * 0.25)), sw = Math.max(4, Math.round(w * 0.25));
  const across = await sharp(small.data).resize(w, sh, { fit: 'cover', position: sharp.strategy.attention }).toBuffer({ resolveWithObject: true });
  const down = await sharp(small.data).resize(sw, h, { fit: 'cover', position: sharp.strategy.attention }).toBuffer({ resolveWithObject: true });
  const y = (-(across.info.cropOffsetTop || 0) + sh / 2) / h;
  const x = (-(down.info.cropOffsetLeft || 0) + sw / 2) / w;
  const pct = v => Math.max(0, Math.min(100, Math.round(v * 100)));
  return { x: pct(x), y: pct(y) };
}

module.exports = { focusPoint, available: () => !!sharp };
