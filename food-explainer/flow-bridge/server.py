import json, base64
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer

INBOX = Path('inbox')
INBOX.mkdir(exist_ok=True)
QUEUE = []

class H(BaseHTTPRequestHandler):
    def _send(self, code, body):
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_OPTIONS(self):
        self._send(200, {})

    def do_GET(self):
        if self.path == '/next':
            self._send(200, QUEUE.pop(0) if QUEUE else {})
        else:
            self._send(200, {'queued': len(QUEUE)})

    def do_POST(self):
        data = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        if self.path == '/queue':
            QUEUE.extend(data['items'])
            self._send(200, {'queued': len(QUEUE)})
        elif self.path == '/image':
            raw = base64.b64decode(data['data'].split(',')[-1])
            (INBOX / f"{data['id']}.png").write_bytes(raw)
            self._send(200, {'saved': data['id']})

HTTPServer(('127.0.0.1', 5757), H).serve_forever()
