// The piece. One tune, one key (D major), one tempo. Every place on the road adds a voice, until everybody plays together at the summit.
//
// The first part of the tune has five notes only: D E F# G A. A child can play it with five fingers without moving the hand,
// and they are the five strings of the small Finnish kantele. So the tune from childhood is the tune that waits in Finland.
//
// How to read it: `F#4:3` is a note and its length in eighths, `-:2` is a rest, `|` ends a bar of four quarters.

export const TEMPO = 80;
/** The parts in the order they are played, again and again, and how loud. The clearing comes first: the tune should arrive, not be there already. */
export const FORM = [['C', .85], ['A', .9], ['A', 1], ['B', 1.05], ['A', 1.1]];

// ---------------------------------------------------------------- the song

//           bass,  the hand of the piano from low to high, and what sounds good on top
export const CHORDS = {
  'D':     ['D2',  'F#3 A3 D4 E4',  'D E F# A B'],
  'D/F#':  ['F#2', 'F#3 A3 D4 E4',  'D E F# A B'],
  'D/A':   ['A2',  'F#3 A3 D4 F#4', 'D E F# A B'],
  'A/C#':  ['C#3', 'E3 A3 C#4 E4',  'E F# A B C#'],
  'Asus':  ['A2',  'G3 B3 D4 E4',   'D E A B'],
  'A7':    ['A2',  'G3 A3 C#4 E4',  'E A B C#'],
  'G':     ['G2',  'F#3 A3 B3 D4',  'D E F# A B'],
  'G/B':   ['B2',  'G3 B3 D4 G4',   'D E G A B'],
  'G6':    ['G2',  'G3 B3 D4 E4',   'D E G A B'],
  'G/D':   ['D2',  'G3 B3 D4 E4',   'D E A B'],
  'Gm/D':  ['D2',  'G3 Bb3 D4 E4',  'D E G Bb'],        // the one chord from outside the key, once in every round
  'Em':    ['E2',  'G3 B3 D4 E4',   'D E B'],
  'Em9':   ['E2',  'E3 B3 D4 F#4',  'D E F# B'],
  'Bm':    ['B2',  'F#3 A3 D4 E4',  'D E F# A B'],
};

