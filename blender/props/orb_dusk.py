import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Dusk: violet iron tracery of pointed arches, a crescent on top, the amber heart burning low.
def pattern(p, m, t, path, strap, C, R, a, b, part):
    n = 5
    for i in range(n):
        c0 = TAU * i / n
        for s in (1, -1): h = TAU / n * .5; strap(p, m, path(lambda l: c0 + s * h * (1 - ((l - a) / (b - a)) ** 1.9 if part == 'lid' else 1 - ((b - l) / (b - a)) ** 1.9), a, b, 6 if part == 'lid' else 7), [.0115, .0095, .0085] if part == 'lid' else [.0085, .0095, .0115], C, .092, R)
def top(p, m, t):
    A = np.linspace(-2.25, 2.25, 9); o = [(math.sin(x) * .022, -math.cos(x) * .022) for x in A]; i_ = [(math.sin(x) * .0165, -math.cos(x) * .0165 + .0072) for x in A[::-1]][1:-1]; extrude(p, 'plain_B9A8E8', o + i_, .007, c=(0, .260, 0))
tether_orb('orb_dusk', '6A5B96', '3B3358', '#B8431C', '#F28A2A', '#FFC766', pattern, top)
