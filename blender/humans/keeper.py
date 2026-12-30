import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# The Wayside Keeper: plum apron with a brass bell clasp, a towering bun skewered with wooden pins, one silver streak, rolled cream sleeves, marigold neckerchief.
SKIN, HAIR, GREY, CREAM, CREAMD, PLUM, PLUMD, DOVE, DOVED, BRASS, BRASSD, SHOE = '#D0916A', '#673A48', '#F0E6EC', '#FFF3DE', '#EFDCBB', '#8A3F74', '#6B2D5B', '#B9AFD0', '#9486B4', '#EDB53F', '#C98A26', '#5B3348'
m = cast('keeper', 1.66, SKIN, iris='#7A4A6A', brow='#4E2A36', eye=.0288, tall=1.12, lid=.17, tilt=-.02, lash=2, mouth='smile', mouth_w=.028, blush=.46, kh=1.08, girth=1.08, lx=.074, cheek=1.10, jaw=.98, tris=820, brow_kw=dict(th=.0085, arch=.011, tilt=-.14, y=1.368)); S, H, k, h = m.S, m.H, m.kb, m.h
paws(m, fore=.18, tris=540); shoe(m, SHOE, top=.11, lace='#D9C6E6', tris=360); legs(m, '#7B7197', r=(.064, .050, .042), to=.10, tris=150)
SK = [(.24, .212, .194), (.45, .186, .166), (.65, .152, .126), (.76, .130, .104)] + FEM[3:]; t = top(m, CREAM, FEM, y0=.80, tris=760); sleeves(t, m, (.055, .058, .054), to=.215); cuff(t, m, .184, .226, .061, CREAMD)
sk = skirt(m, DOVE, SK, .25, .81, tris=600); g0 = folds(m, .0085, 10, .26, .72); sk.bump = lambda P: g0(P) * sstep(.10, -.02, P[:, 2]); sk.paint(DOVED, m.bf(lambda x, y, z: y - .285))
panel(m, SK, .335, .835, lambda y: .132 + .046 * np.clip((.82 - y) / .45, 0, 1), 10, 8, lambda i, j: PLUMD if j == 0 else PLUM, d=.013); panel(m, SK, .82, 1.000, (.092, .078), 6, 4, lambda i, j: PLUMD if j == 3 else PLUM, d=.011, wfn=shell_w(t)); belt(m, SK, .803, .843, PLUMD, d=.014)
strap_ = Puff(t, .005)
for s in (1, -1): strap(m, strap_, [S(.068 * s, .985, .12), S(.078 * s, 1.05, .09), S(.080 * s, 1.080, 0), S(.052 * s, 1.03, -.10), S(-.018 * s, .92, -.11), S(-.055 * s, .84, -.11)], .013 * k, .005 * k, PLUM, n=15)
tied(m, around(m, SK, .824, 180, .018 * k), .098, PLUM, PLUMD, tails=.19); panel(m, SK, .535, .635, (.066, .072), 4, 3, lambda i, j: PLUMD if j == 2 else '#A25A8C', d=.022)
c = S(0, .905, .128); m.lathe('chest', c, [(q * k, y * k) for q, y in ((0, .054), (.012, .052), (.018, .036), (.022, .014), (.034, 0), (.029, -.004), (0, -.004))], BRASS, seg=12); blob(m, 'chest', V(*c) + V(0, -.008, 0) * k, .0085 * k, BRASSD, seg=6, rows=5); ring(m, 'chest', V(*c) + V(0, .060, 0) * k, (0, 0, 1), .009 * k, .0028 * k, BRASSD, seg=10, ts=4)
kerchief(m, Stack(t), BRASS, BRASSD, drop=.080, w=.050)
# hair swept up into the bun: a combed volume, then rolls laid back from the brow, one of them silver
G = shades(HAIR, .42, .22); L = comb(m, G); GP = V(0, 1.500, -.062); streak = lambda x0, w: field(lambda x, y, z: np.maximum(np.abs(x - x0 * np.clip((1.500 - y) / .10, 0, 1.3)) - w * (.35 + .65 * np.clip((1.500 - y) / .09, 0, 1)), .0 - z))
hr = crop(m, HAIR, .004, 24, .0085, tuple(GP), temple=.050, brow=1.414, arc=1.3, side=.004, tris=780, extra=[((0, 1.436, .046), (.112, .054, .078), (-14, 0, 0))]); hr.paint(GREY, streak(.044, .0185))
for s in (1, -1): L([hp(64 * s, 1.392, 1.02), hp(62 * s, 1.340, 1.04), hp(61 * s, 1.290, .99), hp(53 * s, 1.238, 1.06)], .0125, wide=.4, tip=1.8, th=.6, n=7)
bn = ridged(m, 'bun', HAIR, [((0, 1.560, -.058), (.098, .078, .094))], (0, 1.560, -.058), (0, 1.68, -.040), 11, .011, tris=440); loop(m, 'head', h.w((0, 1.497, -.050)), (.070 * h.q, .068 * h.q), (.017 * h.q, .017 * h.q), (-10, 0, 0), '#4E2A36', seg=16, ts=6)
m.leaf('head', h.w((.052, 1.496, .012)), h.w((.020, 1.628, -.014)), .042 * h.q, GREY, thick=.020 * h.q, up=(.2, 0, 1), shape=.5, n=7, bend=.16)
for a, b in (((-.158, 1.612, -.010), (.118, 1.512, -.090)), ((.158, 1.626, -.010), (-.118, 1.508, -.090))): pipe(m, 'head', [h.w(a), h.w(b)], .0074 * h.q, '#E3B06A', n=2, smooth=False); blob(m, 'head', h.w(a), .0155 * h.q, BRASS, seg=8, rows=5)
m.save('humans')
