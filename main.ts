// The Funeral for the Expired Milk — One Image: The Fridge at 3 A.M.
//
// A program that draws ONE image: the inside of a fridge at 3 a.m., where the
// food is holding a tiny funeral for the milk, which expired. The milk carton
// lies flat on the middle shelf with X eyes and a daisy on its chest, a candle
// burns beside it, and the egg, the pickle, the carrot and the cheese stand
// around it with bowed heads. In the back, the cake slice wears sunglasses and
// smirks: it outlived the milk. The fridge bulb glows warm above them all.
//
// No dependencies: the PNG is encoded by hand with Node's built-in zlib.
// Output: /output/entry.png, 1024x1024, well under the 1 MiB cap.

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const W = 1024;
const H = 1024;
const OUT = process.env.OUTPUT_PATH ?? '/output/entry.png';

// ---------------------------------------------------------------- canvas

const buf = Buffer.alloc(W * H * 4); // RGBA, opaque

function setPx(x: number, y: number, r: number, g: number, b: number, a = 1): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 4;
  const ia = 1 - a;
  buf[i] = Math.round(buf[i] * ia + r * a);
  buf[i + 1] = Math.round(buf[i + 1] * ia + g * a);
  buf[i + 2] = Math.round(buf[i + 2] * ia + b * a);
  buf[i + 3] = 255;
}

function fillRect(x0: number, y0: number, x1: number, y1: number, c: number[], a = 1): void {
  const xa = Math.max(0, Math.floor(Math.min(x0, x1)));
  const xb = Math.min(W - 1, Math.ceil(Math.max(x0, x1)));
  const ya = Math.max(0, Math.floor(Math.min(y0, y1)));
  const yb = Math.min(H - 1, Math.ceil(Math.max(y0, y1)));
  for (let y = ya; y <= yb; y++) {
    for (let x = xa; x <= xb; x++) setPx(x, y, c[0], c[1], c[2], a);
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: number[], a = 1): void {
  const xa = Math.max(0, Math.floor(cx - rx));
  const xb = Math.min(W - 1, Math.ceil(cx + rx));
  const ya = Math.max(0, Math.floor(cy - ry));
  const yb = Math.min(H - 1, Math.ceil(cy + ry));
  for (let y = ya; y <= yb; y++) {
    const dy = (y - cy) / ry;
    const dx = Math.sqrt(Math.max(0, 1 - dy * dy));
    const x0 = Math.ceil(cx - dx * rx);
    const x1 = Math.floor(cx + dx * rx);
    for (let x = x0; x <= x1; x++) setPx(x, y, c[0], c[1], c[2], a);
  }
}

const circle = (cx: number, cy: number, r: number, c: number[], a = 1): void =>
  ellipse(cx, cy, r, r, c, a);

function poly(points: [number, number][], c: number[], a = 1): void {
  // Scanline fill for a simple polygon.
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[(i + 1) % points.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(W - 1, Math.floor(xs[k + 1])); x++) {
        setPx(x, y, c[0], c[1], c[2], a);
      }
    }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: number[], a = 1): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(len));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c, a);
  }
}

function quad(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number, c: number[], a = 1): void {
  // A quadratic bezier stroke, stamped as circles: used for mouths and frowns.
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
    const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
    circle(x, y, w / 2, c, a);
  }
}

function roundedRect(x: number, y: number, w: number, h: number, r: number, c: number[], a = 1): void {
  fillRect(x + r, y, x + w - r, y + h, c, a);
  fillRect(x, y + r, x + w, y + h - r, c, a);
  circle(x + r, y + r, r, c, a);
  circle(x + w - r, y + r, r, c, a);
  circle(x + r, y + h - r, r, c, a);
  circle(x + w - r, y + h - r, r, c, a);
}

function glow(cx: number, cy: number, radius: number, c: number[], peak: number): void {
  // Warm light pooling out of a source: a smooth radial falloff, computed
  // per pixel so no banding rings show.
  const xa = Math.max(0, Math.floor(cx - radius));
  const xb = Math.min(W - 1, Math.ceil(cx + radius));
  const ya = Math.max(0, Math.floor(cy - radius));
  const yb = Math.min(H - 1, Math.ceil(cy + radius));
  for (let y = ya; y <= yb; y++) {
    for (let x = xa; x <= xb; x++) {
      const d = Math.hypot(x - cx, y - cy) / radius;
      if (d >= 1) continue;
      const a = peak * (1 - d) * (1 - d);
      setPx(x, y, c[0], c[1], c[2], a);
    }
  }
}

function shadow(cx: number, cy: number, rx: number, ry: number): void {
  ellipse(cx, cy, rx, ry, [0, 0, 0], 0.35);
}

// ---------------------------------------------------------------- palette

const WALL_TOP: number[] = [38, 56, 78];
const WALL_BOT: number[] = [13, 20, 34];
const SHELF: number[] = [52, 68, 92];
const SHELF_EDGE: number[] = [96, 118, 148];
const BULB: number[] = [255, 214, 130];
const MILK: number[] = [244, 241, 230];
const INK: number[] = [24, 24, 28];
const CANDLE_FLAME: number[] = [255, 176, 66];

