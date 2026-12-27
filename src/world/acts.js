// What moves in the places. Their models say it themselves, see `act` in art/chapters/place.py: this part turns, that one swings, follows a path, or goes through a list of keys, as soon as
// the car has come to the ring or to some meter of the road. When that was, clock.js knows.
import * as T from 'three';
import { LONG, NEVER } from './clock.js';
import { COUNTS } from './signs.js';

const BEACON = .0075, STRONG = 2;                       // the line of light along the road, from the summit: how large the glow of a lamp is at least, as a share of how far away it is, and how strong
const FAR = 150, SELDOM = 24;                          // meters: farther away than this, things are only looked after once in so many pictures
const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), mix = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
const fromModel = ([x, y, z]) => new T.Vector3(x, z, -y), UP = new T.Vector3(0, 1, 0), LEVEL = Math.sin(1.12);
const AXES = [['rz', 'z', [0, 0, 1]], ['rx', 'x', [1, 0, 0]], ['ry', 'y', [0, 1, 0]]];                                          // around these the keys turn things, in degrees, in this order. A key may name another axis

/** One value of a list of keys over time: soft from key to key, and still before the first and after the last. From a key with `flow` it goes on evenly, without a stop. Null if no key has it. */
function trackOf(keys, name) {
  const list = keys.filter(key => key[name] !== undefined).map(key => ({ t: key.t, v: name === 'at' ? fromModel(key.at) : key[name], ease: key.flow ? t => t : smooth }));
  if (!list.length) return null;
  return (t, out) => {
    let i = 0;
    while (i < list.length && list[i].t <= t) i++;
    const a = list[Math.max(i - 1, 0)], b = list[Math.min(i, list.length - 1)], q = a === b ? 0 : a.ease(clamp((t - a.t) / (b.t - a.t)));
    return out ? out.lerpVectors(a.v, b.v, q) : mix(a.v, b.v, q);
  };
}

/** Each act becomes a function that changes `now`: { at, turn, size, shows, ink (how much of its lines is drawn), there (a matrix on the island, or null) }. t: seconds, below 0 before it begins. */
const KINDS = {
  spin({ axis = [0, 0, 1], seconds = 8, turns = 1 }) { const around = fromModel(axis).normalize(), q = new T.Quaternion(); return (now, t) => { if (t > 0) now.turn.multiply(q.setFromAxisAngle(around, t / seconds * turns % 1 * 2 * Math.PI)); }; },
  swing({ axis = [1, 0, 0], seconds = 3, by = 20 }) { const around = fromModel(axis).normalize(), q = new T.Quaternion(); return (now, t) => { if (t > 0) now.turn.multiply(q.setFromAxisAngle(around, Math.sin(t / seconds * 2 * Math.PI) * by * RAD)); }; },
  path({ points, loop, seconds, flat, rest = 90 }) {
    const once = loop === false, way = new T.CatmullRomCurve3(points.map(fromModel), !once, 'centripetal').getSpacedPoints(Math.max(40, points.length * 12)), last = way.length - 1;
    const p = new T.Vector3(), d = new T.Vector3(), across = new T.Vector3(), one = new T.Vector3(1, 1, 1), tilt = new T.Quaternion(), yaw = new T.Quaternion(), there = new T.Matrix4();
    return (now, t) => {
      const u = once ? clamp(t / seconds) : ((t / seconds) % 1 + 1) % 1, x = (once ? smooth(u) * .35 + u * .65 : u) * last, i = Math.min(x | 0, last - 1);
      p.lerpVectors(way[i], way[i + 1], x - i);
      d.subVectors(way[Math.min(i + 2, last)], way[Math.max(i - 1, 0)]).normalize();
      tilt.setFromAxisAngle(across.set(-d.z, 0, d.x).normalize(), flat ? 0 : Math.asin(clamp(d.y, -LEVEL, LEVEL)));
      now.there = there.compose(p, tilt.multiply(yaw.setFromAxisAngle(UP, Math.atan2(-d.x, -d.z) - (rest - 90) * RAD)), one);
    };
  },
  keys({ keys }) {
    const at = trackOf(keys, 'at'), size = trackOf(keys, 'k'), show = trackOf(keys, 'show'), ink = trackOf(keys, 'ink'), v = new T.Vector3(), q = new T.Quaternion();
    const turns = AXES.map(([name, own, axis]) => [trackOf(keys, name), fromModel(name === 'rz' ? axis : keys.find(key => key[own])?.[own] ?? axis).normalize()]).filter(([track]) => track);
    return (now, t) => {
      if (at) now.at.add(at(t, v));
      for (const [angle, axis] of turns) now.turn.multiply(q.setFromAxisAngle(axis, angle(t) * RAD));
      if (size) now.size *= Math.max(size(t), .001);
      if (show && show(t) < .5) now.shows = false;
      if (ink) now.ink = ink(t);
    };
  },
  free: () => () => {},                                // only a module moves it, see `hand` below
};

