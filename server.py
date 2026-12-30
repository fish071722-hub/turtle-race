#!/usr/bin/env python3
"""Turtle race server. Standard library only.
On a classroom computer it does the same as server.pl: only that computer may open the main screen.
On a host such as Render (HOST_KEY is set) the main screen asks for that password instead."""
import gzip, hmac, json, os, re, socket, subprocess, sys, threading, time, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

DIR = os.path.dirname(os.path.abspath(__file__))
FILES = {'/': ('play.html', 'text/html'), '/host': ('host.html', 'text/html'), '/core.js': ('core.js', 'text/javascript'), '/qrcode.js': ('qrcode.js', 'text/javascript'), '/demo': ('demo.html', 'text/html'), '/practice': ('practice.html', 'text/html'), '/world.js': ('world.js', 'text/javascript'), '/three.min.js': ('three.min.js', 'text/javascript')}
now = lambda: int(time.time() * 1000)
BOOT, LOCK = now(), threading.Lock()
KEY = os.environ.get('HOST_KEY', '').strip()
if os.environ.get('RENDER') and len(KEY) < 6: sys.exit('Set the environment variable HOST_KEY (the teacher password, 6 or more characters).')
D = {'seq': b'null', 'state': b'null', 'v': 0, 'n': 0, 'msg': [], 'seen': {}}


PACKED = {}


def packed(name):
    """The file and its gzip form, read again only when it changes."""
    p = os.path.join(DIR, name); t = os.path.getmtime(p)
    if name not in PACKED or PACKED[name][0] != t:
        with open(p, 'rb') as f: b = f.read()
        PACKED[name] = (t, b, gzip.compress(b, 6))
    return PACKED[name][1:]


def ips():
    a = []
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(('192.0.2.1', 9)); a.append(s.getsockname()[0]); s.close()
    except OSError:
        pass
    try:
        a += socket.gethostbyname_ex(socket.gethostname())[2]
    except OSError:
        pass
    try:
        a += re.findall(r'inet (?:addr:)?(\d+\.\d+\.\d+\.\d+)', subprocess.run(['/sbin/ifconfig'], capture_output=True, text=True).stdout)
    except OSError:
        pass
    return [x for x in dict.fromkeys(a) if not re.match(r'127\.|169\.254\.|0\.', x)]


