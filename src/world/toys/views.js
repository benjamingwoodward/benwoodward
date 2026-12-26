// At the scenic view of every chapter one thing answers a finger, and chalk circles it, see hints.js. Every other tap still means "Drive on".
// Most of them only do what the place can do anyway. The arm of the workshop has an answer of its own, see arm.js.
import * as T from 'three';
import { chapterAt } from '../story.js';

const LEVELS = 5, EVERY = .2;                          // the glass tubes of the house by the pool, and seconds from one to the next
const JETS = { x: -.605, z: .796, apart: .6 };         // across the pool, as the camera of that view sees it, and meters from one to the next
const FLOCK = 6;                                       // the birds leave in so many groups
const CURTAINS = [28, 42, 57, 72], HIGH = 17, FAR = 280, WIDE = 30;          // the northern lights: where a finger finds them, in degrees around the horizon from east toward north, and above it. In meters: how far away, and how large
const TUNE = [0, 4, 7, 12], BEAT = .1875;              // semitones: what they sound like, and seconds from note to note

/**
 * By chapter. place: whose thing it is. part, panel or points: what the circle goes around. up: how much higher, r: how large that is, in meters. answers(life, at, world): what happens.
 * quiet: true: it answers, but the chalk goes around something else, see `first` in spark.js.
 */
const VIEWS = {
  child: { place: 'child', part: 'lamp_head', r: 1.7, quiet: true, answers: (life, at) => life.touch.lamp_('lamp_head', at) },
  shop: { place: 'shop', panel: 'counter', up: .55, r: 1.5, answers: life => life.touch.bell() },
  // the big numbers above the tents, one for each win: 15, 19 and 22
  hack: { place: 'hack', points: [[24.5, 8.5, -35.9], [16.9, 8, -38], [-.8, 12, -37.1]], r: 1.5, answers(life, at, { look, play }) {
    life.touch.robot();
    look.burst('party', 120, at, { wide: .6, out: 3.4, up: 9 });
    play('pop', { at });
    play('claps', { at, volume: .7 });
  } },
  // jackdaws live in the tower, and snow lies on its roof
  finland: { place: 'church', part: 'bell', up: .4, r: 2.4, answers(life, at, { look, play, later }) {
    life.touch.bell();
    look.burst('powder', 46, { x: at.x, y: at.y + 1.6, z: at.z }, { wide: 1.5, out: .7, up: .3 });
    for (let i = 0; i < FLOCK; i++) later(.3 + i * .13, () => look.burst('bird', 4, at, { wide: 1, out: 4.6, up: 4.2 }));
    later(.3, () => play('wings', { at }));
  } },
  // the warm pool plays a scale: with every glass tube behind it, water leaps out of it
  pure: { place: 'pure', points: [[4.15, 11.6, -28.02]], r: 1.9, answers(life, at, { look, play, later }) {
    for (let i = 0; i < LEVELS; i++) {
      const aside = (i - (LEVELS - 1) / 2) * JETS.apart, from = { x: at.x + JETS.x * aside, y: at.y - 1.3, z: at.z + JETS.z * aside };
      later(i * EVERY, () => { life.touch.level(`level${i + 1}`, from); play('splash', { at: from, pitch: 1 + i * .12, volume: .5 }); });
      for (let k = 0; k < 4; k++) later(i * EVERY + k * .07, () => look.burst('fountain', 14, from, { wide: .1, out: .4, up: 5.6 + i * .5 }));
    }
  } },
  redo: { place: 'redo', part: 'letters_redo', up: .6, r: 2.1, answers: (life, at) => life.touch.letters('letters_redo', at) },
};

export function create(world) {
  const { stage, look, play, later, found } = world, eye = stage.camera.position, spots = new Map();

  /** Where the things of a view are, or nothing as long as their place is not there. */
  function pointsOf(id) {
    if (spots.has(id)) return spots.get(id);
    const { place, part, panel, points, up = 0 } = VIEWS[id], there = world.place(place);
    const all = points?.map(point => new T.Vector3(...point)) ?? [panel ? stage.panels.find(one => one.place === place && one.id === panel)?.matrix : there?.place.nodes[part]?.matrixWorld].map(matrix => matrix && new T.Vector3().setFromMatrixPosition(matrix));
    if (!there || !all[0]) return [];
    for (const point of all) point.y += up;
    spots.set(id, all);
    return all;
  }

  /** The northern lights are as far away as the stars, so the places where a finger finds them go along with the camera. */
  const lights = CURTAINS.map(degrees => {
    const around = degrees * Math.PI / 180, high = HIGH * Math.PI / 180, way = new T.Vector3(Math.cos(around) * Math.cos(high), Math.sin(high), -Math.sin(around) * Math.cos(high)), at = new T.Vector3();
    return {
      get at() { return at.copy(way).multiplyScalar(FAR).add(eye); }, r: WIDE, stays: true, first: true, name: 'northern lights',
      touch() {
        stage.tell('stirs', look.wave(degrees));
        TUNE.forEach((note, i) => later(i * BEAT, () => play('note', { pitch: 2 ** (note / 12), volume: .5 })));
        found('north');
      },
    };
  });

  return {
    get things() {
      const { id } = chapterAt(world.here.s) ?? {}, view = VIEWS[id];
      if (id === 'run') return lights;
      return view ? pointsOf(id).map(at => ({ at, r: view.r, stays: true, first: !view.quiet, name: id, touch: () => view.answers(world.place(view.place).life, at, world) })) : [];
    },
  };
}
