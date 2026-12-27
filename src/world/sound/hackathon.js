// What is heard at the hall beside the road: people who type and hardly speak, one row of screens after the other that goes out, then every lamp as far as one can see, one small fan, and everything that comes
// back. And before that a billboard with old lamps, and brakes.
import { Filter, TURN, clamp, hertz, mix, wander } from './numbers.js';
import { FULL, HALF, THIRD, both, hit, loop } from './recording.js';
import { beats } from './beats.js';
import { people } from './people.js';
import { blow, burst, ring, slide } from './tools.js';

const PEOPLE = 35, SIDES = pan => [Math.sqrt((1 - pan) / 2), Math.sqrt((1 + pan) / 2)];
/** The hum of the mains and its overtones. at: how fast it turns at t, 1 as usual. loud: how loud it is then. */
function mains(out, rate, tones, at, loud) {
  for (let i = 0, turn = 0; i < out.length; i++) {
    const t = i / rate, now = loud(t), pace = at(t);
    turn += pace / rate;
    if (now > 1e-4) for (const [hz, much] of tones) out[i] += much * now * Math.sin(TURN * hz * turn);
  }
}
/** A switch as big as a door: iron hits iron, and the box it sits in. */
function breaker(out, rate, roll, at, loud) {
  ring(out, rate, [[94, .9, .22], [171, .7, .16], [306, .5, .10], [655, .3, .05], [1240, .16, .03], [2350, .07, .015]], loud, at);
  slide(out, rate, { at, from: 130, to: 47, glide: .03, fade: .3, loud: 1.1 * loud });
  burst(out, rate, roll, { at, low: 400, high: 4200, fade: .02, loud: .8 * loud });
}
/** A soft tone like that of a glass lamp: a note, and a little above it. */
const glass = (note, much = 1) => [[hertz(note), .5 * much, 1.3], [hertz(note) * 2, .16 * much, .7], [hertz(note) * 2.76, .07 * much, .3], [hertz(note) * 1.003, .3 * much, 1.2]];

