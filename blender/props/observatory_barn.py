import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Professor Penhallow's observatory-barn: tarred boards and cream braces, with a stone drum and a verdigris dome grafted on one end.
# Node 'dome': pivot at the drum's top centre, turns about y; its slit and telescope face +z at rest.
p = Build('observatory_barn', 17); w, d, h, rh = 10.5, 7.0, 3.7, 3.7; WB, S, T, Q = 'planks_dark#7D5B4E', 'stone#C9BA9E', 'planks_dark#5E4232', 'stone#E5D6B8'; X0 = -1.6
top = lambda x: rh * (1 - abs(x) / (d / 2))
with p.at((X0, 0, 0)):
    fr = [H(-.6, 0, 3.3, 3.0, fill=None), W(-3.9, 1.3, 1.1, 1.1, cols=3, rows=3, sill='cream', surround='cream'), W(2.55, 1.3, 1.1, 1.1, cols=3, rows=3, sill='cream', surround='cream')]
    p.facade(WB, w, h, fr, (0, 0, d / 2), depth=.2); p.facade(WB, w, h, [W(-3.2, 1.3, 1.1, 1.1, sill='cream', surround='cream'), W(0, 1.3, 1.1, 1.1, sill='cream', surround='cream'), W(3.2, 1.3, 1.1, 1.1, sill='cream', surround='cream')], (0, 0, -d / 2), 180, depth=.2)
    for q in (1, -1): p.facade(WB, d, h, [W(-1.7, 1.3, 1.1, 1.1, sill='cream', surround='cream'), D(.7, 1.0, 2.1, style='plank', color='marigold', step=S)] if q < 0 else [], (q * w / 2, 0, 0), 90 * q, depth=.2, top=top)
    # cover battens
    for yaw, L, z, it in ((0, w, d / 2, [(-.6, 3.5), (-3.9, 1.4), (2.55, 1.4)]), (180, w, d / 2, [(-3.2, 1.4), (0, 1.4), (3.2, 1.4)]), (-90, d, w / 2, [(-1.7, 1.4), (.7, 1.3)]), (90, d, w / 2, [])):
        with p.at((0, 0, 0), (0, yaw, 0)):
            n = round(L / .42)
            for i in range(1, n):
                x = -L / 2 + L * i / n
                if any(abs(x - a) < b / 2 for a, b in it): continue
                H_ = h + (top(x) if yaw % 180 else 0) - .06; p.bar(WB, (x, (H_ + .5) / 2, z + .012), (.028, (H_ - .5) / 2, .02))
    p.plinth(S, w, d, .55, gaps=[(-2.32, 1.12)])
    for sx in (-1, 1):
        for sz in (-1, 1): p.bar('cream', (sx * w / 2, h / 2 + .25, sz * d / 2), (.10, h / 2 - .25, .10), back=True)
    p.pitched('tile_roof', w, d, rh, over=.5, side=.4, rows=11, tile=.5, sag=.20, c=(0, h, 0), bargew=.15, seg=5)
    # great doors: one shut, one swung wide on the dark barn inside
    with p.at((-.6, 0, d / 2)):
        IN = 'planks_dark#8A6656'; p.mesh(IN, [(-1.7, 0, -.2), (1.7, 0, -.2), (1.7, 3.05, -.2), (-1.7, 3.05, -.2), (-1.7, 0, -1.7), (1.7, 0, -1.7), (1.7, 3.05, -1.7), (-1.7, 3.05, -1.7)], [(4, 5, 6, 7), (0, 4, 7, 3), (5, 1, 2, 6), (3, 7, 6, 2), (0, 1, 5, 4)])
        p.bale((.55, .02, -1.25)); p.bale((1.15, .02, -.85), rot=80); p.bale((.8, .57, -1.2), (.46, .25, .3), rot=14); p.band('cream', outline(0, 0, 3.3, 3.0), 0, .14, -.02, .06, faces='foi', caps=True); p.b(S, (0, .02, .35), (1.85, .06, .42), .03)
        def leaf(mirror):
            for i in range(6):
                with p.shade(p.r(.92, 1.0)): p.bar('teal', (-.80 + .26 * i + .13 + .02, 1.48, 0), (.125, 1.44, .03), back=True)
            for y in (.18, 1.48, 2.78): p.bar('cream', (0, y, .04), (.79, .10, .025))
            for q in (-1, 1): p.bar('cream', (q * .71, 1.48, .04), (.08, 1.40, .025))
            for a, b in (((-.64, .28), (.64, 1.38)), ((-.64, 1.58), (.64, 2.68))): a, b = ((-a[0], a[1]), (-b[0], b[1])) if mirror else (a, b); p.beam('cream', (*a, .035), (*b, .035), .075, .02)
        with p.at((-.82, 0, -.08)): leaf(False)
        with p.at((1.62, 0, .02), (0, 122, 0)):
            with p.at((-.8, 0, 0)): leaf(True); p.bar('cream', (0, 1.48, -.03), (.79, .10, .025), rot=(0, 180, 0))
        p.beam('iron', (-1.9, 3.22, .10), (1.9, 3.22, .10), .035, .03)
    with p.at((-w / 2, h, 0), (0, -90, 0)): p.window(0, .7, 1.0, 1.1, kind='round', depth=0, cols=2, rows=2, surround='cream', sill='cream')
    p.vane((-w / 2 + .5, h + rh + .1, 0), 1.35, 'hare')
    p.b(S, (-w / 2 + 1.6, h + 2.6, -1.3), (.42, 1.6, .42), .05); p.chimney(S, -w / 2 + 1.6, -1.3, h + 3.0, h + 4.6, .40, .40, 1, cap=Q)
