"""Chalkanoth (boss): the hill-wyrm. A long chalk body looped on the grass, a fringed coat of living turf down its spine, glowing spirals cut in its flanks, and an old kind face."""
from fellkit import *
CHALK, TURF, TURFL, TURFD, GOLD, GROOVE, FLINT, FLINTL, DARK, DAISY, BLUSH = '#F5F0E3', '#5FA83E', '#93CC52', '#3F7F35', '#F2B040', '#B59A66', '#566176', '#8A97AC', '#3A3340', '#FFFFFF', '#E3CDB4'
m = Model('chalkanoth', 4.0, gait='slither', bounce=.6, stride=1.2, radius=1.6, gilded={CHALK: '#4A5578', TURF: '#E0892E', TURFL: '#F8C253', TURFD: '#B0602A', GOLD: '#35B8FF', GROOVE: '#2B3350', FLINT: '#E6C46A', FLINTL: '#FFE7A6', BLUSH: '#6B7BA8'})
# spine, head end first: position, radius
SP_ = [((0, 3.20, 1.16), .30), ((0, 2.74, .86), .325), ((0, 2.12, .82), .415), ((0, 1.46, 1.08), .575), ((.02, .82, 1.00), .660), ((.18, .58, .30), .590), ((.60, .50, -.40), .520), ((.86, .43, -1.16), .450), ((.66, .37, -1.90), .385), ((.12, .30, -2.38), .320), ((-.50, .24, -2.42), .255), ((-.96, .18, -2.06), .190), ((-1.14, .13, -1.52), .125), ((-1.04, .10, -1.02), .030)]
NS = 80; C = catmull([p for p, _ in SP_], NS); Rr = catmull([(r, 0, 0) for _, r in SP_], NS)[:, 0]; arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
T = norm(np.gradient(C, axis=0)); at = lambda s: np.array([np.interp(s, arc, C[:, i]) for i in range(3)]); rad = lambda s: np.interp(s, arc, Rr); tan = lambda s: norm(np.array([np.interp(s, arc, T[:, i]) for i in range(3)]))
near_s = lambda p: arc[np.argmin(np.linalg.norm(C - V(*p), axis=1))]
sN, sC = near_s((0, 1.50, 1.08)), near_s((0, .82, 1.0)); L = arc[-1]; segs = np.linspace(near_s((.44, .54, -.12)), L - .30, 10)
m.bone('hips', (.10, 1.45, -.55)).bone('chest', at(sC), 'hips').bone('neck', at(sN), 'chest').bone('head', (0, 2.98, 1.00), 'neck').bone('jaw', (0, 2.96, 1.50), 'head')
for i, s in enumerate(segs, 1): m.bone(f'seg{i}', at(s), f'seg{i-1}' if i > 1 else 'hips')
m.bone2('armL1', (.46, 1.56, 1.34), 'chest').bone2('armL2', (.78, 1.30, 1.52), 'armL1').bone2('earL1', (.38, 3.36, 1.10), 'head')
PIV = [('head', 0.0), ('neck', near_s((0, 2.86, .92))), ('chest', sN), ('hips', sC - .02)] + [(f'seg{i}', s) for i, s in enumerate(segs, 1)]   # bone i drives arc from its pivot onward
def near_arc(P):
    s = np.empty(len(P))
    for a in range(0, len(P), 4000): q = P[a:a + 4000]; s[a:a + 4000] = arc[np.argmin(((q[:, None] - C[None]) ** 2).sum(2), axis=1)]
    return s
def spineW(P):
    """Smooth skinning along the arc, so a bend is a curve and never a crease."""
    s = near_arc(P); W = np.zeros((len(P), len(PIV))); st = np.array([x for _, x in PIV][1:]); hw = np.array([.22, .34, .30] + [.24] * 10); cum = np.array([np.clip((s - a) / (2 * h) + .5, 0, 1) for a, h in zip(st, hw)]).T; cum = cum * cum * (3 - 2 * cum)
    W[:, 0] = 1 - cum[:, 0]
    for i in range(1, len(PIV)): W[:, i] = cum[:, i - 1] * (1 - (cum[:, i] if i < len(PIV) - 1 else 0))
    return [n for n, _ in PIV], W / W.sum(1, keepdims=True)
