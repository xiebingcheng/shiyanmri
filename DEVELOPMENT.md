# THE MR · Q · 开发与维护手册

> 配套代码的"说明书"。`README.md` 是给读者/访客的,本文是给**写代码的人和将来要改代码的人**的。
>
> 最近一次更新随代码同提交。涉及设计令牌、组件、动效、数据结构、移动端适配、常见陷阱。

---

## 0 · 项目速览

| 项 | 内容 |
|---|---|
| **定位** | 磁共振成像知识专题站,医学期刊编辑风格 (The MR Quarterly) |
| **技术栈** | 纯 HTML + CSS + 原生 JS。**零构建、零依赖、零框架**。双击 `index.html` 即可跑 |
| **页面数** | 6 (index / articles / archive / about / 404) + 82 篇文章(articles/{slug}.html,30 篇已发布 + 52 篇占位) |
| **代码量** | HTML ≈ 2.2MB(82 篇静态文章) · CSS ≈ 87KB · JS ≈ 35KB |
| **数据** | 30 篇已发布 + 52 篇占位(均 lorem 正文,metadata 真实)。**全部元数据存在 `articles/manifest.html` 内的 JSON 里,字典在 `assets/data/{categories,authors}.json`**。占位 slug 形如 `t-{cat}-{id}`,带 noindex 不发布,不出现在列表 / RSS / sitemap |
| **工具脚本** | `tools/build_articles.js`(扫文章 HTML 重汇 manifest) + `tools/generate_rss.py`(读 manifest 生成 rss + sitemap) |
| **主题** | 默认浅色 (Cream Paper Edition),可切深色 (Night Edition),跟随系统 |
| **部署** | 任意静态托管 (GitHub Pages / Vercel / Netlify / 对象存储) |

**设计哲学**:
- 编辑感 > 视觉炫技 —— 像翻一本医学期刊,而不是用 SaaS 模板
- 一个明显记忆点(刊头双横线 + 巨型 display 标题 + FIG 磁极图)
- CSS-only 动效 > JS 动效 —— 没有 IO/load/JS 也能正常显示

---

## 1 · 文件结构

```
shiyanmri/
├── index.html              # 首页 / 卷首语 (hero + 统计 + 精选 + 最新 + 分类 + 订阅)
├── articles.html           # 文章列表 (分页 + 分类筛选 + 标签筛选 + 关键词搜索)
├── article.html            # 老链接重定向 (0 秒跳 articles.html)
├── archive.html            # 归档 (按年-月分组)
├── about.html              # 关于 / 编辑团队 / 友链
├── 404.html                # 缺页
│
├── articles/               # 82 篇真静态文章(30 已发布 + 52 占位)+ 1 个清单
│   ├── manifest.html       # 82 条元数据(占位通过 slug 模式识别)
│   └── ... (共 82 个)
│
├── assets/
│   ├── css/
│   │   ├── main.css        # 设计系统 + 所有组件 + 动效
│   │   ├── dark.css        # body.dark 下的变量覆盖 (Night Edition)
│   │   └── article.css     # 文章详情专用
│   ├── js/
│   │   ├── common.js       # 通用 + 启动时 fetch manifest/categories/authors
│   │   ├── home.js         # 首页:统计/精选/最新/分类
│   │   ├── articles.js     # 列表:筛选/分页
│   │   ├── article.js      # 文章页增强:TOC 高亮/进度条/抽屉
│   │   └── archive.js      # 归档
│   └── data/
│       ├── categories.json # 6 个分类的 id/name/color
│       └── authors.json    # 5 位作者的 id/name/avatar
│
├── tools/
│   ├── build_articles.js   # 扫 articles/*.html → 重生成 manifest
│   └── generate_rss.py     # 读 manifest → 生成 rss.xml + sitemap.xml
│
├── rss.xml / sitemap.xml / robots.txt
├── .nojekyll               # 告诉 GitHub Pages 不要跑 Jekyll
├── .gitignore
├── Makefile                # make build / make serve / make stats
├── README.md
└── DEVELOPMENT.md          # ← 本文件
```

**加载顺序** (固定):
```html
<script src="assets/js/common.js"></script>  <!-- 必须先:暴露 fetchJSON + window.MRQApp -->
<script src="assets/js/{页面}.js"></script>  <!-- 页面脚本,通过 window.MRQApp.MRQ.ready 等数据 -->
```

common.js 在 `init()` 时 `await MRQ.ready`(`Promise.all([manifest, categories, authors])`),所有数据准备好后页面脚本才开始渲染。**没有同步数据,所有元数据从 `fetch()` 异步来。**

---

## 2 · 设计系统

### 2.1 配色 (主令牌,定义在 `main.css :root`)

