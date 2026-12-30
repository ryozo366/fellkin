import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Copper: plain hoops and staves, like a storm lantern.
def pattern(p, m, t, path, strap, C, R, a, b, part):
    for i in range(6): strap(p, m, path(lambda l: TAU * (i + .5) / 6, a, b, 6 if part == 'base' else 5), [.013], C, .092, R)
    if part == 'base': strap(p, m, [(math.sin(x) * .92, -.39, math.cos(x) * .92) for x in np.linspace(0, TAU, 19)], [.011], C, .092, R - .001)
tether_orb('orb_copper', 'CF7B4E', '8C4B38', '#E8701C', '#FFAE3C', '#FFE08C', pattern, lambda p, m, t: loop_(p, m, .256))
