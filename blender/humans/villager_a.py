"""Village gardener, and the crew kit the rest of the ensemble borrows (from villager_a import *): hero-grade faces, combed hair,
layered garments, real hands and scarves on top of the parametric bodies in _ens. The model itself is only built when run directly."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _ens import *
import _ens as E, _base as B
from _base import hp, ht, HC, OVAL8, SLAB, LENS, ROUND, rrect, ss, fib, catmull

# ---------- the head frame: heads are drawn in the heroes' coordinates (pivot at y 1.17, 1.5 m figure), whatever the body's size ----------
class HF:
    k, height = 1.0, 1.5
    def __init__(h, m): h.m, h.q, h.skin = m, m.kh, m.skin; h.o = np.array(m.hp, float) - m.kh * V(0, 1.17, 0); h.shade = B.blend(m.skin, '#A0452F', .42)
    def w(h, P): return np.asarray(P, float) * h.q + h.o
    def l(h, P): return (np.asarray(P, float) - h.o) / h.q
    def S(h, *p): return p
    def near(h, a, b): return h.m.near(a, b)
    def emit(h, mat, P, N, F, C, mul, b, W): h.m.emit(mat, h.w(P), N, F, C, mul, b, W)
    def bone(h, name, pos, parent=None): h.m.bone(name, tuple(h.w(pos)), parent); return h
    def bone2(h, name, pos, parent=None): h.m.bone2(name, tuple(h.w(pos)), parent); return h
    def shell(h, name, color, k=.03, res=None, tris=800, ao=.3, mat='skin', bone='head'): return View(h, h.m.shell(name, color, k=k * h.q, res=res and res * h.q, tris=tris, ao=ao, mat=mat, bone=bone))
class View(Shell):
    """A shell seen from the head frame: sculpt, paint and drape on it in hero coordinates."""
    def __init__(v, h, s): v.h, v.s, v.m, v.k, v.bone = h, s, h, s.k / h.q, s.bone; v.wfix = lambda P, n, W: (['head'], np.ones((len(P), 1)))
    prims = property(lambda v: v.s.prims)
    tris = property(lambda v: v.s.tris, lambda v, n: setattr(v.s, 'tris', n))
    def out(v, g): h = v.h; f = lambda P: g(h.l(P)) * h.q; f.lo, f.hi = h.w(getattr(g, 'lo', V(-9, -9, -9))), h.w(getattr(g, 'hi', V(9, 9, 9))); return f
    def add(v, f, bone=None, k=None): v.s.add(v.out(f), bone or v.bone, (v.k if k is None else k) * v.h.q); return v
    def cut(v, f, k=.01): v.s.cut(v.out(f), k * v.h.q); return v
    def paint(v, color, *r, only=None): v.s.paint(color, v.out(union(*r) if len(r) > 1 else r[0]), only=only and v.out(only)); return v
    def paint2(v, color, g, only=None): return v.paint(color, lambda P: g(np.c_[np.abs(P[:, 0]), P[:, 1:]]), only=only)
    def f(v, P): return v.s.f(v.h.w(P)) / v.h.q
    def grad(v, P, e=1e-4): return v.s.grad(v.h.w(P))
    def project(v, P, it=5): return v.h.l(v.s.project(v.h.w(P), it))
class Stack(Shell):
    """Several shells as one surface, for collars, straps and mouths that must lie on whatever is outermost."""
    def __init__(v, *sh): v.sh = sh; v.m = sh[0].m; v.k = .01; v.wfix = getattr(sh[0], 'wfix', None) or (lambda P, n, W, w=getattr(sh[0], 'wfn', None) or shell_w(sh[0]): w(P))
    prims = property(lambda v: v.sh[0].prims)
    def f(v, P): return np.min([s.f(P) for s in v.sh], axis=0)

class Puff(Shell):
    """Shell t swollen by d (in body units): one smooth surface for collars and straps that cross the edge of a layer."""
    def __init__(v, t, d): v.t, v.m, v.k, v.d = t, t.m, .01, d * t.m.kb; v.wfn = t.wfn or shell_w(t); v.wfix = lambda P, n, W: v.wfn(P)
    prims = property(lambda v: v.t.prims)
    def f(v, P): return v.t.f(P) - v.d

# ---------- people ----------
def cast(id, h, skin, iris='#6A3B1E', brow='#3B2430', eye=.028, tall=1.14, lid=.16, tilt=-.03, lash=0, eye_kw=None, brow_kw=None, mouth='smile', mouth_w=.026, mouth_y=1.2245, lip=None, blush=.40, age=0,
         jaw=1.0, cheek=1.0, chin=0, long=0, nose=1.0, nose_w=1.0, nose_up=0, ears=True, neck=1.0, tris=1050, bald=False, hidden=1.285, **rig):
    """A body from _ens under a sculpted hero-style face. long: extra length between nose and chin (m); hidden: skull above this height behind the ears is dropped, because hair covers it."""
    m = person(id, h, skin, nose=0, cheek=0, ears=False, tris=tris, **{'neckl': 1.142, **rig}); m.k = m.kb; m.dx = m.lx - .071; hd = m.h = HF(m); s = m.face; s.prims = []; f = m.fv = View(hd, s); s.k = .03 * m.kh; f.k = .03
    f.ball('head', (0, 1.343, -.006), (.133, .136, .134)).ball('head', (0, 1.272 - long * .5, .034), (.099 * jaw, .084 + long * .5, .090), k=.06).ball2('head', (.050 * cheek, 1.246, .058), (.042, .036, .046), k=.045)
    f.ball('head', (0, 1.207 - chin - long, .076), (.034 * jaw, .025, .032), k=.05).ball('head', (0, 1.226 - long * .6, .098), (.030, .018, .018), k=.03)
    f.limb('head', (0, 1.294, .1215), (0, 1.2690 + nose_up, .1270 + .006 * nose), .005 * nose, .0085 * nose, k=.020)
    if nose_w > 1: f.ball2('head', (.0095 * nose_w, 1.2645 + nose_up, .1235), (.0070 * nose, .0062 * nose, .0085 * nose), k=.010)
    if ears: f.ball2('head', (.134, 1.284, -.010), (.0125, .032, .024), rot=(0, 22, -8), k=.010); f.paint2(hd.shade, ball((.1465, 1.286, -.003), (.012, .019, .012), (0, 22, -8)))
    s.limb('neck', m.S(0, 1.06, -.010), m.H(0, .03, -.004), .044 * m.kh * neck, .042 * m.kh * neck)
    if not bald: f.cut(field(lambda x, y, z: np.maximum(z + .035, hidden - y)), .02)
    full = B.blob; B.blob = lambda *a, **q: full(*(a[:8] + (min(a[8], 2),) if len(a) > 8 else a), **q)   # two rings are plenty at ensemble size
    B.human_eyes(hd, f, (.0565, 1.2935, .125), (.30, 0, 1), eye, iris, tall=tall, lid=lid + .10 * age, tilt=tilt, flick=lash, **{'crease': hd.shade, 'iris_r': .85, **(eye_kw or {})}); B.blob = full; B.brows(hd, f, brow, **(brow_kw or {}))
    if blush: rosy(m, blush)
    if mouth: B.mouths(hd, f, mouth, y=mouth_y - long * .6, w=mouth_w, lip=lip or hd.shade)
    if age: laugh(m, age)
    return m
def rosy(m, amt=.4, col='#F0735C', c=(.083, 1.2485, .1), r=(.027, .018)):
    """Soft blush that melts into the skin."""
    hot, base = hexlin(blend(m.skin, col, amt)), hexlin(m.skin)
    for sx in (1, -1): B.blob(m.h, 'head', m.fv, (c[0] * sx, c[1], c[2]), (.75 * sx, 0, 1), [(math.cos(t) * r[0], math.sin(t) * r[1]) for t in np.linspace(0, 6.2832, 14, endpoint=False)], lambda u, v, q: tuple(base + (hot - base) * (1 - q) ** 1.1), .0008, 2, 'skin')
def laugh(m, age):
    """Smile creases and two crow's feet."""
    ln = blend(m.skin, m.h.shade, .40 + .5 * age)
    for sx in (1, -1):
        B.stroke(m.h, 'head', m.fv, (.048 * sx, 1.243, .115), (.35 * sx, 0, 1), [(-.018 * sx, .016), (-.004 * sx, .003), (-.002 * sx, -.013)], [.001, .0042 * age, .001], ln, .0016, 7)
        for dy, dx in ((.002, 0), (-.012, -.004)): B.stroke(m.h, 'head', m.fv, (.105 * sx, 1.292, .075), (1.2 * sx, 0, 1), [(dx * sx, dy), ((.009 + dx) * sx, dy + (.002 if dy > 0 else -.003)), ((.018 + dx) * sx, dy + (.006 if dy > 0 else -.008))], [.001, .0040 * age, .001], ln, .0016, 5)
