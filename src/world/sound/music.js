// Conducts the song, a little ahead of time. Which voices may play depends on the places the car has reached, how loud they are on where it is.
import { Ensemble, recordings } from './ensemble.js';
import { mix } from './numbers.js';
import { ANYWHERE, BEAT, FORM, PARTS, STEP, WAVE, line } from './song.js';
import { PHRASES, SCENES, VOICES } from './voices.js';

const AHEAD = .8;                                      // seconds between writing a beat down and hearing it. Longer than any hiccup of the page
const PATIENT = 3;                                     // seconds that it waits for the piano, before it begins without some of the notes
const FEW = 4, SOON = .3;                              // so many notes go to the players in one frame, and all that are heard within so many seconds. Forty at once would hold up the picture
const SINGERS = ['glass', 'strings', 'kantele', 'mallet', 'toy', 'piano'];     // who can take over the tune, newest first
const SUMMIT = SCENES[SCENES.length - 1];
const ACCENTS = [1, .62, .74, .62, .86, .62, .74, .62];                        // how loud each sixteenth of half a bar is

export class Music {
  places = new Set(['start']);
  part = 0;                                            // which part of the form, or -1 for the lift
  beat = 0;                                            // the next beat of that part to write down
  round = 0;
  guest = 0;                                           // until when a new voice introduces itself
  star = null;                                         // the new voice, which then has the tune until the part is over
  feast = false;                                       // the lift and the tune after it: everybody plays, even if the car stands still
  hear = null;                                         // somebody who wants to know every beat before it is played: { at, chord, climb }
  sheet = [];                                          // the notes that the players do not have yet, the next one first

  // ---------------------------------------------------------------- what the story asks for

  /**
   * The car has reached a place: its voice joins. Takes one id or a list, and does nothing for a place it knows already.
   * Only the last one introduces itself, so a list of ten does not play ten phrases at once.
   * 'observatory' alone is the car that arrives at the summit. Then it returns the seconds until the paint should set off, otherwise 0.
   */
  reach(ids) {
    for (const id of [ids].flat()) {
      if (this.places.has(id)) continue;
      this.places.add(id);
      this.greeting = id in PHRASES ? id : null;
    }
    this.gather();
    return ids === 'observatory' && !this.feast ? this.lift() : 0;
  }

  /** One bar that climbs, and then the tune with everybody. Returns the seconds until the paint has to set off, to be at the horizon with the first note of the tune. */
  lift() {
    if (!this.desk) return 0;
    this.greeting = this.star = null;
    this.part = -1;
    this.beat = this.guest = 0;
    this.feast = true;
    return this.next + 4 * BEAT - WAVE - this.desk.now;
  }

  /** Sound was switched on: begin with the next breath. */
  attach(desk) {
    this.desk = desk;
    this.band = new Ensemble(desk);
    this.next = desk.now + .35;
    this.latest = desk.now + PATIENT;
    this.gather();
  }

  /** yes: the piece goes on, but nobody hears it. */
  hush(yes, soft) { this.band.hush(yes, soft); }

  /** The film of the first flight lasts about eight bars, and so does the clearing. So the tune arrives together with the car. */
  score() { Object.assign(this, { part: 0, beat: 0, notes: null, scene: null, star: null, greeting: null, guest: 0 }); }

  /** Asks for the recordings of everybody who plays now or soon, in the order they come in. */
  gather() {
    if (!this.desk) return;
    const order = ['start', ...Object.keys(PHRASES), 'observatory'], last = Math.max(...[...this.places].map(id => order.indexOf(id)));
    for (const [name, { from }] of Object.entries(VOICES)) {
      if (this.able(name) && (this.place === SUMMIT || order.indexOf(from) <= last + 2)) this.desk.shelf.ask(...recordings(name, this.desk.light));
    }
  }

  /** Seconds until the next beat, or null as long as it has not begun. */
  get wait() { const left = (this.next - this.desk.now) % BEAT; return Number.isFinite(left) ? (left + BEAT) % BEAT : null; }
  /** The next sixteenth, for sounds that want to be in time. */
  get soon() { return this.next - Math.floor((this.next - this.desk.now - .02) / STEP) * STEP; }

  // ---------------------------------------------------------------- time

