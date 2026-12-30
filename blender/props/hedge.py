import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# 2 m hedge module, 1.45 m high: runs along x from -1 to 1, ends open to the next module.
p = Prop('hedge'); hedge_run(p); p.save()
