// Performs the score, a little ahead of time. Which voices may play depends on the places the car has reached, how loud they are on where it is.
import { CHORDS, FORM, PHRASES, SCENES, SONG, TEMPO, VOICES, line, pitch } from './score.js';
import { dice, hertz, mix } from './tools.js';

const STEP = 15 / TEMPO, BEAT = STEP * 4;              // a step is a sixteenth
const AHEAD = .8;                                      // seconds between writing a beat down and hearing it. Longer than any hiccup of the page
const SINGERS = ['glass', 'strings', 'kantele', 'mallet', 'toy', 'piano'];     // who can take over the tune, newest first
const SOUND = { bells: 'bell', drops: 'drop' };        // where a voice and its recording have different names

const lines = Object.fromEntries(Object.entries(SONG).map(([part, song]) => [part, read(song)]));
/** Turns every text in the song into notes, once. */
function read(song) {
  return Object.fromEntries(Object.entries(song).map(([key, value]) => [key,
    key === 'figures' || typeof value === 'number' ? value : typeof value === 'object' ? read(value) : key === 'chords' ? value.split('|').map(bar => bar.trim().split(/\s+/).map(chord)) : line(value)]));
}
function chord(name) {
  const [bass, hand, top] = CHORDS[name];
  return { name, bass: pitch(bass), hand: hand.split(' ').map(pitch), top: top.split(' ').map(note => pitch(note + '6')).sort((a, b) => a - b) };
}
const ANYWHERE = chord('D').top;                       // five notes that fit on every chord

/** The notes of the hand, going on upward octave by octave. */
const reach = ({ hand }, digit) => { const i = parseInt(digit, 16); return hand[i % hand.length] + 12 * Math.floor(i / hand.length); };
/** There is one recording for every three neighboring notes. The ones in between are played a little faster or slower. */
const recorded = note => Math.round((note - 2) / 3) * 3 + 2;

/** All recordings a voice needs. */
export function recordings(name) {
  const { kit, range } = VOICES[name], sound = SOUND[name] ?? name, names = [];
  if (kit) return Object.values(kit).flatMap(one => [0, 1, 2].map(i => `${one}:${i}`));
  if (name === 'bells') return ['bell:59', 'bell:64', 'bell:66'];
  for (let note = recorded(range[0]); note <= range[1] + 1; note += 3) names.push(`${sound}:${note}`);
  return names;
}

export class Music {
  places = new Set(['start']);
  channels = {};
  roll = dice(11);
  part = 0;                                            // which part of the form, or -1 for the lift
  beat = 0;                                            // the next beat of that part to write down
  round = 0;
  guest = 0;                                           // until when a new voice introduces itself
  hear = null;                                         // somebody who wants to know every beat before it is played: { at, chord, climb }
  star = null;                                         // the new voice, which then has the tune until the part is over

  /**
   * The car has reached a place: its voice joins. Takes one id or a list, and does nothing for a place it knows already.
   * Only the last one introduces itself, so a jump on the map does not play ten phrases at once.
   * Returns the seconds until the fullest moment if the summit was reached, otherwise 0.
   */
  reach(ids) {
    let top = 0;
    for (const id of [ids].flat()) {
      if (this.places.has(id)) continue;
      this.places.add(id);
      if (PHRASES[id]) this.greeting = id;
      if (id === 'top') { this.greeting = this.star = null; top = this.lift(); }
    }
    this.gather();
    return top;
  }

  /** Two bars that climb, or only the second one, and then the tune with everybody who is there. Returns the seconds until that moment, so that the picture can meet it. */
  lift(bars = 2) {
    if (!this.desk) return 0;
    if (this.part >= 0) { this.part = -1; this.beat = 8 - 4 * bars; }
    return this.next + (8 - this.beat) * BEAT - this.desk.now;
  }

  /** Sound was switched on: begin with the next breath. */
  attach(desk) {
    this.desk = desk;
    this.next = desk.now + .35;
    this.gather();
  }

  /** Asks for the recordings of everybody who plays now or soon, in the order they come in. */
  gather() {
    if (!this.desk) return;
    const order = ['start', ...Object.keys(PHRASES), 'top'], last = Math.max(...[...this.places].map(id => order.indexOf(id)));
    for (const [name, { from }] of Object.entries(VOICES)) if (this.places.has(from) || order.indexOf(from) <= last + 2) this.desk.shelf.ask(...recordings(name));
  }

  /** The next sixteenth, for sounds that want to be in time. */
  get soon() { const { now } = this.desk; return this.next - Math.floor((this.next - now - .02) / STEP) * STEP; }

