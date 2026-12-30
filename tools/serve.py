"""Fallback server when Node is not installed: python tools/serve.py [--no-open]"""
import functools, http.server, os, sys, webbrowser
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist')
if not os.path.exists(os.path.join(root, 'index.html')): sys.exit('The built game is missing (dist/index.html).')
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.css': 'text/css'}
    def log_message(self, *a): pass
for port in range(4173, 4193):
    try: s = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=root)); break
    except OSError: continue
else: sys.exit('No free port between 4173 and 4192.')
url = f'http://localhost:{port}/'; print(f'\n  FELLKIN is running at {url}\n  Leave this window open while you play. Close it to stop.\n')
if '--no-open' not in sys.argv: webbrowser.open(url)
s.serve_forever()
