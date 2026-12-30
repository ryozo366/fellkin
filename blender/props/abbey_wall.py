import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ruin import *
# Abbey nave wall, 10 m: two lancets and a broken third, buttresses between, falling away to a stump at +x.
p = Ruin('abbey_wall', 113); t = .95; win = [dict(x=x, y=1.7, w=1.35, h=3.3, kind='point', rise=1.25) for x in (-3.3, -.5)]
H = lambda x: 6.3 + .4 * math.sin(x * 2) if x < .9 else 5.6 - (x - .9) * 1.05 if x < 1.6 else 1.7 if x < 3 else 3.6 - (x - 3) * 1.1
p.rwall(10, t, H, win, seed=7, step=.62)
for q, k in zip(win, (2, 2)): p.lancet(q['x'], q['y'], q['w'], q['h'], t, k, rise=1.25, broken=0 if q['x'] < -1 else 1)
for f in (0, 180):
    with p.at((0, 0, 0), (0, f, 0)):
        k = 1 if f == 0 else -1
        for x in (-3.3, -.5, 2.3): p.b(Q, (k * x, 1.62, t / 2 + .02), (.86, .09, .13), .03)
        p.b(Q, (-k * 2.0, 5.55, t / 2 + .02), (2.85, .10, .10), .03); p.b(Q, (0, .30, t / 2 + .02), (5.0, .32, .10), .05)
p.b(Q, (2.3, 1.95, 0), (.07, .26, .10), .02)
for x, h in ((-4.75, 5.4), (-1.9, 5.4), (.9, 5.0), (3.75, 2.6)): p.buttress(x, t / 2, h, .40, .95)
p.ivy([(-4.6, .1), (-4.3, 1.6), (-4.5, 3.4), (-3.9, 5.2), (-2.6, 5.9)], t / 2 + .05, .34, 3); p.ivy([(1.2, .1), (1.5, 1.2), (1.2, 2.6), (1.5, 3.9)], t / 2 + .05, .32, 6)
with p.at((0, 0, 0), (0, 180, 0)): p.ivy([(-.35, .1), (.05, 1.6), (-.45, 3.4), (.3, 5.0)], t / 2 + .05, .36, 8)
p.stones([(4.4, 1.5), (3.4, 2.2), (5.6, .5), (5.3, -1.0), (2.4, 1.7), (-2.6, 1.9), (3.9, -1.4)], 5, k=.42); p.turf([(-5.1, 1.0), (4.9, 1.0), (.0, 1.0), (-3.2, -.95)], .38)
p.wonk(.03, seed=4, H=6); p.save(dist=1.8)
