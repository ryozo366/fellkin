import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Five-bar field gate, 3.2 m between posts, hung on the left (-x).
p = Prop('field_gate')
for x, h in ((-1.72, 1.55), (1.72, 1.40)): slab(p, WOOD_D, (x, h / 2 - .1, 0), (.105, h / 2 + .1, .105), .026, (0, 2, 0), taper=.94, warp=.006, seed=int(h * 9)); slab(p, WOOD, (x, h + .015, 0), (.125, .035, .125), .018)
for i, y in enumerate((.28, .47, .67, .88, 1.13)): beam(p, WOOD_L, (-1.52, y, 0), (1.52, y, 0), .045, .085 if i < 4 else .11, .012)
for x, w_ in ((-1.50, .11), (1.50, .09), (0, .08)): beam(p, WOOD, (x, .18, .012 if x else .03), (x, 1.24 if x else 1.15, .012 if x else .03), .05, w_, .012, up=(1, 0, 0))
beam(p, WOOD, (-1.42, .26, .036), (-.06, 1.08, .036), .032, .085, .010); beam(p, WOOD, (1.42, .26, .036), (.06, 1.08, .036), .032, .085, .010)
for y in (.47, 1.13): beam(p, IRON, (-1.70, y, .066), (-1.05, y, .066), .014, .045, 0)
beam(p, IRON, (1.36, .92, .066), (1.70, .92, .066), .016, .05, 0); ring(p, IRON, (1.36, 1.00, .066), .055, .011, 8, 4, (90, 0, 0))
p.save(dist=.35)
