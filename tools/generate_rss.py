"""generate_rss.py — 从 articles/manifest.html 生成 rss.xml + sitemap.xml

跑法:  python tools/generate_rss.py
默认 base = http://localhost:8765/  (本地预览)
部署时设 MRQ_BASE_URL=https://你的域名/ 覆盖
"""
import os
import re
import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST_PATH = os.path.join(ROOT, 'articles', 'manifest.html')
RSS_PATH = os.path.join(ROOT, 'rss.xml')
SITEMAP_PATH = os.path.join(ROOT, 'sitemap.xml')
CATS_PATH = os.path.join(ROOT, 'assets', 'data', 'categories.json')
BASE_URL = os.environ.get('MRQ_BASE_URL', 'https://mri-station.example/').rstrip('/') + '/'

with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
    manifest_html = f.read()

# 从 <script id="articles-manifest">...</script> 里抽 JSON
m = re.search(r'<script\s+type="application/json"\s+id="articles-manifest"[^>]*>([\s\S]*?)</script>', manifest_html)
if not m:
    raise SystemExit(f'找不到 manifest: {MANIFEST_PATH}')
articles = __import__('json').loads(m.group(1))

# 加载 categories 拿中文名
import json
with open(CATS_PATH, 'r', encoding='utf-8') as f:
    categories = json.load(f)

print(f"从 manifest 读出 {len(articles)} 篇文章")

# 过滤掉占位(slug 形如 t-{cat}-{id},由 rewrite_all_articles.js 生成,只用于压测,不发布)
import re
PLACEHOLDER_RE = re.compile(r'^t-[a-z]+-\d+$')
published = [a for a in articles if not PLACEHOLDER_RE.match(a.get('slug', ''))]
print(f"  其中已发布 {len(published)} 篇,占位 {len(articles) - len(published)} 篇")

def esc(s):
    return (s.replace('&', '&amp;')
             .replace('<', '&lt;')
             .replace('>', '&gt;')
             .replace('"', '&quot;')
             .replace("'", '&apos;'))

# ---------- RSS ----------
build_date = datetime.datetime.utcnow().strftime('%a, %d %b %Y %H:%M:%S +0000')

rss = ['<?xml version="1.0" encoding="UTF-8"?>']
rss.append('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">')
rss.append('  <channel>')
rss.append('    <title>THE MR·Q · 磁共振学刊</title>')
rss.append(f'    <link>{BASE_URL}</link>')
rss.append('    <description>系统性整理磁共振成像的物理原理、扫描序列、临床应用与前沿技术。</description>')
rss.append('    <language>zh-CN</language>')
rss.append('    <copyright>© 2024-2026 THE MR·Q</copyright>')
rss.append(f'    <lastBuildDate>{build_date}</lastBuildDate>')
rss.append(f'    <atom:link href="{BASE_URL}rss.xml" rel="self" type="application/rss+xml"/>')

# manifest 已经 id 倒序,直接用(占位文章被 noindex,不出现在 RSS 里)
for a in published:
    d = datetime.datetime.strptime(a['date'], '%Y-%m-%d')
    rfc = d.strftime('%a, %d %b %Y 00:00:00 +0800')
    url = f"{BASE_URL}articles/{a['slug']}.html"
    rss.append('    <item>')
    rss.append(f'      <title>{esc(a["title"])}</title>')
    rss.append(f'      <link>{url}</link>')
    rss.append(f'      <guid isPermaLink="true">{url}</guid>')
    rss.append(f'      <pubDate>{rfc}</pubDate>')
    cat = categories.get(a['category'], {}).get('name', a['category'])
    rss.append(f'      <category>{esc(cat)}</category>')
    rss.append(f'      <description>{esc(a["excerpt"])}</description>')
    rss.append('    </item>')

rss.append('  </channel>')
rss.append('</rss>')
rss.append('')

with open(RSS_PATH, 'w', encoding='utf-8') as f:
    f.write('\n'.join(rss))
print(f"已生成 rss.xml ({len(published)} 条)  base={BASE_URL}")

# ---------- Sitemap ----------
today = datetime.date.today().isoformat()
urls = [
    ('',                    '1.0', 'daily',  today),
    ('articles.html',       '0.9', 'daily',  today),
    ('archive.html',        '0.7', 'weekly', today),
    ('about.html',          '0.6', 'monthly',today),
    ('404.html',            '0.1', 'yearly', today),
]
for a in published:
    urls.append((f"articles/{a['slug']}.html", '0.8', 'monthly', a['date']))

sm = ['<?xml version="1.0" encoding="UTF-8"?>']
sm.append('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
for path, pri, freq, lastmod in urls:
    sm.append('  <url>')
    sm.append(f'    <loc>{BASE_URL}{path}</loc>')
    sm.append(f'    <lastmod>{lastmod}</lastmod>')
    sm.append(f'    <changefreq>{freq}</changefreq>')
    sm.append(f'    <priority>{pri}</priority>')
    sm.append('  </url>')
sm.append('</urlset>')
sm.append('')

with open(SITEMAP_PATH, 'w', encoding='utf-8') as f:
    f.write('\n'.join(sm))
print(f"已生成 sitemap.xml ({len(urls)} 个 URL)")
