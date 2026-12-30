from fellkit import *
# Shaggy tarn calf: a wet teal mop it hides under, river-pebble horn nubs, wellington-navy hooves.
MIST, CREAM, TEAL, SHEEN, NAVY, PEB, QUARTZ, ROSE, NOSE = '#93CDEB', '#FFF1D8', '#0F8F8C', '#55D6C4', '#2C3768', '#A39F9E', '#F2EEE2', '#F0A3A0', '#5A6AA6'
m = Model('tarnlet', .6, gait='quad', bounce=1.2, stride=.85, radius=.24, gilded={MIST: '#FFF0D6', CREAM: '#FFFFFF', TEAL: '#DFA52B', SHEEN: '#FFF0A8', NAVY: '#5A2340', PEB: '#8E3B63', QUARTZ: '#FFD9C0', NOSE: '#A8586A'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)   # fewer rings on tiny glints
def sph(c, r, az, el, off=0): a, e = math.radians(az), math.radians(el); return V(*c) + (V(*r) + off) * V(math.sin(a) * math.cos(e), math.sin(e), math.cos(a) * math.cos(e))
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stroke(bone, shell, c, n, pts, w, color):   # a tapering pen line on the skin
    p = catmull([(*q, 0) for q in pts], 9)[:, :2]; t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); o = np.c_[-t[:, 1], t[:, 0]]; h = w * np.clip(np.sin(np.linspace(.25, math.pi - .25, 9)), .3, 1)[:, None]
    for i in range(8): m.decal(bone, shell, c, n, [p[i] - o[i] * h[i], p[i + 1] - o[i + 1] * h[i + 1], p[i + 1] + o[i + 1] * h[i + 1], p[i] + o[i] * h[i]], color, rings=1)
HC, HR = (0, .418, .155), (.138, .118, .122)
m.bone('hips', (0, .27, -.07)).bone('chest', (0, .275, .05), 'hips').bone('neck', (0, .32, .10), 'chest').bone('head', (0, .355, .12), 'neck').bone('jaw', (0, .36, .20), 'head').bone('crest', (0, .515, .13), 'head')
m.bone2('earL1', (.118, .44, .12), 'head').bone('tail1', (0, .325, -.205), 'hips').bone('tail2', (0, .275, -.25), 'tail1').bone('tail3', (0, .215, -.265), 'tail2').bone('dyn_f1', (0, .50, .23), 'crest')
LEGS = (('legF', .055, 'chest'), ('legB', -.135, 'hips'))
for n_, z, p in LEGS: m.bone2(n_ + 'L1', (.078, .225, z), p).bone2(n_ + 'L2', (.082, .135, z + .004), n_ + 'L1').bone2(n_ + 'L3', (.084, .07, z + .006), n_ + 'L2')
b = m.shell('body', MIST, k=.04, tris=2950)
b.ball('hips', (0, .268, -.095), (.122, .115, .125)).ball('chest', (0, .272, .035), (.118, .118, .112)).ball('head', HC, HR).ball('head', (0, .370, .250), (.088, .056, .066), k=.045)
for n_, z, _ in LEGS:   # bell-bottom shaggy legs
    b.limb2(n_ + 'L1', (.076, .225, z), (.082, .13, z + .004), .056, .049).limb2(n_ + 'L2', (.082, .13, z + .004), (.085, .082, z + .006), .048, .060, k=.02)
for z, y, bn in ((-.205, .195, 'hips'), (-.165, .150, 'hips'), (-.118, .168, 'hips'), (-.072, .138, 'hips'), (-.026, .158, 'chest'), (.020, .140, 'chest')):   # shaggy hem
    x = .118 * math.sqrt(max(.15, 1 - ((z + .05) / .20) ** 2)); b.tube2(bn, [(x - .045, .290, z + .004), (x + .006, .225, z), (x + .010, y, z - .014)], [.030, .029, .004], n=7, k=.018)