emit0 = m.emit
def emit(mat, P, N, F, colors, mul, bones, W):
    if 'seg5' in bones or bones == ['seg1']:          # re-skin the long body and its turf; keep arms, ears and the jaw as sculpted
        n2, W2 = spineW(P); W = np.asarray(W, float); keep = [i for i, b_ in enumerate(bones) if b_[:3] in ('arm', 'ear', 'jaw')]; ks = W[:, keep].sum(1, keepdims=True); names = n2 + [bones[i] for i in keep]; W = np.c_[W2 * (1 - ks), W[:, keep]]; bones = names
    emit0(mat, P, N, F, colors, mul, bones, W)
m.emit = emit

b = m.shell('body', CHALK, k=.16, tris=4500, res=.034, ao=.26)
def bone_at(s): i = max(j for j, (_, x) in enumerate(PIV) if x <= s + 1e-6); return PIV[i][0]
for i in range(1, NS - 1): b.limb(bone_at((arc[i] + arc[i + 1]) / 2), C[i], C[i + 1], Rr[i], Rr[i + 1], k=.02)
# head: a broad worn-down skull, long gentle muzzle, soft cheeks
b.ball('head', (0, 3.40, 1.26), (.430, .370, .450), k=.14).ball('head', (0, 3.17, 1.78), (.285, .225, .420), k=.20).ball('head', (0, 3.17, 2.14), (.250, .185, .200), k=.14).ball('jaw', (0, 2.99, 1.72), (.235, .125, .420), k=.07).ball2('head', (.27, 3.17, 1.36), (.180, .200, .230), k=.14)
b.limb2('head', (.150, 3.590, 1.560), (.390, 3.560, 1.400), .075, .080, k=.10)                                            # brow bone, high and arched
b.tube2('earL1', [(.36, 3.36, 1.12), (.62, 3.34, 1.02), (.92, 3.18, .90)], [.075, .120, .012], n=8, k=.05)
b.limb2('armL1', (.40, 1.56, 1.32), (.78, 1.30, 1.52), .200, .125, k=.14).limb2('armL2', (.78, 1.30, 1.52), (.72, 1.13, 1.86), .120, .095, k=.05).ball2('armL2', (.715, 1.10, 1.93), (.125, .085, .130), k=.05)
b.cut(plane((0, .008, 0), (0, 1, 0)), .05)
for s in (1, -1): b.cut(ball((.100 * s, 3.255, 2.300), (.030, .026, .050), rot=(0, 20 * s, 0)), .015)
b.paint2(BLUSH, ball((.66, 3.31, 1.120), (.210, .058, .10), rot=(0, 18, -20)), only=field(lambda x, y, z: 1.020 - z - .35 * (np.abs(x) - .5)))
for s in (1, -1):
    for a, dx, dz in ((-26, -.062, .09), (0, 0, .115), (26, .062, .09)): m.spike('armL2' if s > 0 else 'armR2', ((.715 + dx * 1.15) * s, 1.092, 1.94 + dz * .7), ((.715 + dx * 1.6) * s, 1.02, 1.95 + dz + .135), .044, FLINT, seg=6)