| 令牌 | 浅色 | 暗色 (Night Edition) | 用途 |
|---|---|---|---|
| `--paper` | `#F5EFE0` | `#131110` | 纸面底色 |
| `--paper-2` | `#E9E0CC` | `#1B1815` | 次级纸面(分隔块) |
| `--ink` | `#1A1612` | `#F0E8D9` | 主文字 |
| `--ink-soft` | `#463E33` | `#B5AB97` | 次级文字 |
| `--ink-mute` | `#756A5B` | `#776C5A` | 三级文字 / 标签 |
| `--rule` | `#1A1612` | `#F0E8D9` | 细线 |
| `--amber` | `#B85C00` | `#E89B3D` | **主点缀**(替代旧版的朱红) |
| `--forest` | `#1E4D38` | `#6FA48A` | 次点缀 |
| `--ochre` | `#C8801D` | `#D9A04A` | 三点缀 |
| `--highlight` | `#F0E0BD` | `#2A2418` | 荧光笔底 |

**类别色** (每个分类的小标记用,仅出现在 kicker / folio / 角标):
```css
--cat-basics:    #2C5F8E;  /* 基础原理 - 深海蓝 */
--cat-sequences: #1F7A7A;  /* 成像序列 - 青绿 */
--cat-clinical:  #2D6A4F;  /* 临床应用 - 林绿 */
--cat-safety:    #B57A2C;  /* 安全规范 - 赭石 */
--cat-frontier:  #6B3FA0;  /* 前沿技术 - 紫 */
--cat-cases:     #B23A48;  /* 案例分析 - 砖红 */
```

### 2.2 字体

```css
--font-display: "Instrument Serif", "Fraunces", "Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", "STSong", Georgia, serif;
--font-body:    "Public Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", "Source Han Sans SC", "Noto Sans CJK SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
--font-mono:    "JetBrains Mono", "SF Mono", "Cascadia Mono", Consolas, monospace;
```

**角色分工**:
- **Instrument Serif** (主 display) —— h1-h6、hero 标题、卡标题、archive 年份、CTA 大字。纤细、编辑感
- **Fraunces** (display 备胎) —— 兜底,当 Instrument Serif 加载失败
- **Public Sans** (body) —— 正文、按钮、UI
- **JetBrains Mono** (data) —— kicker、folio、byline、date、meta、tab

中文:display 走 `Source Han Serif SC` (思源宋体) 兜底,body 走 `Source Han Sans SC` (思源黑体) 兜底。**没有 CJK 字体在线加载** —— 用户系统里没有就用系统默认中文 serif/sans。

### 2.3 间距 / 容器 / 断点

```css
--sp-1: 4px;  --sp-2: 8px;  --sp-3: 12px;
--sp-4: 16px; --sp-5: 24px; --sp-6: 32px;
--sp-7: 56px; --sp-8: 80px; --sp-9: 120px;
--sp-10: 160px;

--container: 1320px;   /* 主容器最大宽度 */
--container-narrow: 720px;  /* 文章正文 */
--container-wide: 1480px;   /* 全文页 */
--gutter: 40px;       /* 容器左右内边距 */
--header-h: 120px;    /* 刊头高度 */
```

**断点**(由宽到窄):
| 宽度 | 用途 |
|---|---|
| `1100px` | grid-3/4 降到 2 列 |
| `1024px` | hero 改单列、文章页 TOC 切抽屉 |
| `900px`  | 刊头改两列(logo + 菜单)/ nav 隐藏 / 卡片全单列 |
| `700px`  | gutter 24→20,section 间距收紧,archive/team 单列 |
| `500px`  | gutter 20→16,page-header 标题固定 32,hero 标题 40-56px |

### 2.4 主题切换

- 按钮在刊头右侧,圆形 `32px`
- 状态存 `localStorage.mri.theme` (`dark` / `light`)
- 初始值:有 localStorage 用 localStorage,否则跟随 `prefers-color-scheme`
- 切换:点按钮 → 写 localStorage → 应用
- 系统切换:仅在用户没手动选过时跟随(`window.matchMedia('(prefers-color-scheme: dark)').addEventListener`)
- 颜色:不是简单 invert,而是 **Night Edition** —— 用 `#131110` 替代 `#F5EFE0`,`#F0E8D9` 替代 `#1A1612`,amber/forest 调暖一档,category 全部提亮

---

## 3 · 排版约定

### 3.1 类型角色

| 角色 | 类名 | 字体 | 样式 | 用法 |
|---|---|---|---|---|
| 大标题 | `display-1` ~ `display-3` | Instrument Serif | 极细,italic 强调 | 巨型场景 |
| 章节标题 | `h1` ~ `h3` | Instrument Serif | 400-500,italic 偶尔 | 标题 |
| 期刊眼 | `kicker` | JetBrains Mono | 11px,uppercase,letter-spacing .18em | "§ I · 基础原理" |
| 期刊条 | `eyebrow` | Instrument Serif italic | 14px | 副标签 |
| 大标 deck | `lead` | Instrument Serif italic | 20-26px | 文章副标/hero 描述 |
| byline | `byline` | Public Sans | 13px | "By 林川 · 8 min" |
| folio | `folio` | JetBrains Mono | 11px,uppercase | "№ 01 · 2024·APR·12" |
| 段首大字 | `.dropcap` | Instrument Serif italic | 5.5em 朱红 | 文章首段首字 |
| 拉引 | `.pullquote` | Instrument Serif italic | 24-36px,上下加横线 | blockquote |

