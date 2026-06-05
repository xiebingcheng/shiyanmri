/* ============================================================
 *  THE MR·Q · 通用脚本
 *
 *  架构变化(data.js 已删):
 *  - 文章元数据统一在 articles/manifest.html 内
 *  - 分类/作者字典在 assets/data/{categories,authors}.json
 *  - 启动时并发 fetch 这 3 份数据 → window.MRQ
 *  - listing 页面用 window.MRQ.articles 渲染列表/归档/精选/最新
 *  - 文章页:用 fetch('articles/manifest.html') + 按 slug 找到自己
 *  - article.js 仍是增强脚本(TOC 高亮、进度条、抽屉)
 * ============================================================ */
(function () {
  'use strict';

  /* ---------- URL / data 助手 ---------- */
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  function debounce(fn, wait = 200) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function escapeHTML(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function getQuery(name) {
    return new URLSearchParams(location.search).get(name);
  }
  function setQuery(params) {
    const usp = new URLSearchParams(location.search);
    Object.entries(params).forEach(([k, v]) => {
      if (v == null || v === '' || v === false) usp.delete(k);
      else usp.set(k, v);
    });
    const q = usp.toString();
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
  }

  const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  function formatDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${y} 年 ${parseInt(m, 10)} 月 ${parseInt(d, 10)} 日`;
  }
  function formatDateFolio(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    return `${y} · ${MONTHS[parseInt(m, 10) - 1]} · ${parseInt(d, 10)}`;
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function toRoman(n) {
    if (n <= 0 || n > 30) return String(n);
    const map = [[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
    let r = '';
    for (const [v, s] of map) { while (n >= v) { r += s; n -= v; } }
    return r;
  }

  /* ---------- 路径解析 ----------
   *  页面可能在根目录(index/articles/archive/about)或 articles/ 子目录(文章页)
   *  fetch 用相对路径会自动 resolve 到当前页面的相对位置,所以我们
   *  只需要让调用方传"相对根"的路径,fetchJSON 内部做深度补偿。
   *
   *  例子:
   *    fetchResolved('articles/manifest.html')   ← 任何页面都这么写
   *    fetchResolved('assets/data/categories.json')  ← 任何页面都这么写
   *  fetchResolved 内部根据 location.pathname 自动补 ../ 前缀(在 articles/ 里时) */
  function depthPrefix() {
    return location.pathname.indexOf('/articles/') >= 0 ? '../' : '';
  }
  function fetchResolved(relPath) {
    return fetch(depthPrefix() + relPath, { cache: 'no-cache' });
  }

  /* ---------- fetch 助手 ----------
   *  - 普通 .json 文件:fetch().then(r => r.json())
   *  - .html 包 <script type="application/json">:parse JSON from script
   *  - 路径参数传"相对根目录"的路径即可,自动补当前页面深度 */
  async function fetchJSON(relPath) {
    const r = await fetchResolved(relPath);
    if (!r.ok) throw new Error(`fetch ${relPath} → ${r.status}`);
    const ct = r.headers.get('content-type') || '';
    if (ct.includes('json')) return r.json();
    /* 解析 .html 里的 <script type="application/json"> */
    const text = await r.text();
    const m = text.match(/<script\s+type="application\/json"\s+id="([^"]+)"\s*>([\s\S]*?)<\/script>/);
    if (!m) throw new Error(`No JSON script block in ${relPath}`);
    return JSON.parse(m[2]);
  }

  /* 暴露 fetchJSON 助手给其它脚本用 */
  window.MRQFetch = { fetchJSON };

  /* ---------- 全站字典 + 文章清单 加载器 ----------
   *  暴露成 window.MRQ, 字段:
   *    articles:   [...]            30 条文章元数据 (id 倒序)
   *    byId:       Map<id, article>
   *    bySlug:     Map<slug, article>
   *    categories: { basics: {...}, ... }
   *    authors:    { lin: {...}, ... }
   *    getCategory: function
   *    getAuthor:   function
   *    articleURL:  function
   */
  const MRQ = { ready: null };

  MRQ.ready = (async function loadAll() {
    let manifest, categories, authors;
    /* 优先用内嵌数据(由 tools/build_data_js.js 生成,assets/js/data.js 暴露
     * window.__MRQ_DATA__)。这样 file:// 协议下双击也能用,不需要起 server。
     * 否则降级到 fetch(server 部署时走这条)。 */
    if (window.__MRQ_DATA__) {
      ({ manifest, categories, authors } = window.__MRQ_DATA__);
    } else {
      [manifest, categories, authors] = await Promise.all([
        fetchJSON('articles/manifest.html'),
        fetchJSON('assets/data/categories.json'),
        fetchJSON('assets/data/authors.json'),
      ]);
    }
    const byId   = new Map(manifest.map(a => [a.id, a]));
    const bySlug = new Map(manifest.map(a => [a.slug, a]));
    /* 占位文章(slug 形如 t-{cat}-{id})不出现在列表/归档/搜索中,但仍保留在
     * bySlug/byId 里,这样直接访问占位详情页能正常渲染(同时该页自带 noindex)。 */
    const published = manifest.filter(a => !/^t-[a-z]+-\d+$/.test(a.slug));
    Object.assign(MRQ, {
      articles: published,
      byId, bySlug,
      categories, authors,
      getCategory(id) { return categories[id] || null; },
      getAuthor(id)   { return authors[id]    || null; },
      articleURL(a)    { return `articles/${a.slug}.html`; },
      isPlaceholder(a) { return /^t-[a-z]+-\d+$/.test(a.slug); },
    });
    return MRQ;
  })();

  /* ---------- 卡片渲染 ---------- */
  const CARD_MARK_SVG = `<svg class="card__mark-svg" viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.5"/>
    <path d="M 4 16 Q 16 8 28 16" fill="none" stroke="currentColor" stroke-width="0.7"/>
    <path d="M 4 16 Q 16 24 28 16" fill="none" stroke="currentColor" stroke-width="0.7"/>
    <line x1="2" y1="16" x2="30" y2="16" stroke="currentColor" stroke-width="0.4" opacity="0.35"/>
    <circle cx="16" cy="16" r="1.5" fill="currentColor"/>
    <line x1="16" y1="3" x2="16" y2="7" stroke="currentColor" stroke-width="0.4" opacity="0.5"/>
    <line x1="16" y1="25" x2="16" y2="29" stroke="currentColor" stroke-width="0.4" opacity="0.5"/>
  </svg>`;

  function articleCardHTML(a) {
    const cat = MRQ.getCategory(a.category);
    const catName = cat ? cat.name : '未分类';
    const catColor = cat ? cat.color : 'var(--amber)';
    return `
      <a class="card" href="${MRQ.articleURL(a)}" style="--cat-color:${catColor}" aria-label="${escapeHTML(a.title)}">
        <div class="card__head">
          <span class="card__mark">${CARD_MARK_SVG}</span>
          <span class="card__kicker">§ ${escapeHTML(catName)}</span>
          <span class="card__folio">№ ${pad2(a.id)}</span>
        </div>
        <h3 class="card__title">${escapeHTML(a.title)}</h3>
        <p class="card__excerpt">${escapeHTML(a.excerpt)}</p>
        <div class="card__meta">
          <span class="byline">By <strong>${escapeHTML((a.author && (MRQ.getAuthor(a.author) || {}).name) || a.author || '')}</strong></span>
          <span>·</span>
          <span>${formatDateFolio(a.date)}</span>
          <span>·</span>
          <span>${a.readTime} min</span>
        </div>
        <span class="card__more">阅读全文</span>
      </a>`;
  }

  function articleMiniCardHTML(a) {
    const cat = MRQ.getCategory(a.category);
    const catName = cat ? cat.name : '未分类';
    const catColor = cat ? cat.color : 'var(--amber)';
    return `
      <a class="card card--mini" href="${MRQ.articleURL(a)}" style="--cat-color:${catColor}">
        <div class="card__folio" style="color: ${catColor}">№ ${pad2(a.id)}</div>
        <div class="card__body">
          <span class="card__kicker">§ ${escapeHTML(catName)}</span>
          <h4 class="card__title">${escapeHTML(a.title)}</h4>
          <div class="card__meta">
            <span>${formatDateFolio(a.date)}</span>
            <span>·</span>
            <span>${a.readTime} min</span>
          </div>
        </div>
      </a>`;
  }

  /* ---------- 主题 ---------- */
  function detectInitialTheme() {
    const saved = localStorage.getItem('mri.theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(theme) {
    document.body.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    const btn = $('.theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', theme === 'dark');
      btn.title = theme === 'dark' ? '切换到亮色' : '切换到暗色';
    }
  }
  function bindTheme() {
    applyTheme(detectInitialTheme());
    const btn = $('.theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = document.body.classList.contains('dark') ? 'light' : 'dark';
      localStorage.setItem('mri.theme', next);
      applyTheme(next);
    });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
      if (localStorage.getItem('mri.theme')) return;
      applyTheme(e.matches ? 'dark' : 'light');
    });
  }

  /* ---------- 移动端导航 ---------- */
  function bindNav() {
    const header = $('.site-header');
    const toggle = $('.menu-toggle');
    if (!header || !toggle) return;
    toggle.addEventListener('click', () => {
      header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', header.classList.contains('is-open'));
    });
    $$('.site-nav__link, .header-search__input', header).forEach(el => {
      el.addEventListener('click', () => header.classList.remove('is-open'));
    });
    const path = location.pathname.split('/').pop() || 'index.html';
    $$('.site-nav__link').forEach(a => {
      const href = (a.getAttribute('href') || '').split('?')[0];
      if (href === path) a.classList.add('is-active');
    });
  }

  /* ---------- 顶部搜索 ---------- */
  function bindSearch() {
    const input = $('.header-search__input');
    if (!input) return;
    const form = input.closest('form') || input.parentElement;
    const submit = e => {
      if (e) e.preventDefault();
      const q = input.value.trim();
      if (!q) return;
      location.href = 'articles.html?q=' + encodeURIComponent(q);
    };
    if (form.tagName === 'FORM') form.addEventListener('submit', submit);
    else input.addEventListener('keydown', e => { if (e.key === 'Enter') submit(e); });
    if (location.pathname.endsWith('articles.html')) {
      input.value = getQuery('q') || '';
    }
  }

  /* ---------- 刊头卷号 ---------- */
  function bindMasthead() {
    const el = $('#mastheadVol');
    if (!el) return;
    const year = new Date().getFullYear();
    const volume = Math.max(1, year - 2023);
    el.textContent = `VOL · ${toRoman(volume)}`;
  }

  /* ---------- 入场动画:全部用 CSS,无 JS ---------- */
  function bindReveal() {
    /* 保留入口以兼容老代码,实际动画由 CSS @keyframes 完成 */
  }

  /* ---------- 3D 倾斜 ----------
   *  绑 .card / .cat-card / .value-card / .team-card / .friend-link / .archive-item
   *  通过 MutationObserver 接管 JS 后期注入的卡 */
  function bind3DTilt() {
    const SELECTOR = '.card, .cat-card, .value-card, .team-card, .friend-link, .archive-item';
    const MAX_DEG = 4;
    const bind = (el) => {
      if (el.hasAttribute('data-tilt')) return;
      el.setAttribute('data-tilt', '');
      let raf = null;
      el.addEventListener('mousemove', e => {
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform =
            `perspective(1000px) ` +
            `rotateY(${(x*MAX_DEG).toFixed(2)}deg) ` +
            `rotateX(${(-y*MAX_DEG).toFixed(2)}deg) ` +
            `translateZ(0)`;
        });
      });
      el.addEventListener('mouseleave', () => {
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { el.style.transform = ''; });
      });
    };
    const setup = () => $$(SELECTOR).forEach(bind);
    if (document.readyState === 'complete') setTimeout(setup, 50);
    else window.addEventListener('load', () => setTimeout(setup, 50), { once: true });
    if ('MutationObserver' in window) {
      const mo = new MutationObserver(muts => {
        muts.forEach(m => m.addedNodes.forEach(node => {
          if (node.nodeType !== 1) return;
          if (node.matches && node.matches(SELECTOR)) bind(node);
          if (node.querySelectorAll) node.querySelectorAll(SELECTOR).forEach(bind);
        }));
      });
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- 自定义光标 ----------
   *  桌面:hover 设备才显示 */
  function bindCustomCursor() {
    if (window.matchMedia('(hover: none)').matches) return;
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    document.body.appendChild(cursor);
    let mx = window.innerWidth/2, my = window.innerHeight/2;
    let cx = mx, cy = my, visible = false;
    document.addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      if (!visible) { cursor.classList.add('is-visible'); visible = true; }
    }, { passive: true });
    document.addEventListener('mouseleave', () => {
      cursor.classList.remove('is-visible'); visible = false;
      document.documentElement.classList.remove('has-cursor');
    });
    document.addEventListener('mousedown', () => cursor.classList.add('is-down'));
    document.addEventListener('mouseup',   () => cursor.classList.remove('is-down'));
    const tick = () => {
      cx += (mx - cx) * 0.22;
      cy += (my - cy) * 0.22;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const HOVER_SEL = 'a, button, [role="button"], .card, .tag, .btn, .archive-item, .cat-card, .value-card, .team-card, .friend-link';
    document.addEventListener('mouseover', e => {
      if (!visible) { cursor.classList.add('is-visible'); visible = true; }
      document.documentElement.classList.add('has-cursor');
      if (e.target.closest(HOVER_SEL)) cursor.classList.add('is-hover');
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest(HOVER_SEL)) cursor.classList.remove('is-hover');
    });
  }

  /* ---------- 启动 ---------- */
  function init() {
    bindTheme();
    bindNav();
    bindSearch();
    bindMasthead();
    bindReveal();
    bind3DTilt();
    bindCustomCursor();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ---------- 暴露 ---------- */
  window.MRQApp = {
    init,
    $, $$,
    debounce, escapeHTML,
    formatDate, formatDateFolio,
    getQuery, setQuery,
    toRoman, pad2,
    articleCardHTML, articleMiniCardHTML,
    applyTheme,
    CARD_MARK_SVG,
    get MRQ() { return MRQ; },
  };
})();