export const SONG = {
  /** The five-note tune. Bright chords by day, deep ones in winter and at night. */
  A: {
    pickup: 'D4:1 E4:1',
    tune:   'F#4:4 A4:2 F#4:2 | E4:6 E4:1 F#4:1 | G4:4 F#4:2 E4:2 | F#4:6 D4:1 E4:1 | F#4:4 A4:2 A4:2 | G4:3 F#4:1 E4:4 | D4:2 E4:2 G4:3 F#4:1 | D4:6',
    again:  'F#4:3 G4:1 A4:2 F#4:2 | E4:3 F#4:1 E4:2 E4:1 F#4:1 | G4:3 A4:1 F#4:2 E4:2 | F#4:5 E4:1 D4:1 E4:1 | F#4:3 G4:1 A4:3 A4:1 | G4:2 A4:1 F#4:1 E4:4 | D4:1 E4:1 F#4:1 E4:1 G4:3 F#4:1 | D4:6',
    answer: '-:8 | -:2 B4:1 A4:3 -:2 | -:8 | -:2 D5:1 B4:1 A4:2 -:2 | -:8 | -:8 | -:8 | -:2 F#4:1 A4:1 D5:4',
    bright: {
      chords:  'D | A/C# | G/B | D/A | D/F# | G6 | Asus A7 | D',
      bass:    'D3:5 A2:3 | C#3:5 E3:3 | B2:5 G2:3 | A2:5 D3:3 | F#2:5 A2:3 | G2:5 B2:3 | A2:4 E2:2 A2:2 | D2:5 A2:1 D3:2',
      strings: 'A3:8 | A3:4 C#4:4 | D4:4 B3:4 | A3:8 | A3:4 D4:4 | E4:4 D4:4 | D4:4 C#4:4 | D4:8',
      glass:   'A5:8 | A5:8 | B5:8 | A5:8 | D6:8 | B5:8 | A5:8 | F#5:8',
      bells:   'F#4:8 | -:8 | -:8 | -:8 | F#4:8 | -:8 | -:8 | -:8',
    },
    deep: {
      chords:  'G | D/F# | Em | Bm | G | Asus | Em9 A7 | D',
      bass:    'G2:5 D3:3 | F#2:5 A2:3 | E2:5 B2:3 | B2:5 F#2:3 | G2:5 D3:3 | A2:5 E2:3 | E2:4 A2:4 | D2:5 A2:1 D3:2',
      strings: 'B3:8 | A3:4 D4:4 | B3:8 | D4:4 A3:4 | B3:4 D4:4 | D4:8 | B3:4 C#4:4 | D4:8',
      glass:   'B5:8 | A5:8 | B5:8 | D6:8 | B5:8 | A5:8 | B5:4 A5:4 | A5:8',
      bells:   'B3:8 | -:8 | -:8 | -:8 | B3:8 | -:8 | -:8 | -:8',
    },
  },
  /** The middle climbs out of the five notes. Its sixth bar is the highest point of the piece. */
  B: {
    pickup: 'F#4:1 A4:1',
    tune:   'B4:3 A4:1 B4:4 | D5:2 A4:6 | B4:3 A4:1 F#4:4 | A4:6 F#4:1 A4:1 | B4:3 A4:1 B4:2 D5:2 | E5:3 F#5:1 D5:4 | B4:3 A4:1 F#4:4 | E4:6',
    again:  'B4:3 A4:1 B4:3 A4:1 | D5:2 A4:4 B4:1 A4:1 | B4:3 A4:1 F#4:3 E4:1 | A4:6 F#4:1 A4:1 | B4:2 A4:1 B4:1 B4:2 D5:2 | E5:3 F#5:1 D5:4 | B4:3 A4:1 F#4:3 E4:1 | E4:6',
    answer: '-:8 | -:4 D4:1 E4:1 F#4:2 | -:8 | -:2 D5:1 E5:1 D5:2 -:2 | -:8 | -:8 | -:8 | -:2 A4:1 B4:1 C#5:2 -:2',
    deep: {
      chords:  'Bm | D/A | G | D/F# | Em | G6 | Asus | A7',
      bass:    'B2:5 F#2:3 | A2:5 D3:3 | G2:5 D3:3 | F#2:5 A2:3 | E2:5 B2:3 | G2:5 B2:3 | A2:5 E2:3 | A2:4 E2:2 C#3:2',
      strings: 'D4:8 | D4:4 F#4:4 | D4:8 | F#4:4 E4:4 | G4:8 | B4:4 G4:4 | G4:4 E4:4 | E4:4 C#4:4',
      glass:   'F#5:8 | A5:8 | B5:8 | A5:8 | B5:8 | B5:8 | A5:8 | A5:8',
      bells:   'B3:8 | -:8 | -:8 | -:8 | E4:8 | -:8 | -:8 | -:8',
    },
  },
  /** The clearing. Nobody has the tune, its first three notes are passed around over a low D. calm: this much is left of everything that keeps time. */
  C: {
    calm: .35,
    pickup: '',
    tune:   '-:8 | -:4 D4:1 E4:1 F#4:2 | -:8 | -:8 | -:8 | -:4 D4:1 E4:1 F#4:2 | -:8 | -:8',
    answer: '-:8 | -:8 | -:4 D4:1 E4:1 A4:2 | -:8 | -:8 | -:8 | -:4 D4:1 E4:1 B4:2 | -:8',
    deep: {
      chords:  'D | D | G/D | Gm/D | D/F# | Bm | Em9 | Asus',
      bass:    'D2:8 | -:5 A2:1 D2:2 | D2:8 | D2:8 | F#2:8 | B2:8 | E2:8 | A2:5 E2:3',
      strings: 'A4:8 | A4:4 F#4:4 | F#4:8 | E4:8 | D4:8 | D4:8 | B3:8 | B3:4 D4:4',
      glass:   'A5:8 | F#5:8 | B5:8 | G5:8 | A5:8 | F#5:8 | B5:8 | A5:8',
      bells:   'F#4:8 | -:8 | B3:8 | -:8 | F#4:8 | -:8 | B3:8 | -:8',
    },
  },
  /** The lift: two bars that only climb. They are played when the whole island gets painted, and lead into the tune with everybody. figures: what the players do instead of their own. */
  L: {
    pickup: '',
    tune:   'E4:4 G4:2 A4:2 | B4:2 C#5:2 E5:4',
    answer: '-:8 | -:8',
    figures: {
      piano:   ['L...1...2...3...', 'L.1.2.3.4.5.6.7.'],
      kantele: ['1.2.3.2.3.4.3.4.', '5.6.5.6.7.6.789a'],
      arp:     ['2.3.2.3.4.3.4.5.', '4.5.6.5.6.7.89ab'],
      mallet:  ['1...2...3...2...', '1..2..3..4..5.6.'],
      drum:    ['h.......h...h...', 'h...h...h.b.b.bb'],
    },
    deep: {
      chords:  'Asus | A7',
      bass:    'A2:8 | A2:4 E2:2 A2:2',
      strings: 'E4:8 | E4:8',
      glass:   'A5:4 B5:4 | C#6:4 E6:4',
      bells:   'E4:8 | -:8',
    },
  },
};

