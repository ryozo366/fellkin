import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# Service counter, 3 m, front on +z: canted ends, fielded plum panels carved with a leaf sprig, brass rail, and a keeper's side with drawers and stock shelves.
p = Build('counter', 171); w, d, h, CT = 3.0, .78, 1.02, .34; zf, zb = d / 2 - .06, -d / 2 + .04; hw = w / 2 - .04
def ring(y, o, mat, hh, bvm=None):
    """Canted slab, footprint grown by o."""
    P = [(-hw - o, zb - o * .4), (hw + o, zb - o * .4), (hw + o, zf - CT + o * .4), (hw - CT + o * .4, zf + o), (-hw + CT - o * .4, zf + o), (-hw - o, zf - CT + o * .4)]; n = 6; e = min(.012, hh * .4); k = lambda s: [(x * (1 - s / 1.6), z * (1 - s / .5)) for x, z in P]
    V_ = [(x, y, z) for x, z in P] + [(x, y + hh - e, z) for x, z in P] + [(x, y + hh, z) for x, z in k(e)]; p.mesh(mat, V_, [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)] + [((i + 1) % n + n, i + n, 2 * n + i, 2 * n + (i + 1) % n) for i in range(n)] + [tuple(range(2 * n, 3 * n))[::-1], tuple(range(n))])
ring(0, -.05, OAKD, .10); ring(.10, 0, OAK, .84); ring(.10, .025, OAKL, .07); ring(.86, .03, OAKL, .05); ring(.93, .06, OAKD, .03); ring(.96, .11, OAKL, .055)
def leafp(cx, cy, L, wd, a, z, c):
    q = [(0, 0), (wd * .8, L * .3), (wd, L * .55), (0, L), (-wd, L * .55), (-wd * .8, L * .3)]; t = math.radians(a); p.plate(c, [(cx + x * math.cos(t) + y * math.sin(t), cy - x * math.sin(t) + y * math.cos(t)) for x, y in q], z, z + .010, back=False)
def field(cx, cz, yaw, hw_, sprig=True, col='plum'):
    with p.at((cx, .515, cz), (0, yaw, 0)):
        o = [(-hw_, -.30), (-hw_, .30), (hw_, .30), (hw_, -.30)]; p.band(OAKL, o, -.035, .012, 0, .030, closed=True, faces='foi'); p.b(col, (0, 0, .004), (hw_ - .035, .265, .016), .012)
        if sprig:
            z = .021; p.curved('marigold', (0, -.17), (0, .10), .06, .008, .008, 4, z)
            for x, y, L, wd, a in ((0, .06, .13, .036, 0), (.004, .0, .12, .030, 58), (-.004, -.02, .12, .030, -58), (.006, -.08, .10, .026, 66), (-.002, -.10, .10, .026, -66)): leafp(x, y, L, wd, a, z, 'cream' if a else 'marigold')
sp = (2 * hw - 2 * CT) / 3
for i in range(3): field(-sp + sp * i, zf + .001, 0, sp / 2 - .07)
for i in range(4):
    x = -1.5 * sp + sp * i; p.b(OAKL, (x, .515, zf + .012), (.035, .345, .020), .010); p.plate(OAKL, [(0, 0), (.10, .10), (.10, .13), (0, .13)], -.028, .028, (x, .80, zf + .02), (0, -90, 0))
dg = CT * math.sqrt(2)
for q in (-1, 1): field(q * (hw - CT / 2 + .001), zf - CT / 2 + .001, 45 * q, dg / 2 - .06, False, 'cream'); field(q * (hw + .001), (zb + zf - CT) / 2, 90 * q, .145, False, 'cream')
# foot-rail follows the canted front
R_ = [(-hw - .10, zf - CT - .02), (-hw + CT - .05, zf + .13), (hw - CT + .05, zf + .13), (hw + .10, zf - CT - .02)]
for a, b in zip(R_[:-1], R_[1:]): p.cyl('brass', (a[0], .20, a[1]), (b[0], .20, b[1]), .020, seg=8)
for x, z in R_: p.puff('brass', (x, .20, z), .030, 1, jit=0)
for x in (-hw + CT + .05, 0, hw - CT - .05): p.beam('brass', (x, .20, zf), (x, .20, zf + .13), .013, .013, up=(0, 1, 0))
# keeper's side: open shelves between drawers
with p.at((0, 0, zb - .002), (0, 180, 0)):
    for q in (-1, 1):
        for j in range(3): p.b(OAKL, (q * 1.10, .27 + .26 * j, .006), (.30, .115, .014), .010); p.puff('brass', (q * 1.10, .27 + .26 * j, .035), .024, 1, jit=0)
    p.fill('plain_4A3428', [(-.70, .14), (-.70, .86), (.70, .86), (.70, .14)], .002); p.band(OAKL, [(-.70, .14), (-.70, .86), (.70, .86), (.70, .14)], -.02, .03, 0, .06, closed=True, faces='foi'); p.b(OAKL, (0, .49, .04), (.70, .014, .05), .006)
    for i, (c, ww, hh) in enumerate((('teal', .10, .20), ('cream', .08, .26), ('marigold', .11, .16), ('claret', .09, .23), ('sage', .10, .19))): p.b(c, (-.52 + .26 * i, .165 + hh / 2, .035), (ww, hh / 2, .035), .010); p.b(('cream', 'teal', 'plum', 'marigold', 'cream')[i], (.52 - .26 * i, .505 + hh * .42, .035), (ww, hh * .42, .035), .010)
y = 1.018
p.lathe('brass', (.12, y, .16), [(.085, 0), (.085, .012), (.07, .02), (.065, .05), (.04, .078), (.008, .085), (.008, .10), (.016, .105), (.001, .118)], 14)
for i, c in enumerate(('coral', 'yellow', 'sage')): x = .70 + .235 * i; p.lathe('plain_CFE3E6', (x, y, -.02), [(.085, 0), (.095, .02), (.095, .19), (.07, .23), (.07, .25)], 12); p.lathe(c, (x, y + .012, -.02), [(.02, 0), (.097, .005), (.098, .13), (.02, .14)], 12); p.lathe('brass', (x, y + .24, -.02), [(.08, 0), (.08, .03), (.03, .045), (.02, .06), (.001, .075)], 12)
with p.at((-.45, y, .06), (0, 6, 0)): p.b('claret', (0, .012, 0), (.22, .012, .15), .006); [p.b('chalk', (q * .105, .034, 0), (.10, .012, .138), .008, rot=(0, 0, -q * 4)) for q in (-1, 1)]; [p.bar('ironlt', (q * .105, .049, -.09 + .045 * i), (.075, .0008, .005), rot=(0, 0, -q * 4)) for q in (-1, 1) for i in range(5)]; p.beam('marigold', (.12, .06, .10), (.27, .075, -.02), .007, .007)
p.pot(-1.14, -.04, y=y, k=.52, bloom='rose'); teacup(p, -.83, y, .16, 1.1, 'white')
p.save(dist=.6)