def paws(m, color=None, fore=None, size=1.0, fist='', tris=700, tips=None):
    """Hands with four curled fingers and a thumb. fore: where a bare forearm starts; fist: sides that grip a handle running front to back."""
    g = B.hands(m, color, tips, size=size * m.g ** .35, fist=fist); g.tris = tris; q = m.kb * m.g ** .5
    if fore: g.limb2('armL2', m.A(fore, .004), m.A(.30, .006), .036 * q, .029 * q, k=.02 * m.kb)
    return g
def grip(m, side):
    """Frame at the closed fist: f(x, y, z) in metres, axes as they look when the arm hangs at rest."""
    sg = 1 if side == 'L' else -1; rot = (0, 0, sg * (SCULPT - m.hang)); R = rotm(*rot); c = V(*m.A(.452, .006, -.016)) * V(sg, 1, 1); f = lambda x, y, z=0: tuple(c + R @ V(x, y, z)); f.rot = rot; return f
# ---------- hair ----------
def shades(c, dark=.42, light=.30): return [(0, blend(c, '#150A1C', dark)), (.18, blend(c, '#150A1C', dark * .35)), (.46, blend(c, '#FFE3B8', light)), (.70, c), (1, blend(c, '#150A1C', dark * .30))]
def comb(m, grad):
    """Hair lock drawer in the head frame: L(points, half width, ...)."""
    return lambda pts, w, b='head', g=grad, **q: B.lock(m.h, pts, w, g, bones=b, **q)