// ---------------------------------------------------------------- the players

/**
 * from:   the milestone that brings this voice
 * level:  how loud it is when it is at home. pan: -1 left to 1 right. room: how much of the hall you hear with it
 * loose:  seconds it may be early or late. Clockwork has none
 * lift:   octaves above the written tune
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
 */
export const VOICES = {
  piano:   { from: 'start', level: .50, pan: -.10, room: .34, loose: .012, lift: 1, range: [38, 83],
             figure: ['L.....1.2.3.....', 'L...2.....1...3.', 'L.....1.2.3...4.', 'L.......3...2...'], few: ['C...........2...', 'C.......3.......'] },
  toy:     { from: 'child', level: .32, pan: .30, room: .26, loose: .016, lift: 1, range: [74, 93] },
  pencil:  { from: 'child', level: .16, pan: -.35, room: .10, loose: .008, drives: true, bars: 'xxxxxxx.', kit: { p: 'tap', l: 'line', d: 'dash' },
             figure: ['p...l..p..p.l...', 'p...l..pp...l.d.', 'p...l..p..p.l...', 'p...l..p.dd.l.dd'] },
  mallet:  { from: 'shed', level: .36, pan: -.28, room: .22, loose: .007, lift: 0, range: [57, 83], bars: 'xxxxxxx.',
             figure: ['1..3..2.1..3..2.', '1..3..2.4..3..2.'] },
  ticks:   { from: 'shed', level: .10, pan: .42, room: .12, loose: 0, drives: true, bars: 'xxx.xxxx', kit: { t: 'tick', k: 'tock', r: 'ratchet' },
             figure: ['t.k.t.k.t.k.t.k.', 't.k.t.kkt.k.t.k.', 't.k.t.k.t.k.t.k.', 't.k.t.k.t.k.r...'] },
  bass:    { from: 'shop', level: .42, pan: 0, room: .05, loose: .006, range: [38, 53], line: 'bass' },
  pulse:   { from: 'hack', level: .24, pan: .18, room: .10, loose: .003, drives: true, range: [57, 74], bars: 'xxx.xxxx', figure: ['1.111.111.111.11', '1.111.111.11.111'] },
  keys:    { from: 'hack', level: .16, pan: -.48, room: .10, loose: .010, drives: true, bars: 'xx.xxxx.', kit: { k: 'key', s: 'space' },
             figure: ['k.kk..k.s...k.kk', '..kkk.k.s..k....', 'k.k.kkk.s.......', '...k.kk.s.k.kkk.'] },
  kantele: { from: 'finland', level: .25, pan: .14, room: .40, loose: .009, lift: 1, range: [62, 90], walk: '2.4.3.5.6.', bars: 'xx.xxx..' },
  bells:   { from: 'finland', level: .15, pan: -.55, room: .95, loose: .03, range: [59, 66], line: 'bells' },
  drum:    { from: 'run', level: .50, pan: 0, room: .12, loose: .003, drives: true, kit: { h: 'heart', b: 'beat' }, figure: ['h...h...h...h...'] },
  strings: { from: 'run', level: .22, pan: .22, room: .45, loose: .02, lift: 0, range: [56, 80], line: 'strings', hold: [.45, .7] },
  glass:   { from: 'pure', level: .10, pan: .52, room: .60, loose: .02, lift: 1, range: [74, 92], line: 'glass' },
  drops:   { from: 'pure', level: .16, pan: -.30, room: .50, loose: .012, range: [86, 95], top: true, walk: '3.....1..........4...0.', bars: 'x.xx.xx.' },
  arp:     { from: 'redo', level: .25, pan: -.15, room: .30, loose: .002, drives: true, sweep: [650, 2600], range: [62, 89], bars: 'xxxxxxx.', figure: ['2436475857463524', '2536475968574635'] },
  pad:     { from: 'top', level: .13, pan: 0, room: .40, loose: 0, range: [53, 68], chord: true, hold: [1.4, 1.6] },
};

