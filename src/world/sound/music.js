// Performs the score, one beat ahead of time. Which voices are allowed to play depends on the places reached, how loud they are on where the car is.
import { CHORDS, FORM, PHRASES, SCENES, SONG, TEMPO, VOICES, line, pitch } from './score.js';
import { dice, hertz, mix } from './tools.js';

const STEP = 15 / TEMPO, BEAT = STEP * 4, BARS = 8;    // a step is a sixteenth
const AHEAD = .7;                                      // seconds a beat is written down before it is heard. Longer than any hiccup of the page
const SINGERS = ['glass', 'strings', 'kantele', 'mallet', 'toy', 'piano'];     // who can take over the tune, newest first

const lines = Object.fromEntries(Object.entries(SONG).map(([part, song]) => [part, read(song)]));
/** Turns every text in the song into notes once. */
function read(song) {
  return Object.fromEntries(Object.entries(song).map(([key, value]) => [key,
    typeof value === 'object' ? read(value) : key === 'chords' ? value.split('|').map(bar => bar.trim().split(/\s+/).map(chord)) : line(value)]));
}
function chord(name) {
  const [bass, hand, top] = CHORDS[name];
  return { name, bass: pitch(bass), hand: hand.split(' ').map(pitch), top: top.split(' ').map(note => pitch(note + '6')).sort((a, b) => a - b) };
}
/** The notes of the hand, going on upward octave by octave. */
const reach = ({ hand }, digit) => { const i = parseInt(digit, 16); return hand[i % hand.length] + 12 * Math.floor(i / hand.length); };

/** There is one recording for every three neighboring notes; the ones in between are played a little faster or slower. */
export const recorded = note => Math.round((note - 2) / 3) * 3 + 2;

export class Music {
  constructor() {
    this.places = new Set(['start']);
    this.roll = dice(11);
    this.channels = {};
    this.part = this.bar = this.beat = this.round = 0;
    this.energy = 1;
  }

  /**
   * The car reached a place: its voice joins. Takes one id or a list, and may be called again for the same place.
   * Only the last one introduces itself, so a jump on the map does not play ten phrases at once.
   */
  reach(ids) {
    for (const id of [ids].flat()) {
      if (this.places.has(id)) continue;
      this.places.add(id);
      if (PHRASES[id]) this.greeting = id;
    }
    this.gather();
  }

  /** Sound was switched on: start with the next breath. */
  attach(desk) {
    this.desk = desk;
    this.next = desk.now + .35;
    this.gather();
  }

  /** Ask for the recordings of everybody who may play soon, in the order they come in. */
  gather() {
    if (!this.desk) return;
    const order = ['start', ...Object.keys(PHRASES)], last = Math.max(...[...this.places].map(id => order.indexOf(id)));
    for (const [name, voice] of Object.entries(VOICES)) if (this.places.has(voice.from) || order.indexOf(voice.from) <= last + 2) this.desk.shelf.ask(...recordings(name));
  }

  /** Call often. meters: where along the road. energy: 0 standing still, 1 driving. */
  tick(meters, energy, night) {
    const { desk } = this;
    if (!desk) return;
    this.energy = energy;
    if (this.next < desk.now) {                                             // the page was asleep: go on with the next beat that is still ahead
      const missed = Math.ceil((desk.now + .1 - this.next) / BEAT);
      this.next += missed * BEAT;
      for (let i = 0; i < missed; i++) this.forward();
      this.notes = null;
    }
    if (this.greeting) this.greet();
    while (this.next < desk.now + AHEAD) {
      if (this.beat === 0 || !this.notes) this.compose(meters, night);
      for (const note of this.notes) if (Math.floor(note.step / 4) === this.beat) this.perform(note, this.next + (note.step - this.beat * 4) * STEP);
      this.next += BEAT;
      this.forward();
    }
  }
  forward() {
    if (++this.beat < 4) return;
    this.beat = 0;
    if (++this.bar < BARS) return;
    this.bar = 0;
    if (++this.part < FORM.length) return;
    this.part = 0;
    this.round++;
  }

