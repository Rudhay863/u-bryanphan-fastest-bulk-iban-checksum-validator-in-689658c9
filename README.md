# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Rudhay863/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Rudhay863/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

A single-pass, byte-level bulk IBAN validator in plain Node.js (standard
library only, no dependencies). It reads the one `.in` file in the input
directory and writes one `<CC> VALID` / `<CC> INVALID` answer line per
input line to the matching `.out` file in the output directory.

How it stays fast:

- The whole input is scanned once as a raw `Buffer` — no `split`, no
  regex, no per-line string allocation.
- Spaces are skipped and `a-z` is upper-cased in place, byte by byte.
- The IBAN pattern (2 letters, 2 digits, then alphanumerics, total
  length 15–34) is checked by position while scanning; bytes ≥ 128
  (non-ASCII letters) match no ASCII class, so such lines fail the
  pattern and a multibyte character in either of the first two stripped
  positions yields country code `XX`.
- The mod-97 checksum is accumulated incrementally: the tail (chars
  from index 4 on) is reduced as it arrives, the head (first 4 chars,
  expanded to 6 digits) is reduced separately, and the two combine as
  `(tail * 27 + head) % 97` since `10^6 mod 97 = 27`.
- Answers are written as raw bytes into one preallocated output buffer
  and flushed with a single `writeFileSync`.

## Run it

Requires Node.js 22 (or newer). No install step.

```sh
mkdir -p input output
printf 'GB82 WEST 1234 5698 7654 32\nDE89 3704 0044 0532 0130 01\n12345\n' > input/sample.in
MAKEFUN_INPUT_DIR=input MAKEFUN_OUTPUT_DIR=output node main.ts
cat output/sample.out
```

```text
GB VALID
DE INVALID
XX INVALID
```

`MAKEFUN_INPUT_DIR` defaults to `/input` and `MAKEFUN_OUTPUT_DIR`
defaults to `/output`, which is how the graded run invokes it: it reads
the only `.in` file in the input directory and writes
`<same-basename>.out` in the output directory. Every input line —
including empty and spaces-only lines — gets exactly one answer line,
in order.

## License

MIT — see [LICENSE](LICENSE).

---

Entered on [make.fun](https://make.fun/r/xk7vph3j) by Rudhay863.