  /** Call in every frame. meters: where along the road. energy: 0 standing still, 1 driving. night: 0 to 1. */
  tick(meters, energy, night) {
    const { desk } = this;
    if (!desk) return;
    if (this.next < desk.now) {                                             // the page was busy or asleep: go on with a beat that is still ahead
      const missed = Math.ceil((desk.now + .1 - this.next) / BEAT);
      this.next += missed * BEAT;
      this.beat += missed;
      this.notes = null;
    }
    if (this.greeting) this.greet();
    while (this.next < desk.now + AHEAD) {
      if (this.guest && this.next > this.guest && this.beat % 4 === 0) {    // the newcomer has said hello
        this.guest = 0;
        if (this.part === 0) { this.part = 1; this.beat = 0; }              // nobody wants to wait for the end of the clearing now
      }
      while (this.beat >= 4 * this.song.tune.length) this.turn();
      if (this.beat % 8 === 0 || !this.scene) this.scene = SCENES.find(({ until }) => meters < until);
      if (this.beat % 4 === 0 || !this.notes) this.compose(this.beat >> 2);
      this.balance(energy, night);
      const from = this.beat % 4 * 4;
      for (const note of this.notes) if (note.step >= from && note.step < from + 4) this.perform(note, this.next + (note.step - from) * STEP);
      this.hear?.({ at: this.next, chord: this.chord(from), climb: this.part < 0 ? this.beat / 8 : undefined });
      this.next += BEAT;
      this.beat++;
    }
  }

  get song() { return lines[this.part < 0 ? 'L' : FORM[this.part][0]]; }
  /** The harmony of this part, in the colors of the place. */
  get harmony() { return this.song[this.scene.chords.split(' ')[this.part]] ?? this.song.deep; }
  chord(step, bar = this.beat >> 2) { const chords = this.harmony.chords[bar]; return chords[Math.floor(step / 16 * chords.length)]; }
  /** On to the next part. After the lift comes the last one, the fullest. */
  turn() {
    this.star = null;
    this.beat -= 4 * this.song.tune.length;
    this.part = this.part < 0 ? FORM.length - 1 : this.part + 1;
    if (this.part === FORM.length) { this.part = 0; this.round++; }
  }

  /** Who has the tune in a part: [voice, octaves above what is written]. Whoever is not here yet is replaced by the newest voice. */
  singers(part) {
    const names = part < 0 ? 'strings' : part === this.part && this.star || this.scene.tune[part];
    return names.split(' ').filter(Boolean).map(name => {
      const high = name.endsWith('+'), wanted = high ? name.slice(0, -1) : name, who = this.here(wanted) ? wanted : SINGERS.find(one => this.here(one));
      return [who, (VOICES[who].lift ?? 0) + (high && who === wanted ? 1 : 0)];
    });
  }
  here(name) { return this.places.has(VOICES[name].from); }

  /** Writes down one bar for everybody who is here. */
  compose(bar) {
    const { part, round, scene, song, harmony } = this, singers = new Map(this.singers(part)), climb = part < 0, arc = climb ? mix(.6, 1, bar) : FORM[part][1] * (.94 + .12 * Math.sin(Math.PI * (bar % 4 + .5) / 4));
    this.notes = [];
    const add = (voice, step, note, long, loud) => this.notes.push({ voice, step, note, long, loud: loud * arc * (climb ? 1 + .25 * step / 16 : 1) });
    const sing = (name, notes, octaves, loud) => { for (const { at, note, long } of notes) add(name, at * 2, note + 12 * octaves, long * 2, loud); };

    for (const [name, voice] of Object.entries(VOICES)) {
      const share = this.here(name) ? scene.mix[name] ?? 0 : 0, sings = singers.has(name);
      if (!share) continue;
      if (voice.line && !(sings && voice.hold)) sing(name, harmony[voice.line][bar], 0, 1);
      if (voice.chord) harmony.chords[bar].forEach(({ hand }, i, all) => { for (const note of hand) add(name, i * 16 / all.length, note, 16 / all.length, 1); });
      if (sings && voice.lift === 0) continue;                              // the tune is down where the figure would be
      const pages = voice.few && share < .75 ? voice.few : voice.figure, own = song.figures?.[name]?.[bar], figure = own ?? voice.walk ?? pages?.[(bar + round) % pages.length];
      if (!figure || (!own && voice.bars?.[bar] === '.')) continue;
      const walked = voice.walk && !own ? (bar + 8 * (part + FORM.length * round)) * 16 : 0;
      for (let step = 0; step < 16; step++) {
        const sign = figure[(walked + step) % figure.length], now = this.chord(step, bar);
        if (sign === '.') continue;
        const loud = (step % 8 === 0 ? 1 : step % 4 === 0 ? .86 : step % 2 === 0 ? .74 : .62) * (sings ? .55 : 1);
        if (voice.kit) add(name, step, voice.kit[sign], 0, loud);
        else if (voice.top) add(name, step, now.top[sign % now.top.length], 0, loud);
        else if (sign === 'L') add(name, step, now.bass, 0, loud * .8);
        else if (sign === 'C') [now.bass, ...now.hand].forEach((note, i) => add(name, step + i * .11, note, 0, loud * .6));
        else add(name, step, reach(now, sign), 0, loud * .7);
      }
    }

    const tune = song.again && (round + part) % 2 ? song.again : song.tune, [answer] = scene.answer.split(' ').filter(name => name && this.here(name) && !singers.has(name));
    const free = this.next >= this.guest;                                   // nobody talks over the newcomer
    if (free) for (const [name, octaves] of singers) sing(name, tune[bar], octaves, 1.15);
    if (free && answer) sing(answer, song.answer[bar], VOICES[answer].lift ?? 0, .8);
    if (bar === song.tune.length - 1 && !climb) {                           // the first notes of the next part come before its first bar
      const next = (part + 1) % FORM.length, pickup = lines[FORM[next][0]].pickup[0].map(note => ({ ...note, at: note.at + 6 }));
      for (const [name, octaves] of this.singers(next)) sing(name, pickup, octaves, 1.05);
    }
  }

