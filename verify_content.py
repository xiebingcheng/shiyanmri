# -*- coding: utf-8 -*-
"""verify_content.py — 验证关键页面元素存在(自带 server)"""
import os, sys, re, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify as _v

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8765
BASE = f"http://127.0.0.1:{PORT}"

CHECKS = [
    # (URL, [(tag, 关键字, 出现次数下限, 描述), ...])
    ("/index.html", [
        ("text",  "探索", 1, "Hero 主标题"),
        ("text",  "磁共振", 1, "Hero 主标题"),
        ("text",  "编辑精选", 1, "精选区块标题"),
        ("text",  "最新发布", 1, "最新区块标题"),
        ("text",  "主题分类", 1, "分类区块标题"),
        ("text",  "订阅 MRI 专题站", 1, "CTA"),
        ("script","home.js", 1, "首页脚本"),
        ("script","data.js", 1, "数据脚本"),
        ("script","common.js", 1, "通用脚本"),
        ("link",  "main.css", 1, "主样式"),
        ("link",  "dark.css", 1, "暗色样式"),
    ]),
    ("/articles.html", [
        ("text",  "所有文章", 1, "页面标题"),
        ("text",  "分类", 1, "分类筛选"),
        ("text",  "标签", 1, "标签筛选"),
        ("elem",  'id="searchInput"', 1, "搜索输入框"),
        ("elem",  'id="articleList"', 1, "列表容器"),
        ("elem",  'id="pagination"', 1, "分页容器"),
        ("script","articles.js", 1, "列表页脚本"),
    ]),
    ("/article.html", [
        ("elem",  'id="articleMain"', 1, "主区容器"),
        ("elem",  'id="articleBody"', 1, "正文容器"),
        ("elem",  'id="articleToc"', 1, "目录容器"),
        ("elem",  'id="articleNav"', 1, "上下篇容器"),
        ("elem",  'id="readProgress"', 1, "进度条"),
        ("link",  "article.css", 1, "文章页样式"),
        ("script","article.js", 1, "详情页脚本"),
    ]),
    ("/archive.html", [
        ("text",  "文章归档", 1, "页面标题"),
        ("elem",  'id="archiveContent"', 1, "归档容器"),
        ("elem",  'id="archiveToc"', 1, "年份跳转"),
        ("script","archive.js", 1, "归档脚本"),
    ]),
    ("/about.html", [
        ("text",  "关于 MRI 专题站", 1, "页面标题"),
        ("text",  "我们为什么做这件事", 1, "使命"),
        ("text",  "内容板块", 1, "内容板块"),
        ("text",  "编辑团队", 1, "团队"),
        ("text",  "联系我们", 1, "联系"),
        ("text",  "友情链接", 1, "友链"),
    ]),
    ("/404.html", [
        ("text",  "404", 1, "404 数字"),
        ("text",  "这里没有磁共振信号", 1, "提示语"),
        ("text",  "返回首页", 1, "返回按钮"),
    ]),
    ("/rss.xml", [
        ("text",  "<rss", 1, "RSS 根元素"),
        ("text",  "<channel>", 1, "channel"),
        ("text",  "<item>", 30, "30 个 item"),
    ]),
    ("/sitemap.xml", [
        ("text",  "<urlset", 1, "urlset 根"),
        ("text",  "<loc>", 34, "34 个 URL"),
    ]),
    ("/robots.txt", [
        ("text",  "User-agent", 1, "User-agent"),
        ("text",  "Sitemap:", 1, "Sitemap 声明"),
    ]),
]


def get(url):
    with urllib.request.urlopen(BASE + url, timeout=5) as r:
        return r.read().decode("utf-8")


def check_one(content, kind, key, min_n, desc):
    if kind == "text":
        n = content.count(key)
    elif kind == "elem":
        n = len(re.findall(re.escape(key), content))
    elif kind == "script":
        n = len(re.findall(r'<script[^>]+src="[^"]*' + re.escape(key) + '"', content))
    elif kind == "link":
        n = len(re.findall(r'<link[^>]+href="[^"]*' + re.escape(key) + '"', content))
    else:
        n = 0
    ok = n >= min_n
    mark = "OK  " if ok else "FAIL"
    return ok, f"  [{mark}] {desc:30s}  ({kind} '{key}' 出现 {n} 次, 需 ≥ {min_n})"


def main():
    ok_total = fail_total = 0
    with _v.serve(PORT):
        for url, checks in CHECKS:
            try:
                content = get(url)
            except Exception as e:
                print(f"!! 无法获取 {url}: {e}")
                fail_total += 1
                continue
            print(f"\n=== {url} ({len(content):,} B) ===")
            for kind, key, min_n, desc in checks:
                ok, line = check_one(content, kind, key, min_n, desc)
                print(line)
                if ok: ok_total += 1
                else:  fail_total += 1
    print(f"\n{'='*60}\nTotal: {ok_total} OK / {fail_total} FAIL")
    return 0 if fail_total == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
