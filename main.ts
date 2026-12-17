// Fastest Bulk IBAN Checksum Validator (Node.js, standard library only).
//
// Reads the single .in file from the input directory and writes one
// "<CC> VALID" / "<CC> INVALID" line per input line to the matching
// .out file in the output directory.
//
// The whole input is scanned once, byte by byte. Spaces are skipped,
// a-z is upper-cased in place, the pattern (2 letters, 2 digits, then
// alphanumerics, total length 15-34) is checked by position, and the
// mod-97 checksum is accumulated incrementally: the tail (chars from
// index 4 on) is reduced as it arrives, the head (first 4 chars,
// expanded to 6 digits) is reduced separately, and the two combine as
// (tail * 10^6 + head) mod 97, where 10^6 mod 97 = 27. Answers are
// written as raw bytes into one preallocated buffer, flushed with a
// single write at the end. Bytes >= 128 (UTF-8 lead/continuation bytes
// of non-ASCII letters) match no ASCII class, so such a line fails the
// pattern, and a multibyte character in either of the first two
// stripped positions makes the country code XX, as required.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let name = '';
for (const entry of readdirSync(inputDir)) {
  if (entry.endsWith('.in')) { name = entry; break; }
}
const buf = readFileSync(inputDir + '/' + name);
const n = buf.length;

let out = Buffer.allocUnsafe(n > 8192 ? n >> 1 : 4096);
let o = 0;

// Per-line state.
let pos = 0;    // stripped length so far
let bad = 0;    // pattern violation seen
let cc0 = 88;   // 'X'
let cc1 = 88;   // 'X'
let ccBad = 0;  // either of first two stripped chars not A-Z
let head = 0;   // expanded first-4 value, mod 97
let tail = 0;   // expanded chars from index 4 on, mod 97

function emit() {
  if (o + 11 > out.length) {
    const grown = Buffer.allocUnsafe(out.length * 2);
    out.copy(grown, 0, 0, o);
    out = grown;
  }
  if (pos < 2) {
    out[o++] = 88; out[o++] = 88;
  } else {
    out[o++] = cc0; out[o++] = cc1;
  }
  out[o++] = 32; // ' '
  if (!bad && pos >= 15 && pos <= 34 && (tail * 27 + head) % 97 === 1) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; // VALID
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68; // INVALID
  }
  out[o++] = 10; // '\n'
  pos = 0; bad = 0; cc0 = 88; cc1 = 88; ccBad = 0; head = 0; tail = 0;
}

for (let i = 0; i < n; i++) {
  let c = buf[i];
  if (c === 10) { emit(); continue; }        // '\n'
  if (c === 32) continue;                    // ' ' stripped
  if (c >= 97 && c <= 122) c -= 32;          // a-z -> A-Z
  if (pos < 2) {
    if (c >= 65 && c <= 90) {
      if (pos === 0) cc0 = c; else if (!ccBad) cc1 = c;
      head = (head * 100 + (c - 55)) % 97;  // A-Z -> 10..35
    } else {
      bad = 1; ccBad = 1; cc0 = 88; cc1 = 88; // CC falls back to XX
    }
  } else if (pos < 4) {
    if (c >= 48 && c <= 57) {
      head = (head * 10 + (c - 48)) % 97;
    } else {
      bad = 1;
    }
  } else if (c >= 48 && c <= 57) {
    tail = (tail * 10 + (c - 48)) % 97;
  } else if (c >= 65 && c <= 90) {
    tail = (tail * 100 + (c - 55)) % 97;
  } else {
    bad = 1;
  }
  pos++;
}
// Spec: every line ends with LF and that LF starts no further line.
// If a final line somehow lacks its LF, still answer it.
if (n > 0 && buf[n - 1] !== 10) emit();

writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