### 3.2 标题层级

| 元素 | 字体大小 | 字重 | italic | optical size |
|---|---|---|---|---|
| `h1` | `clamp(40px, 5.5vw, 68px)` | 400 | 默认 | 144 |
| `h2` | `clamp(28px, 3.5vw, 40px)` | 500 | 默认 | 60 |
| `h3` | `clamp(20px, 2.2vw, 24px)` | 500 | 默认 | 60 |
| hero title | `clamp(48px, 12vw, 156px)` | 400 | em 用 italic | 144 |
| page-header | `clamp(32px, 6vw, 80px)` | 400 | em 用 italic | 144 |

**em 强调**:用 `<em>` 标签包关键词,自动应用 `font-style: italic; color: var(--amber); font-variation-settings: WONK 1`。

### 3.3 容器

```css
.container            /* max-width 1320px, padding-inline 40px */
.container--narrow   /* max-width 720px, 用于文章正文 */
.container--wide     /* max-width 1480px */
```

**强制规则**:
- 所有 `.container` 必须 `box-sizing: border-box`(`*` 已 reset,容器规则也显式声明)
- 所有 `.container` 必须 `min-width: 0` (允许在 grid 中收缩)
- 任何 `.container` 都不能再加 `width` 属性

---

## 4 · 组件库

### 4.1 刊头 `<header class="site-header">`

3 行结构:
1. **meta 行** (`<span class="masthead__meta">`):`VOL · III · EST · MMXXIV`。**移动端隐藏**
2. **brand 行** (`<a class="site-logo">`):`MR·Q` 居中 + 副标 `磁共振学刊 · THE MR QUARTERLY`
3. **actions 行** (`<div class="site-header__right">`):search + theme + menu。**移动端只剩 menu-toggle**
4. **nav 行** (`<nav class="site-nav">`):4 条 section 链接,**移动端默认隐藏**,`.is-open` 时显示

```html
<header class="site-header">
  <div class="container site-header__inner">
    <span class="masthead__meta">
      <span id="mastheadVol">VOL · III</span>
      <span class="masthead__meta-divider"></span>
      <span>EST · MMXXIV</span>
    </span>
    <a class="site-logo" href="index.html">
      <span class="site-logo__text">
        <span>MR<em>·</em>Q</span>
        <small>磁共振学刊 · THE MR QUARTERLY</small>
      </span>
    </a>
    <div class="site-header__right">
      <div class="header-search">...search input...</div>
      <button class="theme-toggle">...moon/sun SVG...</button>
      <button class="menu-toggle">...hamburger SVG...</button>
    </div>
    <nav class="site-nav">...4 links...</nav>
  </div>
</header>
```

**关键约束**:
- `<div class="site-header__right">` **必须**包住 search/theme/menu。漏掉会导致 menu-toggle 事件不绑(被 `querySelector` 命中 wrapper 内的)
- 整个 6 个 HTML 页面刊头**完全相同**(复制粘贴保持一致)
- mobile toggle JS 逻辑在 `common.js bindNav()`,通过 `.is-open` class 切换

### 4.2 卡片系统

**普通卡** `.card`:
- 文字优先,无 cover 图
- 结构:`card__mark`(小磁极 SVG) + `card__head`(kicker + folio) + `card__title` + `card__excerpt` + `card__meta`(byline + 日期) + `card__more`(hover 才显示)
- hover:3D 倾斜(JS)+ 顶 3px 琥珀条 scaleX + 背景变 `--paper-3` + 阅读全文滑入
- 由 `articleCardHTML(a)` 渲染,在 common.js
- 唯一会出 3D 倾斜的卡

**紧凑卡** `.card.card--mini`:仅 32px folio + 标题 + meta,无 excerpt。用于相关推荐侧栏

**精选卡** (home.js `renderFeatured`):同 .card 但 kicker 多了 `§ I · FUNDAMENTALS` 格式,folio 多了 `· FEATURED`

**最新列表项** `.latest-item`:
- 三列 grid: № + 内容 + →
- 文字密集,无 mark
- 边框分隔,hover 整行平移 8px 并加深背景

**分类卡** `.cat-card`:
- 顶 24px×3px 类别色条,hover 时宽度延展到 100%
- 内部:§ 序号 + 名称 + 数量 + 描述 + 阅读更多

**价值卡** `.value-card` (about 页):`§ 01 / 02 / 03` 序号 + 名称 (italic Fraunces) + 描述

**团队卡** `.team-card` (about 页):avatar + italic 名字 + 角色(小标)+ 描述

**友链卡** `.friend-link` (about 页):logo + 名称 + 描述

### 4.3 Hero

两列 grid (1.4fr : 1fr),移动端单列堆叠。

```html
<section class="hero">
  <div class="container">
    <div class="hero__inner">
      <div class="hero__content">...kicker + 标题 + 描述 + 搜索 + 标签...</div>
      <div class="hero__figure-wrap">...磁极 SVG + FIG caption...</div>
    </div>
  </div>
</section>
```

