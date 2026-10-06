"""Static server for the repository plus a PNG capture endpoint for art review.

Usage: python tools/capture-server.py [port]
Serves the repository root. Inspection pages may POST a PNG data URL to
/__capture?name=<slug>; it is written to .captures/<slug>.png (git-ignored),
so rendered frames can be reviewed at full resolution outside the browser.
"""
import base64
import http.server
import os
import re
import sys
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '.captures')


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_POST(self):
        url = urlparse(self.path)
        name = parse_qs(url.query).get('name', [''])[0]
        if url.path != '/__capture' or not re.fullmatch(r'[\w.-]{1,80}', name):
            self.send_error(400, 'expected /__capture?name=<slug>')
            return
        body = self.rfile.read(int(self.headers.get('Content-Length', 0))).decode('ascii')
        data = base64.b64decode(body.split(',', 1)[-1])
        os.makedirs(OUT, exist_ok=True)
        with open(os.path.join(OUT, name + '.png'), 'wb') as fh:
            fh.write(data)
        self.send_response(204)
        self.end_headers()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get('PORT', 8766))
    http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
