import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Village finger-post, 2.7 m: oak post, three painted arms, copper acorn finial.
p = Prop('signpost')
slab(p, WOOD_D, (0, 1.22, 0), (.075, 1.34, .075), .022, taper=.90); lathe(p, 'plain_4FA58F', (0, 2.55, 0), [(.10, 0), (.115, .035), (.115, .035), (.05, .05), (.045, .07), (.085, .085), (.092, .11), (.092, .11), (.075, .15), (.045, .20), (0, .235)], 10)
def arm(y, yaw, L, m, tag, lines):
    with p.at((0, y, 0), (0, yaw, 0)):
        a, h = .10, .115; extrude(p, m, [(a, -h), (a + L, -h), (a + L + .15, 0), (a + L, h), (a, h)], .042, .010, c=(0, 0, 0)); extrude(p, tag, [(a + .02, -h + .012), (a + .075, -h + .012), (a + .075, h - .012), (a + .02, h - .012)], .050)
        for y0, x0, x1 in lines: slab(p, INK, ((x0 + x1) / 2 + a, y0, 0), ((x1 - x0) / 2, .020, .0255), 0)
arm(2.28, 18, .80, CREAM, CLARET, [(.035, .16, .62), (-.045, .16, .46)]); arm(1.98, 196, .70, CREAM, TEAL, [(0, .16, .60)]); arm(1.68, -52, .62, CREAM, AMBER, [(0, .16, .50)])
rock(p, '#A89E93', (.16, .05, .10), (.20, .14, .16), 3, 10, .14); rock(p, '#9A9088', (-.17, .04, .08), (.15, .11, .14), 8, 10, .14); rock(p, '#B0A598', (.0, .04, -.18), (.18, .11, .13), 12, 10, .14)
p.save(dist=.35)
