/* ============================================================
 *  THE MR·Q · 文章页增强脚本
 *  - 启动时 fetch manifest,找到当前文章(按路径里的 slug)
 *  - 桌面 TOC 滚动高亮 / 移动端 TOC 浮动按钮 + 抽屉
 *  - 阅读进度条
 *  - 文章正文本身已经在 HTML 里硬编码,JS 只做交互增强
 * ============================================================ */
(function () {
  'use strict';
  const { $, $$, debounce, MRQ } = window.MRQApp;

  const articleEl = document.getElementById('articleLayout');
  if (!articleEl) return;

  /* 从当前 URL 抽 slug */
  const slug = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');

  /* ---------- 阅读进度条 ---------- */
  const bar = $('#readProgress');
  function bindProgress() {
    if (!bar) return;
    const update = () => {
      const doc = document.documentElement;
      const h = doc.scrollHeight - doc.clientHeight;
      const pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', debounce(update, 100));
    update();
  }

  /* ---------- TOC 滚动高亮 ---------- */
  function bindTocHighlight() {
    const headings = $$('#articleBody h2[id], #articleBody h3[id]');
    if (headings.length === 0) return;

    const setActiveAnchor = (anchor) => {
      $$('a[data-anchor]').forEach(a => a.classList.toggle('is-active', a.dataset.anchor === anchor));
    };

    const obs = new IntersectionObserver(entries => {
      const visible = entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) setActiveAnchor(visible[0].target.id);
    }, { rootMargin: '-100px 0px -70% 0px', threshold: 0 });
    headings.forEach(h => obs.observe(h));
  }

  /* ---------- TOC 抽屉开关 ---------- */
  function bindDrawer() {
    const btn = $('#tocMobileBtn');
    const drawer = $('#tocDrawer');
    const close = $('#tocDrawerClose');
    if (!btn || !drawer) return;
    btn.addEventListener('click', () => {
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
    });
    const closeDrawer = () => {
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
    };
    if (close) close.addEventListener('click', closeDrawer);
    drawer.addEventListener('click', e => { if (e.target === drawer) closeDrawer(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

    /* TOC 链接点击:平滑跳转 + 关闭抽屉 */
    $$('a[data-anchor]').forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        const target = document.getElementById(a.dataset.anchor);
        if (target) {
          const top = target.getBoundingClientRect().top + window.scrollY - 100;
          window.scrollTo({ top, behavior: 'smooth' });
          closeDrawer();
        }
      });
    });
  }

  /* 文章页 fetch manifest 用 fetchJSON(自动补偿深度) */
  function articleManifestURL() {
    return 'articles/manifest.html';
  }
  function articleDataURL(name) {
    return `assets/data/${name}`;
  }

  /* 入口:manifest 加载完再启动增强 */
  async function init() {
    await MRQ.ready;
    /* 在 MRQ.articles 里确认这篇文章存在(404 防护) */
    const article = MRQ.bySlug.get(slug);
    if (!article && slug) {
      /* 文章找不到,manifest 还没收录(刚加的还没重新跑脚本) → 静默继续 */
    }
    bindProgress();
    bindTocHighlight();
    bindDrawer();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