**磁极 SVG** 在 `index.html`,含:
- 外圈(扫描腔)
- 旋转的 B 场曲线(`.hero__field` 80s 线性循环)
- 红色扫描线(`.hero__slice` 7s 上下扫)
- 中心十字
- 脉冲环(`.hero__pulse` 4s 渐扩渐隐)
- 角标文字(`B₀ · 1.5T` 等)

### 4.4 Stats (by the numbers)

`.stats`:4 列 grid,移动端 2 列。每项是 `[数字][单位] + 标签`,数字用 Instrument Serif 64-48px clamp。

### 4.5 分类入口(右栏)/ 部门(about 页)

`.cat-list` / `.value-grid` / `.team-grid` 都是 1px 单线网格,每个 cell 是 hairline 边框,hover 加深背景。

### 4.6 订阅 CTA

`.cta`:黑底 + 朱红 § 强调 + 巨型 italic 标题 + 描述 + 2 个按钮。

### 4.7 文章详情(article.html)

布局:
```
[Breadcrumb]
[Back button]
[Article header: kicker / folio / 标题 / 副标 / byline / meta]
[Article body: drop cap 首段 / h2 / h3 / 引用 / 列表 / 拉引]
[Tags row]
[Author card]
[Prev / Next nav]
[Related: 4 cards in 2-col grid]

[Sticky TOC on right (desktop) / Floating button (mobile)]
[TOC drawer on mobile]
```

**TOC** 通过 `article.js renderToc()` 从 `article.content` 里的 h2/h3 自动提取。

**进度条** `.read-progress`:固定顶部 2px 高的朱红条,scrollY / (docH - vpH) * 100%。

### 4.8 归档(archive.html)

```
[Year 巨号 80-160px]              [共 N 篇 · VOL · III]
[Month "四月 · APRIL"]              [· 3 篇]
[Archive item: № 01 · 2024·APR·12 | 标题 | § 分类]
[Archive item: ...]
```

### 4.9 404

`MISSING PLATE` 风:左 240px 朱红斜体 `404` + 搜索 + 链接,右 NO·SIGNAL 占位 SVG(中心十字 + 失踪扫描线 + 角标 `Fig. ∅`)。

---

## 5 · 动效系统

### 5.1 入场动画(`.reveal`)

**纯 CSS**,**不依赖 JS**:
```css
.reveal {
  animation: reveal-in 900ms var(--ease-out-expo) both;
}
@keyframes reveal-in {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}
.reveal[data-delay="1"] { animation-delay: 80ms; }
/* ... data-delay 1-8 */
```

`animation-fill-mode: both` 保证元素在动画前处于 from 状态、动画后稳定在 to 状态。

**不要**再用 `.js-reveal` 那一套(JS 控制可见性 + IO + 1.5s 兜底)。改用 CSS 后不再有「不显示」问题,任何环境下都能看到内容。

### 5.2 标题分行上滑(`.headline-reveal`)

```css
.headline-reveal {
  display: inline-block;
  overflow: hidden;
  vertical-align: bottom;
  padding-bottom: 0.1em;
}
.headline-reveal > span,
.headline-reveal > em {
  display: inline-block;
  animation: headline-in 1100ms var(--ease-out-expo) both;
}
@keyframes headline-in {
  from { transform: translateY(110%); }
  to   { transform: translateY(0); }
}
.headline-reveal:nth-child(1) > span { animation-delay: 200ms; }
/* ... 1-5 */
```

### 5.3 3D 跟手倾斜(`bind3DTilt`)

绑在 `.card, .cat-card, .value-card, .team-card, .friend-link, .archive-item`。通过 `MutationObserver` 自动接管 JS 后期注入的卡。

```js
const MAX_DEG = 4;
const bind = (el) => {
  el.setAttribute('data-tilt', '');
  el.addEventListener('mousemove', (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1000px) rotateY(${(x*MAX_DEG).toFixed(2)}deg) rotateX(${(-y*MAX_DEG).toFixed(2)}deg) translateZ(0)`;
  });
  el.addEventListener('mouseleave', () => { el.style.transform = ''; });
};
```

`@media (hover: none)` 下整段禁用。手机不会触发。

### 5.4 自定义光标(`bindCustomCursor`)

- 14px 黑圈,跟手 0.22 缓速
- 悬停 `a / button / .card / .tag / .btn` 时放大到 40px + 琥珀底
- 按下缩到 10px 实心
- `@media (max-width: 900px), (hover: none)` 隐藏
- 移动鼠标时给 `<html>` 加 `.has-cursor` → 隐藏系统光标

### 5.5 减弱动效

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    animation-delay: 0ms !important;
    transition-delay: 0ms !important;
  }
  html { scroll-behavior: auto; }
}
```

注意:**不**清空 transform(否则 `.headline-reveal > span` 会卡在 off-screen),只把动画时长压成 0.01ms。

---

## 6 · 数据模型(全部 JSON,无 JS 数据文件)

