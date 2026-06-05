/* ============================================================
 *  THE MR·Q · 首页脚本
 *  - 渲染统计 / 精选 / 最新 / 分类(全部从 window.MRQ.articles 读)
 *  - 等 MRQ.ready resolve 后再渲染
 * ============================================================ */
(function () {
  'use strict';
  const { $, escapeHTML, articleCardHTML, toRoman, pad2, CARD_MARK_SVG, MRQ } = window.MRQApp;

  function articleURL(a) { return `articles/${a.slug}.html`; }

  function renderStats() {
    const articles = MRQ.articles;
    const cats = Object.keys(MRQ.categories).length;
    const totalRead = articles.reduce((s, a) => s + a.readTime, 0);
    const totalHours = Math.round(totalRead / 60 * 10) / 10;
    const authors = new Set(articles.map(a => a.author)).size;

    const items = [
      { num: articles.length, unit: '篇',   label: 'ARTICLES PUBLISHED' },
      { num: cats,             unit: '部',   label: 'DEPARTMENTS' },
      { num: authors,          unit: '位',   label: 'CONTRIBUTORS' },
      { num: totalHours,       unit: '小时', label: 'TOTAL READING TIME' },
    ];
    $('#stats').innerHTML = items.map((it, i) => `
      <div class="stats__item reveal" data-delay="${i + 1}">
        <div class="stats__num">${escapeHTML(String(it.num))}<span class="stats__num-unit">${escapeHTML(it.unit)}</span></div>
        <div class="stats__label">${escapeHTML(it.label)}</div>
      </div>`).join('');
  }

  function renderFeatured() {
    const list = MRQ.articles.filter(a => a.featured);
    $('#featured').innerHTML = list.map((a, i) => {
      const cat = MRQ.getCategory(a.category);
      const catName = cat ? cat.name : '未分类';
      const catColor = cat ? cat.color : 'var(--amber)';
      return `
        <a class="card reveal" data-delay="${i + 1}" href="${articleURL(a)}" style="--cat-color:${catColor}" aria-label="${escapeHTML(a.title)}">
          <div class="card__head">
            <span class="card__mark">${CARD_MARK_SVG}</span>
            <span class="card__kicker">§ ${toRoman(i + 1)} · ${escapeHTML(catName.toUpperCase())}</span>
            <span class="card__folio">№ ${pad2(a.id)} · FEATURED</span>
          </div>
          <h3 class="card__title">${escapeHTML(a.title)}</h3>
          <p class="card__excerpt">${escapeHTML(a.excerpt)}</p>
          <div class="card__meta">
            <span class="byline">By <strong>${escapeHTML((a.author && (MRQ.getAuthor(a.author) || {}).name) || a.author || '')}</strong></span>
            <span>·</span>
            <span>${escapeHTML((a.date || '').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1 · ' + ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][parseInt('$2',10)-1] + ' · $3'))}</span>
            <span>·</span>
            <span>${a.readTime} min read</span>
          </div>
          <span class="card__more">阅读全文 →</span>
        </a>`;
    }).join('');
  }

  function renderLatest() {
    const list = [...MRQ.articles].sort((a, b) => b.id - a.id).slice(0, 6);
    $('#latest').innerHTML = list.map((a, i) => {
      const cat = MRQ.getCategory(a.category);
      const catName = cat ? cat.name : '未分类';
      const catColor = cat ? cat.color : 'var(--amber)';
      return `
        <a class="latest-item reveal" data-delay="${i + 1}" href="${articleURL(a)}">
          <div class="latest-item__cover" style="color:${catColor}">
            <span class="folio">${pad2(a.id)}</span>
          </div>
          <div class="latest-item__body">
            <span class="latest-item__kicker" style="color:${catColor}">§ ${escapeHTML(catName)}</span>
            <h4 class="latest-item__title">${escapeHTML(a.title)}</h4>
            <div class="latest-item__meta">
              <span>By <strong>${escapeHTML((a.author && (MRQ.getAuthor(a.author) || {}).name) || a.author || '')}</strong></span>
              <span>·</span>
              <span>${escapeHTML(a.date)}</span>
              <span>·</span>
              <span>${a.readTime} min</span>
            </div>
          </div>
          <span class="latest-item__arrow">→</span>
        </a>`;
    }).join('');
  }

  function renderCategories() {
    const list = Object.values(MRQ.categories).map(cat => ({
      ...cat, count: MRQ.articles.filter(a => a.category === cat.id).length
    }));
    const NAMES_EN = {
      basics: 'I · FUNDAMENTALS',
      sequences: 'II · SEQUENCES',
      clinical: 'III · CLINICAL',
      safety: 'IV · SAFETY',
      frontier: 'V · FRONTIER',
      cases: 'VI · CASE STUDIES',
    };
    $('#categories').innerHTML = list.map((cat, i) => `
      <a class="cat-card reveal" data-delay="${i + 1}" href="articles.html?cat=${cat.id}" style="--cat-color:${cat.color}">
        <div class="cat-card__head">
          <span class="cat-card__name">${escapeHTML(cat.name)}</span>
          <span class="cat-card__count">${cat.count} 篇</span>
        </div>
        <p class="cat-card__desc">${escapeHTML(cat.desc)}</p>
        <span class="cat-card__more">§ ${NAMES_EN[cat.id] || cat.id} →</span>
      </a>`).join('');
  }

  async function init() {
    if (!$('#stats')) return;
    document.getElementById('year').textContent = new Date().getFullYear();
    await MRQ.ready;
    renderStats();
    renderFeatured();
    renderLatest();
    renderCategories();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
