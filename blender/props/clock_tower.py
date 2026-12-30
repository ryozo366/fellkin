import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Brasswick clock tower, 22 m: open arches at street level, banded brick shaft, four clock faces at half past four, belfry and a verdigris bell roof.
p = Build('clock_tower', 31); B, ST, k = 'brick', 'stone#E3D7BE', ('stone#EFE4CB', 1.35); w = 5.0; hw = w / 2
def four(fn, d=hw):
    for a in (0, 90, 180, 270):
        with p.at((0, 0, 0), (0, a, 0)):
            with p.at((0, 0, d)): fn(a)
# base: stone, one tall arch per side leading into a shadowed lobby
def base(a):
    p.wall(ST, w + .5, 5.0, [dict(x=0, y=0, w=2.5, h=4.1, kind='round')], depth=.75, ybreaks=(.6, 2.6)); o = outline(0, 0, 2.5, 4.1, 'round'); p.voussoirs(ST, o[1:-1], .42, -.05, .07, n=11, key=k, alt=.08)
    p.fill('plain_4B3A48', o, -.76)
    if a == 0: p.door(0, 0, 1.7, 3.6, depth=.72, color='teal', style='plank', double=True, kind='round', fan=.02, step=None)
    else: p.window(0, .9, 1.7, 2.7, depth=.72, kind='round', cols=3, rows=4, sill=ST); p.b(ST, (0, .45, -.62), (1.25, .42, .14), .02); p.b(ST, (0, .42, -.46), (.95, .26, .03), .015)
    for q in (-1, 1): p.b(ST, (q * (hw - .02), 2.5, .06), (.32, 2.5, .10), .04); p.lantern(q * 1.75, 3.0, .14, .32, 1.0) if a in (0,) else None
    p.b(ST, (0, .16, .16), (w / 2 + .42, .20, .24), .04) if a else [p.b(ST, (q * 2.05, .16, .16), (.80, .20, .24), .04) for q in (-1, 1)]
four(base, hw + .25)
p.b(ST, (0, 5.05, 0), (hw + .45, .14, hw + .45), .05); p.b(ST, (0, 5.28, 0), (hw + .28, .14, hw + .28), .05)
# shaft
def shaft(a):
    p.wall(B, w, 8.0, [dict(x=x, y=y, w=.62, h=1.9, kind='round') for x in (-.75, .75) for y in (1.0, 4.6)], depth=.22)
    for x in (-.75, .75):
        for y in (1.0, 4.6): p.window(x, y, .62, 1.9, depth=.22, kind='round', cols=1, rows=4, sill=ST); p.band(ST, outline(x, y, .62, 1.9, 'round')[1:-1], 0, .15, -.02, .04, faces='fo')
    for y in (3.6, 7.2): p.b(ST, (0, y, .02), (hw - .3, .11, .07), .02)