数据**全在文件里,没有 `data.js`**:
- 82 篇**元数据**在 `articles/manifest.html` 的 `<script type="application/json">` 里
- 6 个**分类字典**在 `assets/data/categories.json`
- 5 个**作者字典**在 `assets/data/authors.json`
- 82 篇文章**正文**在 `articles/{slug}.html`(各文件独立,自包含)

启动时 `common.js` 用 `fetch()` 并发拉这 3 份,解析后塞到 `window.MRQ` 全局。listing 页面用 `await MRQ.ready` 拿到数据后渲染。

### 6.1 文章元数据 (`articles/manifest.html`)

`<script type="application/json" id="articles-manifest">` 内是一个数组,82 条对象:

```json
{
  "id": 1,                                          // 唯一,1-based,稳定
  "slug": "mri-principle-overview",                 // URL 路径 = articles/{slug}.html
  "title": "MRI 磁共振成像:原理概述",                // 必填
  "excerpt": "从氢原子核在外加磁场中的共振现象...",  // 列表卡描述
  "category": "basics",                             // 必填,必须在 categories.json 里
  "tags": ["原理", "物理", "入门"],                  // 可选,用于筛选
  "author": "editor",                               // 必填,author id(去空白匹配 authors.json)
  "date": "2024-04-12",                             // 必填,ISO 格式
  "readTime": 8,                                    // 必填,分钟
  "featured": true,                                 // 可选,首页精选
  "url": "articles/mri-principle-overview.html"     // 由 build_articles.js 注入
}
```

### 6.2 分类字典 (`assets/data/categories.json`)

```json
{
  "basics":    { "id": "basics",    "name": "基础原理", "color": "#2C5F8E" },
  "sequences": { "id": "sequences", "name": "成像序列", "color": "#1F7A7A" },
  "clinical":  { "id": "clinical",  "name": "临床应用", "color": "#2D6A4F" },
  "safety":    { "id": "safety",    "name": "安全规范", "color": "#B57A2C" },
  "frontier":  { "id": "frontier",  "name": "前沿技术", "color": "#6B3FA0" },
  "cases":     { "id": "cases",     "name": "案例分析", "color": "#B23A48" }
}
```

### 6.3 作者字典 (`assets/data/authors.json`)

```json
{
  "editor": { "name": "MRI 编辑部",   "avatar": "编" },
  "lin":    { "name": "林川 主任医师", "avatar": "林" },
  "zhao":   { "name": "赵琦 副主任",   "avatar": "赵" },
  "he":     { "name": "何潇 主治",     "avatar": "何" },
  "wang":   { "name": "王雪 技师长",   "avatar": "王" },
  "chen":   { "name": "陈思 博士",     "avatar": "陈" }
}
```

注意:作者原 `data.js` 里名字带中文之间的奇怪空格(如 "陈 思 博士"),build 脚本做归一化(去空白)后匹配,字典里**写不带空格的**就行。

### 6.4 文章正文 (`articles/{slug}.html`)

每篇是手写完整 HTML,带标准 header/footer(与其他页一样)。结构示例:
```html
<header class="article-header" id="articleHeader">
  <div class="article-header__kicker">
    <span class="kicker">§ 基础原理</span>  <!-- 类别名(中文) -->
    <span class="folio">№ 01</span>
    <span class="folio">2024 · APR · 12</span>
    <span class="badge badge--featured">FEATURED</span>  <!-- 有 featured 才有 -->
  </div>
  <h1>...</h1>
  <p>...</p>
  <div class="article-header__meta">...</div>
</header>

<div class="article-body" id="articleBody">
  <p class="dropcap">首段(自动加首字下沉)...</p>
  <h2 id="sec-1">一、原理概述</h2>
  <p>...</p>
  <h3 id="sec-1-1">子节</h3>
  <blockquote><p>拉引</p></blockquote>
  <ul><li>列表项</li></ul>
  <ol><li>有序项</li></ol>
</div>
```

**支持的块类型**(同原 `content` 数组):
- `<p>` —— 段落
- `<p class="dropcap">` —— 首段首字下沉(可手加或 build 脚本自动加第一段)
- `<h2 id="sec-N">` / `<h3 id="sec-N-M">` —— 章节/子节,TOC 自动收录
- `<blockquote><p>...</p></blockquote>` —— 拉引
- `<ul><li>` / `<ol><li>` —— 列表

**build 脚本会自动在 `<head>` 注入**:
```html
<script type="application/json" id="article-meta">
{ "id": 1, "slug": "...", "category": "basics", ... }
</script>
```
这样单篇文章 HTML 自己描述自己,任何页面 fetch 它都能拿到数据。

### 6.5 `window.MRQ`(取代原 `window.MRI`)

`common.js` 暴露:
```js
MRQ.ready              // Promise,所有数据加载完 resolve
MRQ.articles           // [Article, Article, ...] 按 id 倒序
MRQ.byId               // Map<id, article>
MRQ.bySlug             // Map<slug, article>
MRQ.categories         // 从 categories.json 加载
MRQ.authors            // 从 authors.json 加载
MRQ.getCategory(id)    // 取分类对象
MRQ.getAuthor(id)      // 取作者对象
MRQ.articleURL(a)      // 'articles/{slug}.html'
```

