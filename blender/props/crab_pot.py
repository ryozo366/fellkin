import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Creel, 0.75 m long: slatted base, three bent hoops, twine lattice, a coil of rope and a painted float.
p = Prop('crab_pot'); L, W_, H = .36, .24, .36
for i in range(4): slab(p, WOOD, (0, .025, -.19 + .127 * i), (L + .02, .016, .034), 0)
for x in (-L, 0, L): slab(p, WOOD_D, (x, .05, 0), (.024, .016, W_), 0); sweep(p, WOOD_L, [(x, .05, -W_), (x, .22, -W_ * .96), (x, H, -.09), (x, H, .09), (x, .22, W_ * .96), (x, .05, W_)], [.014], 8, 4, cap=(False, False))
prof = catmull([(.05, -W_), (.22, -W_ * .96), (H, -.09), (H, .09), (.22, W_ * .96), (.05, W_)], 6); K = 4
fold = lambda u: -L + 2 * L * (1 - abs(1 - u % 2))  # the twine turns back at each end hoop
for s in (1, -1):
    for j in range(K):
        Q = [(fold((j + .5) / K + s * i / 5 * .60 + 2), *prof[i]) for i in range(6)]
        for A_, B_ in zip(Q, Q[1:]): rod(p, 'plain_3F8F8A', A_, B_, .0065, 3)
for s in (1, -1):
    ring(p, ROPE, (s * L, .19, 0), .075, .011, 8, 3, (0, 0, 90))
    for a in np.linspace(0, TAU, 4, endpoint=False): d = V(0, math.cos(a), math.sin(a)); e = V(s * L, .19, 0); y = .19 + d[1] * .16; rod(p, 'plain_3F8F8A', e + d * .075, (s * L, max(.05, y), d[2] * .21), .0065, 3)
for i in range(2): ring(p, ROPE, (.30, .020 + .034 * i, .38), .105 - .012 * i, .019, 9, 3)
lathe(p, AMBER, (.05, .06, .40), [(0, -.06), (.055, -.045), (.075, .0), (.055, .045), (0, .06)], 7); lathe(p, CLARET, (.05, .06, .40), [(.076, -.014), (.079, 0), (.076, .014)], 7)
p.save(dist=.15, ao=.6)
