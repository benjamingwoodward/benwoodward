// What hands make: pencil, brush, paper, buttons, a rubber stamp. The island is a drawing that gets painted, and this is how that sounds.
import { FULL, Filter, HALF, TURN, burst, cracks, hit, mix, ring, slide, wander } from './tools.js';

/** Something drawn over paper. from and to: hertz at the beginning and the end. grain: how rough the paper is. */
export const paper = (out, rate, roll, { at = 0, seconds, from, to, sharp = 1.1, grain = .6, loud = 1 }) => {
  const f = new Filter(rate, from, sharp), slow = new Filter(rate, 170), start = Math.round(at * rate), n = Math.min(Math.round(seconds * rate), out.length - start);
  for (let i = 0; i < n; i++) {
    const t = i / n, x = roll() * 2 - 1;
    if (i % 32 === 0) f.tune(from * (to / from) ** t);
    out[start + i] += f.run(x).band * loud * Math.sin(Math.PI * Math.min(t * 1.6, .5 + t * .5)) ** .8 * (1 + grain * 5 * slow.run(roll() * 2 - 1).low);
  }
};

/** How fast a hand moves during one stroke, 0 to 1: it sets off, goes, and slows down. early: when it is fastest. */
const gesture = (t, early = .4) => t <= 0 || t >= 1 ? 0 : t < early ? Math.sin(Math.PI / 2 * t / early) ** 2 : Math.cos(Math.PI / 2 * (t - early) / (1 - early)) ** 1.4;

export const hands = {
  /** A long pencil line: it touches down, speeds up over the tooth of the paper with the table humming along, and slows down again. */
  draw: hit(1.7, FULL, .5, (out, rate, roll) => {
    const seconds = mix(.8, 1.5, roll()), n = Math.round(seconds * rate), sway = wander(roll, 9), early = mix(.45, .7, roll()), speed = t => gesture(t, early) ** .55;
    const lead = new Filter(rate, 1500, .9), table = new Filter(rate, 430, 2), box = new Filter(rate, 980, 2), tooth = new Filter(rate, 90), soft = new Filter(rate, 3800, .6), grains = new Float32Array(n);
    cracks(grains, rate, roll, [420, 1100, 3400, .003, .010, 1.1, 2.2], speed);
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
    for (let i = 0, phase = 0; i < n; i++) { speed[i] = gesture(i / n, early); phase += TURN * thread * (.25 + .75 * speed[i]) / rate; weave[i] = 1 + .7 * Math.sin(phase) * speed[i]; }
    for (let tuft = 0; tuft < 9; tuft++) {
      const home = 330 * 7 ** ((tuft + roll()) / 9), f = new Filter(rate, home, 1.6), dark = new Filter(rate, 3600, .6), own = wander(roll, 14), late = Math.round(roll() * .12 * rate), place = (tuft / 8 - .5) * .5, loud = 1 / (1 + (home / 1500) ** 1.3), hairs = new Float32Array(n);
      cracks(hairs, rate, roll, [130, home * .9, home * 1.7, .004, .014, 1.5 * loud, 2], t => gesture(t, early) ** 1.6);
      for (let i = 0; i < n; i++) {
        const j = Math.max(0, i - late), v = speed[j], pan = Math.max(-1, Math.min(1, place + way * 1.1 * (i / n - .5)));
        if (i % 32 === 0) f.tune(home * (.55 + .6 * v));
        const x = dark.run(f.run(roll() * 2 - 1).band * loud * v ** 1.4 * weave[i] * Math.max(.05, 1 + own(i / n)) + hairs[j]).low;
        sides[0][i] += x * Math.sqrt((1 - pan) / 2); sides[1][i] += x * Math.sqrt((1 + pan) / 2);
      }
    }
    for (const side of sides) slide(side, rate, { at: early * seconds * .25, from: 118, to: 104, glide: .05, fade: .16, rise: .03, loud: .16 });
  }, .01, 2),

  /** Breath on a note: it swells for exactly one beat and then takes its time to go. The brush plays these, on whatever chord the music is on. */
  breath: hit(3.2, HALF, .4, (sides, rate, roll, note) => {
    const hz = 440 * 2 ** ((note - 69) / 12);
    for (const side of sides) {
      const airs = [[1, 1], [2, .34], [3, .10]].map(([n, loud]) => [new Filter(rate, hz * n, 34), new Filter(rate, hz * n, 34), loud]), near = 1 + (roll() - .5) * .0016, from = roll() * TURN;
      for (let i = 0; i < side.length; i++) {
        const t = i / rate, x = roll() * 2 - 1, swell = t < .75 ? Math.sin(Math.PI / 2 * t / .75) ** 2.2 : 10 ** (-3 * (t - .75) / 3.1);
        let air = 0;
        for (const [a, b, loud] of airs) air += b.run(a.run(x).band).band * loud;
        side[i] = swell * (air * 3.4 + .20 * Math.sin(TURN * hz * near * t + from) + .03 * Math.sin(TURN * 2 * hz * near * t));
      }
    }
  }, .01, 2),
};
