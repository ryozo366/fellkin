import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# 2 m post-and-rail module along x: posts at -0.5 and 0.5, rails run the full length and butt against the next module.
p = Prop('fence')
for i, x in enumerate((-.5, .5)): slab(p, WOOD_D, (x, .50, 0), (.062, .62, .062), .018, (0, 4 * (-1) ** i, 1.2 * (-1) ** i), warp=.008, seed=i, taper=.92)
for y, dy, s in ((.86, .015, 1), (.50, -.015, 2)): beam(p, WOOD, (-1, y, .088), (1, y, .088), .045, .115, .014, warp=.0, seed=s)
for x in (-.5, .5):
    for y in (.86, .50): orb(p, IRON, (x, y, .115), .016, 5, 3)
p.save(dist=.3)