# horns of knapped flint, swept back like a ram's never quite are
hn = m.shell('horns', FLINT, k=.02, tris=760, res=.022, ao=.15, bone='head'); hn.tube2('head', [(.230, 3.640, 1.12), (.370, 3.900, .92), (.520, 4.050, .56), (.740, 4.080, .16), (1.000, 4.250, -.12)], [.120, .112, .092, .064, .006], n=13)
hn.paint2(FLINTL, field(lambda x, y, z: x + z * .55 - (1.02 + .05 * np.sin(y * 9)) + 9 * (x < .55)))
# living turf: one coat over the whole back, its edge combed into tufts, thick enough to throw a shadow on the chalk
def back(s):
    """Direction 'up out of the spine': straight up along the ground, backwards along the raised neck."""
    t = tan(s); w = np.clip(-t[1] * 1.15, 0, 1); d = V(0, 1, 0) * (1 - w) + V(0, 0, -1) * w; return norm(d - t * (d @ t))
CF = catmull([p for p, _ in SP_], 220); RF = catmull([(r, 0, 0) for _, r in SP_], 220)[:, 0]; aF = np.r_[0, np.cumsum(np.linalg.norm(np.diff(CF, axis=0), axis=1))]; BF = np.array([back(max(.02, s)) for s in aF])
def comb(p): p = p % 1; return np.where(p < .68, (p / .68) ** 1.7, ((1 - p) / .32) ** 1.2)
def coat(P):
    out = np.empty(len(P))
    for a in range(0, len(P), 6000):
        q = P[a:a + 6000]; d2 = ((q[:, None] - CF[None]) ** 2).sum(2); j = d2.argmin(1); D = np.sqrt(d2[np.arange(len(q)), j]); dirn = (q - CF[j]) / (D[:, None] + 1e-9); u = np.einsum('ij,ij->i', dirn, BF[j]); s = aF[j] + np.einsum('ij,ij->i', q - CF[j], norm(np.gradient(CF, axis=0))[j])
        lim = np.interp(s, [0, 1.2, 2.2, 3.2, L - 1.0, L - .35], [.10, .20, .30, .34, .42, .95]); edge = lim - .30 * comb(s / .46) * np.interp(s, [0, L - 1.2, L - .5], [1, .8, .2]); thick = .070 * np.interp(s, [0, L - 1, L - .3], [1.1, .8, .2])
        out[a:a + 6000] = smax(D - RF[j] - thick, (edge - u) * RF[j] * .8, .045)
    return out
coat.lo, coat.hi = CF.min(0) - .75, CF.max(0) + .75
t = m.shell('turf', TURF, k=.05, tris=2000, res=.040, ao=.22, bone='seg1'); t.add(coat, 'seg1')
def crown(P): j = ((P[:, None] - CF[None, ::2]) ** 2).sum(2).argmin(1) * 2 if len(P) < 9000 else np.concatenate([((P[a:a + 6000, None] - CF[None, ::2]) ** 2).sum(2).argmin(1) * 2 for a in range(0, len(P), 6000)]); return .80 + .10 * comb(aF[j] / .46 + .4) - np.einsum('ij,ij->i', norm(P - CF[j]), BF[j])
t.paint(TURFL, crown)
cap = m.shell('cap', TURF, k=.08, tris=420, res=.034, ao=.2, bone='head'); cap.ball('head', (0, 3.60, 1.04), (.330, .235, .420)).ball('head', (0, 3.40, .86), (.330, .330, .300)).ball('head', (0, 3.72, 1.30), (.190, .110, .240))
# tufts standing up along the ridge: a mane on the neck, a hedge down the back
rng = np.random.default_rng(7); i = 0; s = .10
def blade(bone, o, d, h, w, col, side, bend=.10): m.leaf(bone, o, o + d * h, w, col, thick=.022, up=tuple(side), n=5, shape=.36, bend=bend)
while s < L - .55:
    u, tt = back(s), tan(s); lat = np.cross(u, tt); r = rad(s); o = at(s) + u * (r + .02); hh = np.interp(s, [0, 1.0, 2.2, 3.4, L], [.62, .66, .52, .44, .20]); nb = 4 if s < 2.6 else 3
    for k in range(nb):
        q = (k - (nb - 1) / 2) * .46; blade(bone_at(s), o + lat * q * r * .55 - u * .03 * abs(q), norm(u * math.cos(q) + lat * math.sin(q) + tt * (.55 + .25 * (k % 2))), hh * (1 - .28 * abs(q)) * (.9 + .25 * rng.random()), .150 * (hh / .5) ** .6, (TURFL, TURF, TURFD, TURF)[(k + i) % 4], lat)
    s += .40 * np.interp(s, [0, L], [.85, 1.0]); i += 1
