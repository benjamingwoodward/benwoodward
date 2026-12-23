// Every sound on the island is worked out from numbers when the visitor arrives. There are no audio files.
// make('toy:74') gives one recording: { rate, loop, channels: [Float32Array, ...] }. It runs in a worker (worker.js), so it never holds up the picture.
import { instruments } from './band.js';
import { beats } from './beats.js';
import { hands } from './hands.js';
import { knocks } from './knocks.js';
import { life } from './life.js';
import { nature } from './nature.js';
import { people } from './people.js';
import { dice, hertz } from './numbers.js';
import { wheels } from './wheels.js';

export const recipes = { ...instruments, ...beats, ...hands, ...wheels, ...knocks, ...nature, ...people, ...life };

/** One recording by name. What follows the colon is a note number or a variant: 'kantele:62', 'line:2'. */
export function make(name) {
  const [kind, value = '0'] = name.split(':'), number = Number(value);
  let seed = 7; for (const c of name) seed = seed * 31 + c.charCodeAt(0) | 0;
  return recipes[kind](dice(seed), kind in instruments ? hertz(number) : number);
}