### 6.6 `window.MRQApp`(原 `MRIApp` 改名,语义更准)

```js
MRQApp.$ / $$              // querySelector / querySelectorAll 简写
MRQApp.escapeHTML(s)       // 防 XSS,所有用户内容过这里
MRQApp.formatDate(iso)     // "2024 年 4 月 12 日"
MRQApp.formatDateFolio(iso) // "2024 · APR · 12"
MRQApp.getQuery(name) / setQuery(obj)  // URL 参数读写
MRQApp.toRoman(n)           // 1-30 转罗马数字
MRQApp.pad2(n)             // 补零到 2 位
MRQApp.articleCardHTML(a)   // 渲染普通卡
MRQApp.articleMiniCardHTML(a)  // 渲染紧凑卡
MRQApp.CARD_MARK_SVG       // 小磁极 SVG
MRQApp.applyTheme(t)       // 应用主题
MRQApp.MRQ                 // getter → window.MRQ
```

### 6.7 `window.MRQFetch`(新)

```js
MRQFetch.fetchJSON(relPath) // 通用 fetch+parse:'.json' 直接 parse,'.html' 抽 <script type="application/json">
```

页面里调用 `MRQFetch.fetchJSON('articles/manifest.html')`,common.js 内部根据当前路径自动补偿深度(根目录 / articles/ 子目录)。
MRIApp.init()               // 启动入口
```

---

## 7 · 页面

| 页面 | 文件 | URL 参数 | 关键渲染 |
|---|---|---|---|
| 首页 | `index.html` | 无 | home.js 渲染 stats/featured/latest/categories |
| 列表 | `articles.html` | `?q= &cat= &tag= &page=` | articles.js 过滤+分页+筛选 |
| 详情 | `article.html` | `?id=N` | article.js 按 id 渲染整文 |
| 归档 | `archive.html` | 无 | archive.js 按年-月分组 |
| 关于 | `about.html` | 无 | 内联 JS 渲染 catPreview + teamGrid |
| 404 | `404.html` | 无 | 静态内容 |

**所有页面共用**:
- 刊头 / 版权页 / Google Fonts 链接 / 主题切换
- `common.js` 全部功能(主题、导航、搜索、reveal、3D tilt、自定义光标)

---

## 8 · URL 参数

| 页面 | 参数 | 类型 | 默认 | 说明 |
|---|---|---|---|---|
| articles | `q` | string | `''` | 关键词搜索,匹配 title/excerpt/catName/tags/authorName,大小写不敏感 |
| articles | `cat` | cat id | `''` | 分类筛选 |
| articles | `tag` | string | `''` | 标签筛选 |
| articles | `page` | int≥1 | 1 | 页码,>1 才进 URL |
| article | `id` | int | (无) | 文章 id,无效则渲染 "未找到" 提示 |

`MRIApp.setQuery({q, cat, tag, page})` 用 `history.replaceState` 更新 URL,不刷新页面。

---

## 9 · 移动端适配

### 9.1 断点策略

只在 4 个尺寸切换:
- `1024px`:hero、文章页双栏 → 单列
- `900px`:刊头 3 行 → 2 行(隐藏 search/theme/刊头 meta,留 logo + menu),nav 默认隐藏
- `700px`:卡片 2 列 → 1 列,archive 列表单列,team 单列,gutter 24→20
- `500px`:gutter 20→16,page-header 标题 32px 固定,hero 40-56px

**所有页面共用同一套断点**。

### 9.2 关键修复(踩过的坑)

| 坑 | 修法 |
|---|---|
| `@media (max-width: 900px)` 里硬编码 `padding-inline: 20px` 覆盖 `--gutter` | 删掉,统一走 `var(--gutter)` |
| `.container` 的 `box-sizing` 没生效,导致 `width: 100%` + padding 把容器撑宽 | 显式 `box-sizing: border-box` 兜底 |
| grid 子项默认 `min-width: auto`,长内容顶破列宽 | `.grid > *` 统一 `min-width: 0` |
| 刊头 `masthead__meta` 文字太宽,把 1fr 列撑宽 40px | 移动端 `display: none`,刊头 grid 改 `1fr auto` |
| `article-toc-drawer` 用 `transform: translateX(100%)` 藏在视口外,`getBoundingClientRect` 仍报告存在 | 抽屉自身加 `overflow-x: hidden` |
| 万一有遗漏的子元素溢出 | `html { overflow-x: clip }`(用 `clip` 而不是 `hidden`,这样 `position: sticky` 仍能工作) |
| 桌面 40px gutter 在小屏太宽 | 媒体查询内调小:900→24,700→20,500→16 |

### 9.3 自检脚本

`C:\Users\admin\AppData\Local\Temp\opencode\shoot_mobile.py` 用 Playwright 在 3 个视口(iPhone 14 Pro 390 / 小安卓 360 / iPad 768)对 6 个页面跑横向滚动检查,应全部 `docW == vpW` 且 `hScroll == False`。

---

## 10 · 暗色模式(Night Edition)

实现方式:**变量覆盖**,不是 CSS class 切换主题。

```css
body.dark {
  --paper: #131110;   /* 替代 #F5EFE0 */
  --ink:   #F0E8D9;   /* 替代 #1A1612 */
  --amber: #E89B3D;   /* 略暖 */
  --rule:  #F0E8D9;   /* 文字色,所有细线用它 */
  /* ... */
}
```

`dark.css` **只**做变量覆盖,**不**写新规则。所有组件照常工作,只是颜色变了。

类别色全部提亮一档(对比加深色背景)。自定义光标用 `mix-blend-mode: screen` 适配暗色。

---

## 11 · 增删内容

### 11.1 添加文章

编辑 `assets/js/data.js`:
```js
ARTICLES.push({
  id: 31, slug: 'your-slug', title: '新文章标题',
  excerpt: '一句话摘要。',
  category: 'basics',
  tags: ['标签1', '标签2'],
  author: AUTHORS.editor,
  date: '2026-07-01',
  readTime: 8,
  featured: false,
  content: [
    { type: 'p', text: '开篇段...' },
    { type: 'h2', text: '一、原理概述' },
    { type: 'p', text: '...' },
    // ...
  ]
});
```

id 必须唯一且递增,否则 `?id=N` 会冲突。

### 11.2 添加分类

```js
CATEGORIES.newcat = { id: 'newcat', name: '新分类', desc: '简介', color: '#888888' };
```

在 `about.html` 的 catPreview 区会**自动**出现(渲染遍历 CATEGORIES)。

### 11.3 重新生成 RSS / sitemap

```powershell
.\generate-rss.ps1
```

需要先在脚本里把 `https://mri-station.example/` 替换为真实域名。`assets/js/data.js` 里的 `MRIApp.setQuery` 也可能需要相应调整。