for x, y, z in ((0, .165, .172), (.044, .182, .160), (.084, .205, .125)): (b.tube if x == 0 else b.tube2)('chest', [(x, .30, z - .045), (x * 1.08, .235, z - .008), (x * 1.1, y, z - .012)], [.036, .028, .004], n=6, k=.015)
for y0, y, z in ((.405, .322, .150), (.425, .345, .105)): b.tube2('head', [(.108, y0, z), (.134, y0 - .05, z + .004), (.122, y, z - .004)], [.040, .030, .004], n=6, k=.016)   # cheek tufts
b.tube2('earL1', [(.112, .445, .125), (.175, .455, .115), (.240, .425, .105)], [.026, .034, .008], n=8, k=.02).tube2('earL1', [(.160, .44, .115), (.180, .40, .118), (.182, .362, .118)], [.026, .019, .004], n=5, k=.014)
b.tube(['tail1', 'tail2', 'tail3'], [(0, .325, -.20), (0, .325, -.245), (0, .27, -.272), (0, .215, -.268)], [.030, .021, .017, .017], n=9, k=.03)
b.paint(CREAM, ball((0, .358, .268), (.108, .072, .085)))
m.leaf2('earL1', (.134, .451, .158), (.224, .437, .143), .040, ROSE, thick=.007, up=(0, .15, 1), shape=.45, n=7)
hv = m.shell('hooves', NAVY, k=.012, tris=640, ao=.15, bone='legFL3')
for n_, z, _ in LEGS: hv.limb2(n_ + 'L3', (.085, .075, z + .006), (.086, .032, z + .016), .042, .047).ball2(n_ + 'L3', (.086, .022, z + .030), (.048, .028, .040))
hv.cut(field(lambda x, y, z: np.maximum(np.abs(np.abs(x) - .086) - .0035 - .06 * np.maximum(0, .03 - y), np.minimum(np.abs(z - .118), np.abs(z + .072)) - .030)), .006).cut(plane((0, .002, 0), (0, 1, 0)), .006)
tf = m.shell('tuft', TEAL, k=.012, tris=200, bone='tail3'); tf.ball('tail3', (0, .195, -.268), (.030, .036, .030)).tube('tail3', [(0, .19, -.268), (.004, .15, -.272), (.012, .112, -.262)], [.030, .022, .004], n=5)
def glint(a, lo=44, hi_=57):   # wet streak measured in angles round the skull, so it stays whole over the lumpy locks
    def g(x, y, z):
        q = [(v - c) / r for v, c, r in zip((x, y, z), HC, HR)]; el = np.degrees(np.arctan2(q[1], np.hypot(q[0], q[2]))); da = np.degrees(np.arctan2(q[0], q[2])) - a; return (np.hypot(da * np.cos(np.radians(el)), el - np.clip(el, lo, hi_)) - np.interp(el, [lo, hi_], [2.6, 4.4])) * .0022
    return field(g)
f = m.shell('mop', TEAL, k=.013, tris=1850, bone='crest', res=.0052); f.ball('crest', (0, .475, .135), (.125, .072, .105)); hi = []
for az, el, out, w in ((-128, -12, .030, .040), (-98, -2, .036, .040), (-68, 8, .030, .037), (-45, 23, .028, .034), (-22, 27, .032, .034), (2, -3, .036, .037), (25, 29, .032, .034), (47, 22, .028, .034), (68, 6, .030, .037), (97, -4, .036, .040), (130, -10, .030, .040), (180, -14, .024, .046), (155, -12, .022, .042), (-155, -12, .022, .042)):
    front = abs(az) < 50; Q = [sph(HC, HR, az * .8, 74, .012), sph(HC, HR, az, 52, .026), sph(HC, HR, az, (52 + el) / 2, .024), sph(HC, HR, az + (4 if az < 0 else -4), el, out - .006)]
    f.tube(['crest', 'dyn_f1'] if front else 'crest', Q, [w * .9, w, w * .74, .004], n=8)
    if abs(az) < 70: hi.append(glint(az))
f.paint(SHEEN, *hi)
cl = m.shell('curl', TEAL, k=.012, tris=240, bone='crest'); cl.tube('crest', [(0, .52, .085), (.006, .578, .098), (.002, .612, .135), (-.004, .602, .176), (-.006, .580, .184)], [.046, .036, .024, .012, .003], n=10)   # a breaking-wave quiff
for s in (1, -1):   # river pebbles with a quartz vein
    p = m.shell('peb' + 'LR'[s < 0], PEB, k=.004, tris=220, ao=.1, bone='head'); p.ball('head', (s * .104, .555, .118), (.036, .050, .035), rot=(0, 0, -s * 26)); vn = lambda o, s=s: field(lambda x, y, z: (y - .572) + s * (x - s * .112) * .5 - o); p.paint(QUARTZ, vn(.0065)).paint(PEB, vn(-.0065))
no = m.shell('nose', NOSE, k=.012, tris=240, ao=0, bone='head'); no.ball('head', (0, .394, .296), (.048, .022, .022)).ball('head', (0, .378, .300), (.026, .018, .018))
for s in (1, -1): m.decal('head', no, (s * .029, .392, .315), (s * .55, 0, 1), oval(.0075, .0085, 10), NAVY, rings=1, lift=.002)
stroke('jaw', b, (0, .346, .30), (0, -.30, 1), [(-.030, .009), (-.016, -.001), (0, -.004), (.016, -.001), (.030, .009)], .0032, NAVY)
m.eyes(b, (.074, .440, .255), (.50, .02, 1), .034, iris='#2F7FB8', style='round', tall=1.22, look=(-.03, -.10))
for s in (1, -1): m.decal('head', b, (s * .106, .392, .235), (s * .85, -.05, 1), oval(.017, .010), ROSE, lift=.002)
# shaggy wet coat: long locks in four courses, parted along the spine and dripping towards the hem
part = lambda P: np.c_[np.sign(P[:, 0]) * .9 + P[:, 0] * 4, np.full(len(P), -.75), np.full(len(P), -.55)]
for s in (1, -1): m.coat(b, [((0, .272, z), (.86 * s, .62, 0), 40, 3, .125, .078) for z in (.045, -.030, -.105)] + [((0, .272, -.140), (.62 * s, .55, -.70), 34, 2, .120, .078)], part, MIST, tip='#CDEEFA', root='#5B9CCB', far=.3, seed=4 if s > 0 else 9, lift=.20, sink=.10)
m.save('creatures')