export const hackathon = {
  /** Thirty-five people who type, whisper and do not look up. */
  room: loop(11, HALF, 2, (sides, rate, roll) => {
    const { channels, rate: from } = people.market(roll, 0, false), size = sides[0].length;
    sides.forEach((out, ear) => { const own = channels[ear]; for (let i = 0; i < size; i++) { const p = i / rate * from, j = p | 0; out[i] += .42 * mix(own[j % own.length], own[(j + 1) % own.length], p - j); } });
    const keys = [0, 1, 2, 3].map(i => beats[i === 3 ? 'space' : 'key'](roll, i, false).channels[0]);
    for (let who = 0; who < PEOPLE; who++) {
      const far = mix(.12, .55, roll() ** 1.6), [l, r] = SIDES(roll() * 1.8 - .9).map(one => one * far);
      for (let at = roll() * 4; at < 11; at += mix(1, 4, roll())) for (let k = 3 + Math.floor(roll() * 14), fast = mix(.09, .16, roll()); k > 0 && at < 11; k--, at += fast * mix(.6, 1.6, roll())) {
        const key = keys[Math.floor(roll() * 4)], start = Math.round(at * rate);
        for (let i = 0; i < key.length >> 1; i++) { const v = (key[2 * i] + key[2 * i + 1]) / 2, j = (start + i) % size; sides[0][j] += v * l; sides[1][j] += v * r; }      // half as many samples as it was recorded with
      }
    }
  }),
  /** The fan of one laptop. Nobody would hear it if there was anything else. */
  fan: loop(5, HALF, 2, (sides, rate, roll) => both(sides, (out, ear) => {
    blow(out, rate, roll, 1.3, () => 900, () => .5); blow(out, rate, roll, .7, () => 260, () => .3);
    for (let i = 0; i < out.length; i++) out[i] += .05 * Math.sin(TURN * 2150 * i / out.length * 5 + ear) + .06 * Math.sin(TURN * 430 * i / out.length * 5);
  })),

  /** Ten screens go out at once. */
  goesout: hit(.7, HALF, .5, (out, rate, roll) => {
    ring(out, rate, [[310, .5, .04], [740, .35, .025], [1650, .2, .012]], .8); burst(out, rate, roll, { low: 600, high: 3800, fade: .008, loud: .35 });
    const hz = hertz(74); for (let i = 0, turn = 0; i < out.length; i++) { const t = i / rate; turn += hz * (1 - .42 * clamp(t / .4, 0, 1) ** 2) / rate; out[i] += .55 * Math.exp(-t * 9) * (Math.sin(TURN * turn) + .22 * Math.sin(2 * TURN * turn)); }
  }),
  /** And now every lamp as far as one can see: a heavy switch, and the hum of a whole valley that runs down. What is left is air. */
  blackout: hit(3.4, HALF, .62, (sides, rate, roll) => both(sides, (out, ear) => {
    breaker(out, rate, roll, 0, .8); breaker(out, rate, roll, .11 + ear * .02, .4); breaker(out, rate, roll, .23 - ear * .02, .22);
    const down = t => mix(.05, 1, clamp(1 - t / 2.1, 0, 1) ** 1.7);
    mains(out, rate, [[60, .6], [120, .8], [180, .3], [240, .34], [360, .14], [480, .08], [146.83 * (1 + ear * .002), .34], [220 * (1 - ear * .002), .26], [293.66, .16]], down, t => .5 * clamp(1 - t / 2.4, 0, 1) ** 1.4);
    blow(out, rate, roll, .7, t => mix(150, 1400, (1 - t) ** 3), t => .5 * (1 - t) ** 2.6, 'low');
  }), .002, 2),

  /** The laptop asks: two small notes that go up, like a question. */
  asks: hit(1.1, HALF, .4, (out, rate) => { ring(out, rate, glass(74), .7); ring(out, rate, glass(78), .8, .17); }),
  /** Ten screens come back. */
  comesback: hit(1.5, HALF, .5, (out, rate, roll) => {
    ring(out, rate, [[420, .4, .03], [980, .3, .02], [2100, .16, .01]], .6); burst(out, rate, roll, { low: 900, high: 4600, fade: .006, loud: .25 });
    ring(out, rate, [...glass(74), ...glass(81, .35)], .8, .01);
    mains(out, rate, [[120, .3], [240, .16]], t => clamp(t / .12, .2, 1), t => .35 * Math.min(1, t / .05) * Math.exp(-t * 4));
  }),
  /** The big screen above the stage wakes up, and shows what works. */
  presents: hit(3, HALF, .5, (sides, rate, roll) => both(sides, (out, ear) => {
    blow(out, rate, roll, .8, t => mix(300, 2600, clamp(t * 3.4, 0, 1)), t => .34 * Math.sin(Math.PI * clamp(t * 2.4, 0, 1)) ** 2);
    for (const [i, note] of [50, 57, 62, 66, 69, 74].entries()) ring(out, rate, glass(note, 1 / (1 + i * .18)).map(([hz, much, fade]) => [hz * (1 + (ear ? 1 : -1) * .0008), much, fade * 1.8]), .5, .10 + i * .035);
  }), .01, 2),
  /** An appointment is booked. */
  booked: hit(1.6, HALF, .45, (out, rate) => { for (const [i, note] of [81, 86].entries()) ring(out, rate, [[hertz(note), .5, 1], [hertz(note) * 2.76, .14, .3], [hertz(note) * 5.4, .05, .1]], i ? 1 : .7, i * .12); }),
  /** A cup of metal is set down on wood, next to two others that answer. */
  trophy: hit(2.2, FULL, .5, (out, rate, roll) => {
    slide(out, rate, { from: 170, to: 88, glide: .02, fade: .12, loud: .8 }); burst(out, rate, roll, { low: 300, high: 2400, fade: .02, loud: .4 });
    ring(out, rate, [[hertz(86), .5, 1.7], [hertz(86) * 1.52, .24, 1.1], [hertz(86) * 2.63, .14, .6], [hertz(86) * 3.9, .06, .3]], 1, .012);
    ring(out, rate, [[hertz(81), .09, 1.1], [hertz(90), .07, .9]], 1, .05);
  }),
  /** Every lamp as far as one can see comes back: the same heavy switch, and a hum that finds its note again. */
  floodlight: hit(3, HALF, .6, (sides, rate, roll) => both(sides, (out, ear) => {
    breaker(out, rate, roll, 0, .7); breaker(out, rate, roll, .15 + ear * .03, .35); breaker(out, rate, roll, .34 - ear * .03, .2);
    mains(out, rate, [[60, .4], [120, .6], [240, .25], [146.83 * (1 + ear * .002), .4], [220 * (1 - ear * .002), .34], [293.66, .26], [369.99, .18]], t => clamp((t / .55) ** .6, .1, 1), t => .5 * Math.min(1, t / .5) * clamp(1.6 - t * .62, 0, 1) ** 1.3);
    for (const [i, note] of [74, 78, 81, 86, 90].entries()) ring(out, rate, glass(note, .5), .34, .08 + i * .075 + ear * .012);
  }), .002, 2),
  /** A hall that has waited for this: everybody claps in their own time, and some shout. It takes a while until the last one stops. */
  applause: hit(6.4, HALF, .55, (sides, rate, roll) => {
    for (let who = 0; who < PEOPLE; who++) {
      const pace = mix(.19, .29, roll()), hz = mix(780, 1500, roll()), much = mix(.25, 1, roll() ** 1.5), hands = SIDES(roll() * 1.7 - .85), ends = mix(2.6, 6, roll() ** .8);
      for (let at = .12 + roll() * .55; at < ends; at += pace * mix(.93, 1.07, roll())) {
        const loud = much * mix(.7, 1, roll()) * Math.min(1, (ends - at) / 1.6 + .15);
        sides.forEach((out, ear) => { burst(out, rate, roll, { at, low: hz * .7, high: hz * 2.6, fade: .022, rise: .0008, loud: .5 * loud * hands[ear] }); ring(out, rate, [[hz, .35, .012], [hz * 1.7, .2, .008]], loud * hands[ear], at); });
      }
    }
    for (let who = 0; who < 11; who++) {                 // "woo": a throat that goes up and comes down again, and a mouth that is nearly shut
      const high = roll() < .5, hz = high ? mix(330, 470, roll()) : mix(190, 260, roll()), start = .1 + roll() ** 1.5 * 2.4, long = mix(.45, 1.1, roll()), hands = SIDES(roll() * 1.5 - .75), mouth = new Filter(rate, 620, 3), nose = new Filter(rate, 1500, 4), waver = wander(roll, 6);
      for (let i = 0, turn = 0, n = Math.round(long * rate), from = Math.round(start * rate); i < n && from + i < sides[0].length; i++) {
        const u = i / n; turn += hz * (.82 + .32 * Math.sin(Math.PI * u ** .7) + .02 * waver(u)) / rate;
        if (i % 32 === 0) mouth.tune(mix(520, 820, Math.sin(Math.PI * u)));
        const throat = (1 - turn % 1) ** 2 - .33 + (roll() - .5) * .12, v = (mouth.run(throat).band + .3 * nose.run(throat).band) * Math.sin(Math.PI * u) ** .6 * mix(.3, .6, .5 + .5 * waver(.3));
        sides.forEach((out, ear) => { out[from + i] += .5 * v * hands[ear]; });
      }
    }
  }, .01, 2),

  /** One of the old lamps of the billboard: a relay, and a wire that begins to hum. */
  lamp: hit(.9, HALF, .4, (out, rate, roll, kind) => {
    ring(out, rate, [[520, .5, .03], [1130, .35, .02], [2400, .16, .01]], 1); burst(out, rate, roll, { low: 900, high: 5200, fade: .005, loud: .4 });
    ring(out, rate, glass([62, 66, 69, 74, 78][kind % 5], .8), .6, .01); mains(out, rate, [[120, .4], [240, .3], [360, .16]], () => 1, t => .3 * Math.min(1, t / .04) * Math.exp(-t * 6));
  }),
  /** The brakes of a heavy car that has seen something. */
  brakes: hit(1.2, HALF, .5, (out, rate, roll) => {
    const own = new Float32Array(out.length); blow(own, rate, roll, 5, t => mix(1250, 820, t), t => .9 * Math.sin(Math.PI * clamp(t * 1.25, 0, 1)) ** .6); blow(own, rate, roll, 1, () => 480, t => .5 * Math.sin(Math.PI * clamp(t * 1.2, 0, 1)));
    for (let i = 0; i < out.length; i++) out[i] += own[i] * (.75 + .25 * Math.sin(TURN * 34 * i / rate));
    slide(out, rate, { at: .86, from: 90, to: 52, glide: .04, fade: .24, loud: .5 });
  }, .01),
};
