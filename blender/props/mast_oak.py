import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# The Mast Oak: 55 m of ancient oak. Trunk 9 m across on eight buttress roots, hollows you could sleep in, storeyed crown, mistletoe globes that glow softly.
p = Prop('mast_oak'); rng = np.random.default_rng(21); G = lambda a, r, y: (math.sin(a) * r, y, math.cos(a) * r)
S = [limb((0, -2, 0), (.4, 9, 0), 4.7, 3.9), limb((.4, 9, 0), (-.2, 19, .3), 3.9, 3.5), limb((-.2, 19, .3), (.6, 30, 0), 3.2, 1.9), limb((.6, 30, 0), (0, 42, 0), 1.9, .8)]
for i in range(8):
    a = TAU * i / 8 + .39 + (rng.random() - .5) * .3; L = 8.4 + 2.6 * rng.random(); b = a + (rng.random() - .5) * .5; S += [limb(G(a, 2.6, 8.0), G(a, 4.9, 2.6), 1.5, 1.55), limb(G(a, 4.9, 2.6), G(b, L * .72, .5), 1.5, 1.05), limb(G(b, L * .72, .5), G(b + .12, L * 1.12, -.75), 1.05, .55)]
B = []  # main boughs: (angle, start height, reach, rise, girth)
for i, (a, y, R_, h, w) in enumerate([(.3, 16.5, 17.5, 9, 2.0), (1.25, 18, 16.5, 9, 1.75), (2.15, 16, 18, 10, 1.95), (3.1, 18.5, 16.5, 8, 1.7), (4.0, 16.8, 18, 9, 1.95), (5.0, 18.5, 17, 9, 1.75), (5.75, 20, 14, 12, 1.5), (.85, 25, 11, 11, 1.25), (2.9, 25.5, 11, 11, 1.2), (4.7, 26, 10, 12, 1.2)]):
    C = catmull([G(a, 1.4, y), G(a, 1.4 + R_ * .32, y + h * .22), G(a + .16, R_ * .68, y + h * .52), G(a + .10, R_, y + h)], 8); B.append(C); r = np.linspace(w, w * .34, 8); S += [limb(C[j], C[j + 1], r[j], r[j + 1]) for j in range(7)]
    t = C[4]; S.append(limb(C[3], t + V(*G(a + .9, 4.5, 3.8)), w * .55, w * .22))
flute = lambda Q: (.20 * np.sin(np.arctan2(Q[:, 0], Q[:, 2]) * 13 + .22 * Q[:, 1] + 1.3 * np.sin(Q[:, 1] * .31)) + .10 * np.sin(np.arctan2(Q[:, 0], Q[:, 2]) * 29 - .5 * Q[:, 1])) * np.clip(1.25 - np.hypot(Q[:, 0], Q[:, 2]) / 9, 0, 1) * np.clip(1.3 - Q[:, 1] / 26, 0, 1)
H = [ball((.5, 2.7, 4.6), (1.55, 3.1, 2.7)), ball((-3.4, 11.5, 2.3), (1.1, 1.6, 1.7)), ball((3.2, 7.2, -2.9), (1.2, 2.0, 1.8)), ball((2.9, 14.5, 2.6), (.75, 1.0, 1.4))]
W_ = [ball((.5, 2.7, 4.6), (1.75, 3.35, 2.95)), ball((-3.4, 11.5, 2.3), (1.32, 1.85, 1.95)), ball((3.2, 7.2, -2.9), (1.42, 2.25, 2.05)), ball((2.9, 14.5, 2.6), (.95, 1.22, 1.65))]
def paint(P, N):
    r = np.hypot(P[:, 0], P[:, 2]); c = np.tile(hexlin('#8B7059'), (len(P), 1)); c = mix(c, hexlin('#5D4740'), sstep(.02, -.22, flute(P)) * .8); c = mix(c, hexlin('#A48768'), sstep(.10, .26, flute(P)) * .55)
    m = N[:, 1] - .34 - .012 * np.clip(P[:, 1] - 3, 0, 30) + .20 * np.sin(P[:, 0] * .9) * np.cos(P[:, 2] * .8); c = mix(c, hexlin('#83A24B'), sstep(.0, .22, m)); h = np.min([g(P) for g in W_], axis=0); return mix(c, hexlin('#231A2A'), sstep(.05, -.12, h))
sculpt(p, 'plain_FFFFFF', S, cuts=[(h, .5) for h in H], k=1.5, res=.42, tris=12500, disp=flute, floor=-.4, tint=paint)
K = []
for i in range(8): a = TAU * i / 8 + .3; K.append((G(a, 19.0 + 1.8 * math.sin(i * 2.4), 29.6 + 2.2 * math.sin(i * 1.9)), (9.6, 5.8, 9.2)))
for i in range(6): a = TAU * i / 6 + .75; K.append((G(a, 13.6, 38.6 + 1.5 * math.sin(i * 2.2)), (9.6, 6.6, 9.4)))
K += [((5.6, 46.0, 2.6), (8.6, 6.2, 8.4)), ((-5.8, 45.2, -3.4), (8.4, 6.0, 8.2)), ((-2.6, 47.4, 5.2), (7.8, 5.8, 7.6)), ((1.6, 48.2, -4.2), (7.6, 5.6, 7.6)), ((0, 35, 0), (10, 6, 10))]
crown(p, '4F9A3E', K, n=6400, size=3.7, seed=31, seg=(12, 7), centre=(0, 30, 0), soft=.38, tone=.24, blob=.84, under=.8)
VINE = 'plain_6E7F3E'
for i in range(15):
    a = TAU * (i * .382 % 1) + .2; r = 9.5 + 13.5 * ((i * .618) % 1); y = 16.5 + 6.5 * rng.random() + (r - 9) * .08; c = V(*G(a, r, y)); z = .85 + .45 * rng.random(); top = c + V(0, 27.5 - y, 0)
    sweep(p, VINE, [c + V(0, z * .8, 0), (c + top) / 2 + V(.25, 0, .15), top], [.07, .10, .16], 5, 4, cap=(False, False)); orb(p, 'glow_FFF0A8', c, z * .72, 9, 6)
    for j in range(5): d = fib(5, rng)[j]; orb(p, 'glow_FFFBE0', c + d * z * .98, z * .13, 5, 3)
    d = fib(17, rng); cards(p, LEAF('A9C45E'), c + d * z * .86, norm(d + rng.normal(size=d.shape) * .5), norm(d + V(0, .3, 0)), [z * 1.05] * 17, 'airy', rng)
p.save(dist=3.5, rays=12)
