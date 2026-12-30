import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Found parcel, 0.36 m: plump canvas bundle tied with string, a marigold match ticket for a label.
p = Prop('pickup'); c0, c1 = hexlin('#E3D2AC'), hexlin('#B99C70')
S = [rbox((0, .105, 0), (.150, .100, .115), .070), ball((0, .13, 0), (.140, .115, .112)), limb((0, .20, 0), (.0, .262, 0), .034, .030), ball((.052, .300, .012), (.062, .034, .024), (0, 0, 38)), ball((-.050, .302, -.008), (.060, .034, .024), (0, 0, -42)), ball((.004, .312, -.018), (.026, .046, .022), (24, 0, 0))]
f = lambda P: np.min([g(P) for g in S], axis=0)
sculpt(p, 'plain_FFFFFF', S, k=.030, res=.0085, tris=340, disp=lambda P: -.006 * np.exp(-(P[:, 0] / .012) ** 2) * (P[:, 1] < .215) - .006 * np.exp(-(P[:, 2] / .012) ** 2) * (P[:, 1] < .215), tint=lambda P, N: mix(np.tile(c0, (len(P), 1)), c1, sstep(.09, .0, P[:, 1]) * .55 + np.exp(-((P[:, 1] - .235) / .020) ** 2) * .55), floor=-.01)
def band(ax):
    A = np.linspace(-.75, math.pi + .75, 13); Q = []
    for a in A:
        d = V(math.cos(a), math.sin(a) * .9, 0) if ax == 0 else V(0, math.sin(a) * .9, math.cos(a)); t = np.linspace(.02, .30, 90); X = V(0, .10, 0) + t[:, None] * d; k = np.argmax(smin(S[0](X), S[1](X), .03) > -.001); Q.append(X[k])
    [bar(p, CLARET, Q[i], Q[i + 1], .017, .010, up=(Q[i] + Q[i + 1]) / 2 - V(0, .10, 0)) for i in range(12)]
band(0); band(1); ring(p, CLARET, (0, .236, 0), .036, .010, 9, 4)
with p.at((.088, .150, .128), (-12, 16, -14)): extrude(p, AMBER, [(-.058, -.034), (-.012, -.034), (0, -.026), (.012, -.034), (.058, -.034), (.058, .034), (.012, .034), (0, .026), (-.012, .034), (-.058, .034)], .006); slab(p, CREAM, (-.030, 0, .004), (.018, .022, .001), 0); [slab(p, INK, (.030, .012 - .012 * i, .004), (.018 - .004 * i, .003, .001), 0) for i in range(3)]
bar(p, CLARET, (.035, .232, .018), (.066, .185, .120), .007)
p.save(dist=.10)
