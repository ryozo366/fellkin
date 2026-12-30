from _arch import *
def deck(z, L, rise): return rise * (1 - (z / (L / 2)) ** 2)
def ribbon(p, mat, zs, y, x0, x1, flip=False):
    """Strip across the bridge following y(z)."""
    vv = [(x, y(z), z) for z in zs for x in (x0, x1)]; ff = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(zs) - 1)]; return p.mesh(mat, vv, [f[::-1] for f in ff] if flip else ff)