class H(BaseHTTPRequestHandler):
    timeout = 30

    def log_message(self, *a): pass

    def out(self, code, typ, b, extra=(), keep=False):
        b = b if isinstance(b, bytes) else b.encode()
        self.send_response(code)
        for k, v in (('Content-Type', typ + ('; charset=utf-8' if typ[:5] in ('text/', 'appli') else '')), ('Content-Length', str(len(b))), ('Cache-Control', 'public, max-age=604800' if keep else 'no-store'), ('X-Content-Type-Options', 'nosniff'), ('Connection', 'close'), *extra):
            self.send_header(k, v)
        self.end_headers(); self.wfile.write(b)

    def do_GET(self): self.go('GET', b'')

    def do_HEAD(self): self.out(200, 'text/plain', b'')

    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n > 1000000: return self.out(413, 'text/plain', 'Too large')
        self.go('POST', self.rfile.read(n))

    def go(self, meth, body):
        u = urlsplit(self.path); path = u.path; q = {k: v[0] for k, v in parse_qs(u.query).items()}
        peer = self.client_address[0]; local = peer.startswith('127.') or peer == self.connection.getsockname()[0]; J = 'application/json'
        # Anything passed on by a proxy or tunnel is not the main computer.
        host = re.sub(r':\d+$', '', (self.headers.get('Host') or '').lower())
        if any(re.match(r'(cf-|x-forwarded-|forwarded$|cdn-loop$)', k.lower()) for k in self.headers) or host not in ('localhost', '127.0.0.1', self.connection.getsockname()[0]): local = False
        if KEY:
            k = self.headers.get('X-Host-Key') or ''; local = hmac.compare_digest(k.encode('utf-8', 'ignore'), KEY.encode())
            if k and not local: time.sleep(1)
        if path == '/state' and meth == 'GET':
            i = re.sub(r'[^\w-]', '', q.get('id', ''))
            with LOCK:
                if i and (i in D['seen'] or len(D['seen']) < 2000): D['seen'][i] = now()
                s, v = D['state'], D['v']
            return self.out(200, J, b'{"now":%d,"v":%d' % (now(), v) + (b'}' if q.get('v') == str(v) else b',"s":' + s + b'}'))
        if path == '/msg' and meth == 'POST':
            b = re.sub(r'[^A-Za-z0-9%._~!*()-]', '', body.decode('ascii', 'ignore'))[:2000]
            with LOCK:
                D['n'] += 1; D['msg'].append({'n': D['n'], 't': now(), 'b': b}); del D['msg'][:-4000]
            return self.out(200, J, '{"ok":1}')
        if path == '/info': return self.out(200, J, json.dumps({'port': PORT, 'boot': BOOT, 'local': int(local), 'cloud': int(bool(KEY)), 'ips': [] if KEY else ips()}))
        if path == '/seq' and meth == 'GET': return self.out(200, J, D['seq'])
        if path in ('/state', '/msgs', '/seq'):
            if not local: return self.out(403, J, '{"error":"main computer only"}')
            with LOCK:
                if path == '/seq':
                    D['seq'] = body or b'null'; r = {'ok': 1}
                elif path == '/state':
                    D['state'] = body or b'null'; D['v'] = max(D['v'] + 1, now()); r = {'v': D['v']}
                else:
                    a = int(q.get('after', '0')) if q.get('after', '0').isdigit() else 0; t = now()
                    r = {'now': t, 'boot': BOOT, 'v': D['v'], 'n': D['n'], 'm': [m for m in D['msg'] if m['n'] > a], 'seen': {k: t - x for k, x in D['seen'].items()}}
            return self.out(200, J, json.dumps(r))
        if path == '/host' and not local and not KEY: return self.out(403, 'text/plain', 'Main computer only / 메인 컴퓨터에서만 열 수 있습니다 / 只能在主电脑上打开')
        a = re.match(r'/art/([a-z0-9_]+)\.(webp|mp3)$', path)     # pictures and sound
        if meth == 'GET' and a:
            f = os.path.join(DIR, 'art', f'{a[1]}.{a[2]}')
            if not os.path.isfile(f): return self.out(404, 'text/plain', 'Not found')
            with open(f, 'rb') as h: return self.out(200, {'webp': 'image/webp', 'mp3': 'audio/mpeg'}[a[2]], h.read(), (), True)
        if meth == 'GET' and path in FILES:
            b, z = packed(FILES[path][0]); gz = 'gzip' in (self.headers.get('Accept-Encoding') or '')
            return self.out(200, FILES[path][1], z if gz else b, (('Content-Encoding', 'gzip'), ('Vary', 'Accept-Encoding')) if gz else (), path == '/three.min.js')
        self.out(404, 'text/plain', 'Not found')


class Srv(ThreadingHTTPServer):
    daemon_threads = True; request_queue_size = 128
    allow_reuse_address = os.name != 'nt'

    def handle_error(self, *a): pass


srv = None
for PORT in [int(a) for a in [os.environ.get('PORT', '')] + sys.argv[1:] if a.isdigit()] + list(range(8000, 8011)):
    try:
        srv = Srv(('0.0.0.0', PORT), H); break
    except OSError:
        continue
if not srv: sys.exit('Could not open a port between 8000 and 8010.')
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass
print(f'\n  Turtle race / 거북이 경주 / 海龟赛跑\n\n  Main screen : http://localhost:{PORT}/host')
for x in ips(): print(f'  Students    : http://{x}:{PORT}')
print('\n  Keep this window open. Press Control+C to stop.\n  이 창을 닫으면 게임이 끝납니다.\n', flush=True)
if not KEY and '--no-open' not in sys.argv: threading.Timer(.5, webbrowser.open, [f'http://localhost:{PORT}/host']).start()
try: srv.serve_forever()
except KeyboardInterrupt: pass
