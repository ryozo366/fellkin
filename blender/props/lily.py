import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Lily pads and two blooms, floating: water level is y=0.
p = Prop('lily')
def pad(x, z, r, a0, m, tip):
    A = np.linspace(a0 + .22, a0 + TAU - .22, 12); P = [(x, .012, z)] + [(x + math.sin(a) * r * .80, .014, z + math.cos(a) * r * .80) for a in A] + [(x + math.sin(a) * r, .014 + .035 * r / .4 + .012 * math.sin(a * 3), z + math.cos(a) * r) for a in A]; put(p, m, P, [(0, 1 + j, 2 + j) for j in range(11)], [(0, 1, 0)] * 25); put(p, tip, P, [(1 + j, 13 + j, 14 + j, 2 + j) for j in range(11)], [(0, 1, 0)] + [norm(V(-math.sin(a) * .3, 1, -math.cos(a) * .3)) for a in A] * 2)
    put(p, 'plain_3E7A45', P, [(14 + j, 13 + j, 1 + j, 2 + j) for j in range(11)], [(0, -1, 0)] * 25)
pad(0, 0, .46, .6, 'plain_5FA552', 'plain_8CC761'); pad(.66, .30, .34, 2.6, 'plain_6DB058', 'plain_9AD16C'); pad(-.52, .46, .30, 4.2, 'plain_569A4E', 'plain_86C05C'); pad(.28, -.62, .27, 5.2, 'plain_6DB058', 'plain_9AD16C')
def bloom(x, z, r, a, b, y=.03):
    with p.at((x, y, z)):
        for ring_, (n, k, up, m) in enumerate([(8, 1.0, .42, a), (7, .74, .78, b)]):
            for i in range(n): t = TAU * (i + ring_ * .5) / n; d = V(math.sin(t), 0, math.cos(t)); s = V(math.cos(t), 0, -math.sin(t)); q = [d * r * .12, d * r * .60 * k + s * r * .20 + V(0, r * up * .38, 0), d * r * k + V(0, r * up, 0), d * r * .60 * k - s * r * .20 + V(0, r * up * .38, 0)]; nn = norm(V(0, 1, 0) - d * up); put(p, m, q, [(0, 1, 2, 3)], [nn] * 4); put(p, m, q, [(3, 2, 1, 0)], [nn] * 4)
        orb(p, AMBER, (0, r * .16, 0), (r * .20, r * .18, r * .20), 7, 4)
bloom(.10, .06, .22, 'plain_FBE3EE', 'plain_FFFDF5'); bloom(-.50, .44, .16, 'plain_F49AB8', 'plain_FBD3E0', .03)
p.save(ground=False, dist=.2)
