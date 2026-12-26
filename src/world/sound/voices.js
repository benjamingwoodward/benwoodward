// The players: where on the road each of them joins, what they play while somebody else has the tune, and who is heard where. The song itself is in song.js.

/**
 * from:   the chapter that brings this voice
 * level:  how loud it is when it is at home. pan: -1 left to 1 right. room: how much of the hall you hear with it
 * loose:  seconds it may be early or late. Clockwork has none
 * lift:   octaves above the written tune
 * solo:   how much louder it plays when it has the tune
 * figure: sixteen steps for a bar, one line per bar in turn. 0123 are the notes of the piano hand, 4567 the same an octave up, and so on.
 *         L is the bass, C the whole hand
 * walk:   a figure that does not care about bar lines
 * bars:   in which of the eight bars of a part it plays its figure. Everybody has to breathe
 * top:    the digits are the notes that sound good on top of the chord
 * kit:    letters of the figure that stand for recordings instead of notes
 * line:   plays a written line of the song
 * hold:   seconds to swell and to let go, for voices that sustain
 * drives: gets quiet when the car stands still
 * sweep:  a filter that opens and closes slowly between these two pitches, in hertz
 * spare:  a weak device does without it
 */
export const VOICES = {
  piano:   { from: 'start', level: .50, pan: -.10, room: .34, loose: .012, lift: 1, solo: 1.1, range: [38, 90],
             figure: ['L.....1.2.3.....', 'L...2.....1...3.', 'L.....1.2.3...4.', 'L.......3...2...'], few: ['C...........2...', 'C.......3.......'] },
  toy:     { from: 'harbor', level: .32, pan: .30, room: .26, loose: .016, lift: 1, solo: 1.5, range: [74, 90] },
  pencil:  { from: 'workshop', level: .20, pan: -.35, room: .10, loose: .008, drives: true, bars: 'xxxxxxx.', kit: { p: 'tap', l: 'line', d: 'dash' },
             figure: ['p...l..p..p.l...', 'p...l..pp...l.d.', 'p...l..p..p.l...', 'p...l..p.dd.l.dd'] },
  mallet:  { from: 'workshop', level: .36, pan: -.28, room: .22, loose: .007, lift: 0, solo: 1.35, range: [57, 78], bars: 'xxxxxxx.',
             figure: ['1..3..2.1..3..2.', '1..3..2.4..3..2.'] },
  ticks:   { from: 'market', level: .16, pan: .42, room: .12, loose: 0, drives: true, bars: 'xxx.xxxx', kit: { t: 'tick', k: 'tock', r: 'ratchet' },
             figure: ['t.k.t.k.t.k.t.k.', 't.k.t.kkt.k.t.k.', 't.k.t.k.t.k.t.k.', 't.k.t.k.t.k.r...'] },
  bass:    { from: 'market', level: .32, pan: 0, room: .05, loose: .006, range: [38, 53], line: 'bass' },
  pulse:   { from: 'desert', level: .38, pan: .18, room: .10, loose: .003, drives: true, range: [57, 74], bars: 'xxx.xxxx',
             figure: ['1.111.111.111.11', '1.111.111.11.111'] },
  keys:    { from: 'hackathon', level: .26, pan: -.48, room: .10, loose: .010, drives: true, bars: 'xx.xxxx.', kit: { k: 'key', s: 'space' },
             figure: ['k.kk..k.s...k.kk', '..kkk.k.s..k....', 'k.k.kkk.s.......', '...k.kk.s.k.kkk.'] },
  kantele: { from: 'arctic', level: .25, pan: .14, room: .40, loose: .009, lift: 1, solo: 1.2, range: [59, 90], walk: '2.4.3.5.6.', bars: 'xx.xxx..' },
  bells:   { from: 'arctic', level: .18, pan: -.55, room: .95, loose: .03, range: [59, 66], line: 'bells' },
  drum:    { from: 'mountains', level: .50, pan: 0, room: .12, loose: .003, drives: true, kit: { h: 'heart', b: 'beat' }, figure: ['h...h...h...h...'] },
  strings: { from: 'mountains', level: .22, pan: .22, room: .38, loose: .02, lift: 0, solo: 2.3, range: [56, 80], line: 'strings', hold: [.45, .7] },
  glass:   { from: 'crossroads', level: .12, pan: .40, room: .50, loose: .02, lift: 1, solo: 2.8, range: [74, 90], line: 'glass' },
  drops:   { from: 'crossroads', level: .16, pan: -.30, room: .50, loose: .012, range: [86, 95], top: true, walk: '3.....1..........4...0.', bars: 'x.xx.xx.' },
  arp:     { from: 'city', level: .25, pan: -.15, room: .30, loose: .002, drives: true, sweep: [650, 2600], range: [59, 89], bars: 'xxxxxxx.',
             figure: ['2436475857463524', '2536475968574635'] },
  pad:     { from: 'observatory', level: .22, pan: 0, room: .40, loose: 0, range: [53, 68], chord: true, hold: [1.4, 1.6], spare: true },
};

/** What a place plays the moment the car gets there: the new voice introduces itself. All notes are from D E F# A B, which fit on every chord of the song.
 *  The summit has no phrase of its own, it brings the lift. */
