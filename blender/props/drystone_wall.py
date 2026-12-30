import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# 2 m drystone module along x, 1.2 m high. Courses are shifted so neighbouring modules key into each other.
p = Prop('drystone_wall'); rg = np.random.default_rng(8); half = lambda y: .30 - .10 * y / .95
P = [(x, y, z) for x in (-1.12, 1.12) for y, z in ((0, .268), (.95, .168), (.95, -.168), (0, -.268))]; p.mesh('plain_847A72', P, [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (1, 2, 3, 0), (7, 6, 5, 4)])
def stone(x0, x1, y0, y1, m):
    g, c = .003, .030; x0 += g; x1 -= g; y0 += g; y1 -= g
    for s in (1, -1):
        j = (rg.random((4, 2)) - .5) * .022; q = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; out = .015 * rg.random(); Q = [(x + j[i, 0], y + j[i, 1], s * (half(y) - .035)) for i, (x, y) in enumerate(q)]; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        I = [(x + (c if x < cx else -c), y + (c * .8 if y < cy else -c * .8), s * (half(y) + out)) for x, y, _ in Q]; P = np.array(Q + I); F = [(4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)]; F = F if s > 0 else [f[::-1] for f in F]; put(p, m, P, F, weighted(P, F))
y = 0
for i, (h, cuts) in enumerate([(.27, [0, .46, .98, 1.38, 2]), (.23, [0, .34, .74, 1.24, 1.62, 2]), (.22, [0, .52, .92, 1.50, 2]), (.23, [0, .30, .82, 1.22, 1.70, 2])]):
    o = [-.10, .12, -.05, .16][i]
    for k, (a, b) in enumerate(zip(cuts, cuts[1:])): stone(-1 + a + o, -1 + b + o, y, y + h, [STONE, STONE_L, 'plain_A99F92'][int(rg.random() * 3)])
    y += h
x = -1.0
for i, wd in enumerate([.26, .22, .28, .24, .21, .29, .25, .25]): slab(p, [STONE, 'plain_A99F92', STONE_L][i % 3], (x + wd / 2, 1.07 + .02 * (i % 3), 0), (wd / 2 - .010, .15 + .02 * (i % 2), .235), .035, (0, 0, [6, -4, 9, 3, -7, 5, -3, 7][i]), warp=.012, seed=i); x += wd
slab(p, STONE, (1.13, 1.065, 0), (.10, .13, .215), .035, (0, 0, 2), warp=.008, seed=30)  # sits inside the next module's first cope; fills the joint if modules are spaced wide
p.save(dist=.22, ao=.75)
