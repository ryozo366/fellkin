import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _terrace import *
# Red brick, two-storey stone bay, navy door under a fanlight.
p = Build('terrace_a', 21); B = 'brick'; k = (ST, 1.25)
fr = [D(1.75, 1.15, 2.75, kind='round', fan=.02, color='navy', lintel='arch', key=k, step=ST, stepn=1), W(1.75, F1 + .75, 1.0, 1.55, kind='seg', rise=.14, lintel='arch', key=k, sill=ST, sash=True, rows=4, vn=7, box=('white', 'rose')), W(-1.35, F1 + F2 + .55, 1.0, 1.45, kind='seg', rise=.14, lintel='arch', key=k, sill=ST, sash=True, rows=4), W(.2, F1 + F2 + .55, 1.0, 1.45, kind='seg', rise=.14, lintel='arch', key=k, sill=ST, sash=True, rows=4), W(1.75, F1 + F2 + .55, 1.0, 1.45, kind='seg', rise=.14, lintel='arch', key=k, sill=ST, sash=True, rows=4)]
shell(p, B, fr); roof(p); stack(p); cornice(p); strings(p, (F1 + F2 + .12,)); p.quoins(ST, W_ - .06, D_, HT - .5, corners=((-1, 1), (1, 1)), course=.42, a=.30, b=.20); base(p, 1.75)
# canted bay
bx, bw, bd, sw = -1.2, 1.35, .75, .72; bh = F1 + F2 + .15
for s_, y0 in ((0, .0), (1, F1 + .05)):
    hh = F1 if s_ == 0 else F2
    for (ox, oz, yaw, ww, c) in ((0, bd, 0, bw, 2), (bw / 2 + bd * .5, bd / 2, 45, bd * 1.414, 1), (-bw / 2 - bd * .5, bd / 2, -45, bd * 1.414, 1)):
        with p.at((bx + ox, y0, ZF + oz), (0, yaw, 0)): p.wall(ST, ww, hh, [dict(x=0, y=.95, w=ww - .32, h=1.75 if s_ == 0 else 1.55)], depth=.12, ybreaks=()); p.window(0, .95, ww - .32, 1.75 if s_ == 0 else 1.55, depth=.12, cols=c, rows=4, sash=True, sill=None, curtains='white' if yaw == 0 else None)
    cap = [(bx - bw / 2 - bd - .10, ZF - .02), (bx - bw / 2 - .05, ZF + bd + .10), (bx + bw / 2 + .05, ZF + bd + .10), (bx + bw / 2 + bd + .10, ZF - .02)]
    for y, h_ in ((y0 + .86, .08), (y0 + hh, .12)): p.mesh(ST, [(x, y - h_, z) for x, z in cap] + [(x, y + h_ * .6, z) for x, z in cap], [(4, 5, 6, 7), (3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)])
y = bh + .10; q = [(bx - bw / 2 - bd - .12, y, ZF), (bx - bw / 2 - .05, y, ZF + bd + .12), (bx + bw / 2 + .05, y, ZF + bd + .12), (bx + bw / 2 + bd + .12, y, ZF)]; t0, t1 = (bx - bw / 2 - .15, y + .55, ZF - .02), (bx + bw / 2 + .15, y + .55, ZF - .02)
p.tiles('slate_roof', t0, t1, q[1], q[2], rows=3, tile=.35, base=0); p.tiles('slate_roof', t0, t0, q[0], q[1], rows=3, tile=.35, base=0); p.tiles('slate_roof', t1, t1, q[2], q[3], rows=3, tile=.35, base=0)
with p.at((0, 0, ZF)): p.lantern(2.62, 2.35, 0, .30, .9)
railing(p, -2.95, 1.0, ZF + 1.35); railing(p, 2.5, 2.95, ZF + 1.35); p.b(ST, (-1.0, .04, ZF + 1.35), (2.0, .10, .12), .02); p.b(ST, (2.73, .04, ZF + 1.35), (.25, .10, .12), .02); p.pot(1.02, ZF + .45, k=.8, bloom=None)
for x in (-1.6, .9): p.dormer((x, HT + .55, ZF - .95), 1.15, .85, 1.5, wall='cream', win=dict(cols=2), rh=.5)
settle(p, seed=1); p.save(dist=1.6)
