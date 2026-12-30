import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# The holed stone, 2.5 m: leaning, worn through at head height, chalk lines ringing the eye.
p = Prop('standing_stone_b'); eye = V(.06, 1.62, 0)
S = [rbox((0, .85, 0), (.62, 1.05, .27), .16, (0, 0, -3)), ball((.05, 1.62, 0), (.74, .78, .29)), ball((.24, 2.12, 0), (.44, .40, .24))]
nz = lambda P: .035 * np.sin(P[:, 0] * 5 + P[:, 1] * 3.1) * np.cos(P[:, 2] * 6 + P[:, 1] * 2.3); c0, c1, c2 = hexlin('#C2B7A5'), hexlin('#928A82'), hexlin('#8FAF55')
def paint(P, N):
    c = mix(np.tile(c0, (len(P), 1)), c1, sstep(1.0, -.1, P[:, 1]) * .6); r = np.hypot(P[:, 0] - eye[0], P[:, 1] - eye[1]); return mix(c, c2, sstep(.40, .05, P[:, 1]) * .8 + sstep(.55, .95, N[:, 1]) * sstep(1.9, 2.2, P[:, 1]) * .7)
sculpt(p, 'plain_FFFFFF', S, cuts=[(limb(eye - V(0, 0, 1), eye + V(0, 0, 1), .27, .27), .10)], k=.22, res=.065, tris=560, disp=nz, tint=paint, floor=-.12)
body = lambda Q: smin(smin(S[0](Q), S[1](Q), .22), S[2](Q), .22) - nz(Q)
for r0, w_, a0, a1 in ((.40, .046, 0, TAU), (.52, .034, -.6, 3.7)):
    A = np.linspace(a0, a1, 30); X = np.array([(eye[0] + math.cos(a) * (r0 + d), eye[1] + math.sin(a) * (r0 + d)) for a in A for d in (-w_ / 2, w_ / 2)])
    for s in (1, -1): Z = face_z(body, X[:, 0], X[:, 1], s); put(p, CHALK, np.c_[X, Z + s * .022], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)[::s] for i in range(29)], [(0, 0, s)] * 60)
for i, (x, z, s) in enumerate([(-.60, .24, .40), (.56, .28, .46), (.40, -.32, .40)]): tuft(p, '7DBB45', (x, -.03, z), s, 2, i)
p.save(dist=.7)
