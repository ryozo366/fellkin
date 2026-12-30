import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Clip-on raft for the bike, same origin and heading (+z): two marigold floats with claret noses, cross struts at the axles, grab lines, a stern rudder and pennant. Rides with the waterline near y=0.12.
p = Prop('raft_kit'); X = .46
for s in (1, -1):
    path = [(s * X, .15, -1.02), (s * X, .13, -.80), (s * X, .13, 0), (s * X, .13, .62), (s * X * .97, .18, .98), (s * X * .92, .28, 1.24)]; C = catmull(path, 15); r = np.interp(np.linspace(0, 1, 15), [0, .05, .12, .5, .8, .93, 1], [.055, .115, .155, .165, .150, .095, .030])
    sweep(p, AMBER, C[1:12], r[1:12], 11, 12, cap=(False, False), curve=False); sweep(p, CLARET, C[11:], r[11:], 4, 12, cap=(False, True), curve=False); sweep(p, CLARET, C[:2], r[:2], 2, 12, cap=(True, False), curve=False)
    for z in (-.46, .05, .56): i = np.argmin(np.abs(C[:, 2] - z)); k = np.interp(z, C[:, 2], r); y = np.interp(z, C[:, 2], C[:, 1]); sweep(p, CREAM, [(s * X, y, z - .035), (s * X, y, z + .035)], [k + .006], 2, 12, cap=(False, False), curve=False)
    L = [(s * (X + .115), .245, -.70)] + [(s * (X + .150), .235 - .05 * (i % 2), -.70 + .17 * i) for i in range(1, 9)] + [(s * (X + .10), .27, .82)]; sweep(p, ROPE, L, [.010], 28, 4)
    lathe(p, IRON, (s * X, .285, -.22), [(.022, 0), (.022, .018), (.022, .018), (.014, .020), (.014, .034), (0, .036)], 8)
for z, y in ((-.46, .325), (.56, .325)):
    sweep(p, 'plain_C6CFD8', [(-X, .27, z), (-X * .72, .36, z), (-.075, y + .02, z)], [.016], 6, 6); sweep(p, 'plain_C6CFD8', [(X, .27, z), (X * .72, .36, z), (.075, y + .02, z)], [.016], 6, 6); [slab(p, TEAL, (s * .078, y, z), (.016, .035, .035), .008) for s in (1, -1)]
sweep(p, 'plain_C6CFD8', [(-X, .27, .05), (-.20, .245, .05), (.20, .245, .05), (X, .27, .05)], [.016], 8, 6); slab(p, TEAL, (0, .262, .05), (.05, .02, .045), .008)
beam(p, 'plain_C6CFD8', (0, .36, -.86), (0, .36, -.50), .03, .02, 0); sweep(p, 'plain_C6CFD8', [(-X, .24, -.86), (0, .36, -.86), (X, .24, -.86)], [.014], 7, 6); extrude(p, CREAM, [(-.10, -.22), (.05, -.24), (.07, .10), (-.03, .12)], .018, .005, c=(0, .20, -.98), rot=(0, 90, 0))
rod(p, 'plain_C6CFD8', (0, .30, -.98), (0, 1.12, -1.02), .007, 5); q = np.array([(0, 1.11, -1.02), (0, .90, -1.01), (.03, .985, -1.36)]); [put(p, CLARET, q + V(o * .002, 0, 0), [(0, 1, 2)[::-o]], [(o, 0, 0)] * 3) for o in (1, -1)]
p.save(ground=False, dist=.3)
