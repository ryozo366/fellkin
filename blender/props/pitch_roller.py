import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# The great pitch roller, 2.4 m wide: ribbed iron drum on x (node 'drum', pivot on its axle, turns about x), ash frame and push bar behind at -z.
p = Prop('pitch_roller'); R, W_ = .78, .98
with p.node('drum', (0, R, 0)):
    with p.at((0, R, 0), (0, 0, 90)):
        lathe(p, 'plain_8C98A2', (0, 0, 0), [(R - .02, -W_), (R, -W_ + .03), (R, -W_ + .03), (R, W_ - .03), (R, W_ - .03), (R - .02, W_)], 28)
        for y, m in ((-W_ + .11, CLARET), (W_ - .11, CLARET), (0, CREAM)): lathe(p, m, (0, y, 0), [(R + .001, -.055), (R + .012, -.05), (R + .012, .05), (R + .001, .055)], 28)
        for s in (1, -1):
            A = [(math.sin(a), math.cos(a)) for a in np.linspace(0, TAU, 28, endpoint=False)]; f = lambda r, h: [(x * r, s * h, z * r) for x, z in A]; q = lambda o: [(j, (j + 1) % 28, 28 + (j + 1) % 28, 28 + j)[::o] for j in range(28)]
            p.mesh('plain_66727F', f(R - .02, W_) + f(R - .10, W_), q(s)); p.mesh('plain_4A5563', f(R - .10, W_) + f(R - .10, W_ - .08), q(s)); p.mesh('plain_4A5563', f(R - .10, W_ - .08), [tuple(range(28))[::s]])
            for i in range(6): a = TAU * i / 6; d = V(math.sin(a), 0, math.cos(a)); bar(p, 'plain_66727F', d * .10 + V(0, s * (W_ - .05), 0), d * (R - .09) + V(0, s * (W_ - .05), 0), .11, .05, up=(0, 1, 0))
    for i in range(8):
        a = TAU * i / 8
        for s in (1, -1): x = s * .45; slab(p, CREAM, (x, R + math.cos(a) * (R + .003), math.sin(a) * (R + .003)), (.20, .008, .028), 0, (math.degrees(a), 0, 0))
for s in (1, -1):
    with p.at((s * (W_ + .02), R, 0), (0, 0, -90 * s)): lathe(p, BRASS, (0, 0, 0), [(.12, -.05), (.12, .12), (.12, .12), (.07, .15), (.07, .15), (0, .16)], 10)
    beam(p, WOOD, (s * (W_ + .10), R, .30), (s * (W_ + .10), R + .06, -1.02), .085, .13, .02); beam(p, IRON, (s * (W_ + .10), R - .075, 0), (s * (W_ + .10), R + .075, 0), .11, .17, .01, up=(0, 0, 1))
    beam(p, WOOD_D, (s * (W_ + .10), R + .05, -.96), (s * .50, 1.12, -1.36), .075, .09, .016)
beam(p, WOOD, (-W_ - .16, R + .055, -.94), (W_ + .16, R + .055, -.94), .10, .12, .02); rod(p, WOOD_L, (-.86, 1.12, -1.36), (.86, 1.12, -1.36), .042, 8, cap=True); [rod(p, CLARET, (s * .86, 1.12, -1.36), (s * .62, 1.12, -1.36), .050, 8, cap=True) for s in (1, -1)]
p.save(dist=.5)
