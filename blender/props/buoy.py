import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Channel buoy, 2.3 m above the water (y=0): striped cone, cage, slow amber lamp, bird on duty not included.
p = Prop('buoy')
lathe(p, 'plain_8E2140', (0, 0, 0), [(.30, -.45), (.66, -.30), (.74, -.02), (.74, -.02), (.74, .12), (.74, .12), (.60, .20)], 14)
for y0, y1, r0, r1, m in ((.20, .55, .60, .47, CLARET), (.55, .90, .47, .34, CREAM), (.90, 1.25, .34, .21, CLARET)): lathe(p, m, (0, 0, 0), [(r0, y0), (r1, y1)], 14)
lathe(p, IRON, (0, 1.25, 0), [(.21, 0), (.30, .02), (.30, .02), (.30, .06), (.30, .06), (0, .06)], 12)
for i in range(4): a = TAU * i / 4 + .4; rod(p, IRON, (math.sin(a) * .26, 1.30, math.cos(a) * .26), (math.sin(a) * .16, 1.95, math.cos(a) * .16), .018, 5)
ring(p, IRON, (0, 1.95, 0), .16, .020, 12, 5); ring(p, IRON, (0, 1.62, 0), .21, .014, 12, 4); orb(p, 'glow_FFB03A', (0, 1.58, 0), (.11, .15, .11), 9, 6); lathe(p, IRON, (0, 1.31, 0), [(.13, 0), (.11, .13), (.11, .13), (0, .13)], 8)
extrude(p, AMBER, [(-.17, 0), (.17, 0), (0, .32)], .03, c=(0, 1.99, 0)); [ring(p, IRON, (math.sin(a) * .74, .06, math.cos(a) * .74), .075, .018, 8, 4, (90, math.degrees(a) + 90, 0)) for a in (.8, .8 + math.pi)]
p.save(ground=False, dist=.35)