  /** Call in every frame. meters: where along the road. energy: 0 standing still, 1 driving. night: 0 to 1. */
  tick(meters, energy, night) {
    const { desk } = this;
    if (!desk) return;
    if (this.latest) {
      if (desk.now < this.latest && !recordings('piano', desk.light).every(name => desk.shelf.get(name))) return;
      this.latest = 0;
      this.next = Math.max(this.next, desk.now + .1);
    }
    if (this.next < desk.now) {                                             // the page was busy or asleep: go on with a beat that is still ahead
      const missed = Math.ceil((desk.now + .1 - this.next) / BEAT);
      this.next += missed * BEAT;
      this.beat += missed;
      this.notes = null;
      this.sheet = [];
    }
    const place = SCENES.find(({ until }) => meters < until);
    if (place !== this.place) { this.place = place; this.gather(); }
    if (this.greeting && !this.band.hushed) this.greet();                   // a newcomer waits with the first word until somebody can hear it
    while (this.next < desk.now + AHEAD) {
      if (this.guest && this.next > this.guest && this.beat % 4 === 0) {    // the newcomer has said hello
        this.guest = 0;
        if (this.part === 0) { this.part = 1; this.beat = 0; }              // nobody wants to wait for the end of the clearing now
      }
      while (this.beat >= 4 * this.song.tune.length) this.turn();
      if (this.beat % 8 === 0 || !this.scene) this.scene = place;
      if (this.beat % 4 === 0 || !this.notes) this.compose(this.beat >> 2);
      this.balance(energy, night);
      const from = this.beat % 4 * 4;
      this.hand(this.notes.filter(({ step }) => step >= from && step < from + 4).map(note => ({ ...note, at: this.next + (note.step - from) * STEP })));
      this.hear?.({ at: this.next, chord: this.chord(from), climb: this.part < 0 ? this.beat / 4 : undefined });
      this.next += BEAT;
      this.beat++;
    }
    for (let i = 0; this.sheet.length && (i < FEW || this.sheet[0].at < desk.now + SOON); i++) this.band.perform(this.sheet.shift());
  }
  hand(notes) { this.sheet = [...this.sheet, ...notes].sort((a, b) => a.at - b.at); }

  /** On to the next part. After the lift comes the last one, the fullest. */
  turn() {
    this.star = null;
    this.beat -= 4 * this.song.tune.length;
    this.feast = this.part < 0;
    this.part = this.part < 0 ? FORM.length - 1 : this.part + 1;
    if (this.part === FORM.length) { this.part = 0; this.round++; }
  }

  get song() { return PARTS[this.part < 0 ? 'L' : FORM[this.part][0]]; }
  /** The harmony of this part, in the colors of the place. */
  get harmony() { return this.song[this.scene.chords.split(' ')[this.part]] ?? this.song.deep; }
  chord(step, bar = this.beat >> 2) { const chords = this.harmony.chords[bar]; return chords[Math.floor(step / 16 * chords.length)]; }

  // ---------------------------------------------------------------- one bar

  /** Writes down one bar for everybody who is here. */
  compose(bar) {
    const { part, scene, harmony } = this;
    this.notes = [];
    this.swell = part < 0 ? .5 : FORM[part][1] * (.94 + .12 * Math.sin(Math.PI * (bar % 4 + .5) / 4));                 // four bars are one breath
    this.leads = new Map(this.singers(part));
    for (const [name, voice] of Object.entries(VOICES)) {
      if (!this.here(name) || !scene.mix[name]) continue;
      const sings = this.leads.has(name);
      if (voice.line && !(sings && voice.hold)) this.sing(name, harmony[voice.line][bar], 0, 1);
      if (voice.chord) harmony.chords[bar].forEach(({ hand }, i, { length }) => { for (const note of hand) this.write(name, i * 16 / length, note, 16 / length, 1); });
      if (!(sings && voice.lift === 0)) this.accompany(name, bar);          // otherwise the tune is down where the figure would be
    }
    this.melody(bar);
  }

  write(voice, step, note, long, loud) { this.notes.push({ voice, step, note, long, loud: loud * this.swell * (this.part < 0 ? 1 + step / 16 : 1) }); }
  sing(voice, notes, octaves, loud) { for (const { at, note, long } of notes) this.write(voice, at * 2, note + 12 * octaves, long * 2, loud); }