with p.at((0, 5.4, 0)): four(shaft); p.quoins(ST, w, w, 8.0, course=.66, a=.44, b=.28, out=.05, bv=0)
# clock stage, corbelled out
Y = 13.4; W2 = w + .5; h2 = 3.7
for y, o, t_ in ((Y - .10, .10, .12), (Y + .12, .28, .12)): p.b(ST, (0, y, 0), (hw + o, t_, hw + o), .04)
def clock(a):
    p.wall(ST, W2, h2, []); c = (0, 1.88)
    for q in (-1, 1): p.b(ST, (q * (W2 / 2 - .22), h2 / 2, .04), (.26, h2 / 2, .10), .03)
    for i in range(7): p.bar(ST, (-1.95 + .65 * i, -.14, .0), (.12, .16, .16))
    circ = lambda r, n=20: [(c[0] + r * math.sin(t), c[1] + r * math.cos(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    p.band('brick', circ(1.42), 0, .20, -.02, .09, closed=True, faces='foi'); p.band('brass', circ(1.30), 0, .13, -.02, .14, closed=True, faces='foi'); p.fill('chalk', circ(1.32), .07); p.band('ink', circ(1.16), 0, .03, .05, .085, closed=True, faces='f'); p.band('ink', circ(.86), 0, .025, .05, .085, closed=True, faces='f')
    for i in range(12): t = math.radians(30 * i); L = .13 if i % 3 else .16; u, v, e = V(math.sin(t), math.cos(t)), V(math.cos(t), -math.sin(t)), (.05 if i % 3 == 0 else .028); a0, a1 = V(*c) + u * (1.01 - L), V(*c) + u * (1.01 + L * .8); p.mesh('ink', [(*q, .086) for q in (a0 - v * e, a0 + v * e, a1 + v * e, a1 - v * e)], [(0, 1, 2, 3)])
    for ang, L, ww, z in ((135, .72, .062, .12), (180, 1.06, .042, .15)):
        t = math.radians(ang); d, n = V(math.sin(t), math.cos(t)), V(math.cos(t), -math.sin(t)); o = V(*c); p.plate('ink', [tuple(o - d * .22 - n * ww * .7), tuple(o - d * .22 + n * ww * .7), tuple(o + d * L * .72 + n * ww * 1.5), tuple(o + d * L), tuple(o + d * L * .72 - n * ww * 1.5)], z - .02, z, back=False)
    p.disc('brass', (c[0], c[1], .1), .10, 0, .09, 12); p.b(ST, (0, h2 - .08, .05), (W2 / 2 + .02, .10, .14), .03)
    for q in (-1, 1): [(p.disc('claret', (q * 1.95, yy, .02), .17, 0, .04, 8), p.disc('marigold', (q * 1.95, yy, .04), .09, 0, .04, 6)) for yy in (.62, 3.1)]
with p.at((0, Y + .2, 0)): four(clock, W2 / 2)
Y3 = Y + .2 + h2
for y, o, t_ in ((Y3 + .06, .22, .10), (Y3 + .24, .42, .11)): p.b(ST, (0, y, 0), (W2 / 2 + o, t_, W2 / 2 + o), .04)
# belfry
def bell(a):
    p.wall(B, 3.9, 2.0, [dict(x=x, y=.25, w=1.05, h=1.5, kind='round') for x in (-.85, .85)], depth=.3, ybreaks=())
    for x in (-.85, .85):
        p.fill('dark', outline(x, .25, 1.05, 1.5, 'round'), -.28); p.band(ST, outline(x, .25, 1.05, 1.5, 'round')[1:-1], 0, .16, -.02, .05, faces='fo')
        for i in range(4): p.quad('cream', (x - .50, .32 + i * .29, -.05), (x + .50, .32 + i * .29, -.05), (x + .50, .54 + i * .29, -.24), (x - .50, .54 + i * .29, -.24))
    p.b(ST, (0, .10, .05), (1.98, .12, .12), .02)
with p.at((0, Y3 + .33, 0)): four(bell, 1.95); p.quoins(ST, 3.9, 3.9, 2.0, course=.5, a=.30, b=.2, bv=0)
for sx in (-1, 1):
    for sz in (-1, 1): c = (sx * 2.65, Y3 + .33, sz * 2.65); p.b(ST, (c[0], c[1] + .45, c[2]), (.28, .50, .28), .03); p.b(ST, (c[0], c[1] + .98, c[2]), (.35, .07, .35), .02); p.box('copper', (c[0], c[1] + 1.55, c[2]), (.26, .52, .26), None, 0, 1, .05); p.puff('brass', (c[0], c[1] + 2.12, c[2]), .10, 1, jit=0)
Y4 = Y3 + 2.33; p.b(ST, (0, Y4 + .08, 0), (2.2, .12, 2.2), .04)
prof = [(2.35, 0), (2.05, .22), (1.62, .62), (1.32, 1.15), (1.05, 1.75), (.70, 2.25), (.16, 2.62)]  # bell-cast pyramid
for (r0, y0), (r1, y1) in zip(prof[:-1], prof[1:]):
    for a in (0, 90, 180, 270):
        with p.at((0, Y4 + .2, 0), (0, a, 0)): p.quad('copper', (-r0, y0, r0), (r0, y0, r0), (r1, y1, r1), (-r1, y1, r1)); p.beam('copper#3F8674', (r0, y0, r0), (r1, y1, r1), .05, .05); [p.beam('copper#4A9683', (x * r0, y0, r0 + .01), (x * r1, y1, r1 + .01), .025, .025) for x in (-.33, .33)]
p.quad('copper#3F8674', (-2.35, Y4 + .2, -2.35), (2.35, Y4 + .2, -2.35), (2.35, Y4 + .2, 2.35), (-2.35, Y4 + .2, 2.35)); p.vane((0, Y4 + 2.75, 0), 1.15, 'hare')
p.save(dist=2.2)
