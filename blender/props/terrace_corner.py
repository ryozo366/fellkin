import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _terrace import *
# End of the row (corner at +x +z): brick with cream bands, a corbelled round turret with a slate witch-hat, windows on both streets.
p = Build('terrace_corner', 23); B = 'brick#A65848'; k = (ST, 1.25)
sq = dict(lintel='arch', key=k, sill=ST, sash=True, rows=4, kind='seg', rise=.13, vn=7)
fr = [D(-1.75, 1.15, 2.75, kind='round', fan=.02, color='claret', lintel='arch', key=k, step=ST), W(.35, .95, 1.5, 1.75, **{**sq, 'cols': 3}), W(-1.75, F1 + .75, 1.0, 1.55, **sq), W(.1, F1 + .75, 1.0, 1.55, **sq), W(-1.75, F1 + F2 + .55, 1.0, 1.4, **sq), W(.1, F1 + F2 + .55, 1.0, 1.4, **sq)]
rt = [W(-.9, .95, 1.5, 1.75, **{**sq, 'cols': 3}), W(1.8, .95, 1.0, 1.75, **sq)] + [W(x, y, 1.0, h, **sq) for y, h in ((F1 + .75, 1.55), (F1 + F2 + .55, 1.4)) for x in (-1.1, .8, 2.7)]
shell(p, B, fr, right=rt); p.pitched('slate_roof', W_, D_, RH, over=.28, side=.0, rows=9, tile=.5, c=(0, HT, 0), ridge='terra', barge=None, seg=1); stack(p, x=-2.62, pots=4)
for q in (1, -1): p.beam('cream', (3.03, HT + RH - .05, 0), (3.03, HT - .22, q * 4.22), .14, .04, up=(1, 0, 0))
cornice(p, x1=2.4); strings(p, (F1 + .12, F1 + F2 + .12), x1=3.0); base(p, -1.75); p.b(ST, (3.03, .2, 0), (.09, .30, 4.05), .02)
with p.at((3, 0, 0), (0, 90, 0)):
    for y in (F1 + .12, F1 + F2 + .12): p.b(ST, (.0, y, .02), (3.95, .09, .08), .02)
    p.b(ST, (0, HT, .03), (3.95, .10, .09), .02); p.window(0, HT + .75, .9, 1.0, kind='round', depth=-.02, cols=2, rows=2, surround=ST, sill=ST)
p.quoins(ST, W_ - .06, D_ - .06, F1, corners=((1, 1), (-1, 1), (1, -1)), course=.42)
# turret
R = 1.32; T = (2.92, 0, 3.92); y0, y1 = F1 - .15, HT + .75; sg = 24
with p.at(T):
    p.lathe(ST, (0, y0 - .95, 0), [(.12, 0), (.30, .06), (.34, .22), (.62, .34), (.68, .50), (R - .22, .66), (R - .08, .80), (R + .09, .90), (R + .09, 1.02), (R, 1.06)], sg, False)
    p.lathe(B, (0, 0, 0), [(R, y) for y in (y0 + .1, F1 + F2 + .1, y1)], sg)
    for y, hh in ((F1 + F2 + .12, .10), (y1 - .5, .06), (y1 - .02, .14)): p.lathe(ST, (0, y - hh, 0), [(R - .05, 0), (R + .10, 0), (R + .10, 2 * hh), (R - .05, 2 * hh)], sg, False)
    for a in (-22, 45, 112):
        with p.at((0, 0, 0), (0, a, 0)):
            for y, hh in ((F1 + .7, 1.5), (F1 + F2 + .55, 1.35)):
                with p.at((0, 0, R - .06)): p.b(ST, (0, y + hh * .44, -.06), (.46, hh * .44, .10), .02); p.window(0, y, .72, hh, kind='round', depth=-.05, cols=2, rows=4, surround=ST, sill=ST)
    for i in range(14):
        with p.at((0, 0, 0), (0, i * 360 / 14, 0)): p.bar(ST, (0, y1 - .30, R + .05), (.07, .09, .07))
    p.cone('slate_roof', (0, y1 + .10, 0), R + .30, 3.5, rows=9, seg=sg, flare=.30); p.vane((0, y1 + 3.6, 0), .8, 'arrow')
with p.at((0, 0, ZF)): p.lantern(-.82, 2.35, 0, .3, .9)
p.pot(-.75, ZF + .45, k=.85, bloom='white'); settle(p, seed=3); p.save(dist=1.6)
