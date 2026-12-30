from fellkit import *
# Quarry ram: courses of roof slate hung down its back under clay ridge tiles, a pair of ammonites for horns, ember-orange eyes.
SL1, SL2, SL3, SL4, FLEECE, FACE, MUZ, RIDGE, HORN, RIB, HOOF, INK, EYE = '#5A7098', '#7288B0', '#465A84', '#869BC0', '#E6DDCC', '#3D4560', '#D6CAB8', '#D0653A', '#E2C088', '#A87C4A', '#2E3450', '#1D2033', '#FF8A24'
m = Model('slateram', 1.6, gait='quad', bounce=.7, stride=.85, radius=.66, gilded={SL1: '#D9A02E', SL2: '#EDBE55', SL3: '#B97F1F', SL4: '#F7D27A', FLEECE: '#F6EFE2', FACE: '#5A2338', MUZ: '#F1D9C4', RIDGE: '#8E2B45', HORN: '#EFE6FF', RIB: '#9A86C6', HOOF: '#3A1730', EYE: '#35B8A8'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 9)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 9)), .3, 1)[:, None]
    for i in range(8): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
def horn(bone, c, R0, R1, turns, r0, r1, out, a0, side, n=37, seg=9):   # ammonite: a ribbed whorl curling back, down and round
    t = np.linspace(0, 1, n); a = a0 + t ** .92 * turns * 2 * math.pi; R = R0 * (R1 / R0) ** t; C = np.c_[c[0] + side * (out * t - .160 * np.clip(1 - t * 5, 0, 1) ** 1.5), c[1] + R * np.sin(a), c[2] + R * np.cos(a)]; T = norm(np.gradient(C, axis=0)); VV = [C[0]]; FF = []; CC = []
    for i in range(n): X = V(1, 0, 0); X = norm(X - T[i] * (X @ T[i])); Y = np.cross(T[i], X); r = r0 * (r1 / r0) ** t[i] * (.90 if i % 4 < 2 else 1.04) * min(1, .80 + t[i] * 2.2); VV += [C[i] + (X * math.cos(q) + Y * math.sin(q)) * r for q in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    VV.append(C[-1] + T[-1] * r1 * .6); e = len(VV) - 1
    for j in range(seg): k = (j + 1) % seg; FF += [(0, 1 + k, 1 + j), (e, 1 + (n - 1) * seg + j, 1 + (n - 1) * seg + k)]; CC += [HORN, HORN]
    for i in range(n - 1):
        for j in range(seg): k = (j + 1) % seg; q = 1 + i * seg; FF.append((q + j, q + k, q + seg + k, q + seg + j)); CC.append(RIB if i % 4 == 0 else HORN)
    m.part(bone, VV, FF, CC, smooth_angle=62)
m.bone('hips', (0, .86, -.36)).bone('chest', (0, .86, .12), 'hips').bone('neck', (0, 1.03, .38), 'chest').bone('head', (0, 1.17, .54), 'neck').bone('jaw', (0, 1.10, .74), 'head')
m.bone2('earL1', (.160, 1.185, .625), 'head').bone('tail1', (0, .92, -.70), 'hips').bone('tail2', (0, .82, -.80), 'tail1')
LEGS = (('legF', .17, .20, .19, 'chest'), ('legB', -.44, -.52, -.47, 'hips'))
for n_, z, zk, zf, p in LEGS: m.bone2(n_ + 'L1', (.215, .72, z), p).bone2(n_ + 'L2', (.225, .41, zk), n_ + 'L1').bone2(n_ + 'L3', (.232, .20, zf), n_ + 'L2')
# bare body skin, used only to place fleece curls and slates
def trunk(q): return q.ball('hips', (0, .85, -.38), (.310, .300, .34)).ball('chest', (0, .87, .10), (.365, .360, .37)).ball('chest', (0, 1.07, .05), (.255, .190, .29)).ball('hips', (0, .995, -.24), (.225, .170, .27))
roof = m.shell('ref', SL1, k=.10); m.shells.remove(roof); trunk(roof).ball2('hips', (.19, .72, -.44), .175, k=.07).ball2('chest', (.19, .72, .17), .16, k=.07)
b = trunk(m.shell('fleece', FLEECE, k=.10, tris=1700, ao=.4, res=.0150))
for n_, z, zk, zf, _ in LEGS: b.limb2(n_ + 'L1', (.200, .72, z), (.222, .50, zk), .185 if n_ == 'legB' else .165, .128, k=.06).limb2(n_ + 'L2', (.224, .44, zk), (.230, .25, zf), .086, .074, k=.03)
bib = m.shell('bib', FLEECE, k=.040, tris=920, bone='chest', ao=.45, res=.0130)   # a ruff of fat fleece puffs under the chin
for x, y, z, r, bn in ((0, .865, .430, .125, 'chest'), (.175, .950, .370, .118, 'chest'), (.155, .750, .365, .118, 'chest'), (0, .660, .345, .105, 'chest'), (0, 1.050, .420, .110, 'neck'), (.180, 1.110, .310, .115, 'neck'), (.285, .835, .245, .105, 'chest')): (bib.ball if x == 0 else bib.ball2)(bn, (x, y, z), r)
for x, y, z, r, bn in ((.10, .550, -.10, .11, 'chest'), (.10, .550, -.28, .11, 'hips'), (.12, .550, .08, .12, 'chest')): b.ball2(bn, (x, y, z), r, k=.045)
b.ball('tail1', (0, .89, -.75), (.092, .115, .09), k=.04).ball('tail2', (0, .78, -.80), (.068, .090, .064), k=.03)
b.paint(FACE, field(lambda x, y, z: y - .440 - .026 * np.abs(np.sin(np.arctan2(z - np.where(z > -.15, .20, -.50), np.abs(x) - .224) * 3))))
h = m.shell('head', FACE, k=.06, tris=1100, ao=.3, res=.0125); h.ball('head', (0, 1.225, .61), (.172, .165, .185)).limb('head', (0, 1.205, .67), (0, 1.095, .85), .138, .102).ball('head', (0, 1.075, .875), (.118, .086, .084), k=.04).limb('neck', (0, 1.08, .44), (0, 1.17, .56), .150, .150).ball('head', (0, 1.335, .60), (.120, .065, .10), k=.05).ball2('head', (.088, 1.345, .590), (.105, .095, .115), k=.04)
h.ball2('earL1', (.275, 1.140, .625), (.135, .062, .034), rot=(0, 10, -24), k=.03)
h.paint(MUZ, ball((0, 1.060, .940), (.172, .110, .135))).paint2('#C98B86', ball((.288, 1.134, .665), (.092, .038, .036), (0, 10, -24)))
tk = m.shell('topknot', FLEECE, k=.020, tris=300, bone='head', ao=.3, res=.0120)   # and a cap of it between the horns
for x, y, z, r in ((0, 1.420, .625, .090), (0, 1.372, .725, .070), (.078, 1.390, .640, .068), (.066, 1.352, .715, .050)): (tk.ball if x == 0 else tk.ball2)('head', (x, y, z), r)
hv = m.shell('hooves', HOOF, k=.02, tris=480, ao=.15, bone='legFL3')
for n_, z, zk, zf, _ in LEGS: hv.limb2(n_ + 'L3', (.232, .20, zf + .005), (.234, .075, zf + .025), .082, .112).ball2(n_ + 'L3', (.234, .060, zf + .060), (.114, .072, .104))
hv.cut(field(lambda x, y, z: np.maximum(np.abs(np.abs(x) - .234) - .009, np.minimum(np.abs(z - .365), np.abs(z + .295)) - .060)), .012).cut(plane((0, .003, 0), (0, 1, 0)), .012)
# --- slates, hung from the eaves up so each course laps the one below ---
rng = np.random.default_rng(11);
def solid(bone, VV, FF, col, mat='skin', ang=30):   # convex part: wind every face outwards
    Q = np.array(VV); c = Q.mean(0); FF = [f if np.cross(Q[f[1]] - Q[f[0]], Q[f[2]] - Q[f[1]]) @ (Q[list(f)].mean(0) - c) > 0 else tuple(f)[::-1] for f in FF]; m.part(bone, VV, FF, col, mat, ang)
def hit(o, d):   # outermost skin point along a ray from the spine
    r = np.linspace(.75, .02, 300); Q = V(*o) + r[:, None] * V(*d); f = roof.f(Q); k = np.nonzero(f < 0)[0]; return Q[k[0]] if len(k) else None
def slate(p, N, D, w, L, th, col, bone, tilt=.16):
    D = norm(D - N * (D @ N)); U = np.cross(N, D); D2 = norm(D + N * tilt); N2 = np.cross(D2, U); N2 = N2 if N2 @ N > 0 else -N2; c = p + N * (th * .5 + .012); o = [(-.5, -.5), (.5, -.5), (.5, .30), (.32, .5), (-.32, .5), (-.5, .30)]
    VV = [c + U * u * w + D2 * v * L + N2 * s_ * th * .5 for s_ in (1, -1) for u, v in o]; solid(bone, VV, [tuple(range(6)), tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], col, ang=20)
SP = .188   # courses darken towards the ridge, so the roof reads as four clean rows
for row, (el, tones) in enumerate(((-9, (SL2, SL2, SL4)), (17, (SL1, SL2, SL1)), (41, (SL1, SL1, SL3)), (63, (SL3, SL3, SL1)))):
    zs = np.arange(-1.06, .47, SP) + (SP / 2 if row % 2 else 0)
    for z in zs:
        zc = np.clip(z, -.44, .16); d = V(math.cos(math.radians(el)), math.sin(math.radians(el)), (z - zc) * 2.2); d = d / np.linalg.norm(d); q = hit((0, .85, zc), d)
        if q is None or (row == 0 and z > .30) or q[2] > .40 or (q[0] < .11 and q[2] < -.60): continue
        N = roof.grad(q[None])[0]; D = V(0, -1, 0) + V(N[0], 0, N[2]) * .15; col = tones[rng.integers(3)]; L = .285 * rng.uniform(.95, 1.05)
        for s in (1, -1): slate(q * V(s, 1, 1), N * V(s, 1, 1), D * V(s, 1, 1), SP * .985, L, .030, col, 'hips' if q[2] < -.13 else 'chest', tilt=.34 if row == 0 else .17)
for i, z in enumerate(np.linspace(-.80, .30, 8)):   # clay ridge tiles down the spine
    q = hit((0, .85, np.clip(z, -.44, .16)), norm(V(0, 1, (z - np.clip(z, -.44, .16)) * 2.2))); N = roof.grad(q[None])[0]; T = norm(np.cross(V(1, 0, 0), N)); A = np.linspace(-1.25, 1.25, 7); VV = []
    for e_, f_ in ((-.090, 1.0), (.090, 1.12)):
        for r in (.106, .076): VV += [q + N * (.012 + (r * math.cos(a) - .030) * f_) + V(1, 0, 0) * r * 1.12 * math.sin(a) * f_ + T * -e_ for a in A]
    n = 7; FF = [(j, j + 1, 2 * n + j + 1, 2 * n + j) for j in range(n - 1)] + [(n + j, 3 * n + j, 3 * n + j + 1, n + j + 1) for j in range(n - 1)] + [(j, n + j, n + j + 1, j + 1) for j in range(n - 1)] + [(2 * n + j, 2 * n + j + 1, 3 * n + j + 1, 3 * n + j) for j in range(n - 1)] + [(0, 2 * n, 3 * n, n), (n - 1, 2 * n - 1, 4 * n - 1, 3 * n - 1)]
    m.part('hips' if q[2] < -.13 else 'chest', VV, FF, RIDGE, smooth_angle=40)
for s in (1, -1): horn('head', (s * .255, 1.235, .415), .270, .030, 2.0, .124, .026, .125, math.radians(33), s)
no = m.shell('nose', INK, k=.02, tris=180, ao=0, bone='head'); no.ball('head', (0, 1.108, .950), (.056, .032, .027)).ball('head', (0, 1.083, .958), (.026, .030, .022))
stroke('jaw', h, (0, 1.022, .96), (0, -.20, 1), [(-.066, .014), (-.034, -.002), (0, .004), (.034, -.002), (.066, .014)], .0070, INK)
m.eyes(h, (.112, 1.238, .775), (.60, .06, 1), .044, iris=EYE, style='fierce', tall=1.14, look=(-.03, -.03), iris_scale=.88)
m.save('creatures')
