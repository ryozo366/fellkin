import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Fish-and-chip hut: white and sky-blue boards, a serving hatch under a striped awning, and a very proud fish leaping over a paper cone of chips on the roof.
p = Build('chip_hut', 91); w, d, h, rh = 4.8, 3.4, 2.75, 1.0; WB, SK, T = 'planks_white#F6EFE0', 'planks_white#6FB3CF', 'timber#A77A50'; z = d / 2; Y0 = .35
p.b(T, (0, .24, .25), (w / 2 + .45, .10, d / 2 + .75), .03)
for x in (-2.3, 0, 2.3):
    for zz in (-1.4, 0, 2.0): p.b('timber#7A5538', (x, .02, zz), (.12, .20, .12), .02)
p.b(T, (1.75, .10, 2.3), (.55, .07, .22), .02)
with p.at((0, Y0, 0)):
    fr = [H(-.45, 1.0, 2.9, 1.25, fill=None, reveal='cream'), D(1.75, .85, 2.05, style='glazed', color='coral', step=None, frame='cream')]
    top = lambda x: rh * (1 - abs(x) / (d / 2)); p.facade(WB, w, h, fr, (0, 0, z), depth=.14, step=2); p.facade(WB, w, h, [W(-1.2, 1.0, 1.0, .9, surround='cream', sill='cream'), W(1.2, 1.0, 1.0, .9, surround='cream', sill='cream')], (0, 0, -z), 180, depth=.14, step=2)
    for q in (1, -1): p.facade(WB, d, h, [W(0, 1.0, 1.3, .95, kind='round', rise=.4, surround='cream', sill='cream', cols=3, rows=2)], (q * w / 2, 0, 0), 90 * q, depth=.14, top=top, step=2)
    # blue dado boards
    for yaw, L, zz, gap in ((0, w, z, (1.75, .55)), (180, w, z, None), (90, d, w / 2, None), (-90, d, w / 2, None)):
        with p.at((0, 0, 0), (0, yaw, 0)):
            n = round(L / .24)
            for i in range(n):
                x = -L / 2 + L * (i + .5) / n
                if gap and abs(x - gap[0]) < gap[1]: continue
                with p.shade(p.r(.93, 1.04)): p.bar(SK, (x, .45, zz + .015), (L / n / 2 - .008, .45, .025))
            for a, b in ([(-L / 2, L / 2)] if not gap else [(-L / 2, gap[0] - gap[1]), (gap[0] + gap[1], L / 2)]): p.bar('cream', ((a + b) / 2, .92, zz + .03), ((b - a) / 2, .045, .04))
    for sx in (-1, 1):
        for sz in (-1, 1): p.bar('cream', (sx * w / 2, h / 2, sz * z), (.07, h / 2, .07), back=True)
    # hatch: warm interior, fryer hood, counter
    with p.at((-.45, 0, z)):
        p.mesh('plain_F3CF93', [(-1.45, .6, -.14), (1.45, .6, -.14), (1.45, 2.4, -.14), (-1.45, 2.4, -.14), (-1.45, .6, -1.5), (1.45, .6, -1.5), (1.45, 2.4, -1.5), (-1.45, 2.4, -1.5)], [(4, 5, 6, 7), (0, 4, 7, 3), (5, 1, 2, 6), (3, 7, 6, 2)]); p.quad('plain_B98A5A', (-1.45, .98, -.1), (1.45, .98, -.1), (1.45, .98, -1.5), (-1.45, .98, -1.5))
        p.b('ironlt', (.55, 1.18, -1.1), (.75, .22, .35), .03); p.b('ironlt', (.55, 2.05, -1.15), (.62, .24, .30), .04, taper=.7); [p.disc('yellow', (.25 + .6 * i, 1.40, -1.1), .22, 0, .02, 10, (-90, 0, 0)) for i in range(2)]
        p.bar('sky', (-.85, 1.72, -1.42), (.45, .03, .12)); [p.lathe(c_, (-1.15 + .2 * i, 1.75, -1.40), [(.06, 0), (.06, .16), (.025, .22), (.025, .28)], 6) for i, c_ in enumerate(('claret', 'marigold', 'sage', 'claret'))]
        p.b(T, (0, .97, .16), (1.62, .045, .28), .02); [p.beam('iron', (x, .55, .02), (x, .93, .36), .022, .022, up=(1, 0, 0)) for x in (-1.3, 0, 1.3)]; p.band('cream', outline(0, 1.0, 2.9, 1.25), 0, .09, -.02, .05, faces='foi')
        # counter props: chips in cones, vinegar, lemons
        for x in (-1.0, -.72): p.lathe('cream', (x, 1.01, .2), [(.04, 0), (.10, .20), (.09, .20)], 8); [p.bar('yellow', (x + .045 * math.cos(a), 1.24, .2 + .045 * math.sin(a)), (.014, .07, .014), rot=(12 * math.sin(a), 0, -12 * math.cos(a)), back=True) for a in (0, 1.6, 3.1, 4.7, .8)]
        p.lathe('plain_8C5A2E', (.9, 1.01, .22), [(.05, 0), (.05, .14), (.02, .20), (.02, .26)], 8); p.lathe('claret', (1.08, 1.01, .18), [(.055, 0), (.055, .15), (.02, .22), (.015, .27)], 8); p.lathe('sky', (.35, 1.01, .2), [(.10, 0), (.15, .05), (.14, .05)], 10); [p.puff('yellow', (.35 + .06 * math.cos(a), 1.08, .2 + .06 * math.sin(a)), .05, jit=0) for a in (0, 2.1, 4.2)]
        p.awning(0, 2.52, 3.3, out=1.15, drop=.42, mats=('sky', 'cream'), n=9, z=.04)
    p.pitched('planks_white#6FB3CF', w, d, rh, over=.30, side=.28, rows=6, tile=1.2, th=.035, jit=.0, c=(0, h, 0), ridge=None, barge='cream', seg=1, tones=.06); p.beam('cream', (-w / 2 - .32, h + rh + .05, 0), (w / 2 + .32, h + rh + .05, 0), .10, .05, up=(0, 1, 0))
    # roof sculpture
    with p.at((-.55, h + rh + .02, .12), scale=1.0):
        for x in (-.35, .35): p.beam('iron', (x, -.45, 0), (x * .6, .5, 0), .035, .035)
        paper = lambda y: .20 + .42 * y; p.lathe('cream', (0, .12, 0), [(.16, 0), (.62, 1.05), (.55, 1.05), (.45, .85)], 14); p.lathe('coral', (0, .12, 0), [(.165 + .438 * .28, .28), (.165 + .438 * .52, .52)], 14); p.lathe('coral', (0, .12, 0), [(.165 + .438 * .66, .66), (.165 + .438 * .74, .74)], 14); p.disc('plain_D99A2B', (0, 1.02, 0), .5, 0, .02, 12, (-90, 0, 0))
        g = np.random.default_rng(3)
        for i in range(17): a = i * 2.4; r = .10 + .36 * (i / 17) ** .6; L = .30 + .16 * g.random(); u = V(math.cos(a) * r * .9, 1.0, math.sin(a) * r * .9); c = V(math.cos(a) * r, 1.02, math.sin(a) * r); p.beam('yellow' if i % 3 else 'plain_F6BE3C', tuple(c), tuple(c + norm(u) * L * 1.5), .055, .055)
        # leaping fish, side-on
        p.cyl('iron', (.05, .9, .1), (.10, 2.3, .14), .04, seg=6); f = lambda t: V(-1.1 + 2.4 * t, 2.05 + .62 * math.sin(math.pi * (.06 + .74 * t)), .16); ts = np.linspace(0, 1, 11); rad = [.12, .16, .28, .43, .55, .61, .61, .55, .45, .31, .13]; n = 12; V_, F_ = [], []
        for i, t in enumerate(ts):
            c = f(t); tg = norm(f(min(1, t + .02)) - f(max(0, t - .02))); up = V(-tg[1], tg[0], 0)
            V_ += [tuple(c + up * math.cos(b) * rad[i] + V(0, 0, 1) * math.sin(b) * rad[i] * .50) for b in np.linspace(0, 2 * math.pi, n, endpoint=False)]
        rows_ = lambda k0, k1: [(i * n + j % n, (i + 1) * n + j % n, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n)[::-1] for i in range(10) for j in range(k0, k1)]
        p.mesh('plain_4C8FC4', V_, rows_(-4, 4), True); p.mesh('cream', V_, rows_(4, 8), True); p.mesh('plain_4C8FC4', V_[:n], [tuple(range(n))]); p.mesh('plain_4C8FC4', V_[-n:], [tuple(range(n))[::-1]])
        a = f(0); p.plate('coral', [(a[0] + .12, a[1] + .10), (a[0] - .34, a[1] + .34), (a[0] - .58, a[1] + .02), (a[0] - .28, a[1] - .06), (a[0] - .40, a[1] - .44), (a[0] + .06, a[1] - .12)], .10, .22); m = f(.52); p.plate('coral', [(m[0] - .72, m[1] + .36), (m[0] - .78, m[1] + .72), (m[0] - .52, m[1] + .70), (m[0] - .42, m[1] + .92), (m[0] - .16, m[1] + .80), (m[0] - .02, m[1] + .96), (m[0] + .22, m[1] + .76), (m[0] + .52, m[1] + .44), (m[0] + .1, m[1] + .3)], .11, .21)
        e = f(.86)
        for q in (-1, 1): p.disc('white', (e[0], e[1] + .06, .16 + q * .24), .12, 0, .03, 12, (0, 0 if q > 0 else 180, 0)); p.disc('ink', (e[0] + .02, e[1] + .06, .16 + q * .265), .065, 0, .02, 10, (0, 0 if q > 0 else 180, 0)); c = f(.6); p.plate('coral', [(.16, .10), (-.12, .16), (-.36, -.02), (-.30, -.16), (-.38, -.30), (-.05, -.18)], 0, .05, (c[0] - .10, c[1] - .16, .16 + q * .31), (0, 0, 0))
        g_ = f(.985); p.puff('coral', (g_[0] + .05, g_[1] + .05, .16), (.10, .08, .10), 1, jit=0); p.puff('coral', (g_[0] + .02, g_[1] - .09, .16), (.09, .07, .09), 1, jit=0)
        for q in (-1, 1): gc = f(.72); p.curved('plain_2F6596', (gc[0] + .03, gc[1] + .30), (gc[0] + .03, gc[1] - .28), .22 * 1, .022, .02, 4, .16 + (.235 if q > 0 else -.255))