// ---------------------------------------------------------------- scene

// Fridge interior: cool blue-grey gradient, darker toward the floor.
for (let y = 0; y < H; y++) {
  const t = y / H;
  const r = WALL_TOP[0] + (WALL_BOT[0] - WALL_TOP[0]) * t;
  const g = WALL_TOP[1] + (WALL_BOT[1] - WALL_TOP[1]) * t;
  const b = WALL_TOP[2] + (WALL_BOT[2] - WALL_TOP[2]) * t;
  fillRect(0, y, W - 1, y, [r, g, b]);
}
// Back-wall panel seams.
fillRect(120, 0, 124, H - 1, [10, 16, 28], 0.6);
fillRect(900, 0, 904, H - 1, [10, 16, 28], 0.6);

// The bulb: warm light at the top, pooling down over the scene.
glow(512, 66, 430, [255, 196, 110], 0.55);
poly([[512, 60], [300, 640], [724, 640]], [255, 205, 130], 0.04);
fillRect(452, 44, 572, 62, [70, 58, 44]);
circle(512, 74, 30, BULB);
circle(512, 74, 18, [255, 236, 180]);
circle(512, 74, 8, [255, 248, 220]);

// Wall clock showing 3:00, top left.
circle(150, 150, 46, [228, 232, 238]);
circle(150, 150, 40, [250, 250, 244]);
thickLine(150, 150, 150, 118, 5, INK); // minute hand: 12
thickLine(150, 150, 178, 150, 5, INK); // hour hand: 3
circle(150, 150, 5, INK);
for (let k = 0; k < 12; k++) {
  const ang = (k * Math.PI) / 6;
  circle(150 + Math.sin(ang) * 34, 150 - Math.cos(ang) * 34, 2.5, INK);
}

// Top shelf: jars in the back, watching the funeral in the gloom.
fillRect(60, 296, 964, 316, SHELF);
fillRect(60, 312, 964, 318, SHELF_EDGE);
roundedRect(180, 190, 84, 106, 14, [120, 40, 44]); // jam jar
roundedRect(188, 176, 68, 18, 8, [200, 190, 170]);
roundedRect(330, 196, 78, 100, 12, [52, 96, 52]); // pickle jar
roundedRect(338, 182, 62, 18, 8, [200, 190, 170]);
roundedRect(700, 192, 80, 104, 12, [190, 158, 40]); // mustard
roundedRect(708, 178, 64, 18, 8, [200, 190, 170]);
// Their little eyes, peeking.
circle(214, 236, 5, [255, 255, 255]);
circle(236, 236, 5, [255, 255, 255]);
circle(214, 236, 2.5, INK);
circle(236, 236, 2.5, INK);
circle(362, 240, 5, [255, 255, 255]);
circle(382, 240, 5, [255, 255, 255]);
circle(362, 240, 2.5, INK);
circle(382, 240, 2.5, INK);

// Middle shelf: the funeral stage.
fillRect(60, 576, 964, 596, SHELF);
fillRect(60, 592, 964, 598, SHELF_EDGE);

// The cake, upstage right on a plate, wearing sunglasses and smirking.
// It sits clear of the carrot so the whole gag reads at a glance.
ellipse(880, 560, 88, 12, [226, 226, 232]); // plate
poly([[830, 556], [880, 424], [930, 556]], [244, 214, 188]); // cake slice body
ellipse(880, 438, 38, 16, [255, 150, 180]); // pink frosting cap on the apex
circle(880, 420, 14, [214, 40, 60]); // cherry
// Sunglasses: two black lenses and a bridge.
roundedRect(838, 468, 32, 20, 8, [12, 12, 14]);
roundedRect(876, 468, 32, 20, 8, [12, 12, 14]);
thickLine(870, 478, 876, 478, 4, [12, 12, 14]);
circle(846, 476, 3, [255, 255, 255], 0.8);
circle(884, 476, 3, [255, 255, 255], 0.8);
// The smirk: a lopsided little grin.
quad(854, 514, 880, 526, 904, 506, 4, INK);

// The milk, lying flat on the shelf, centre stage.
shadow(470, 566, 130, 14);
roundedRect(330, 496, 260, 66, 16, MILK); // carton body, on its side
poly([[330, 496], [330, 562], [372, 529]], MILK); // folded gable end
roundedRect(560, 512, 30, 34, 6, [196, 40, 48]); // the cap
fillRect(352, 540, 560, 552, [96, 148, 208]); // blue stripe
// X eyes: it is gone.
thickLine(392, 512, 408, 528, 5, INK);
thickLine(408, 512, 392, 528, 5, INK);
thickLine(436, 512, 452, 528, 5, INK);
thickLine(452, 512, 436, 528, 5, INK);
// A daisy laid on its chest.
for (let k = 0; k < 6; k++) {
  const ang = (k * Math.PI) / 3;
  ellipse(500 + Math.cos(ang) * 11, 512 + Math.sin(ang) * 11, 7, 4, [255, 255, 255]);
}
circle(500, 512, 6, [255, 204, 60]);