def curls(m, color, base, pts, r, tris=700, name='curls', bone='head', lift=.55, res=.0068):
    """Cloud of round curls: small balls over a base volume (hero frame), dark in the creases and light on top."""
    s = m.h.shell(name, color, k=.012, tris=tris, res=res, ao=.45, bone=bone); L = B.cluster([([tuple(p), tuple(np.asarray(p) + (0, .001, 0))], [r * q, r * q]) for p, q in pts], k=.008, far=.06); fs = [ball(*b) for b in base]
    def body(P):
        d = fs[0](P)
        for g in fs[1:]: d = smin(d, g(P), .03)
        return d
    f = lambda P: smin(body(P), L(P), .010); f.lo, f.hi = np.min([g.lo for g in fs] + [L.lo], 0), np.max([g.hi for g in fs] + [L.hi], 0); s.add(f, bone)
    s.s.shade(lambda x, y, z: 1 - lift * (1 - np.clip(body(m.h.l(np.c_[x, y, z])) / (r * .85), 0, 1))); return s
def ridged(m, name, color, balls, C, G, n, amp, lo=.35, tris=900, res=.0065, blend_k=.03, ao=.25):
    """Smooth volume combed into n strands from C to the gather point G (hero frame): pulled-back hair, beards."""
    fs = [ball(*b) for b in balls]; C, G = V(*C), V(*G); u = norm(G - C); a = norm(np.cross(u, V(1, 0, .01))); b = np.cross(u, a)
    def ridge(P): q = norm(P - C); c = q @ u; ph = np.arctan2(q @ b, q @ a) + .3 * c; return np.abs(np.sin(ph * n / 2)) ** .9, 1 - ss(.80, .96, np.abs(c))
    def f(P):
        d = fs[0](P)
        for g_ in fs[1:]: d = smin(d, g_(P), blend_k)
        r, w = ridge(P); return d + amp * (1 - r) * w
    f.lo, f.hi = np.min([g_.lo for g_ in fs], 0), np.max([g_.hi for g_ in fs], 0); s = m.h.shell(name, color, k=.01, tris=tris, res=res, ao=ao); s.add(f, 'head')
    s.s.shade(lambda x, y, z: (lambda r, w: 1 - (1 - lo) * .5 * (1 - r) * w)(*ridge(m.h.l(np.c_[x, y, z])))); return s
def hairline(s, pts, top=None, k=.010):
    """Open the face: hair starts behind z = pts(y) [(y, z), ...] at the temples and above top(x) on the forehead."""
    Y, Z = zip(*pts); top = top or (lambda x: 1.424 - 1.2 * x * x); s.cut(field(lambda x, y, z: np.maximum(np.interp(y, Y, Z) - z, y - top(x))), k); return s
