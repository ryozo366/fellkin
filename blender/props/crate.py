import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Market crate, 0.8 m: framed boards with a brace on each side and rope handles.
p = Prop('crate'); h = .36; slab(p, 'plain_8A6A4C', (0, .37, 0), (h, .34, h), 0)
for s in range(4):
    with p.at((0, 0, 0), (0, 90 * s, 0)):
        for i, y in enumerate((.145, .37, .595)): slab(p, [WOOD_L, WOOD, WOOD_L][(i + s) % 3], (0, y, h + .012), (h, .100, .012), 0)
        beam(p, WOOD, (-.31, .08, h + .036), (.31, .66, h + .036), .022, .085, 0, up=(0, 1, 0)); slab(p, WOOD_D, (-h - .01, .37, h + .01), (.045, .37, .045), .012)
        for y in (.045, .695): beam(p, WOOD_D, (-h + .03, y, h + .022), (h - .03, y, h + .022), .040, .075, .008 if y > .5 else 0)
slab(p, WOOD, (-.19, .725, 0), (.165, .014, .35), .006); slab(p, WOOD_L, (.19, .728, 0), (.165, .014, .35), .006)
p.save(dist=.25)
