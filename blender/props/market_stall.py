import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Market stall, 3.2 m: striped pitched canopy with scalloped edges, raked trays of fruit, flowers at one end, a brass scale and a lantern.
p = Build('market_stall', 151); T, TL = 'timber#7D5A40', 'timber#B48C5E'; w, d, h, rh = 3.2, 1.9, 2.25, .62
for x in (-1.5, 1.5):
    for z in (-.8, .8): p.b(T, (x, h / 2, z), (.055, h / 2, .055), .015)
    p.b(T, (x, h - .04, 0), (.05, .05, .92), .012); p.beam(T, (x, h - .5, .8), (x, h - .06, .42), .035, .035, up=(1, 0, 0)); p.beam(T, (x, h - .5, -.8), (x, h - .06, -.42), .035, .035, up=(1, 0, 0)); p.b(T, (x, .22, 0), (.04, .045, .82), .012)
for z in (-.8, .8): p.b(T, (0, h - .04, z), (1.6, .05, .05), .012)
# canopy: 9 stripes each slope, sagging a little between the poles, both sides modelled
n = 9; W_ = 1.86; D_ = 1.28
for i in range(n):
    x0, x1 = -W_ + 2 * W_ * i / n, -W_ + 2 * W_ * (i + 1) / n; m = 'claret' if i % 2 == 0 else 'cream'; s = lambda x: -.05 * (1 - (x / W_) ** 2)
    for q in (1, -1):
        P = [(h + .02 + rh + s(x0) * .4, 0), (h + .02 + rh * .46 + s(x0), q * D_ * .52), (h - .06 + s(x0), q * D_)]; Q_ = [(h + .02 + rh + s(x1) * .4, 0), (h + .02 + rh * .46 + s(x1), q * D_ * .52), (h - .06 + s(x1), q * D_)]
        for (a, za), (b, zb), (c, zc), (e, ze) in zip(P[:-1], P[1:], Q_[:-1], Q_[1:]):
            for off, fl in ((0, q > 0), (-.025, q < 0)): f = [(x0, a + off, za), (x0, b + off, zb), (x1, e + off, ze), (x1, c + off, zc)]; p.mesh(m, f if fl else f[::-1], [(0, 1, 2, 3)])
        y = h - .06 + (s(x0) + s(x1)) / 2; xm, hw = (x0 + x1) / 2, (x1 - x0) / 2; c = [(x0, y)] + [(xm - hw * math.cos(t), y - .10 - .11 * math.sin(t)) for t in np.linspace(0, math.pi, 7)] + [(x1, y)]; p.mesh(m, [(a, b, q * D_) for a, b in c] + [(a, b, q * (D_ - .025)) for a, b in c], [tuple(range(len(c))) if q > 0 else tuple(range(len(c)))[::-1], tuple(range(len(c), 2 * len(c)))[::-1] if q > 0 else tuple(range(len(c), 2 * len(c)))])
for q in (-1, 1): p.plate('cream', [(-D_, h - .08), (D_, h - .08), (0, h + rh)], -.012, .012, (q * (W_ - .02), 0, 0), (0, 90, 0)); p.puff('brass', (q * (W_ + .02), h + rh + .04, 0), .075, jit=0)
# raked display
p.b(TL, (0, .82, -.05), (1.52, .03, .72), .012); p.b(T, (0, .45, .62), (1.50, .36, .03), .015); p.b('cream', (0, .60, .665), (1.44, .17, .012), .01)
for i, cc in enumerate(('claret', 'marigold', 'sage', 'marigold', 'claret')): p.disc(cc, (-1.1 + .55 * i, .60, .675), .10, 0, .014, 12)
goods = [('red', 'coral'), ('orange', 'marigold'), ('leaflt', 'sage'), ('plum', 'lilac')]
for i in range(4):
    x = -1.13 + .755 * i
    with p.at((x, .90, .32), (16, 0, 0)):
        p.bar('soil', (0, .05, 0), (.33, .04, .24), back=True)
        for q in (-1, 1): p.bar(TL, (0, .07, q * .26), (.36, .075, .014), back=True); p.bar(TL, (q * .35, .07, 0), (.014, .075, .26), back=True)
        for k in range(12): g = goods[i]; p.puff(g[k % 2], (-.24 + .16 * (k % 4) + (.05 if (k // 4) % 2 else 0), .14 + p.r(0, .03), -.16 + .16 * (k // 4)), .088, 2 if k > 3 else 1, jit=.02)
p.b(TL, (0, 1.12, -.52), (1.45, .025, .20), .01); p.b(T, (0, .97, -.52), (1.4, .13, .02), .01)
for i, (cc, k) in enumerate((('yellow', 1), ('cream', .8), ('marigold', .9))): p.lathe(cc, (-1.15 + .42 * i, 1.145, -.52), [(.0, 0), (.17 * k, .0), (.185 * k, .03), (.185 * k, .10), (.165 * k, .13), (0, .13)], 14)
for i in range(4): p.lathe(('claret', 'marigold', 'sage', 'coral')[i], (.12 + .20 * i, 1.145, -.55), [(.065, 0), (.07, .02), (.07, .15), (.04, .19), (.045, .20), (.045, .24), (.01, .245)], 9)
p.lathe('brass', (1.15, 1.145, -.50), [(.12, 0), (.12, .03), (.03, .06), (.03, .26), (.01, .30)], 10); p.beam('brass', (.92, 1.42, -.50), (1.38, 1.42, -.50), .014, .014, up=(0, 1, 0)); [(p.lathe('brass', (1.15 + q * .22, 1.24, -.50), [(.03, 0), (.10, .025), (.12, .06), (.10, .055)], 10), p.beam('brass', (1.15 + q * .22, 1.29, -.5), (1.15 + q * .22, 1.42, -.5), .006, .006)) for q in (-1, 1)]
p.lamp(-.6, h - .06, .05, .95); p.barrel(-1.98, .55, r=.25, h=.62, lid=False); p.bush((-1.98, .56, .55), (.26, .30, .26), n=16, bloom='yellow', blooms=9, seed=2, size=.34); p.pot(-2.0, -.05, k=.75, bloom='rose'); p.crate(1.98, .45, goods=('plain_D9A566', 'plain_C98F4E'), hw=.30, hd=.34, rot=6); p.sack((2.0, 0, -.35), .8)
p.wonk(.025, seed=3, H=3); p.save(dist=1.0)
