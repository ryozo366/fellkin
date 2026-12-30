import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Brasswick's south gate: two drum towers with slate caps, a wide arched passage (5.2 m clear, 5.6 m high) and club-coloured banners.
p = Build('town_gate', 41); S, Q, k = 'stone#C6B89E', 'stone#E0D2B4', ('stone#E8DCC0', 1.4); w, d, h = 8.4, 4.6, 8.4; aw, ah = 5.2, 5.6; hole = dict(x=0, y=0, w=aw, h=ah, kind='seg', rise=1.5)
for q in (1, -1):
    with p.at((0, 0, q * d / 2), (0, 0 if q > 0 else 180, 0)):
        ws = [dict(x=x, y=6.35, w=.55, h=1.25, kind='round') for x in (-1.6, 0, 1.6)]; p.wall(S, w, h, [hole] + ws, depth=.5, step=1.7); o = outline(**hole); p.voussoirs(Q, o[1:-1], .55, -.05, .10, n=17, key=k, alt=.10); p.voussoirs(Q, o[1:-1], .24, -.40, -.22, n=13, alt=0)
        for x in (-1.6, 0, 1.6): p.window(x, 6.35, .55, 1.25, kind='round', depth=.3, cols=1, rows=3, sill=Q); p.band(Q, outline(x, 6.35, .55, 1.25, 'round')[1:-1], 0, .15, -.02, .04, faces='fo')
        for s_ in (-1, 1): [p.b(Q, (s_ * (aw / 2 + .20 - .05 * (i % 2)), .27 + i * .5, .0), (.24 + .10 * (i % 2), .235, .09), .03) for i in range(8)]
        p.b(Q, (0, 5.98, .04), (w / 2 - .6, .10, .10), .03); p.rubble('stone#D6C9AE', w - .6, h - .6, 7, seed=3 + q, avoid=[dict(x=0, y=0, w=aw + 1.3, h=ah + .7)] + [dict(x=x, y=6.3, w=.9, h=1.5) for x in (-1.6, 0, 1.6)], size=(.24, .13))
        for i in range(13): p.bar(Q, (-3.0 + i * .5, h - .22, .10), (.10, .16, .16))
        for x in (-3.05, 3.05): p.lantern(x, 3.5, .1, .42, 1.25)
# passage vault
c = [(x, y + ah - 1.5) for x, y in curve(aw, 1.5, 'seg', 12)]; vv = [(x, y, z) for z in (-d / 2 + .5, d / 2 - .5) for x, y in [(-aw / 2, 0)] + c + [(aw / 2, 0)]]; n = len(vv) // 2; p.mesh(S, vv, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)])
for x in np.linspace(-aw / 2 + .3, aw / 2 - .3, 9): y = float(np.interp(x, [q[0] for q in c], [q[1] for q in c])); p.beam('iron', (x, y - .75, .9), (x, y + .1, .9), .05, .05); p.box('iron', (x, y - .85, .9), (.05, .12, .05), (180, 0, 0), 0, 1, .1)
p.beam('iron', (-2.3, 4.35, .9), (2.3, 4.35, .9), .05, .04, up=(0, 1, 0))
p.b(Q, (0, h + .06, 0), (w / 2, .12, d / 2 + .22), .04); p.b(S, (0, h + .25, 0), (w / 2 - .1, .1, d / 2 - .4), .02)
for z in (-1, 1): p.merlons(Q, (-3.2, z * (d / 2 + .02)), (3.2, z * (d / 2 + .02)), h + .18, h=.8, w=.75, gap=.52, t=.2)
# drums
R, HT, sg = 2.35, 9.6, 24
for sx in (-1, 1):
    with p.at((sx * 5.6, 0, 0)):
        p.lathe(S, (0, 0, 0), [(R + .35, -.2), (R + .30, .5), (R + .12, 1.1), (R + .06, 3.2), (R + .02, 6.0), (R, HT)], sg)
        for y, e, hh in ((1.0, .22, .18), (5.9, .14, .2), (HT - .45, .20, .16), (HT - .2, .38, .3)): p.lathe(Q, (0, y, 0), [(R - .1, 0), (R + e - .04, 0), (R + e, .04), (R + e, hh - .04), (R + e - .04, hh), (R - .1, hh)], sg, False)
        for i in range(18):
            with p.at((0, 0, 0), (0, i * 20, 0)): p.bar(Q, (0, HT - .62, R + .10), (.11, .16, .12))
        g = np.random.default_rng(5 + sx)
        for i in range(12):
            a, y = g.random() * 360, 1.5 + g.random() * 7
            if min(abs((a - q + 180) % 360 - 180) for q in (0, 180)) < 26: continue
            with p.at((0, 0, 0), (0, a, 0)):
                with p.shade(p.r(.92, 1.08)): p.b('stone#D6C9AE', (0, y, R + .02), (.18 + .12 * g.random(), .12, .07), .025)
        for a in (0, 180):
            with p.at((0, 0, 0), (0, a, 0)):
                with p.at((0, 0, R + .06)): p.b(Q, (0, 8.08, -.06), (.38, .72, .10), .02); p.window(0, 7.5, .5, 1.15, kind='round', depth=-.05, cols=1, rows=3, surround=Q, sill=Q); p.banner(0, 5.55, 1.35, 3.3, .24, 'claret' if sx < 0 else 'marigold', 'marigold' if sx < 0 else 'claret', lambda s: s.hare('cream', .06))
        p.cone('slate_roof', (0, HT + .10, 0), R + .52, 3.9, rows=7, seg=sg, flare=.35); p.cyl('iron', (0, HT + 3.9, 0), (0, HT + 5.4, 0), .04, .025, 6); p.puff('brass', (0, HT + 4.05, 0), .14, 1, jit=0); p.puff('brass', (0, HT + 5.4, 0), .07, jit=0)
        z = 1 if sx > 0 else -1; p.plate('marigold' if sx < 0 else 'claret', [(.04, HT + 5.3), (.04, HT + 4.72), (1.15, HT + 4.86), (.80, HT + 5.02), (1.20, HT + 5.2)], -.012, .012)
p.bush((-7.6, 0, 1.9), (.6, .5, .5), seed=3); p.bush((7.7, 0, 1.7), (.7, .6, .55), seed=5)
p.wonk(.04, seed=5, H=9); p.save(dist=2.2)