  /** Who is how loud, here on the road and at this point of the piece. */
  balance(energy, night) {
    for (const [name, voice] of Object.entries(VOICES)) {
      let share = this.here(name) ? this.scene.mix[name] ?? 0 : 0;
      if (voice.drives) share *= mix(.3, 1, energy) * mix(1, .75, night);
      if (voice.figure && !voice.few) share *= this.song.calm ?? 1;
      if (this.next > this.guest) this.level(name, share, 1.1);
      if (voice.sweep) this.sweep(name, voice.sweep);
    }
  }

  /** The newest voice introduces itself on the next beat, whatever the others are doing. */
  greet() {
    const { desk } = this, phrase = PHRASES[this.greeting], at = this.next - Math.floor((this.next - desk.now - .05) / BEAT) * BEAT;
    if (Object.keys(phrase).some(name => recordings(name).some(one => !desk.shelf.get(one)))) return;          // still being worked out: try again in the next frame
    this.star = SINGERS.find(name => name in phrase && VOICES[name].from === this.greeting) ?? null;
    this.greeting = null;
    for (const [name, text] of Object.entries(phrase)) {
      const { kit, top } = VOICES[name];
      this.level(name, 1, .03);
      if (kit || top) [...text].forEach((sign, step) => { if (sign !== '.') this.perform({ voice: name, note: kit ? kit[sign] : ANYWHERE[sign], loud: 1 }, at + step * STEP); });
      else for (const { at: eighth, note, long } of line(text)[0]) this.perform({ voice: name, note, long: long * 2, loud: 1.1 }, at + eighth * 2 * STEP);
    }
    this.guest = at + 5 * BEAT;
  }

  /** One note by one player, never quite the same twice. */
  perform({ voice: name, note, long = 0, loud }, time) {
    const { desk, roll } = this, { loose, hold } = VOICES[name], volume = loud * mix(.86, 1.08, roll()), when = time + (roll() - .5) * 2 * loose, options = { when, volume, to: this.channel(name).in };
    this.log?.({ voice: name, note, long, volume, at: when });
    if (typeof note === 'string') {
      desk.play(`${note}:${Math.floor(roll() * 3)}`, options);
      if (note === 'heart') desk.play('beat:0', { ...options, when: when + STEP * 1.5, volume: volume * .6 });
      return;
    }
    const from = name === 'bells' ? note : recorded(note);
    if (hold) Object.assign(options, { rise: hold[0], fall: hold[1], seconds: long * STEP });
    desk.play(`${SOUND[name] ?? name}:${from}`, { ...options, pitch: hertz(note) / hertz(from) });
  }

  /** Every voice has its own volume, its place from left to right, and its share of the hall. */
  channel(name) { return this.channels[name] ??= this.open(name); }
  open(name) {
    const { desk } = this, { pan, room, sweep } = VOICES[name], voice = new GainNode(desk.context, { gain: 0 }), place = new StereoPannerNode(desk.context, { pan });
    const filter = sweep && new BiquadFilterNode(desk.context, { type: 'lowpass', frequency: sweep[0], Q: .8 });
    if (filter) voice.connect(filter).connect(place); else voice.connect(place);
    place.connect(desk.music);
    place.connect(desk.to(desk.hall, room));
    return { in: voice, share: 0, filter };
  }
  /** share: 0 to 1 of the loudness a voice has at home. */
  level(name, share, seconds) {
    if (!share && !this.channels[name]) return;
    const channel = this.channel(name);
    if (Math.abs(channel.share - share) < .01) return;
    channel.share = share;
    this.desk.ease(channel.in.gain, share * VOICES[name].level, seconds);
  }
  sweep(name, [low, high]) {
    const filter = this.channels[name]?.filter;
    if (filter) this.desk.ease(filter.frequency, this.part < 0 ? high * 1.5 : low * (high / low) ** (.5 - .5 * Math.cos((this.round * 160 + this.part * 32 + this.beat) * Math.PI / 20)), .4);
  }
}
