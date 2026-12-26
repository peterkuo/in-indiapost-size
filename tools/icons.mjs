// Minimalist India Post parcel & envelope icon (#f5f3ec lines and #d9a441 stamp on #9b2923 crimson).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.04;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Outer envelope/parcel rectangle
      const dTop = distToSegment(u, v, n * 0.16, n * 0.28, n * 0.84, n * 0.28);
      const dBot = distToSegment(u, v, n * 0.16, n * 0.74, n * 0.84, n * 0.74);
      const dLeft = distToSegment(u, v, n * 0.16, n * 0.28, n * 0.16, n * 0.74);
      const dRight = distToSegment(u, v, n * 0.84, n * 0.28, n * 0.84, n * 0.74);
      // Flap V-fold
      const dFlapL = distToSegment(u, v, n * 0.16, n * 0.28, n * 0.50, n * 0.54);
      const dFlapR = distToSegment(u, v, n * 0.84, n * 0.28, n * 0.50, n * 0.54);
      // Speed stripe at bottom-left
      const dStripe = distToSegment(u, v, n * 0.24, n * 0.63, n * 0.52, n * 0.63);
      // Gold stamp badge top-right inside card
      const inStamp = u >= n * 0.64 && u <= n * 0.77 && v >= n * 0.35 && v <= n * 0.48;
      const isLine = Math.min(dTop, dBot, dLeft, dRight, dFlapL, dFlapR, dStripe) < stroke;
      const color = isLine ? 0xf5f3ec : inStamp ? 0xd9a441 : 0x9b2923;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
