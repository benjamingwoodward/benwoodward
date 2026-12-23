// What hands make: pencil, brush, paper, buttons, a rubber stamp. The island is a drawing that gets painted, and this is how that sounds.
import { Filter, TURN, clamp, hertz, hush, mix, wander } from './numbers.js';
import { HALF, THIRD, hit } from './recording.js';
import { BEAT, WAVE } from './song.js';
import { burst, cracks, ring, slide } from './tools.js';

const LIGHT = [74, 76, 81, 83, 86, 88, 93, 95, 98];    // D E A B: they fit on every chord of the song, and lie above the tune

/** Something drawn over paper. from and to: hertz at the beginning and the end. grain: how rough the paper is. */
export function paper(out, rate, roll, { at = 0, seconds, from, to, sharp = 1.1, grain = .6, loud = 1 }) {
  const f = new Filter(rate, from, sharp), slow = new Filter(rate, 170), start = Math.round(at * rate), n = Math.min(Math.round(seconds * rate), out.length - start);
  for (let i = 0; i < n; i++) {
    const t = i / n, x = roll() * 2 - 1;
    if (i % 32 === 0) f.tune(from * (to / from) ** t);
    out[start + i] += f.run(x).band * loud * Math.sin(Math.PI * Math.min(t * 1.6, .5 + t * .5)) ** .8 * (1 + grain * 5 * slow.run(roll() * 2 - 1).low);
  }
}

/** One soft note, as if touched through felt. */
const felt = (out, rate, hz, at, loud) => ring(out, rate, [[hz, .5, .8], [hz * 2.01, .06, .35], [hz * 3.98, .03, .12]], loud, at);

/** How fast a hand moves during one stroke, 0 to 1: it sets off, goes, and slows down. early: when it is fastest. */
const gesture = (t, early = .4) => t <= 0 || t >= 1 ? 0 : t < early ? Math.sin(Math.PI / 2 * t / early) ** 2 : Math.cos(Math.PI / 2 * (t - early) / (1 - early)) ** 1.4;

