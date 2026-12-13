// The handwriting for the New Year note (note.js): every letter as the line a marker's tip travels,
// drawn by hand for this note (no font). Each stroke is the pen down, lifted at its end; its points
// are passed through by a smooth curve, and a point marked * is a sharp turn (the pen stops there for
// a moment, as a real hand does at the top of an A). Upright, in letter units: a capital stands from
// y 0 (its top) to 100 (the line it sits on); a small letter's top is near 45. note.js leans them,
// tilts the lines and shakes each letter a little, so the same letter twice never looks stamped.
// A glyph: [advance, strokes]; a joined word ("ust", "like") is one glyph, its t crossed and its i
// dotted after the word, as people do.

export const GLYPHS = {
  // ---- "Just like 2027": a capital, then joined small letters, then the year ----
  J: [56, ['12,4 32,1 55,-1* 51,30 49,60 47,88 42,106 32,116 18,115 9,104']],
  ust: [130, [
    '2,46 3,70 7,89 15,99 25,99 33,90 38,70 40,46* 39,72 41,90 46,99 54,98 64,84 75,62 85,47* 79,44 73,46 70,53 74,62 82,69 89,78 88,89 81,98 71,101 63,97* 75,99 89,95 101,80 107,56 110,34 111,14* 109,48 108,80 111,96 118,101 127,96',
    '96,44 112,41 129,42',
  ]],
  like: [138, [
    '0,94 10,70 20,42 27,14 28,-3 24,-10 17,-8 13,6 11,40 12,78 15,95 22,101 30,98 37,80 42,62 44,46* 43,72 44,92 49,100 57,98 64,78 72,48 78,18 80,-2 77,-9 71,-7 67,8 65,40 64,72 64,100* 65,76 72,60 82,50 89,50 89,58 81,67 70,72* 80,84 88,96 96,100 103,97 112,84 122,75 128,65 126,55 118,51 109,57 104,72 106,89 114,99 125,100 134,94',
    '45,23 46,24',
  ]],
  2: [54, ['4,22 10,9 22,2 36,2 46,12 47,28 40,46 26,66 12,84 3,99* 20,97 38,96 54,98']],
  0: [54, ['34,3 20,6 9,22 4,48 7,78 17,96 31,101 44,92 51,68 51,38 45,14 34,3 24,7']],
  7: [50, ['2,6 24,4 48,1* 40,26 31,52 24,78 19,100']],
  // (for the years after: src/season/nyYear.js)
  8: [52, ['43,13 33,2 19,2 8,12 8,28 19,40 33,49 45,61 49,79 42,95 27,101 12,96 4,81 8,65 19,55 33,46 43,35 46,20 40,8 30,2']],
  9: [52, ['46,22 40,7 27,2 13,6 5,20 8,36 20,46 35,45 46,34 49,14* 49,44 46,72 41,100']],
  1: [30, ['4,18 14,9 24,-1* 23,40 22,72 21,100']],

  // ---- "HAPPY NEW YEARRR!!!": quick capitals ----
  H: [50, ['1,0 0,50 1,100', '42,-2 43,48 41,99', '-2,56 22,52 48,48']],
  A: [56, ['0,100 7,66 15,34 25,0* 34,36 42,68 50,100', '8,68 27,64 47,61']],
  P: [46, ['1,100 0,52 1,1* 22,-2 38,7 43,23 37,40 20,50 -3,54']],
  Y: [52, ['1,0 12,24 24,48', '50,-2 38,24 25,50* 24,76 23,100']],
  N: [52, ['0,100 0,50 0,0* 22,50 44,100* 45,50 45,-2']],
  E: [46, ['42,1 20,0 1,1* 0,50 1,99* 22,98 44,97', '2,49 16,48 31,46']],
  W: [80, ['0,0 7,50 15,100* 26,52 36,12* 46,55 57,100* 67,50 76,-2']],
  R: [50, ['1,100 0,52 1,1* 22,-2 38,7 42,23 35,40 18,50 2,53* 18,68 32,85 48,101']],
  // the last R of YEARRR, its leg kicked out further
  R3: [62, ['1,100 0,52 1,1* 22,-2 38,7 42,23 35,40 18,50 2,53* 20,68 36,86 52,98 66,99']],
  '!': [18, ['10,-6 7,36 4,73', '2,97 3,98']],
};

// The two lines, each a list of glyphs; ' ' is a word's space (its width in `space`), `gap` the room
// between letters; `x`, `y`: where the line starts and the line its letters sit on; `tilt`: degrees
// on top of the whole note's uphill run; `grow`: the letters getting bigger towards the line's end,
// the writer getting carried away. The first line ends in the theme's year (src/season/nyYear.js).
export const noteLines = (year) => [
  { glyphs: ['J', 'ust', ' ', 'like', ' ', ...String(year)], x: 34, y: 100, scale: 0.93, space: 40, gap: 8, tilt: 0.6 },
  { glyphs: ['H', 'A', 'P', 'P', 'Y', ' ', 'N', 'E', 'W', ' ', 'Y', 'E', 'A', 'R', 'R', 'R3', '!', '!', '!'], x: 0, y: 256, scale: 0.97, grow: 0.08, space: 36, gap: 11, tilt: -0.6 },
];
