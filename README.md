# MRI 磁共振成像专题站

一个使用 **最原始的 HTML + CSS + JavaScript** 写成的磁共振成像（MRI）知识专题站。
零构建工具、零依赖、零框架 —— 双击 `index.html` 即可在浏览器中运行。

> 设计风格:医疗专业蓝白风
> 文章数量:30 篇已发布(metadata 真实,正文 lorem 占位;覆盖 6 个分类,5 页分页;另有 52 篇压测用占位文章,带 noindex 不发布)
> 兼容:Chrome / Edge / Firefox / Safari 现代版本

---

## 目录结构

```
shiyanmri/
├── index.html              # 首页
├── articles.html           # 文章列表(分页 + 筛选 + 搜索)
├── article.html            # 文章详情(通过 ?id=N 加载)
├── archive.html            # 文章归档(按年月分组)
├── about.html              # 关于我们
├── 404.html                # 404 页面
│
├── rss.xml                 # RSS 2.0 订阅源(82 条)
├── sitemap.xml             # 站点地图(87 个 URL)
├── robots.txt              # 爬虫规则
│
├── generate-rss.ps1        # 一键重新生成 rss.xml 的脚本
├── README.md               # 本文件
│
└── assets/
    ├── css/
    │   ├── main.css        # 主样式(重置 + 变量 + 排版 + 布局 + 组件)
    │   ├── dark.css        # 暗色模式覆盖
    │   └── article.css     # 文章详情页专用样式
    │
    ├── js/
    │   ├── data.js         # 内嵌 manifest(82 条)+ 字典,运行时按 slug 自动过滤占位(file:// 协议下用,避免 fetch 限制)
    │   ├── common.js       # 通用脚本(主题 / 导航 / 搜索 / 卡片渲染)
    │   ├── home.js         # 首页脚本
    │   ├── articles.js     # 列表页脚本(分页 / 筛选 / 搜索)
    │   ├── article.js      # 详情页脚本(进度条 / 目录 / 上下篇)
    │   └── archive.js      # 归档页脚本
    │
    └── img/                # 预留图片目录(当前未使用,封面用 CSS 渐变占位)
```

---

## 功能特性

- ✅ **首页**:Hero 搜索、统计面板、精选文章、最新文章、分类入口、订阅 CTA
- ✅ **文章列表**:`?q=` 关键词 / `?cat=` 分类 / `?tag=` 标签三重筛选 + 重置
- ✅ **分页系统**:10 篇/页,带首页 / 末页 / 省略号 / 当前页高亮
- ✅ **文章详情**:阅读进度条、浮动目录(桌面) / 抽屉(移动)、上下篇、相关推荐、标签
- ✅ **归档页**:按年 / 月分组,顶部年份快捷跳转
- ✅ **关于页**:站点使命、团队、联系、友链
- ✅ **404 页面**:大数字 + 搜索 + 推荐链接
- ✅ **暗色模式**:跟随系统或手动切换,localStorage 记忆
- ✅ **响应式**:手机 / 平板 / 桌面三档
- ✅ **无障碍**:`aria-*` 属性、键盘导航、`prefers-reduced-motion` 支持
- ✅ **SEO**:`sitemap.xml` / `robots.txt` / `rss.xml` / Open Graph / canonical

---

## 本地预览

### 方式 1:任意静态服务器(推荐)

```bash
# Python 3
python -m http.server 8000

# Node.js (需先 npm i -g http-server)
http-server -p 8000

# PowerShell (Windows 自带)
# IIS 或任意 web 工具都可以
```

然后浏览器打开 <http://localhost:8000>。

### 方式 2:直接打开(部分功能受限)

直接双击 `index.html` 即可。**但**:
- ES module / 绝对路径资源会失败
- 部分浏览器对 `file://` 的 fetch 有限制
- 暗色模式、主题跟随仍可工作
- 列表/详情/归档/搜索/分页 均可工作(都是本地 JS,不需要 fetch)

---

## 部署

这是纯静态站点,扔到任何静态托管即可:

| 平台 | 操作 |
|------|------|
| GitHub Pages | push 到 `gh-pages` 分支 |
| Vercel / Netlify | 直接拖拽文件夹 |
| Nginx / Apache | 上传到 web 根目录 |
| 对象存储 (OSS / S3) | 开启静态网站托管 |

部署前请将 `data.js` 中 `rss.xml` / `sitemap.xml` / `robots.txt` / `article.html` 内涉及
的 `https://mri-station.example/` 替换为真实域名,然后重新跑 `generate-rss.ps1`。

---

## 如何添加一篇文章

1. 打开 `assets/js/data.js`
2. 在 `ARTICLES` 数组末尾追加一条:
   ```js
   { id: 31, slug: 'your-slug', title: '新文章标题',
     excerpt: '一句话摘要(出现在列表和卡片中)。',
     category: 'basics',                // 必须是 CATEGORIES 中已定义的 id
     tags: ['标签1', '标签2'],
     author: AUTHORS.editor,            // 必须是 AUTHORS 中已定义
     date: '2026-07-01',
     readTime: 8,
     featured: false,                    // 可选,true 则进首页精选
     content: buildContent(31, 6)       // 6 段左右的内容
   }
   ```
3. (可选)若新增分类,在 `CATEGORIES` 里加一项
4. (可选)重新跑 `generate-rss.ps1` 刷新 RSS / sitemap

`content` 数组支持的元素类型:

```js
{ type: 'p',     text: '段落' }
{ type: 'h2',    text: '二级标题' }
{ type: 'h3',    text: '三级标题' }
{ type: 'quote', text: '引用块' }
{ type: 'list',  items: ['列表项1', '列表项2'] }
{ type: 'ol',    items: ['有序项1', '有序项2'] }
```

---

## 浏览器兼容性

| 浏览器 | 最低版本 |
|--------|----------|
| Chrome / Edge | 90+ |
| Firefox | 88+ |
| Safari | 14+ |

使用了以下现代特性(均有降级):
- `backdrop-filter`(顶栏毛玻璃)
- CSS `clamp()`(流式字号)
- `IntersectionObserver`(目录高亮)
- CSS Grid + `aspect-ratio`
- `localStorage`(主题记忆)

---

## 已知限制

- 搜索是**纯前端**,文章量大时会卡(目前 30 篇纯前端搜索仍可接受,接近 200+ 才考虑 fuzzy / 分词)
- 评论、点赞、订阅邮件等需要后端的功能未实现
- 文章内容是 lorem 占位 + 骨架小标题,正式上线前需替换为真实内容
- 没有图片资源,封面用 CSS 渐变文字占位(可换成 `<img>`)

---

## 许可

代码部分可自由使用与修改;文章内容仅供学习参考,**不构成任何医疗建议**。
