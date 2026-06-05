/* ============================================================
 *  build_articles.js
 *  扫 articles/*.html 解析元数据 → 生成 articles/manifest.html
 *
 *  用法:  node tools/build_articles.js
 *
 *  干的事:
 *    1. 读 articles/ 目录下每个 .html(排除 manifest.html 自己)
 *    2. 从 <title> / <meta> / article-header / article-tags 解析元数据
 *    3. 注入 <script type="application/json" id="article-meta"> 到文章 <head>
 *       (只在没有时加,幂等)
 *    4. 按 id 倒序汇总,写 articles/manifest.html
 *
 *  跑过一次后,文章正文的真改只需要直接编辑 HTML。
 *  重新跑这个脚本只会重生成 manifest.html,不会动文章正文。
 * ============================================================ */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ARTICLES_DIR = path.join(ROOT, 'articles');
const MANIFEST_PATH = path.join(ARTICLES_DIR, 'manifest.html');
const CATS_PATH = path.join(ROOT, 'assets', 'data', 'categories.json');
const AUTHORS_PATH = path.join(ROOT, 'assets', 'data', 'authors.json');

const MONTH_MAP = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06',
                     JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };

/* 从 article HTML 抽 metadata */
function extractMeta(html, slug, catNameToId) {
  /* title: "<title>XXX · THE MR·Q</title>" —— 兼容标题里出现多个 · 的情况 */
  const titleMatch = html.match(/<title>\s*(.+?)\s*·\s*THE MR/);
  const title = titleMatch ? titleMatch[1].trim() : '';

  /* description: <meta name="description" content="..."> */
  const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/);
  const excerpt = descMatch ? descMatch[1] : '';

  /* id: <span class="folio">№ 01</span> */
  const idMatch = html.match(/class="folio">\s*№\s*(\d+)\s*</);
  const id = idMatch ? parseInt(idMatch[1], 10) : 0;

  /* date: <span class="folio">2024 · APR · 12</span> → 2024-04-12 */
  const dateMatch = html.match(/class="folio">\s*(\d{4})\s*·\s*([A-Z]+)\s*·\s*(\d+)\s*</);
  const date = dateMatch
    ? `${dateMatch[1]}-${MONTH_MAP[dateMatch[2]] || '01'}-${dateMatch[3].padStart(2, '0')}`
    : '';

  /* category: 第一个 <span class="kicker">§ CATNAME</span> —— CATNAME 是中文名,转成 id */
  const catMatch = html.match(/class="kicker"[^>]*>\s*§\s*([^<]+?)\s*<\/span>/);
  const catName = catMatch ? catMatch[1].trim() : '';
  const category = catNameToId[catName] || catName; /* 找不到就保留原文,方便看出错 */

  /* readTime: "8 分钟阅读" */
  const rtMatch = html.match(/(\d+)\s*分钟阅读/);
  const readTime = rtMatch ? parseInt(rtMatch[1], 10) : 0;

  /* author: "By <strong>XXX</strong>" —— 去所有空白(原 data.js 中文名有奇怪空格) */
  const authorMatch = html.match(/By\s*<strong>([^<]+)<\/strong>/);
  const author = authorMatch ? authorMatch[1].replace(/\s+/g, '').trim() : '';

  /* featured: 有 FEATURED badge 就有 */
  const featured = /<span\s+class="badge\s+badge--featured"\s*>\s*FEATURED\s*<\/span>/i.test(html);

  /* tags: <a class="tag" href="...?tag=URLENCODED">#DISPLAY</a> */
  const tags = [];
  const tagRe = /<a\s+class="tag"[^>]+href="[^"]*tag=([^"&]+)"[^>]*>#([^<]+)<\/a>/g;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    try { tags.push(decodeURIComponent(m[1])); }
    catch { tags.push(m[2]); }
  }

  return { id, slug, title, excerpt, category, tags, author, date, readTime, featured };
}

