import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Full goal, 6.4 x 2.4 m, mouth on +z, net 1.8 m deep behind.
p = Prop('goal_net'); W_, H, D = 3.2, 2.4, 1.8; WH, NET = 'plain_FFFDF5', 'plain_DDE6EA'
for s in (1, -1): rod(p, WH, (s * W_, 0, 0), (s * W_, H, 0), .058, 10); orb(p, WH, (s * W_, H, 0), .060, 10, 6); sweep(p, WH, [(s * W_, H, 0), (s * W_, H - .02, -.55), (s * W_, H - .32, -.95), (s * W_, .02, -D)], [.026], 9, 5); rod(p, WH, (s * W_, .02, 0), (s * W_, .02, -D), .026, 5)
rod(p, WH, (-W_, H, 0), (W_, H, 0), .058, 10); rod(p, WH, (-W_, .025, -D), (W_, .025, -D), .026, 5)
C = catmull([(0, H, 0), (0, H - .02, -.55), (0, H - .32, -.95), (0, .02, -D)], 9)
sag = lambda x, i: V(0, -.05 * math.sin(math.pi * i / 8) * math.cos(x / W_ * 1.5), -.07 * math.sin(math.pi * i / 8) * math.cos(x / W_ * 1.5))
def twine(a, b): rod(p, NET, a, b, .0085, 3)
for x in np.linspace(-W_, W_, 18)[1:-1]:
    for i in (0, 2, 4, 6): twine(C[i] + V(x, 0, 0) + sag(x, i), C[i + 2] + V(x, 0, 0) + sag(x, i + 2))
for i in range(1, 8):
    X = np.linspace(-W_, W_, 5)
    for a, b in zip(X, X[1:]): twine(C[i] + V(a, 0, 0) + sag(a, i), C[i] + V(b, 0, 0) + sag(b, i))
prof = lambda z: np.interp(-z, -C[:, 2], C[:, 1])
for s in (1, -1):
    for z in (-.36, -.72, -1.08, -1.44): twine((s * W_, .02, z), (s * W_, prof(z), z))
    for y in (.4, .8, 1.2, 1.6, 2.0): zz = np.interp(-y, -C[:, 1], C[:, 2]); twine((s * W_, y, 0), (s * W_, y, zz))
p.save(dist=.25, ao=.4)
