// The piece. One tune, one key (D major), one tempo. Every place on the road adds a voice, until everybody plays together at the summit.
//
// The first part of the tune has five notes only: D E F# G A. A child can play it with five fingers without moving the hand,
// and they are the five strings of the small Finnish kantele. So the tune from childhood is the tune that waits in Finland.
//
// How to read it: `F#4:3` is a note and its length in eighths, `-:2` is a rest, `|` ends a bar of four quarters.

export const TEMPO = 80;
/** Seconds. A step is a sixteenth, four of them are a beat, four beats are a bar. */
export const STEP = 15 / TEMPO, BEAT = STEP * 4;
/** So long the paint runs at the summit, from the car to the horizon: three beats. */
export const WAVE = 3 * BEAT;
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
  /**
   * The lift: one bar that only climbs, when the car reaches the summit. During its last three beats the paint runs over the island and the sea,
   * and at the horizon waits the tune, with everybody. figures: what the players do instead of their own.
   */
  L: {
    pickup: '',
    tune:   'E4:2 A4:2 B4:1 C#5:1 E5:2',
    answer: '-:8',
    figures: {
      piano:   ['L.1.2.3.4.5.6.7.'],
      kantele: ['1.2.3.4.456789ab'],
      arp:     ['2.3.4.5.6.7.89ab'],
      mallet:  ['1..2..3..4..5.6.'],
      drum:    ['h...h...h.b.b.bb'],
    },
    deep: {
      chords:  'Asus A7',
      bass:    'A2:4 E2:2 A2:2',
      strings: 'E4:8',
      glass:   'A5:2 B5:2 C#6:2 E6:2',
      bells:   'E4:8',
    },
  },
};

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

/** A chord by its name, as note numbers. */
function chord(name) {
  const [bass, hand, top] = CHORDS[name];
  return { bass: pitch(bass), hand: hand.split(' ').map(pitch), top: top.split(' ').map(note => pitch(note + '6')).sort((a, b) => a - b) };
}
const chords = text => text.split('|').map(bar => bar.trim().split(/\s+/).map(chord));
/** Turns every text of the song into notes. */
const read = song => Object.fromEntries(Object.entries(song).map(([key, value]) => {
  if (key === 'figures' || typeof value === 'number') return [key, value];
  if (typeof value === 'object') return [key, read(value)];
  return [key, key === 'chords' ? chords(value) : line(value)];
}));

/** The song in notes. Every line is a list of bars. */
export const PARTS = read(SONG);
/** Five notes that fit on every chord. */
export const ANYWHERE = chord('D').top;