### 11.4 添加作者

```js
AUTHORS.newone = { name: '新作者', avatar: '新' };
```

avatar 字符会显示在圆形头像里,选个有辨识度的汉字。

---

## 12 · 常见陷阱(踩过的坑汇总)

### 12.1 ⚠️ 重复 menu-toggle 按钮

**症状**:菜单按钮看得见但点了没反应。Playwright 报 `resolved to 2 elements`。
**原因**:JS 用 `$('.menu-toggle')` 只绑第一个,如果 wrapper 内外各有一个,用户点的是外层那个没绑事件的。
**预防**:改刊头时 `<div class="site-header__right">` **必须**包住 menu-toggle,且**全站保持一致**。所有 6 个页面应恰好有 1 个 menu-toggle。**改完用 Playwright 数一下**。

### 12.2 ⚠️ `.js-reveal` 模式(已弃用)

**症状**:进场动画不跑,内容永久 opacity:0。
**原因**:用 JS 加 `.js-reveal` class + IO + 1.5s 兜底,任何一环断了(IO 节流、load 慢、广告拦截)就失败。
**预防**:**已改用纯 CSS `@keyframes`**,不要回退到 JS 控制可见性。新加的进场动画用 `.reveal` + `data-delay` 即可。

### 12.3 ⚠️ `.container` 的 `box-sizing` / `width`

**症状**:移动端横向溢出 40px。
**原因**:`@media (max-width: 900px)` 里硬编码 `padding-inline: 20px` 覆盖 `var(--gutter)`;`box-sizing` 不生效。
**预防**:
- `.container` 永远用 `var(--gutter)`,**不要**在 media query 里硬编码
- 显式 `box-sizing: border-box` (虽然 `*` 已 reset,但显式更稳)
- 任何 `.container` 都不加 `width` 属性

### 12.4 ⚠️ Grid 子项溢出

**症状**:长标题/长单词把 grid 列撑宽,导致容器被撑宽,出现横向滚动。
**预防**:
- `.grid > *` 已统一 `min-width: 0`
- 长中文加 `overflow-wrap: break-word; word-break: keep-all;` (keep-all 让中文按词断,不要一字一字断)

### 12.5 ⚠️ article.js 漏导 debounce

**症状**:详情页 JS 报 `debounce is not defined`。
**预防**:article.js 的 destructure 必须包含 `debounce`:
```js
const { $, $$, debounce, escapeHTML, ... } = window.MRIApp;
```

### 12.6 ⚠️ 暗色下的细线

**症状**:深色模式某些边线看不见。
**原因**:深色 `--rule: #F0E8D9` 在某些深色背景上对比不够。
**预防**:写新组件时,边框用 `var(--rule)`,不要写死颜色。暗色适配自动跟随。

### 12.7 ⚠️ 字体内联

不要在组件里写 `font-family: serif;` 或类似。要用 `var(--font-display)` / `var(--font-body)` / `var(--font-mono)`。

---

## 13 · 本地预览

```powershell
cd E:\shiyanmri
python -m http.server 8000
# 浏览器开 http://localhost:8000
```

