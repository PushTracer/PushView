/* PushView · 论文精读志 — Shared Site Chrome, Search, Bookmarks, Cite & Mind-Map Studio */
(function () {
  const DATA = window.PUSHVIEW_DATA;
  if (!DATA) return;

  const STORAGE_BOOKMARKS = 'pushview_bookmarks_v1';
  const STORAGE_PROGRESS = 'pushview_progress_v1';

  const rootPrefix = (function () {
    const body = document.body;
    return (body && body.dataset && body.dataset.root) ? body.dataset.root : './';
  })();

  function resolvePath(rel) {
    if (!rel) return '#';
    if (/^https?:\/\//.test(rel) || rel.startsWith('#')) return rel;
    return rootPrefix + rel;
  }

  /* ---------------- LocalStorage State ---------------- */
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch { /* ignore quota / private mode */ }
  }

  const State = {
    getBookmarks() {
      const arr = readJSON(STORAGE_BOOKMARKS, []);
      return Array.isArray(arr) ? arr : [];
    },
    isBookmarked(id) {
      return this.getBookmarks().includes(id);
    },
    toggleBookmark(id) {
      const list = new Set(this.getBookmarks());
      let added = false;
      if (list.has(id)) {
        list.delete(id);
      } else {
        list.add(id);
        added = true;
      }
      writeJSON(STORAGE_BOOKMARKS, Array.from(list));
      syncBookmarkBadges();
      window.dispatchEvent(new CustomEvent('pv:bookmarks-changed', { detail: { id, added, list: Array.from(list) } }));
      return added;
    },
    getProgressMap() {
      return readJSON(STORAGE_PROGRESS, {});
    },
    getProgress(id) {
      const map = this.getProgressMap();
      return Math.max(0, Math.min(100, Number(map[id] || 0)));
    },
    setProgress(id, pct) {
      const map = this.getProgressMap();
      const rounded = Math.max(0, Math.min(100, Math.round(pct)));
      if (rounded > Number(map[id] || 0)) {
        map[id] = rounded;
        writeJSON(STORAGE_PROGRESS, map);
      }
    }
  };

  /* ---------------- Toast ---------------- */
  let toastEl = null;
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'pv-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  /* ---------------- Top Navigation Bar ---------------- */
  const NAV_ITEMS = [
    { key: 'home', label: '论文库', href: 'index.html' },
    { key: 'compare', label: '横向对比', href: 'compare.html' },
    { key: 'mindmaps', label: '导图馆', href: 'mindmaps.html' },
    { key: 'comics', label: '漫画集', href: 'comics.html' }
  ];

  function renderTopbar(activeKey) {
    const mount = document.getElementById('pvTopbarMount');
    if (!mount) return;
    const navHtml = NAV_ITEMS.map((item) => {
      const cls = item.key === activeKey ? 'is-active' : '';
      return `<a href="${resolvePath(item.href)}" class="${cls}">${item.label}</a>`;
    }).join('');

    mount.innerHTML = `
      <div class="pv-topbar" role="banner">
        <div class="pv-topbar-inner">
          <a href="${resolvePath('index.html')}" class="pv-brand" aria-label="返回首页">
            <span class="pv-brand-mark">论</span>
            <span class="pv-brand-text">
              <span class="pv-brand-title">PushView · 论文精读志</span>
              <span class="pv-brand-sub">${DATA.site.subtitle}</span>
            </span>
          </a>

          <nav class="pv-nav" aria-label="主导航">
            ${navHtml}
          </nav>

          <div class="pv-top-actions">
            <button type="button" class="pv-icon-btn" id="pvOpenSearchBtn" aria-label="全站搜索">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <span>搜索</span>
              <span class="pv-kbd">⌘K</span>
            </button>
            <button type="button" class="pv-icon-btn" id="pvOpenSavedBtn" aria-label="我的书单与进度">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
              <span class="pv-bookmark-count is-empty" id="pvBookmarkCount">0</span>
            </button>
            <button type="button" class="pv-menu-btn" id="pvMenuBtn" aria-label="展开导航菜单" aria-expanded="false">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            </button>
          </div>
        </div>
        <nav class="pv-mobile-drawer" id="pvMobileDrawer" aria-label="移动端导航">
          ${navHtml}
        </nav>
      </div>
    `;

    const menuBtn = document.getElementById('pvMenuBtn');
    const drawer = document.getElementById('pvMobileDrawer');
    menuBtn.addEventListener('click', () => {
      const open = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    document.getElementById('pvOpenSearchBtn').addEventListener('click', openSearchModal);
    document.getElementById('pvOpenSavedBtn').addEventListener('click', openSavedModal);
    syncBookmarkBadges();
  }

  function syncBookmarkBadges() {
    const el = document.getElementById('pvBookmarkCount');
    if (!el) return;
    const count = State.getBookmarks().length;
    el.textContent = String(count);
    el.classList.toggle('is-empty', count === 0);
  }

  /* ---------------- Shared Footer ---------------- */
  function renderFooter() {
    const mount = document.getElementById('pvFooterMount');
    if (!mount) return;
    mount.innerHTML = `
      <footer class="pv-footer">
        <div class="pv-footer-inner">
          <div>
            <p class="pv-footer-brand">PushView · 论文精读志</p>
            <p class="pv-footer-desc">${DATA.site.description}</p>
          </div>
          <div class="pv-footer-col">
            <h4>精选论文</h4>
            <ul>
              ${DATA.papers.map((p) => `<li><a href="${resolvePath(p.paths.reader)}">${p.number} · ${p.shortTitle}（${p.date}）</a></li>`).join('')}
            </ul>
          </div>
          <div class="pv-footer-col">
            <h4>站点导航</h4>
            <ul>
              <li><a href="${resolvePath('index.html')}">论文库首页</a></li>
              <li><a href="${resolvePath('compare.html')}">架构与基准对比</a></li>
              <li><a href="${resolvePath('mindmaps.html')}">高清思维导图馆</a></li>
              <li><a href="${resolvePath('comics.html')}">漫画精读 PDF 集</a></li>
              <li><a href="${DATA.site.repoUrl}" target="_blank" rel="noopener">GitHub 仓库 ↗</a></li>
            </ul>
          </div>
        </div>
        <div class="pv-footer-bottom">
          <span>PushTracer / PushView · 静态托管于 GitHub Pages</span>
          <span>数据均整理自原论文与仓库内精读资料 · 零构建依赖</span>
        </div>
      </footer>
    `;
  }

  /* ---------------- Back to Top ---------------- */
  function mountBackToTop() {
    if (document.getElementById('pvBackTop')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'pvBackTop';
    btn.className = 'pv-backtop';
    btn.setAttribute('aria-label', '返回顶部');
    btn.title = '返回顶部';
    btn.textContent = '↑';
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    document.body.appendChild(btn);

    window.addEventListener('scroll', () => {
      btn.classList.toggle('show', window.scrollY > 520);
    }, { passive: true });
  }

  /* ---------------- Copy Helper ---------------- */
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg || '已复制到剪贴板')).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg || '已复制到剪贴板');
    } catch {
      showToast('复制失败，请手动选中复制');
    }
    ta.remove();
  }

  /* ---------------- Shared Modals Container ---------------- */
  let searchModal = null;
  let savedModal = null;
  let citeModal = null;
  let lightboxModal = null;
  let pdfModal = null;

  function lockBody(lock) {
    document.body.style.overflow = lock ? 'hidden' : '';
  }

  function closeAllModals() {
    [searchModal, savedModal, citeModal, lightboxModal, pdfModal].forEach((m) => {
      if (m) m.classList.remove('open');
    });
    lockBody(false);
  }

  /* Global Search Modal (⌘K / Ctrl+K / `/`) */
  function ensureSearchModal() {
    if (searchModal) return searchModal;
    searchModal = document.createElement('div');
    searchModal.className = 'pv-modal';
    searchModal.setAttribute('role', 'dialog');
    searchModal.setAttribute('aria-modal', 'true');
    searchModal.setAttribute('aria-label', '全站搜索');
    searchModal.innerHTML = `
      <div class="pv-modal-panel" style="max-width: 640px;">
        <div class="pv-search-input-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--pv-ink-3);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="search" id="pvGlobalSearchInput" placeholder="搜索论文、章节、公式概念（如 InfoNCE、dVAE、SLERP、FID）..." autocomplete="off">
          <button type="button" class="pv-modal-close" id="pvCloseSearch" aria-label="关闭搜索">×</button>
        </div>
        <div class="pv-search-results" id="pvSearchResults"></div>
        <div class="pv-modal-foot">
          <span>输入关键词即时检索论文 · 章节 · 术语</span>
          <span>Esc 关闭</span>
        </div>
      </div>
    `;
    document.body.appendChild(searchModal);

    const input = searchModal.querySelector('#pvGlobalSearchInput');
    const results = searchModal.querySelector('#pvSearchResults');

    function renderResults(q) {
      const query = (q || '').trim().toLowerCase();
      const paperHits = DATA.papers.filter((p) => {
        if (!query) return true;
        const blob = [p.shortTitle, p.zhTitle, p.enTitle, p.summary, p.categoryLabel, p.chips.join(' '), p.keywords.join(' ')].join(' ').toLowerCase();
        return blob.includes(query);
      });

      const sectionHits = [];
      DATA.papers.forEach((p) => {
        p.sections.forEach((s) => {
          if (query && (s.title.toLowerCase().includes(query) || p.shortTitle.toLowerCase().includes(query))) {
            sectionHits.push({ paper: p, section: s });
          }
        });
      });

      const glossaryHits = DATA.glossary.filter((g) => {
        if (!query) return false;
        return (g.term + ' ' + g.desc + ' ' + g.paperLabel).toLowerCase().includes(query);
      });

      let html = '';
      if (paperHits.length) {
        html += `<div class="pv-search-group-label">论文 (${paperHits.length})</div>`;
        html += paperHits.map((p) => `
          <a class="pv-search-hit" href="${resolvePath(p.paths.reader)}">
            <span>
              <span class="pv-search-hit-title">${p.number} · ${p.shortTitle}：${p.zhTitle}</span>
              <span class="pv-search-hit-sub">${p.date} · ${p.categoryLabel} · ${p.readTime}</span>
            </span>
            <span class="pv-search-badge">精读 →</span>
          </a>
        `).join('');
      }
      if (sectionHits.length) {
        html += `<div class="pv-search-group-label">直达章节 (${sectionHits.length})</div>`;
        html += sectionHits.slice(0, 8).map((h) => `
          <a class="pv-search-hit" href="${resolvePath(h.paper.paths.reader)}#${h.section.id}">
            <span>
              <span class="pv-search-hit-title">${h.section.num} · ${h.section.title}</span>
              <span class="pv-search-hit-sub">位于 ${h.paper.shortTitle}</span>
            </span>
            <span class="pv-search-badge">章节</span>
          </a>
        `).join('');
      }
      if (glossaryHits.length) {
        html += `<div class="pv-search-group-label">核心术语 (${glossaryHits.length})</div>`;
        html += glossaryHits.map((g) => {
          const p = DATA.papers.find((x) => x.id === g.paper);
          return `
            <a class="pv-search-hit" href="${resolvePath(p ? p.paths.reader : 'index.html#glossary')}">
              <span>
                <span class="pv-search-hit-title">${g.term}</span>
                <span class="pv-search-hit-sub">${g.desc.slice(0, 62)}…</span>
              </span>
              <span class="pv-search-badge">${g.paperLabel}</span>
            </a>
          `;
        }).join('');
      }
      if (!query) {
        html += `<div class="pv-search-group-label">快捷页面</div>`;
        html += `
          <a class="pv-search-hit" href="${resolvePath('compare.html')}"><span><span class="pv-search-hit-title">架构与基准横向对比</span><span class="pv-search-hit-sub">MS-COCO FID · 人类盲测 · 12 维表格</span></span><span class="pv-search-badge">对比</span></a>
          <a class="pv-search-hit" href="${resolvePath('mindmaps.html')}"><span><span class="pv-search-hit-title">高清思维导图馆</span><span class="pv-search-hit-sub">支持拖拽平移、无级缩放与结构大纲</span></span><span class="pv-search-badge">导图</span></a>
          <a class="pv-search-hit" href="${resolvePath('comics.html')}"><span><span class="pv-search-hit-title">漫画精读 PDF 图书馆</span><span class="pv-search-hit-sub">按需加载预览或直接下载离线阅读</span></span><span class="pv-search-badge">漫画</span></a>
        `;
      }
      if (!html) {
        html = `<div style="padding:36px 16px;text-align:center;color:var(--pv-ink-3);font-size:13.5px;">未找到与 “${q}” 匹配的内容，试试 InfoNCE、dVAE、SLERP 或 FID。</div>`;
      }
      results.innerHTML = html;
      results.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeAllModals));
    }

    input.addEventListener('input', () => renderResults(input.value));
    searchModal.querySelector('#pvCloseSearch').addEventListener('click', closeAllModals);
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) closeAllModals();
    });
    renderResults('');
    return searchModal;
  }

  function openSearchModal() {
    closeAllModals();
    const m = ensureSearchModal();
    m.classList.add('open');
    lockBody(true);
    setTimeout(() => {
      const inp = m.querySelector('#pvGlobalSearchInput');
      inp.focus();
      inp.select();
    }, 30);
  }

  /* Saved Bookmarks & Progress Modal */
  function openSavedModal() {
    closeAllModals();
    if (!savedModal) {
      savedModal = document.createElement('div');
      savedModal.className = 'pv-modal';
      savedModal.setAttribute('role', 'dialog');
      savedModal.setAttribute('aria-modal', 'true');
      savedModal.setAttribute('aria-label', '我的书单与阅读进度');
      savedModal.innerHTML = `
        <div class="pv-modal-panel" style="max-width: 560px;">
          <div class="pv-modal-head">
            <h3 class="pv-modal-title">我的书单与阅读进度</h3>
            <button type="button" class="pv-modal-close" aria-label="关闭">×</button>
          </div>
          <div class="pv-modal-body" id="pvSavedBody"></div>
          <div class="pv-modal-foot">
            <span>仅保存在当前浏览器本地存储 (localStorage)</span>
            <button type="button" class="pv-btn pv-btn-sm" id="pvClearProgressBtn">清空进度</button>
          </div>
        </div>
      `;
      document.body.appendChild(savedModal);
      savedModal.querySelector('.pv-modal-close').addEventListener('click', closeAllModals);
      savedModal.addEventListener('click', (e) => { if (e.target === savedModal) closeAllModals(); });
      savedModal.querySelector('#pvClearProgressBtn').addEventListener('click', () => {
        writeJSON(STORAGE_PROGRESS, {});
        writeJSON(STORAGE_BOOKMARKS, []);
        syncBookmarkBadges();
        window.dispatchEvent(new CustomEvent('pv:bookmarks-changed', { detail: { list: [] } }));
        renderSaved();
        showToast('已清空本地收藏与阅读进度');
      });
    }

    function renderSaved() {
      const body = savedModal.querySelector('#pvSavedBody');
      const bookmarks = State.getBookmarks();
      body.innerHTML = `
        <div style="display:grid;gap:10px;">
          ${DATA.papers.map((p) => {
            const pct = State.getProgress(p.id);
            const saved = bookmarks.includes(p.id);
            return `
              <div style="padding:14px 16px;background:var(--pv-surface);border:1px solid var(--pv-rule);border-radius:var(--pv-r-sm);display:grid;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <a href="${resolvePath(p.paths.reader)}" style="font-family:var(--pv-serif);font-weight:700;font-size:15px;">${p.number} · ${p.shortTitle}：${p.zhTitle}</a>
                  <span style="font-family:var(--pv-mono);font-size:11px;color:${saved ? 'var(--pv-amber-ink)' : 'var(--pv-ink-3)'};flex-shrink:0;">${saved ? '★ 已收藏' : '未收藏'}</span>
                </div>
                <div style="height:5px;background:var(--pv-muted);border-radius:99px;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:${p.accentHex};"></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--pv-mono);font-size:11px;color:var(--pv-ink-3);">
                  <span>最高阅读进度：${pct}%</span>
                  <a href="${resolvePath(p.paths.reader)}" style="color:var(--pv-ink);font-weight:600;">继续阅读 →</a>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    renderSaved();
    savedModal.classList.add('open');
    lockBody(true);
  }

  /* Citation Modal (BibTeX / APA / Markdown) */
  function openCiteModal(paperId) {
    const paper = DATA.papers.find((p) => p.id === paperId);
    if (!paper) return;
    closeAllModals();
    if (!citeModal) {
      citeModal = document.createElement('div');
      citeModal.className = 'pv-modal';
      citeModal.setAttribute('role', 'dialog');
      citeModal.setAttribute('aria-modal', 'true');
      citeModal.setAttribute('aria-label', '引用该论文');
      citeModal.innerHTML = `
        <div class="pv-modal-panel" style="max-width: 660px;">
          <div class="pv-modal-head">
            <h3 class="pv-modal-title" id="pvCiteTitle">引用论文</h3>
            <button type="button" class="pv-modal-close" aria-label="关闭">×</button>
          </div>
          <div class="pv-modal-body">
            <div class="pv-cite-tabs">
              <button type="button" class="pv-cite-tab is-active" data-fmt="bibtex">BibTeX</button>
              <button type="button" class="pv-cite-tab" data-fmt="apa">APA</button>
              <button type="button" class="pv-cite-tab" data-fmt="md">Markdown 链接</button>
            </div>
            <pre class="pv-cite-pre" id="pvCitePre"></pre>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:14px;">
              <a class="pv-btn pv-btn-sm" id="pvCiteArxiv" href="#" target="_blank" rel="noopener">查看 arXiv 原文 ↗</a>
              <button type="button" class="pv-btn pv-btn-primary pv-btn-sm" id="pvCiteCopyBtn">复制当前格式</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(citeModal);
      citeModal.querySelector('.pv-modal-close').addEventListener('click', closeAllModals);
      citeModal.addEventListener('click', (e) => { if (e.target === citeModal) closeAllModals(); });
    }

    const formats = {
      bibtex: paper.bibtex,
      apa: paper.apa,
      md: `- **[${paper.shortTitle}](${DATA.site.siteUrl}${paper.paths.reader})** — *${paper.enTitle}* (${paper.authorsShort}, ${paper.date}) · [arXiv:${paper.arxiv}](${paper.arxivUrl})`
    };
    let activeFmt = 'bibtex';

    citeModal.querySelector('#pvCiteTitle').textContent = `引用 · ${paper.number} ${paper.shortTitle}`;
    citeModal.querySelector('#pvCiteArxiv').href = paper.arxivUrl;
    const pre = citeModal.querySelector('#pvCitePre');
    const tabs = Array.from(citeModal.querySelectorAll('.pv-cite-tab'));

    function setFmt(fmt) {
      activeFmt = fmt;
      pre.textContent = formats[fmt];
      tabs.forEach((t) => t.classList.toggle('is-active', t.dataset.fmt === fmt));
    }

    tabs.forEach((t) => { t.onclick = () => setFmt(t.dataset.fmt); });
    citeModal.querySelector('#pvCiteCopyBtn').onclick = () => copyText(formats[activeFmt], `已复制 ${activeFmt.toUpperCase()} 引用`);

    setFmt('bibtex');
    citeModal.classList.add('open');
    lockBody(true);
  }

  /* Pan & Zoom Mind Map Lightbox */
  let zoomCtrl = null;
  function createPanZoom(viewport, img, readout) {
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let fitScale = 1;
    let dragging = false;
    let sx = 0, sy = 0, stx = 0, sty = 0;
    let pinchDist = 0, pinchScale = 1;

    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

    function apply(animate) {
      img.style.transition = animate ? 'transform 160ms cubic-bezier(0.2, 0.7, 0.2, 1)' : 'none';
      img.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`;
      if (readout) readout.textContent = `${Math.round(scale * 100)}%`;
    }

    function computeFit(mode) {
      if (!img.naturalWidth || !img.naturalHeight) return;
      const vw = Math.max(100, viewport.clientWidth - 28);
      const vh = Math.max(100, viewport.clientHeight - 28);
      if (mode === 'width') {
        fitScale = vw / img.naturalWidth;
        scale = fitScale;
        tx = 0;
        const scaledH = img.naturalHeight * scale;
        ty = scaledH > vh ? (scaledH - viewport.clientHeight) / 2 + 14 : 0;
      } else if (mode === 'actual') {
        scale = 1;
        tx = 0;
        ty = 0;
      } else {
        fitScale = Math.min(vw / img.naturalWidth, vh / img.naturalHeight);
        scale = fitScale;
        tx = 0;
        ty = 0;
      }
      apply(true);
    }

    function zoomAt(nextScale, cx, cy, animate) {
      const target = clamp(nextScale, 0.12, 3.5);
      if (target === scale) return;
      const rect = viewport.getBoundingClientRect();
      const px = cx - (rect.left + rect.width / 2);
      const py = cy - (rect.top + rect.height / 2);
      const ratio = target / scale;
      tx = px - (px - tx) * ratio;
      ty = py - (py - ty) * ratio;
      scale = target;
      apply(animate);
    }

    function zoomFactor(f) {
      const rect = viewport.getBoundingClientRect();
      zoomAt(scale * f, rect.left + rect.width / 2, rect.top + rect.height / 2, true);
    }

    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      zoomAt(scale * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX, e.clientY, false);
    }, { passive: false });

    viewport.addEventListener('dblclick', (e) => {
      if (scale > fitScale * 1.4) {
        computeFit('height');
      } else {
        zoomAt(Math.max(fitScale * 2.4, 0.55), e.clientX, e.clientY, true);
      }
    });

    viewport.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      sx = e.clientX; sy = e.clientY; stx = tx; sty = ty;
      viewport.classList.add('is-dragging');
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      tx = stx + (e.clientX - sx);
      ty = sty + (e.clientY - sy);
      apply(false);
    });

    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      viewport.classList.remove('is-dragging');
    });

    viewport.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        dragging = true;
        sx = e.touches[0].clientX; sy = e.touches[0].clientY; stx = tx; sty = ty;
      } else if (e.touches.length === 2) {
        dragging = false;
        pinchDist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pinchScale = scale;
      }
    }, { passive: false });

    viewport.addEventListener('touchmove', (e) => {
      if (e.touches.length === 1 && dragging) {
        e.preventDefault();
        tx = stx + (e.touches[0].clientX - sx);
        ty = sty + (e.touches[0].clientY - sy);
        apply(false);
      } else if (e.touches.length === 2 && pinchDist > 0) {
        e.preventDefault();
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        zoomAt(pinchScale * (d / pinchDist), mx, my, false);
      }
    }, { passive: false });

    viewport.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) { dragging = false; pinchDist = 0; }
    });

    return { computeFit, zoomFactor, setImage(src, onReady) {
      img.onload = () => { computeFit('width'); if (onReady) onReady(); };
      img.src = src;
    }};
  }

  function openMindmapModal(paperIdOrSrc, customTitle) {
    closeAllModals();
    const paper = DATA.papers.find((p) => p.id === paperIdOrSrc);
    const src = paper ? resolvePath(paper.paths.mindmapUrl) : paperIdOrSrc;
    const title = paper ? `${paper.number} · ${paper.shortTitle} 思维导图 (${paper.fileSizes.mindmapDim})` : (customTitle || '思维导图预览');

    if (!lightboxModal) {
      lightboxModal = document.createElement('div');
      lightboxModal.className = 'pv-modal';
      lightboxModal.setAttribute('role', 'dialog');
      lightboxModal.setAttribute('aria-modal', 'true');
      lightboxModal.setAttribute('aria-label', '高清思维导图预览');
      lightboxModal.innerHTML = `
        <div class="pv-modal-panel is-wide">
          <div class="pv-modal-head">
            <h3 class="pv-modal-title" id="pvLbTitle">思维导图预览</h3>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <div class="pv-zoom-bar">
                <button type="button" class="pv-zoom-btn" id="pvLbOut" title="缩小">−</button>
                <span class="pv-zoom-readout" id="pvLbReadout">—</span>
                <button type="button" class="pv-zoom-btn" id="pvLbIn" title="放大">+</button>
                <button type="button" class="pv-zoom-btn" id="pvLbFitW" title="适配宽度">适宽</button>
                <button type="button" class="pv-zoom-btn" id="pvLbFitH" title="全览">全览</button>
              </div>
              <a class="pv-btn pv-btn-sm" id="pvLbRaw" href="#" target="_blank" rel="noopener">原图 ↗</a>
              <button type="button" class="pv-modal-close" aria-label="关闭">×</button>
            </div>
          </div>
          <div class="pv-viewport" id="pvLbViewport">
            <img id="pvLbImg" alt="思维导图高清预览">
          </div>
          <div class="pv-modal-foot">
            <span>滚轮缩放 · 拖拽平移 · 双击切换放大/全览 · 手机双指缩放</span>
            <span>默认适宽定位至顶部标题 · Esc 关闭</span>
          </div>
        </div>
      `;
      document.body.appendChild(lightboxModal);
      zoomCtrl = createPanZoom(
        lightboxModal.querySelector('#pvLbViewport'),
        lightboxModal.querySelector('#pvLbImg'),
        lightboxModal.querySelector('#pvLbReadout')
      );
      lightboxModal.querySelector('#pvLbIn').addEventListener('click', () => zoomCtrl.zoomFactor(1.25));
      lightboxModal.querySelector('#pvLbOut').addEventListener('click', () => zoomCtrl.zoomFactor(0.8));
      lightboxModal.querySelector('#pvLbFitW').addEventListener('click', () => zoomCtrl.computeFit('width'));
      lightboxModal.querySelector('#pvLbFitH').addEventListener('click', () => zoomCtrl.computeFit('height'));
      lightboxModal.querySelector('.pv-modal-close').addEventListener('click', closeAllModals);
      lightboxModal.addEventListener('click', (e) => { if (e.target === lightboxModal) closeAllModals(); });
    }

    lightboxModal.querySelector('#pvLbTitle').textContent = title;
    lightboxModal.querySelector('#pvLbRaw').href = src;
    lightboxModal.classList.add('open');
    lockBody(true);
    zoomCtrl.setImage(src);
  }

  /* Comic PDF Preview Modal */
  function openPdfModal(paperId) {
    const paper = DATA.papers.find((p) => p.id === paperId);
    if (!paper) return;
    closeAllModals();
    const src = resolvePath(paper.paths.comicUrl);
    if (!pdfModal) {
      pdfModal = document.createElement('div');
      pdfModal.className = 'pv-modal';
      pdfModal.setAttribute('role', 'dialog');
      pdfModal.setAttribute('aria-modal', 'true');
      pdfModal.setAttribute('aria-label', '漫画 PDF 阅读器');
      pdfModal.innerHTML = `
        <div class="pv-modal-panel is-wide">
          <div class="pv-modal-head">
            <h3 class="pv-modal-title" id="pvPdfTitle">漫画精读 PDF</h3>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <a class="pv-btn pv-btn-sm" id="pvPdfOpen" href="#" target="_blank" rel="noopener">新窗口打开 ↗</a>
              <a class="pv-btn pv-btn-primary pv-btn-sm" id="pvPdfDown" href="#" download>下载 PDF ↓</a>
              <button type="button" class="pv-modal-close" aria-label="关闭">×</button>
            </div>
          </div>
          <div class="pv-modal-body" style="padding:0;background:#26282c;display:flex;flex-direction:column;">
            <iframe id="pvPdfFrame" title="漫画 PDF 预览" style="width:100%;height:100%;border:none;flex:1;background:#26282c;"></iframe>
          </div>
          <div class="pv-modal-foot">
            <span id="pvPdfNote">首次加载可能需要数秒；若手机浏览器无法内嵌预览，请点击右上角「新窗口打开」或「下载 PDF」。</span>
            <span>Esc 关闭</span>
          </div>
        </div>
      `;
      document.body.appendChild(pdfModal);
      pdfModal.querySelector('.pv-modal-close').addEventListener('click', () => {
        pdfModal.querySelector('#pvPdfFrame').src = 'about:blank';
        closeAllModals();
      });
      pdfModal.addEventListener('click', (e) => {
        if (e.target === pdfModal) {
          pdfModal.querySelector('#pvPdfFrame').src = 'about:blank';
          closeAllModals();
        }
      });
    }
    pdfModal.querySelector('#pvPdfTitle').textContent = `${paper.number} · ${paper.shortTitle} 漫画精读 (${paper.fileSizes.comic})`;
    pdfModal.querySelector('#pvPdfOpen').href = src;
    pdfModal.querySelector('#pvPdfDown').href = src;
    pdfModal.querySelector('#pvPdfFrame').src = src;
    pdfModal.classList.add('open');
    lockBody(true);
  }

  /* ---------------- Global Keyboard Shortcuts ---------------- */
  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
      return;
    }
    if (!inInput && e.key === '/' && !document.querySelector('.pv-modal.open')) {
      e.preventDefault();
      openSearchModal();
      return;
    }
    if (e.key === 'Escape') {
      if (pdfModal && pdfModal.classList.contains('open')) {
        pdfModal.querySelector('#pvPdfFrame').src = 'about:blank';
      }
      closeAllModals();
      return;
    }
    if (lightboxModal && lightboxModal.classList.contains('open') && zoomCtrl) {
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomCtrl.zoomFactor(1.25); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomCtrl.zoomFactor(0.8); }
      else if (e.key === '0') { e.preventDefault(); zoomCtrl.computeFit('height'); }
      else if (e.key.toLowerCase() === 'w') { e.preventDefault(); zoomCtrl.computeFit('width'); }
    }
  });

  /* ---------------- Export Public API ---------------- */
  window.PushView = {
    data: DATA,
    state: State,
    resolvePath,
    showToast,
    copyText,
    openSearchModal,
    openSavedModal,
    openCiteModal,
    openMindmapModal,
    openPdfModal,
    createPanZoom,
    closeAllModals,
    init(opts) {
      const o = opts || {};
      renderTopbar(o.activeNav || '');
      renderFooter();
      mountBackToTop();
    }
  };
})();