for x, y, z, dx, dy, dz, h, w, c_ in ((0, 3.76, 1.42, 0, .15, 1, .34, .17, TURFL), (.10, 3.75, 1.36, .45, .10, 1, .36, .16, TURF), (-.10, 3.75, 1.36, -.45, .10, 1, .36, .16, TURF), (.17, 3.70, 1.22, 1, .25, .75, .34, .15, TURFD), (-.17, 3.70, 1.22, -1, .25, .75, .34, .15, TURFD), (0, 3.78, 1.24, .1, 1, .35, .36, .16, TURF), (.10, 3.76, 1.10, .5, 1, -.1, .38, .16, TURFL), (-.10, 3.76, 1.10, -.5, 1, -.1, .38, .16, TURFL)): blade('head', V(x, y, z), norm(V(dx, dy, dz)), h, w, c_, norm(np.cross(V(dx, dy, dz), V(0, 1, .01))), .16)
# daisies big enough to count
for s, q in ((.62, 1.02), (1.55, -.98), (2.55, .92), (3.35, -.80), (4.15, .70), (4.95, -.72), (5.75, .55)):
    u, tt = back(s), tan(s); lat = np.cross(u, tt); d = norm(u * math.cos(q) + lat * math.sin(q)); o = at(s) + d * (rad(s) + .075); a_, b_ = lat * math.cos(q) - u * math.sin(q), tt; n = 14; R_ = .135 * np.interp(s, [0, L], [1.1, .8])
    m.part(bone_at(s), [o + d * .022] + [o + d * .012 + (a_ * math.cos(w) + b_ * math.sin(w)) * (R_ if k_ % 2 else R_ * .60) for k_, w in enumerate(np.linspace(0, 2 * math.pi, n, endpoint=False))], [(0, 1 + k_, 1 + (k_ + 1) % n) for k_ in range(n)], DAISY)
    c_ = o + d * .020; m.part(bone_at(s), [c_ + d * .030] + [c_ + (a_ * math.cos(w) + b_ * math.sin(w)) * R_ * .34 for w in np.linspace(0, 2 * math.pi, 7, endpoint=False)], [(0, 1 + k_, 1 + (k_ + 1) % 7) for k_ in range(7)], '#F6B62C', smooth_angle=80)
# spirals cut in the chalk, light welling up inside
def lay(P, n, away=1.2):
    P = P + n * away
    for _ in range(80): P = P - n * np.clip(b.f(P), 0, None)[:, None] * .8
    return b.project(P)
