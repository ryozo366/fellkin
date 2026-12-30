import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Canal sluice, 3.6 m wide: two dressed-stone piers, iron headframe with cog and rack, oak paddle. Node 'gate' lifts along +y; 1.7 m clears the opening.
p = Prop('sluice_gate')
for s in (1, -1):
    for i in range(4): slab(p, [STONE, 'plain_A99F92', STONE_L][(i + (s > 0)) % 3], (s * 1.46, .27 + .54 * i - .10, 0), (.335 - .008 * i, .268, .44 - .008 * i), .035, warp=.006, seed=i + 5 * s + 9)
    slab(p, STONE_L, (s * 1.46, 2.17, 0), (.40, .09, .50), .035); beam(p, 'plain_4C5A69', (s * 1.10, 0, 0), (s * 1.10, 3.49, 0), .09, .22, .012, up=(0, 0, 1)); slab(p, IRON, (s * 1.10, 2.29, 0), (.14, .03, .20), .01)
beam(p, 'plain_2F5D5A', (-1.30, 3.50, 0), (1.30, 3.50, 0), .26, .20, .025)
for z in (.17,):
    with p.at((.24, 3.76, 0), (90, 0, 0)):
        lathe(p, BRASS, (0, 0, 0), [(0, -.05), (.17, -.05), (.17, -.05), (.17, .05), (.17, .05), (0, .05)], 12)
        for i in range(12): a = TAU * i / 12; d = V(math.sin(a), 0, math.cos(a)); bar(p, BRASS, d * .16, d * .215, .045, .09)
    rod(p, IRON, (.24, 3.76, -.24), (.24, 3.76, .30), .03, 6, cap=True); [slab(p, IRON, (.24, 3.68, z_), (.055, .11, .02), .006) for z_ in (.16, -.16)]
    ring(p, CLARET, (.24, 3.76, .30), .19, .020, 14, 5, (90, 0, 0)); [bar(p, CLARET, (.24 - math.cos(a) * .19, 3.76 - math.sin(a) * .19, .30), (.24 + math.cos(a) * .19, 3.76 + math.sin(a) * .19, .30), .022) for a in (.3, .3 + math.pi / 2)]
slab(p, 'plain_A99F92', (0, -.03, 0), (1.14, .07, .40), .02)
with p.node('gate', (0, 0, 0)):
    for i in range(5): slab(p, [WOOD, 'plain_9A7551'][i % 2], (0, .20 + .335 * i, 0), (1.045, .164, .055), .014)
    for x in (-.62, .62): beam(p, WOOD_D, (x, .06, .085), (x, 1.70, .085), .13, .06, .012, up=(0, 0, 1))
    for y in (.32, 1.40): beam(p, IRON, (-.98, y, .125), (.98, y, .125), .020, .07, 0); [orb(p, 'plain_66727F', (x, y, .137), .024, 5, 3) for x in (-.85, -.62, 0, .62, .85)]
    beam(p, IRON, (0, 1.60, 0), (0, 4.05, 0), .09, .06, 0, up=(0, 0, 1)); [slab(p, IRON, (.062, 1.95 + .105 * i, 0), (.022, .026, .040), 0) for i in range(20)]
p.save(dist=.5)
