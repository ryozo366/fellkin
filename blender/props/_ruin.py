"""Cairnwatch Abbey: free-standing broken masonry, Gothic openings and tracery, ivy."""
from _arch import *
S, Q, D_, MOSS = 'stone#C8BDA6', 'stone#DFD4BC', 'stone#A99E8B', 'plain_7D9F47'
class Ruin(Build):
    def rwall(s, w, t, H, holes=(), c=(0, 0, 0), yaw=0, mat=S, step=.62, course=.42, moss=.3, caps=.55, seed=1, y0=0, ends=(1, 1)):
        """Two-faced wall centred on z=0, thickness t, broken top following H(x). holes as in Build.wall, open right through."""
        rg = np.random.default_rng(seed); xs = [-w / 2, w / 2]
        for q in holes: xs += [q['x'] - q['w'] / 2, q['x'] + q['w'] / 2]
        xs = breaks(xs, step); cols = []
        for a, b in zip(xs[:-1], xs[1:]):
            m = (a + b) / 2; hh = max(.3, round((H(m) + (rg.random() - .5) * course * .9) / course) * course); ov = [q for q in holes if abs(m - q['x']) < q['w'] / 2]
            for q in ov: hh = max(hh, q['y'] + q['h'] + .35) if not q.get('open') else hh
            cols.append((a, b, hh, ov))
        with s.at(c, (0, yaw, 0)):
            for f in (0, 180):
                with s.at((0, 0, 0), (0, f, 0)):
                    k = 1 if f == 0 else -1
                    for a, b, hh, ov in cols:
                        x0, x1 = (a, b) if k > 0 else (-b, -a); lo = y0; spans = []
                        for q in ov: spans.append((lo, q['y'])); lo = q['y'] + q['h']
                        spans.append((lo, hh))
                        for y_a, y_b in spans:
                            if y_b - y_a < 1e-3: continue
                            yy = breaks([y_a, y_b], 1.5)
                            for u, v in zip(yy[:-1], yy[1:]): s.quad(mat, (x0, u, t / 2), (x1, u, t / 2), (x1, v, t / 2), (x0, v, t / 2))
                    for q in holes:
                        o = outline(k * q['x'], q['y'], q['w'], q['h'], q.get('kind', 'point'), q.get('rise')); T_ = q['y'] + q['h']; c_ = o[1:-1]; m = len(c_) // 2
                        for pts, cor in ((c_[:m + 1], (k * q['x'] - q['w'] / 2, T_)), (c_[m:], (k * q['x'] + q['w'] / 2, T_))): s.mesh(mat, [(*cor, t / 2)] + [(x, y, t / 2) for x, y in pts], [(0, i, i + 1) for i in range(1, len(pts))])
            for q in holes:
                o = outline(q['x'], q['y'], q['w'], q['h'], q.get('kind', 'point'), q.get('rise')); o = o + [o[0]] if q['y'] > .01 else o; vv, ff = [], []
                for (xa, ya), (xb, yb) in zip(o[:-1], o[1:]): n = len(vv); vv += [(xa, ya, -t / 2), (xb, yb, -t / 2), (xb, yb, t / 2), (xa, ya, t / 2)]; ff.append((n, n + 1, n + 2, n + 3))
                s.mesh(D_, vv, ff)
            prev = y0
            for i, (a, b, hh, ov) in enumerate(cols):
                top = MOSS if rg.random() < moss else mat; s.quad(top, (a, hh, t / 2), (b, hh, t / 2), (b, hh, -t / 2), (a, hh, -t / 2))
                if i == 0: lo = y0 if ends[0] else hh
                else: lo = prev
                if hh > lo: s.quad(mat, (a, lo, -t / 2), (a, lo, t / 2), (a, hh, t / 2), (a, hh, -t / 2))
                elif hh < lo: s.quad(mat, (a, hh, t / 2), (a, hh, -t / 2), (a, lo, -t / 2), (a, lo, t / 2))
                prev = hh
                if rg.random() < caps:
                    r = .8 + .4 * rg.random(); hx = min((b - a) / 2 + .05, .42 * r)
                    with s.shade(.92 + .16 * rg.random()): s.b(mat, ((a + b) / 2, hh + .11 * r - .04, (rg.random() - .5) * t * .3), (hx, .15 * r, t / 2 * (.8 + .3 * rg.random())), .05, rot=((rg.random() - .5) * 7, (rg.random() - .5) * 16, (rg.random() - .5) * 9))
            if ends[1]: a, b, hh, ov = cols[-1]; s.quad(mat, (b, y0, t / 2), (b, y0, -t / 2), (b, hh, -t / 2), (b, hh, t / 2))
        return s
    def lancet(s, x, y, w, h, t, tracery=2, z=0, rise=None, broken=0, mat=Q, hood=True, kind='point'):
        """Dressed Gothic opening seen from both sides: moulded reveal, hood, and bar tracery (0 none, 1 mullion, 2 two lights and a roundel)."""
        o = outline(x, y, w, h, kind, rise, 14)
        for f in (0, 180):
            with s.at((0, 0, 0), (0, f, 0)):
                X = x if f == 0 else -x; oo = outline(X, y, w, h, kind, rise, 14); s.band(mat, oo, -.02, .22, t / 2 - .05, t / 2 + .06, faces='fo', caps=True); s.band(mat, oo, -.12, .02, t / 2 - .32, t / 2 - .12, faces='foi') if t > .7 else None
                if hood: s.band(mat, oo[1:-1], .22, .36, t / 2, t / 2 + .15, faces='foi', caps=True)
        r = rise_of(w, kind, rise); sp = y + h - r; d = .10
        def bar2(a, b, k=.06): s.beam(mat, (*a, z), (*b, z), k, d)
        if tracery:
            s.beam(mat, (x, y, z), (x, sp + (0 if tracery > 1 else r * .92), z), .07, d); hw = w / 2
            if tracery > 1:
                lw = hw - .0; lr = r * .62
                for q in (-1, 1):
                    if broken and q == broken: continue
                    pts = [(x + q * hw / 2 + a, sp - lr * .25 + b) for a, b in curve(lw, lr, 'point', 10)]; s.band(mat, pts, -.10, .0, z - d, z + d, faces='foib')
                    if broken != 0 and q == broken: continue
                if not broken:
                    R_ = w * .20; cy = sp + r * .60; ring = [(x + R_ * math.sin(a), cy + R_ * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 14, endpoint=False)]; s.band(mat, ring, -.09, .02, z - d, z + d, closed=True, faces='foib')
                    for i in range(4): a = math.radians(45 + 90 * i); s.beam(mat, (x + math.sin(a) * R_ * .98, cy + math.cos(a) * R_ * .98, z), (x + math.sin(a) * R_ * .42, cy + math.cos(a) * R_ * .42, z), .055, d * .8)
        return s
    def buttress(s, x, z, h, w=.55, d=1.1, yaw=0, mat=S, cap=Q):
        """Stepped buttress leaning on a wall face at z, running out +z in its own frame."""
        with s.at((x, 0, z), (0, yaw, 0)):
            y, dd = 0, d
            for f in (.42, .34, .24):
                hh = h * f; s.b(mat, (0, y + hh / 2, dd / 2 - .05), (w, hh / 2, dd / 2 + .05), .04); nd = dd * .62; y += hh; s.mesh(cap, [(-w - .05, y - .04, dd + .10), (w + .05, y - .04, dd + .10), (w + .05, y + .42 * (dd - nd) + .22, nd - .10), (-w - .05, y + .42 * (dd - nd) + .22, nd - .10), (-w - .05, y - .10, dd + .08), (w + .05, y - .10, dd + .08), (-w - .05, y - .1, 0), (w + .05, y - .1, 0), (-w - .05, y + .42 * (dd - nd) + .22, 0), (w + .05, y + .42 * (dd - nd) + .22, 0)], [(0, 1, 2, 3), (4, 5, 1, 0), (6, 4, 0, 3, 8), (5, 7, 9, 2, 1), (3, 2, 9, 8), (6, 7, 5, 4)]); dd = nd
        return s
    def stones(s, pts, seed=1, mat=S, k=.4):
        """Tumbled blocks half sunk in the turf."""
        rg = np.random.default_rng(seed)
        for x, z in pts:
            r = k * (.6 + .9 * rg.random()); h = np.array([r, r * (.55 + .3 * rg.random()), r * (.7 + .4 * rg.random())])
            with s.shade(.88 + .18 * rg.random()): s.b(mat if rg.random() > .3 else Q, (x, h[1] * .55, z), h, .06, rot=(rg.random() * 24 - 12, rg.random() * 180, rg.random() * 24 - 12))
            if rg.random() < .6: k_ = 6; a_ = rg.random(k_) * 6.28; d_ = rg.random(k_) ** .5 * r * .72; s.leaves('leafcard#7FA646', [(x + math.cos(a) * d, h[1] * 1.56 + .02, z + math.sin(a) * d) for a, d in zip(a_, d_)], [V(math.cos(a) * .3, 1, math.sin(a) * .3) for a in a_], r * 1.0, 'small', int(r * 99))
        return s
    def ivy(s, path, z, r=.34, seed=1, dens=1.0): return s.climber(path, r, bloom=None, seed=seed, z=z, dens=dens)
    def turf(s, pts, r=.42, seed=2):
        for i, (x, z) in enumerate(pts): s.bush((x, 0, z), (r * (1 + .4 * ((i * .618) % 1)), r * .7, r), n=16, seed=seed + i, bloom='white' if i % 3 == 0 else None, blooms=5)
        return s
