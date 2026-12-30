import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Hay-cart, used as the starter table: a clear run of deck along the front (+z) with three turned cups for tether orbs, hay heaped behind.
p = Prop('hay_cart'); rng = np.random.default_rng(6); Y = .90
for i in range(5): slab(p, [WOOD_L, WOOD][i % 2], (0, Y, .56 - i * .28), (1.30, .030, .134), .010)
for z in (.52, -.52): beam(p, WOOD_D, (-1.28, Y - .10, z), (2.55, Y - .10 - (.10 if z else 0), z * .82), .075, .11, .018)
for x in (-1.05, 0, 1.05): beam(p, WOOD_D, (x, Y - .055, -.62), (x, Y - .055, .62), .08, .05, .010)
beam(p, WOOD_D, (0, .43, -.72), (0, .43, .72), .10, .10, .02)
for z in (.74, -.74): cartwheel(p, (0, .43, z), .43, .085, 8, seg=16)
[beam(p, WOOD_D, (dx, .46, z), (dx * 1.6, Y - .12, z), .06, .06, .01) for z in (.52, -.52) for dx in (-.10, .10)]
[beam(p, WOOD, (2.10, 0, z * .84), (2.05, Y - .20, z * .84), .055, .055, .012) for z in (.52, -.52)]; beam(p, WOOD, (2.10, .32, -.45), (2.10, .32, .45), .04, .05, .008)
for x in (-1.27, 1.27): 
    for z in (-.60, -.02): beam(p, WOOD_D, (x, Y, z), (x + (.12 if x > 0 else -.12), Y + .62, z - .02), .055, .055, .012)
    for y in (.26, .50): beam(p, WOOD, (x + (.055 if x > 0 else -.055) * y / .26, Y + y, -.68), (x + (.055 if x > 0 else -.055) * y / .26, Y + y, .04), .030, .075, .008)
beam(p, WOOD, (-1.30, Y + .30, -.66), (1.30, Y + .30, -.66), .03, .09, .01)
hay = [ball((-.62, Y + .16, -.36), (.62, .44, .34)), ball((.10, Y + .26, -.40), (.66, .56, .34)), ball((.78, Y + .14, -.36), (.52, .40, .32)), ball((0, Y + .02, -.34), (1.18, .22, .34))]; h0, h1, h2 = hexlin('#E8C35F'), hexlin('#F4DA86'), hexlin('#C2923C')
sculpt(p, 'plain_FFFFFF', hay, k=.22, res=.045, tris=620, disp=lambda P: .034 * np.sin(P[:, 0] * 12 + P[:, 1] * 5) * np.cos(P[:, 1] * 11 - P[:, 2] * 7) + .020 * np.sin(P[:, 0] * 27 - P[:, 1] * 19), floor=Y + .02, tint=lambda P, N: mix(mix(np.tile(h0, (len(P), 1)), h1, sstep(.4, .95, N[:, 1])), h2, sstep(Y + .30, Y + .02, P[:, 1]) * .8))
for i in range(30):   # loose straw in three courses, so the heap has a grain and a ragged crest
    row, j = divmod(i, 10); x = -1.0 + .222 * j + .07 * (row % 2); top = Y + .22 + .50 * math.exp(-((x - .1) / .52) ** 2); y = top * [1.0, .80, .60][row] + Y * [0, .20, .40][row] + .03; z = [-.36, -.13, -.05][row]; cards(p, LEAF(['F0D27A', 'E3B853', 'D9A945'][row]), [V(x, y, z)], [norm(V(.35 * (-1) ** i, .25 + .2 * (row == 0), 1))], [norm(V(x * .3, 1, .55))], [[.36, .34, .32][row]], 'blade', rng, [norm(V(.35 * (-1) ** (i + row), 1 if row == 0 else -.9, .25))])
ribbon(p, CREAM, [(-1.02, Y + .036, .33), (0, Y + .036, .33), (1.02, Y + .036, .33)], [.44], 3, side=(0, 0, -1), both=False); ribbon(p, CREAM, [(-1.02, Y - .07, .714), (0, Y - .07, .714), (1.02, Y - .07, .714)], [.20], 5, side=(0, 1, 0)); ribbon(p, CREAM, [(-1.02, Y + .036, .60), (0, Y + .036, .60), (1.02, Y + .036, .60)], [.23], 3, side=(0, 0, -1), both=False)
for i in range(9): x = -.92 + i * .23; extrude(p, [CLARET, AMBER, TEAL][i % 3], [(x - .085, Y - .10), (x, Y - .27), (x + .085, Y - .10)], .008, c=(0, 0, .722))
for x in (-.60, 0, .60): lathe(p, WOOD_D, (x, Y + .036, .36), [(.085, 0), (.085, .018), (.085, .018), (.040, .035), (.036, .060), (.070, .085), (.080, .105), (.080, .105), (.062, .100), (.030, .080), (0, .076)], 12)
p.save(dist=.45)
