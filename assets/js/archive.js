/* ============================================================
 *  THE MR·Q · 归档页脚本
 *  - 按年-月分组,全部从 window.MRQ.articles
 * ============================================================ */
(function () {
  'use strict';
  const { $, pad2, MRQ } = window.MRQApp;

  const MONTHS = ['一月 · JANUARY','二月 · FEBRUARY','三月 · MARCH','四月 · APRIL',
                 '五月 · MAY','六月 · JUNE','七月 · JULY','八月 · AUGUST',
                 '九月 · SEPTEMBER','十月 · OCTOBER','十一月 · NOVEMBER','十二月 · DECEMBER'];

  function articleURL(a) { return `articles/${a.slug}.html`; }

  function render() {
    const groups = {};
    [...MRQ.articles].sort((a, b) => b.id - a.id).forEach(a => {
      const [y, m] = (a.date || '0000-00').split('-');
      if (!groups[y]) groups[y] = {};
      if (!groups[y][m]) groups[y][m] = [];
      groups[y][m].push(a);
    });
    const years = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    const total = MRQ.articles.length;

    $('#archiveTotal').textContent = total;
    $('#archiveYears').textContent = years.length;

    const toc = $('#archiveToc');
    toc.innerHTML = `
      <span class="archive-toc__label">快速跳转 · JUMP TO:</span>
      ${years.map(y => {
        const count = Object.values(groups[y]).reduce((s, arr) => s + arr.length, 0);
        const yearNum = parseInt(y, 10);
        const roman = yearNum > 2023 ? ['I','II','III','IV','V','VI','VII','VIII','IX','X'][yearNum - 2024] || yearNum - 2023 : yearNum - 2023;
        return `<a href="#year-${y}">${y} <small>· ${count} 篇 · VOL ${roman}</small></a>`;
      }).join('')}`;

    const wrap = $('#archiveContent');
    wrap.innerHTML = years.map(y => {
      const months = Object.keys(groups[y]).sort((a, b) => b.localeCompare(a));
      const yearCount = months.reduce((s, m) => s + groups[y][m].length, 0);
      return `
        <section class="archive-year reveal" data-delay="1" id="year-${y}">
          <div class="archive-year__head">
            <span class="archive-year__num">${y}</span>
            <span class="archive-year__count">VOL · ${parseInt(y,10) - 2023 >= 1 ? ['I','II','III','IV','V','VI','VII','VIII','IX','X'][parseInt(y,10) - 2024] || parseInt(y,10) - 2023 : 'I'}<br>共 ${yearCount} 篇</span>
          </div>
          ${months.map(m => `
            <div class="archive-month">
              <div class="archive-month__head">
                <span class="archive-month__num">${MONTHS[parseInt(m, 10) - 1]}</span>
                <span class="archive-month__count">· ${groups[y][m].length} 篇</span>
              </div>
              <div class="archive-list">
                ${groups[y][m].map(a => {
                  const cat = MRQ.getCategory(a.category);
                  const catName = cat ? cat.name : '未分类';
                  const color = cat ? cat.color : 'var(--amber)';
                  return `
                    <a class="archive-item" href="${articleURL(a)}">
                      <span class="archive-item__date">№ ${pad2(a.id)} · ${escapeHTML(a.date || '')}</span>
                      <span class="archive-item__title">${escapeHTML(a.title)}</span>
                      <span class="archive-item__cat" style="color:${color}">§ ${escapeHTML(catName)}</span>
                    </a>`;
                }).join('')}
              </div>
            </div>`).join('')}
        </section>`;
    }).join('');
  }

  function escapeHTML(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  async function init() {
    if (!$('#archiveContent')) return;
    document.getElementById('year').textContent = new Date().getFullYear();
    await MRQ.ready;
    render();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
