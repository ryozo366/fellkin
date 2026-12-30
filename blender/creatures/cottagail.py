from fellkit import *
# Snail with a mortgage: a roundhouse shell, its thatch wound up in a snail's spiral, lamps lit, kettle on.
LILAC, CREAM, PLASTER, OAK, THATCH, ROPE, DOOR, LAMP, STONE, POT, SMOKE, ROSE, INK, LEAF = '#C9B2EC', '#FBEFE0', '#FFF3DA', '#7B4E36', '#EBC465', '#9A5F2C', '#3F8F86', '#F0922E', '#A8A3B0', '#C9663F', '#F1EDFA', '#F2A0AE', '#3A2C55', '#6DB357'
m = Model('cottagail', .6, gait='slither', bounce=1, stride=.6, radius=.29, gilded={LILAC: '#F6C7A8', CREAM: '#FFFFFF', PLASTER: '#FFE6B0', OAK: '#5A2A4E', THATCH: '#B9486A', ROPE: '#FFD36B', DOOR: '#E8A32E', STONE: '#D9B25A', POT: '#5A2A4E'})
_d = m.decal
def decal(b, s, c, n, o, col, lift=.004, rings=0, **k):   # eyeballs curve hard: more rings there, and lids ride higher
    ev, lid = b.startswith('eye'), b.startswith('lid'); _d(b, s, c, n, o, col, lift * (2.4 if lid else 1.25 if ev else 1), rings=3 if lid else rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 3 if ev else 2), **k)
m.decal = decal
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 9)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 9)), .3, 1)[:, None]
    for i in range(8): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
HZ = -.055   # the house stands on the snail's back; hips pivot is mid-wall so a tumble lands on the thatch
m.bone('hips', (0, .27, HZ)).bone('foot', (0, .02, .02), 'hips').bone('chest', (0, .10, .10), 'hips').bone('neck', (0, .15, .165), 'chest').bone('head', (0, .23, .205), 'neck').bone('jaw', (0, .22, .26), 'head')
m.bone2('stalkL', (.045, .335, .215), 'head').bone('seg1', (0, .06, -.12), 'hips').bone('seg2', (0, .05, -.20), 'seg1').bone('seg3', (0, .04, -.27), 'seg2')
b = m.shell('body', LILAC, k=.045, tris=2150)
b.ball('foot', (0, .062, .02), (.120, .062, .20)).ball('chest', (0, .095, .10), (.098, .080, .10)).tube(['seg1', 'seg2', 'seg3'], [(0, .062, -.10), (0, .055, -.20), (0, .036, -.29), (0, .022, -.355)], [.082, .062, .036, .010], n=9)
b.limb('neck', (0, .10, .13), (0, .23, .205), .080, .072).ball('head', (0, .262, .222), (.104, .092, .094), k=.04).ball('head', (0, .232, .268), (.066, .046, .050), k=.03)
b.cut(plane((0, .003, 0), (0, 1, 0)), .012)
b.paint(CREAM, limb((0, .015, .215), (0, .115, .195), .078, .060), limb((0, .115, .195), (0, .205, .285), .060, .066))
for s, S_ in ((1, 'L'), (-1, 'R')):   # an eye on each stalk
    e = m.shell('eye' + S_, LILAC, k=.018, tris=290, bone='stalk' + S_, ao=.15); e.tube('stalk' + S_, [(s * .042, .315, .215), (s * .062, .385, .215), (s * .084, .430, .230)], [.028, .021, .026], n=6).ball('stalk' + S_, (s * .088, .474, .238), (.062, .063, .060))
    m.decal('head', b, (s * .072, .238, .285), (s * .75, -.05, 1), oval(.017, .010), ROSE, lift=.002)
shells = {1: m.shells[1], -1: m.shells[2]}
class Pair:   # lets eyes() draw the left eye on the left stalk and the right on the right
    f = staticmethod(lambda P: np.where(P[:, 0] > 0, shells[1].f(P), shells[-1].f(P)))
    grad = Shell.grad
pr = Pair(); m.eyes(pr, (.102, .478, .296), (.22, .05, 1), .036, iris='#8A5AC2', style='round', tall=1.18, iris_scale=.84, look=(-.03, -.03), parent='head')
for S_ in 'LR':
    for q in ('eye', 'lid'): m.bones[q + S_] = (m.bones[q + S_][0], 'stalk' + S_)
stroke('jaw', b, (0, .222, .32), (0, -.10, 1), [(-.028, .010), (-.013, -.004), (0, -.007), (.013, -.004), (.028, .010)], .0036, INK)
# --- the cottage: hard parts set out round a drum ---
C0 = V(0, 0, HZ)
def spot(az, y, r): a = math.radians(az); return C0 + V(math.sin(a) * r, y, math.cos(a) * r), V(math.cos(a), 0, -math.sin(a)), V(math.sin(a), 0, math.cos(a))
def solid(bone, VV, FF, col, mat='skin', ang=30):   # convex part: wind every face outwards
    Q = np.array(VV); c = Q.mean(0); FF = [f if np.cross(Q[f[1]] - Q[f[0]], Q[f[2]] - Q[f[1]]) @ (Q[list(f)].mean(0) - c) > 0 else tuple(f)[::-1] for f in FF]; m.part(bone, VV, FF, col, mat, ang)
