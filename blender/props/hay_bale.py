import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Round bale on its side, 1.3 m: straw laid in streaks, rolled ends, two net bands, loose stalks round the skirt.
p = Prop('hay_bale'); R, W_, seg = .65, .62, 18; rng = np.random.default_rng(4); h0, h1, h2 = hexlin('#E4BD58'), hexlin('#F6DE8E'), hexlin('#C8993F'); C = V(0, R * .97, 0)
prof = [(-W_ + .0, .90), (-W_ + .06, .985), (-W_ * .62, 1.0), (-W_ * .2, 1.012), (W_ * .2, 1.012), (W_ * .62, 1.0), (W_ - .06, .985), (W_, .90)]; P, N, T = [], [], []; tone = rng.random((len(prof), seg))
for i, (x, k) in enumerate(prof):
    for j in range(seg):
        a = TAU * j / seg; k2 = k * (1 + (.012 * math.sin(j * 2.3 + i) if 0 < i < 7 else 0)); P.append(C + V(x, math.cos(a) * R * k2, math.sin(a) * R * k2)); N.append(norm(V([-1.2, -.5, 0, 0, 0, 0, .5, 1.2][i], math.cos(a), math.sin(a)))); t = tone[i, j] * .55 + tone[0, j] * .45; T.append(h0 + (h1 - h0) * max(0, t - .45) * 1.7 + (h2 - h0) * max(0, .5 - t) * 1.5)
put(p, 'plain_FFFFFF', P, [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(len(prof) - 1) for j in range(seg)], N, tint=T)
for s in (1, -1):
    ringpts = [C + V(s * (W_ + d), math.cos(TAU * j / seg) * R * k, math.sin(TAU * j / seg) * R * k) for k, d in ((.90, 0), (.55, .014), (.18, .020)) for j in range(seg)]; TT = [h0 + (h1 - h0) * rng.random() * .5 for _ in ringpts]
    put(p, 'plain_FFFFFF', ringpts, [((i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j))[::s] for i in range(2) for j in range(seg)] + [tuple(range(2 * seg, 3 * seg))[::s]], [(s, 0, 0)] * len(ringpts), tint=TT)
    spiral(p, STRAW_D, (s * (W_ + .010), C[1], 0), R * .88, .046, 3.2, (0, 90 * s, 0), n=34, thick=.016)
with p.at(tuple(C), (0, 0, 90)):
    for y in (-.24, .24): lathe(p, STRAW_D, (0, y, 0), [(R * 1.0, -.022), (R * 1.032, -.012), (R * 1.032, .012), (R * 1.0, .022)], seg)
for i in range(7): s = 1 if i % 2 else -1; tuft(p, 'E2B650', ((rng.random() - .5) * 1.2, -.05, s * (.34 + .1 * rng.random())), .30 + .12 * rng.random(), 2, i, .10)
p.save(dist=.35)
