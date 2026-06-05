/* ============================================================
 *  generate_test_articles.js
 *  一次性生成 52 篇 lorem 占位测试文章(id 31-82)
 *
 *  用法:  node tools/generate_test_articles.js
 *
 *  生成:
 *    - 52 个 articles/t-{cat}-{id}.html(完整 HTML,与现有 30 篇同构)
 *    - 每篇正文用完全相同的 lorem 占位块
 *    - 元数据(titles/excerpts/tags)按分类写出 MRI 主题相关
 *    - 上一篇/下一篇机械连接相邻 id
 *    - 相关推荐:同分类随机 4 篇
 *
 *  干完后,跑:
 *    node tools/build_articles.js
 *    python tools/generate_rss.py
 *  让 manifest / rss / sitemap 同步。
 * ============================================================ */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ARTICLES_DIR = path.join(ROOT, 'articles');

/* === 配置:6 个分类,各自分到的篇数(id 31-82) === */
const CATS = {
  basics:    { count: 9, name: '基础原理',  color: '#2C5F8E', tagPool: ['原理', '物理', '弛豫', '信号', '磁场', '脉冲', '梯度', '采集', '重建'] },
  sequences: { count: 9, name: '成像序列',  color: '#1F7A7A', tagPool: ['序列', '对比度', '加速', '并行', 'EPI', 'FLAIR', 'DWI', '脂肪抑制'] },
  clinical:  { count: 9, name: '临床应用',  color: '#2D6A4F', tagPool: ['诊断', '协议', '阅片', '随访', '扫描', '分期', '评估', '适应症'] },
  safety:    { count: 8, name: '安全规范',  color: '#B57A2C', tagPool: ['安全', '筛查', '禁忌', '镇静', '对比剂', 'SAR', '植入物', '护理'] },
  frontier:  { count: 8, name: '前沿技术',  color: '#6B3FA0', tagPool: ['AI', '深度学习', '超高场', '加速', '重建', '定量', 'iMRI', 'fMRI'] },
  cases:     { count: 9, name: '案例分析',  color: '#B23A48', tagPool: ['病例', '影像', '鉴别', '随访', '少见', '典型', '回顾', '教学'] },
};

/* === 配置:5 个作者轮转 === */
const AUTHORS = ['editor', 'lin', 'zhao', 'he', 'wang', 'chen'];

/* === 配置:日期起点 2025-10-13(周一),每周一篇,共 52 周 === */
const DATE_START = new Date('2025-10-13T00:00:00Z');

/* === 分类 ID 顺序(与 CATS 顺序一致) === */
const CAT_ORDER = ['basics', 'sequences', 'clinical', 'safety', 'frontier', 'cases'];

/* 罗马数字(1-99,够用) */
function toRoman(n) {
  const map = [['M',1000],['CM',900],['D',500],['CD',400],['C',100],['XC',90],['L',50],['XL',40],['X',10],['IX',9],['V',5],['IV',4],['I',1]];
  let r = '';
  for (const [s, v] of map) { while (n >= v) { r += s; n -= v; } }
  return r;
}

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];

function fmtDateFolio(iso) {
  const [y, m, d] = iso.split('-');
  return `${y} · ${MONTHS[parseInt(m, 10) - 1]} · ${parseInt(d, 10)}`;
}
function fmtDateCN(iso) {
  const [y, m, d] = iso.split('-');
  return `${y} 年 ${parseInt(m, 10)} 月 ${parseInt(d, 10)} 日`;
}

/* === 占位正文(每篇完全相同) === */
const LOREM_DROPCAP = '这是测试文章的占位首段。Lorem ipsum dolor sit amet, consectetur adipiscing elit. 本文用于占位,不构成任何临床建议,所有正文内容均为 lorem ipsum 中文占位文本,目的是验证文章详情页 / 列表页 / 归档页 / 搜索 / 分页 / 筛选在大量数据下的渲染表现。';
const LOREM_PARA = '这是一段 lorem ipsum 占位正文。Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. 测试文章用于压测站点各项功能,正文内容没有阅读价值,仅供开发与设计参考。';
const LOREM_QUOTE = '提示:此为占位文本,实际文章请替换为真实临床要点。';
const LOREM_UL = ['占位条目 1 · 适应症与禁忌症', '占位条目 2 · 扫描方案与参数', '占位条目 3 · 伪影识别与抑制', '占位条目 4 · 报告书写规范', '占位条目 5 · 随访与复查建议'];
const LOREM_OL = ['占位步骤 1 · 检查前准备', '占位步骤 2 · 定位与摆位', '占位步骤 3 · 序列选择', '占位步骤 4 · 图像质量控制', '占位步骤 5 · 后处理与重建'];

