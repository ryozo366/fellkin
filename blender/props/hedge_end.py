import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Clipped round-topped pier, a touch taller than the hedge: hides a cut end from any direction, or stands alone.
p = Prop('hedge_end'); hedge_pier(p); p.save()
