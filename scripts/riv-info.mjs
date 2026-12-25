#!/usr/bin/env node
// Prints the name table of a .riv so you can verify an export actually
// contains the artboard / view model / state machine you expect.
//   bun scripts/riv-info.mjs public/cat-follow-mouse.riv
import { readFileSync, statSync } from 'node:fs'

const path = process.argv[2]
if (!path) {
  console.error('usage: riv-info.mjs <file.riv>')
  process.exit(1)
}

const buf = readFileSync(path)
if (buf.subarray(0, 4).toString('ascii') !== 'RIVE') {
  console.error(`${path} is not a .riv (missing RIVE magic)`)
  process.exit(1)
}

// Names live in plain ASCII. Skip the compressed image payloads, which is
// everything up to the last PNG end-chunk.
const lastImage = buf.lastIndexOf('IEND')
const tail = buf.subarray(lastImage === -1 ? 0 : lastImage)

const names = [...tail.toString('latin1').matchAll(/[\x20-\x7e]{3,}/g)]
  .map((m) => m[0])
  .filter((n) => /^[A-Za-z][A-Za-z0-9 _!?.-]*$/.test(n) && n !== 'IEND')

const { size } = statSync(path)
console.log(`${path}  (${(size / 1024).toFixed(1)} KB)\n`)
console.log('names found in the file:')
for (const n of [...new Set(names)]) console.log(`  ${n}`)

const wanted = process.argv.slice(3)
if (wanted.length) {
  console.log('\nlooking for:')
  for (const w of wanted) {
    console.log(`  ${buf.includes(w) ? '✓ present' : '✗ MISSING'}  ${w}`)
  }
}
