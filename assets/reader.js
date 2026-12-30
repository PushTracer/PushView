/* PushView · 论文精读志 — Unified Interactive Paper Reader Shell
 * Asynchronously loads paper/collection metadata via PushView.ready() and
 * mounts breadcrumb, collection-aware switcher, dynamic resource buttons,
 * floating outline TOC, reading progress persistence, and prev/next pager.
 */
(function () {
  const PV = window.PushView;
  if (!PV) return;

  const paperId = document.body.dataset.paperId;
  if (!paperId) return;

  // Reading progress bar immediately visible
  const bar = document.createElement('div');
  bar.className = 'pv-read-progress';
  bar.id = 'pvReadProgress';
  document.body.prepend(bar);

  PV.init({ activeNav: 'home' }).then((data) => {
    const paper = PV.getPaper(paperId);
    if (!paper) return;

    const cols = PV.getPaperCollections(paper);
    const primaryCol = cols[0] || null;
    const siblingList = primaryCol
      ? primaryCol.paperIds.map((id) => PV.getPaper(id)).filter(Boolean)
      : data.papers;
    const idx = siblingList.findIndex((p) => p.id === paper.id);
    const prevPaper = idx > 0 ? siblingList[idx - 1] : null;
    const nextPaper = (idx !== -1 && idx < siblingList.length - 1) ? siblingList[idx + 1] : null;

    function siblingHref(p) {
      const inter = PV.getResource(p, 'interactive');
      return inter ? PV.resolveResourceHref(inter) : PV.resolvePath(`paper.html?id=${encodeURIComponent(p.slug)}`);
    }

    const mmRes = PV.getResource(paper, 'mindmap');
    const pdfRes = PV.getResource(paper, ['comic', 'pdf']);

    // Reader utility bar
    const subBarMount = document.getElementById('pvReaderBarMount');
    if (subBarMount) {
      const isSaved = PV.state.isBookmarked(paper.id);
      const switcherHtml = primaryCol && siblingList.length > 1
        ? `<div class="pv-paper-switcher" aria-label="切换合集论文">
            ${siblingList.map((p, i) => `
              <a href="${siblingHref(p)}" class="${p.id === paper.id ? 'is-current' : ''}">${String(i + 1).padStart(2, '0')} ${PV.escapeHtml(p.shortTitle)}</a>
            `).join('')}
          </div>`
        : `<a class="pv-tool-btn" href="${PV.resolvePath(`paper.html?id=${encodeURIComponent(paper.slug)}`)}">论文详情页</a>`;

      subBarMount.innerHTML = `
        <div class="pv-reader-bar" role="region" aria-label="论文阅读工具栏">
          <div class="pv-reader-bar-inner">
            <div class="pv-breadcrumb">
              <a href="${PV.resolvePath('index.html')}">← 论文库</a>
              <span>/</span>
              <a href="${PV.resolvePath(`paper.html?id=${encodeURIComponent(paper.slug)}`)}">${PV.escapeHtml(paper.shortTitle)} 详情</a>
              <span>/</span>
              <strong style="color:var(--pv-ink);">交互精讲</strong>
            </div>

            ${switcherHtml}

            <div class="pv-reader-tools">
              ${mmRes ? `<button type="button" class="pv-tool-btn" id="pvToolMindmap">思维导图</button>` : ''}
              ${pdfRes ? `<button type="button" class="pv-tool-btn" id="pvToolPdf">${PV.escapeHtml(pdfRes.type === 'comic' ? '漫画 PDF' : '论文 PDF')}</button>` : ''}
              <button type="button" class="pv-tool-btn" id="pvToolCite">引用</button>
              <button type="button" class="pv-tool-btn ${isSaved ? 'is-saved' : ''}" id="pvToolBookmark">${isSaved ? '★ 已收藏' : '☆ 收藏'}</button>
            </div>
          </div>
        </div>
      `;

      const mmBtn = document.getElementById('pvToolMindmap');
      if (mmBtn) mmBtn.addEventListener('click', () => PV.openMindmapModal(paper.id));
      const pdfBtn = document.getElementById('pvToolPdf');
      if (pdfBtn) pdfBtn.addEventListener('click', () => PV.openPdfModal(paper.id));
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
    const sections = Array.isArray(paper.sections) ? paper.sections : [];
    let tocLinks = [];
    let secEls = [];
    let pctLabel = null;

    if (sections.length) {
      const toc = document.createElement('aside');
      toc.className = 'pv-outline-toc';
      toc.setAttribute('aria-label', '本篇目录');
      toc.innerHTML = `
        <div class="pv-outline-toc-head">
          <span>本篇目录</span>
          <span id="pvReadPct">0%</span>
        </div>
        <ul class="pv-outline-list">
          ${sections.map((s) => `
            <li><a href="#${PV.escapeHtml(s.id)}" data-sec="${PV.escapeHtml(s.id)}"><span class="num">${PV.escapeHtml(s.num)}</span><span>${PV.escapeHtml(s.title)}</span></a></li>
          `).join('')}
        </ul>
      `;
      document.body.appendChild(toc);
      tocLinks = Array.from(toc.querySelectorAll('a[data-sec]'));
      secEls = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
      pctLabel = toc.querySelector('#pvReadPct');
    }

    function updateReadingState() {
      const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(100, (window.scrollY / docH) * 100));
      bar.style.width = `${pct.toFixed(1)}%`;
      if (pctLabel) pctLabel.textContent = `${Math.round(pct)}%`;
      PV.state.setProgress(paper.id, pct);

      if (secEls.length) {
        let activeId = secEls[0].id;
        const offset = window.scrollY + 150;
        const outline = pctLabel?.closest('.pv-outline-toc');
        const deep = document.getElementById('deep');
        outline?.classList.toggle('sg-visible', !deep || deep.getBoundingClientRect().top < 170);
        for (const el of secEls) {
          if (el.getBoundingClientRect().top + window.scrollY <= offset) activeId = el.id;
        }
        tocLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.sec === activeId));
      }
    }

    let scheduled = false;
    function syncReader() {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; updateReadingState(); });
    }
    window.addEventListener('scroll', syncReader, { passive: true });
    window.addEventListener('resize', syncReader);
    updateReadingState();

    // Prev / Next pager footer
    const pagerMount = document.getElementById('pvPagerMount');
    if (pagerMount) {
      const prevHtml = prevPaper
        ? `<a class="pv-pager-card" href="${siblingHref(prevPaper)}">
             <span class="pv-pager-label">← 上一篇${primaryCol ? ` · ${PV.escapeHtml(primaryCol.title)}` : ''}</span>
             <span class="pv-pager-title">${PV.escapeHtml(prevPaper.shortTitle)}</span>
             <span class="pv-pager-sub">${PV.escapeHtml(prevPaper.title)}</span>
           </a>`
        : `<a class="pv-pager-card" href="${PV.resolvePath('index.html')}">
             <span class="pv-pager-label">← 返回首页</span>
             <span class="pv-pager-title">PushView 论文库</span>
             <span class="pv-pager-sub">浏览全部收录论文与专题合集</span>
           </a>`;

      const nextHtml = nextPaper
        ? `<a class="pv-pager-card is-next" href="${siblingHref(nextPaper)}">
             <span class="pv-pager-label">下一篇${primaryCol ? ` · ${PV.escapeHtml(primaryCol.title)}` : ''} →</span>
             <span class="pv-pager-title">${PV.escapeHtml(nextPaper.shortTitle)}</span>
             <span class="pv-pager-sub">${PV.escapeHtml(nextPaper.title)}</span>
           </a>`
        : `<a class="pv-pager-card is-next" href="${PV.resolvePath(primaryCol ? `collection.html?id=${encodeURIComponent(primaryCol.slug)}` : 'compare.html')}">
             <span class="pv-pager-label">${primaryCol ? '返回合集 →' : '融会贯通 →'}</span>
             <span class="pv-pager-title">${primaryCol ? PV.escapeHtml(primaryCol.title) : '横向对比工作台'}</span>
             <span class="pv-pager-sub">${primaryCol ? '查看合集时间线、对比矩阵与定量基准' : '自由选择多篇论文进行对比'}</span>
           </a>`;

      pagerMount.innerHTML = `<div class="pv-pager"><div class="pv-pager-grid">${prevHtml}${nextHtml}</div></div>`;
    }
  }).catch(() => {});
})();
