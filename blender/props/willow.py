import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Weeping willow, 8 m: stout leaning trunk under a soft dome, curtains of withies that stop just above the water.
p = Prop('willow'); rng = np.random.default_rng(12); col = '7FAE57'; mat = LEAF(col)
trunk(p, OAK_BARK, [(0, -.12, 0), (.15, 1.2, 0), (-.10, 2.6, 0), (.05, 4.4, 0)], [.62, .50, .44, .26], seg=10, n=8, flare=.8, lobes=5, hgt=.28)
boughs(p, OAK_BARK, [((0, 2.3, 0), (-1.2, 3.7, .2), (-2.3, 4.8, .3), .26), ((0, 2.4, 0), (1.1, 3.9, .5), (2.2, 4.9, .8), .24), ((0, 2.6, 0), (.1, 4.0, -1.1), (.2, 4.9, -2.1), .20)])
def hang(n, r, y, h, ao, w=.70, lean=.10, up=.35):
    for i in range(n):
        a = TAU * (i + rng.random() * .8) / n; d = V(math.sin(a), 0, math.cos(a)); L = h * (.72 + .5 * rng.random()); top = d * r * (.90 + .2 * rng.random()) + V(0, y + (rng.random() - .5) * .9, 0); bot = top + d * L * lean - V(0, L, 0); mid = (top + bot) / 2 + d * L * .09
        strip(p, mat, [bot, mid, top], [L * w * .95, L * w, L * w * .8], norm(d + V(0, up, 0)), 'willow', ao=ao)
hang(9, 2.3, 4.7, 2.2, 4, .7, .05, .1); hang(16, 3.35, 4.9, 3.0, 1, .60, .05, .25); hang(20, 3.35, 5.5, 3.0, 0, .62, .13, .45); hang(16, 2.6, 6.2, 2.6, 0, .70, .30, .7)
crown(p, col, [((0, 6.0, 0), (2.5, 1.65, 2.4)), ((-2.1, 5.3, .3), (1.55, 1.15, 1.6)), ((2.1, 5.2, .5), (1.6, 1.15, 1.55)), ((.1, 5.3, -2.0), (1.6, 1.15, 1.45)), ((.2, 5.3, 1.9), (1.5, 1.1, 1.4))], n=250, size=1.35, seed=2, cell='airy', centre=(0, 4.2, 0), under=.2, blob=.84)
p.save()
