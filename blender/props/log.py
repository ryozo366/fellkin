import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Hollow fallen log, 2.4 m along x: mossy back, pale ringed ends, one snapped bough, shelf fungi.
p = Prop('log'); R = .34; n, seg = 9, 12; X = np.linspace(-1.2, 1.2, n); rng = np.random.default_rng(7); b0, b1, mo = hexlin('#8B7059'), hexlin('#5F4A40'), hexlin('#86AE48'); P, N, T = [], [], []
for x in X:
    for j in range(seg): a = TAU * j / seg; k = R * (1 + .05 * math.cos(5 * a + x * 2) + .05 * math.sin(x * 3.1) + (.09 if abs(x) > 1.1 else 0)); P.append((x, R * .92 + math.cos(a) * k, math.sin(a) * k)); N.append((0, math.cos(a), math.sin(a)))
P, N = np.array(P), np.array(N); t = mix(mix(np.tile(b0, (len(P), 1)), b1, .5 + .5 * np.cos(5 * np.arctan2(N[:, 2], N[:, 1]) + P[:, 0] * 2 + math.pi)), mo, sstep(.45, .85, N[:, 1] + .22 * np.sin(P[:, 0] * 3.3)))
put(p, 'plain_FFFFFF', P, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j)[::1] for i in range(n - 1) for j in range(seg)], N, tint=t)
for s in (1, -1):
    o = P[-seg:] if s > 0 else P[:seg]; c = V(s * 1.2, R * .92, 0); rings = [(1.0, 0, 'plain_D9B88A'), (.86, .006, 'plain_C39C6C'), (.80, .006, 'plain_DDBE92'), (.64, .004, 'plain_4A3530')]
    for (k0, h0, m), (k1, h1, _) in zip(rings, rings[1:]): A_, B_ = c + (o - c) * k0 + V(s * h0, 0, 0), c + (o - c) * k1 + V(s * h1, 0, 0); p.mesh(m, np.r_[A_, B_], [(j, (j + 1) % seg, seg + (j + 1) % seg, seg + j)[::s] for j in range(seg)])
    A_, B_ = c + (o - c) * .64, c + (o - c) * .5 - V(s * .7, 0, 0); p.mesh('plain_4A3530', np.r_[A_, B_], [(j, (j + 1) % seg, seg + (j + 1) % seg, seg + j)[::s] for j in range(seg)] + [tuple(range(seg, 2 * seg))[::s]], False)
sweep(p, OAK_BARK, [(.45, R * 1.2, .10), (.55, R * 2.1, .24), (.62, R * 2.7, .30)], [.13, .095, .075], 4, 7, cap=(False, False)); 
with p.at((.62, R * 2.7, .30), (20, 0, -12)): disc(p, 'plain_D9B88A', (0, .004, 0), .078, seg=7)
for x, y, z, r, a in [(-.55, .42, R * .98, .13, 0), (-.36, .30, R * 1.0, .10, 0), (-.72, .26, R * .94, .09, 0)]: lathe(p, 'plain_E9C08C', (x, y, z), [(0, -.022), (r, .0), (r, .0), (r * .92, .018), (0, .034)], 10)
p.save(dist=.35)