/** What a place plays the moment the car gets there: the new voice introduces itself. All notes are from D E F# A B, which fit on every chord of the song.
 *  The summit has no phrase of its own, it brings the lift. */
export const PHRASES = {
  child:   { toy: 'D5:.5 E5:.5 F#5:.5 A5:.5 D6:4', pencil: 'l..l..d.l...' },
  shed:    { mallet: 'A3:.5 D4:.5 E4:.5 F#4:.5 A4:.5 B4:.5 D5:4', ticks: 'r.......t.k.' },
  shop:    { toy: 'F#6:.5 D6:3', bass: 'D3:1 A2:1 D2:5' },
  hack:    { pulse: 'A3:.5 A3:.5 A3:.5 D4:.5 E4:.5 F#4:.5 A4:.5 B4:.5 D5:2', keys: 'kkk.kkkks' },
  finland: { kantele: 'D4:.2 E4:.2 F#4:.2 A4:.2 B4:.2 D5:.2 E5:.2 F#5:.2 A5:6', bells: 'B3:8' },
  run:     { strings: 'A3:1.5 D4:1.5 F#4:1 A4:5', drum: 'h.....h...h.h...' },
  pure:    { glass: 'F#5:1 B5:1 A5:1 D6:5', drops: '0.1.2...3.....1.' },
  redo:    { arp: 'D4:.5 F#4:.5 A4:.5 B4:.5 D5:.5 E5:.5 F#5:.5 A5:.5 B5:.5 D6:2' },
};

/**
 * Who plays along which stretch of the road, and how loud. The words in `chords` and `tune` belong to the five parts of FORM in turn.
 * tune: who has the tune in that part, with a + an octave higher. answer: who fills its rests. If somebody is not there yet, the newest voice steps in.
 */