export const PHRASES = {
  harbor:     { toy: 'D5:.5 E5:.5 F#5:.5 A5:.5 D6:4' },
  workshop:   { mallet: 'A3:.5 D4:.5 E4:.5 F#4:.5 A4:.5 B4:.5 D5:4', pencil: 'l..l..d.l...' },
  market:     { toy: 'F#6:.5 D6:3', bass: 'D3:1 A2:1 D2:5', ticks: 'r.......t.k.' },
  arctic:     {},                                      // says nothing. What sounds when the northern lights rise is played from ../places/arctic.js
  mountains:  { strings: 'A3:1.5 D4:1.5 F#4:1 A4:5', drum: 'h.....h...h.h...' },
  crossroads: { glass: 'F#5:1 B5:1 A5:1 D6:5', drops: '0.1.2...3.....1.' },
  desert:     { pulse: 'A3:.5 A3:.5 A3:.5 D4:.5 E4:.5 F#4:.5 A4:.5 B4:.5 D5:2' },
  hackathon:  { keys: 'kkk.kkkks', mallet: 'D4:.5 F#4:.5 A4:.5 D5:3' },
  city:       { arp: 'D4:.5 F#4:.5 A4:.5 B4:.5 D5:.5 E5:.5 F#5:.5 A5:.5 B5:.5 D6:2' },
};

/**
 * Who plays along which stretch of the road, and how loud. The words in `chords` and `tune` belong to the five parts of FORM in turn.
 * tune: who has the tune in that part, with a + an octave higher. answer: who fills its rests. If somebody is not there yet, the newest voice steps in.
 */
export const SCENES = [
  // the driveway, before anything has happened
  { until: 40, chords: 'deep bright deep deep bright', tune: ['piano', '', 'piano', 'piano', 'piano'], answer: '',
    mix: { piano: 1.25 } },
  // the harbor
  { until: 132, chords: 'deep bright deep deep bright', tune: ['toy', 'toy', 'toy', 'piano', 'toy'], answer: 'piano',
    mix: { piano: .7, toy: 1 } },
  // the workshop
  { until: 210, chords: 'deep bright deep deep bright', tune: ['toy', 'mallet', 'toy', 'mallet', 'mallet'], answer: 'toy',
    mix: { piano: .5, toy: .8, pencil: 1, mallet: 1 } },
  // the marketplace
  { until: 262, chords: 'deep bright deep deep bright', tune: ['mallet', 'toy', 'mallet', 'piano', 'toy'], answer: 'mallet',
    mix: { piano: .5, toy: .7, pencil: .5, mallet: .75, ticks: 1, bass: 1 } },
  // behind the last lamp of the market, down to the bridge: one piano
  { until: 300, chords: 'deep deep bright deep deep', tune: ['piano', 'piano', 'piano', 'piano', 'piano'], answer: '',
    mix: { piano: .9 } },
  // the snow: nobody. Only wind, steps and a bell far away. What sounds when the northern lights rise is played from ../places/arctic.js
  { until: 525, chords: 'deep deep bright deep deep', tune: ['', '', '', '', ''], answer: '', mix: {} },
  // the mountains: one lap after another
  { until: 640, chords: 'deep deep bright deep deep', tune: ['kantele', 'strings', 'kantele', 'strings', 'strings'], answer: 'kantele',
    mix: { piano: .4, kantele: .6, bells: .8, bass: .9, drum: 1, strings: 1 } },
  // the crossroads, and New York
  { until: 828, chords: 'deep deep bright deep deep', tune: ['glass', 'glass', 'kantele', 'strings', 'glass'], answer: 'piano',
    mix: { piano: .6, kantele: .5, strings: .6, glass: 1, drops: 1, bass: .5, drum: .3 } },
  // the desert: long shadows, one door after another
  { until: 925, chords: 'deep bright deep deep deep', tune: ['mallet', 'strings', 'mallet', 'glass', 'mallet'], answer: 'glass',
    mix: { piano: .5, mallet: .8, bass: .9, pulse: 1, strings: .4, glass: .5, drum: .4 } },
  // the highway at night, and the hackathon
  { until: 1160, chords: 'deep bright deep deep deep', tune: ['toy', 'mallet', 'strings', 'mallet', 'toy'], answer: 'toy',
    mix: { piano: .4, toy: .7, pencil: .3, mallet: .7, ticks: .5, bass: .9, pulse: .9, keys: 1, drum: .4, strings: .4 } },
  // the city
  { until: 1242, chords: 'deep deep bright deep deep', tune: ['glass', 'mallet', 'kantele', 'strings', 'mallet'], answer: 'glass',
    mix: { piano: .4, mallet: .6, bass: .85, pulse: .6, keys: .5, ticks: .4, kantele: .5, drum: .6, strings: .5, glass: .5, drops: .3, arp: 1.2 } },
  // the summit: everybody
  { until: 1e9, chords: 'deep deep bright deep bright', tune: ['glass', 'kantele strings', 'toy mallet', 'strings kantele', 'kantele strings+ toy'], answer: 'glass',
    mix: {
      piano: .5, toy: .6, pencil: .4, mallet: .5, ticks: .3, bass: .85, pulse: .4, keys: .2,
      kantele: .9, bells: 1, drum: .75, strings: .9, glass: .6, drops: .4, arp: .6, pad: .9,
    } },
];
