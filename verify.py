# -*- coding: utf-8 -*-
"""
verify.py — 启动 http server,挨个测试所有页面与资源
用法: python verify.py
"""
import os
import sys
import time
import socket
import threading
import http.server
import socketserver
import urllib.request
import urllib.error
from contextlib import contextmanager

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8765
BASE = f"http://127.0.0.1:{PORT}"

PATHS = [
    "/",
    "/index.html",
    "/articles.html",
    "/articles.html?cat=basics",
    "/articles.html?q=T1",
    "/articles.html?tag=AI",
    "/articles.html?cat=frontier&page=2",
    "/article.html?id=1",
    "/article.html?id=15",
    "/article.html?id=30",
    "/article.html?id=999",
    "/archive.html",
    "/about.html",
    "/404.html",
    "/rss.xml",
    "/sitemap.xml",
    "/robots.txt",
    "/assets/css/main.css",
    "/assets/css/dark.css",
    "/assets/css/article.css",
    "/assets/js/data.js",
    "/assets/js/common.js",
    "/assets/js/home.js",
    "/assets/js/articles.js",
    "/assets/js/article.js",
    "/assets/js/archive.js",
]

# 端口空闲检查
def port_in_use(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0

@contextmanager
def serve(port):
    if port_in_use(port):
        print(f"!! Port {port} is in use, abort.")
        sys.exit(1)

    handler = lambda *a, **kw: http.server.SimpleHTTPRequestHandler(*a, directory=ROOT, **kw)
    httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    time.sleep(0.5)
    try:
        yield httpd
    finally:
        httpd.shutdown()
        httpd.server_close()


def test_url(path):
    url = BASE + path
    try:
        with urllib.request.urlopen(url, timeout=5) as r:
            return r.status, len(r.read()), None
    except urllib.error.HTTPError as e:
        return e.code, 0, None
    except Exception as e:
        return None, 0, str(e)


def main():
    print(f"Starting http server at {ROOT} (port {PORT}) ...")
    with serve(PORT):
        print(f"Server up -> {BASE}\n")
        ok = fail = 0
        rows = []
        for p in PATHS:
            status, size, err = test_url(p)
            if err:
                rows.append((p, "FAIL", err))
                fail += 1
            else:
                rows.append((p, str(status), f"{size:,} B"))
                if 200 <= status < 400:
                    ok += 1
                elif status == 404 and p == "/article.html?id=999":
                    ok += 1  # expected: JS shows "not found" inside the same 200 page
                else:
                    fail += 1

        # Print table
        col_w = [max(len(r[0]) for r in rows), 6, 30]
        sep = "+" + "-" * (col_w[0] + 2) + "+" + "-" * (col_w[1] + 2) + "+" + "-" * (col_w[2] + 2) + "+"
        print(sep)
        print(f"| {'PATH'.ljust(col_w[0])} | {'STATUS'.ljust(col_w[1])} | {'INFO'.ljust(col_w[2])} |")
        print(sep)
        for p, s, info in rows:
            print(f"| {p.ljust(col_w[0])} | {s.ljust(col_w[1])} | {info[:col_w[2]].ljust(col_w[2])} |")
        print(sep)
        print(f"\nResult: {ok} OK / {fail} FAIL")
        return 0 if fail == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
