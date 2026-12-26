// Generates public/favicon.ico (64x64 PNG-compressed ICO frame) from the INAI mark.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const SIZE = 64;
const px = new Uint8Array(SIZE * SIZE * 4);

function set(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE || a === 0) return;
  const i = (y * SIZE + x) * 4;
  px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
}

function circle(cx, cy, radius, rgb) {
  for (let y = Math.floor(cy - radius - 1); y <= Math.ceil(cy + radius + 1); y++) {
    for (let x = Math.floor(cx - radius - 1); x <= Math.ceil(cx + radius + 1); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const alpha = Math.max(0, Math.min(1, radius + 0.5 - d));
      if (alpha > 0) set(x, y, rgb[0], rgb[1], rgb[2], Math.round(alpha * 255));
    }
  }
}

function line(x1, y1, x2, y2, width, rgb) {
  const minX = Math.floor(Math.min(x1, x2) - width - 1);
  const maxX = Math.ceil(Math.max(x1, x2) + width + 1);
  const minY = Math.floor(Math.min(y1, y2) - width - 1);
  const maxY = Math.ceil(Math.max(y1, y2) + width + 1);
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const t = Math.max(0, Math.min(1, ((x + 0.5 - x1) * dx + (y + 0.5 - y1) * dy) / len2));
      const d = Math.hypot(x + 0.5 - (x1 + t * dx), y + 0.5 - (y1 + t * dy));
      const alpha = Math.max(0, Math.min(1, width + 0.5 - d));
      if (alpha > 0) set(x, y, rgb[0], rgb[1], rgb[2], Math.round(alpha * 255));
    }
  }
}

// Rounded navy-to-teal background
const radius = 15;
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const nx = Math.max(radius - x, 0, x - (SIZE - 1 - radius));
    const ny = Math.max(radius - y, 0, y - (SIZE - 1 - radius));
    if (Math.hypot(nx, ny) > radius) continue;
    const t = (x + y) / (2 * SIZE);
    set(x, y, Math.round(11 + 0 * t), Math.round(34 + 25 * t), Math.round(57 + 12 * t), 255);
  }
}

const white = [248, 250, 252], teal = [20, 184, 166], emerald = [16, 185, 129];
line(18, 38, 46, 38, 1.8, teal);
line(18, 38, 32, 20, 1.8, teal);
line(46, 38, 32, 20, 1.8, emerald);
line(18, 38, 46, 50, 1.6, teal);
line(46, 38, 18, 50, 1.6, emerald);
circle(32, 18, 6.5, white);
circle(17, 37, 5.5, teal);
circle(47, 37, 5.5, emerald);
line(23, 48, 41, 48, 2.6, white);

// PNG encoding
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, "ascii");
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
for (let y = 0; y < SIZE; y++) {
  raw[y * (SIZE * 4 + 1)] = 0;
  Buffer.from(px.buffer, y * SIZE * 4, SIZE * 4).copy(raw, y * (SIZE * 4 + 1) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

// ICO with one PNG frame
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4);
const entry = Buffer.alloc(16);
entry[0] = SIZE; entry[1] = SIZE; entry[2] = 0; entry[3] = 0;
entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6);
entry.writeUInt32LE(png.length, 8); entry.writeUInt32LE(22, 12);
const out = resolve("public/favicon.ico");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([header, entry, png]));
console.log(`Wrote ${out} (${png.length + 22} bytes)`);
