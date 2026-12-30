import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Tilted outcrop of quarried slate: thick beds stepping back from the lip, 1.7 m at the raised end.
p = Prop('slate_slab'); rg = np.random.default_rng(2)
with p.at((.05, .05, 0), (0, 12, 19)):
    for i, (x, y, z, a, b, h) in enumerate([(0, 0, 0, 1.40, .98, .17), (-.10, .30, .02, 1.20, .84, .125), (.08, .55, -.06, 1.02, .76, .115), (-.02, .78, .02, .80, .60, .11), (.16, .985, .05, .55, .44, .09)]): slab(p, ['plain_56657A', 'plain_6B7C92', 'plain_4F5D72'][i % 3], (x, y, z), (a, h, b), .045, (0, (rg.random() - .5) * 14, 0), warp=.045, seed=i + 3)
slab(p, 'plain_6B7C92', (1.30, .10, .70), (.40, .09, .32), .035, (6, 30, -6), warp=.03, seed=9); slab(p, 'plain_56657A', (-1.38, .26, .30), (.38, .075, .48), .03, (0, -20, 62), warp=.03, seed=12)
p.save(dist=.5)