  /** Writes down one bar for everybody who is here. */
  compose(meters, night) {
    const { bar, round, part } = this, scene = SCENES.find(({ until }) => meters < until), song = lines[FORM[part]], harmony = song[scene.chords.split(' ')[part]], chords = harmony.chords[bar];
    const at = step => chords[Math.floor(step / 16 * chords.length)], here = name => this.places.has(VOICES[name].from);
    const stand = names => (names ?? '').split(' ').filter(Boolean).map(name => here(name) ? name : SINGERS.find(here));                // whoever is not here yet is replaced
    const singers = new Set(stand(scene.tune[part])), [answer] = stand(scene.answer).filter(name => !singers.has(name));
    this.notes = [];
    const add = (voice, step, note, long, loud) => this.notes.push({ voice, step, note, long, loud });
    const sing = (name, notes, loud) => { for (const { at: eighth, note, long } of notes) add(name, eighth * 2, note + 12 * (VOICES[name].lift ?? 0), long * 2, loud); };

    for (const [name, voice] of Object.entries(VOICES)) {
      const share = here(name) ? scene.mix[name] ?? 0 : 0, sings = singers.has(name);
      this.level(name, share * (voice.drives ? mix(.3, 1, this.energy) * (1 - .25 * night) : 1), 1.1);
      if (!share) continue;
      if (voice.line && !(sings && voice.hold)) for (const { at: eighth, note, long } of harmony[voice.line][bar]) add(name, eighth * 2, note, long * 2, 1);
      if (voice.chord) chords.forEach((now, i) => { for (const note of now.hand) add(name, i * 16 / chords.length, note, 16 / chords.length, 1); });
      if (sings && voice.lift === 0) continue;                              // one hand is enough for the tune down there
      const pages = voice.few && share < .75 ? voice.few : voice.figure, figure = voice.walk ?? pages?.[(bar + round) % pages.length];
      if (!figure) continue;
      for (let step = 0; step < 16; step++) {
        const sign = figure[voice.walk ? (step + 16 * (bar + BARS * (part + FORM.length * round))) % figure.length : step];
        if (sign === '.') continue;
        const loud = (step % 8 === 0 ? 1 : step % 4 === 0 ? .86 : step % 2 === 0 ? .74 : .62) * (sings ? .55 : 1), now = at(step);
        if (voice.kit) add(name, step, voice.kit[sign], 0, loud);
        else if (voice.on) add(name, step, pitch(voice.on), 0, loud);
        else if (voice.top) add(name, step, now.top[sign % now.top.length], 0, loud);
        else if (sign === 'L') add(name, step, now.bass, 0, loud * .8);
        else if (sign === 'C') [now.bass, ...now.hand].forEach((note, i) => add(name, step + i * .11, note, 0, loud * .6));
        else add(name, step, reach(now, sign), 0, loud * .7);
      }
    }

    for (const name of singers) sing(name, ((round + part) % 2 ? song.tune : song.again ?? song.tune)[bar], 1.15);
    if (answer) sing(answer, song.answer[bar], .8);
    if (bar === BARS - 1) {                                                 // the first notes of the next part come before its first bar
      const next = (part + 1) % FORM.length, pickup = lines[FORM[next]].pickup[0];
      for (const name of stand(scene.tune[next])) sing(name, pickup.map(note => ({ ...note, at: note.at + 6 })), 1.05);
    }
  }

  /** The newest voice introduces itself on the next beat, whatever the others are doing. */
  greet() {
    const { desk } = this, start = desk.now + .08, beats = Math.ceil((this.next - start) / BEAT - 1), at = this.next - Math.max(beats, 0) * BEAT;
    const phrase = PHRASES[this.greeting];
    if (Object.keys(phrase).some(name => recordings(name).some(one => !desk.shelf.made.has(one)))) return;     // not worked out yet: try again in a moment
    this.greeting = null;
    for (const [name, text] of Object.entries(phrase)) {
      const voice = VOICES[name];
      this.level(name, 1, .03);
      if (voice.kit) [...text].forEach((sign, step) => { if (sign !== '.') this.perform({ voice: name, note: voice.kit[sign], long: 0, loud: 1, step }, at + step * STEP); });
      else if (voice.top) [...text].forEach((sign, step) => { if (sign !== '.') this.perform({ voice: name, note: ANYWHERE[sign], long: 0, loud: 1, step }, at + step * STEP); });
      else for (const { at: t, note, long } of line(text)[0]) this.perform({ voice: name, note, long: long * 2, loud: 1.1, step: t * 2 }, at + t * 2 * STEP);
    }
  }

  /** One note by one player, never quite the same twice. */
  perform({ voice: name, note, long, loud, step }, time) {
    const voice = VOICES[name], { desk, roll } = this, volume = loud * mix(.86, 1.08, roll()), at = time + (roll() - .5) * 2 * voice.loose;
    const options = { at, volume, to: this.channel(name).in };
    this.log?.({ voice: name, note, long, volume, at, step });
    if (typeof note === 'string') {
      desk.play(`${note}:${Math.floor(roll() * 3)}`, options);
      if (note === 'heart') desk.play(`beat:0`, { ...options, at: at + STEP * 1.5, volume: volume * .6 });
      return;
    }
    const from = name === 'bells' ? note : recorded(note);
    if (voice.hold) Object.assign(options, { rise: voice.hold[0], fall: voice.hold[1], seconds: long * STEP });
    desk.play(`${SOUND[name] ?? name}:${from}`, { ...options, pitch: hertz(note) / hertz(from) });
  }

  channel(name) {
    return this.channels[name] ??= (() => {
      const { desk } = this, { pan, room } = VOICES[name], voice = desk.to(desk.music, 0), place = new StereoPannerNode(desk.context, { pan });
      voice.disconnect();
      voice.connect(place).connect(desk.music);
      place.connect(desk.to(desk.hall, room));
      return { in: voice, share: 0 };
    })();
  }
  /** share: 0..1 of the voice's own loudness. */
  level(name, share, seconds) {
    if (!share && !this.channels[name]) return;
    const channel = this.channel(name);
    if (Math.abs(channel.share - share) < .01) return;
    channel.share = share;
    this.desk.ease(channel.in.gain, share * VOICES[name].level, seconds);
  }
}

const SOUND = { bells: 'bell', drops: 'drop' };        // where the voice and its recording have different names
const ANYWHERE = chord('D').top;                       // five notes that fit on every chord

/** All recordings a voice needs. */
export function recordings(name) {
  const { kit, range } = VOICES[name], sound = SOUND[name] ?? name;
  if (kit) return Object.values(kit).flatMap(one => [0, 1, 2].map(i => `${one}:${i}`));
  if (name === 'bells') return ['bell:59', 'bell:64', 'bell:66'];
  const names = [];
  for (let note = recorded(range[0]); note <= range[1] + 1; note += 3) names.push(`${sound}:${note}`);
  return names;
}
