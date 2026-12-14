// Top-10 word frequency over lowercase ASCII text, least CPU wins.
//
// The file is scanned once as raw bytes.  Words are counted in a custom
// open-addressing hash table (typed arrays) keyed by the word's bytes in
// the original buffer: no string is allocated for a word that has been
// seen before, and equality is always confirmed byte for byte, so hash
// collisions can never merge two different words.  Only the final ten
// words are ever turned into strings.  Ties are broken by comparing the
// candidate bytes directly against the current tenth word.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

function solve(buf) {
  const n = buf.length;
  let cap = 1024;
  while (cap < n / 8) cap <<= 1;
  let starts = new Int32Array(cap).fill(-1);
  let lens = new Int32Array(cap);
  let counts = new Int32Array(cap);
  let hashes = new Int32Array(cap);
  let used = [];
  let distinct = 0;

  function grow() {
    const oldStarts = starts, oldLens = lens;
    const oldCounts = counts, oldHashes = hashes, oldUsed = used;
    cap <<= 1;
    starts = new Int32Array(cap).fill(-1);
    lens = new Int32Array(cap);
    counts = new Int32Array(cap);
    hashes = new Int32Array(cap);
    used = [];
    const mask = cap - 1;
    for (let k = 0; k < oldUsed.length; k++) {
      const j = oldUsed[k];
      const h = oldHashes[j], len = oldLens[j];
      let idx = (h ^ (h >>> 16) ^ Math.imul(len, 2654435761)) & mask;
      while (starts[idx] !== -1) idx = (idx + 1) & mask;
      starts[idx] = oldStarts[j];
      lens[idx] = len;
      counts[idx] = oldCounts[j];
      hashes[idx] = h;
      used.push(idx);
    }
  }

  let i = 0;
  while (i < n) {
    let c = buf[i];
    if (c < 97 || c > 122) { i++; continue; }
    const start = i;
    let h = 0;
    while (i < n) {
      c = buf[i];
      if (c < 97 || c > 122) break;
      h = (Math.imul(h, 39) + c) | 0;
      i++;
    }
    const len = i - start;
    let mask = cap - 1;
    let idx = (h ^ (h >>> 16) ^ Math.imul(len, 2654435761)) & mask;
    for (;;) {
      const st = starts[idx];
      if (st === -1) {
        starts[idx] = start;
        lens[idx] = len;
        counts[idx] = 1;
        hashes[idx] = h;
        used.push(idx);
        if (++distinct > cap * 0.7) grow();
        break;
      }
      if (hashes[idx] === h && lens[idx] === len) {
        let eq = true;
        for (let k = 0; k < len; k++) {
          if (buf[st + k] !== buf[start + k]) { eq = false; break; }
        }
        if (eq) { counts[idx]++; break; }
      }
      idx = (idx + 1) & mask;
    }
  }

  // Keep the best ten table slots, ordered by count descending and then
  // by the word's bytes ascending.  Comparing bytes in place avoids
  // building a string for every distinct word, which matters when tens
  // of thousands of words tie below the cut.
  function wordLess(a, b) {
    const as = starts[a], bs = starts[b];
    const al = lens[a], bl = lens[b];
    const m = al < bl ? al : bl;
    for (let k = 0; k < m; k++) {
      const d = buf[as + k] - buf[bs + k];
      if (d !== 0) return d < 0;
    }
    return al < bl;
  }

  const top = [];
  for (let u = 0; u < used.length; u++) {
    const j = used[u];
    const c = counts[j];
    if (top.length === 10) {
      const last = top[9];
      if (c < counts[last] || (c === counts[last] && !wordLess(j, last))) {
        continue;
      }
      top.pop();
    }
    let pos = top.length;
    while (pos > 0) {
      const o = top[pos - 1];
      if (counts[o] > c || (counts[o] === c && wordLess(o, j))) break;
      pos--;
    }
    top.splice(pos, 0, j);
  }

  let out = "";
  for (let t = 0; t < top.length; t++) {
    const j = top[t];
    out += buf.toString("latin1", starts[j], starts[j] + lens[j]);
    out += " " + counts[j] + "\n";
  }
  return out;
}

let name = null;
try {
  name = readdirSync("/input")[0] ?? null;
} catch {
  name = null;
}
if (name === null) {
  process.stdout.write(solve(readFileSync(0)));
} else {
  const result = solve(readFileSync("/input/" + name));
  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  writeFileSync("/output/" + outName, result);
}
