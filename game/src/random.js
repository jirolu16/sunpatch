// Seeded random numbers for SUNPATCH: one tiny generator, shared by the forecast,
// pests and every staged screenshot, so the same seed always grows the same garden.

/** Mulberry32: a small, fast, deterministic PRNG from a 32-bit seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] inclusive, drawn from `rng`. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of `items` using `rng`. */
export function randPick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** True with probability `p` (0..1), drawn from `rng`. */
export function randChance(rng, p) {
  return rng() < p;
}

/** Shuffle a copy of `items` in place order, using `rng`. */
export function randShuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
