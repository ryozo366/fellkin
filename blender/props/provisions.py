import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Provisions: a corner-shop with a curly Dutch gable, bottle-green shopfront, marigold awning and a pavement full of crates.
p = Build('provisions', 61); B, Q, G = 'brick#DDB47C', 'stone#E6D8BB', 'plain_2F6E57'; w, d, h, rh = 8.4, 7.0, 6.7, 2.5; z = d / 2; F = 3.75
win = dict(sash=True, rows=4, lintel='arch', kind='seg', rise=.13, key=(Q, 1.25), sill=Q, vn=5, curtains='white')
fr = [H(0, 0, 7.0, 2.75, fill=None)] + [W(x, F + .75, 1.05, 1.6, **win) for x in (-2.6, 0, 2.6)]
p.facade(B, w, h, fr, (0, 0, z)); p.facade(B, w, h, [W(x, y, 1.0, 1.4, lintel=Q) for y in (1.0, F + .8) for x in (-2.4, 0)] + [D(2.4, 1.1, 2.2, style='plank', color=G, lintel=Q), W(2.4, F + .8, 1.0, 1.4, lintel=Q)], (0, 0, -z), 180); top = lambda x: rh * (1 - abs(x) / (d / 2))
for q in (1, -1): p.facade(B, d, h, [W(x, F + .8, 1.0, 1.4, **{**win, 'lintel': Q, 'kind': 'flat', 'rise': None}) for x in (-1.7, 1.7)] + ([W(1.0 * q, 1.0, 1.6, 1.5, cols=3, lintel=Q, sill=Q)]), (q * w / 2, 0, 0), 90 * q, top=top)
p.quoins(Q, w, d, h, course=.45, a=.34, b=.2); p.pitched('slate_roof', w, d, rh, over=.3, side=.12, rows=8, tile=.5, c=(0, h, 0), barge='cream', seg=1)
p.b(Q, (0, F + .28, z + .03), (w / 2 + .02, .10, .10), .025); p.b(Q, (0, h - .02, z + .06), (w / 2 + .06, .12, .16), .03)
# Dutch gable
def side(s): c = lambda cx, cy, r, a0, a1, n=5: [(s * (cx + r * math.cos(t)), cy + r * math.sin(t)) for t in np.radians(np.linspace(a0, a1, n))]; return [(s * 3.1, 0), (s * 3.1, .35)] + c(3.1, 1.15, .8, 270, 180)[1:] + [(s * 2.05, 1.15), (s * 2.05, 1.45)] + c(2.05, 2.15, .7, 270, 180)[1:] + [(s * 1.15, 2.15)]
R_ = side(1); top_ = [(1.15 * math.cos(t), 2.45 + .85 * math.sin(t)) for t in np.linspace(0, math.pi, 11)]; pts = R_ + top_ + side(-1)[::-1]
with p.at((0, h + .05, z - .02)):
    p.plate(B, pts, -.30, .02); q = pts[::-1]; p.band(Q, q[1:-1], -.02, .13, -.36, .09, faces='foib', caps=True)
    p.window(0, .55, 1.1, 1.45, kind='round', depth=-.03, cols=3, rows=3, surround=Q, sill=Q, key=None); p.b(Q, (0, 3.42, -.13), (.26, .12, .24), .03); p.lathe('brass', (0, 3.52, -.13), [(.05, 0), (.16, .10), (.19, .22), (.12, .36), (.02, .44)], 10)
    for s_ in (-1, 1): p.b(Q, (s_ * 3.1, .50, -.13), (.24, .10, .24), .03); p.puff(Q, (s_ * 3.1, .80, -.13), .22, 2, jit=0)
