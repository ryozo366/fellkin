import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ruin import *
# Abbey bell-tower, 17 m at its one surviving pinnacle: the +x +z corner has fallen away, opening the storeys to the sky.
p = Ruin('abbey_tower', 117); w = 6.4; t = 1.0; hw = w / 2 - t / 2
top = {0: lambda x: 14.4 - max(0, x + .4) * 2.3, 90: lambda x: 14.2 - max(0, -x + 1.0) * 1.9, 180: lambda x: 14.4 - max(0, x - 1.6) * .8, -90: lambda x: 14.6 - max(0, -x - 2.4) * .6}
door = dict(x=0, y=0, w=2.4, h=4.3, kind='point', rise=1.9); bell = dict(x=0, y=8.4, w=2.0, h=4.0, kind='point', rise=1.6)
for a, hs in ((0, [door]), (90, [dict(x=.6, y=2.2, w=1.0, h=2.6, kind='point', rise=.9)]), (180, [door, bell]), (-90, [dict(x=0, y=2.2, w=1.0, h=2.6, kind='point', rise=.9), bell])):
    with p.at((0, 0, 0), (0, a, 0)):
        with p.at((0, 0, hw)):
            p.rwall(w if a % 180 == 0 else w - 2 * t, t, top[a], hs, seed=a % 97 + 3, step=.66, ends=(a % 180 == 0, a % 180 == 0))
            for q in hs: p.lancet(q['x'], q['y'], q['w'], q['h'], t, 2 if q is bell else 0, rise=q['rise'])
            for y, x0, x1 in ((.35, -w / 2, w / 2), (6.6, -w / 2, w / 2 if a != 0 else 2.6), (7.7, -w / 2, w / 2 if a not in (0, 90) else (2.2 if a == 0 else w / 2))):
                if y < 1 and any(q is door for q in hs): p.b(Q, (-2.35, y, t / 2 + .02), (.86, .38, .12), .05); p.b(Q, (2.35, y, t / 2 + .02), (.86, .38, .12), .05)
                else: p.b(Q, ((x0 + x1) / 2, y, t / 2 + .02), ((x1 - x0) / 2 + .02, .38 if y < 1 else .11, .12), .04)
# clasping corner buttresses
for sx, sz, h in ((-1, 1, 13.2), (-1, -1, 14.0), (1, -1, 12.4), (1, 1, 7.0)):
    for yaw, (x, z) in ((0 if sz > 0 else 180, (sx * (w / 2 - .5), sz * w / 2)), (90 if sx > 0 else -90, (sx * w / 2, sz * (w / 2 - .5)))): p.buttress(x, z, h, .48, .85, yaw)
# surviving pinnacle on the north-west corner
p.b(S, (-w / 2 + .35, 14.9, -w / 2 + .35), (.52, 1.0, .52), .06); p.b(Q, (-w / 2 + .35, 15.9, -w / 2 + .35), (.62, .12, .62), .04); p.box(Q, (-w / 2 + .35, 16.9, -w / 2 + .35), (.44, .95, .44), None, .03, 1, .12); p.puff(Q, (-w / 2 + .35, 17.9, -w / 2 + .35), .16, jit=0)
# broken floor beams and a stub of stair inside
for i, z in enumerate((-1.6, -.5, .6)): p.beam('timber#6B5242', (-2.4, 6.7, z), (.9 - .8 * i, 6.62 - .2 * i, z), .13, .15, .02)
for i in range(9): a = math.radians(200 + 16 * i); p.b(D_, (1.2 + 1.0 * math.sin(a), .2 + .38 * i, -1.2 + 1.0 * math.cos(a)), (.55, .19, .24), .03, rot=(0, math.degrees(a) + 90, 0))
with p.at((0, 0, 0)): p.ivy([(-2.9, .1), (-2.6, 2.4), (-2.9, 5.0), (-2.2, 7.4), (-2.5, 10.0), (-1.5, 12.2)], w / 2 + .05, .44, 3); p.ivy([(2.0, .1), (2.3, 1.8), (1.9, 3.8), (2.4, 5.6)], w / 2 + .05, .38, 5)
with p.at((0, 0, 0), (0, 90, 0)): p.ivy([(-1.8, .1), (-2.1, 2.4), (-1.6, 4.8), (-2.0, 7.0)], w / 2 + .05, .42, 7)
with p.at((0, 0, 0), (0, -90, 0)): p.ivy([(2.0, .1), (1.7, 2.6), (2.1, 5.2)], w / 2 + .05, .40, 9)
p.stones([(4.4, 4.2), (3.4, 5.0), (5.2, 3.0), (4.9, 5.2), (2.4, 4.4), (5.6, 1.2), (3.7, 3.9), (-4.4, 3.6), (4.2, -3.9)], 9, k=.58); p.turf([(-4.0, 2.6), (4.6, .2), (1.9, 4.0), (-3.6, -3.9)], .5)
p.wonk(.03, seed=6, H=12); p.save(dist=2.4)