def chinbeard(m, color, drop=.030, wide=.100, full=0, tache=.0125, cheekline=1.243, n=13, tris=760, bones=True, curl=0, amp=.0035):
    """Full beard that follows the jaw: the cheek line dips from the ears to the mouth corners and a separate moustache frames the smile. Returns the surface to draw the mouth on."""
    h = m.h; s = h.shell('beard', color, k=.022, tris=tris, res=.0058, ao=.16); s.ball('head', (0, 1.226, .040), (wide, .056, .084 + full * .4)).ball('jaw' if bones else 'head', (0, 1.196 - drop * .55, .062 + full * .5), (.066 + full, .034 + drop, .054 + full * .6), k=.034).limb2('head', (.098, 1.232, .034), (.1275, 1.322, .006), .026, .011, k=.03)
    if amp: g0 = m.shells[-1]; prev = lambda P: np.zeros(len(P)); g0.bump = lambda P: (lambda L: -amp * h.q * (np.abs(np.sin(np.arctan2(L[:, 0], .165 - (L[:, 1] - 1.17)) * n)) ** 1.4) * B.ss(1.232, 1.205, L[:, 1]))(h.l(P))
    s.cut(field(lambda x, y, z: np.maximum(np.maximum(np.interp(np.abs(x), [0, .030, .062, .092, .118, .14], [cheekline - .010, cheekline - .006, cheekline - .012, cheekline + .004, cheekline + .040, cheekline + .10]) - y, np.abs(x) - .1165), .018 - z)), .008)
    if tache: s2 = h.shell('tache', color, k=.010, tris=240, res=.005, ao=.10); s2.limb2('head', (.0085, 1.2505, .1270), (.032, 1.2440, .1240), tache * .62, tache, k=.004).limb2('head', (.032, 1.2440, .1240), (.074, 1.2270 + curl, .0890), tache, tache * .34)
    return Stack(m.fv, s)
def crop(m, color, vol=0, n=22, amp=.0065, G=(0, 1.262, -.150), temple=.046, brow=1.424, arc=1.2, nape=1.226, side=-.004, tris=620, extra=(), lo=.35, name='hair'):
    """Short or tied-back hair: a combed volume with a natural hairline, temples and nape. extra: more balls (quiffs, rolls)."""
    s = ridged(m, name, color, [((0, 1.345, -.014), (.1435 + vol, .1415 + vol, .1475 + vol)), ((0, 1.285, -.050), (.123 + vol, .084 + vol, .097 + vol)), *extra], (0, 1.340, -.010), G, n, amp, lo, tris)
    hairline(s, [(1.20, -.060), (1.262, -.046), (1.300, side), (1.330, side + (temple - side) * .55), (1.362, temple), (1.44, .080)], lambda x: brow - arc * x * x); s.cut(plane((0, nape, -.05), (0, 1, .34)), .012); return s
def headband(m, y, dip, w, th, color, r=1.05, n=17, sec=((-1, -.8), (-.85, .9), (.85, .9), (1, -.8))):
    """Band that hugs the skull all the way round: y at the ears, dip higher at the brow."""
    B.sweep(m.h, [hp(math.degrees(a), y + dip * math.cos(a), r) for a in np.linspace(math.pi, 3 * math.pi, n)], w, th, color, 'head', n, list(sec), centre=(0, y - .07, -.014))
# ---------- clothes ----------
def shoe(m, color, sole='#3A2E2A', top=.09, tris=400, toe=None, lace=None, r=.047, fat=0.0, rim=None, soleh=.022):
    """Boots, shoes and wellies: heel, instep and toe cap turned out a little, on a foot-shaped welted sole."""
    k = m.kb; w = (.55 + .45 * m.g) * (1 + fat); F = B.foot_place(dx=m.dx); Q = lambda x, y, z: m.S(*F(x, y, z)); x0 = .077 + m.dx; s = m.shell('shoes', color, k=.020 * k, tris=tris, ao=.22, bone='footL', res=.0060 * k)
    if top > .1: B.add2(s, 'legL2', B.loft([(.080, x0, -.004, (r - .003) * w, (r + .002) * w), (.115, x0, -.006, (r - .004) * w, (r + .001) * w), (top, x0, -.005, r * 1.06 * w, r * 1.10 * w)], .008, k=k))
    s.ball2('footL', Q(0, .054, -.014), [.0395 * k * w, .045 * k, .044 * k * w]).limb2('footL', Q(0, .086, .002), Q(.002, .052, .070), .040 * k * w, .036 * k * w).ball2('footL', Q(.004, .045, .083), [.0455 * k * w, .036 * k, .046 * k * w]); s.cut(plane(m.S(0, soleh * .6, 0), (0, 1, 0)), .004)
    if top > .1 and rim: B.add2(s, 'legL2', B.pipe(m.S(x0, top - .022, -.005), m.S(x0, top + .002, -.005), (r * 1.10 * w + .003) * k, (r * 1.10 * w + .004) * k, .004 * k), k=.0015 * k); s.paint(rim, m.bf(lambda x, y, z: top - .0225 - y))
    if toe: s.paint2(toe, inter(plane(Q(.004, .05, .080), (-.12, .25, -1)), plane(m.S(0, .078, 0), (0, 1, 0))))
    O = B.loop(B.SOLE, 18); n = len(O); gx, gz = (w - .96 + 1), (w - .96) * .6 + 1   # foot-shaped sole with a clean welt
    for sx, b in ((1, 'footL'), (-1, 'footR')): m.part(b, [V(*F(x * q * gx, y, .030 + (z - .030) * q * gz)) * V(sx, 1, 1) * k for y, q in ((0, .93), (soleh, .97)) for x, z in O], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))], sole, 'skin', 50)
    if lace:
        for y, z in ((.075, .056), (.093, .036)):
            for sx in (1, -1): q = B.onto(s, np.array([(a * sx, b, d) for a, b, d in [F(x, y - abs(x) * .12, z + .06) for x in (-.019, 0, .019)]]) * k) / k; B.sweep(m, [tuple(v) for v in q], .0044, .0036, lace, 'footL' if sx > 0 else 'footR', 3, OVAL8[::2])
    return s
