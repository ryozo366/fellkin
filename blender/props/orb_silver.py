import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Silver: a woven diamond lattice, two sets of strips winding opposite ways.
def pattern(p, m, t, path, strap, C, R, a, b, part):
    for i in range(5):
        for s in (1, -1): strap(p, m, path(lambda l: TAU * i / 5 + s * l * 1.05, a, b, 7 if part == 'base' else 5), [.0095], C, .092, R + (.0012 if s > 0 else -.0008))
def top(p, m, t): loop_(p, m, .257, .019, .0042); orb(p, t, (0, .238, 0), .0075, 6, 4)
tether_orb('orb_silver', 'CBD5E2', '74839B', '#EE7F22', '#FFBB4C', '#FFEBAA', pattern, top)
