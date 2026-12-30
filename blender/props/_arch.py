"""_arch: Albarrow's building trades. Walls with real openings, sash windows, panelled doors, slates, thatch, voussoirs, chimneys, planting.

Game axes as in propkit (+x east, +y up, +z front). Every facade is authored in its own frame: x across, y up, z=0 the wall face, +z out.
save() bakes soft ambient occlusion plus any shade() into COLOR_0 and folds all flat colours into one 'plain_FFFFFF' material.
"""
import os, sys, math; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from propkit import *
from propkit import Prop
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector

C = dict(cream='plain_F7F0DF', chalk='plain_FBF6E8', ink='plain_2B3040', iron='plain_333D4A', ironlt='plain_4C5A69', brass='plain_E2AE45', copper='plain_4FA58F', copperdk='plain_3B8474', terra='plain_C8694A', terradk='plain_A64F38',
         teal='plain_1F8F90', marigold='plain_F2AA27', claret='plain_AE2F4C', sage='plain_5FA46A', navy='plain_2F4C7C', plum='plain_7A3F6E', lilac='plain_9C86C4', sky='plain_6FB3D6', coral='plain_E8735A',
         leaf='plain_5E9E3E', leafdk='plain_3F7F3A', leaflt='plain_8CC152', rose='plain_E8688A', white='plain_FFFDF5', yellow='plain_FFD24A', red='plain_D9483B', orange='plain_F08A32', blue='plain_4C7FD0', dark='plain_2A2633', soil='plain_5B4030', rope='plain_D8BC85')
STONE, HONEY, PLASTER = 'stone#CFC3AC', 'stone#DDC08D', 'plaster#F6EBD3'
BASE = dict(stone='B9AE9C', brick='AB5742', brick_dark='8A4336', tile_roof='C0664A', slate_roof='56657A', timber='7A5538', planks='A97F55', planks_white='EFE6D4', planks_dark='6B4F42', copper='5FAE98', brass='D9A441', iron='4A5566', thatch='D3AE62', plaster='F2E8D2', drystone='ADA596', metal='8794A3', corrugated='7F92A5', paving='B8AFA3', cobble='A79F97', fabric='C94F5E', wood_floor='A9774C', rock='98928C', concrete='A9A79F')
LEAFY = {'leaf': 'leafcard#5FA53C', 'leafdk': 'leafcard#5FA53C', 'leaflt': 'leafcard#86C24A'}
def col(n): n = C.get(n, n); return f'{n}#{BASE[n]}' if n in BASE else n
def tohex(c): s = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); return ''.join(f'{int(v):02X}' for v in np.clip(np.ceil(s * 255), 0, 255))
CELLS = dict(round=(0, 0), needle=(1, 0), willow=(2, 0), blossom=(3, 0), small=(0, 1), airy=(1, 1), blade=(2, 1), solid=(3, 1))