/** The text of a sign that counts. even: it counts at the same pace all the time. */
function counted({ start = 0, end = 0, seconds = 4, even, clock, digits = 0, before = '', after = '' }, t) {
  const u = clamp(t / seconds), n = Math.round(mix(start, end, even ? u : smooth(u)));
  return clock ? `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}` : before + String(n).padStart(digits, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',') + after;
}

/** stage: see stage.js. clock: see clock.js. calm: the visitor prefers less motion. */
export function makeActs({ stage, clock, calm }) {
  const places = [], now = { at: new T.Vector3(), turn: new T.Quaternion(), size: 1, shows: true, ink: 1, there: null }, matrix = new T.Matrix4(), more = new T.Matrix4(), scale = new T.Vector3();
  let time = 0, picture = 0;

  function add(place) {
    const { entry, nodes } = place, own = place.name.replace(/^ch_/, ''), parts = new Map(), glows = new Map(), counts = [], lights = [], moves = id => !!entry.nodes[id]?.moves;
    /**
     * The seconds that count for an act: since it has begun, or, if it never begins, simply the time. until: a road meter. From `when` to there it goes along with the car,
     * forward and back. If somebody prefers less motion, nothing is seen moving: what begins at a ring has happened as soon as the picture changes to its view, and what begins at
     * a meter of the road has always happened. still: 'first' for what stays as it was in the beginning, or the second after the stop whose picture tells it best.
     */
    const timeOf = ({ when, until, wait = 0, phase = 0, do: what, loop, seconds = 1, still }) => {
      if (until !== undefined) return () => clamp((clock.s - when) / (until - when)) * seconds;
      const begun = when === undefined || when === null ? null : clock.since(own, when, true), once = what === 'count' || what === 'keys' && !loop || what === 'path' && loop === false;
      if (calm && begun && once) return still === 'first' ? () => NEVER : typeof when === 'number' ? () => LONG : () => (begun() < 0 ? NEVER : typeof still === 'number' ? still - wait : LONG);
      const t = begun ? () => begun() - wait : () => time + phase;
      return what === 'keys' && loop ? () => Math.max(t(), 0) % loop : t;
    };
    for (const act of entry.acts ?? []) {
      const { node, keys = [] } = act, t = timeOf(act), light = trackOf(keys, 'light'), dark = trackOf(keys, 'dark'), aurora = trackOf(keys, 'aurora');
      if (act.shadow === false) nodes[node]?.traverse(({ userData }) => { userData.shadow = false; });
      if (act.do === 'count') counts.push({ act, t, own: { text: null } });
      else if (node === 'static') lights.push(() => [light ? light(t()) : 1, dark ? dark(t()) : 0, aurora ? aurora(t()) : 1]);
      else if (nodes[node]) {
        if (light) glows.set(node, () => light(t()));
        if (!moves(node) || !KINDS[act.do]) continue;
        if (!parts.has(node)) parts.set(node, { id: node, node: nodes[node], rest: nodes[node].matrix.clone(), acts: [], hands: [] });
        parts.get(node).acts.push({ change: KINDS[act.do](act), t, wait: act.wait ?? 0 });
      }
    }
    // The lamps on these parts go with them, and are as bright as the part is. What they shine on keeps its light, because that is baked
    const upFrom = id => (id ? [id, ...upFrom(entry.nodes[id]?.parent)] : []);
    const lamps = entry.lamps.flatMap(({ node: id }, i) => {
      const lamp = place.lamps[i], lit = upFrom(id).flatMap(up => glows.get(up) ?? []);
      return moves(id) || lit.length ? [{ lamp, lit, node: nodes[id], at: moves(id) ? lamp.p.clone().applyMatrix4(matrix.copy(nodes[id].matrixWorld).invert()) : null }] : [];
    });
    if (own === 'observatory' || own === 'frame') entry.lamps.forEach(({ node }, i) => Object.assign(place.lamps[i], { own: true, beacon: /^way_/.test(node) ? BEACON : 0 }));
    for (const node of Object.values(nodes)) node.userData.rest = node.matrixWorld.clone();
    if (parts.size || counts.length || lights.length || lamps.length) places.push({ place, own, parts: [...parts.values()], counts, lights, lamps, turn: places.length % SELDOM });
  }
  const shown = node => { for (let up = node; up; up = up.parent) if (!up.visible) return false; return true; };

  /** Puts everything in a place where it is now. */
  function pose({ place, parts, counts, lamps }) {
    for (const { act, t, own } of counts) COUNTS[act.node] = own.text ?? counted(act, t());
    for (const { node, rest, acts, hands } of parts) {
      now.at.set(0, 0, 0); now.turn.identity(); now.size = now.ink = 1; now.shows = true; now.there = null;
      const own = hands.find(({ time }) => time !== null)?.time;
      for (const { change, t, wait } of acts) change(now, own === undefined ? t() : own - wait);
      for (const { size, ink } of hands) { now.ink *= ink; if (size <= 0) now.shows = false; }
      node.visible = now.shows;
      if (node.userData.ink !== now.ink) { node.userData.ink = now.ink; for (const { geometry } of node.children) if (geometry) geometry.userData.ink = now.ink; }
      if (now.there) matrix.copy(node.parent.matrixWorld).invert().multiply(now.there); else matrix.compose(now.at, now.turn, scale.setScalar(now.size)).premultiply(rest);
      for (const { at, turn, by, size, tall } of hands) {
        if (turn.x || turn.y || turn.z || at.x || at.y || at.z) matrix.multiply(more.makeRotationFromEuler(turn).setPosition(at));
        if (size !== 1 || tall !== 1) matrix.scale(scale.setScalar(Math.max(size, .001)).setY(Math.max(size * tall, .001)));
        if (by.x || by.y || by.z) matrix.premultiply(more.makeTranslation(by));
      }
      if (matrix.equals(node.matrix)) continue;
      node.matrix.copy(matrix);
      node.matrixWorldNeedsUpdate = true;
      place.stirred = true;
    }
    if (place.stirred && lamps.length) { place.stirred = false; place.group.updateMatrixWorld(); }
    for (const { lamp, node, at, lit } of lamps) {
      lamp.level = shown(node) ? lit.reduce((light, ask) => light * ask(), lamp.beacon ? STRONG : 1) : 0;
      if (at) lamp.p.copy(at).applyMatrix4(node.matrixWorld);
    }
  }

  stage.places.forEach(add);
  stage.on('place', ({ place, fine }) => { if (!fine && !places.some(one => one.place === place)) { add(place); const mine = places.at(-1); if (mine?.place === place) pose(mine); } });

  return {
    /** Call once per frame, after the clock. eye: where the camera is. */
    update(dt, eye) {
      time += dt; picture = (picture + 1) % SELDOM;
      for (const one of places) if (one.turn === picture || one.place.box.distanceToPoint(eye) < FAR) pose(one);
    },
    /** How much light this chapter has switched on, how dark it has made itself, and how strong its northern lights are: { light, dark, aurora }, 0 to 1. */
    light(id) {
      const list = places.find(({ own }) => own === id)?.lights.map(ask => ask()) ?? [];
      return { light: Math.min(1, ...list.map(([light]) => light)), dark: Math.max(0, ...list.map(([, dark]) => dark)), aurora: list.reduce((all, [, , aurora]) => all * aurora, 1) };
    },
    /**
     * For the modules in places/: moves a part by hand, on top of what its model says. Returns something to be changed whenever they like:
     *   at (meters), turn (radians)   in the axes of the browser: x to the right, y up, z toward somebody who stands in front of it
     *   size                          so many times as large, 0 hides it
     *   tall                          so many times as high as that, for a rope that gets longer
     *   ink                           only this share of its triangles is there, 0 to 1, in the order in which the model has made them
     *   by (meters)                   the same as `at`, but on the island: x to the east, y up, z to the south, however the part is turned
     *   time (seconds)                what its model says for this moment, instead of now: so many seconds after the stop, or on its way around. With null it goes with the clock again
     * Undefined if the model has no such part that moves. A part that nothing else moves has the act 'free'.
     */
    hand(place, id) {
      const part = places.find(one => one.place === place)?.parts.find(one => one.id === id), hand = { at: new T.Vector3(), turn: new T.Euler(0, 0, 0, 'YXZ'), by: new T.Vector3(), size: 1, tall: 1, ink: 1, time: null };
      return part && part.hands.push(hand) && hand;
    },
    /** For the modules in places/: a sign that counts. Whatever stands in `text` is what it says. With null it counts for itself again. */
    counter: (place, id) => places.find(one => one.place === place)?.counts.find(({ act }) => act.node === id)?.own,
    /** For tests. */
    places,
  };
}