// The candle burning beside the milk.
roundedRect(622, 522, 16, 40, 4, [238, 232, 214]);
ellipse(630, 512, 9, 15, CANDLE_FLAME);
ellipse(630, 516, 5, 8, [255, 236, 150]);
glow(630, 512, 70, [255, 190, 90], 0.7);

// The mourners, bowed around the milk: egg, pickle, carrot, cheese.
function sadEyes(cx: number, cy: number, dx: number): void {
  circle(cx - dx, cy, 5, [255, 255, 255]);
  circle(cx + dx, cy, 5, [255, 255, 255]);
  circle(cx - dx, cy + 1, 2.5, INK);
  circle(cx + dx, cy + 1, 2.5, INK);
  // Bowed brows: short slanted lines above the eyes.
  thickLine(cx - dx - 5, cy - 10, cx - dx + 4, cy - 7, 3, INK);
  thickLine(cx + dx + 5, cy - 10, cx + dx - 4, cy - 7, 3, INK);
}
function frown(cx: number, cy: number, w: number): void {
  quad(cx - w, cy + 6, cx, cy - 4, cx + w, cy + 6, 3.5, INK);
}

// Egg, left of the milk.
shadow(238, 566, 46, 10);
ellipse(238, 500, 44, 58, [250, 248, 240]);
sadEyes(238, 492, 14);
frown(238, 516, 10);
thickLine(212, 552, 196, 566, 4, INK); // little feet
thickLine(264, 552, 280, 566, 4, INK);

// Pickle, right of the candle.
shadow(712, 566, 42, 10);
roundedRect(678, 452, 66, 106, 26, [74, 140, 62]);
circle(694, 480, 5, [52, 110, 46]);
circle(720, 512, 5, [52, 110, 46]);
circle(700, 540, 5, [52, 110, 46]);
sadEyes(711, 498, 13);
frown(711, 520, 9);
thickLine(684, 516, 664, 540, 4, [52, 110, 46]); // folded arms
thickLine(738, 516, 758, 540, 4, [52, 110, 46]);

// Carrot, far right, leaning in.
shadow(772, 566, 40, 10);
poly([[748, 556], [796, 556], [772, 448]], [240, 122, 40]);
poly([[772, 452], [758, 420], [772, 436], [784, 416], [772, 452]], [64, 150, 70]); // leaves
sadEyes(772, 508, 12);
frown(772, 528, 8);

// Cheese wedge, far left, peeking from behind the egg's side.
shadow(150, 566, 44, 10);
poly([[112, 556], [188, 556], [150, 452]], [250, 202, 64]);
circle(138, 530, 7, [214, 164, 40]);
circle(164, 506, 6, [214, 164, 40]);
circle(152, 548, 5, [214, 164, 40]);
sadEyes(150, 512, 12);
frown(150, 532, 8);

// Bottom shelf: the crisper drawer, lettuce peeking out, and a few
// late-night bystanders standing on the shelf floor.
fillRect(60, 856, 964, 876, SHELF);
fillRect(60, 872, 964, 878, SHELF_EDGE);
fillRect(120, 876, 560, 1000, [52, 66, 88]); // drawer front
fillRect(120, 876, 560, 884, SHELF_EDGE);
ellipse(220, 872, 60, 26, [72, 160, 84]); // lettuce leaves
ellipse(300, 876, 54, 22, [92, 180, 96]);
ellipse(380, 872, 56, 24, [72, 160, 84]);
circle(760, 812, 42, [214, 48, 44]); // tomato
circle(748, 800, 6, [255, 255, 255], 0.5);
ellipse(760, 772, 14, 8, [64, 150, 70]);
circle(856, 824, 30, [250, 248, 240]); // an egg, asleep
quad(848, 826, 856, 820, 864, 826, 3, INK); // closed-eye curve
roundedRect(180, 760, 62, 96, 10, [240, 160, 40]); // juice carton
poly([[180, 760], [211, 736], [242, 760]], [240, 160, 40]);
circle(211, 800, 16, [255, 255, 255], 0.9);
circle(300, 800, 46, [214, 40, 48]); // an apple, watching quietly
ellipse(300, 756, 12, 7, [64, 150, 70]);

// Vignette: darken the corners so the bulb's pool of light holds the eye.
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x += 2) {
    const dx = (x - 512) / 512;
    const dy = (y - 470) / 560;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 0.85) {
      const a = Math.min(0.5, (d - 0.85) * 1.4);
      setPx(x, y, 0, 0, 0, a);
      setPx(x + 1, y, 0, 0, 0, a);
    }
  }
}

// ---------------------------------------------------------------- PNG encode

const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // color type RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter: none
  buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
}
const idat = deflateSync(raw, { level: 9 });

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', idat),
  chunk('IEND', Buffer.alloc(0)),
]);

mkdirSync('/output', { recursive: true });
writeFileSync(OUT, png);
console.log(`wrote ${OUT} (${png.length} bytes, ${W}x${H})`);