export const hands = {
  /** A long pencil line: it touches down, speeds up over the tooth of the paper with the table humming along, and slows down again. */
  draw: hit(1.7, HALF, .5, (out, rate, roll) => {
    const seconds = mix(.8, 1.5, roll()), n = Math.round(seconds * rate), sway = wander(roll, 9), early = mix(.45, .7, roll()), speed = t => gesture(t, early) ** .55;
    const lead = new Filter(rate, 1500, .9), table = new Filter(rate, 430, 2), box = new Filter(rate, 980, 2), tooth = new Filter(rate, 90), soft = new Filter(rate, 3800, .6);
    const grains = cracks(new Float32Array(n), rate, roll, [420, 1100, 3400, .003, .010, 1.1, 2.2], speed);
    for (let i = 0; i < n; i++) {
      const t = i / n, v = speed(t), x = roll() * 2 - 1;
      if (i % 32 === 0) { lead.tune(900 + 1300 * v); tooth.tune(20 + 70 * v); }
      const rough = Math.max(.12, 1 + 7 * tooth.run(roll() * 2 - 1).low + .35 * sway(t));
      out[i] = soft.run((lead.run(x).band + .7 * table.run(x).band + .5 * box.run(x).band) * rough * v ** 1.3 + grains[i]).low;
    }
    ring(out, rate, [[610, .10, .04], [1080, .05, .025], [290, .08, .05]]);
  }),

  /**
   * A wide, loose brush full of paint on canvas. Every tuft of bristles has its own pitch and goes its own way, single hairs jump from thread to thread,
   * and the stretched canvas gives a little under it. It moves from one side to the other; odd numbers go back.
   */
  brush: hit(2.4, HALF, .5, (sides, rate, roll, number) => {
    const seconds = mix(1.3, 2.2, roll()), n = Math.round(seconds * rate), early = mix(.3, .5, roll()), way = number % 2 ? -1 : 1, thread = mix(380, 560, roll());
    const speed = new Float32Array(n), weave = new Float32Array(n);
    for (let i = 0, phase = 0; i < n; i++) {
      speed[i] = gesture(i / n, early);
      phase += TURN * thread * (.25 + .75 * speed[i]) / rate;
      weave[i] = 1 + .7 * Math.sin(phase) * speed[i];
    }
    for (let tuft = 0; tuft < 9; tuft++) {
      const home = 330 * 7 ** ((tuft + roll()) / 9), f = new Filter(rate, home, 1.6), dark = new Filter(rate, 3600, .6), own = wander(roll, 14);
      const late = Math.round(roll() * .12 * rate), place = (tuft / 8 - .5) * .5, loud = 1 / (1 + (home / 1500) ** 1.3);
      const hairs = cracks(new Float32Array(n), rate, roll, [130, home * .9, home * 1.7, .004, .014, 1.5 * loud, 2], t => gesture(t, early) ** 1.6);
      for (let i = 0; i < n; i++) {
        const j = Math.max(0, i - late), v = speed[j], pan = clamp(place + way * 1.1 * (i / n - .5), -1, 1);
        if (i % 32 === 0) f.tune(home * (.55 + .6 * v));
        const x = dark.run(f.run(roll() * 2 - 1).band * loud * v ** 1.4 * weave[i] * Math.max(.05, 1 + own(i / n)) + hairs[j]).low;
        sides[0][i] += x * Math.sqrt((1 - pan) / 2);
        sides[1][i] += x * Math.sqrt((1 + pan) / 2);
      }
    }
    for (const side of sides) slide(side, rate, { at: early * seconds * .25, from: 118, to: 104, glide: .05, fade: .16, rise: .03, loud: .16 });
  }, .01, 2),

  /**
   * The paint that runs over the whole island when the car is at the summit: close, bright and in the middle at first, then further away, wider and duller.
   * At the horizon the sea rises, breaks, and ebbs away.
   */
  wave: hit(7, THIRD, .4, (sides, rate, roll) => {
    const middle = hush(sides[0], roll), uneven = wander(roll, 40);
    for (const side of sides) {
      const brush = new Filter(rate, 1500, .8), sea = new Filter(rate, 300, .7);
      for (let i = 0; i < side.length; i++) {
        const t = i / rate, way = Math.min(1, t / WAVE), ebb = Math.max(0, t - WAVE), x = mix(middle[i], roll() * 2 - 1, way ** .5);
        if (i % 32 === 0) { brush.tune(1500 * .4 ** way); sea.tune(140 + mix(160, 900, way ** 3) * Math.exp(-ebb / 1.2)); }
        const near = Math.min(1, t / .6) ** 1.5 * (1 - .8 * way) * Math.exp(-ebb / .5), far = way ** 2.5 * Math.exp(-ebb / 1.1);
        side[i] = near * brush.run(x).band * (1 + .6 * uneven(t / 7)) + 1.2 * far * sea.run(x).low;
      }
    }
  }, .02, 2),

  /**
   * The first daylight: a chord of rubbed glasses that opens from the right to the left, as long as the paint has run, the highest ones last.
   * Of every tone there are two, very close together, and the higher they are, the more they glitter.
   */
  dawn: hit(8, THIRD, .4, (sides, rate, roll) => sides.forEach((side, ear) => LIGHT.forEach((note, i) => {
    const hz = hertz(note), way = i / (LIGHT.length - 1), from = Math.round(way * (WAVE - BEAT) * rate), glitter = wander(roll, 40 + 20 * way);
    const loud = (587 / hz) ** .6 * Math.sqrt(1 + (ear ? 1 : -1) * mix(.75, -.75, way));
    const tone = ring(new Float32Array(side.length - from), rate, [[hz, 1, 8], [hz * mix(1.001, 1.0025, roll()), .8, 8], [hz * 2, .06, 4]], loud);
    let swell;
    for (let j = 0; j < tone.length; j++) {
      if (j % 32 === 0) swell = Math.sin(Math.PI / 2 * Math.min(1, j / rate / BEAT)) ** 2 * (1 + mix(.1, .6, way) * glitter(j / side.length));
      side[from + j] += tone[j] * swell;
    }
  })), .02, 2),

  /** Breath on a note: it swells for exactly one beat and then takes its time to go. The brush plays these, on whatever chord the music is on. */
  breath: hit(3.2, THIRD, .4, (sides, rate, roll, note) => {
    const hz = hertz(note), pipe = n => new Filter(rate, hz * n, 34);
    for (const side of sides) {
      const airs = [[1, 1], [2, .34], [3, .10]].map(([n, loud]) => [pipe(n), pipe(n), loud]), near = 1 + (roll() - .5) * .0016, from = roll() * TURN;
      for (let i = 0; i < side.length; i++) {
        const t = i / rate, x = roll() * 2 - 1, swell = t < .75 ? Math.sin(Math.PI / 2 * t / .75) ** 2.2 : 10 ** (-3 * (t - .75) / 3.1);
        let air = 0;
        for (const [a, b, loud] of airs) air += b.run(a.run(x).band).band * loud;
        side[i] = swell * (air * 3.4 + .20 * Math.sin(TURN * hz * near * t + from) + .03 * Math.sin(TURN * 2 * hz * near * t));
      }
    }
  }, .01, 2),

  // ---------------------------------------------------------------- the interface

  /** A card slides up, with two soft notes on felt. */
  open: hit(1.1, HALF, .5, (out, rate, roll) => {
    paper(out, rate, roll, { seconds: .26, from: 700, to: 1900, loud: 1.1 });
    felt(out, rate, 440, .07, .55);
    felt(out, rate, 587.33, .17, .7);
  }, .004),
  /** And down again. */
  close: hit(1, HALF, .5, (out, rate, roll) => {
    paper(out, rate, roll, { seconds: .22, from: 1700, to: 650, loud: 1.1 });
    felt(out, rate, 587.33, .03, .45);
    felt(out, rate, 440, .12, .5);
  }, .004),
  /** A photo is turned over. */
  turn: hit(.34, HALF, .5, (out, rate, roll) => {
    paper(out, rate, roll, { seconds: .15, from: 1300, to: 2300 });
    ring(out, rate, [[330, .22, .05], [742, .10, .03]], 1, .13);
    burst(out, rate, roll, { at: .13, low: 500, high: 2400, fade: .02, loud: .22 });
  }, .004),
  button: hit(.5, HALF, .5, (out, rate, roll) => {
    felt(out, rate, 587.33, 0, .6);
    ring(out, rate, [[246, .4, .05], [520, .2, .03]]);
    burst(out, rate, roll, { low: 400, high: 1800, fade: .012, rise: .001, loud: .2 });
  }, .001),
  /** A big sheet unfolds, three times. */
  map: hit(1.1, HALF, .5, (out, rate, roll) => {
    [[0, .2, 1], [.17, .22, .8], [.40, .34, 1]].forEach(([at, seconds, loud], i) => {
      paper(out, rate, roll, { at, seconds, from: 800 + 200 * i, to: 1900 - 200 * i, sharp: .8, grain: 1.1, loud });
      slide(out, rate, { at: at + .03, from: 170, to: 112, fade: .12, rise: .012, loud: .3 * loud });
    });
  }, .004),
  /** A rubber stamp: down on the table, and the ink lets go of the paper. */
  stamp: hit(.6, HALF, .5, (out, rate, roll) => {
    slide(out, rate, { from: 150, to: 73.4, glide: .02, fade: .22, rise: .002 });
    ring(out, rate, [[236, .5, .09], [412, .28, .05], [905, .12, .025]]);
    burst(out, rate, roll, { low: 250, high: 1900, fade: .03, rise: .001, loud: .4 });
    paper(out, rate, roll, { at: .17, seconds: .09, from: 900, to: 1700, loud: .22 });
  }, .0005),
};