# picnic bits, menu board with pictures, bins
with p.at((-2.95, 0, z + .95), (0, 18, 0)):
    for q in (-1, 1): p.plate('timber#7A5538', [(-.42, 0), (.42, 0), (.42, 1.25), (-.42, 1.25)], -.02, .02, (0, 0, q * .22), (-q * 10, 0, 0)); p.plate('ink', [(-.35, .10), (.35, .10), (.35, 1.17), (-.35, 1.17)], .02, .028, (0, 0, .22), (-10, 0, 0), False) if q > 0 else None
    with p.at((0, .82, .148), (-10, 0, 0), .24): p.plate('sky', [(-.55, 0), (-.95, .4), (-.95, -.4)], 0, .05, back=False); p.plate('sky', [(-.65, 0), (-.2, .36), (.4, .34), (.9, 0), (.4, -.34), (-.2, -.36)], 0, .05, back=False)
    with p.at((0, .40, .215), (-10, 0, 0), .22): p.plate('cream', [(-.35, -.8), (.35, -.8), (.7, .3), (-.7, .3)], 0, .05, back=False); [p.bar('yellow', (-.45 + .3 * i, .5, .03), (.10, .35 - .08 * (i % 2), .03)) for i in range(4)]
p.barrel(2.75, z + .55, y=.34, r=.28, h=.72, wood='timber#6E97A8', lid=False); p.pot(-2.6, z + .45, y=.34, k=.8, bloom='coral')
p.wonk(.03, seed=3, H=4); p.save()
