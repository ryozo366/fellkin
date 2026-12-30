// FELLKIN score. Every melody is original to this game.
// The leitmotif, "the Crown Call": scale degrees 3 5 2' 1' | 6 5 | 2 3. It opens the title, crowns the victory dance and is the
// chorus of the final; the surge track growls it in the minor; capture, level and crest fanfares are cut from it.
//
// Song: key, meter (eighths per bar), beat (eighths per beat), bpm, swing (0.5 straight), level (trim), mix (role gains), loop (form index to
// return to), enter/leave (fade seconds), resume (pick up where it left off). Section: ch (chords), mel, ctr (counter-line), riff (low line), key?.
// Form entry: s + roles. "inst pattern", "a|b" alternates by loop pass. Roles: lead dbl har ctr riff arp strum bass pad stab drums fill, dyn (0..1.2), vol { role: gain }.
// Patterns: '/' cycles per bar. arp digits climb the chord ladder; strum B bass, D/d down, u up; bass R root 5 fifth 3 third 8 octave w walk; - holds, . rests.
export const LEITMOTIF = { semis: [4, 7, 14, 12, 9, 7, 2, 4], rhythm: [2, 1, 2, 1, 3, 3, 3, 3] }; // above the major tonic; the first five notes are the signal

export const SONGS = {
  title: { key: 'D', meter: 6, beat: 3, bpm: 60, level: 1.22, loop: 0, enter: 0.05, leave: 1.4, mix: { lead: 0.62, dbl: 0.22, har: 0.3, arp: 0.5, bass: 0.55, pad: 0.34, drums: 0.42, ctr: 0.34 },
    sec: {
      I: { ch: 'D | G/D | A/D G/D | D', mel: "z6 | z3 f2a | e'3 d'3 | b3 a2z" },
      A: { ch: 'D | G | A | D/F# | Bm | G | Em7 | A', mel: 'F2A e2d | B3 A3 | E4 G2 | F6 | F2A f2e | d3 B3 | G2A B2d | c3 A3', ctr: 'D6 | D3 D3 | C6 | D3 A,3 | B,6 | D6 | E3 D3 | E6' },
      A2: { ch: 'D | G | A | Bm | G | A | D/F# G | A D', mel: 'F2A e2d | B3 A3 | E4 G2 | F3 D3 | G2B f2e | e3 c3 | d2A B2G | E3 D3', ctr: 'A3 F3 | G6 | A,3 C3 | D3 F3 | G3 D3 | E3 A3 | A3 G3 | C3 D3' },
      B: { ch: 'Bm | F#m | G | D/F# | Em | G | A | A', mel: 'd3 c2B | A3 F3 | G2A B2G | A6 | e3 d2B | d3 B2d | e2c A2c | e6', ctr: 'F6 | C6 | D6 | F3 D3 | G6 | G3 D3 | C3 E3 | A3 G3' },
    },
    drums: { soft: { bod: 'x.....', bodh: '....oo/...o.o', swish: 'o..o..' }, full: { bod: 'X..x..', bodh: '..o.oo/.oo.ox', swish: 'x..x..', tamb: '...x..' }, roll: { bod: 'X..x.x', bodh: '.xx.x.', big: 'x.....', cym: '.....o' } },
    form: [
      { s: 'I', lead: 'glock', arp: 'harp 012343/013454', pad: 'strings', dyn: 0.8 },
      { s: 'A', lead: 'whistle', arp: 'harp 012343/013454', bass: 'R-----' },
      { s: 'A2', lead: 'whistle', ctr: 'cornet', arp: 'harp 012343/013454', bass: 'R--5--', pad: 'strings', drums: 'soft' },
      { s: 'B', lead: 'reed', ctr: 'strings', arp: 'harp 023432/024542', bass: 'R--5--', drums: 'soft', fill: 'roll' },
      { s: 'A', lead: 'cornet', arp: 'harp 012343/013454', bass: 'R--5-w', pad: 'brass', drums: 'full' },
      { s: 'A2', lead: 'cornet', dbl: 'whistle+12', ctr: 'reed', arp: 'harp 013454/024565', bass: 'R--5-w', pad: 'brass', drums: 'full', dyn: 1.08 },
    ] },

  village: { key: 'G', meter: 8, beat: 2, bpm: 102, swing: 0.6, level: 1.62, loop: 0, resume: 1, mix: { lead: 0.5, dbl: 0.16, har: 0.24, arp: 0.34, strum: 0.3, bass: 0.55, pad: 0.24, drums: 0.44, ctr: 0.3 },
    sec: {
      A: { ch: 'G | C | G/B | D | Em | C | Am D | G', mel: 'B2dB GAB2 | c2ec E2G2 | B2dB G2D2 | A3B A2F2 | G2BG EFG2 | c2ec A2G2 | A2cA F2AF | G4 D2GA', ctr: 'D4 G4 | E4 C4 | D4 B,4 | F4 D4 | E4 B,4 | E4 G4 | E4 D4 | D8' },
      B: { ch: 'C | G/B | Am | G | C | G/B | A7 | D', mel: 'e3d c2G2 | d3c B2G2 | c2BA E2A2 | B4 G4 | e3f e2c2 | d3e d2B2 | ^c2de c2A2 | d4 z2D2', ctr: 'G4 E4 | G4 D4 | A4 C4 | D4 G4 | G4 A4 | G4 G4 | G4 E4 | F4 A4' },
      C: { ch: 'Em | Bm | C | G | Em | A7 | C | D', mel: 'e2 g2 f2 e2 | d4 B4 | c2 e2 d2 c2 | B6 AB | e2 g2 f2 e2 | ^c4 e4 | c2 B2 A2 G2 | F2 A2 d2 z2' },
    },
    drums: { a: { swish: 'x...x...', brush: '..o...o.', kick: 'x...x...' }, b: { swish: 'x...x...', brush: '..x...x.', kick: 'x..ox...', tamb: '..o...o.' }, f: { brush: '..x.xoxx', kick: 'x...x...' } },
    form: [
      { s: 'A', lead: 'reed', strum: 'guitar B.duB.du', bass: 'R---5---' },
      { s: 'A', lead: 'whistle|reed', har: 'reed|whistle', strum: 'guitar B.duB.du', bass: 'R---5-w-', drums: 'a', fill: 'f' },
      { s: 'B', lead: 'reed', ctr: 'cornet', strum: 'guitar B.duB.du', bass: 'R---5---', drums: 'b' },
      { s: 'A', lead: 'whistle', dbl: 'reed-12', arp: 'harp 2.3.4.3.', strum: 'guitar B.duB.du', bass: 'R---5-w-', drums: 'b', fill: 'f' },
      { s: 'C', lead: 'reed|cornet', arp: 'harp 02345432', bass: 'R-------', pad: 'strings', dyn: 0.88 },
      { s: 'B', lead: 'whistle', ctr: 'reed', strum: 'guitar B.duB.du', bass: 'R---5---', drums: 'a', fill: 'f' },
      { s: 'A', lead: 'glock|whistle', arp: 'harp 0.3.4.3.', bass: 'R---5---', drums: 'a', dyn: 0.85 },
      { s: 'A', lead: 'reed', har: 'whistle', ctr: 'cornet', strum: 'guitar B.duB.du', bass: 'R-5-3-w-', drums: 'b', fill: 'f' },
    ] },

  lane: { key: 'Amix', meter: 6, beat: 3, bpm: 108, level: 1.26, loop: 0, resume: 1, mix: { lead: 0.5, dbl: 0.16, har: 0.22, arp: 0.36, strum: 0.3, bass: 0.5, pad: 0.22, drums: 0.52, ctr: 0.26 },
    sec: {
      A: { ch: 'A | G | A | D | F#m | G | Em G | A', mel: 'A2e e2c | d2B G3 | A2e e2f | d3 d2e | c2e a2e | g2f d2B | G2B e2d | c3 A2z' },
      A2: { ch: 'A | G | A | D | F#m | G | Em G | A', mel: 'A2e e2c | d2B G3 | A2e a2g | f3 d2e | c2e a2e | g2f d2B | B2d g2B | A3 z2E' },
      B: { ch: 'D | A | Bm | F#m | G | D/F# | Em G | A', mel: 'f3 d2f | e3 c3 | d2c B2d | c2B A3 | B2d g2f | a2f d3 | e2g B2d | c2B A3' },
      C: { ch: 'A | A | G | G | D | D | A | Em', mel: 'e6 | c3 A3 | d6 | B3 G3 | f3 d3 | a3 f3 | e6 | g3 e3' },
    },
    drums: { a: { bod: 'X....x', bodh: '..o.o.' }, b: { bod: 'X..x.x/X..xo.', bodh: '.oo.o./.oo..x', tamb: 'o..o..' }, f: { bod: 'X.xX.x', bodh: '.x..x.', rim: '..x..x' } },
    form: [
      { s: 'A', lead: 'whistle', strum: 'guitar B.uD.u', bass: 'R--5--' },
      { s: 'A2', lead: 'whistle', strum: 'guitar B.uD.u', bass: 'R--5-w', drums: 'a', fill: 'f' },
      { s: 'B', lead: 'reed', arp: 'harp 2.4.3.', strum: 'guitar B.uD.u', bass: 'R--5--', drums: 'b' },
      { s: 'A2', lead: 'reed', dbl: 'whistle+0', strum: 'guitar B.uD.u', bass: 'R--5-w', drums: 'b', fill: 'f' },
      { s: 'C', lead: 'whistle|cornet', arp: 'harp 024354', bass: 'R-----', pad: 'strings', dyn: 0.85 },
      { s: 'A', lead: 'guitar+0|glock+0', arp: 'harp 0.3.4.', bass: 'R--5--', drums: 'a', fill: 'f', vol: { lead: 1.6 } },
      { s: 'B', lead: 'whistle', har: 'reed', strum: 'guitar B.uD.u', bass: 'R--5-w', drums: 'b' },
      { s: 'A2', lead: 'whistle', har: 'reed', strum: 'guitar D.uD.u', bass: 'R-R5-w', pad: 'strings', drums: 'b', fill: 'f', dyn: 1.05 },
    ] },

  wold: { key: 'F', meter: 6, beat: 2, bpm: 104, level: 1.33, loop: 1, resume: 1, enter: 1.6, leave: 1.6, mix: { lead: 0.52, dbl: 0.18, har: 0.24, arp: 0.42, bass: 0.5, pad: 0.34, drums: 0.3, ctr: 0.34 },
    sec: {
      I: { ch: 'F | F | G/F | G/F', mel: 'z6 | z6 | z6 | z6' },
      A: { ch: 'F | F | G/F | G/F | Dm | Dm | Bb | C | F | F | G/F | G/F | Bb | Am | Gm7 | C', mel: 'c4A2 | F4G2 | d4=B2 | G6 | A4d2 | f4e2 | d6 | c4G2 | c4A2 | f4a2 | g4d2 | =B4d2 | d4f2 | e4c2 | d4B2 | c4z2',
        ctr: 'F6 | A,6 | G6 | D6 | F6 | A6 | F6 | E6 | A6 | C6 | =B,6 | D6 | F6 | E6 | G6 | E6' },
      B: { ch: 'Dm | C | Bb | F/A | Gm | Dm | Bb | C | Dm | C | Bb | F | Gm | Am | Bb | C', mel: 'D4F2 | E4C2 | D4F2 | A4c2 | B4A2 | F4D2 | F2G2B2 | G6 | A4d2 | g4e2 | f4d2 | c4A2 | B4d2 | c4e2 | f4d2 | g4z2' },
      C: { ch: 'F | C/E | Dm | Bb | F | C/E | Bb | C', mel: 'z4a2 | g4e2 | f6 | d4z2 | z4c2 | e4g2 | f4d2 | c6' },
    },
    drums: { air: { swish: 'o.....', bodh: '....o.' }, ride: { bod: 'x.....', bodh: '..o.o.', swish: 'o.o.o.' } },
    form: [
      { s: 'I', arp: 'harp 012343/013454', pad: 'strings', dyn: 0.75 },
      { s: 'A', lead: 'whistle', arp: 'harp 012343/013454', bass: 'R-----', pad: 'strings' },
      { s: 'B', lead: 'reed', arp: 'harp 013432/024543', bass: 'R---5-', drums: 'air' },
      { s: 'A', lead: 'cornet|whistle', ctr: 'strings', arp: 'harp 012343/013454', bass: 'R---5-', pad: 'brass', drums: 'ride' },
      { s: 'C', lead: 'glock', arp: 'harp 024565/035654', pad: 'strings', dyn: 0.8 },
      { s: 'B', lead: 'whistle', har: 'reed', arp: 'harp 013432/024543', bass: 'R---5-', pad: 'strings', drums: 'ride' },
      { s: 'C', lead: 'reed|glock', arp: 'harp 012343', bass: 'R-----', pad: 'strings', dyn: 0.72 },
    ] },

  wold_night: { key: 'F#m', meter: 8, beat: 2, bpm: 62, level: 1.84, loop: 0, resume: 1, enter: 2.2, leave: 2, mix: { lead: 0.42, dbl: 0.14, arp: 0.34, bass: 0.42, pad: 0.36, ctr: 0.26, drums: 0.2 },
    sec: {
      A: { ch: 'F#m | D | A | E | F#m | D | Bm | C#m', mel: 'c3A c4 | d3c A4 | e6 c2 | B8 | c3A f4 | a3f d4 | d3c B4 | G4 c4' },
      B: { ch: 'D | E | C#m | F#m | Bm | A/C# | D | E', mel: 'f6 e2 | e4 B4 | e3d c4 | A8 | d3c B2d2 | c4 e4 | f3e d2A2 | B8' },
      R: { ch: 'F#m | Bm | D | C#m', mel: "z4 c'4 | z4 b4 | z2 a2 f4 | g8" },
    },
    drums: { hush: { bodh: '.....o../......oo', swish: 'o.......' } },
    form: [
      { s: 'A', lead: 'glock', arp: 'harp 0.2.4.3.', pad: 'strings' },
      { s: 'B', lead: 'whistle', arp: 'harp 02345432', bass: 'R-------', pad: 'strings' },
      { s: 'R', lead: 'glock', arp: 'harp 0..2..4.', pad: 'choir', dyn: 0.8 },
      { s: 'A', lead: 'reed|whistle', dbl: 'glock+12', arp: 'harp 0.2.4.3.', bass: 'R---5---', pad: 'strings', drums: 'hush' },
      { s: 'B', lead: 'glock|reed', arp: 'harp 02345432', bass: 'R-------', pad: 'strings', drums: 'hush' },
      { s: 'R', lead: 'whistle', arp: 'harp 0..2..4.', pad: 'strings', dyn: 0.75 },
    ] },

  city: { key: 'Bb', meter: 8, beat: 2, bpm: 112, swing: 0.58, level: 1.95, loop: 0, resume: 1, mix: { lead: 0.5, dbl: 0.18, har: 0.28, strum: 0.26, arp: 0.3, bass: 0.52, pad: 0.26, stab: 0.24, drums: 0.52, ctr: 0.32 },
    sec: {
      A: { ch: 'Bb | Eb | Bb | F7 | Gm | Eb | Cm F7 | Bb', mel: 'd3c B2F2 | G3A G2E2 | F2B2 d2f2 | e2c2 A4 | g3f d2B2 | e3d B2G2 | c2G2 A2c2 | B4 z4', ctr: 'D4 F4 | E4 B,4 | D4 B4 | A4 E4 | B4 G4 | G4 E4 | E4 E4 | D2F2 B2z2' },
      B: { ch: 'F/A | Gm | Eb | Bb/D | Cm | Gm | C7 | F7', mel: 'c4 A2c2 | B4 G4 | G2B2 e3d | d6 B2 | c2e2 g3e | d4 B2G2 | =e2c2 G2=e2 | f4 z2F2' },
      T: { key: 'Eb', ch: 'Eb | Bb/D | Cm | Gm | Ab | Eb/G | F7 | Bb', mel: 'e4 g4 | f4 d4 | e2d2 c4 | d4 B4 | c3A e4 | e2B2 G4 | =A2c2 f4 | d2c2 B4', ctr: 'G4 B4 | F4 B4 | G4 E4 | B,4 D4 | E4 C4 | B,4 E4 | C4 E4 | F4 D4' },
    },
    drums: { a: { kick: 'X...x...', snare: '..x...x.', hat: 'o.o.o.oo' }, b: { kick: 'X...x..o', snare: '..x..oxo', hat: 'x.o.x.o.', tamb: '..x...x.' }, soft: { swish: 'x...x...', brush: '..x...x.' }, f: { kick: 'X...X...', snare: 'x.xxxoxx', cym: '......x.' } },
    form: [
      { s: 'A', lead: 'cornet', stab: 'brass ..x...x.', bass: 'R---5---', drums: 'a' },
      { s: 'A', lead: 'cornet', har: 'cornet', ctr: 'reed', stab: 'brass ..x...x.', bass: 'R---5-w-', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'reed', strum: 'guitar B.d.B.d.', bass: 'R---5---', pad: 'strings', drums: 'soft' },
      { s: 'A', lead: 'cornet|whistle', dbl: 'glock+12', stab: 'brass ..x...x.', bass: 'R-5-3-w-', drums: 'b', fill: 'f' },
      { s: 'T', lead: 'reed', ctr: 'cornet', arp: 'harp 02343432', bass: 'R---5---', drums: 'soft', dyn: 0.88 },
      { s: 'T', lead: 'whistle', har: 'reed', ctr: 'brass', arp: 'harp 02343432', bass: 'R---5-w-', drums: 'a', fill: 'f' },
      { s: 'B', lead: 'cornet', stab: 'brass ..x...x.', bass: 'R---5---', drums: 'a' },
      { s: 'A', lead: 'cornet', dbl: 'whistle+12', har: 'cornet', ctr: 'reed', stab: 'brass ..x...x.', bass: 'R-5-3-w-', drums: 'b', fill: 'f', dyn: 1.06 },
    ] },

  interior: { key: 'C', meter: 6, beat: 2, bpm: 94, swing: 0.54, level: 1.88, loop: 0, resume: 1, enter: 0.6, leave: 0.6, mix: { lead: 0.44, dbl: 0.14, har: 0.2, arp: 0.34, strum: 0.3, bass: 0.48, pad: 0.24, drums: 0.24 },
    sec: {
      A: { ch: 'C | Em | F | C/E | Am | Dm | F | G', mel: 'E4G2 | B4G2 | A2G2F2 | G6 | c4B2 | A4F2 | A2c2d2 | B4G2' },
      A2: { ch: 'C | Em | F | C/E | F | G | C | C', mel: 'E4G2 | B4d2 | A2F2c2 | G6 | A4c2 | B2A2D2 | C6 | z2E2G2' },
      B: { ch: 'Am | Em | F | C | Dm | Am | D7 | G', mel: 'c4e2 | B4G2 | A4c2 | G6 | F4A2 | E4A2 | ^F2A2c2 | B2d2z2' },
    },
    drums: { a: { swish: 'x.....', brush: '..o.o.' }, b: { swish: 'x...o.', brush: '..x.o.', kick: 'x.....' } },
    form: [
      { s: 'A', lead: 'guitar+12', strum: 'guitar B.d.d.', bass: 'R-----', vol: { lead: 1.9 } },
      { s: 'A2', lead: 'reed', strum: 'guitar B.d.d.', bass: 'R---5-', drums: 'a' },
      { s: 'B', lead: 'reed', arp: 'harp 023432', bass: 'R---5-', pad: 'strings', drums: 'a' },
      { s: 'A2', lead: 'whistle|glock+12', strum: 'guitar B.d.d.', bass: 'R---5-', drums: 'b' },
      { s: 'A', lead: 'glock+12', arp: 'harp 0.3.4.', bass: 'R-----', dyn: 0.85 },
      { s: 'A2', lead: 'reed', har: 'reed', strum: 'guitar B.d.d.', bass: 'R---5-', drums: 'b' },
    ] },

  battle_wild: { key: 'Bm', meter: 8, beat: 2, bpm: 150, level: 1.53, loop: 1, enter: 0.04, leave: 0.5, mix: { lead: 0.46, dbl: 0.2, har: 0.24, strum: 0.32, bass: 0.5, pad: 0.24, riff: 0.42, stab: 0.26, drums: 0.72 },
    sec: {
      I: { ch: 'Bm | Bm F#', mel: 'z4 B2 c2 | d2 e2 f4', riff: 'B,2z2 B,2z2 | F,2z2 F,2^A,2' },
      A: { ch: 'Bm | Bm | G | A | Bm | D | Em | F#', mel: 'B2FB dBFB | d2cB F2B2 | G2BG dGBd | c2BA E2A2 | B2FB dBFB | d2fd a2f2 | g2fe B2e2 | f2^ef c2^A2' },
      A2: { ch: 'Bm | Bm | G | A | Bm | D | Em F# | Bm', mel: 'B2FB dBFB | d2cB F2B2 | G2BG dGBd | c2BA E2A2 | B2FB dBFB | d2fd a2f2 | g2e2 f2^a2 | b4 z2F2' },
      B: { ch: 'G | A | Bm | F#m | G | A | D | F#', mel: 'd4 B2d2 | e4 c2e2 | f3e d2B2 | c4 A4 | B2d2 g4 | a2g2 e2c2 | f4 d4 | c4 ^A2c2' },
      C: { ch: 'Bm | Bm | Em | Em | G | A | F# | F#', mel: 'z8 | z4 f4 | z8 | z4 g4 | d3d B2G2 | e3e c2A2 | f2^e2 f2^g2 | f4 z4', riff: 'B,3B, D2E2 | F4 E2D2 | E3E G2A2 | B4 A2G2 | G,3G, B,2D2 | A,3A, C2E2 | F,3F, ^A,2C2 | F4 E2C2' },
    },
    drums: { a: { bod: 'X..x..x.', bodh: '.oo.xo.o', hat: 'o.o.o.o.' }, b: { bod: 'X..x..x.', bodh: '.oo.xo.o', snare: '..x...x.', kick: 'X...x...', tamb: 'o.x.o.x.' }, c: { bod: 'X..X..X./X..X..xx', rim: '..x..x..', kick: 'X.......' }, f: { bod: 'X.xXx.xX', bodh: '.x..xx..', snare: 'x..x..xx', cym: '......x.' } },
    form: [
      { s: 'I', lead: 'reed', riff: 'lowbrass', drums: 'c' },
      { s: 'A', lead: 'reed', strum: 'guitar B.uDu.Du', bass: 'R-R-5-R-', drums: 'a' },
      { s: 'A2', lead: 'reed', dbl: 'whistle+0', strum: 'guitar B.uDu.Du', bass: 'R-R-5-w-', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'cornet', pad: 'strings', strum: 'guitar D.uDu.Du', bass: 'R-R-5-R-', drums: 'b', fill: 'f' },
      { s: 'C', lead: 'whistle', riff: 'lowbrass', drums: 'c', fill: 'f' },
      { s: 'A', lead: 'whistle|reed', har: 'reed', strum: 'guitar B.uDu.Du', bass: 'R-R-5-R-', drums: 'b' },
      { s: 'A2', lead: 'whistle|cornet', har: 'reed', strum: 'guitar B.uDu.Du', bass: 'R-R-5-w-', stab: 'brass X..x..x.', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'cornet', dbl: 'whistle+12', har: 'cornet', pad: 'strings', strum: 'guitar D.uDu.Du', bass: 'R-R-5-w-', drums: 'b', fill: 'f', dyn: 1.06 },
    ] },

  battle_trainer: { key: 'Edor', meter: 8, beat: 2, bpm: 158, level: 1.57, loop: 1, enter: 0.04, leave: 0.5, mix: { lead: 0.46, dbl: 0.18, har: 0.26, strum: 0.3, bass: 0.52, pad: 0.24, riff: 0.4, stab: 0.3, drums: 0.74 },
    sec: {
      I: { ch: 'Em | Em | A | B', mel: 'z8 | z4 z2B2 | c2z2 e2z2 | ^d2z2 f4', riff: 'E,2z2 E,z G,2 | E,2z2 E,z D,2 | A,2z2 A,z E,2 | B,2z2 B,z ^D2' },
      A: { ch: 'Em | A | Em | D | Em | A | G D | Em', mel: 'E3G3 B2 | A3c3 e2 | B3G3 E2 | F2D2 A2d2 | E3G3 B2 | c3e3 a2 | g2d2 f2d2 | e4 z4' },
      B: { ch: 'C | D | Em | G | C | D | B | B7', mel: '=c3B G2E2 | d3A F2A2 | g3f e2B2 | d6 B2 | e3d =c2G2 | f3e d2A2 | ^d3f b4 | a2f2 ^d2B2' },
      C: { ch: 'Em | Em | D | D | C | C | B | B7', mel: 'e2ze z2B2 | e2ze g4 | d2zd z2A2 | d2zd f4 | =c2zc z2G2 | e2ze g4 | f2zf b2f2 | ^d4 z4' },
    },
    drums: { a: { kick: 'X..x..X.', snare: '..x...x.', hat: 'o.o.o.o.' }, b: { kick: 'X..x..X.', snare: '..X...X.', tamb: 'o.x.o.x.', bod: 'x..x..x.' }, call: { stomp: 'X..X..x.', clap: '...x..x.' }, f: { kick: 'X..X..X.', snare: 'x.xx.xxx', cym: '......x.' } },
    form: [
      { s: 'I', lead: 'cornet', riff: 'lowbrass', drums: 'call' },
      { s: 'A', lead: 'cornet', strum: 'guitar D..D..D.', bass: 'R--R--5-', drums: 'a' },
      { s: 'A', lead: 'cornet', har: 'reed', strum: 'guitar D..D..Du', bass: 'R--R--w-', stab: 'brass X..x..x.', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'reed|whistle', pad: 'brass', strum: 'guitar B.uDu.Du', bass: 'R-R-5-R-', drums: 'b' },
      { s: 'C', lead: 'cornet', har: 'cornet', bass: 'R--R--R-', drums: 'call', fill: 'f' },
      { s: 'A', lead: 'reed', dbl: 'whistle+12', strum: 'guitar D..D..Du', bass: 'R--R--w-', drums: 'a', fill: 'f' },
      { s: 'C', lead: 'whistle|cornet', har: 'reed', strum: 'guitar D..D..Du', bass: 'R--R--R-', stab: 'brass X..x..x.', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'cornet', dbl: 'whistle+12', pad: 'brass', strum: 'guitar B.uDu.Du', bass: 'R-R-5-w-', drums: 'b', fill: 'f', dyn: 1.06 },
    ] },

  battle_gym: { key: 'Gm', meter: 8, beat: 2, bpm: 138, level: 1.7, loop: 1, resume: 1, enter: 0.05, leave: 0.5, mix: { lead: 0.5, dbl: 0.18, har: 0.26, strum: 0.26, bass: 0.5, pad: 0.3, riff: 0.42, stab: 0.3, drums: 0.62, ctr: 0.3 },
    sec: {
      I: { ch: 'Gm | Gm | Eb | D', mel: 'z8 | z8 | z4 z2G2 | A2z A d4', riff: 'G,2zG, B,2C2 | D4 C2B,2 | E,2zE, G,2B,2 | D,4 ^F,2A,2' },
      A: { ch: 'Gm | Eb | Bb | F | Gm | Eb | Cm | D', mel: 'G2zG B2d2 | g3f e2B2 | d3c B2F2 | A2c2 f4 | G2zG B2d2 | g3a b2g2 | e3d c2e2 | d3c A2^F2' },
      B: { ch: 'Eb | F | Bb | Gm | Eb | F | D/F# | Gm', mel: 'g4 e2B2 | c4 f4 | f3d B4 | d4 B2G2 | g4 e2g2 | a4 c2f2 | ^f3a d4 | g4 z4', ctr: 'B4 G4 | A4 F4 | B4 F4 | G4 D4 | B4 G4 | c4 A4 | A4 ^F4 | B4 G4' },
      C: { ch: 'Gm | Gm | F | F | Eb | Eb | D | D7', mel: 'z4 d2z2 | z4 g4 | z4 c2z2 | z4 f4 | z4 B2z2 | z4 e4 | d2zd d2=e2 | ^f4 z4', riff: 'G,2zG, B,2C2 | D4 C2B,2 | F,2zF, A,2C2 | F4 C2A,2 | E,2zE, G,2B,2 | E4 B,2G,2 | D,2zD, ^F,2A,2 | D4 C2A,2' },
    },
    drums: { a: { kick: 'X...X..x', snare: '..X...X.', hat: 'o.o.o.o.' }, b: { kick: 'X...X..x', snare: '..X...X.', clap: '..x...x.', tamb: 'o.o.o.o.', bod: 'x..x..x.' }, terrace: { stomp: 'X..X....', clap: '......x./.....xx.', big: 'x.......' }, f: { kick: 'X...X...', snare: 'x.xxx.xx', tom: '..x..x..', cym: '......x.' } },
    form: [
      { s: 'I', lead: 'cornet', riff: 'lowbrass', drums: 'terrace' },
      { s: 'A', lead: 'cornet', stab: 'brass X..x..x.', bass: 'R-R-R-5-', drums: 'a' },
      { s: 'A', lead: 'cornet', har: 'cornet', strum: 'guitar D.uDu.Du', bass: 'R-R-R-w-', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'choir', dbl: 'cornet+0', ctr: 'brass', bass: 'R-R-5-R-', drums: 'b', fill: 'f' },
      { s: 'C', lead: 'cornet', riff: 'lowbrass', drums: 'terrace', fill: 'f' },
      { s: 'A', lead: 'reed|whistle', har: 'cornet', strum: 'guitar D.uDu.Du', bass: 'R-R-R-5-', drums: 'a', fill: 'f' },
      { s: 'B', lead: 'cornet', dbl: 'whistle+12', ctr: 'reed', pad: 'choir', bass: 'R-R-5-w-', drums: 'b' },
      { s: 'B', lead: 'cornet', dbl: 'choir+0', har: 'cornet', pad: 'brass', bass: 'R-R-5-w-', drums: 'b', fill: 'f', dyn: 1.08 },
    ] },

  battle_surge: { key: 'Cm', meter: 8, beat: 2, bpm: 138, level: 1.33, loop: 0, follow: 1, enter: 0.02, leave: 0.6, mix: { lead: 0.5, dbl: 0.2, har: 0.28, bass: 0.6, pad: 0.32, riff: 0.6, stab: 0.36, drums: 0.52, arp: 0.2 },
    sec: {
      A: { ch: 'Cm | Cm | Ab | Ab | Fm | Fm | G | G7', mel: 'E4 G4 | d6 c2 | A8 | G4 E4 | F4 A4 | e6 d2 | d4 =B4 | G8', riff: 'C,3C, E,2F,2 | G,4 F,2E,2 | A,,3A,, C,2D,2 | E,4 C,2A,,2 | F,3F, A,2B,2 | C4 B,2A,2 | G,3G, =B,2D2 | G,4 F,2D,2' },
      B: { ch: 'Ab | Bb | Cm | Eb/G | Ab | Bb | G | G7', mel: 'c6 e2 | d6 f2 | e4 d2c2 | B8 | c4 e4 | f6 d2 | g4 =B4 | d8', riff: 'A,,4 A,,2C,2 | B,,4 B,,2D,2 | C,4 G,2C,2 | G,,4 B,,2G,,2 | A,,4 C,2E,2 | B,,4 D,2F,2 | G,3G, F,2D,2 | G,,2=B,,2 D,2F,2' },
    },
    drums: { h: { big: 'X.....x./X..x....', snare: '....X...', clap: '....x...', hat: 'o.o.o.o.' }, h2: { big: 'X..x..x./X..x....', snare: '....X...', clap: '....X...', stomp: 'X.......', tamb: '..o...o.', hat: 'x.o.x.o.' }, f: { big: 'X..X..x.', tom: '..x.xxxx', snare: '....X.xx', cym: '......x.' } },
    form: [
      { s: 'A', lead: 'cornet', riff: 'lowbrass', pad: 'choir', drums: 'h', fill: 'f' },
      { s: 'B', lead: 'choir', dbl: 'cornet+0', riff: 'lowbrass', stab: 'brass X..x..x.', drums: 'h2', fill: 'f' },
      { s: 'A', lead: 'cornet', har: 'cornet', riff: 'lowbrass', pad: 'choir', arp: 'harp 5454545454545454', drums: 'h2', fill: 'f' },
      { s: 'B', lead: 'cornet', dbl: 'whistle+12', har: 'brass', riff: 'lowbrass', pad: 'choir', drums: 'h2', fill: 'f', dyn: 1.05 },
    ] },

  raid: { key: 'Fm', meter: 6, beat: 3, bpm: 122, level: 1.15, loop: 1, enter: 0.3, leave: 0.8, mix: { lead: 0.5, dbl: 0.24, har: 0.26, arp: 0.24, bass: 0.5, pad: 0.34, riff: 0.5, stab: 0.32, drums: 0.56 },
    sec: {
      I: { ch: 'Fm | Fm | Gb/F | Fm | Fm | Fm | Gb/F | C', mel: 'z6 | z6 | z6 | z6 | F6 | c6 | _d6 | c3 =e3', riff: 'F,3 F,2F, | A,3 F,3 | _G,3 G,2F, | F,6 | F,3 F,2F, | A,3 C3 | _G,3 G,2F, | C,3 =E,3' },
      A: { ch: 'Fm | Fm | Gb | Fm | Db | Eb | Fm | C', mel: 'F3 c3 | A3 F3 | _G3 d3 | c6 | d3 f3 | e3 B3 | A3 c3 | G3 =E3', riff: 'F,3 F,2A, | C2A, F,3 | _G,3 G,2B, | A,2G, F,3 | D,3 D,2F, | E,3 G,2B, | F,3 A,2F, | C,3 =E,2G,' },
      B: { ch: 'Bbm | Fm | Db | C | Bbm | Fm | Gb | C', mel: 'd2c B2d | c2A F3 | A2d f2a | g2=e c3 | d2c B2f | a2f c3 | b2_g d3 | g3 =e3' },
      C: { ch: 'Fm | Eb | Db | C | Fm | Eb | Db C | Fm', mel: 'f6 | g3 e3 | a3 f3 | =e6 | c2f a2c\' | b2g e3 | f2d =e2g | f6' },
    },
    drums: { deep: { big: 'X...../x..x..', bodh: '...o.o' }, run: { bod: 'X.xx.x/X.xxox', bodh: '.x..x.', big: 'X.....' }, hunt: { big: 'X..x..', bod: 'X.xX.x/XxxX.x', bodh: '.x..x.', tamb: 'x..x..', snare: '...x..' }, f: { big: 'X.X.X.', tom: 'xxxxxx', cym: '....x.' } },
    form: [
      { s: 'I', lead: 'choir', riff: 'lowbrass', drums: 'deep', dyn: 0.9 },
      { s: 'A', lead: 'choir', dbl: 'cornet+0', riff: 'lowbrass', drums: 'run', fill: 'f' },
      { s: 'B', lead: 'reed', strum: 'guitar D.uD.u', bass: 'R-R5-R', drums: 'run' },
      { s: 'A', lead: 'cornet', har: 'brass', riff: 'lowbrass', pad: 'choir', drums: 'hunt', fill: 'f' },
      { s: 'C', lead: 'whistle|reed', har: 'reed', pad: 'choir', bass: 'R--R-w', arp: 'harp 024543', drums: 'run' },
      { s: 'B', lead: 'reed', dbl: 'whistle+12', stab: 'brass X..x.x', bass: 'R-R5-w', drums: 'hunt', fill: 'f' },
      { s: 'I', lead: 'choir', riff: 'lowbrass', drums: 'deep', dyn: 0.85, fill: 'f' },
      { s: 'C', lead: 'cornet', dbl: 'whistle+12', pad: 'choir', bass: 'R-R5-w', stab: 'brass X..x.x', drums: 'hunt', fill: 'f', dyn: 1.06 },
    ] },

  victory: { key: 'Eb', meter: 8, beat: 2, bpm: 124, swing: 0.56, level: 1.78, loop: 1, enter: 0.02, leave: 0.9, mix: { lead: 0.52, dbl: 0.2, har: 0.28, strum: 0.28, arp: 0.3, bass: 0.52, pad: 0.28, stab: 0.28, drums: 0.62, ctr: 0.3 },
    sec: {
      F: { ch: 'Eb | Ab | Bb | Eb', mel: 'G2B2 f3e | c4 B4 | F2z F G2A2 | G4 z4' },
      A: { ch: 'Eb | Ab | Bb | Eb/G | Cm | Ab | Fm Bb | Eb', mel: 'G2B2 f3e | c4 B4 | F3G A2F2 | G6 B2 | c2e2 g3f | e4 c4 | A2c2 d2f2 | e4 z4', ctr: 'E4 B,4 | E4 C4 | D4 D4 | E4 E4 | G4 E4 | C4 E4 | F4 F4 | G2B2 e2z2' },
      B: { ch: 'Cm | Gm | Ab | Eb | Fm | Cm | F7 | Bb', mel: 'e3d c2G2 | B4 G4 | c3B A2c2 | B6 G2 | A2c2 f3e | g4 e4 | =A2c2 e2c2 | d4 B2z2' },
    },
    drums: { fan: { kick: 'X.......', snare: 'x.xxx...', cym: 'x......./......../......../........' }, a: { kick: 'X...x...', brush: '..x...x.', tamb: 'o.o.o.o.' }, b: { kick: 'X...x..x', snare: '..x...x.', clap: '..x...x.', tamb: 'o.x.o.x.' }, f: { kick: 'X...X...', snare: 'x.xxx.xx', cym: '......x.' } },
    form: [
      { s: 'F', lead: 'cornet', har: 'cornet', pad: 'brass', bass: 'R-----R-', drums: 'fan', dyn: 1.08 },
      { s: 'A', lead: 'whistle', strum: 'guitar B.duB.du', bass: 'R---5---', drums: 'a' },
      { s: 'A', lead: 'cornet', har: 'reed', ctr: 'brass', strum: 'guitar B.duB.du', bass: 'R---5-w-', drums: 'b', fill: 'f' },
      { s: 'B', lead: 'reed', arp: 'harp 02343432', bass: 'R---5---', pad: 'strings', drums: 'a' },
      { s: 'A', lead: 'whistle|cornet', dbl: 'glock+12', har: 'reed', stab: 'brass ..x...x.', bass: 'R-5-3-w-', drums: 'b', fill: 'f' },
    ] },

  final: { key: 'Am', meter: 8, beat: 2, bpm: 148, level: 1.55, loop: 1, resume: 1, enter: 0.05, leave: 0.6, mix: { lead: 0.52, dbl: 0.22, har: 0.26, strum: 0.28, bass: 0.5, pad: 0.3, riff: 0.42, stab: 0.3, drums: 0.74, ctr: 0.32, arp: 0.26 },
    sec: {
      I: { ch: 'Am | F | G | E', mel: 'z8 | z8 | z4 z2B2 | ^G2zB e4', riff: 'A,2zA, C2D2 | F,2zF, A,2C2 | G,2zG, B,2D2 | E,2zE, ^G,2B,2' },
      V: { ch: 'Am | F | C | G | Am | F | Dm | E', mel: 'A2cA e2c2 | f3e c2A2 | G2c2 e3d | B4 d4 | A2cA e2a2 | a3g f2c2 | d2f2 a2f2 | ^g4 e4' },
      P: { ch: 'F | G | E | E7', mel: 'A4 c2f2 | g4 d2B2 | ^G2B2 e2^g2 | b4 z4' },
      C: { key: 'A', ch: 'A | D | E | F#m | D | A/C# | Bm | E | A | D | E | F#m | D | E | A | A', mel: 'c2e2 b3a | f4 e4 | B4 c2d2 | c6 A2 | f2a2 a3f | e4 c4 | d3c B2d2 | e4 B4 | c2e2 b3a | f4 e4 | B4 c2d2 | c6 A2 | f2a2 b2a2 | g3f e2B2 | c3B A4 | A4 z4',
        ctr: 'A4 E4 | A4 F4 | G4 E4 | F4 C4 | A4 F4 | A4 E4 | F4 D4 | G4 E4 | A4 E4 | A4 F4 | G4 E4 | F4 C4 | A4 d4 | B4 G4 | E4 C4 | E4 z4' },
      T: { key: 'A', ch: 'F#m | D | A | E | F#m | D | Bm | E', mel: 'f4 c4 | d4 A4 | c4 e4 | B6 z2 | a4 f4 | f4 d4 | d2c2 B2d2 | e8', riff: 'F,2zF, A,2B,2 | D,2zD, F,2A,2 | A,2zA, C2E2 | E,2zE, G,2B,2 | F,2zF, A,2C2 | D,2zD, F,2A,2 | B,,2zB,, D,2F,2 | E,2zE, G,2B,2' },
    },
    drums: { a: { kick: 'X..x..X.', snare: '..X...X.', hat: 'o.o.o.o.', bod: 'x..x..x.' }, b: { kick: 'X..xX..x', snare: '..X...X.', clap: '..x...x.', tamb: 'o.x.o.x.', hat: 'x.o.x.o.' }, march: { snare: 'x.xxx.xx', big: 'X...x...', cym: 'o.......' }, terrace: { stomp: 'X..X..X.', clap: '..x..x.x/..x..x..' }, f: { kick: 'X.X.X.X.', snare: 'x.xxxxxx', tom: '..x..x..', cym: '......x.' } },
    form: [
      { s: 'I', lead: 'cornet', riff: 'lowbrass', drums: 'terrace' },
      { s: 'V', lead: 'cornet', strum: 'guitar D.uDu.Du', bass: 'R-R-R-5-', drums: 'a' },
      { s: 'V', lead: 'reed', dbl: 'whistle+0', har: 'cornet', strum: 'guitar D.uDu.Du', bass: 'R-R-R-w-', stab: 'brass X..x..x.', drums: 'a', fill: 'f' },
      { s: 'P', lead: 'cornet', har: 'cornet', pad: 'choir', bass: 'R-R-R-R-', drums: 'march' },
      { s: 'C', lead: 'cornet', dbl: 'whistle+0', ctr: 'brass', strum: 'guitar D.uDu.Du', pad: 'strings', bass: 'R-R-5-w-', drums: 'b', fill: 'f', dyn: 1.05 },
      { s: 'T', lead: 'choir', dbl: 'reed+0', riff: 'lowbrass', drums: 'terrace', fill: 'f', dyn: 0.95 },
      { s: 'V', lead: 'whistle|cornet', har: 'reed', arp: 'harp 0234234202342342', bass: 'R-R-R-w-', drums: 'a', fill: 'f' },
      { s: 'P', lead: 'cornet', har: 'cornet', pad: 'choir', bass: 'R-R-R-R-', drums: 'march' },
      { s: 'C', lead: 'cornet', dbl: 'whistle+0', har: 'choir', ctr: 'brass', strum: 'guitar D.uDu.Du', pad: 'strings', bass: 'R-R-5-w-', drums: 'b', fill: 'f', dyn: 1.1 },
    ] },

  sorrow: { key: 'Ab', meter: 6, beat: 2, bpm: 68, level: 1.4, loop: 0, enter: 0.8, leave: 1.6, mix: { lead: 0.5, dbl: 0.14, har: 0.2, arp: 0.4, bass: 0.44, pad: 0.36, ctr: 0.3 },
    sec: {
      A: { ch: 'Ab | Eb/G | Fm | Db | Ab/C | Dbm | Eb | Eb7', mel: 'c4e2 | B4G2 | A4c2 | F6 | e4c2 | _f4d2 | e4d2 | B6', ctr: 'E6 | E4D2 | C6 | D4C2 | C4E2 | D4_F2 | E4F2 | G6' },
      B: { ch: 'Fm | Cm | Db | Ab | Bbm | Fm | Db Eb | Ab', mel: 'a4g2 | g4e2 | f4d2 | e6 | d4f2 | c4A2 | F3 G3 | A6', ctr: 'c6 | G6 | A6 | A4E2 | F6 | A4F2 | D3 E3 | C3 E3' },
    },
    drums: {},
    form: [
      { s: 'A', lead: 'reed', arp: 'harp 012343' },
      { s: 'B', lead: 'whistle', arp: 'harp 013432', pad: 'strings', bass: 'R-----' },
      { s: 'A', lead: 'cornet|reed', ctr: 'strings', arp: 'harp 012343', bass: 'R-----' },
      { s: 'B', lead: 'reed', dbl: 'glock+12', ctr: 'strings', arp: 'harp 013454', pad: 'strings', bass: 'R---5-' },
    ] },
};
export const TRACKS = Object.keys(SONGS);
