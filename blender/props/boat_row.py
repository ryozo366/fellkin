import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Clinker rowing boat, 3.4 m, bow at +z, afloat at y=0 (draws 0.14 m): teal top strake, two thwarts, shipped oars.
p = Prop('boat_row'); hull(p, 3.4, 1.34, .52, sheer=.17, draft=.14, n=10, floor=.19)
for z, w_ in ((-1.05, .50), (-.10, .60), (.80, .48)): slab(p, WOOD_L, (0, .24, z), (w_, .020, .115), .010)
for s in (1, -1): beam(p, WOOD_D, (s * .02, -.035, -1.5), (s * .02, -.02, 1.1), .03, .03, 0); lathe(p, IRON, (s * .665, .405, -.42), [(.012, 0), (.012, .06), (.030, .08), (.030, .10)], 6)
for s in (1, -1):
    a, b = V(s * .30, .275, -1.25), V(s * .24, .335, 1.05); rod(p, WOOD_L, a, b, .021, 6); u = norm(b - a); c = b + u * .22; pts = [(-.02, -.24), (.02, -.24), (.075, -.06), (.080, .18), (.05, .24), (-.05, .24), (-.080, .18), (-.075, -.06)]
    with p.at(c, (90 - math.degrees(math.asin(u[1])), 0, 0)): extrude(p, CREAM, pts, .022); extrude(p, CLARET, [(-.081, .10), (.081, .10), (.078, .18), (-.078, .18)], .026)
ring(p, ROPE, (0, .30, 1.18), .10, .022, 12, 5, (8, 0, 0)); ring(p, ROPE, (.02, .335, 1.18), .085, .020, 12, 5, (8, 30, 0))
p.save(ground=False, dist=.35)