或直接双击 `index.html`(`file://` 协议),**绝大部分功能正常**:
- ✅ 所有页面、所有交互、所有动效
- ❌ Google Fonts 可能不加载(被 file:// 限制)→ 走系统默认字体
- ❌ 部分浏览器对 `file://` 的 fetch 有限制

### 13.1 自检脚本

`C:\Users\admin\AppData\Local\Temp\opencode\` 下保存了几个 Playwright 验证脚本:

| 脚本 | 用途 |
|---|---|
| `verify.py` | 基础检查:刊头、卡片、TOC、dropcap 等元素都在 |
| `verify_v2.py` | 检查 reveal/tilt/cursor 状态 |
| `shoot.py` | 桌面截图(6 页 × 明暗 = 14 张) |
| `shoot_mobile.py` | 移动端横向滚动检查(3 视口 × 6 页 = 18 次) |
| `test_menu.py` | 菜单按钮点击行为 |

跑前需要先 `python -m http.server 8765`。

---

## 14 · 部署

任意静态托管:

| 平台 | 操作 |
|---|---|
| GitHub Pages | push 到 `gh-pages` 分支 |
| Vercel / Netlify | 拖拽 `shiyanmri/` 目录 |
| Nginx | `cp -r shiyanmri/* /var/www/html/` |
| 对象存储 (OSS / S3) | 开静态网站托管,上传 |

**部署前必改**:
1. `assets/js/data.js` 内的 `getQuery` / `setQuery` 默认会跳 `articles.html?q=...`,无需改
2. `generate-rss.ps1` 内的 `https://mri-station.example/` 替换为真实域名
3. 重跑 `generate-rss.ps1` 刷新 `rss.xml` 和 `sitemap.xml`
4. `<link rel="canonical">` 在每页 head 里(目前没加,如需 SEO 补上)

**不需要构建** —— `index.html` 双击就能跑,部署等同上传文件。

---

## 15 · 排错速查

| 症状 | 原因 | 修法 |
|---|---|---|
| 首页左上角是空白 | `.reveal` 元素在某些环境下 opacity 卡 0 | 已改纯 CSS `@keyframes`,升级即可 |
| 移动端整体被向右挤 40px | 容器被内容撑宽 | 跑 `shoot_mobile.py` 查溢出元素,通常是 grid 子项或刊头 meta |
| 3D 倾斜不工作 | hover 设备被 `@media (hover: none)` 过滤(手机正常) | 桌面用真鼠标;Playwright 用 `dispatchEvent` 测试 |
| 自定义光标不显示 | 视口 ≤ 900px 或触屏 | 这是设计行为,不是 bug |
| 主题切换没反应 | localStorage 被禁用 | 切到 incognito 测 |
| 文章页报 `debounce is not defined` | article.js 漏 destructure | 加 `debounce` 到 destructure |
| 菜单按钮点了没反应 | 有重复的 menu-toggle(典型:wrapper 内外各一) | 数 `.menu-toggle` 数量,删多余 |
| `box-sizing: content-box` 在容器上 | 显式 `border-box` 被 `*` 覆盖(罕见) | 容器规则已显式声明 `box-sizing: border-box` |
| 详情页 TOC 不出现 | `article.content` 里没有 h2/h3 | 加 `<h2>` 块;`<h3>` 会被作为子级收录 |
| 进文章页空白屏 | `?id=N` 找不到文章(id 不存在) | 写 id 时与已有数据查重;404 时回 404.html |

---

## 16 · 路线图(可选的下一阶段)

按优先级:

1. **真实内容** — 替换 82 篇 lorem 占位为真实 MRI 文章(metadata 已是真实,只换正文;占位解除 noindex 的时机:把 slug 从 `t-{cat}-{id}` 改成真实 slug 即可)
2. **文章封面图** — `assets/img/` 目前是空的,加图后 `card__cover` 可以启用
3. **站内搜索升级** — 现在是简单 substring 匹配;可加 fuzzy search / 中文分词
4. **暗色记忆** — 已实现(localStorage);可加「跟随时间」(晚上自动暗)
5. **评论** — 加 Giscus / Utterances 之类的静态评论
6. **PWA** — 加 manifest + service worker,支持离线
7. **i18n** — 现在全中文;可加英文版 `en/` 子目录
8. **阅读时间进度** — 文章页有顶部进度条,可加侧边浮动章节进度
9. **打印样式** — 加 `@media print` 优化打印

---

## 17 · 版本与变更

代码即文档,本文件随代码一起更新。
- **2026-06**:首版手册成文
- 主要设计决策(改用纯 CSS reveal、Instrument Serif 字体、amber+forest 配色、3D 倾斜 + 自定义光标)在 git log 里查 commit message

---

**问维护者的问题**:你打开哪个文件,先看注释;改哪个组件,先看第 4 节「组件库」对应的 HTML 结构;数据从 `data.js` 来,行为从 common.js 起步。复杂动效看第 5 节。改完跑一遍 `shoot_mobile.py` 验移动端、`test_menu.py` 验菜单。