/* === 卡片 SVG(从现有文章抠出来) === */
const CARD_MARK_SVG = `<svg class="card__mark-svg" viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.5"/>
  <path d="M 4 16 Q 16 8 28 16" fill="none" stroke="currentColor" stroke-width="0.7"/>
  <path d="M 4 16 Q 16 24 28 16" fill="none" stroke="currentColor" stroke-width="0.7"/>
  <line x1="2" y1="16" x2="30" y2="16" stroke="currentColor" stroke-width="0.4" opacity="0.35"/>
  <circle cx="16" cy="16" r="1.5" fill="currentColor"/>
  <line x1="16" y1="3" x2="16" y2="7" stroke="currentColor" stroke-width="0.4" opacity="0.5"/>
  <line x1="16" y1="25" x2="16" y2="29" stroke="currentColor" stroke-width="0.4" opacity="0.5"/>
</svg>`;

/* === 从 authors.json 取名字/头像 === */
const AUTHORS_DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'data', 'authors.json'), 'utf8'));

/* === 构造单篇 HTML === */
function buildArticle(meta, prev, next, related) {
  const { id, slug, title, excerpt, category, tags, author, date, readTime } = meta;
  const catName = CATS[category].name;
  const catColor = CATS[category].color;
  const dateFolio = fmtDateFolio(date);
  const dateCN = fmtDateCN(date);
  const authorName = AUTHORS_DATA[author].name;
  const authorAvatar = AUTHORS_DATA[author].avatar;

  const tagLinks = tags.map(t => {
    const enc = encodeURIComponent(t);
    return `<a class="tag" href="../articles.html?tag=${enc}">#${t}</a>`;
  }).join('');

  const tagsJSON = JSON.stringify(tags, null, 6).split('\n').map(l => '      ' + l).join('\n');
  const metaJSON = `  {
    "id": ${id},
    "slug": "${slug}",
    "title": "${title}",
    "excerpt": "${excerpt}",
    "category": "${category}",
    "tags": ${tagsJSON},
    "author": "${author}",
    "date": "${date}",
    "readTime": ${readTime},
    "featured": false
  }`;

  /* 上下篇导航 */
  const prevHTML = prev
    ? `<a class="article-nav__item" href="${prev.slug}.html">
          <span class="article-nav__label">更早一篇 · PREV</span>
          <span class="article-nav__title">${prev.title}</span>
        </a>`
    : `<div></div>`;
  const nextHTML = next
    ? `<a class="article-nav__item article-nav__item--next" href="${next.slug}.html">
          <span class="article-nav__label">较新一篇 · NEXT</span>
          <span class="article-nav__title">${next.title}</span>
        </a>`
    : `<div></div>`;

  /* 相关推荐(4 个) */
  const relatedHTML = related.map(r => {
    const rCatName = CATS[r.category].name;
    const rCatColor = CATS[r.category].color;
    const rAuthorName = AUTHORS_DATA[r.author].name;
    return `<a class="card" href="${r.slug}.html" style="--cat-color:${rCatColor}" aria-label="${r.title}">
                <div class="card__head">
                  <span class="card__mark">${CARD_MARK_SVG}</span>
                  <span class="card__kicker">§ ${rCatName}</span>
                  <span class="card__folio">№ ${String(r.id).padStart(2, '0')}</span>
                </div>
                <h3 class="card__title">${r.title}</h3>
                <p class="card__excerpt">${r.excerpt}</p>
                <div class="card__meta">
                  <span class="byline">By <strong>${rAuthorName}</strong></span>
                  <span>·</span>
                  <span>${fmtDateFolio(r.date)}</span>
                  <span>·</span>
                  <span>${r.readTime} min</span>
                </div>
                <span class="card__more">阅读全文</span>
              </a>`;
  }).join('\n              ');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="description" content="${excerpt}">
  <meta name="theme-color" content="#F1E9D6">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23F1E9D6'/%3E%3Ctext x='50' y='72' text-anchor='middle' font-family='Georgia,serif' font-style='italic' font-weight='500' font-size='66' fill='%23A8201A'%3EM%3C/text%3E%3C/svg%3E">
  <link rel="alternate" type="application/rss+xml" title="MR·Q RSS" href="rss.xml">
  <title>${title} · THE MR·Q</title>

  <script type="application/json" id="article-meta">
${metaJSON}
  </script>


  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Fraunces:ital,opsz,wght@0,9..144,300..900;1,9..144,300..900&family=Public+Sans:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">

  <link rel="stylesheet" href="../assets/css/main.css">
  <link rel="stylesheet" href="../assets/css/dark.css">
  <link rel="stylesheet" href="../assets/css/article.css">
</head>
<body>

  <!-- 顶部阅读进度条 -->
  <div class="read-progress" id="readProgress"></div>

  <header class="site-header">
    <div class="container site-header__inner">
      <span class="masthead__meta">
        <span id="mastheadVol">VOL · III</span>
        <span class="masthead__meta-divider"></span>
        <span>EST · MMXXIV</span>
      </span>

      <a class="site-logo" href="../index.html" aria-label="返回首页">
        <span class="site-logo__text">
          <span>MR<em>·</em>Q</span>
          <small>磁共振学刊 · THE MR QUARTERLY</small>
        </span>
      </a>

      <div class="site-header__right">
        <div class="header-search">
          <svg class="header-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input class="header-search__input" type="search" placeholder="搜索文章、标签…" aria-label="搜索">
        </div>

        <button class="theme-toggle" aria-label="切换主题" aria-pressed="false" title="切换主题">
          <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>
          <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
        </button>

        <button class="menu-toggle" aria-label="菜单" aria-expanded="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>

      <nav class="site-nav" aria-label="主导航">
        <a class="site-nav__link" href="../index.html">EDITORIAL</a>
        <a class="site-nav__link" href="../articles.html">ARTICLES</a>
        <a class="site-nav__link" href="../archive.html">ARCHIVE</a>
        <a class="site-nav__link" href="../about.html">COLOPHON</a>
      </nav>
    </div>
  </header>

  <main>
    <div class="container">
      <article class="article-layout" id="articleLayout" data-article-id="${id}">
        <article class="article" id="articleMain">
          <a class="article-header__back" href="javascript:history.length>1?history.back():location.href='articles.html'">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
            <span>返回 ARTICLES</span>
          </a>

          <header class="article-header" id="articleHeader">
      <div class="article-header__kicker">
        <span class="kicker" style="color:${catColor}">§ ${catName}</span>
        <span class="folio">№ ${String(id).padStart(2, '0')}</span>
        <span class="folio">${dateFolio}</span>

      </div>
      <h1 class="article-header__title">${title}</h1>
      <p class="article-header__deck">${excerpt}</p>
      <div class="article-header__meta">
        <div class="article-header__meta-item">
          <span class="avatar">${authorAvatar}</span>
          <span>By <strong>${authorName}</strong></span>
        </div>
        <div class="article-header__meta-item">
          <span class="folio">${dateCN}</span>
        </div>
        <div class="article-header__meta-item">
          <span class="folio">${readTime} 分钟阅读</span>
        </div>
        <div class="article-header__meta-item">
          <a href="../articles.html?cat=${category}" style="color:${catColor};text-decoration:none">§ 所属 · ${catName}</a>
        </div>
      </div></header>

          <div class="article-body" id="articleBody">
          <p class="dropcap">${LOREM_DROPCAP}</p>
          <h2 id="sec-1">一、原理概述</h2>
          <p>${LOREM_PARA}</p>
          <p>${LOREM_PARA}</p>
          <h2 id="sec-2">二、扫描方案与参数</h2>
          <p>${LOREM_PARA}</p>
          <blockquote><p>${LOREM_QUOTE}</p></blockquote>
          <h2 id="sec-3">三、临床要点与常见问题</h2>
          <p>${LOREM_PARA}</p>
          <ul>${LOREM_UL.map(x => `<li>${x}</li>`).join('')}</ul>
          <ol>${LOREM_OL.map(x => `<li>${x}</li>`).join('')}</ol>
          <p>${LOREM_PARA}</p>
        </div>


          <div class="article-tags" id="articleTags">
            <span class="article-tags__label">§ TAGS</span>
            ${tagLinks}
          </div>


          <div class="author-card" id="authorCard">
            <span class="avatar">${authorAvatar}</span>
            <div>
              <div class="author-card__name">${authorName}</div>
              <div class="author-card__role">${catName} · 领域作者</div>
              <div class="author-card__bio">长期从事 MRI 临床应用与教学工作,擅长把复杂原理讲清楚。</div>
            </div>
            <a class="btn btn--ghost btn--sm" href="../articles.html?cat=${category}">查看 ${catName} →</a>
          </div>


          <nav class="article-nav" id="articleNav">${prevHTML}
        ${nextHTML}</nav>


          <section class="article-related" id="articleRelated">
            <div class="article-related__head">
              <span class="article-related__eyebrow">§ RELATED</span>
              <h2 class="article-related__title">相关 <em>阅读</em></h2>
            </div>
            <div class="grid grid-2" id="relatedList">
              ${relatedHTML}
            </div>
          </section>
        </article>


        <aside class="article-toc" id="articleToc" aria-label="文章目录">
          <div class="article-toc__title">文章目录</div>
          <ul>
            <li>
              <a href="#sec-1" data-anchor="sec-1" class="">§ 一、原理概述</a>
            </li>
            <li>
              <a href="#sec-2" data-anchor="sec-2" class="">§ 二、扫描方案与参数</a>
            </li>
            <li>
              <a href="#sec-3" data-anchor="sec-3" class="">§ 三、临床要点与常见问题</a>
            </li>
          </ul>
        </aside>
      </article>
    </div>
  </main>

  <!-- 移动端浮按钮(打开目录) -->
  <button class="article-toc-mobile" id="tocMobileBtn" aria-label="打开目录">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
  </button>

  <!-- 移动端目录抽屉 -->
  <div class="article-toc-drawer" id="tocDrawer" aria-hidden="true">
    <div class="article-toc-drawer__panel">
      <button class="article-toc-drawer__close" id="tocDrawerClose">关闭目录</button>
      <div id="tocMobileContent"></div>
    </div>
  </div>

  <footer class="site-footer">
    <div class="container">
      <div class="site-footer__grid">
        <div class="site-footer__col site-footer__brand">
          <a class="site-logo" href="../index.html">
            <span class="site-logo__text">
              <span>MR<em>·</em>Q</span>
              <small>磁共振学刊</small>
            </span>
          </a>
          <p>系统性整理磁共振成像的物理原理、扫描序列、临床应用与前沿技术,服务于影像医师、技师、研究者与医学生。</p>
          <div class="site-footer__colophon">
            <span class="site-footer__colophon-mark"></span>
            <span>SET IN FRAUNCES &amp; PUBLIC SANS</span>
          </div>
        </div>
        <div class="site-footer__col">
          <h4>站点 · SECTIONS</h4>
          <ul>
            <li><a href="../index.html">EDITORIAL · 卷首</a></li>
            <li><a href="../articles.html">ARTICLES · 全部文章</a></li>
            <li><a href="../archive.html">ARCHIVE · 归档</a></li>
            <li><a href="../about.html">COLOPHON · 版权页</a></li>
          </ul>
        </div>
        <div class="site-footer__col">
          <h4>分类 · DEPARTMENTS</h4>
          <ul>
            <li><a href="articles.html?cat=basics">基础原理</a></li>
            <li><a href="articles.html?cat=sequences">成像序列</a></li>
            <li><a href="articles.html?cat=clinical">临床应用</a></li>
            <li><a href="articles.html?cat=safety">安全规范</a></li>
            <li><a href="articles.html?cat=frontier">前沿技术</a></li>
            <li><a href="articles.html?cat=cases">案例分析</a></li>
          </ul>
        </div>
        <div class="site-footer__col">
          <h4>资源 · RESOURCES</h4>
          <ul>
            <li><a href="rss.xml">RSS · 订阅源</a></li>
            <li><a href="sitemap.xml">SITEMAP · 站点地图</a></li>
            <li><a href="../404.html">找不到内容?</a></li>
          </ul>
        </div>
      </div>
      <div class="site-footer__bottom">
        <div>© <span id="year"></span> THE MR·Q · 内容仅供学习参考,不构成医疗建议。</div>
        <div>Set in <a href="https://fonts.google.com/specimen/Fraunces" rel="noopener">Fraunces</a> &amp; <a href="https://fonts.google.com/specimen/Public+Sans" rel="noopener">Public Sans</a> · Built with 原生 HTML · CSS · JavaScript</div>
      </div>
    </div>
  </footer>

  <script src="../assets/js/common.js"></script>
  <script src="../assets/js/article.js"></script>
</body>
</html>
`;
}

/* === 构造 52 篇元数据 === */
function buildMetas() {
  const metas = [];
  let id = 31;
  for (const cat of CAT_ORDER) {
    for (let i = 0; i < CATS[cat].count; i++) {
      const idx = id - 31; /* 0-based 序号 */
      const slug = `t-${cat}-${id}`;

      /* 标题: "测试文章 №N · {分类名} · 第 k 篇" */
      const title = `测试文章 №${String(id).padStart(2, '0')} · ${CATS[cat].name} · 第 ${i + 1} 篇`;

      /* 摘要:模板化,所有都是 lorem 中文 */
      const excerpt = `[占位文章] ${CATS[cat].name}分类下第 ${i + 1} 篇测试内容,Lorem ipsum dolor sit amet,仅用于验证分页/筛选/搜索/归档等功能的渲染表现。`;

      /* 标签:从分类 tag pool 选 2-3 个,确定性 */
      const pool = CATS[cat].tagPool;
      const t1 = pool[idx % pool.length];
      const t2 = pool[(idx + 3) % pool.length];
      const t3 = idx % 2 === 0 ? pool[(idx + 5) % pool.length] : null;
      const tags = t3 ? [t1, t2, t3] : [t1, t2];

      /* 作者:轮转 */
      const author = AUTHORS[idx % AUTHORS.length];

      /* 日期:每周一 */
      const d = new Date(DATE_START.getTime() + idx * 7 * 86400000);
      const date = d.toISOString().slice(0, 10);

      /* 阅读时间:5-12 分钟,确定性格子 */
      const readTime = 5 + (idx % 8);

      metas.push({ id, slug, title, excerpt, category: cat, tags, author, date, readTime, featured: false });
      id++;
    }
  }
  return metas;
}

/* === 找相关推荐:同分类随机 4 篇(不含自己) === */
function pickRelated(meta, allMetas) {
  const sameCat = allMetas.filter(m => m.category === meta.category && m.id !== meta.id);
  if (sameCat.length >= 4) {
    /* 用 id 偏移做"伪随机"挑选,确定性 */
    const out = [];
    const step = Math.max(1, Math.floor(sameCat.length / 4));
    for (let i = 0; i < 4; i++) out.push(sameCat[(meta.id * 7 + i * step) % sameCat.length]);
    return out;
  }
  /* 同分类不够 4,补其他分类 */
  const others = allMetas.filter(m => m.id !== meta.id);
  const out = [...sameCat];
  let i = 0;
  while (out.length < 4 && i < others.length) {
    if (!out.find(o => o.id === others[i].id)) out.push(others[i]);
    i++;
  }
  return out.slice(0, 4);
}

/* === 主流程 === */
console.log('开始生成 52 篇测试文章…\n');
const metas = buildMetas();
console.log(`  共 ${metas.length} 篇,id 范围 ${metas[0].id} – ${metas.at(-1).id}`);
console.log(`  分类分布:`);
for (const cat of CAT_ORDER) {
  const n = metas.filter(m => m.category === cat).length;
  console.log(`    ${cat.padEnd(12)} ${n} 篇`);
}

const byId = new Map(metas.map(m => [m.id, m]));

let written = 0;
for (const meta of metas) {
  const prev = byId.get(meta.id - 1) || null;
  const next = byId.get(meta.id + 1) || null;
  const related = pickRelated(meta, metas);
  const html = buildArticle(meta, prev, next, related);
  const filePath = path.join(ARTICLES_DIR, `${meta.slug}.html`);
  fs.writeFileSync(filePath, html, 'utf8');
  written++;
}

console.log(`\n✓ 写入 ${written} 个文件到 articles/`);
console.log(`  最早日期: ${metas[0].date}`);
console.log(`  最晚日期: ${metas.at(-1).date}`);
console.log(`  作者分布:`);
const authorCount = {};
for (const m of metas) authorCount[m.author] = (authorCount[m.author] || 0) + 1;
for (const [a, n] of Object.entries(authorCount)) console.log(`    ${a.padEnd(8)} ${n} 篇`);

console.log('\n下一步:');
console.log('  node tools/build_articles.js     # 重生成 manifest.html');
console.log('  python tools/generate_rss.py     # 重生成 rss.xml + sitemap.xml');
