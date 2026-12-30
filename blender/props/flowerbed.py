import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Village-green flowerbed, 2.0 x 0.8 m: field-stone kerb, dark soil, a cushion of leaves and nine big blooms.
p = Prop('flowerbed'); rng = np.random.default_rng(3)
# kerb of rounded field stones: sits in the turf at any height without a sawn edge showing
K = [(x + (.07 if z > 0 else -.03), z * .43) for z in (1, -1) for x in np.linspace(-.92, .92, 8)] + [(sx * 1.03, z) for sx in (1, -1) for z in (-.22, .02, .25)]
for i, (x, z) in enumerate(K): rock(p, ['#C2B7A5', '#A89E93', '#B5AA9A', '#CFC5B2'][i * 7 % 4], (x, .07, z), (.135 + .02 * rng.random(), .135 + .035 * rng.random(), .10 + .02 * rng.random()), 40 + i, 9, .22, rot=(0, 0 if i < 16 else 90, 0))
P = [(x, .15 + .07 * (1 - (x / .98) ** 2) * (1 - (z / .38) ** 2), z) for x in np.linspace(-.98, .98, 5) for z in (-.38, 0, .38)]; put(p, 'plain_5E4436', P, [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(4) for j in range(2)], [(0, 1, 0)] * 15)
C, N, S = [], [], []
for i in range(34): x, z = -.86 + 1.72 * ((i * .618) % 1), -.27 + .54 * ((i * .382 + .1) % 1); C.append(V(x, .25 + .07 * rng.random(), z)); N.append(norm(V(rng.normal() * .5, .9, rng.normal() * .5 + z))); S.append(norm(V(x * .3, 1, z * 1.2)))
cards(p, LEAF('569A45'), C, N, S, [.38] * 34, 'small', rng)
B = [(CLARET, AMBER), ('plain_F49AB8', CREAM), (AMBER, 'plain_8A4A2C'), ('plain_FFFDF5', AMBER)]
for i, (x, z, h, r) in enumerate([(-.80, .10, .40, .13), (-.52, -.16, .50, .14), (-.34, .18, .37, .12), (-.06, -.05, .55, .15), (.16, .22, .38, .12), (.36, -.18, .49, .14), (.54, .14, .42, .13), (.80, -.06, .47, .13), (.02, -.28, .43, .11)]): rod(p, 'plain_4E8A3E', (x, .15, z), (x, h, z), .010, 3); daisy(p, *B[i % 4], (x, h, z), r, 7 if i % 2 else 6, (12 + 20 * (z > 0), 0, -14 * x), cup=.35)
p.save(dist=.3)
