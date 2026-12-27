// Every sound on the island is worked out from numbers, as soon as somebody wants to hear something. There are no audio files.
// make('toy:74') gives one recording: { rate, loop, channels: [Float32Array, ...] }. It runs in a worker (worker.js), so it never holds up the picture.
import { instruments } from './band.js';
import { beats } from './beats.js';
import { cities } from './cities.js';
import { city } from './city.js';
import { walls } from './hall.js';
import { hands } from './hands.js';
import { knocks } from './knocks.js';
import { life } from './life.js';
import { mountain } from './mountain.js';
import { nature } from './nature.js';
import { newyork } from './newyork.js';
import { texas } from './texas.js';
import { hackathon } from './hackathon.js';
import { people } from './people.js';
import { snow } from './snow.js';
import { street } from './street.js';
import { dice, hertz } from './numbers.js';
import { toys } from './toys.js';
import { wheels } from './wheels.js';
import { wild } from './wild.js';

export const recipes = { ...instruments, ...beats, ...hands, ...wheels, ...knocks, ...nature, ...people, ...life, ...toys, ...wild, ...cities, ...street, ...snow, ...mountain, ...newyork, ...texas, ...hackathon, ...city, walls };

/** One recording by name. What follows the colon is a note, a variant or a rate: 'kantele:62', 'line:2', 'walls:48000'. light: a smaller one, for a weak device. */
export function make(name, light = false) {
  const [kind, value = '0'] = name.split(':'), number = Number(value);
  let seed = 7; for (const c of name) seed = seed * 31 + c.charCodeAt(0) | 0;
  return recipes[kind](dice(seed), kind in instruments ? hertz(number) : number, light);
}
