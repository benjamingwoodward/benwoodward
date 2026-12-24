// Helpers for toys: ways through moments, and small numbers that everybody needs.

export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, low = 0, high = 1) => Math.min(Math.max(v, low), high);

/**
 * A smooth way through moments: makeWay([{ t: 0, up: 0 }, { t: .8, up: 2, yaw: 1 }, ...]) returns at(t) => { up, yaw }, for numbers of any names. Whatever a moment leaves
 * out stays as it was before. It never goes past a moment, rests where two moments are the same, and begins and ends at rest. `goes: true` on the last moment: it ends in full swing.
 */
export function makeWay(moments) {
  const names = [...new Set(moments.flatMap(Object.keys))].filter(name => name !== 't' && name !== 'goes'), last = moments.length - 1;
  const all = moments.map(({ t }) => ({ t }));
  for (const name of names) {
    let was = moments.find(one => name in one)[name];
    moments.forEach((one, i) => { all[i][name] = was = one[name] ?? was; });
  }
  const speeds = all.map((one, i) => Object.fromEntries(names.map(name => {
    if (i === 0 || i === last && !moments[last].goes) return [name, 0];
    const before = (one[name] - all[i - 1][name]) / (one.t - all[i - 1].t);
    if (i === last) return [name, before * 1.9];
    const after = (all[i + 1][name] - one[name]) / (all[i + 1].t - one.t);
    return [name, before * after <= 0 ? 0 : 2 * before * after / (before + after)];
  })));
  const out = {};
  return t => {
    const i = clamp(all.findIndex(one => one.t > t) - 1, 0, last - 1), at = t >= all[last].t ? last - 1 : i, a = all[at], b = all[at + 1], long = b.t - a.t, f = clamp((t - a.t) / long);
    for (const name of names) {
      const from = speeds[at][name] * long, to = speeds[at + 1][name] * long;
      out[name] = a[name] + f * (from + f * (3 * (b[name] - a[name]) - 2 * from - to + f * (2 * (a[name] - b[name]) + from + to)));
    }
    return out;
  };
}
