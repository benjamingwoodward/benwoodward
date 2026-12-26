// The players on their stage: every voice has its own volume, its place from left to right, and its share of the hall.
import { dice, hertz, mix } from './numbers.js';
import { STEP } from './song.js';
import { VOICES } from './voices.js';

const SOUND = { bells: 'bell', drops: 'drop' };        // where a voice and its recording have different names
const BELLS = [59, 64, 66];                            // bells are too peculiar to be played faster or slower
/** All others share one recording between three neighboring notes, or between five on a weak device. */
const shared = light => light ? 5 : 3;
/** The recording that a note is played from. */
export const recorded = (note, light) => Math.round((note - 2) / shared(light)) * shared(light) + 2;

/** All recordings a voice needs. */
export function recordings(name, light) {
  const { kit, range } = VOICES[name], sound = SOUND[name] ?? name;
  if (kit) return Object.values(kit).flatMap(one => [0, 1, 2].map(i => `${one}:${i}`));
  if (name === 'bells') return BELLS.map(note => `bell:${note}`);
  const names = [];
  for (let note = recorded(range[0], light); note <= recorded(range[1], light); note += shared(light)) names.push(`${sound}:${note}`);
  return names;
}

export class Ensemble {
  channels = {};
  hushed = false;
  roll = dice(11);
  constructor(desk) {
    this.desk = desk;
    this.near = desk.to(desk.music);                   // everybody together, once as they are heard from the stage
    this.hall = desk.hall && desk.to(desk.hall);       // and once from the hall
  }

  /** yes: they play on, but nobody hears them any more, not even from the hall. soft: how gently that begins, in seconds. no: a second later they are back. */
  hush(yes, soft = .02) {
    if (yes === this.hushed) return;
    this.hushed = yes;
    for (const all of [this.near, this.hall]) if (all) this.desk.ease(all.gain, yes ? 0 : 1, yes ? soft : .25);
    if (yes) this.desk.empty?.();
  }

  /** One note by one player, never quite the same twice. note: a number, or a letter's worth of a kit. long: in steps. at: the time of the audio clock. */
  perform({ voice, note, long = 0, loud, at }) {
    const { desk, roll } = this, { loose, hold } = VOICES[voice], volume = loud * mix(.86, 1.08, roll()), when = at + (roll() - .5) * 2 * loose;
    const options = { when, volume, to: this.channel(voice).in };
    if (typeof note === 'string') {
      desk.play(`${note}:${Math.floor(roll() * 3)}`, options);
      if (note === 'heart') desk.play('beat:0', { ...options, when: when + STEP * 1.5, volume: volume * .6 });                       // ba-dum
      return;
    }
    const from = voice === 'bells' ? note : recorded(note, desk.light);
    if (hold) Object.assign(options, { rise: hold[0], fall: hold[1], seconds: long * STEP });
    desk.play(`${SOUND[voice] ?? voice}:${from}`, { ...options, pitch: hertz(note) / hertz(from) });
  }

  channel(voice) { return this.channels[voice] ??= this.open(voice); }
  open(voice) {
    const { desk } = this, { context } = desk, { pan, room, sweep } = VOICES[voice], volume = new GainNode(context, { gain: 0 }), place = new StereoPannerNode(context, { pan });
    const filter = sweep && desk.filter({ type: 'lowpass', frequency: sweep[0], Q: .8 });
    if (filter) volume.connect(filter).connect(place); else volume.connect(place);
    place.connect(this.near);
    desk.echo(place, room, this.hall);
    return { in: volume, share: 0, filter };
  }

  /** share: 0 to 1 of the loudness a voice has at home. */
  level(voice, share, seconds) {
    if (!share && !this.channels[voice]) return;
    const channel = this.channel(voice);
    if (Math.abs(channel.share - share) < .01) return;
    channel.share = share;
    this.desk.ease(channel.in.gain, share * VOICES[voice].level, seconds);
  }
  /** Opens or closes the filter of a voice that has one. open: 0 to 1, or a little more. */
  sweep(voice, open) {
    const filter = this.channels[voice]?.filter, [low, high] = VOICES[voice].sweep;
    if (filter) this.desk.ease(filter.frequency, low * (high / low) ** open, .4);
  }
}
