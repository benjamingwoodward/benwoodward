// Forks: where a side lane leaves the road, or another lane. Nobody has to aim there. Who steers toward the lane for a moment while it is coming up has chosen it, and then the car takes
// the bend by itself, see guide() in drive.js. Until shortly before the split the other way takes it back. Without a touch, the car stays on its road. And where a lane ends at the road or at
// a loop, the car goes on there the way that needs the smaller turn, or the other way, for whoever steers there.
const wrap = angle => angle - Math.round(angle / (2 * Math.PI)) * 2 * Math.PI, clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

const SHARPEST = 1.95;                                 // radians: whatever leads back further than this is no fork for somebody who comes from there
const INTO = 8, MOUTH = 24;                            // meters into the lane: there one can tell which side it is on, and so far there has to be room for a car
const ZONE = 26, PAST = 9, FIXED = 4;                  // meters before a fork where it can be chosen, meters after it where the turn is over at the latest, and so far before it nobody can change their mind
const FIRMLY = .25, SOON = .22, IN_BENDS = .7, NO = .15;                                   // how far somebody has to steer, for how many seconds, longer where the road itself bends that way, and how long the other way to take it back
const QUICKEST = 11;                                   // m/s: as fast as it may be there at most
const JOINS = 13;                                      // meters before the end of a lane where the car looks for the road that comes
const ONE_WAY = ['snowboard', 'soapbox', 'loop'];      // nobody drives into these from their far end: down two slopes, and an exit of the highway

/**
 * Every way into a lane, and at its ends every way back to the road or to a loop (joins): { line, way: 1 or -1 along it, at: the meter there, lane, name, end: the meter on that where they come to
 * it, into: 1 or -1 along it from there, side: 1 right or -1 left, turn: radians }.
 */
export function forksOf(road) {
  const lines = [road, ...Object.values(road.lanes)], list = [];
  for (const [name, lane] of Object.entries(road.lanes)) for (const end of lane.round ? [] : [0, lane.length]) {
    const p = lane.at(end), into = end ? -1 : 1, q = lane.at(end + into * INTO), ahead = p.yaw + (end ? Math.PI : 0), wrong = end && ONE_WAY.includes(name);
    for (const line of lines) {
      if (line === lane) continue;
      const { s, distance } = line.nearest(p.x, p.z), here = line.at(s);
      if (distance > (line.width(s) + lane.width(end)) / 2 || Math.abs(here.y - p.y) > 2) continue;
      for (const way of [1, -1]) {
        const turn = Math.abs(wrap(ahead - here.yaw - (way < 0 ? Math.PI : 0)));
        if (turn < SHARPEST && !wrong) list.push({ line, way, at: s, lane, name, end, into, turn, side: Math.sign(line.nearest(q.x, q.z, s).side * way) || 1 });
        const on = wrap(here.yaw + (way < 0 ? Math.PI : 0) - ahead - Math.PI);                            // more than 0: to the left
        if ((line === road || line.round) && Math.abs(on) < SHARPEST) list.push({ joins: true, line: lane, way: -into, at: end, lane: line, name: line === road ? 'road' : 'loop', end: s, into: way, turn: Math.abs(on), side: -Math.sign(on) });
      }
    }
  }
  return list;
}

/** Where a lane ends, a loop comes first, then the road, and of the two directions the one that needs the smaller turn. */
const rank = ({ lane, turn }) => (lane.round ? 0 : 4) + turn;

/** Listens to the wheel and remembers which fork the driver has chosen. */
export function makeForks(road, isFree) {
  /** Is there room for the car on the first meters of the lane? One that leads into a wall is not offered. */
  const isOpen = ({ lane, end, into }) => { let shut = 0; for (let d = 2; d < Math.min(MOUTH, lane.length); d += 2) shut += !isFree(lane.at(end + into * d), .5); return shut < 2; };
  const list = forksOf(road).filter(one => one.joins || isOpen(one));
  let taken = null, wish = 0, against = 0;

  /** So many meters it is to a fork for somebody at s. Less than 0: it is behind the car. */
  const left = ({ line, at, way }, s) => { const d = (at - s) * way, once = line.length; return line.round ? d - Math.floor((d + PAST) / once) * once : d; };
  /** And so many meters behind it is somebody who is at s in the lane by now. */
  const inside = ({ lane, end, into }, s) => { const d = (s - end) * into, once = lane.length; return lane.round ? d - Math.round(d / once) * once : d; };

  return {
    list, left, inside,
    get taken() { return taken; },
    /**
     * Call it in every step. line, s, way: where the car is, and which way along the line it goes. steers: -1 to 1, positive to the right. bends: does the road itself bend that way, so
     * that steering means nothing yet?
     * Returns the fork that the car is going to take, or null.
     */
    choose({ line, s, way, steers, bends, dt }) {
      if (taken && (taken.line !== line || taken.way !== way || left(taken, s) < -PAST)) taken = null;
      let next = null, least = ZONE, on = null;        // on: where the car goes on by itself at the end of its lane
      for (const one of list) if (one.line === line && one.way === way) {
        const d = left(one, s);
        if (one.joins) { if (d < JOINS && (!on || rank(one) < rank(on))) on = one; } else if (d > -1 && d < least && (Math.abs(steers) < FIRMLY || steers * one.side > 0)) { least = d; next = one; }
      }
      if (on && (!taken || !taken.joins)) taken ??= on;
      if (taken?.joins) next = list.find(one => one.joins && one.line === line && one.way === way && one !== taken && one.lane === taken.lane) ?? null;
      if (!next && !taken) { wish = 0; return null; }
      const other = taken?.joins, to = steers * (other || !taken ? next?.side ?? 0 : taken.side);
      wish = to > FIRMLY ? wish + dt : 0;
      against = to < -FIRMLY ? against + dt : 0;
      if ((!taken || other && next) && wish > (bends ? IN_BENDS : SOON)) { taken = next; wish = 0; }
      else if (taken && !other && against > NO && left(taken, s) > FIXED) taken = null;
      return taken;
    },
    forget() { taken = null; wish = against = 0; },
    /** How fast it may be so many meters before the turn: reach is how far ahead the driver aims, grip how much the tires take. */
    pace({ turn }, meters, { near, far }, grip, eases) {
      const sharp = 4 * Math.sin(turn / 2), most = Math.min((far * grip + Math.sqrt((far * grip) ** 2 + 4 * sharp / 2 * near * grip)) / Math.max(sharp, .1), QUICKEST);
      return Math.sqrt(most * most + 2 * eases * clamp(meters - near, 0, ZONE));
    },
  };
}