def layer(m, t, color, d=.008, y0=.70, y1=1.2, arm=(.104, .070), front=None, name='layer', tris=640, k=.005, ao=.28, neck=None, more=()):
    """A second garment cut from an offset of shell t, so it always sits just proud of it with clean armholes: waistcoats, tabards, bibs, waders.
    arm = (half width on the shoulder, clearance under the sleeve); front(x, y, z) < 0 where cloth is; neck = (y, rx, rz) of the neck hole."""
    K = m.kb; a = math.radians(SCULPT); under = lambda x, y: (np.abs(x) - m.sh) * math.cos(a) + (y - m.sy) * math.sin(a) + arm[1] * m.g ** .7   # < 0 below the sleeve
    regs = [m.bf(lambda x, y, z: np.maximum(np.maximum(y0 - y, y - y1), smin(np.abs(x) - arm[0], np.maximum(under(x, y), np.abs(x) - .235), .045)))] + ([m.bf(front)] if front else []) + list(more)
    def f(P):
        r = t.f(P) - d * K
        for g_ in regs: r = smax(r, g_(P), k * K)
        return r
    f.lo, f.hi = V(*m.S(-.26, y0 - .01, -.26)), V(*m.S(.26, min(y1, 1.15) + .01, .30)); s = m.shell(name, color, k=.004, tris=tris, ao=ao, bone='chest'); s.add(f, 'chest'); s.wfn = t.wfn or shell_w(t); s.wfix = lambda P, n, W: s.wfn(P)
    if neck: s.cut(m.bf(lambda x, y, z: (np.hypot(x / neck[1], (z + .004) / neck[2]) - 1) * min(neck[1:]) + np.where(y < neck[0], .3, 0)), .006 * K)
    return s
def around(m, prof, y, deg, out=0):
    """World point on a body profile at height y and angle deg (0 front, 90 her left), out metres proud of it."""
    A = np.array([tuple(p) + (0,) * (4 - len(p)) for p in scaled(m, prof)]); rx, rz, cz = (np.interp(y * m.kb, A[:, 0], A[:, c]) for c in (1, 2, 3)); a = math.radians(deg); return V(math.sin(a) * (rx + out), y * m.kb, cz + math.cos(a) * (rz + out))
def tied(m, c, w, color, dark, tails=.16, drop=.02, spread=.045, bone='hips'):
    """Apron bow at world point c behind the back: two loops, a knot and two tails."""
    k = m.kb; c = V(*c)
    for s in (1, -1): m.leaf(bone, c + V(.004 * s, 0, -.004) * k, c + V(w * s, drop, -.022) * k, w * .92 * k, color, thick=.013 * k, up=(0, 0, 1), shape=.64, n=7, back=dark); m.leaf(bone, c + V(.003 * s, -.004, -.004) * k, c + V(spread * s, -tails, -.020) * k, w * .50 * k, dark, thick=.007 * k, up=(0, 0, 1), shape=.72, n=6)
    blob(m, bone, c + V(0, 0, -.008) * k, [.019 * k, .017 * k, .014 * k], dark, seg=8, rows=5)
def drape_w(t): t.wfix = lambda P, n, W, w=t.wfn or shell_w(t): w(P); return t
def cuff(t, m, d0, d1, r, color=None, bone='armL2', z=.007):
    """Turned-back cuff: a crisp ring of cloth, and the sleeve ends flat behind it."""
    q = m.kb * m.g ** .7; B.add2(t, bone, B.pipe(m.A(d0, z), m.A(d1, z), r * q, r * q, .003 * m.kb), k=.0015 * m.kb); t.cut(m.bf(lambda x, y, z_: np.where(m.armhole(x, y) > 0, d1 - m.arm_d(x, y, z_), 1)), .004 * m.kb)
    if color: t.paint2(color, m.bf(lambda x, y, z_: np.maximum(d0 + .0005 - m.arm_d(x, y, z_), -m.armhole(x, y))))
    return t