def curve(w, rise, kind='round', n=10):
    """Arch line from left springing (-w/2,0) over the crown to (w/2,0)."""
    if kind == 'flat' or rise <= 0: return [(-w / 2, 0), (w / 2, 0)]
    if kind == 'point':  # two-centred Gothic arch
        a = w / 2; r = (a * a + rise * rise) / (2 * a); th = math.asin(min(1, rise / r)) if rise < r else math.pi - math.asin(min(1, rise / r)); L = [(-a + r - r * math.cos(t), r * math.sin(t)) for t in np.linspace(0, th, n // 2 + 1)]; L[-1] = (0, rise)
        return L + [(-x, y) for x, y in L[-2::-1]]
    if kind == 'seg' or rise < w / 2 - 1e-6:  # segmental
        a = w / 2; r = (a * a + rise * rise) / (2 * rise); th = math.asin(min(1, a / r)); return [(r * math.sin(t), r * math.cos(t) - (r - rise)) for t in np.linspace(-th, th, n + 1)]
    return [(-w / 2 * math.cos(t), rise * math.sin(t)) for t in np.linspace(0, math.pi, n + 1)]
def rise_of(w, kind, rise): return 0 if kind == 'flat' else rise if rise is not None else {'round': w / 2, 'point': w * .8, 'seg': w * .16}[kind]
def segs(w, kind): return (4 if w < 1.8 else 12) if kind == 'seg' else 8 if w < 1.3 else 10 if w < 2 else 14
def outline(x, y, w, h, kind='flat', rise=None, n=None):
    """Clockwise opening outline seen from the front: up the left jamb, over, down the right jamb."""
    r = rise_of(w, kind, rise); s = y + h - r; c = [(x + a, s + b) for a, b in curve(w, r, kind, n or segs(w, kind))]; return [(x - w / 2, y)] + c + [(x + w / 2, y)]
def W(x, y, w, h, **k): return dict(t='window', x=x, y=y, w=w, h=h, **k)
def D(x, w=1.05, h=2.1, **k): return dict(t='door', x=x, y=0, w=w, h=h, **k)
def H(x, y, w, h, **k): return dict(t='void', x=x, y=y, w=w, h=h, **k)
def breaks(vals, step):
    v = sorted(vals); o = [v[0]]
    for a in v[1:]:
        if a - o[-1] < 1e-4: continue
        n = max(1, math.ceil((a - o[-1]) / step - 1e-6)); b = o[-1]; o += [b + (a - b) * k / n for k in range(1, n + 1)]
    return o

class Build(Prop):
    def __init__(s, name, seed=1): super().__init__(name); s.tone = [V(1, 1, 1)]; s.rng = np.random.default_rng(seed)
    # ---------- plumbing ----------
    def mesh(s, mat, verts, faces, smooth=False, uv=None):
        R, t, k = s.stack[-1]; P = (np.array(verts, float) * k) @ R.T + t; s.geo.setdefault((s.cur, col(mat)), []).append((P, [tuple(f) for f in faces], smooth, uv, s.tone[-1])); return s
    @contextmanager
    def shade(s, *rgb): k = V(*rgb) if len(rgb) == 3 else V(rgb[0], rgb[0], rgb[0]); s.tone.append(s.tone[-1] * k); yield; s.tone.pop()
    def r(s, a=0, b=1): return a + (b - a) * s.rng.random()
    def warp(s, fn, nodes=('static',)):
        """fn(P[N,3]) → P : bend everything already built."""
        for key, L in s.geo.items():
            if key[0] in nodes: s.geo[key] = [(fn(g[0]),) + tuple(g[1:]) for g in L]
        return s
    def wonk(s, a=.05, lean=(0, 0), seed=0, y0=.35, H=5):
        """Storybook wobble: nothing at the ground, more towards the eaves."""
        def f(P):
            x, y, z = P.T; k = np.clip((y - y0) / H, 0, 1.4); return np.c_[x + k * (lean[0] + a * np.sin(z * .55 + y * .7 + seed)), y + k * a * .55 * np.sin(x * .62 + seed * 1.7) * np.cos(z * .5), z + k * (lean[1] + a * np.sin(x * .6 + y * .55 + seed * 2.3))]
        return s.warp(f)
    # ---------- simple solids ----------
    def b(s, mat, c, half, bv=.02, rot=None, taper=1.0): return s.box(mat, c, half, rot, bv, 1, taper)
    def bar(s, mat, c, half, rot=None, back=False, only=None):
        """Cheap box: five faces (no back) in its own frame; only='frltb' picks front, right, left, top, bottom."""
        x, y, z = half; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]; f = [(4, 5, 6, 7), (1, 2, 6, 5), (0, 4, 7, 3), (3, 7, 6, 2), (0, 1, 5, 4)] + ([(1, 0, 3, 2)] if back else [])
        if only: f = [f['frltb'.index(k)] for k in only]
        with s.at(c, rot or (0, 0, 0)): s.mesh(mat, v, f)
        return s
    def beam(s, mat, a, b, w=.09, d=.09, bv=0.0, up=(0, 0, 1), cap=True):
        """Square timber from a to b; w across, d along `up`."""
        a, b = V(*a), V(*b); y = norm(b - a); u = V(*up); z = norm(u - y * (u @ y)); x = np.cross(y, z); L = np.linalg.norm(b - a) / 2; R, t, k = s.stack[-1]; M = np.c_[x, y, z]
        s.stack.append((R @ M, t + R @ ((a + b) / 2 * k), k)); (s.box(mat, (0, 0, 0), (w, L, d), None, bv, 1) if bv else s.bar(mat, (0, 0, 0), (w, L, d), back=True) if cap else s.mesh(mat, [(x * w, y * L, z * d) for y in (-1, 1) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)])); s.stack.pop(); return s
    def quad(s, mat, a, b, c, d): return s.mesh(mat, [a, b, c, d], [(0, 1, 2, 3)])
    def plate(s, mat, pts, z0, z1, c=(0, 0, 0), rot=(0, 0, 0), back=True):
        """Extruded 2D outline (counter-clockwise seen from +z)."""
        n = len(pts); area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n)); pts = pts if area > 0 else pts[::-1]; vv = [(x, y, z1) for x, y in pts] + [(x, y, z0) for x, y in pts]
        with s.at(c, rot): s.mesh(mat, vv, [tuple(range(n))] + ([tuple(range(n, 2 * n))[::-1]] if back else []) + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)])
        return s
    def disc(s, mat, c, r, z0, z1, n=20, rot=(0, 0, 0), back=False): return s.plate(mat, [(r * math.cos(t), r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)], z0, z1, c, rot, back)
    def band(s, mat, pts, a, b, z0, z1, closed=False, faces='foi', caps=False):
        """Moulding along a 2D path, offset a..b to the path's left (outside of a clockwise opening)."""
        P = np.array(pts, float); n = len(P); d = np.roll(P, -1, 0) - P; d = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9); nn = np.c_[-d[:, 1], d[:, 0]]; N = np.zeros_like(P)
        for i in range(n):
            q = [nn[i]] if (i < n - 1 or closed) else []; q += [nn[i - 1]] if (i > 0 or closed) else []; m = sum(q); m = m / (np.linalg.norm(m) + 1e-9); N[i] = m / max(.45, m @ q[0])
        A, B = P + N * a, P + N * b; g = lambda Q, z: [(x, y, z) for x, y in Q]; vv = g(A, z1) + g(B, z1) + g(A, z0) + g(B, z0); ff = []
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            if 'f' in faces: ff.append((i, j, n + j, n + i))
            if 'i' in faces: ff.append((2 * n + i, 2 * n + j, j, i))
            if 'o' in faces: ff.append((n + i, n + j, 3 * n + j, 3 * n + i))
            if 'b' in faces: ff.append((3 * n + i, 3 * n + j, 2 * n + j, 2 * n + i))
        if caps and not closed: ff += [(0, n, 3 * n, 2 * n), (2 * n - 1, n - 1, 3 * n - 1, 4 * n - 1)]
        return s.mesh(mat, vv, ff)
    def fill(s, mat, pts, z): return s.mesh(mat, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))[::-1]])
    def voussoirs(s, mat, pts, width, z0, z1, n=11, key=None, gap=.012, alt=.04, jit=.012, back=False, tones=.10, chamfer=True):
        """Wedge stones along a clockwise 2D arch line. key = (material, scale) for a keystone."""
        P = np.array(pts, float); sg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L = sg[-1]; at = lambda q: V(np.interp(q, sg, P[:, 0]), np.interp(q, sg, P[:, 1]))
        def nrm(q): e = L * .004; t = at(min(L, q + e)) - at(max(0, q - e)); t = t / np.linalg.norm(t); return V(-t[1], t[0])
        for i in range(n):
            a, b = L * i / n + gap / 2, L * (i + 1) / n - gap / 2; k = key and i == n // 2; o = width * (key[1] if k else 1) + (alt if i % 2 else 0); zf = z1 + s.r(-jit, jit) + (.05 if k else 0); pa, pb, na, nb = at(a), at(b), nrm(a), nrm(b); c = .018; q = [pa, pb, pb + nb * o, pa + na * o]; m = sum(q) / 4; qi = [p + (m - p) * min(.3, c * 2.2 / (np.linalg.norm(m - p) + 1e-6)) for p in q]
            vv = [(p[0], p[1], zf) for p in qi] + [(p[0], p[1], zf - c) for p in q] + [(p[0], p[1], z0) for p in q]; ff = [(0, 1, 2, 3)] + [(4 + j, 4 + (j + 1) % 4, (j + 1) % 4, j) for j in range(4)] + [(8 + j, 8 + (j + 1) % 4, 4 + (j + 1) % 4, 4 + j) for j in range(4)] + ([(11, 10, 9, 8)] if back else [])
            if not chamfer: vv = [(p[0], p[1], zf) for p in q] + vv[8:]; ff = [(0, 1, 2, 3)] + [(4 + j, 4 + (j + 1) % 4, (j + 1) % 4, j) for j in range(4)]
            with s.shade(1 - tones / 2 + s.r(0, tones)): s.mesh(key[0] if k else mat, vv, ff)
        return s
    def puff(s, mat, c, r, sub=None, jit=.12, rot=None):
        """Soft low-poly lump: bushes, flowers, smoke."""
        sub = sub or (2 if np.max(r) > .17 or jit == 0 and np.max(r) >= .07 else 1)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); r = np.array([r] * 3 if np.isscalar(r) else r, float)
        for v in bm.verts: k = 1 + s.r(-jit, jit); v.co = (v.co.x * r[0] * k, v.co.y * r[1] * k, v.co.z * r[2] * k)
        with s.at(c, rot or (0, 0, 0)): s._bm(mat, bm, True)
        return s
    # ---------- walls, windows, doors ----------
    def wall(s, mat, w, h, holes=(), depth=.25, step=1.4, reveal=None, top=None, ybreaks=(.5,)):
        """Wall face at z=0 with real openings. holes: dicts from W/D/H. top(x) adds a gable above h."""
        xs = [-w / 2, w / 2]; ys = [0, h] + [y for y in ybreaks if 0 < y < h]
        for q in holes: xs += [q['x'] - q['w'] / 2, q['x'] + q['w'] / 2]; ys += [q['y'], q['y'] + q['h']]
        if top: xs += [0]
        xs = breaks([min(max(x, -w / 2), w / 2) for x in xs], step); ys = breaks([min(max(y, 0), h) for y in ys], step); nx = len(xs); VV = [(x, y, 0) for y in ys for x in xs]; FF = []
        for j in range(len(ys) - 1):
            for i in range(nx - 1):
                cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
                if not any(abs(cx - q['x']) < q['w'] / 2 and q['y'] < cy < q['y'] + q['h'] for q in holes): FF.append((j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i))
        s.mesh(mat, VV, FF)
        if top:
            for a, b in zip(xs[:-1], xs[1:]):
                ta, tb = top(a), top(b)
                if ta > 1e-3 or tb > 1e-3: q = [(a, h, 0), (b, h, 0)] + ([(b, h + tb, 0)] if tb > 1e-3 else []) + ([(a, h + ta, 0)] if ta > 1e-3 else []); s.mesh(mat, q, [tuple(range(len(q)))])
        for q in holes:
            k, r = q.get('kind', 'flat'), rise_of(q['w'], q.get('kind', 'flat'), q.get('rise')); o = outline(q['x'], q['y'], q['w'], q['h'], k, q.get('rise'), q.get('n')); T = q['y'] + q['h']; xl, xr = q['x'] - q['w'] / 2, q['x'] + q['w'] / 2
            if r > 0:
                c = o[1:-1]; m = len(c) // 2
                for side, pts, cor in ((0, c[:m + 1], (xl, T)), (1, c[m:], (xr, T))):
                    vv = [(cor[0], cor[1], 0)] + [(x, y, 0) for x, y in pts]; s.mesh(mat, vv, [(0, i, i + 1) for i in range(1, len(vv) - 1)])
            o2 = o + ([o[0]] if q['y'] > 1e-3 else []); vv, ff = [], []
            for (x0, y0), (x1, y1) in zip(o2[:-1], o2[1:]): n = len(vv); vv += [(x0, y0, -depth), (x1, y1, -depth), (x1, y1, 0), (x0, y0, 0)]; ff.append((n, n + 1, n + 2, n + 3))
            s.mesh(q.get('reveal', reveal or mat), vv, ff)
        return s
    def facade(s, mat, w, h, items=(), c=(0, 0, 0), yaw=0, depth=.25, **kw):
        with s.at(c, (0, yaw, 0)):
            s.wall(mat, w, h, items, depth=depth, **kw)
            for i in items:
                a = {k: v for k, v in i.items() if k not in ('t', 'reveal', 'n')}; a.setdefault('depth', depth); getattr(s, i['t'])(**a)
        return s
    def void(s, x, y, w, h, kind='flat', rise=None, depth=.25, fill='dark'):
        if fill: s.fill(fill, outline(x, y, w, h, kind, rise), -depth)
    def window(s, x, y, w, h, kind='flat', rise=None, depth=.25, frame='cream', cols=2, rows=3, sill='stone', lintel=None, glass='glass', fw=.07, bar=.018, proud=0.0, shutters=None, box=None, lead=False, surround=None, key=None, curtains=None, mull=None, sash=False, vn=None):
        o = outline(x, y, w, h, kind, rise); z = -depth + proud; r = rise_of(w, kind, rise); s.fill(glass, o, z + .015); s.band(frame, o, -fw, 0, z, z + .10, closed=True, faces='fi')
        iw, y0, y1 = w - 2 * fw, y + fw, y + h - fw
        ch = lambda X: y + h - fw - (0 if r <= 0 else np.interp(X - x, [p[0] for p in curve(w, r, kind, 12)], [r - p[1] for p in curve(w, r, kind, 12)]))
        for i in range(1, cols): X = x - iw / 2 + iw * i / cols; t = float(ch(X)) + .03; k = .035 if mull and i % mull == 0 else bar; s.bar(frame, (X, (y0 + t) / 2, z + .04), (k, (t - y0) / 2, .035 + (k > bar) * .02))
        for j in range(1, rows):
            Y = y0 + (y1 - y0) * j / rows; hw = iw / 2; top = y + h - r
            if r > 0 and Y > top: cs = curve(w, r, kind, 20); half = [abs(p[0]) for p in cs if p[1] >= Y - top]; hw = max(half) - fw * .6 if half else 0
            k = .034 if sash and j == rows // 2 + rows % 2 else bar
            if hw > .05: s.bar(frame, (x, Y, z + .042), (hw, k, .035 + (k > bar) * .02))
        if curtains:
            for q in (-1, 1): c = [(x + q * iw * f, v, z + .02) for f, v in ((.5, y0), (.5, y1), (.18, y1), (.36, y0 + (y1 - y0) * .35), (.40, y0))]; s.mesh(curtains, c, [tuple(range(5)) if q < 0 else tuple(range(5))[::-1]])
        if sill: s.b(sill, (x, y - .045, -depth / 2 + .07), (w / 2 + .09, .05, depth / 2 + .05), .018) if w > .8 else s.bar(sill, (x, y - .045, -depth / 2 + .07), (w / 2 + .08, .05, depth / 2 + .05))
        if lintel == 'arch': s.voussoirs(sill, outline(x, y, w, h, kind, rise)[1:-1] if r > 0 else [(x - w / 2 - .02, y + h), (x + w / 2 + .02, y + h)], .2, -.05, .03, n=vn or (9 if r > 0 else 7), key=key, chamfer=w > 1.3)
        elif lintel: s.b(lintel, (x, y + h + .10, -.02), (w / 2 + .14, .10, .06), .02)
        if surround: s.band(surround, o, 0, .10, -.02, .045, closed=False, faces='foi', caps=True)
        if shutters:
            for q in (-1, 1): s.shutter(shutters, x + q * (w / 2 + .05 + w * .23), y, w * .23, h - r * .5)
        if box: s.flowerbox(x, y - .02, w * .5 + .02, box)
    def shutter(s, mat, x, y, hw, h):
        s.b(mat, (x, y + h / 2, .035), (hw, h / 2, .022), .012)
        for k in (.22, .5, .78): s.bar(mat, (x, y + h * k, .065), (hw * .84, .035 if k != .5 else .035, .012))
        s.bar(mat, (x, y + h / 2, .062), (.012, h / 2 * .92, .008))
    def flowerbox(s, x, y, hw, cols=('rose', 'white'), wood='timber#8A6242', out=.17):
        s.b(wood, (x, y + .06, out + .02), (hw, .10, .11), .015); n = max(4, int(hw * 2 / .17))
        for i in range(n): X = x - hw + .08 + (2 * hw - .16) * i / (n - 1); s.puff('leaf' if i % 2 else 'leafdk', (X, y + .19 + s.r(0, .03), out + .03), (.12, .10, .12))
        for i in range(n): X = x - hw + .10 + (2 * hw - .20) * i / (n - 1); s.puff(cols[i % len(cols)], (X + s.r(-.03, .03), y + .27 + s.r(-.02, .06), out + .06 + s.r(-.03, .06)), .062, jit=.05)
        for q in (-1, 1): s.puff('leaf', (x + q * hw * .7, y + .06, out + .14), (.08, .13, .05))
    def door(s, x, y=0, w=1.05, h=2.1, kind='flat', rise=None, depth=.25, color='teal', style='panel', frame='cream', step='stone', sill=None, knob='brass', fan=0, lintel=None, key=None, double=False, surround=None, hinge='iron', fw=.08, stepn=1, glass='glass', bell=True):
        o = outline(x, y, w, h, kind, rise); z = -depth; r = rise_of(w, kind, rise); s.band(frame, o, -fw, 0, z, z + .14, faces='fi', caps=False)
        if fan: s.bar(frame, (x, y + h - r - fan, z + .06), (w / 2 - fw, .035, .07)); s.fill(glass, outline(x, y + h - r - fan, w, r + fan, kind, rise), z + .03)
        if fan:
            for q in (-.5, 0, .5): a = q * 1.5; L = (r + fan) * .9; s.beam(frame, (x, y + h - r - fan, z + .05), (x + math.sin(a) * L * (w / 2 / max(.1, r + fan)), y + h - r - fan + math.cos(a) * L, z + .05), .014, .02)
        dh = h - (fan + r if fan else 0); leaf = outline(x, y + .02, w - 2 * fw, dh - fw - .02 if not fan else dh - .05, kind if not fan else 'flat', None if rise is None else max(.02, rise - fw * .5)); zf = z + .07
        s.fill(color, leaf, zf); iw = w - 2 * fw; n = 2 if double else 1
        for d in range(n):
            lw = iw / n; cx = x - iw / 2 + lw * (d + .5); top = y + (dh - (r if not fan else 0)) - .12; kx = cx + lw * .36 * (1 if (d == 0) else -1)
            if style == 'plank':
                m = max(3, int(lw / .2))
                for i in range(m): X = cx - lw / 2 + lw * (i + .5) / m; tt = y + dh - fw - .03 - (0 if r <= 0 or fan else np.interp(X - x, [p[0] for p in curve(w, r, kind, 12)], [r - p[1] for p in curve(w, r, kind, 12)]) + .03); s.shade_plank(color, X, y + .03, lw / m / 2 - .008, float(tt), zf)
                for k in (.2, .78):
                    if hinge: s.bar(hinge, (cx - lw * .06 * (1 if d == 0 else -1), y + dh * k, zf + .045), (lw * .42, .03, .012)); s.disc(hinge, (cx + lw * .36 * (1 if d == 0 else -1) * (1 if n == 1 else -1), y + dh * k, zf + .04), .05, 0, .02, 8)
            else:
                g = style == 'glazed'
                for (px, py, pw, ph) in ((-.24, .24, .17, .16), (.24, .24, .17, .16), (-.24, .70, .17, .22), (.24, .70, .17, .22)) if lw > .7 else ((0, .24, .32, .16), (0, .70, .32, .22)):
                    Y0, HH = y + .06, top - y
                    if g and py > .5: s.bar(frame, (cx + px * lw, Y0 + py * HH, zf + .012), (pw * lw + .03, ph * HH + .03, .012)); s.bar(glass, (cx + px * lw, Y0 + py * HH, zf + .016), (pw * lw, ph * HH, .014))
                    else: s.b(color, (cx + px * lw, Y0 + py * HH, zf + .012), (pw * lw, ph * HH, .022), .016)
                if bell and n == 1: s.bar(knob, (cx, y + HH * .46 + .06, zf + .02), (.13, .03, .012))
            s.puff(knob, (kx, y + 1.0, zf + .06), .05, jit=0)
        if double: s.bar(frame, (x, y + dh / 2, zf + .02), (.02, dh / 2 - .04, .03))
        if step:
            for i in range(stepn): s.b(step, (x, y + .06 - .14 * i, .10 + .30 * i), (w / 2 + .16 + .1 * i, .07, .26 + .02 * i), .025)
        if lintel == 'arch': s.voussoirs(step or 'stone', outline(x, y, w, h, kind, rise)[1:-1] if r > 0 else [(x - w / 2 - .04, y + h), (x + w / 2 + .04, y + h)], .24, -.05, .045, n=11 if r > 0 else 7, key=key)
        elif lintel: s.b(lintel, (x, y + h + .13, -.01), (w / 2 + .2, .13, .08), .025)
        if surround: s.band(surround, o, 0, .16, -.02, .07, faces='foi')
    def shade_plank(s, mat, x, y0, hw, y1, z):
        with s.shade(s.r(.93, 1.05)): s.bar(mat, (x, (y0 + y1) / 2, z + .012), (hw, (y1 - y0) / 2, .02))
    # ---------- masonry dressings ----------
    def quoins(s, mat, w, d, h, y0=0, course=.32, a=.30, b=.17, out=.035, corners=((1, 1), (-1, 1), (1, -1), (-1, -1)), bv=.025):
        n = max(1, round(h / course)); k = h / n
        for sx, sz in corners:
            for i in range(n):
                p, q = (a, b) if (i + (sx * sz > 0)) % 2 else (b, a)
                with s.shade(s.r(.92, 1.06)): (s.b if bv else s.bar)(mat, (sx * (w / 2 + out - p), y0 + k * (i + .5), sz * (d / 2 + out - q)), (p, k / 2 - .008, q), **(dict(bv=bv) if bv else dict(back=True)))
        return s
    def plinth(s, mat, w, d, h=.45, out=.07, bv=.05, gaps=()):
        """Stone base course. gaps: (x0,x1) door openings on the front."""
        x0 = -w / 2 - out
        for g in sorted(gaps) + [(w / 2 + out, None)]:
            if g[0] - x0 > .05: s.b(mat, ((x0 + g[0]) / 2, h / 2 - .1, d / 2 + out - .15), ((g[0] - x0) / 2, h / 2 + .1, .15), bv)
            x0 = g[1]
        s.b(mat, (0, h / 2 - .1, -d / 2 - out + .15), (w / 2 + out, h / 2 + .1, .15), bv)
        for q in (-1, 1): s.b(mat, (q * (w / 2 + out - .15), h / 2 - .1, 0), (.15, h / 2 + .1, d / 2 + out - .02), bv)
        return s
    def merlons(s, mat, a, b, y, h=.75, w=.62, gap=.5, t=.22, cap=None):
        """Battlement along a horizontal line a→b (x,z)."""
        a, b = V(a[0], 0, a[1]), V(b[0], 0, b[1]); L = np.linalg.norm(b - a); yaw = -math.degrees(math.atan2(b[2] - a[2], b[0] - a[0])); n = max(1, round((L + gap) / (w + gap))); g = (L - n * w) / max(1, n - 1)
        with s.at(tuple((a + b) / 2), (0, yaw, 0)):
            for i in range(n): x = -L / 2 + w / 2 + i * (w + g); s.b(mat, (x, y + h / 2, 0), (w / 2, h / 2, t), .035); s.b(cap or mat, (x, y + h + .04, 0), (w / 2 + .05, .06, t + .05), .02)
        return s
    def banner(s, x, y, w, h, z=.12, color='claret', trim='marigold', draw=None, pole='iron'):
        """Hanging swallow-tailed banner on a wall frame; y is the pole."""
        s.beam(pole, (x - w / 2 - .12, y, z), (x + w / 2 + .12, y, z), .03, .03, up=(0, 0, 1)); [s.puff('brass', (x + q * (w / 2 + .15), y, z), .06, jit=0) for q in (-1, 1)]
        pts = [(x - w / 2, y), (x - w / 2, y - h), (x, y - h + w * .32), (x + w / 2, y - h), (x + w / 2, y)]; s.plate(color, pts, z - .02, z + .02)
        i = .09; q = [(x - w / 2 + i, y - .06), (x - w / 2 + i, y - h + i * 2.1), (x, y - h + w * .32 + i * .9), (x + w / 2 - i, y - h + i * 2.1), (x + w / 2 - i, y - .06)]; s.band(trim, q, -.045, 0, z, z + .032, faces='fio')
        if draw:
            with s.at((x, y - h * .42, z + .032), scale=w * .34): draw(s)
    def hare(s, mat='cream', z=.05):
        """The Long Hare, as a badge about 2 units wide."""
        s.plate(mat, [(-1.0, -.62), (-.92, -.05), (-.45, .22), (.10, .16), (.36, .42), (.02, .98), (.20, 1.04), (.54, .55), (.52, 1.08), (.72, 1.05), (.80, .46), (1.05, .22), (.96, .02), (.66, -.02), (.62, -.36), (.80, -.62), (.40, -.62), (.28, -.34), (-.30, -.30), (-.24, -.50), (-.05, -.62)], 0, z, back=False)
    def rubble(s, mat, w, h, n, z=0, seed=1, avoid=(), size=(.16, .09), out=.02):
        """Scattered proud stones so a big wall never reads flat."""
        r = np.random.default_rng(seed); k = 0
        for _ in range(n * 6):
            if k >= n: break
            x, y = (r.random() - .5) * (w - .5), .15 + r.random() * (h - .4); a, b = size[0] * (.7 + .8 * r.random()), size[1] * (.8 + .5 * r.random())
            if any(abs(x - q['x']) < q['w'] / 2 + a + .22 and q['y'] - b - .2 < y < q['y'] + q['h'] + b + .28 for q in avoid): continue
            with s.shade(.88 + .2 * r.random()): s.b(mat, (x, y, z), (a, b, out + .015 * r.random()), .02, rot=(0, 0, (r.random() - .5) * 6))
            k += 1
        return s
    def chimney(s, mat, x, z, y0, y1, w=.42, d=.36, pots=2, cap='stone', taper=1.0, axis='x', pot='terra', smoke=False):
        s.b(mat, (x, (y0 + y1) / 2, z), (w, (y1 - y0) / 2, d), .03, taper=taper); w2, d2 = w * taper, d * taper
        s.b(mat, (x, y1 - .20, z), (w2 + .06, .08, d2 + .06), .02); s.b(cap or mat, (x, y1 + .02, z), (w2 + .11, .07, d2 + .11), .025)
        for i in range(pots):
            o = (i - (pots - 1) / 2) * (min(.42, 2 * (w2 if axis == 'x' else d2) / pots)); px, pz = (x + o, z) if axis == 'x' else (x, z + o); hh = .46 + .10 * (i % 2); s.lathe(pot, (px, y1 + .08, pz), [(.17, 0), (.17, .06), (.13, .10), (.115, hh - .10), (.155, hh - .07), (.155, hh), (.10, hh), (.09, hh - .12)], 10); s.disc('dark', (px, y1 + hh - .03, pz), .10, 0, .001, 10, rot=(-90, 0, 0))
        return s
    # ---------- roofs ----------
    def tiles(s, mat, TL, TR, BL, BR, rows=9, tile=.5, th=.055, jit=.03, sag=0, base=.10, under=None, tones=.16, seg=5):
        """One planar roof face laid in overlapping courses. Corners as seen from outside. sag bows it like an old roof."""
        TL, TR, BL, BR = (V(*p) for p in (TL, TR, BL, BR)); n = norm(np.cross(BL - TL, TR - TL) if np.linalg.norm(TR - TL) > 1e-6 else np.cross(BL - TL, BR - TL)); LL = np.linalg.norm((BL + BR) / 2 - (TL + TR) / 2)
        def P(u, t, lift=0): q = (TL + (TR - TL) * u) * (1 - t) + (BL + (BR - BL) * u) * t; return q + n * lift - V(0, sag * 4 * u * (1 - u) * (1 - .92 * t), 0)
        for i in range(rows):
            t0, t1 = max(0, i / rows - (jit + .03) / LL), (i + 1) / rows; wd = np.linalg.norm((TR - TL) * (1 - t1) + (BR - BL) * t1); m = max(1, round(wd / tile)); us = [k / m for k in range(m + 1)] if i % 2 else [0] + [(k + .5) / m for k in range(m)] + [1]
            for u0, u1 in zip(us[:-1], us[1:]):
                tb = min(1.03, t1 + s.r(-jit, jit) / LL); a, b_, c, d = P(u0, t0, .012), P(u0, tb, th), P(u1, tb, th), P(u1, t0, .012)
                with s.shade(1 - tones * s.r() ** 2.2 + .03): s.mesh(mat, [a, b_, c, d, P(u0, tb, -.01), P(u1, tb, -.01)], [(0, 1, 2, 3), (1, 4, 5, 2)])
        if base:
            for i in range(seg):
                u0, u1 = i / seg, (i + 1) / seg; a, b_, c, d = P(u0, 0, -base), P(u0, 1, -base), P(u1, 1, -base), P(u1, 0, -base); A, B, C_, D_ = P(u0, 0, 0), P(u0, 1, .01), P(u1, 1, .01), P(u1, 0, 0); s.mesh(under or mat, [a, b_, c, d, A, B, C_, D_], [(3, 2, 1, 0), (5, 1, 2, 6)] + ([(4, 0, 1, 5)] if i == 0 else []) + ([(7, 6, 2, 3)] if i == seg - 1 else []))
        return s
    def pitched(s, mat, w, d, h, over=.4, side=.3, rows=9, tile=.5, sag=0, c=(0, 0, 0), yaw=0, ridge='terra', ends=None, barge='cream', kick=0, faces=(1, -1), under=None, bargew=.12, **kw):
        """Gabled roof, ridge along x, wall tops at y=0 z=±d/2, apex h. Bargeboards and ridge tiles included."""
        with s.at(c, (0, yaw, 0)):
            X, D = w / 2 + side, d / 2 + over; drop = h * over / (d / 2)
            for q in faces: s.tiles(mat, (-q * X, h, 0), (q * X, h, 0), (-q * X, -drop, q * D), (q * X, -drop, q * D), rows=rows, tile=tile, sag=sag, under=under, **kw)
            if ridge: s.ridge(ridge, (-X - .02, h + .03, 0), (X + .02, h + .03, 0), sag=sag)
            if barge:
                L = math.hypot(h + drop, D); a = math.degrees(math.atan2(h + drop, D))
                for q in (-1, 1):
                    for f in faces: s.beam(barge, (q * (X + .015), h - .04, f * .0), (q * (X + .015), -drop - .06, f * (D - .02)), bargew, .03, up=(1, 0, 0))
        return s
    def ridge(s, mat, a, b, r=.13, n=None, sag=0, step=.45):
        a, b = V(*a), V(*b); L = np.linalg.norm(b - a); n = n or max(2, round(L / step)); d = norm(b - a); sd = norm(np.cross(V(0, 1, 0), d)); up = np.cross(d, sd); A = np.radians([-20, 35, 90, 145, 200])
        for i in range(n):
            u0, u1 = i / n, (i + 1) / n; p, q = a + (b - a) * u0 - V(0, sag * 4 * u0 * (1 - u0), 0), a + (b - a) * (u1 + .03 / L) - V(0, sag * 4 * u1 * (1 - u1), 0); r0, r1 = r, r * 1.14; vv = [p + (sd * math.cos(t) + up * math.sin(t)) * r0 for t in A] + [q + (sd * math.cos(t) + up * math.sin(t)) * r1 for t in A]
            with s.shade(s.r(.9, 1.05)): s.mesh(mat, vv, [(k, k + 1, 6 + k, 5 + k) for k in range(4)] + [(9, 8, 7, 6, 5), (0, 1, 2, 3, 4)])
        return s
    def cone(s, mat, c, R, h, rows=7, seg=20, th=.05, flare=.25, squash=(1, 1), finial='brass', under=None):
        """Coursed conical / bell roof."""
        pr = lambda t: (R * (t + flare * (t ** 4 - t) * .35 + flare * .25 * t ** 6), h * (1 - t) ** (1 + flare * .6))
        for i in range(rows):
            (r0, y0), (r1, y1) = pr(i / rows), pr((i + 1) / rows)
            with s.shade(.95 + .08 * (i % 2)): s.lathe(mat, c, [(max(.01, r0 + .004), y0), (r1 + th * .7, y1 + th * .6), (r1 + th * .3, y1 - .02)][::-1], seg, squash=squash)
        r, y = pr(1); s.lathe(under or mat, c, [(r + .02, y - .02), (.05, y - .04)][::-1], seg, squash=squash)
        if finial: s.lathe(finial, (c[0], c[1] + h - .06, c[2]), [(.001, .62), (.03, .40), (.10, .30), (.10, .22), (.04, .16), (.09, .06), (.05, 0)][::-1], 8)
        return s
    def thatch(s, w, d, y0, h, over=.5, side=.55, th=.34, sag=.18, hip=None, brows=(), mat='thatch', cap='thatch#C08D3C', nx=17, nz=11, c=(0, 0, 0), yaw=0, spar='timber#7A5230', scallop=.62, r=.17):
        """Plump thatch: sagging ridge, rounded eaves, half-hips (hip=(run, drop)), eyebrow waves brows=[(x, side, halfwidth, rise)], scalloped ridge roll. Returns f(x,z) = underside height, for gable tops."""
        X, Z = w / 2 + side, d / 2 + over; sl = h / (d / 2)
        def base(x, z):
            x, z = np.asarray(x, float), np.asarray(z, float); a = y0 + h - sl * np.sqrt(z * z + .02)
            if hip: hr, hd = hip; b = y0 + h - hd + hd * 0 - (np.abs(x) - (X - hr)) * 1.15 + hd; q = smin(a, b, .5); a = q
            a = a - sag * (1 - (x / X) ** 2) * np.clip(1.15 - np.abs(z) / Z, 0, 1) + .05 * np.sin(x * 1.3 + z) * np.clip(1 - np.abs(z) / Z, 0, 1)
            for bx, sd, bw, rise in brows: a = a + rise * np.exp(-((x - bx) / bw) ** 4) * np.clip((z * sd / Z - .25) / .75, 0, 1) ** 1.2
            return a
        def skin(m, xs, zs, lo, hi, rr, X1, Z1f, under=True):
            XX, TT = np.meshgrid(xs, zs, indexing='ij'); ZZ = TT * Z1f(XX); e = .02; g = lambda a, b: base(a, b); Y = g(XX, ZZ); N = np.stack([-(g(XX + e, ZZ) - g(XX - e, ZZ)) / (2 * e), np.ones_like(Y), -(g(XX, ZZ + e) - g(XX, ZZ - e)) / (2 * e)], -1); N = norm(N)
            dx, dz = np.clip((X1 - np.abs(XX)) / rr, 0, 1), np.clip((1 - np.abs(TT)) * Z1f(XX) / rr, 0, 1); k = np.sqrt(1 - (1 - dx) ** 2) * np.sqrt(1 - (1 - dz) ** 2); mid, hf = (lo + hi) / 2, (hi - lo) / 2; P = np.stack([XX, Y, ZZ], -1); up, dn = P + N * (mid + hf * k)[..., None], P + N * (mid - hf * k)[..., None]; A, B = len(xs), len(zs)
            f1 = [(i * B + j, i * B + j + 1, (i + 1) * B + j + 1, (i + 1) * B + j) for i in range(A - 1) for j in range(B - 1)]; o = A * B; f2 = [(o + d_, o + c_, o + b_, o + a_) for a_, b_, c_, d_ in f1]; s.mesh(m, np.vstack([up.reshape(-1, 3), dn.reshape(-1, 3)]).tolist() if under else up.reshape(-1, 3).tolist(), f1 + (f2 if under else []), True)
        def stations(L, rr, n): e = [0, .06 * rr, .3 * rr, .75 * rr]; return np.array([-L + q for q in e] + list(np.linspace(-L + 1.3 * rr, L - 1.3 * rr, n)) + [L - q for q in e[::-1]])
        with s.at(c, (0, yaw, 0)):
            skin(mat, stations(X, r, nx), stations(Z, r, nz) / Z, 0, th, r, X, lambda x: np.full_like(x, Z))
            if cap:
                n = int(2 * X / scallop) * 4; hipx = (hip[0] * .45 if hip else 0); XC = X - .06 - hipx
                skin(cap, np.r_[-XC, -XC + .02, np.linspace(-XC + .08, XC - .08, n), XC - .02, XC], np.array([-1, -.97, -.86, -.45, 0, .45, .86, .97, 1]), th - .10, th + .085, .07, XC, lambda x: .42 + .13 * np.abs(np.sin(np.pi * x / scallop)), False)
                if spar:
                    for q in (-1, 1):
                        L = np.linspace(-XC + .1, XC - .1, n // 4 * 2 + 1); z_ = q * .27; pts = [(x, float(base(x, z_ + (.07 if i % 2 else -.07) * q)) + th + .13, z_ + (.07 if i % 2 else -.07) * q) for i, x in enumerate(L)]
                        for a, b_ in zip(pts[:-1], pts[1:]): s.beam(spar, a, b_, .014, .014, up=(0, 1, 0))
        return lambda x, z: float(base(x, z))
    def dormer(s, c, w=1.3, h=1.1, L=1.6, roof='slate_roof', wall=PLASTER, rh=.6, win=None, barge='cream', ridge='terra', yaw=0, rows=3, tile=.35, over=.16):
        """Gabled roof window. c = foot of its front wall; it runs back L into the roof."""
        with s.at(c, (0, yaw, 0)):
            s.wall(wall, w, h, [], top=lambda x: rh * (1 - abs(x) / (w / 2)), ybreaks=()); s.window(0, .12, w * .68, h - .18, depth=0, **{**dict(cols=2, rows=2, surround='cream', sill='cream'), **(win or {})})
            for q in (-1, 1): z0, z1 = (0, -L) if q > 0 else (-L, 0); s.mesh(wall, [(q * w / 2, 0, z0), (q * w / 2, 0, z1), (q * w / 2, h, z1), (q * w / 2, h, z0)], [(0, 1, 2, 3)])
            s.pitched(roof, L + .2, w, rh, over=over, side=0, rows=rows, tile=tile, c=(0, h, -L / 2 + .06), yaw=90, ridge=ridge, barge=barge, seg=1, th=.04, bargew=.07, base=.06)
        return s
    def curved(s, mat, a, b, bend=.2, w=.09, d=.05, n=4, z=0):
        """Naturally crooked timber on a wall face, a and b in (x,y)."""
        a, b = V(*a), V(*b); t = b - a; m = (a + b) / 2 + V(-t[1], t[0]) * bend; P = [(1 - u) ** 2 * a + 2 * u * (1 - u) * m + u * u * b for u in np.linspace(0, 1, n + 1)]
        N = [norm(V(-q[1], q[0])) for q in np.gradient(np.array(P), axis=0)]; vv = [(*(p - k * w), z + d) for p, k in zip(P, N)] + [(*(p + k * w), z + d) for p, k in zip(P, N)] + [(*(p - k * w), z) for p, k in zip(P, N)] + [(*(p + k * w), z) for p, k in zip(P, N)]; m = n + 1; ff = []
        for i in range(n): ff += [(i, i + 1, m + i + 1, m + i), (m + i, m + i + 1, 3 * m + i + 1, 3 * m + i), (2 * m + i, 2 * m + i + 1, i + 1, i)]
        return s.mesh(mat, vv, ff)
    # ---------- fittings ----------
    def lantern(s, x, y, z=0, out=.34, k=1.0, arm='iron'):
        """Wall lantern on an iron scroll bracket (wall frame)."""
        s.beam(arm, (x, y, z), (x, y, z + out), .018 * k, .018 * k, up=(0, 1, 0)); s.beam(arm, (x, y - .24 * k, z), (x, y, z + out * .75), .014 * k, .014 * k, up=(0, 1, 0)); s.lamp(x, y - .03, z + out, k)
    def lamp(s, x, y, z, k=1.0, frame='iron', light='glow_FFBE5C'):
        """Hanging lantern body with its top at y."""
        with s.at((x, y, z), scale=k):
            s.lathe(frame, (0, -.12, 0), [(.12, 0), (.10, .04), (.03, .11), (.02, .14)], 6, False); s.lathe(light, (0, -.36, 0), [(.055, 0), (.085, .24)], 6, False); s.lathe(frame, (0, -.40, 0), [(.03, 0), (.07, .02), (.07, .05), (.05, .05)], 6, False)
            for i in range(6): a = math.pi * 2 * i / 6; s.beam(frame, (math.sin(a) * .062, -.37, math.cos(a) * .062), (math.sin(a) * .094, -.11, math.cos(a) * .094), .008, .008, up=(math.sin(a), 0, math.cos(a)))
    def hangsign(s, x, y, draw, z=0, out=1.0, hw=.38, hh=.32, board='cream', rim='iron', arm='iron'):
        """Projecting sign: board hangs from an iron arm, seen from both sides. draw(sign, face) paints the pictogram in board units (-1..1)."""
        with s.at((x, y, z), (0, 90, 0)):  # local x runs into the wall, so the arm goes -x
            s.beam(arm, (0, 0, 0), (-out, 0, 0), .025, .025); s.beam(arm, (0, -.42, 0), (-out * .55, 0, 0), .018, .018); s.puff('brass', (-out, .0, 0), .05, jit=0); cx = -out + hw * .95
            for q in (-.6, .6): s.beam(arm, (cx + q * hw, 0, 0), (cx + q * hw, -.10, 0), .010, .010)
            pts = [(-hw, -hh * .55), (-hw * .55, -hh), (hw * .55, -hh), (hw, -hh * .55), (hw, hh), (-hw, hh)]; s.plate(rim, [(cx + px * 1.1, -.10 - hh + py * 1.1) for px, py in pts], -.03, .03); s.plate(board, [(cx + px, -.10 - hh + py) for px, py in pts], -.042, .042)
            for f in (0, 180):
                with s.at((cx, -.10 - hh, 0), (0, f, 0)):
                    with s.at((0, 0, .042), scale=min(hw, hh)): draw(s)
    def awning(s, x, y, w, out=1.1, drop=.45, mats=('claret', 'cream'), n=8, scallop=.16, z=0, frame='iron'):
        """Striped canvas awning with a scalloped valance."""
        for i in range(n):
            x0, x1 = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n; m = mats[i % 2]; pr = [(y, z + .02), (y - drop * .30, z + out * .42), (y - drop, z + out)]
            for (ya, za), (yb, zb) in zip(pr[:-1], pr[1:]): s.mesh(m, [(x0, ya, za), (x0, yb, zb), (x1, yb, zb), (x1, ya, za), (x0, ya - .03, za), (x0, yb - .03, zb), (x1, yb - .03, zb), (x1, ya - .03, za)], [(0, 1, 2, 3), (7, 6, 5, 4)] + ([(0, 4, 5, 1)] if i == 0 else []) + ([(3, 2, 6, 7)] if i == n - 1 else []))
            c = [(x0, y - drop)] + [((x0 + x1) / 2 - (x1 - x0) / 2 * math.cos(t), y - drop - .10 - scallop * math.sin(t)) for t in np.linspace(0, math.pi, 6)] + [(x1, y - drop)]; s.mesh(m, [(a, b_, z + out) for a, b_ in c] + [(a, b_, z + out - .025) for a, b_ in c], [tuple(range(len(c))), tuple(range(len(c), 2 * len(c)))[::-1]])
        for q in (-1, 1): s.beam(frame, (x + q * (w / 2 - .03), y - drop - .02, z + out - .05), (x + q * (w / 2 - .03), y - drop - .35, z), .018, .018, up=(1, 0, 0))
    def sack(s, c, k=1.0, mat='plain_E5D3AE', tie='rope'):
        """Tied flour sack standing on c."""
        s.lathe(mat, c, [(r * k, y * k) for r, y in [(.02, 0), (.24, .02), (.31, .16), (.31, .36), (.22, .55), (.07, .65), (.07, .69), (.17, .82), (.02, .76)]], 10, squash=(1, .82)); s.lathe(tie, (c[0], c[1] + .64 * k, c[2]), [(.075 * k, 0), (.095 * k, .02 * k), (.075 * k, .05 * k)], 8)
    def bale(s, c, half=(.5, .27, .32), rot=0, mat='hay#E3BE62'):
        with s.at(c, (0, rot, 0)):
            s.b(mat, (0, half[1], 0), half, .05)
            for q in (-.45, .45): s.b('rope', (q * half[0], half[1], 0), (.02, half[1] + .008, half[2] + .008), .02)
    def barrel(s, x, z, y=0, r=.30, h=.75, wood='timber#9A6B43', hoop='iron', lid=True):
        s.lathe(wood, (x, y, z), [(r * .80, 0), (r * .97, h * .28), (r, h * .5), (r * .97, h * .72), (r * .80, h)], 12); s.disc(wood, (x, y + h - (.02 if lid else .08), z), r * .81, 0, .012, 12, (-90, 0, 0))
        for k in (.16, .84): s.lathe(hoop, (x, y + h * k - .035, z), [(r * .905 + .012, 0), (r * .905 + .02, .07)], 12)
        if not lid: s.lathe(wood, (x, y + h, z), [(r * .80, 0), (r * .72, 0), (r * .72, -.09)], 12)
    def crate(s, x, z, y=0, hw=.36, hd=.26, hh=.17, goods=None, rot=0, wood='timber#B98A58', n=9):
        with s.at((x, y, z), (0, rot, 0)):
            s.bar('soil', (0, hh, 0), (hw - .03, hh - .06, hd - .03), back=True)
            for q in (-1, 1):
                for j in (0, 1): s.bar(wood, (0, hh * (.45 + 1.05 * j), q * hd), (hw, hh * .42, .016), back=True); s.bar(wood, (q * hw, hh * (.45 + 1.05 * j), 0), (.016, hh * .42, hd), back=True)
                for r_ in (-1, 1): s.bar(wood, (q * (hw - .01), hh, r_ * (hd + .012)), (.035, hh, .016), back=True)
            if goods:
                for i in range(n): s.puff(goods[i % len(goods)], ((i % 3 - 1) * hw * .58 + s.r(-.03, .03), hh * 2 - .02 + s.r(0, .05), (i // 3 % 3 - 1) * hd * .55), hw * .27, jit=.04)
    def pot(s, x, z, y=0, k=1.0, bloom=None, pot='terra', leaf='leaf'):
        with s.at((x, y, z), scale=k):
            s.lathe(pot, (0, 0, 0), [(.15, 0), (.21, .28), (.25, .28), (.25, .36), (.20, .36), (.19, .32)], 12); s.disc('soil', (0, .32, 0), .2, 0, .005, 10, (-90, 0, 0)); s.bush((0, .36, 0), (.26, .27, .26), leaf, 14, bloom, 7, seed=int(x * 7 + z * 3) % 9, size=.36)
    def climber(s, pts, r=.16, leaf=('leaf', 'leafdk'), bloom=None, seed=3, z=.06, dens=1.0, stem='timber#6B4A30'):
        """Climbing plant on a wall frame along a path of (x,y)."""
        P = catmull([(x, y, 0) for x, y in pts], 24); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = int(L[-1] / (r * 1.1) * dens); rg = np.random.default_rng(seed); s.tube(stem, [(x, y, z * .6) for x, y in pts], [.035, .015], 8, 5)
        Q, N = [], []
        for i in range(n):
            q = L[-1] * (i + .5) / n; x, y = np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1]); k = r * (.8 + .5 * rg.random()) * (1.15 - .35 * q / L[-1]); s.lump(leaf[0], (x, y, z), (k * .9, k * .9, k * .5), .35)
            for j in range(3): a = rg.random() * 6.28; e = V(math.cos(a), math.sin(a), 0); Q.append(V(x, y, z + .06) + e * k * .75 + V(0, 0, k * .45 * rg.random())); N.append(norm(e * .7 + V(0, .15, 1)))
            if bloom and i % 2 == 0: a = rg.random() * 6.28; s.puff(bloom, (x + math.cos(a) * k * .7, y + math.sin(a) * k * .7, z + k * .62), .075, jit=.05)
        s.leaves(leaf[0], Q, N, r * 2.3, 'round', seed)
    def leaves(s, mat, C_, N, size, cell='round', seed=1, shade=None):
        """Leaf cards (see gfx/foliage.js for the atlas) facing roughly N, shaded with N as soft normals."""
        rg = np.random.default_rng(seed); mat = LEAFY.get(mat, mat); u0, v0 = CELLS[cell]; R = s.stack[-1][0]; k = lambda a: .012 + a * .976
        for c, n0 in zip(C_, N):
            n0 = norm(n0); n = norm(n0 + rg.normal(size=3) * .34); u = norm(np.cross(rg.normal(size=3), n)); w = np.cross(n, u); z = size * (.8 + .4 * rg.random()) / 2; o = 2 * int(rg.integers(0, 2) + max(0, -n0[1]) * 3); c = V(*c)
            s.mesh(mat, [c - u * z - w * z, c + u * z - w * z, c + u * z + w * z, c - u * z + w * z], [(0, 1, 2, 3)], ('n', np.tile(R @ n0, (4, 1))), [(u0 + k(a), v0 + k(b) + o) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))])
        return s
    def lump(s, mat, c, r, tone=.3):
        """Solid shape inside leaf cards, same material."""
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); bm.verts.ensure_lookup_table(); bm.verts.index_update(); vv = [tuple(V(*v.co) * V(*r) + V(*c)) for v in bm.verts]; ff = [tuple(v.index for v in f.verts) for f in bm.faces]; uv = [(3.5, 1.04 + .92 * min(1, max(0, tone * (.7 + .6 * v.co.y)))) for v in bm.verts]; bm.free(); return s.mesh(LEAFY.get(mat, mat), vv, ff, True, uv)
    def bush(s, c, r, mat='leaf', n=26, bloom=None, blooms=8, seed=1, cell='round', size=None):
        """Leafy bush sitting on y=c.y."""
        r = V(*([r] * 3 if np.isscalar(r) else r)); i = np.arange(n) + .5; f = np.arccos(1 - 1.35 * i / n); t = math.pi * (1 + 5 ** .5) * i + seed; d = np.c_[np.cos(t) * np.sin(f), np.cos(f), np.sin(t) * np.sin(f)]; c = V(*c) + V(0, r[1] * .55, 0); s.lump(mat, c, r * .86, .3); s.leaves(mat, c + d * r * .95, d / r * r.min() + V(0, .15, 0), size or r.mean() * 1.05, cell, seed)
        for q in range(blooms if bloom else 0): a = q * 2.4 + seed; e = V(math.cos(a) * .8, .25 + .6 * ((q * .618) % 1), math.sin(a) * .8); s.puff(bloom, tuple(c + norm(e) * r * 1.08), .045 + r.mean() * .07, jit=.05)
        return s
    def finial(s, mat, c, k=1.0): return s.lathe(mat, c, [(r * k, y * k) for r, y in [(.05, 0), (.10, .07), (.04, .16), (.12, .30), (.12, .38), (.04, .50), (.001, .78)]], 8)
    def vane(s, c, k=1.0, shape='arrow', mat='iron', gold='brass'):
        """Weathervane, arrow along x."""
        with s.at(c, scale=k):
            s.cyl(mat, (0, 0, 0), (0, 1.3, 0), .035, .02, 6); s.puff(gold, (0, .35, 0), .09, jit=0)
            for a in (0, 90): s.beam(mat, V(-.38, .62, 0) @ rotm(0, a, 0).T, V(.38, .62, 0) @ rotm(0, a, 0).T, .016, .016, up=(0, 1, 0))
            for a in range(4): s.puff(gold, V(.40, .62, 0) @ rotm(0, 90 * a, 0).T, .04, jit=0)
            s.beam(gold, (-.55, 1.16, 0), (.5, 1.16, 0), .018, .018, up=(0, 1, 0)); s.plate(gold, [(.42, 1.02), (.72, 1.16), (.42, 1.30)], -.012, .012); s.plate(gold, [(-.72, 1.02), (-.46, 1.10), (-.46, 1.22), (-.72, 1.30), (-.62, 1.16)], -.012, .012)
            if shape == 'hare': s.plate(mat, [(-.34, 1.18), (-.30, 1.40), (-.12, 1.50), (.10, 1.46), (.20, 1.60), (.10, 1.84), (.17, 1.86), (.27, 1.66), (.26, 1.88), (.33, 1.87), (.36, 1.62), (.46, 1.52), (.42, 1.44), (.30, 1.42), (.30, 1.26), (.36, 1.18), (.18, 1.18), (.14, 1.30), (-.12, 1.30), (-.10, 1.18)], -.015, .015)
            if shape == 'fish': s.plate(mat, [(-.42, 1.50), (-.62, 1.72), (-.60, 1.30), (-.42, 1.46), (-.1, 1.27), (.25, 1.30), (.48, 1.50), (.25, 1.70), (-.1, 1.73)], -.02, .02)
    # ---------- output ----------
    def cull(s, ground=True):
        """Drop flat faces nobody can see: those with no line to open air, or facing down underground."""
        allV, allF, o = [], [], 0
        for L in s.geo.values():
            for g in L: allV += g[0].tolist(); allF += [tuple(i + o for i in f) for f in g[1]]; o += len(g[0])
        bvh = BVHTree.FromPolygons(allV, allF); m = 44; u = (np.arange(m) + .5) / m; ph = np.arange(m) * 2.399963; hemi = np.c_[np.sqrt(u) * np.cos(ph), np.sqrt(u) * np.sin(ph), np.sqrt(1 - u)]; gone = 0
        def buried(p, n, t, b):  # hidden means no ray reaches open air
            q = Vector(p + n * .004)
            for d in (hemi @ np.array([t, b, n])).tolist():
                if bvh.ray_cast(q, d, 90)[0] is None: return False
            return True
        for key, L in s.geo.items():
            if key[0] != 'static' or key[1].startswith(('leafcard', 'glow')): continue
            for k, g in enumerate(L):
                P, faces, smooth = g[:3]
                if smooth: continue
                keep = []
                for f in faces:
                    q = P[list(f)]; n = np.zeros(3)
                    for i in range(1, len(f) - 1): n = n + np.cross(q[i] - q[0], q[i + 1] - q[0])
                    if np.linalg.norm(n) < 1e-9: continue
                    big = np.linalg.norm(n) > .8; n = norm(n); c = q.mean(0)
                    if ground and n[1] < -.7 and q[:, 1].max() < .03: continue
                    if big: keep.append(f); continue
                    t = norm(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); b = np.cross(n, t)
                    pts = [c] + [p + (c - p) * .03 for p in q]
                    for p0, p1 in zip(q, np.roll(q, -1, 0)):
                        for i in range(min(40, 3 + int(np.linalg.norm(np.cross(p0 - c, p1 - c)) / 2 / .03))): u, w = (.5 + .7548777 * i) % 1, (.5 + .5698403 * i) % 1; u, w = (1 - u, 1 - w) if u + w > 1 else (u, w); pts.append(c + (p0 - c) * u * .98 + (p1 - c) * w * .98)
                    if all(buried(p, n, t, b) for p in pts): continue
                    keep.append(f)
                gone += len(faces) - len(keep); L[k] = (P, keep) + tuple(g[2:])
        return gone
    def save(s, ao=1.0, ground=True, dist=1.5, rays=14, ink=(.47, .43, .64), cull=True):
        gone = s.cull(ground) if cull else 0; brk = {}
        for (nm, m), L in s.geo.items(): k = nm + ':' + m.split('#')[0].split('_')[0]; brk[k] = brk.get(k, 0) + sum(len(f) - 2 for g in L for f in g[1])
        if os.environ.get('BREAK'): print('[propkit]', s.name, 'culled', gone, sorted(brk.items(), key=lambda q: -q[1])[:12])
        root = bpy.data.objects.new(s.name, None); bpy.context.scene.collection.objects.link(root); G2B = lambda P: np.c_[P[:, 0], -P[:, 2], P[:, 1]]; allV, allF, o = [], [], 0
        for L in s.geo.values():
            for g in L: allV += g[0].tolist(); allF += [tuple(i + o for i in f) for f in g[1]]; o += len(g[0])
        if ground: allV += [(-200, 0, -200), (-200, 0, 200), (200, 0, 200), (200, 0, -200)]; allF.append((o, o + 1, o + 2, o + 3))
        bvh = BVHTree.FromPolygons(allV, allF) if ao else None; rg = np.random.default_rng(5); u = (np.arange(rays) + .5) / rays; ph = np.arange(rays) * 2.399963; dirs = np.c_[np.sqrt(u) * np.cos(ph), np.sqrt(u) * np.sin(ph), np.sqrt(1 - u)]; memo = {}
        def occ(p, n):
            k = (round(p[0], 2), round(p[1], 2), round(p[2], 2), round(n[0], 1), round(n[1], 1), round(n[2], 1))
            if k in memo: return memo[k]
            t = norm(np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))); b = np.cross(n, t); D_ = dirs @ np.array([t, b, n]); q = Vector(p + n * .015); a = 0
            for d in D_.tolist():
                h = bvh.ray_cast(q, d, dist)[3]
                if h is not None: a += (1 - h / dist) ** .8
            memo[k] = v = a / rays; return v
        T = 0; used = set(); ink = V(*ink); top = {}  # every tint of a texture shares one material: name carries the brightest, vertex colours the rest
        def split(m):
            if m.startswith('plain_'): return 'plain', hexlin(m[6:12])
            if m.startswith(('glow', 'leafcard')) or '#' not in m: return m, None
            k, h = m.split('#'); return k, hexlin(h)
        for (_, m), L in s.geo.items():
            k, h = split(m)
            if h is not None and k != 'plain': top[k] = np.maximum(top.get(k, 0), h * np.max([g[4] if len(g) > 4 else V(1, 1, 1) for g in L], 0))
        top = {k: tohex(np.minimum(1, v)) for k, v in top.items()}
        def fold(m): k, h = split(m); return m if h is None else 'plain_FFFFFF' if k == 'plain' else f'{k}#{top[k]}'
        for nm in dict.fromkeys(k[0] for k in s.geo):
            raw = [k[1] for k in s.geo if k[0] == nm]; mats = list(dict.fromkeys(fold(m) for m in raw)); used |= set(mats); VV, FF, FM, FS, UV, CO, NN, base, anyN = [], [], [], [], [], [], [], 0, False
            for rm in raw:
                k, h = split(rm); tint = V(1, 1, 1) if h is None else h if k == 'plain' else h / np.maximum(hexlin(top[k]), 1e-3); mi = mats.index(fold(rm)); lit = rm.startswith(('glow', 'leafcard'))
                for g in s.geo[(nm, rm)]:
                    P, faces, smooth, uv = g[:4]; cus = smooth[1] if isinstance(smooth, tuple) else None; anyN |= cus is not None; tone = (g[4] if len(g) > 4 else V(1, 1, 1)) * tint; VV.append(G2B(P - s.piv[nm])); vn = None
                    if smooth and cus is None and not lit:
                        vn = np.zeros_like(P)
                        for f in faces: q = P[list(f)]; fn = np.cross(q[1] - q[0], q[-1] - q[0]); vn[list(f)] += fn
                        vn = norm(vn)
                    for f in faces:
                        q = P[list(f)]; n = np.zeros(3)
                        for i in range(1, len(f) - 1): n = n + np.cross(q[i] - q[0], q[i + 1] - q[0])
                        n = norm(n); a = np.abs(n).argmax(); FF.append(tuple(i + base for i in f)); FM.append(mi); FS.append(bool(smooth)); ct = q.mean(0); NN += [None if cus is None else tuple(G2B(cus[[i]])[0]) for i in f]
                        UV += [uv[i] for i in f] if uv else [((-p[2], p[1]) if a == 0 and n[0] > 0 else (p[2], p[1]) if a == 0 else (p[0], -p[2]) if a == 1 else (p[0] if n[2] > 0 else -p[0], p[1])) for p in q]
                        for i, p in zip(f, q): k = 0 if lit or not ao else occ(p + (ct - p) * .06, vn[i] if vn is not None else n) * ao; k = min(1, k * 1.25); c = tone * (1 - k + ink * k); CO += [c[0], c[1], c[2], 1]
                    base += len(P)
            if not FF: continue
            VV = np.vstack(VV); live = np.zeros(len(VV), bool); live[[i for f in FF for i in f]] = True; mp = np.cumsum(live) - 1; VV = VV[live]; FF = [tuple(int(mp[i]) for i in f) for f in FF]
            me = bpy.data.meshes.new(nm); me.from_pydata(VV.tolist(), [], FF)
            for mt in mats: me.materials.append(bpy.data.materials.get(mt) or bpy.data.materials.new(mt))
            me.polygons.foreach_set('material_index', FM); me.polygons.foreach_set('use_smooth', FS); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(UV, float).reshape(-1)); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'CORNER'); ca.data.foreach_set('color', np.array(CO, float)); me.color_attributes.active_color = ca
            if anyN: me.update(); cn = [tuple(c.vector) for c in me.corner_normals]; me.normals_split_custom_set([n or c for n, c in zip(NN, cn)])
            ob = bpy.data.objects.new(nm if nm != 'static' else s.name + '_static', me); bpy.context.scene.collection.objects.link(ob); ob.parent = root; ob.location = G2B(s.piv[nm][None])[0]; T += sum(len(f) - 2 for f in FF)
        out = os.path.join(ROOT, 'public', 'models', s.group, s.name + '.glb'); os.makedirs(os.path.dirname(out), exist_ok=True); A = np.array(allV[:o]); lo, hi = A.min(0), A.max(0)
        bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_animations=False, export_materials='EXPORT', export_image_format='NONE', export_apply=False, export_vertex_color='ACTIVE')
        print(f'[propkit] {s.name}: {T} tris, {len(used)} mats {sorted(used)}, x {lo[0]:.1f}..{hi[0]:.1f} y {lo[1]:.1f}..{hi[1]:.1f} z {lo[2]:.1f}..{hi[2]:.1f}, {os.path.getsize(out) // 1024} KB')