def strip(P, w, color, mat, lift, rigid=None):
    N = b.grad(P); T_ = norm(np.gradient(P, axis=0)); B = norm(np.cross(N, T_)); ln = len(P); E1, E2 = b.project(P - B * w[:, None]), b.project(P + B * w[:, None]); Q = np.vstack([E1 + b.grad(E1) * lift, E2 + b.grad(E2) * lift]); NN = np.vstack([N, N]); F = np.array([f_ for i in range(ln - 1) for f_ in ((i, ln + i, ln + i + 1), (i, ln + i + 1, i + 1))])
    if np.einsum('ij,ij->i', np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]), NN[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    names, W = ([rigid], np.ones((len(Q), 1))) if rigid else spineW(Q); emit0(mat, Q, NN, F, [color] * len(Q), np.ones(len(Q)), names, W)
def carve(c, n, R, turns=2.3, spin=1, start=0.0, w=.030, k=42, rigid=None):
    n = norm(V(*n)); U = norm(np.cross(V(0, 1, 0), n)); W_ = np.cross(n, U); a = np.linspace(.10, 1, k); th = start + spin * 2 * math.pi * turns * (a - 1); P = V(*c) + (U * np.cos(th)[:, None] + W_ * np.sin(th)[:, None]) * (R * a)[:, None]
    P = lay(P, n); taper = np.interp(np.linspace(0, 1, len(P)), [0, .06, .86, 1], [.45, 1, 1, .15]); strip(P, w * 1.85 * taper, GROOVE, 'eye', .010, rigid); strip(P, w * taper, GOLD, 'glow', .018, rigid)
for sx in (1, -1):
    for s, R, tn, dy in ((sC + .10, .40, 2.5, -.10), (sC + 1.30, .32, 2.2, -.08), (sC + 2.25, .28, 2.1, -.07), (sC + 3.15, .225, 1.9, -.06), (sC + 3.95, .165, 1.7, -.04)):
        t_ = tan(s); n = norm(np.cross(V(0, 1, 0), -t_) * sx + V(0, .10, 0)) if abs(t_[1]) < .8 else V(sx, 0, .3); carve(at(s) + V(0, dy, 0), n, R, tn, spin=sx, start=math.pi * .5, w=.021 + .034 * R)
    carve(at(near_s((0, 2.22, .84))) + V(0, 0, .12), (sx, 0, .75), .205, 2.0, spin=-sx, start=-math.pi * .5, w=.027); carve((.36 * sx, 3.13, 1.42), (sx, -.05, .50), .115, 1.5, spin=sx, start=0, w=.018, k=28, rigid='head')
carve((0, 1.42, 1.9), (0, .05, 1), .31, 2.5, spin=1, start=math.pi * .5, w=.032)
# a long gentle smile, and a beard of hanging turf
def radial(A, y0, R=1.2, z0=1.62):
    P = np.array([(math.sin(a) * R, y, z0 + math.cos(a) * R) for a, y in zip(A, y0)]); D = norm(P - np.c_[np.zeros(len(P)), P[:, 1], np.full(len(P), z0)])
    for _ in range(80): P = P - D * np.clip(b.f(P), 0, None)[:, None] * .7
    return P
A = np.linspace(-1.95, 1.95, 41); strip(radial(A, 3.020 + .165 * (np.abs(A) / 1.5) ** 1.8), .017 * np.interp(np.abs(A), [0, 1.6, 1.95], [1, 1, .1]), DARK, 'eye', .006, 'head')
m.bone('dyn_beard', (0, 2.88, 1.84), 'jaw')
for i, (x, z, h, w) in enumerate(((0, 1.96, .74, .24), (.12, 1.88, .60, .20), (-.12, 1.88, .60, .20), (.21, 1.72, .44, .17), (-.21, 1.72, .44, .17), (.06, 1.74, .56, .19), (-.06, 1.74, .56, .19))): m.leaf('dyn_beard', (x, 2.93, z), (x * 1.35, 2.88 - h, z + .06), w, (TURFL, TURF, TURF, TURFD, TURFD)[i % 5], thick=.035, up=(0, 0, 1), n=7, shape=.35, bend=.06)
# old kind eyes: large, heavy-lidded, under drooping grass brows
m.height, H_ = 1.7, m.height; m.eyes(b, (.300, 3.390, 1.600), (.66, .10, 1), .138, iris='#D9952A', style='soft', tall=1.04, line=DARK, look=(-.02, -.08), iris_scale=.84); m.height = H_   # eye layers sit at a lift that suits the size of this head
for sx in (1, -1):
    for k, (p, q, w) in enumerate((((.120, 3.665, 1.600), (.560, 3.575, 1.500), .115), ((.200, 3.690, 1.560), (.640, 3.470, 1.380), .105))): m.leaf('head', V(p[0] * sx, *p[1:]), V(q[0] * sx, *q[1:]), w, (TURFL, TURF)[k], thick=.030, up=(0, .5, 1), n=7, shape=.40, bend=.12)
m.save('creatures')