def trews(m, color, thigh=.074, knee=.057, calf=.054, hem=.054, to=.088, seat=1.0, tris=620, name='legs', turn=None, crease=0):
    """Trousers with a thigh, a knee and a hem that breaks over the shoe. turn: colour of a turned-up hem."""
    k, x, g = m.kb, m.lx, m.g; s = m.shell(name, color, k=.022 * k, tris=tris, ao=.28, bone='hips')
    if seat: s.ball('hips', m.S(0, .745, 0), [.124 * k * g * seat, .085 * k, .096 * k * g * seat])
    row = lambda y, dx, cz, w: (y, x + dx, cz, w * g, w * g * 1.04)
    B.add2(s, 'legL1', B.loft([row(.375, .004, .010, knee * 1.02), row(.46, .003, .011, (knee + thigh) / 2), row(.60, .000, .005, thigh), row(.72, -.004, -.002, thigh * 1.03)], .010, k=k), k=.026 * k)
    B.add2(s, 'legL2', B.loft([row(to, .006, .002, hem * 1.03), row(to + .35 * (.27 - to), .006, -.003, hem * .97), row(.27, .005, -.006, calf), row(.405, .004, .009, knee)], .008, k=k), k=.014 * k)
    if turn: B.add2(s, 'legL2', B.pipe(m.S(x + .006, to - .002, .001), m.S(x + .006, to + .034, -.001), (hem * g + .006) * k, (hem * g + .005) * k, .004 * k), k=.0015 * k); s.paint(turn, m.bf(lambda x_, y, z: y - (to + .0335)))
    s.cut(m.bf(lambda x_, y, z: np.maximum(np.abs(x_) - .0040, y - .640)), .004 * k); return drape_w(s)
def folds(m, amp, n, y0, y1, phase=0):
    """Soft gathers that deepen toward the hem: assign to skirt.bump."""
    return lambda P: amp * m.kb * np.cos(np.arctan2(P[:, 0], P[:, 2]) * n + phase) * sstep(y1 * m.kb, y0 * m.kb, P[:, 1])
def muffler(m, over, c1, c2, r=.030, y=1.098, front=(.050, .76), back=(-.046, .72), w=.038, period=.036, segs=(17, 15), knot=True):
    """Football scarf: two fat hooped loops pushed clear of the shoulders, one end down the chest, one on dyn bones behind."""
    k = m.kb; S = m.S; alt = lambda i: c1 if i % 2 else c2; g = m.g ** .5
    def ringed(y0, R, tilt, rr, n, roll=0):
        a = np.linspace(-.2, 2 * math.pi + .2, n + 1); C = np.c_[np.sin(a) * R, y0 + tilt * np.cos(a) + roll * np.sin(a), np.cos(a) * R * .95 - .004 + m.hp[2] / k * .5] * k
        for _ in range(12): C = C + over.grad(C) * np.clip(rr * k * .62 - over.f(C), 0, .02)[:, None]
        B.sweep(m, C / k, rr, rr * .86, alt, 'chest', n + 1, OVAL8, centre=(0, y0, 0), raw=True)
    ringed(y - .012, .084 * g, -.022, r * 1.02, segs[0], .006); ringed(y + .026, .066 * g, .002, r * .86, segs[1], -.004)
    def end(xs, y1, side, bones, wfn):
        n = max(4, int(round((y - .035 - y1) / period))) + 1; P = [S(xs * (1 + .14 * t), y - .030 + (y1 - y + .030) * t, side * .26 * g) for t in np.linspace(0, 1, 6)]; strap(m, over, P, w * k, .011 * k, alt, n=n, wfn=wfn, sink=.2, bone=bones, march=(0, 0, -side), off=.002 * k); C = catmull(P, 5)[-1]
        for _ in range(40): C = C + V(0, 0, -side) * float(np.clip(over.f(C[None])[0], -.05, .05)) * .85
        with m.weights(wfn if callable(wfn) else (over.wfn or shell_w(over))):
            for j in range(5): m.cube(bones, C + V((j - 2) * w * .42 * k, -.014 * k, .005 * k * side), (.0058 * k, .019 * k, .0042 * k), alt(0))
    fw = over.wfn or shell_w(over); end(front[0], front[1], 1, 'chest', fw)
    if back:
        m.bone('dyn_s1', S(back[0], y - .02, -.10 * g), 'chest').bone('dyn_s2', S(back[0], (y + back[1]) / 2, -.11 * g), 'dyn_s1'); ym = (y + back[1]) / 2 * k
        def wf(P): t = sstep(ym + .05 * k, ym - .05 * k, P[:, 1]); b = sstep((y - .02) * k, (y - .07) * k, P[:, 1]); return ['chest', 'dyn_s1', 'dyn_s2'], np.c_[1 - b, b * (1 - t), b * t]
        end(back[0], back[1], -1, 'dyn_s1', wf)
