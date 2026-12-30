import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Gilt: interlaced knotwork loops round the waist, the hill-figure's own line, under a three-leaf crest.
def pattern(p, m, t, path, strap, C, R, a, b, part):
    n = 4 if part == 'base' else 3; mid, amp = (a + b) / 2, (b - a) / 2
    for s in (1, -1): X = np.linspace(0, TAU, 41 if part == 'base' else 28); strap(p, m, [(math.sin(x) * math.cos(l), math.sin(l), math.cos(x) * math.cos(l)) for x in X for l in [mid + s * amp * .92 * math.sin(n * x)]], [.0088 if part == 'base' else .008], C, .092, R + (.0012 if s > 0 else -.0008))
def top(p, m, t):
    for a in (-52, 0, 52): extrude(p, m, [(0, .0), (.0085, .012), (.0065, .026), (0, .036), (-.0065, .026), (-.0085, .012)], .007, .0015, c=(-math.sin(math.radians(a)) * .004, .238, 0), rot=(0, 0, a))
    orb(p, 'plain_1FA3A3', (0, .240, 0), .0088, 7, 5)
tether_orb('orb_gilt', 'F2C24E', 'B27C2C', '#F0861F', '#FFC24A', '#FFF0B4', pattern, top)
