// Nobody touched the sofa cushion. It simply exploded, as cushions
// do, around a golden retriever who happened to be sitting nearby
// with fluff on his nose. This program audits the picture in
// assets/ and hands it over under the name the gate expects.

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const file = join(root, 'assets', 'sofa-dog.jpg');
const data = readFileSync(file);

const ONE_MIB = 1024 * 1024;
if (data.length > ONE_MIB) throw new Error(`image weighs ${data.length} bytes; limit is ${ONE_MIB}`);
if (data.length < 40000) throw new Error('image too slight for an exploded cushion');
const jpegHead = data[0] === 0xff && data[1] === 0xd8;
const jpegTail = data[data.length - 2] === 0xff && data[data.length - 1] === 0xd9;
if (!jpegHead || !jpegTail) throw new Error('image is not a complete JPEG');

// Walk the segment chain until a start-of-frame marker reports size.
function dimensions(buf: Buffer): [number, number] {
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return [buf.readUInt16BE(offset + 7), buf.readUInt16BE(offset + 5)];
    }
    offset += 2 + buf.readUInt16BE(offset + 2);
  }
  throw new Error('start-of-frame marker missing; dimensions unknown');
}

const [width, height] = dimensions(data);
if (width !== height) throw new Error(`image is ${width}x${height}; it must be square`);
if (width * height !== 1024 * 1024) throw new Error('pixel count does not match a 1024 square');
// No hidden captions: a JPEG comment segment would let words ride
// along with a picture that is supposed to speak for itself.
if (data.includes(Buffer.from([0xff, 0xfe]))) throw new Error('image carries a comment segment; fluff only, no words');
if (width !== 1024) throw new Error(`image side is ${width}; the gate wants 1024`);

const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(out, { recursive: true });
copyFileSync(file, join(out, 'entry.png'));
console.log(`entry.png ready: ${width}x${height}, ${data.length} bytes`);
console.log('the retriever has never seen this cushion before');
