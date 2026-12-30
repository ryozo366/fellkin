import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Hand valve on a teal standpipe, wheel facing +z at 1.05 m (node 'wheel', turns about z), pressure dial above.
p = Prop('valve_wheel'); T, TD = 'plain_2C8C8C', 'plain_1F6A70'; Y = 1.05
lathe(p, TD, (0, 0, 0), [(.30, 0), (.30, .06), (.30, .06), (.16, .075), (.155, .16)], 10); [orb(p, IRON, (math.sin(a) * .235, .068, math.cos(a) * .235), (.026, .020, .026), 5, 2) for a in np.linspace(.4, .4 + TAU, 6, endpoint=False)]
lathe(p, T, (0, 0, 0), [(.135, .10), (.135, Y + .05)], 10); lathe(p, TD, (0, .62, 0), [(.135, -.05), (.185, -.05), (.185, -.05), (.185, .05), (.185, .05), (.135, .05)], 10); lathe(p, TD, (0, Y + .05, 0), [(.165, -.02), (.18, .02), (.18, .02), (.15, .10), (.05, .15), (0, .155)], 10)
with p.at((0, Y, 0), (90, 0, 0)): lathe(p, T, (0, 0, 0), [(.11, 0), (.11, .16)], 10); lathe(p, TD, (0, 0, 0), [(.11, .14), (.15, .14), (.15, .14), (.15, .20), (.15, .20), (.07, .21)], 10); lathe(p, BRASS, (0, 0, 0), [(.045, .20), (.045, .285)], 8)
rod(p, BRASS, (0, Y + .18, 0), (0, Y + .30, .0), .022, 6)
with p.at((0, Y + .40, -.02), (90, 0, 0)): lathe(p, BRASS, (0, 0, 0), [(0, -.05), (.11, -.05), (.125, -.03), (.125, .05), (.125, .05), (.105, .05), (.105, .05), (.105, .035)], 10); disc(p, CREAM, (0, .036, 0), .106, seg=14)
extrude(p, CLARET, [(-.010, -.02), (.010, -.02), (0, .085)], .006, c=(0, Y + .40, .022), rot=(0, 0, -38)); [bar(p, INK, (math.sin(a) * .075, Y + .40 + math.cos(a) * .075, .018), (math.sin(a) * .094, Y + .40 + math.cos(a) * .094, .018), .008) for a in np.linspace(-2.1, 2.1, 3)]
with p.node('wheel', (0, Y, .30)):
    ring(p, CLARET, (0, Y, .30), .29, .034, 16, 5, (90, 0, 0))
    for i in range(5): a = TAU * i / 5 + .3; d = V(math.sin(a), math.cos(a), 0); rod(p, CLARET, V(0, Y, .285) + d * .04, V(0, Y, .30) + d * .28, .024, 5, .019)
    with p.at((0, Y, .30), (90, 0, 0)): lathe(p, BRASS, (0, 0, 0), [(.065, -.03), (.065, .02), (.065, .02), (.040, .045), (0, .05)], 10)
    orb(p, CREAM, (0, Y + .29, .345), .036, 6, 4)
p.save(dist=.3)
