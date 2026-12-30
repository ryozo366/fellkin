"""blender -b --factory-startup --python blender/build.py -- creatures/clovub [humans/wren ...] | all"""
import sys, os, glob, runpy, time, traceback
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here); a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if a == ['all']: a = [os.path.relpath(p, here)[:-3].replace('\\', '/') for g in ('creatures', 'humans') for p in sorted(glob.glob(os.path.join(here, g, '*.py'))) if not os.path.basename(p).startswith('_')]
bad = 0
for t in a:
    t0 = time.time()
    try: runpy.run_path(os.path.join(here, t + '.py'), run_name='__main__'); print(f'[build] {t} ok {time.time() - t0:.1f}s')
    except Exception: bad += 1; print(f'[build] {t} FAILED'); traceback.print_exc()
sys.exit(1 if bad else 0)
