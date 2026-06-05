/* ============================================================
 *  THE MR·Q · 列表页脚本
 *  - URL: ?q= / ?cat= / ?tag= / ?page=
 *  - 渲染筛选条 / 列表 / 分页
 *  - 数据从 window.MRQ.articles
 * ============================================================ */
(function () {
  'use strict';
  const { $, $$, debounce, escapeHTML, getQuery, setQuery, pad2, MRQ } = window.MRQApp;

  const PAGE_SIZE = 10;
  const state = {
    q:    getQuery('q')    || '',
    cat:  getQuery('cat')  || '',
    tag:  getQuery('tag')  || '',
    page: Math.max(1, parseInt(getQuery('page'), 10) || 1),
  };

  function articleURL(a) { return `articles/${a.slug}.html`; }

  function applyFilter() {
    let list = MRQ.articles;
    if (state.cat) list = list.filter(a => a.category === state.cat);
    if (state.tag) list = list.filter(a => (a.tags || []).includes(state.tag));
    if (state.q) {
      const k = state.q.toLowerCase();
      list = list.filter(a => {
        const cat = MRQ.getCategory(a.category);
        const hay = [
          a.title, a.excerpt,
          cat ? cat.name : '',
          ...(a.tags || []),
          ((MRQ.getAuthor(a.author) || {}).name) || a.author || '',
        ].join(' ').toLowerCase();
        return hay.includes(k);
      });
    }
    return [...list].sort((a, b) => b.id - a.id);
  }

  function renderCatFilters() {
    const list = Object.values(MRQ.categories);
    $('#catFilters').innerHTML = `
      <button class="tag ${!state.cat ? 'is-active' : ''}" data-cat="">全部 · ALL</button>
      ${list.map(c => `
        <button class="tag ${state.cat === c.id ? 'is-active' : ''}" data-cat="${c.id}">§ ${escapeHTML(c.name)}</button>
      `).join('')}`;
  }

  function renderTagFilters() {
    const counts = new Map();
    MRQ.articles.forEach(a => (a.tags || []).forEach(t => counts.set(t, (counts.get(t) || 0) + 1)));
    const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14);
    $('#tagFilters').innerHTML = `
      <button class="tag ${!state.tag ? 'is-active' : ''}" data-tag="">全部 · ALL</button>
      ${tags.map(([t, n]) => `
        <button class="tag ${state.tag === t ? 'is-active' : ''}" data-tag="${escapeHTML(t)}">#${escapeHTML(t)} <span class="text-mute">${n}</span></button>
      `).join('')}`;
  }

  function renderHeader() {
    const cat = MRQ.getCategory(state.cat);
    if (state.q) {
      $('#pageTitle').innerHTML = `搜索 · <em>"${escapeHTML(state.q)}"</em>`;
      $('#pageDesc').textContent = '以下是匹配该关键词的所有文章。';
    } else if (state.tag) {
      $('#pageTitle').innerHTML = `标签 · <em>#${escapeHTML(state.tag)}</em>`;
      $('#pageDesc').textContent = '以下是带有该标签的所有文章。';
    } else if (cat) {
      $('#pageTitle').innerHTML = `${escapeHTML(cat.name)}`;
      $('#pageDesc').textContent = cat.desc;
    } else {
      $('#pageTitle').innerHTML = `所有 <em>文章</em>`;
      $('#pageDesc').textContent = '系统梳理磁共振成像的物理原理、序列技术、临床应用与前沿进展,共收录 ' + MRQ.articles.length + ' 篇专题内容。';
    }
  }

  function renderMeta(filteredCount) {
    $('#resultCount').textContent = filteredCount;
    const parts = [];
    if (state.cat)  parts.push(`分类: ${(MRQ.getCategory(state.cat) || {}).name || state.cat}`);
    if (state.tag)  parts.push(`标签: #${state.tag}`);
    if (state.q)    parts.push(`关键词: "${state.q}"`);
    $('#activeFilters').textContent = parts.length ? '· ' + parts.join(' · ') : '';
    $('#resetBtn').hidden = !(state.cat || state.tag || state.q);
  }

  function renderArticleCards(items) {
    return items.map(a => {
      const cat = MRQ.getCategory(a.category);
      const catName = cat ? cat.name : '未分类';
      const catColor = cat ? cat.color : 'var(--amber)';
      const author = (MRQ.getAuthor(a.author) || {}).name || a.author || '';
      const date = (a.date || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, d) => `${y} · ${['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][parseInt(m,10)-1]} · ${parseInt(d,10)}`);
      return `
        <a class="card" href="${articleURL(a)}" style="--cat-color:${catColor}" aria-label="${escapeHTML(a.title)}">
          <div class="card__head">
            <span class="card__mark"><svg class="card__mark-svg" viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.5"/>
              <path d="M 4 16 Q 16 8 28 16" fill="none" stroke="currentColor" stroke-width="0.7"/>
              <path d="M 4 16 Q 16 24 28 16" fill="none" stroke="currentColor" stroke-width="0.7"/>
              <line x1="2" y1="16" x2="30" y2="16" stroke="currentColor" stroke-width="0.4" opacity="0.35"/>
              <circle cx="16" cy="16" r="1.5" fill="currentColor"/>
            </svg></span>
            <span class="card__kicker">§ ${escapeHTML(catName)}</span>
            <span class="card__folio">№ ${pad2(a.id)}</span>
          </div>
          <h3 class="card__title">${escapeHTML(a.title)}</h3>
          <p class="card__excerpt">${escapeHTML(a.excerpt)}</p>
          <div class="card__meta">
            <span class="byline">By <strong>${escapeHTML(author)}</strong></span>
            <span>·</span>
            <span>${escapeHTML(date)}</span>
            <span>·</span>
            <span>${a.readTime} min</span>
          </div>
          <span class="card__more">阅读全文</span>
        </a>`;
    }).join('');
  }

  function renderList(paged) {
    const wrap = $('#articleList');
    if (paged.items.length === 0) {
      wrap.innerHTML = `
        <div class="empty" style="grid-column: 1 / -1">
          <div class="empty__title">未找到匹配的文章</div>
          <div class="empty__desc">尝试更换关键词,或重置筛选条件</div>
          <button class="btn btn--ghost btn--sm" onclick="document.getElementById('resetBtn').click()">重置筛选</button>
        </div>`;
      return;
    }
    wrap.innerHTML = renderArticleCards(paged.items);
  }

  function paginate(list, page, size) {
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / size));
    const cur = Math.min(Math.max(1, page), totalPages);
    const start = (cur - 1) * size;
    return {
      items: list.slice(start, start + size),
      page: cur, pageSize: size, total, totalPages,
      hasPrev: cur > 1, hasNext: cur < totalPages,
    };
  }

  function renderPagination(paged) {
    const wrap = $('#pagination');
    if (paged.totalPages <= 1) {
      wrap.innerHTML = `<span class="pagination__info">共 ${paged.total} 篇 · 单页全部展示</span>`;
      return;
    }
    const { page, totalPages, total, hasPrev, hasNext } = paged;
    const pages = new Set([1, totalPages, page - 1, page, page + 1, page - 2, page + 2]);
    const sorted = [...pages].filter(p => p >= 1 && p <= totalPages).sort((a, b) => a - b);
    const items = [];
    items.push(`<button class="pagination__btn" data-page="${page - 1}" ${hasPrev ? '' : 'disabled'}>← 上一页</button>`);
    let prev = 0;
    for (const p of sorted) {
      if (p - prev > 1) items.push('<span class="pagination__ellipsis">…</span>');
      items.push(`<button class="pagination__btn ${p === page ? 'is-active' : ''}" data-page="${p}">${pad2(p)}</button>`);
      prev = p;
    }
    items.push(`<button class="pagination__btn" data-page="${page + 1}" ${hasNext ? '' : 'disabled'}>下一页 →</button>`);
    items.push(`<span class="pagination__info">共 ${total} 篇 · 第 ${pad2(page)} / ${pad2(totalPages)} 页</span>`);
    wrap.innerHTML = items.join('');
    $$('button[data-page]', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.page, 10);
        if (!p || p === state.page) return;
        state.page = p;
        syncURL();
        render();
        const header = $('.page-header');
        if (header) header.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function syncURL() {
    setQuery({
      q:    state.q    || null,
      cat:  state.cat  || null,
      tag:  state.tag  || null,
      page: state.page > 1 ? state.page : null,
    });
  }

  function render() {
    const filtered = applyFilter();
    const paged = paginate(filtered, state.page, PAGE_SIZE);
    if (paged.page !== state.page) state.page = paged.page;
    renderHeader();
    renderCatFilters();
    renderTagFilters();
    renderMeta(filtered.length);
    renderList(paged);
    renderPagination(paged);
    syncURL();
  }

  function bind() {
    const mainInput = $('#searchInput');
    if (mainInput) {
      mainInput.value = state.q;
      mainInput.addEventListener('input', debounce(() => {
        state.q = mainInput.value.trim();
        state.page = 1;
        render();
      }, 220));
    }
    $('#catFilters').addEventListener('click', e => {
      const btn = e.target.closest('button[data-cat]');
      if (!btn) return;
      state.cat = btn.dataset.cat;
      state.page = 1;
      render();
    });
    $('#tagFilters').addEventListener('click', e => {
      const btn = e.target.closest('button[data-tag]');
      if (!btn) return;
      state.tag = btn.dataset.tag;
      state.page = 1;
      render();
    });
    $('#resetBtn').addEventListener('click', () => {
      state.q = ''; state.cat = ''; state.tag = ''; state.page = 1;
      if (mainInput) mainInput.value = '';
      render();
    });
  }

  async function init() {
    if (!$('#articleList')) return;
    document.getElementById('year').textContent = new Date().getFullYear();
    await MRQ.ready;
    bind();
    render();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