def slab(az, y, r, outline, d, col, mat='skin', bone='hips'):   # extrude a flat outline out of the wall
    p, U, N = spot(az, y, r); o = np.array(outline); k = len(o); VV = [p + U * u + V(0, v, 0) + N * w for w in (0, d) for u, v in o]; solid(bone, VV, [tuple(range(k)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], col, mat)
arch = lambda w, h, n=9: [(-w, 0), (w, 0)] + [(w * math.cos(a), h + w * math.sin(a)) for a in np.linspace(0, math.pi, n)]
m.lathe('hips', tuple(C0), [(.001, .095), (.150, .095), (.158, .125), (.163, .20), (.158, .30), (.001, .305)], [STONE, STONE, PLASTER, PLASTER, PLASTER], seg=28, smooth_angle=45)
for az in (8, 68, 132, 160, -20, -98, -132, -165): slab(az, .118, .150, [(-.011, 0), (.011, 0), (.010, .18), (-.010, .18)], .022, OAK)
for az in (38, -58):   # lit windows
    slab(az, .158, .150, arch(.042, .062), .020, OAK); slab(az, .167, .150, arch(.032, .054), .0245, LAMP, 'glow'); slab(az, .164, .150, [(-.0045, 0), (.0045, 0), (.0045, .092), (-.0045, .092)], .029, OAK); slab(az, .198, .150, [(-.034, 0), (.034, 0), (.034, .008), (-.034, .008)], .029, OAK)
    slab(az, .142, .150, [(-.052, 0), (.052, 0), (.052, .020), (-.052, .020)], .040, OAK)
    for u, c in ((-.036, LEAF), (-.012, ROSE), (.012, LEAF), (.036, ROSE)): p, U, N = spot(az, .168, .180); m.lathe('hips', tuple(p + U * u), [(.001, -.013), (.013, 0), (.001, .013)], c, seg=7, smooth_angle=80)
slab(100, .100, .148, arch(.050, .100), .020, OAK); slab(100, .104, .148, arch(.039, .094), .026, DOOR); slab(100, .083, .140, [(-.056, 0), (.056, 0), (.056, .020), (-.056, .020)], .056, STONE)
p, U, N = spot(100, .160, .176); m.lathe('hips', tuple(p + U * .024), [(.001, -.007), (.007, 0), (.001, .007)], LAMP, seg=8, smooth_angle=80)
# thatch: one long course wound up the cone like a snail's whorl, each turn overhanging the last, tied down with rope
TURN, Y0, PIT = 3.15, .292, .0735; cone = (lambda C: (lambda y: np.interp(y, C[:, 0], C[:, 1])))(catmull([(.24, .232, 0), (.292, .205, 0), (.36, .160, 0), (.43, .106, 0), (.49, .060, 0), (.54, .034, 0), (.58, .020, 0)], 80))
def straw(x, y, z):
    zz = z - HZ; r = np.hypot(x, zz); th = np.arctan2(x, zz); ph = (y - Y0) / PIT - th / 6.28318; fr = ph - np.floor(ph); step = np.where((y > .515) | (ph < 0), .45, 1 - fr)   # sawtooth: thick at the lower lip of each course
    R = cone(y) + .017 * step + .0035 * np.sin(th * 26) * np.clip((.52 - y) * 8, 0, 1); lip = Y0 - .008 + .007 * np.abs(np.sin(th * 7)); return np.maximum((r - R) * .80, np.maximum(lip - y, y - .565))
t_ = m.shell('thatch', THATCH, k=.01, tris=1850, bone='hips', res=.0052, ao=.35); sf = lambda P: straw(P[:, 0], P[:, 1], P[:, 2]); sf.lo, sf.hi = V(-.235, .27, HZ - .235), V(.235, .575, HZ + .235); t_.add(sf, 'hips')
t_.ball('hips', (0, .555, HZ), (.030, .026, .030), k=.012)
rp = m.shell('rope', ROPE, k=.004, tris=640, bone='hips', res=.0052, ao=.2); ts = np.linspace(-.06, 3.62, 72)
rr = lambda t: cone(Y0 + t * PIT) + .0195 - .020 * max(0, t - 2.7)
hx = lambda t: (math.sin(t * 6.28318) * rr(t), Y0 + t * PIT + .009, HZ + math.cos(t * 6.28318) * rr(t))
for a, c in zip(ts[:-1], ts[1:]): rp.limb('hips', hx(a), hx(c), .0078, .0078)
CH = (-.085, .44, HZ - .055); m.cube('hips', CH, (.030, .070, .030), STONE, bevel=.006); m.cube('hips', (CH[0], .512, CH[2]), (.036, .010, .036), STONE, bevel=.004); m.lathe('hips', (CH[0], .520, CH[2]), [(.017, 0), (.020, .010), (.016, .042), (.020, .046), (.012, .046), (.012, .036)], POT, seg=12, smooth_angle=50)
m.bone('dyn_s1', (CH[0], .57, CH[2]), 'hips').bone('dyn_s2', (CH[0] - .012, .625, CH[2] - .01), 'dyn_s1'); sk = m.shell('smoke', SMOKE, k=.012, tris=230, bone='dyn_s1', ao=.2)
sk.ball('dyn_s1', (CH[0], .580, CH[2]), .017).ball('dyn_s1', (CH[0] - .010, .604, CH[2] - .006), .022).ball('dyn_s2', (CH[0] + .006, .636, CH[2] - .016), .027).ball('dyn_s2', (CH[0] - .020, .652, CH[2] - .024), .022)
m.save('creatures')