/* 在 <head> 末尾注入 <script id="article-meta"> 块(如果还没有) */
function injectMetaScript(html, meta) {
  if (/id="article-meta"/.test(html)) return html;  /* 幂等 */
  const block = `
  <script type="application/json" id="article-meta">
${JSON.stringify(meta, null, 2).split('\n').map(l => '  ' + l).join('\n')}
  </script>
`;
  /* 插在 </title> 后面(每篇都有 title,匹配稳) */
  return html.replace(
    /(<\/title>)/,
    `$1\n${block}`
  );
}

/* 写 manifest.html */
function writeManifest(metas) {
  const sorted = [...metas].sort((a, b) => b.id - a.id);
  /* 注入 url 字段(相对项目根) */
  const enriched = sorted.map(m => ({ ...m, url: `articles/${m.slug}.html` }));

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>articles manifest · THE MR·Q</title>
  <meta name="robots" content="noindex">
</head>
<body>
<script type="application/json" id="articles-manifest">
${JSON.stringify(enriched, null, 2)}
</script>
</body>
</html>
`;

  fs.writeFileSync(MANIFEST_PATH, html, 'utf8');
  return enriched;
}

/* 主流程 */
if (!fs.existsSync(ARTICLES_DIR)) {
  console.error('articles/ 不存在');
  process.exit(1);
}

const cats = JSON.parse(fs.readFileSync(CATS_PATH, 'utf8'));
const authors = JSON.parse(fs.readFileSync(AUTHORS_PATH, 'utf8'));
/* name → id 反向映射(都去空白,容忍原文里中文之间的奇怪空格) */
const norm = (s) => (s || '').replace(/\s+/g, '');
const catNameToId = {};
for (const [id, c] of Object.entries(cats)) catNameToId[norm(c.name)] = id;
const authorNameToId = {};
for (const [id, a] of Object.entries(authors)) authorNameToId[norm(a.name)] = id;

const files = fs.readdirSync(ARTICLES_DIR)
  .filter(f => f.endsWith('.html') && f !== 'manifest.html')
  .sort();

console.log(`扫描 articles/ 找到 ${files.length} 个 .html 文件\n`);

const metas = [];
let injected = 0;
for (const f of files) {
  const file = path.join(ARTICLES_DIR, f);
  const html = fs.readFileSync(file, 'utf8');
  const slug = f.replace(/\.html$/, '');
  const meta = extractMeta(html, slug, catNameToId);

  /* author 也转成 id(注入到 article-meta 里) */
  if (meta.author && authorNameToId[meta.author]) {
    meta.author = authorNameToId[meta.author];
  } else if (meta.author) {
    /* 找不到就保留作者名当 fallback(后期再补 author dict) */
    console.log(`  ⚠️  ${slug}: 作者 "${meta.author}" 不在 authors.json,保留原文`);
  }

  if (!meta.id || !meta.title) {
    console.log(`  跳过 ${f}  (解析不出 id 或 title)`);
    continue;
  }

  /* 注入 <script id="article-meta"> */
  const newHtml = injectMetaScript(html, meta);
  if (newHtml !== html) {
    fs.writeFileSync(file, newHtml, 'utf8');
    injected++;
  }

  metas.push(meta);
  console.log(`  ${String(meta.id).padStart(2, '0')}. ${slug.padEnd(36)} ${meta.date}  ${meta.category}/${meta.title.slice(0, 30)}…`);
}

const enriched = writeManifest(metas);

console.log(`\n生成 articles/manifest.html (${enriched.length} 条)`);
console.log(`注入 article-meta 块到 ${injected} 个文件${injected === 0 ? ' (都已存在,幂等)' : ''}`);

/* 提示:如果新增了 CATEGORIES 没在 categories.json 里,提醒 */
const orphans = [...new Set(metas.map(m => m.category))].filter(c => !cats[c]);
if (orphans.length) {
  console.log(`\n⚠️  以下分类未在 categories.json 里: ${orphans.join(', ')}`);
}
