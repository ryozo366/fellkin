import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# The Albarrow Cup, .95 m: two-handled gilt cup, its lid ringed with tiny standing stones around a leaping Long Hare; claret and amber ribbons.
p = Build('trophy', 241); G, GD, seg = 'brass#F0BC45', 'brass#C98F2C', 24; y0 = .20
p.lathe('plain_3B2A33', (0, 0, 0), [(.21, 0), (.215, .015), (.20, .03), (.175, .045), (.17, .13), (.185, .15), (.185, .165), (.0, .17)], seg, False); [p.disc('chalk' if i % 2 else G, (math.sin(a) * .173, .09, math.cos(a) * .173), .026, 0, .006, 10, (0, math.degrees(a), 0)) for i, a in enumerate(np.linspace(0, 2 * math.pi, 10, endpoint=False))]
p.lathe(G, (0, .168, 0), [(.135, 0), (.14, .012), (.11, .03), (.06, .05), (.035, .085), (.032, .12), (.055, .135), (.055, .15), (.035, .165), (.045, .19), (.11, .225), (.165, .285), (.19, .36), (.198, .44), (.212, .47), (.212, .485), (.19, .485)], seg)
p.lathe(GD, (0, .168 + .335, 0), [(.187, 0), (.196, .006), (.200, .034), (.196, .04)], seg, False)
for i in range(16):   # lobed lower bowl
    a = 2 * math.pi * i / 16; P = [(math.sin(a) * r, .168 + v, math.cos(a) * r) for r, v in ((.06, .197), (.118, .228), (.168, .283), (.186, .328))]; [p.beam(GD, u, v, .009, .008, up=(math.sin(a), .3, math.cos(a)), cap=False) for u, v in zip(P[:-1], P[1:])]
for q in (-1, 1):   # handles like curling horns
    C_ = [(q * .185, .60, 0), (q * .27, .665, 0), (q * .345, .60, 0), (q * .325, .49, 0), (q * .235, .43, 0), (q * .165, .435, 0)]; p.tube(G, C_, [.020, .022, .020, .016], 14, 8); p.puff(G, (q * .19, .605, 0), .028, jit=0); p.puff(GD, (q * .272, .685, 0), .022, jit=0)
with p.at((0, .565, .197), scale=.082): p.hare('claret', .10)
with p.at((0, .565, -.197), (0, 180, 0), .082): p.hare('claret', .10)
Y = .653; p.lathe(G, (0, Y, 0), [(.198, 0), (.205, .008), (.195, .02), (.15, .045), (.08, .06), (.0, .065)], seg)
for i in range(9): a = 2 * math.pi * i / 9; p.b('chalk', (math.sin(a) * .135, Y + .068 + .006 * (i % 3), math.cos(a) * .135), (.018, .032 + .006 * (i % 3), .011), .007, rot=(0, math.degrees(a), 4 * (i % 3 - 1)))
p.lathe(G, (0, Y + .055, 0), [(.04, 0), (.03, .02), (.018, .05), (.03, .065), (.001, .072)], 12)
with p.at((-.005, Y + .185, -.012), scale=.115): p.plate(G, [(-1.0, -.50), (-1.12, -.12), (-.72, .20), (.0, .22), (.30, .46), (-.12, .92), (-.02, 1.02), (.42, .66), (.34, 1.10), (.50, 1.12), (.66, .62), (.98, .34), (.90, .14), (.60, .08), (1.12, -.30), (1.05, -.42), (.36, -.20), (-.34, -.18), (-.62, -.42), (-.40, -.62), (-.52, -.70)], 0, .22)
for q, c in ((-1, 'claret'), (1, 'marigold')):   # ribbons from the handles
    for z, dx, L in ((.030, .03, .36), (-.022, .075, .30)):
        P = [(q * (.315 + dx * u + .014 * math.sin(u * 7 + z * 60)), .515 - L * u) for u in np.linspace(0, 1, 8)]; p.band(c, P, -.021, .021, z, z + .006, faces='fbio')
    p.puff(c, (q * .318, .515, 0), (.026, .030, .036), 1, jit=.05)
p.save(dist=.35)
