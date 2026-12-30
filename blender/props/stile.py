import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Wooden step stile, crossed along z: tall hand post, two treads on stub legs, low rails either side, a round waymark.
p = Prop('stile')
for x, h in ((-.62, 1.62), (.62, 1.18)): slab(p, WOOD_D, (x, h / 2 - .08, 0), (.075, h / 2 + .08, .075), .020, (0, 3, 0), warp=.006, seed=int(h * 10))
orb(p, WOOD_D, (-.62, 1.58, 0), (.085, .07, .085), 8, 5)
for y in (1.02, .70): beam(p, WOOD, (-.70, y, 0), (.70, y + .01, 0), .05, .12, .015)
for y, z, L in ((.34, .02, .62), (.62, -.05, .40)):
    slab(p, WOOD_L, (.02 if y < .5 else -.10, y, z), (.17, .032, L), .014, (0, 8 if y < .5 else -6, 0), warp=.006, seed=5)
    for s in (1, -1): slab(p, WOOD_D, ((.02 if y < .5 else -.10) + s * L * .1, y / 2 - .06, z + s * (L - .10)), (.052, y / 2 + .03, .052), .014)
with p.at((-.62, 1.30, .078), (90, 0, 0)): lathe(p, AMBER, (0, 0, 0), [(.058, -.01), (.058, .012), (.058, .012), (0, .014)], 12)
extrude(p, INK, [(-.012, -.03), (.012, -.03), (.012, .004), (.030, .004), (0, .036), (-.030, .004), (-.012, .004)], .006, c=(-.62, 1.30, .094))
p.save(dist=.35)
