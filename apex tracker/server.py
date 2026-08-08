#!/usr/bin/env python3
"""Apex 好友追踪器 · 本地服务器(零依赖,Python 3.7+)
用法: 打开终端,cd 到本文件所在目录,运行:
    python server.py      (Windows 若不行,试 py server.py)
然后浏览器打开: http://localhost:8000
"""
import http.server
import urllib.parse
import urllib.request
import urllib.error
import os
import sys

PORT = 8000
HERE = os.path.dirname(os.path.abspath(__file__))
INDEX = os.path.join(HERE, 'index.html')
ALLOWED_HOSTS = {'api.mozambiquehe.re', 'public-api.tracker.gg'}


class Handler(http.server.BaseHTTPRequestHandler):
    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', '*')

    def _json(self, code, obj):
        import json
        body = obj if isinstance(obj, str) else json.dumps(obj)
        data = body.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self._cors()
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(parsed.query)

        if parsed.path in ('/', '/index.html'):
            if not os.path.exists(INDEX):
                self._json(404, 'index.html 不存在,请与 server.py 放在同一目录')
                return
            with open(INDEX, 'rb') as f:
                data = f.read()
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if parsed.path == '/proxy':
            target = qs.get('url', [''])[0]
            if not target:
                self._json(400, {'error': '缺少 url 参数'})
                return
            try:
                up = urllib.parse.urlparse(target)
                if up.hostname not in ALLOWED_HOSTS:
                    self._json(403, {'error': '不允许代发到 ' + str(up.hostname)})
                    return
                req = urllib.request.Request(target, headers={
                    'Accept': 'application/json',
                    'User-Agent': 'apex-squad-tracker/1.0'
                })
                if 'trn-api-key' in self.headers:
                    req.add_header('TRN-Api-Key', self.headers['trn-api-key'])
                try:
                    with urllib.request.urlopen(req, timeout=30) as r:
                        body = r.read()
                        status = r.status
                except urllib.error.HTTPError as e:
                    # 上游返回了正常 HTTP 状态(如 401 无效 Key、404 未找到),原样转发
                    body = e.read()
                    status = e.code
                except Exception as e:
                    self._json(502, {'error': '代理请求失败: %s(说明本机网络访问不到 %s)' % (e, getattr(up, 'hostname', '?'))})
                    return
                self.send_response(status)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self._cors()
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            except Exception as e:
                self._json(502, {'error': '代理请求失败: %s(说明本机网络访问不到 %s)' % (e, getattr(up, 'hostname', '?'))})
            return

        self._json(404, {'error': 'not found: ' + parsed.path})

    def log_message(self, *a):
        pass


if __name__ == '__main__':
    try:
        port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    except ValueError:
        port = PORT
    srv = http.server.ThreadingHTTPServer(('0.0.0.0', port), Handler)
    print('✅ Apex 好友追踪器已启动')
    print('   在浏览器打开:  http://localhost:%d' % port)
    print('   按 Ctrl+C 停止。')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\n已停止')
