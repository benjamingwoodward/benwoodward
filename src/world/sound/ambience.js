// Field recordings are local files. They share the pause, limiter and mute
// controls with the car, but never go through the synthetic room reverb.
import { Loop } from './desk.js';
import { makeLine } from '../road.js';

export const beds = ['shore', 'grove', 'snow', 'rain', 'falls', 'town'];
const falloff = (d, near, far) => {
  const t = Math.max(0, Math.min(1, (d - near) / (far - near)));
  return 1 - t * t * (3 - 2 * t);
};

// The marks are in metres on the expanded road. Side is positive right.
// Convert once so reversing, leaving the road, and looking across a bend
// give the same sound as approaching that spot for the first time.
export function sources(info) {
  if (!info?.road?.length) return { town: [], falls: [], grove: [], pines: [] };
  const road = makeLine(info.road, []);
  const at = (s, side, radius, strength = 1) => ({ ...road.at(s, side), radius, strength });
  return {
    // Frontages, including the warm windows on Porvoo's riverfront.
    town: [
      at(47, -6, 40, .62), at(143, 6, 38), at(186, -6, 36, .75),
      at(475, 6, 30, .55), at(746, -6, 35), at(811, 6, 37, .84),
      at(1261, -5, 27, .53), at(1856, -6, 38), at(1919, 7, 32, .76),
      at(2333, 6, 35, .55), at(2806, -7, 47, .58), at(3230, 6, 39), at(3316, -6, 37, .75),
    ],
    // The three tiers of the spring in countryside/outcrops.js.
    falls: [at(1618.3, -9, 66)],
    // The same wind moves through spruce on either side of the snow
    // line and the higher stands on the climb to the observatory.
    pines: [
      at(981, -10, 57, .83), at(1032, 10, 59, .93),
      at(1090, -9, 54, .75), at(1151, 10, 51),
      at(1391, -9, 115, .55), at(2560, -10, 136, .36),
      at(2920, 9, 123, .47), at(3100, -8, 122, .44),
      at(3408, 11, 123, .35), at(3573, -12, 149, .5), at(3720, -10, 118, .54),
    ],
    grove: [
      at(216, -8, 47, .45), at(351, -9, 81, .68), at(424, 9, 66),
      at(624, -11, 78), at(687, 10, 58, .65), at(882, 9, 66),
      at(1484, -14, 105, .52), at(1685, 12, 98, .76),
      at(2023, -10, 113, .78), at(2143, 10, 95, .58),
      at(2514, -12, 90, .45), at(3580, 13, 118, .44), at(3820, -10, 96, .4),
    ],
  };
}

// Nearby sources share one loop. Weight their direction rather than
// switching pan abruptly at the midpoint between two shop windows.
function neighborhood(points, ear) {
  let level = 0, sum = 0, side = 0;
  const right = Math.cos(ear.yaw), ahead = Math.sin(ear.yaw);
  for (const p of points) {
    const x = p.x - ear.x, z = p.z - ear.z, y = (p.y - ear.y) * 2;
    const d = Math.sqrt(x * x + z * z + y * y);
    if (d >= p.radius) continue;
    const weight = p.strength * falloff(d, 9, p.radius);
    level = Math.max(level, weight);
    side += weight * (x * right - z * ahead) / Math.max(9, d);
    sum += weight;
  }
  return [level, sum ? side / sum : 0];
}

export function levels(points, ear, { coast, seaSide, winter, night, sheltered, far, afloat, storm, wake = 0 }) {
  const [flow, bank] = neighborhood(points.falls, ear);
  const [people, street] = neighborhood(points.town, ear);
  const [trees, leaves] = neighborhood(points.grove, ear);
  const [pines, ridge] = neighborhood(points.pines, ear);
  const rain = storm?.rain ?? 0;
  const sea = Math.max(afloat, falloff(coast, 5, 32)) * (1 - winter);
  const open = (1 - .6 * far) * (1 - .65 * rain);
  const inland = (1 - afloat) * open;
  // A little still air carries through the snowy streets. Only the wind
  // in the trees has a bearing, and it recedes as the roofs close in.
  const snow = .54 * winter;
  const needles = pines * (1 - snow);
  // Pair each gain with its position in the stereo field. Weather surrounds
  // the listener. The falls and the nearest windows have distinct bearings.
  const mix = {
    // The ferry crosses open water beyond the surf. Reuse the same fader
    // for a much softer wash centred on the boat in that shot alone.
    shore: [Math.max(.22 * sea * open, .068 * wake), wake ? 0 : .54 * seaSide],
    grove: [.365 * trees * inland * (1 - .55 * sea) * (1 - .62 * flow) * (1 - winter) * (1 - .96 * night) * (1 - .75 * people), .38 * leaves],
    snow: [.34 * (snow + needles) * inland * sheltered * (1 - .32 * people), .23 * ridge * needles],
    rain: [.32 * rain * (1 - .64 * far), 0],
    falls: [.465 * flow * inland, .66 * bank],
    town: [.27 * people * inland, .55 * street],
  };
  const power = Math.hypot(...beds.map(name => mix[name][0]));
  if (power > .52) for (const name of beds) mix[name][0] *= .52 / power;
  return mix;
}