  /** The figure a voice repeats, on the notes of the chord. */
  accompany(name, bar) {
    const { part, round, scene, song } = this, voice = VOICES[name], own = song.figures?.[name]?.[bar], pages = voice.few && scene.mix[name] < .75 ? voice.few : voice.figure;
    const figure = own ?? voice.walk ?? pages?.[(bar + round) % pages.length];
    if (!figure || (!own && voice.bars?.[bar] === '.')) return;
    const walked = voice.walk && !own ? (bar + 8 * (1 + part + FORM.length * round)) * 16 : 0;
    for (let step = 0; step < 16; step++) {
      const sign = figure[(walked + step) % figure.length], { bass, hand, top } = this.chord(step, bar), loud = ACCENTS[step % 8] * (this.leads.has(name) ? .55 : 1);
      if (sign === '.') continue;
      if (voice.kit) this.write(name, step, voice.kit[sign], 0, loud);
      else if (voice.top) this.write(name, step, top[sign % top.length], 0, loud);
      else if (sign === 'L') this.write(name, step, bass, 0, loud * .8);
      else if (sign === 'C') [bass, ...hand].forEach((note, i) => this.write(name, step + i * .11, note, 0, loud * .6));
      else {                                                                // the notes of the hand, going on upward octave by octave
        const i = parseInt(sign, 16);
        this.write(name, step, hand[i % hand.length] + 12 * Math.floor(i / hand.length), 0, loud * .7);
      }
    }
  }

  /** The tune, the answer in its rests, and the first notes of the next part, which come before its first bar. */
  melody(bar) {
    const { part, round, scene: { answer }, song, leads } = this, climb = part < 0;
    if (this.next >= this.guest) {                                          // nobody talks over the newcomer
      const tune = song.again && (round + part) % 2 ? song.again : song.tune;
      for (const [name, octaves] of leads) this.sing(name, tune[bar], octaves, VOICES[name].solo * (climb ? 1.5 : 1));
      if (answer && this.here(answer) && !leads.has(answer)) this.sing(answer, song.answer[bar], VOICES[answer].lift, .7 * VOICES[answer].solo);
    }
    if (climb || bar < song.tune.length - 1) return;
    const next = (part + 1) % FORM.length, pickup = PARTS[FORM[next][0]].pickup[0].map(note => ({ ...note, at: note.at + 6 }));
    for (const [name, octaves] of this.singers(next)) this.sing(name, pickup, octaves, .92 * VOICES[name].solo);
  }

  /** Who has the tune in a part: [voice, octaves above what is written]. Whoever is not here yet is replaced by the newest voice. */
  singers(part) {
    const names = part < 0 ? 'strings' : part === this.part && this.star || this.scene.tune[part];
    return names.split(' ').filter(Boolean).map(name => {
      const high = name.endsWith('+'), wanted = high ? name.slice(0, -1) : name, who = this.here(wanted) ? wanted : SINGERS.find(one => this.here(one));
      return [who, VOICES[who].lift + (high && who === wanted ? 1 : 0)];
    });
  }
  /** At the summit everybody is here, also for those who took a short cut over the map. */
  here(name) { return this.able(name) && (this.places.has(VOICES[name].from) || this.scene === SUMMIT && this.places.has('observatory')); }
  /** Whether the device has the strength for this voice. */
  able(name) { return !(this.desk.light && VOICES[name].spare); }

  // ---------------------------------------------------------------- who is heard

  /** Who is how loud, here on the road and at this point of the piece. */
  balance(energy, night) {
    if (this.feast) energy = 1;
    for (const [name, voice] of Object.entries(VOICES)) {
      let share = this.here(name) ? this.scene.mix[name] ?? 0 : 0;
      if (this.leads.has(name)) share = Math.max(share, .9);
      if (voice.drives) share *= mix(.3, 1, energy) * mix(1, .75, night);
      if (voice.figure && !voice.few) share *= this.song.calm ?? 1;
      if (this.next > this.guest) this.band.level(name, share, 1.1);
      if (voice.sweep) this.band.sweep(name, this.feast ? 1.2 : .5 - .5 * Math.cos((this.round * 160 + this.part * 32 + this.beat) * Math.PI / 20));
    }
  }

  /** The newest voice introduces itself on the next beat, whatever the others are doing. */
  greet() {
    const { desk, band } = this, phrase = PHRASES[this.greeting], at = this.next - Math.floor((this.next - desk.now - .05) / BEAT) * BEAT;
    if (!Object.keys(phrase).every(name => recordings(name, desk.light).every(one => desk.shelf.get(one)))) return;         // still being made: try again in the next frame
    this.star = SINGERS.find(name => name in phrase && VOICES[name].from === this.greeting) ?? null;
    this.greeting = null;
    for (const [name, text] of Object.entries(phrase)) {
      const { kit, top, solo = 1.1 } = VOICES[name];
      band.level(name, 1, .03);
      if (kit || top) this.hand([...text].flatMap((sign, step) => sign === '.' ? [] : { voice: name, note: kit ? kit[sign] : ANYWHERE[sign], loud: 1, at: at + step * STEP }));
      else this.hand(line(text)[0].map(({ at: eighth, note, long }) => ({ voice: name, note, long: long * 2, loud: solo, at: at + eighth * 2 * STEP })));
    }
    this.guest = at + 5 * BEAT;
  }
}
