/* PushView · 论文精读志 — Unified Paper Reader Shell
 * Enhances each deep-dive page (clip/dall1/dall2) with:
 * - Reading progress bar + localStorage progress persistence
 * - Reader utility bar (breadcrumb, paper switcher, mindmap modal, PDF modal, BibTeX cite, bookmark)
 * - Floating desktop outline TOC with scroll-spy
 * - Prev / Next paper footer pager
 */
(function () {
  const PV = window.PushView;
  if (!PV || !PV.data) return;

  const paperId = document.body.dataset.paperId;
  const idx = PV.data.papers.findIndex((p) => p.id === paperId);
  if (idx === -1) return;
  const paper = PV.data.papers[idx];
  const prevPaper = idx > 0 ? PV.data.papers[idx - 1] : null;
  const nextPaper = idx < PV.data.papers.length - 1 ? PV.data.papers[idx + 1] : null;

  // Mount global topbar & footer
  PV.init({ activeNav: 'home' });

  // Reading progress bar
  const bar = document.createElement('div');
  bar.className = 'pv-read-progress';
  bar.id = 'pvReadProgress';
  document.body.prepend(bar);

  // Reader utility sub-bar
  const subBarMount = document.getElementById('pvReaderBarMount');
  if (subBarMount) {
    const isSaved = PV.state.isBookmarked(paper.id);
    subBarMount.innerHTML = `
      <div class="pv-reader-bar" role="region" aria-label="论文阅读工具栏">
        <div class="pv-reader-bar-inner">
          <div class="pv-breadcrumb">
            <a href="${PV.resolvePath('index.html')}">← 论文库</a>
            <span>/</span>
            <strong style="color:var(--pv-ink);">${paper.number} · ${paper.shortTitle}</strong>
          </div>

          <div class="pv-paper-switcher" aria-label="切换论文">
            ${PV.data.papers.map((p) => `
              <a href="${PV.resolvePath(p.paths.reader)}" class="${p.id === paper.id ? 'is-current' : ''}">${p.number} ${p.shortTitle}</a>
            `).join('')}
          </div>

          <div class="pv-reader-tools">
            <button type="button" class="pv-tool-btn" id="pvToolMindmap">思维导图</button>
            <button type="button" class="pv-tool-btn" id="pvToolPdf">漫画 PDF</button>
            <button type="button" class="pv-tool-btn" id="pvToolCite">引用 BibTeX</button>
            <button type="button" class="pv-tool-btn ${isSaved ? 'is-saved' : ''}" id="pvToolBookmark">${isSaved ? '★ 已收藏' : '☆ 收藏'}</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('pvToolMindmap').addEventListener('click', () => PV.openMindmapModal(paper.id));
    document.getElementById('pvToolPdf').addEventListener('click', () => PV.openPdfModal(paper.id));
    document.getElementById('pvToolCite').addEventListener('click', () => PV.openCiteModal(paper.id));
    const bmBtn = document.getElementById('pvToolBookmark');
    function syncBm() {
      const s = PV.state.isBookmarked(paper.id);
      bmBtn.classList.toggle('is-saved', s);
      bmBtn.textContent = s ? '★ 已收藏' : '☆ 收藏';
    }
    bmBtn.addEventListener('click', () => {
      const added = PV.state.toggleBookmark(paper.id);
      syncBm();
      PV.showToast(added ? `已收藏 ${paper.shortTitle}` : `已取消收藏 ${paper.shortTitle}`);
    });
    window.addEventListener('pv:bookmarks-changed', syncBm);
  }

  // Floating desktop outline TOC
  const toc = document.createElement('aside');
  toc.className = 'pv-outline-toc';
  toc.setAttribute('aria-label', '本篇目录');
  toc.innerHTML = `
    <div class="pv-outline-toc-head">
      <span>本篇目录</span>
      <span id="pvReadPct">0%</span>
    </div>
    <ul class="pv-outline-list">
      ${paper.sections.map((s) => `
        <li><a href="#${s.id}" data-sec="${s.id}"><span class="num">${s.num}</span><span>${s.title}</span></a></li>
      `).join('')}
    </ul>
  `;
  document.body.appendChild(toc);

  const tocLinks = Array.from(toc.querySelectorAll('a[data-sec]'));
  const secEls = paper.sections.map((s) => document.getElementById(s.id)).filter(Boolean);
  const pctLabel = toc.querySelector('#pvReadPct');

  function updateReadingState() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(100, (window.scrollY / docH) * 100));
    bar.style.width = `${pct.toFixed(1)}%`;
    if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;
    PV.state.setProgress(paper.id, pct);

    let activeId = secEls[0] ? secEls[0].id : '';
    const offset = window.scrollY + 180;
    for (const el of secEls) {
      if (el.offsetTop <= offset) activeId = el.id;
    }
    tocLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.sec === activeId));
  }

  window.addEventListener('scroll', updateReadingState, { passive: true });
  updateReadingState();

  // Prev / Next pager footer
  const pagerMount = document.getElementById('pvPagerMount');
  if (pagerMount) {
    const prevHtml = prevPaper
      ? `<a class="pv-pager-card" href="${PV.resolvePath(prevPaper.paths.reader)}">
           <span class="pv-pager-label">← 上一篇</span>
           <span class="pv-pager-title">${prevPaper.number} · ${prevPaper.shortTitle}</span>
           <span class="pv-pager-sub">${prevPaper.zhTitle}</span>
         </a>`
      : `<a class="pv-pager-card" href="${PV.resolvePath('index.html')}">
           <span class="pv-pager-label">← 返回首页</span>
           <span class="pv-pager-title">PushView 论文库</span>
           <span class="pv-pager-sub">浏览全部精读论文与学习路线</span>
         </a>`;

    const nextHtml = nextPaper
      ? `<a class="pv-pager-card is-next" href="${PV.resolvePath(nextPaper.paths.reader)}">
           <span class="pv-pager-label">下一篇 →</span>
           <span class="pv-pager-title">${nextPaper.number} · ${nextPaper.shortTitle}</span>
           <span class="pv-pager-sub">${nextPaper.zhTitle}</span>
         </a>`
      : `<a class="pv-pager-card is-next" href="${PV.resolvePath('compare.html')}">
           <span class="pv-pager-label">融会贯通 →</span>
           <span class="pv-pager-title">架构与基准横向对比</span>
           <span class="pv-pager-sub">一览 CLIP · DALL·E 1 · DALL·E 2 的本质差异</span>
         </a>`;

    pagerMount.innerHTML = `<div class="pv-pager"><div class="pv-pager-grid">${prevHtml}${nextHtml}</div></div>`;
  }
})();