def kerchief(m, over, color, dark, y=1.088, r=.016, R=(.066, .064), drop=.060, w=.052):
    """Neckerchief rolled round the collar with a knot and two pointed ends."""
    k = m.kb; g = m.g ** .5; a = np.linspace(-.15, 2 * math.pi + .15, 15); C = np.c_[np.sin(a) * R[0] * g, y + .012 - .026 * np.cos(a), np.cos(a) * R[1] * g] * k
    for _ in range(12): C = C + over.grad(C) * np.clip(r * k * .7 - over.f(C), 0, .02)[:, None]
    B.sweep(m, C / k, r, r * .9, color, 'chest', 15, OVAL8, centre=(0, y - .1, 0), raw=True); K0 = C[int(np.argmax(C[:, 2]))] * V(0, 1, 1) + V(0, -.004 * k, .006 * k)
    for s in (1, -1):
        tip = K0 + V(s * drop * .62, -drop, .02) * k
        for _ in range(12): tip = tip + V(0, 0, -1) * float(np.clip(over.f(tip[None])[0] - .010 * k, -.05, .05))
        m.leaf('chest', K0, tip, w * k, color, thick=.007 * k, up=(0, .1, 1), shape=.44, n=8, bend=.08)
    blob(m, 'chest', K0 + V(0, .002, .004) * k, [.0165 * k, .0145 * k, .0125 * k], dark, seg=9, rows=6)
def bowtie(m, over, color, dark, c=(0, 1.070, .1), w=.040):
    """Two padded wings and a knot, sitting on the collar."""
    k = m.kb; P = V(*m.S(*c)) + V(0, 0, .1)
    for _ in range(40): P = P - V(0, 0, 1) * float(np.clip(over.f(P[None])[0] - .008 * k, 0, 1)) * .9
    for s in (1, -1): m.part('chest', [P + V(s * x, y, z) * w * k for x, y, z in ((.10, .16, .10), (.10, -.16, .10), (.10, .14, -.18), (.10, -.14, -.18), (.55, .34, .24), (.55, -.34, .24), (1.0, .52, -.02), (1.0, -.52, -.02), (.98, .46, -.30), (.98, -.46, -.30), (1.06, 0, .02))], [(0, 4, 5, 1), (4, 6, 10, 5), (10, 7, 5), (0, 2, 8, 6, 4), (1, 5, 7, 9, 3), (6, 8, 10), (7, 10, 9), (8, 9, 10), (2, 3, 9, 8), (0, 1, 3, 2)], color, 'skin', 50)
    m.cube('chest', P + V(0, 0, .05 * w * k), (w * .19 * k, w * .23 * k, w * .22 * k), dark, bevel=w * .07 * k)