# shopfront
with p.at((0, 0, z)):
    p.fill('plain_4E3D3A', [(-3.5, 0), (-3.5, 2.75), (3.5, 2.75), (3.5, 0)], -.24)
    for q in (-1, 1):
        cx = q * 2.1; hw = 1.15
        # shelves of goods behind glass-free bow: deep display box
        p.b(G, (cx, .40, .10), (hw + .06, .40, .30), .03); [p.b('sage', (cx + (i - 1) * .74, .40, .41), (.30, .24, .02), .015) for i in range(3)]; p.b('cream', (cx, .82, .12), (hw + .12, .04, .34), .015); p.quad('glass', (cx - hw, .86, .30), (cx + hw, .86, .30), (cx + hw, 2.3, .30), (cx - hw, 2.3, .30))
        for s_ in (-1, 1): a, b = ((.30, -.24) if s_ > 0 else (-.24, .30)); p.quad('glass', (cx + s_ * hw, .86, a), (cx + s_ * hw, .86, b), (cx + s_ * hw, 2.3, b), (cx + s_ * hw, 2.3, a))
        for i in range(5): p.bar('cream', (cx - hw + i * hw / 2, 1.58, .31), (.028 if i % 4 else .045, .73, .03))
        for y in (1.34, 1.82): p.bar('cream', (cx, y, .31), (hw, .018, .025))
        p.b(G, (q * 3.44, 1.35, .10), (.12, 1.35, .16), .025); p.b(G, (q * .84, 1.35, .06), (.09, 1.35, .10), .02)
    p.door(0, .0, 1.45, 2.55, depth=.22, color='marigold', style='glazed', double=True, fan=.36, step=Q, frame=G)
    p.b(G, (0, 3.20, .14), (3.62, .38, .18), .03); p.b('cream', (0, 3.61, .20), (3.74, .06, .28), .02); p.b(G, (0, 2.66, .14), (3.62, .16, .18), .02); p.band('cream', [(-3.45, 2.9), (-3.45, 3.5), (3.45, 3.5), (3.45, 2.9)], -.045, 0, .32, .335, closed=True, faces='f')
    # pictogram fascia: loaf, apple, basket, cheese, fish
    def loaf(s): s.plate('marigold', [(-.9, -.4), (.9, -.4), (.95, .1), (.6, .45), (-.6, .45), (-.95, .1)], 0, .05, back=False); [s.beam('cream', (x - .12, -.05, .06), (x + .16, .34, .06), .05, .02) for x in (-.45, 0, .45)]
    def apple(s): s.disc('coral', (-.22, -.1, 0), .5, 0, .05, 12); s.disc('coral', (.22, -.1, 0), .5, 0, .05, 12); s.beam('cream', (0, .3, .03), (.1, .75, .03), .05, .03); s.plate('leaflt', [(.1, .5), (.5, .85), (.7, .6)], 0, .05, back=False)
    def basket(s): s.plate('marigold', [(-.8, .1), (.8, .1), (.58, -.72), (-.58, -.72)], 0, .06, back=False); s.band('cream', [(.62 * math.cos(t), .1 + .75 * math.sin(t)) for t in np.linspace(math.pi, 0, 9)], -.06, .06, 0, .05, faces='fio'); [s.bar('plain_B9761E', (0, y, .07), (.68, .035, .01)) for y in (-.12, -.40)]; s.bar('cream', (0, .12, .05), (.88, .09, .04))
    def cheese(s): s.plate('yellow', [(-.9, -.35), (.8, -.35), (.8, .15), (-.9, -.1)], 0, .05, back=False); s.plate('cream', [(-.9, -.1), (.8, .15), (.3, .55)], 0, .05, back=False); s.disc('marigold', (.3, -.12, .05), .12, 0, .01, 8); s.disc('marigold', (-.2, -.2, .05), .09, 0, .01, 8)
    def fish(s): s.plate('sky', [(-.55, 0), (-.95, .4), (-.95, -.4)], 0, .05, back=False); s.plate('sky', [(-.65, 0), (-.2, .36), (.4, .34), (.9, 0), (.4, -.34), (-.2, -.36)], 0, .05, back=False); s.disc('ink', (.52, .1, .05), .08, 0, .01, 8)
    for i, f in enumerate((loaf, apple, basket, cheese, fish)):
        with p.at((-2.6 + 1.3 * i, 3.20, .32), scale=.27 if i != 2 else .32): f(p)
    p.awning(0, 2.78, 7.1, out=1.3, drop=.42, mats=('marigold', 'cream'), n=12, z=.33, scallop=.13); p.hangsign(3.95, 5.4, basket, out=1.15, hw=.46, hh=.44, board=G, rim='brass')
    # pavement display
    for i, (gx, gg) in enumerate(((-3.1, ('red', 'coral')), (-2.25, ('orange', 'marigold')), (-1.4, ('leaflt', 'sage')))): p.crate(gx, .95, .32, goods=gg, hw=.40, hd=.30, rot=(-4, 3, -2)[i]); p.bar('timber#8A6242', (gx, .16, .95), (.36, .16, .26), back=True)
    p.crate(1.5, .95, .32, goods=('plain_E9C78D', 'plain_D7AE6E'), hw=.40, hd=.30, rot=3); p.bar('timber#8A6242', (1.5, .16, .95), (.36, .16, .26), back=True); p.barrel(2.45, .95, r=.30, h=.78); p.sack((3.15, 0, .95), .95); p.crate(2.45, .95, .78, goods=('claret', 'plum'), hw=.28, hd=.22, hh=.12, rot=20, n=6)
p.chimney(B, -3.2, -1.2, h + .9, h + rh + 1.2, .36, .62, 3, axis='z', cap=Q); p.bush((-4.55, 0, z - .8), (.4, .5, .45), bloom='rose', seed=4)
p.wonk(.03, seed=9, H=8); p.save(dist=1.7)
