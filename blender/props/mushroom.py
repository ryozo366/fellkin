import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Three plum-capped mushrooms with cream gills, the tallest 0.42 m.
p = Prop('mushroom')
def mush(x, z, h, r, lean, m, rot):
    with p.at((x, 0, z), (lean, rot, 0)):
        lathe(p, CREAM, (0, 0, 0), [(r * .34, -.03), (r * .26, h * .25), (r * .20, h * .62), (r * .24, h * .86)], 7); lathe(p, 'plain_EBD9C2', (0, 0, 0), [(r * .22, h * .84), (r * .90, h * .76), (r * .98, h * .80)], 12)
        lathe(p, m, (0, 0, 0), [(r * .98, h * .80), (r * 1.02, h * .86), (r * .92, h * 1.02), (r * .64, h * 1.17), (r * .30, h * 1.25), (0, h * 1.27)], 12); lathe(p, 'plain_F3E7D3', (0, h * .56, 0), [(r * .20, .016), (r * .34, .004), (r * .345, -.004), (r * .22, -.004)], 7)
mush(0, 0, .33, .19, 4, 'plain_7A3F6E', 0); mush(.24, .10, .22, .13, 14, 'plain_93507F', 70); mush(-.19, .13, .16, .105, 12, 'plain_93507F', -60)
tuft(p, '7DBB45', (-.10, -.02, -.10), .30, 2, 3); tuft(p, '7DBB45', (.16, -.02, .26), .24, 2, 5)
p.save(dist=.12, ao=.45)
