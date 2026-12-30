import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Iron street lamp, 3.5 m: fluted foot, collars, ladder bar, four-sided lantern with a little gilded crown vent.
p = Prop('lamppost'); G_ = 'plain_2F5D5A'; GD = 'plain_264A4A'
lathe(p, GD, (0, 0, 0), [(.21, 0), (.21, .10), (.21, .10), (.17, .13), (.15, .42), (.17, .46), (.17, .50), (.17, .50), (.10, .54), (.075, .62)], 10); lathe(p, G_, (0, 0, 0), [(.062, .60), (.050, 1.6), (.044, 2.52)], 8)
for y, r in ((1.30, .078), (2.36, .070)): ring(p, BRASS, (0, y, 0), r - .018, .020, 10, 5)
rod(p, G_, (-.36, 2.44, 0), (.36, 2.44, 0), .016, 5); [orb(p, BRASS, (x, 2.44, 0), .032, 6, 4) for x in (-.37, .37)]
with p.at((0, 2.52, 0), (0, 45, 0)):
    lathe(p, GD, (0, 0, 0), [(.05, 0), (.15, .05), (.155, .05), (.155, .09), (.155, .09), (.12, .09)], 4)
    b, t, y0, y1 = .128, .205, .09, .56; q = lambda r, y, k: V(math.sin(k * math.pi / 2) * r, y, math.cos(k * math.pi / 2) * r)
    for k in range(4): p.mesh('glow_FFD890', [q(b, y0, k), q(b, y0, k + 1), q(t, y1, k + 1), q(t, y1, k)], [(0, 1, 2, 3)]); bar(p, GD, q(b + .012, y0, k), q(t + .012, y1, k), .026, .026)
    lathe(p, GD, (0, 0, 0), [(.20, .55), (.245, .555), (.245, .555), (.245, .585), (.245, .585), (.10, .73), (.10, .73), (.085, .73), (.085, .80), (.085, .80), (.125, .805), (.02, .875)], 4)
orb(p, BRASS, (0, 3.43, 0), .035, 7, 5)
p.save(dist=.35)