# stone drum
cx, cz, R, H0 = 5.0, .35, 2.75, 6.6; sg = 28
with p.at((cx, 0, cz)):
    ys = [-.2, 1.2, 2.6, 4.0, 5.3, H0]; p.lathe(S, (0, 0, 0), [(R + .06 - .012 * y, y) for y in ys], sg)
    for y, k, hh in ((-.1, .16, .55), (3.55, .09, .20), (H0 - .28, .10, .16), (H0 - .10, .22, .20)): p.lathe(Q, (0, y, 0), [(R - .1, 0), (R + k - .03, 0), (R + k, .03), (R + k, hh - .03), (R + k - .03, hh), (R - .1, hh)], sg, False)
    g = np.random.default_rng(4)
    for i in range(22):
        a, y = g.random() * 360, .7 + g.random() * 5.3
        if min(abs((a - q + 180) % 360 - 180) for q in (0, 55, 115)) < 17: continue
        with p.at((0, 0, 0), (0, a, 0)):
            with p.shade(p.r(.92, 1.1)): p.b('stone#DDCDAE', (0, y, R - .02 - .012 * y), (.15 + .1 * g.random(), .09, .085), .02)
    for a in (0, 55, 115):
        with p.at((0, 0, 0), (0, a, 0)):
            for y, hh in ((1.25, 1.55), (4.2, 1.2)):
                with p.at((0, 0, R - .02 - .012 * y)): p.b(Q, (0, y + hh * .42, -.05), (.56, hh * .42 + .04, .10), .02); p.window(0, y, .8, hh, kind='round', depth=-.07, cols=2, rows=3, surround=Q, sill=Q)
    for i in range(16):
        with p.at((0, 0, 0), (0, i * 22.5, 0)): p.b(Q, (0, H0 - .38, R + .07), (.13, .12, .10), .02)
with p.node('dome', pivot=(cx, H0 + .1, cz)):
    with p.at((cx, H0 + .1, cz)):
        CU, CD, RD, n, m = 'copper#5FAE98', 'copper#4A9482', R - .02, 32, 10; hole = lambda i, j: (i < 2 or i >= n - 2) and 1 <= j < m - 1
        pt = lambda r, i, j: (r * math.cos(math.pi / 2 * j / m) * math.sin(2 * math.pi * i / n), .30 + r * math.sin(math.pi / 2 * j / m), r * math.cos(math.pi / 2 * j / m) * math.cos(2 * math.pi * i / n)); idx = lambda i, j: j * n + i % n
        p.mesh(CU, [pt(RD, i, j) for j in range(m) for i in range(n)] + [(0, .30 + RD, 0)], [(idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)) for j in range(m - 1) for i in range(n) if not hole(i, j)] + [(idx(i, m - 1), idx(i + 1, m - 1), m * n) for i in range(n)], True)
        p.lathe(CD, (0, 0, 0), [(RD - .05, 0), (RD + .10, 0), (RD + .10, .26), (RD - .02, .34)], n, False)
        p.mesh('dark', [pt(RD * .93, i, j) for j in range(m) for i in range(-3, 4)], [(j * 7 + i, j * 7 + i + 1, j * 7 + 8 + i, j * 7 + 7 + i) for j in range(m - 1) for i in range(6)], True)
        def rib(i, w_, d_, mat, j0=0, j1=m, off=0):
            P = [V(*pt(RD, i, j)) for j in np.linspace(j0, j1, 9)]
            for a, b in zip(P[:-1], P[1:]): u = norm((a + b) / 2 - V(0, .3, 0)); p.beam(mat, a + u * off, b + u * off, w_, d_, up=tuple(u))
        for i in range(4, 29, 4): rib(i, .05, .035, CD)
        for i in (-2, 2): rib(i, .09, .11, 'cream', .6, m - .7)
        a, b = V(0, .25, .1), norm(V(0, math.sin(math.radians(38)), math.cos(math.radians(38)))); q = lambda t: tuple(a + b * t)
        p.cyl('navy', q(1.2), q(3.6), .34, .34, 14); p.cyl('brass', q(3.55), q(3.72), .42, .42, 14); p.cyl('brass', q(2.9), q(3.02), .385, .385, 14); p.cyl('navy', q(3.7), q(4.0), .40, .46, 14, cap=False); p.cyl('glass', q(3.72), q(3.80), .39, .39, 14); p.cyl('brass', q(3.98), q(4.06), .485, .485, 14, cap=False)
        p.lathe('brass', (0, RD + .28, 0), [(.16, 0), (.18, .06), (.07, .12), (.13, .24), (.13, .32), (.05, .42), (.001, .66)], 10)
p.bush((5.0, 0, 3.55), (.6, .55, .42), bloom='yellow', blooms=8, seed=3); p.bush((7.1, 0, 2.4), (.5, .45, .42), bloom='lilac', blooms=6, seed=5); p.barrel(-6.25, d / 2 + .5, r=.32, h=.8, lid=False, wood='planks_dark#9A6B43'); p.crate(2.6, d / 2 + .6, goods=('plain_FBF6E8', 'plain_EFE8D6'), rot=-8, wood='planks_dark#B98A58')
p.bale((-5.2, 0, d / 2 + .5), rot=6)
p.wonk(.05, seed=6); p.save(dist=1.8)