if __name__ == '__main__':   # raspberry headscarf knotted on top over dark curls, rolled cream blouse, sage waistcoat, gathered denim skirt, trowel in the belt
    SKIN, HAIR, SCARF, SCARFD, BLOUSE, VEST, VESTD, SKIRT, SKIRTD, BOOT, BRASS = '#D9A07A', '#472A36', '#E0476E', '#B02F56', '#FFF4DF', '#7FAE72', '#5A8A52', '#4A6FA5', '#38568A', '#7C4A33', '#E9B64A'
    m = cast('villager_a', 1.62, SKIN, iris='#7A4A28', brow=HAIR, eye=.0290, lash=2, lid=.14, mouth='open', mouth_w=.027, blush=.50, kh=1.09, girth=1.06, jaw=.98, cheek=1.12, nose=1.05, tris=860, brow_kw=dict(arch=.010, tilt=-.12)); S, H, k, h = m.S, m.H, m.kb, m.h
    paws(m, fore=.20, tris=540); shoe(m, BOOT, top=.17, lace='#F0DBA6', tris=420); legs(m, '#5B4256', r=(.066, .050, .042), to=.12, tris=130)
    t = top(m, BLOUSE, FEM, y0=.785, tris=800); sleeves(t, m, (.054, .058, .052), to=.235, puff=.002); cuff(t, m, .208, .240, .056, '#EFDCBB')
    slit = lambda y: .010 + .46 * np.clip(y - .915, 0, 1); v = layer(m, t, VEST, .012, .80, front=lambda x, y, z: np.where(z > 0, slit(y) - np.abs(x), -1.), neck=(1.05, .074, .066), tris=520)
    for s in (1, -1): B.band(m, v, [(s * (slit(y) + .007), y, .14) for y in np.linspace(1.070, .806, 8)], .013, .0035, VESTD, 10)
    for y in (.835, .885): button(m, v, S(.020, y, .13), (0, 0, 1), .0085 * k, '#FFE7B0')
    collar(m, Puff(t, .014), '#FFFFFF', r=(.049, .056, .080), y=(1.100, 1.134, 1.082), gap=11, point=.030)
    SK = [(.24, .214, .194), (.45, .186, .164), (.65, .150, .124), (.76, .124, .101), (.86, .114, .094)]
    sk = skirt(m, SKIRT, SK, .25, .795, tris=640); sk.bump = folds(m, .0085, 9, .26, .74); sk.paint(SKIRTD, m.bf(lambda x, y, z: y - .287)); belt(m, SK, .768, .806, BOOT, d=.008, buckle=BRASS)
    for s in (1, -1): pocket(m, sk, S(.078 * s, .655, .15), (.038 * k, .042 * k), '#5D85BF', n=(.4 * s, 0, 1), wfn=m.body_w, t=.010)
    # trowel tucked into the belt on her right hip
    a = V(*S(-.132, .770, .030)); m.lathe('hips', a, [(.007 * k, .0), (.011 * k, .020 * k), (.009 * k, .050 * k), (.012 * k, .074 * k), (0, .080 * k)], '#D98A3E', seg=8, rot=(0, 0, 10)); m.leaf('hips', a + V(.0, .004, 0), a + V(.030, -.125, .004), .052 * k, '#C9D3DC', thick=.006, up=(1, .2, 0), n=6, shape=.45)
    # curls tumbling out from under the scarf, a soft bun at the nape
    G = shades(HAIR, .45, .20); L = comb(m, G); B.scalp(h, blend(HAIR, '#150A1C', .2), drop=1.245, tris=170, brow_y=1.430, temple=.030, arc=3.2)
    for x0, x1, y1, z1, w in ((.050, -.118, 1.352, .078, .034), (.052, -.088, 1.366, .112, .037), (.054, -.040, 1.378, .139, .034), (.056, .006, 1.388, .145, .026)): L([(x0 - .030, 1.470, .070), (x0 * .55 + x1 * .45, 1.462, .112 + z1 * .16), (x1 * .92, 1.418, z1 + .008), (x1, y1, z1)], w, wide=.5, tip=2.2, n=9)   # a loose fringe swept from the parting
    for x1, y1, z1, w in ((.088, 1.376, .112, .028), (.112, 1.352, .082, .026)): L([(.026, 1.470, .078), (.070, 1.460, .104), (x1, 1.418, z1 + .006), (x1 + .004, y1, z1)], w, wide=.5, tip=2.0, n=8, root=.8)
    for s in (1, -1): L([hp(70 * s, 1.392, 1.03), hp(66 * s, 1.345, 1.06), hp(63 * s, 1.300, 1.00), hp(56 * s, 1.262, 1.04), hp(48 * s, 1.258, 1.06)], .020, wide=.4, tip=1.9, th=.5, n=8)
    bn = ridged(m, 'bun', HAIR, [((0, 1.236, -.146), (.062, .050, .046))], (0, 1.236, -.10), (0, 1.236, -.20), 9, .010, tris=220)
    s = h.shell('scarf', SCARF, k=.015, tris=440, ao=.22); s.ball('head', (0, 1.346, -.012), (.158, .162, .163)).ball('head', (0, 1.505, .058), (.032, .026, .028)); s.cut(field(lambda x, y, z: (y - 1.17) - .254 - .98 * (z - .10) + .42 * np.maximum(0, -z - .02) - .10 * np.abs(x)), .008)
    s.paint(SCARFD, field(lambda x, y, z: (y - 1.17) - .270 - .98 * (z - .10) + .42 * np.maximum(0, -z - .02) - .10 * np.abs(x)))
    for q in (1, -1):
        m.leaf('head', H(.006 * q, .338, .062), H(.150 * q, .428, .046), .104 * m.kh, SCARF, thick=.022 * m.kh, up=(0, 0, 1), shape=.66, n=10, back=SCARFD, bend=.10); m.leaf('head', H(.004 * q, .330, .070), H(.076 * q, .300, .132), .050 * m.kh, SCARF, thick=.012 * m.kh, up=(0, 1, 1), shape=.62, n=7, back=SCARFD)
    blob(m, 'head', H(0, .340, .068), [.024 * m.kh, .022 * m.kh, .020 * m.kh], SCARFD, seg=9, rows=6)
    m.save('humans')