export const SCENES = [
  { until: 25,  chords: 'deep bright deep deep bright', tune: ['piano', '', 'piano', 'piano', 'piano'], answer: '',
    mix: { piano: 1 } },
  { until: 62,  chords: 'deep bright deep deep bright', tune: ['toy', 'toy', 'toy', 'piano', 'toy'], answer: 'piano',                                   // childhood
    mix: { piano: .7, toy: 1, pencil: 1 } },
  { until: 105, chords: 'deep bright deep deep bright', tune: ['toy', 'mallet', 'toy', 'mallet', 'mallet'], answer: 'toy',                              // the workshop
    mix: { piano: .5, toy: .8, pencil: .7, mallet: 1, ticks: 1 } },
  { until: 135, chords: 'deep bright deep deep bright', tune: ['mallet', 'toy', 'mallet', 'piano', 'toy'], answer: 'mallet',                            // the shop
    mix: { piano: .5, toy: .7, pencil: .7, mallet: .75, ticks: .5, bass: 1 } },
  { until: 190, chords: 'deep bright deep deep deep', tune: ['toy', 'mallet', 'toy', 'mallet', 'toy'], answer: 'toy',                                   // hackathons
    mix: { piano: .4, toy: .6, pencil: .4, mallet: .8, ticks: .5, bass: .9, pulse: 1, keys: 1 } },
  { until: 235, chords: 'deep deep bright deep deep', tune: ['kantele', 'kantele', 'kantele', 'piano', 'kantele'], answer: 'piano',                     // the winter forest: hardly anybody
    mix: { piano: .7, kantele: 1, bells: .5, bass: .35 } },
  { until: 300, chords: 'deep deep bright deep deep', tune: ['piano', 'kantele', 'piano', 'kantele', 'kantele'], answer: 'mallet',                      // the river bank and the bridge
    mix: { piano: .6, kantele: 1, bells: .8, bass: .6, mallet: .3 } },
  { until: 332, chords: 'deep deep bright deep deep', tune: ['toy', 'kantele', 'toy', 'kantele', 'kantele'], answer: 'toy',                             // the town: a music box on the market
    mix: { piano: .5, kantele: 1, bells: 1, bass: .8, mallet: .4, toy: .5, ticks: .35, pencil: .2 } },
  { until: 352, chords: 'deep deep bright deep deep', tune: ['kantele', 'strings', 'kantele', 'strings', 'strings'], answer: 'kantele',                 // the finish line
    mix: { piano: .4, kantele: .7, bells: .8, bass: .9, drum: 1, strings: 1, pulse: .5 } },
  { until: 387, chords: 'deep deep bright deep deep', tune: ['glass', 'glass', 'kantele', 'strings', 'glass'], answer: 'piano',                         // the spring
    mix: { piano: .6, kantele: .5, strings: .6, glass: 1, drops: 1, bass: .5, drum: .3 } },
  { until: 435, chords: 'deep deep bright deep deep', tune: ['glass', 'mallet', 'kantele', 'strings', 'mallet'], answer: 'glass',                       // Redo at night
    mix: { piano: .35, mallet: .7, bass: .9, pulse: .6, keys: .5, ticks: .4, strings: .5, glass: .4, drops: .25, kantele: .5, drum: .5, arp: 1 } },
  { until: 1e9, chords: 'deep deep bright deep bright', tune: ['glass', 'kantele strings', 'toy mallet', 'strings kantele', 'kantele strings+ toy'], answer: 'glass',      // the summit: everybody
    mix: { piano: .6, toy: .7, pencil: .4, mallet: .6, ticks: .3, bass: 1, pulse: .5, keys: .2, kantele: 1, bells: 1, drum: .8, strings: 1, glass: .7, drops: .3, arp: .7, pad: 1 } },
];

// ---------------------------------------------------------------- reading it

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'F#4' as a number, 60 being the middle C. */
export const pitch = name => NAMES[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0) + 12 * (Number(name.slice(-1)) + 1);
/** A written line as bars of { at, note, long }, counted in eighths. */
export const line = text => text.split('|').map(bar => {
  let at = 0;
  return bar.trim().split(/\s+/).filter(Boolean).flatMap(word => {
    const [name, long] = word.split(':'), from = at;
    at += Number(long);
    return name === '-' ? [] : [{ at: from, note: pitch(name), long: Number(long) }];
  });
});
