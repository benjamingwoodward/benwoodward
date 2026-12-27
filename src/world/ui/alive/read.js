// The lines of the page, as points. The page has them already as paths, see lib/pencil.ts and lib/lines.ts. So nothing has to be sent twice.

const FINE = 9;                                        // so far apart are the points of a curve

/** Reads a path with the steps M, m, L, l, c and s. Returns its lines, each as a list of [x, y]. */
export function read(path) {
  const all = [];
  let x = 0, y = 0, hx = 0, hy = 0, one;
  for (const [, step, numbers] of path.matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = (numbers.match(/-?[\d.]+/g) ?? []).map(Number);
    if (step === 'M' || step === 'm') { [x, y] = step === 'M' ? n : [x + n[0], y + n[1]]; all.push(one = [[x, y]]); hx = hy = 0; }
    if (step === 'L') one.push([x, y] = n);
    if (step === 'l') for (let i = 0; i < n.length; i += 2) one.push([x += n[i], y += n[i + 1]]);
    if (step === 'c' || step === 's') {
      if (step === 's') n.unshift(hx, hy);          // the first handle mirrors the last one of the curve before
      const [a, b, c, d, e, f] = n;
      const count = Math.min(Math.max(Math.ceil(Math.hypot(e, f) / FINE), 2), 6);
      for (let i = 1; i <= count; i++) { const t = i / count, u = 1 - t, p = 3 * u * u * t, q = 3 * u * t * t, r = t * t * t; one.push([x + p * a + q * c + r * e, y + p * b + q * d + r * f]); }
      x += e; y += f; hx = e - c; hy = f - d;
    }
  }
  return all;
}