// A few MP3 decoders leave encoder padding at one or both ends. Trim into
// the mastered overlap and crossfade there, keeping the loop sample-exact.
export function join(context, raw) {
  const pad = Math.round(raw.sampleRate * .075);
  const n = Math.round(raw.sampleRate * .28);
  const length = raw.length - 2 * pad - n;
  const clip = context.createBuffer(1, length, raw.sampleRate);
  const out = clip.getChannelData(0), input = raw.getChannelData(0);
  out.set(input.subarray(pad, pad + length));
  for (let i = 0; i < n; i++) {
    const a = Math.PI * .5 * i / (n - 1);
    out[i] = Math.cos(a) * input[pad + length + i] + Math.sin(a) * out[i];
  }
  return clip;
}

export class Ambience {
  constructor(desk) {
    this.desk = desk;
    this.pending = new Map();
    this.clips = new Map();
    this.retry = new Map();
    this.abort = new AbortController();
    this.loops = {};
    this.filters = {};
    for (const name of beds) {
      // High frequencies fall away first at a distance. Keep diffuse
      // weather broad while nearby windows and splashes come into focus.
      const local = name !== 'rain' && name !== 'snow';
      let out = desk.ambience;
      if (local) {
        // The spring is down in a ravine. Keep the splash behind the
        // bank, even beside the falls. Web Audio takes lowpass Q in dB.
        const filter = desk.filter({ type: 'lowpass', frequency: 1300, Q: name === 'falls' ? -3 : .5 });
        filter.connect(out);
        this.filters[name] = out = filter;
      }
      this.loops[name] = new Loop(desk, name, out, { shelf: this, ease: name === 'rain' ? .32 : .49 });
    }
  }

  // Loop requests a recording only while the listener is in range. A failed
  // request leaves the quieter procedural wind, sea and weather in place.
  get(name) {
    if (this.clips.has(name)) return this.clips.get(name);
    if (!this.pending.has(name) && !this.abort.signal.aborted && !(this.retry.get(name) > this.desk.now)) {
      this.pending.set(name, this.load(name));
    }
  }

  async load(name) {
    const { context } = this.desk, { signal } = this.abort;
    try {
      const response = await fetch('/audio/' + name + '.mp3', { signal });
      if (!response.ok) throw new Error('Missing ambience ' + name);
      const raw = await context.decodeAudioData(await response.arrayBuffer());
      if (!signal.aborted) this.clips.set(name, { buffer: join(context, raw) });
    } catch {
      this.retry.set(name, this.desk.now + 30);
    } finally {
      this.pending.delete(name);
    }
  }

  forget(name) { if (this.desk.light) this.clips.delete(name); }

  listen(ear, weather) {
    // The opening camera crosses several districts in seconds. Wait
    // until it lands before loading or playing close-up recordings.
    if (weather.airborne) {
      for (const name of beds) this.loops[name].set(0);
      return;
    }
    const mix = levels(this.points, ear, weather);
    for (const name of beds) {
      const [volume, pan] = mix[name];
      const filter = this.filters[name];
      if (filter && volume) {
        const reach = name === 'falls' ? 1800 : 12600;
        this.desk.ease(filter.frequency, 1000 + reach * volume, .36);
      }
      this.loops[name].set(volume, 1, pan);
    }
    // Fetch during the build-up of the storm, before the first drops.
    if (weather.storm) this.get('rain');
  }

  dispose() {
    this.abort.abort();
    for (const loop of Object.values(this.loops)) loop.stop();
    for (const filter of Object.values(this.filters)) filter.disconnect();
    this.clips.clear();
  }
}
