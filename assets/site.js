/* PushView · 论文精读志 — Data-Driven Shared Runtime
 * Fetches data/papers.json & data/collections.json once via PushView.ready()
 * and powers navigation, ⌘K search, bookmarks, auto-generated SVG covers,
 * citation modal, pan/zoom mind-map lightbox, PDF modal, and Markdown notes.
 */
(function () {
  const STORAGE_BOOKMARKS = 'pushview_bookmarks_v1';
  const STORAGE_PROGRESS = 'pushview_progress_v1';

  const rootPrefix = (function () {
    const body = document.body;
    return (body && body.dataset && body.dataset.root) ? body.dataset.root : './';
  })();

  const ACCENTS = {
    slate:  { key: 'slate',  hex: '#1f4e5f', soft: '#e7f0f3', bar: '#1f4e5f', ink: '#1f4e5f', bg: '#f3f6f7', grid: '#dce5e8' },
    amber:  { key: 'amber',  hex: '#b87600', soft: '#f7ebd0', bar: '#f2b705', ink: '#785008', bg: '#fbf7ec', grid: '#ece2c8' },
    pine:   { key: 'pine',   hex: '#2b6e52', soft: '#e6f2ec', bar: '#2b6e52', ink: '#2b6e52', bg: '#f1f7f4', grid: '#d4e4dc' },
    terra:  { key: 'terra',  hex: '#b84a39', soft: '#faeae7', bar: '#b84a39', ink: '#8f3325', bg: '#fbf3f1', grid: '#edd8d3' },
    indigo: { key: 'indigo', hex: '#39487d', soft: '#ebeff8', bar: '#39487d', ink: '#2c3863', bg: '#f2f4fa', grid: '#d8deee' },
    plum:   { key: 'plum',   hex: '#6c3b5c', soft: '#f5ebf2', bar: '#6c3b5c', ink: '#572d49', bg: '#f9f2f6', grid: '#e8d6e1' }
  };
  const ACCENT_KEYS = Object.keys(ACCENTS);

  const RESOURCE_META = {
    interactive: { label: '交互精讲', short: '交互' },
    mindmap:     { label: '思维导图', short: '导图' },
    comic:       { label: '漫画 PDF', short: '漫画' },
    pdf:         { label: '论文 PDF', short: 'PDF' },
    slides:      { label: '幻灯片',   short: 'Slides' },
    video:       { label: '讲解视频', short: '视频' },
    code:        { label: '代码仓库', short: '代码' },
    notes:       { label: '精读笔记', short: '笔记' },
    link:        { label: '扩展链接', short: '链接' }
  };

  function getAccent(name, fallbackSeed) {
    if (name && ACCENTS[name]) return ACCENTS[name];
    if (fallbackSeed) {
      let sum = 0;
      const s = String(fallbackSeed);
      for (let i = 0; i < s.length; i++) sum += s.charCodeAt(i);
      return ACCENTS[ACCENT_KEYS[sum % ACCENT_KEYS.length]];
    }
    return ACCENTS.slate;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function encodeRelPath(rel) {
    if (!rel) return '';
    if (/^https?:\/\//i.test(rel)) return rel;
    return rel.split('/').map((seg) => encodeURIComponent(seg)).join('/');
  }

  function resolvePath(rel) {
    if (!rel) return '#';
    if (/^https?:\/\//i.test(rel) || rel.startsWith('#')) return rel;
    return rootPrefix + rel;
  }

  function resolveResourceHref(res) {
    if (!res) return '#';
    if (res.url) return res.url;
    if (res.path) return resolvePath(encodeRelPath(res.path));
    return '#';
  }

  function isExternalResource(res) {
    return Boolean(res && res.url && /^https?:\/\//i.test(res.url));
  }

  /* ---------------- Safe Lightweight Markdown Renderer ---------------- */
  function renderInlineMd(escaped) {
    return escaped
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function renderMarkdown(md) {
    const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let inCode = false;
    let codeBuf = [];
    let listType = '';

    function closeList() {
      if (listType) {
        out.push(`</${listType}>`);
        listType = '';
      }
    }

    for (const rawLine of lines) {
      if (rawLine.trim().startsWith('```')) {
        if (!inCode) {
          closeList();
          inCode = true;
          codeBuf = [];
        } else {
          out.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
          inCode = false;
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(rawLine);
        continue;
      }

      const line = rawLine.trimEnd();
      if (!line.trim()) {
        closeList();
        continue;
      }
      const hMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        closeList();
        const lvl = hMatch[1].length;
        out.push(`<h${lvl}>${renderInlineMd(escapeHtml(hMatch[2]))}</h${lvl}>`);
        continue;
      }
      const bqMatch = line.match(/^>\s+(.+)$/);
      if (bqMatch) {
        closeList();
        out.push(`<blockquote>${renderInlineMd(escapeHtml(bqMatch[1]))}</blockquote>`);
        continue;
      }
      const ulMatch = line.match(/^[-*]\s+(.+)$/);
      if (ulMatch) {
        if (listType !== 'ul') { closeList(); listType = 'ul'; out.push('<ul>'); }
        out.push(`<li>${renderInlineMd(escapeHtml(ulMatch[1]))}</li>`);
        continue;
      }
      const olMatch = line.match(/^\d+\.\s+(.+)$/);
      if (olMatch) {
        if (listType !== 'ol') { closeList(); listType = 'ol'; out.push('<ol>'); }
        out.push(`<li>${renderInlineMd(escapeHtml(olMatch[1]))}</li>`);
        continue;
      }
      closeList();
      out.push(`<p>${renderInlineMd(escapeHtml(line))}</p>`);
    }
    if (inCode) out.push(`<pre><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
    closeList();
    return out.join('\n');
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
      if (list.has(id)) list.delete(id);
      else { list.add(id); added = true; }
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

  /* ---------------- Async Data Loading ---------------- */
  let dataCache = null;
  let dataPromise = null;
  let activeNavKey = '';

  function loadData() {
    if (dataPromise) return dataPromise;
    dataPromise = Promise.all([
      fetch(resolvePath('data/papers.json')).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} 读取 data/papers.json 失败`);
        return r.json();
      }),
      fetch(resolvePath('data/collections.json')).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} 读取 data/collections.json 失败`);
        return r.json();
      })
    ]).then(([papersPayload, collectionsPayload]) => {
      const papers = Array.isArray(papersPayload.papers) ? papersPayload.papers : [];
      const collections = Array.isArray(collectionsPayload.collections) ? collectionsPayload.collections : [];
      const glossary = [];
      for (const p of papers) {
        if (Array.isArray(p.glossary)) {
          for (const g of p.glossary) {
            glossary.push({
              term: g.term,
              desc: g.desc,
              paper: p.id,
              paperLabel: p.shortTitle,
              domain: p.domain
            });
          }
        }
      }
      dataCache = {
        site: papersPayload.site || {
          name: 'PushView',
          title: '论文精读志',
          subtitle: 'Paper Sharing Archive',
          description: '多领域经典与前沿论文精读分享站点。',
          repoUrl: 'https://github.com/PushTracer/PushView',
          siteUrl: 'https://pushtracer.github.io/PushView/'
        },
        stats: papersPayload.stats || {
          totalPapers: papers.length,
          totalCollections: collections.length,
          totalDomains: new Set(papers.map((p) => p.domain)).size,
          totalResources: papers.reduce((acc, p) => acc + (p.resources ? p.resources.length : 0), 0),
          domains: {},
          years: {},
          tags: {},
          resourceCounts: {}
        },
        papers,
        collections,
        glossary
      };
      renderTopbar(activeNavKey);
      renderFooter();
      return dataCache;
    }).catch((err) => {
      console.error('[PushView] 数据加载失败：', err);
      const hint = `
        <div class="pv-banner-error" role="alert">
          <h2>无法加载论文索引数据</h2>
          <p>请确认站点是通过 HTTP 服务访问（而不是直接双击 <code>file://</code> 打开），且已运行 <code>node scripts/build-index.mjs</code> 生成 <code>data/papers.json</code> 与 <code>data/collections.json</code>。</p>
          <p>本地预览命令：<code>node scripts/serve.mjs 8000</code> 或 <code>python -m http.server 8000</code></p>
          <p style="font-family:var(--pv-mono);font-size:11.5px;color:var(--pv-ink-3);margin-bottom:0;">错误详情：${escapeHtml(err.message)}</p>
        </div>
      `;
      const target = document.querySelector('main') || document.body;
      if (target && !target.querySelector('.pv-banner-error')) {
        target.insertAdjacentHTML('afterbegin', hint);
      }
      throw err;
    });
    return dataPromise;
  }

  function getPaper(id) {
    if (!dataCache) return null;
    return dataCache.papers.find((p) => p.id === id || p.slug === id) || null;
  }

  function getCollection(id) {
    if (!dataCache) return null;
    return dataCache.collections.find((c) => c.id === id || c.slug === id) || null;
  }

  function getResources(paper, type) {
    if (!paper || !Array.isArray(paper.resources)) return [];
    const types = Array.isArray(type) ? type : [type];
    return paper.resources.filter((r) => types.includes(r.type));
  }

  function getResource(paper, type) {
    return getResources(paper, type)[0] || null;
  }

  function getPaperCollections(paper) {
    if (!dataCache || !paper) return [];
    const ids = new Set(paper.collections || []);
    return dataCache.collections.filter((c) => ids.has(c.id) || (c.paperIds || []).includes(paper.id));
  }

  /* ---------------- Auto Cover SVG Generator ---------------- */
  function renderAutoCoverSvg(paper) {
    const ac = getAccent(paper.accent, paper.slug || paper.domain);
    const gid = `pv-ag-${String(paper.slug || 'x').replace(/[^a-z0-9]/gi, '')}`;
    const shortRaw = String(paper.shortTitle || paper.title || 'PAPER');
    const shortDisp = shortRaw.length > 16 ? shortRaw.slice(0, 15) + '…' : shortRaw;
    const fontSize = shortDisp.length > 12 ? 26 : (shortDisp.length > 8 ? 32 : 38);
    const subText = [paper.year || '', paper.org || '', paper.domain || ''].filter(Boolean).join(' · ');
    const tags = (paper.tags || []).slice(0, 3);
    let tagSvg = '';
    let x = 28;
    for (const t of tags) {
      const label = String(t).slice(0, 10);
      const w = Math.max(54, label.length * 11 + 18);
      if (x + w > 452) break;
      tagSvg += `<rect x="${x}" y="208" width="${w}" height="24" rx="3" fill="${ac.soft}" stroke="${ac.hex}" stroke-width="1"/>`;
      tagSvg += `<text x="${x + w / 2}" y="224" text-anchor="middle" font-family="Noto Sans SC, sans-serif" font-size="10.5" font-weight="600" fill="${ac.ink}">${escapeHtml(label)}</text>`;
      x += w + 8;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" fill="none" role="img" aria-label="${escapeHtml(paper.title)} 封面">
      <rect width="480" height="270" fill="${ac.bg}"/>
      <pattern id="${gid}" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="${ac.grid}" stroke-width="0.7"/></pattern>
      <rect width="480" height="270" fill="url(#${gid})"/>
      <rect x="28" y="34" width="424" height="1" fill="${ac.hex}" opacity="0.22"/>
      <rect x="28" y="54" width="10" height="10" rx="2" fill="${ac.bar}"/>
      <text x="46" y="63" font-family="Geist Mono, monospace" font-size="10.5" font-weight="600" fill="${ac.ink}">${escapeHtml(subText || 'PAPER ARCHIVE')}</text>
      <text x="28" y="138" font-family="Noto Serif SC, Georgia, serif" font-size="${fontSize}" font-weight="700" fill="#17181a">${escapeHtml(shortDisp)}</text>
      <text x="28" y="172" font-family="Noto Sans SC, sans-serif" font-size="12.5" fill="#43464b">${escapeHtml(String(paper.title || '').slice(0, 26))}${String(paper.title || '').length > 26 ? '…' : ''}</text>
      ${tagSvg}
      <circle cx="430" cy="70" r="24" stroke="${ac.hex}" stroke-width="1.4" opacity="0.22"/>
      <circle cx="430" cy="70" r="10" fill="${ac.bar}" opacity="0.35"/>
    </svg>`;
  }

  function renderCover(paper) {
    if (paper && paper.cover) {
      const src = /^https?:\/\//i.test(paper.cover) ? paper.cover : resolvePath(encodeRelPath(paper.cover));
      return `<img src="${escapeHtml(src)}" alt="${escapeHtml(paper.shortTitle || paper.title)} 封面" loading="lazy">`;
    }
    return renderAutoCoverSvg(paper || {});
  }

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

  /* ---------------- Navigation ---------------- */
  const NAV_ITEMS = [
    { key: 'home',        label: '论文库',   href: 'index.html' },
    { key: 'collections', label: '专题合集', href: 'collections.html' },
    { key: 'compare',     label: '横向对比', href: 'compare.html' },
    { key: 'mindmaps',    label: '导图馆',   href: 'mindmaps.html' },
    { key: 'comics',      label: '漫画集',   href: 'comics.html' }
  ];

  function renderTopbar(activeKey) {
    activeNavKey = activeKey || activeNavKey;
    const mount = document.getElementById('pvTopbarMount');
    if (!mount) return;
    const subtitle = (dataCache && dataCache.site && dataCache.site.subtitle) ? dataCache.site.subtitle : 'Paper Sharing Archive';
    const navHtml = NAV_ITEMS.map((item) => {
      const cls = item.key === activeNavKey ? 'is-active' : '';
      return `<a href="${resolvePath(item.href)}" class="${cls}">${item.label}</a>`;
    }).join('');

    mount.innerHTML = `
      <div class="pv-topbar" role="banner">
        <div class="pv-topbar-inner">
          <a href="${resolvePath('index.html')}" class="pv-brand" aria-label="返回首页">
            <span class="pv-brand-mark">论</span>
            <span class="pv-brand-text">
              <span class="pv-brand-title">PushView · 论文精读志</span>
              <span class="pv-brand-sub">${escapeHtml(subtitle)}</span>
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

  function renderFooter() {
    const mount = document.getElementById('pvFooterMount');
    if (!mount) return;
    const site = dataCache ? dataCache.site : {
      description: '持续收录多领域经典与前沿论文，支持筛选检索、通用详情页、专题对比与多形态资料阅读。',
      repoUrl: 'https://github.com/PushTracer/PushView'
    };
    const recentPapers = dataCache ? dataCache.papers.slice(0, 5) : [];
    const colItems = dataCache ? dataCache.collections.slice(0, 4) : [];

    mount.innerHTML = `
      <footer class="pv-footer">
        <div class="pv-footer-inner">
          <div>
            <p class="pv-footer-brand">PushView · 论文精读志</p>
            <p class="pv-footer-desc">${escapeHtml(site.description)}</p>
          </div>
          <div class="pv-footer-col">
            <h4>最近收录</h4>
            <ul>
              ${recentPapers.length
                ? recentPapers.map((p) => `<li><a href="${resolvePath(`paper.html?id=${encodeURIComponent(p.slug)}`)}">${escapeHtml(p.shortTitle)}（${escapeHtml(p.date)}）</a></li>`).join('')
                : '<li><a href="' + resolvePath('index.html') + '">浏览全部论文</a></li>'}
              ${colItems.map((c) => `<li><a href="${resolvePath(`collection.html?id=${encodeURIComponent(c.slug)}`)}">合集：${escapeHtml(c.title)}</a></li>`).join('')}
            </ul>
          </div>
          <div class="pv-footer-col">
            <h4>站点导航</h4>
            <ul>
              <li><a href="${resolvePath('index.html')}">论文库首页</a></li>
              <li><a href="${resolvePath('collections.html')}">专题合集</a></li>
              <li><a href="${resolvePath('compare.html')}">横向对比</a></li>
              <li><a href="${resolvePath('mindmaps.html')}">高清思维导图馆</a></li>
              <li><a href="${resolvePath('comics.html')}">漫画与 PDF 资源库</a></li>
              <li><a href="${escapeHtml(site.repoUrl)}" target="_blank" rel="noopener">GitHub 仓库 ↗</a></li>
            </ul>
          </div>
        </div>
        <div class="pv-footer-bottom">
          <span>PushTracer / PushView · 静态托管于 GitHub Pages</span>
          <span>数据由 scripts/build-index.mjs 自动生成 · 零框架依赖</span>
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

  /* ---------------- Citation Fallback Builders ---------------- */
  function buildBibtex(paper) {
    if (paper.bibtex && paper.bibtex.trim()) return paper.bibtex.trim();
    const key = String(paper.slug || 'paper').replace(/[^a-z0-9]/gi, '') + (paper.year || '');
    const author = (paper.authors && paper.authors.length) ? paper.authors.join(' and ') : (paper.authorsShort || 'Unknown');
    const lines = [
      `@article{${key},`,
      `  title={${paper.enTitle || paper.title}},`,
      `  author={${author}},`,
      `  year={${paper.year || ''}}`
    ];
    if (paper.arxiv) lines.push(`  ,eprint={${paper.arxiv}},`, `  archivePrefix={arXiv}`);
    if (paper.doi) lines.push(`  ,doi={${paper.doi}}`);
    lines.push('}');
    return lines.join('\n').replace(/\n  ,/g, ',\n  ');
  }

  function buildApa(paper) {
    if (paper.apa && paper.apa.trim()) return paper.apa.trim();
    const author = paper.authorsShort || ((paper.authors && paper.authors.length) ? paper.authors.join(', ') : 'Unknown');
    const venue = paper.venue ? ` ${paper.venue}.` : '';
    const link = paper.arxivUrl || paper.doi || '';
    return `${author} (${paper.year || ''}). ${paper.enTitle || paper.title}.${venue}${link ? ' ' + link : ''}`;
  }

  /* ---------------- Modals ---------------- */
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

  function ensureSearchModal() {
    if (searchModal) return searchModal;
    searchModal = document.createElement('div');
    searchModal.className = 'pv-modal';
    searchModal.setAttribute('role', 'dialog');
    searchModal.setAttribute('aria-modal', 'true');
    searchModal.setAttribute('aria-label', '全站搜索');
    searchModal.innerHTML = `
      <div class="pv-modal-panel" style="max-width: 660px;">
        <div class="pv-search-input-row">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--pv-ink-3);flex-shrink:0;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="search" id="pvGlobalSearchInput" placeholder="搜索论文、作者、合集、章节、术语..." autocomplete="off">
          <button type="button" class="pv-modal-close" id="pvCloseSearch" aria-label="关闭搜索">×</button>
        </div>
        <div class="pv-search-results" id="pvSearchResults"></div>
        <div class="pv-modal-foot">
          <span>输入关键词即时检索全站论文 · 合集 · 章节 · 术语</span>
          <span>Esc 关闭</span>
        </div>
      </div>
    `;
    document.body.appendChild(searchModal);

    const input = searchModal.querySelector('#pvGlobalSearchInput');
    const results = searchModal.querySelector('#pvSearchResults');

    function renderResults(q) {
      if (!dataCache) {
        results.innerHTML = '<div style="padding:28px;text-align:center;color:var(--pv-ink-3);font-size:13.5px;">正在加载论文索引…</div>';
        return;
      }
      const query = (q || '').trim().toLowerCase();
      const paperHits = dataCache.papers.filter((p) => {
        if (!query) return true;
        const blob = [p.id, p.slug, p.shortTitle, p.title, p.enTitle, p.summary, p.domain, p.org, p.venue, (p.authors || []).join(' '), (p.tags || []).join(' '), (p.keywords || []).join(' ')].join(' ').toLowerCase();
        return blob.includes(query);
      });

      const colHits = dataCache.collections.filter((c) => {
        if (!query) return true;
        return (c.title + ' ' + c.subtitle + ' ' + c.description).toLowerCase().includes(query);
      });

      const sectionHits = [];
      if (query) {
        dataCache.papers.forEach((p) => {
          const inter = getResource(p, 'interactive');
          const baseHref = inter ? resolveResourceHref(inter) : resolvePath(`paper.html?id=${encodeURIComponent(p.slug)}`);
          (p.sections || []).forEach((s) => {
            if (s.title.toLowerCase().includes(query) || p.shortTitle.toLowerCase().includes(query)) {
              sectionHits.push({ paper: p, section: s, href: inter ? `${baseHref}#${s.id}` : baseHref });
            }
          });
        });
      }

      const glossaryHits = query
        ? dataCache.glossary.filter((g) => (g.term + ' ' + g.desc + ' ' + g.paperLabel + ' ' + g.domain).toLowerCase().includes(query))
        : [];

      let html = '';
      if (paperHits.length) {
        html += `<div class="pv-search-group-label">论文 (${paperHits.length})</div>`;
        html += paperHits.slice(0, 12).map((p) => `
          <a class="pv-search-hit" href="${resolvePath(`paper.html?id=${encodeURIComponent(p.slug)}`)}">
            <span>
              <span class="pv-search-hit-title">${escapeHtml(p.shortTitle)}：${escapeHtml(p.title)}</span>
              <span class="pv-search-hit-sub">${escapeHtml(p.date)} · ${escapeHtml(p.domain)}${p.readTime ? ' · ' + escapeHtml(p.readTime) : ''}</span>
            </span>
            <span class="pv-search-badge">详情 →</span>
          </a>
        `).join('');
      }
      if (colHits.length) {
        html += `<div class="pv-search-group-label">专题合集 (${colHits.length})</div>`;
        html += colHits.slice(0, 6).map((c) => `
          <a class="pv-search-hit" href="${resolvePath(`collection.html?id=${encodeURIComponent(c.slug)}`)}">
            <span>
              <span class="pv-search-hit-title">${escapeHtml(c.title)}</span>
              <span class="pv-search-hit-sub">${escapeHtml(c.subtitle || c.description).slice(0, 60)} · ${c.paperIds.length} 篇</span>
            </span>
            <span class="pv-search-badge">合集</span>
          </a>
        `).join('');
      }
      if (sectionHits.length) {
        html += `<div class="pv-search-group-label">直达章节 (${sectionHits.length})</div>`;
        html += sectionHits.slice(0, 8).map((h) => `
          <a class="pv-search-hit" href="${h.href}">
            <span>
              <span class="pv-search-hit-title">${escapeHtml(h.section.num)} · ${escapeHtml(h.section.title)}</span>
              <span class="pv-search-hit-sub">位于 ${escapeHtml(h.paper.shortTitle)}</span>
            </span>
            <span class="pv-search-badge">章节</span>
          </a>
        `).join('');
      }
      if (glossaryHits.length) {
        html += `<div class="pv-search-group-label">核心术语 (${glossaryHits.length})</div>`;
        html += glossaryHits.slice(0, 8).map((g) => `
          <a class="pv-search-hit" href="${resolvePath(`paper.html?id=${encodeURIComponent(g.paper)}#glossary`)}">
            <span>
              <span class="pv-search-hit-title">${escapeHtml(g.term)}</span>
              <span class="pv-search-hit-sub">${escapeHtml(g.desc.slice(0, 62))}…</span>
            </span>
            <span class="pv-search-badge">${escapeHtml(g.paperLabel)}</span>
          </a>
        `).join('');
      }
      if (!query) {
        html += `<div class="pv-search-group-label">快捷页面</div>`;
        html += `
          <a class="pv-search-hit" href="${resolvePath('collections.html')}"><span><span class="pv-search-hit-title">专题合集</span><span class="pv-search-hit-sub">按主题串联多篇论文的演进路线与对比</span></span><span class="pv-search-badge">合集</span></a>
          <a class="pv-search-hit" href="${resolvePath('compare.html')}"><span><span class="pv-search-hit-title">横向对比</span><span class="pv-search-hit-sub">专题深度对比 + 自由选择 2–4 篇对比</span></span><span class="pv-search-badge">对比</span></a>
          <a class="pv-search-hit" href="${resolvePath('mindmaps.html')}"><span><span class="pv-search-hit-title">高清思维导图馆</span><span class="pv-search-hit-sub">汇总所有含思维导图资源的论文</span></span><span class="pv-search-badge">导图</span></a>
          <a class="pv-search-hit" href="${resolvePath('comics.html')}"><span><span class="pv-search-hit-title">漫画与 PDF 资源库</span><span class="pv-search-hit-sub">按需加载预览或下载离线阅读</span></span><span class="pv-search-badge">PDF</span></a>
        `;
      }
      if (!html) {
        html = `<div style="padding:36px 16px;text-align:center;color:var(--pv-ink-3);font-size:13.5px;">未找到与 “${escapeHtml(q)}” 匹配的内容。</div>`;
      }
      results.innerHTML = html;
      results.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeAllModals));
    }

    input.addEventListener('input', () => renderResults(input.value));
    searchModal.querySelector('#pvCloseSearch').addEventListener('click', closeAllModals);
    searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeAllModals(); });
    searchModal._renderResults = renderResults;
    return searchModal;
  }

  function openSearchModal() {
    closeAllModals();
    const m = ensureSearchModal();
    m._renderResults(m.querySelector('#pvGlobalSearchInput').value);
    m.classList.add('open');
    lockBody(true);
    setTimeout(() => {
      const inp = m.querySelector('#pvGlobalSearchInput');
      inp.focus();
      inp.select();
    }, 30);
    if (!dataCache) loadData().then(() => m._renderResults(m.querySelector('#pvGlobalSearchInput').value)).catch(() => {});
  }

  function openSavedModal() {
    closeAllModals();
    if (!savedModal) {
      savedModal = document.createElement('div');
      savedModal.className = 'pv-modal';
      savedModal.setAttribute('role', 'dialog');
      savedModal.setAttribute('aria-modal', 'true');
      savedModal.setAttribute('aria-label', '我的书单与阅读进度');
      savedModal.innerHTML = `
        <div class="pv-modal-panel" style="max-width: 580px;">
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
      if (!dataCache) {
        body.innerHTML = '<div style="padding:24px;text-align:center;color:var(--pv-ink-3);">正在加载数据…</div>';
        return;
      }
      const bookmarks = State.getBookmarks();
      const relevant = dataCache.papers.filter((p) => bookmarks.includes(p.id) || State.getProgress(p.id) > 0);
      if (!relevant.length) {
        body.innerHTML = `
          <div class="pv-empty-state" style="padding:36px 20px;">
            还没有收藏或阅读记录。<br>在论文卡片或详情页点击「☆ 收藏」，或在交互精讲页滚动阅读即可自动记录。
          </div>
        `;
        return;
      }
      body.innerHTML = `
        <div style="display:grid;gap:10px;">
          ${relevant.map((p) => {
            const pct = State.getProgress(p.id);
            const saved = bookmarks.includes(p.id);
            const ac = getAccent(p.accent, p.slug);
            const inter = getResource(p, 'interactive');
            const targetHref = inter ? resolveResourceHref(inter) : resolvePath(`paper.html?id=${encodeURIComponent(p.slug)}`);
            return `
              <div style="padding:14px 16px;background:var(--pv-surface);border:1px solid var(--pv-rule);border-radius:var(--pv-r-sm);display:grid;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <a href="${resolvePath(`paper.html?id=${encodeURIComponent(p.slug)}`)}" style="font-family:var(--pv-serif);font-weight:700;font-size:15px;">${escapeHtml(p.shortTitle)}：${escapeHtml(p.title)}</a>
                  <span style="font-family:var(--pv-mono);font-size:11px;color:${saved ? 'var(--pv-amber-ink)' : 'var(--pv-ink-3)'};flex-shrink:0;">${saved ? '★ 已收藏' : '阅读中'}</span>
                </div>
                <div style="height:5px;background:var(--pv-muted);border-radius:99px;overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:${ac.hex};"></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--pv-mono);font-size:11px;color:var(--pv-ink-3);">
                  <span>最高阅读进度：${pct}%</span>
                  <a href="${targetHref}" style="color:var(--pv-ink);font-weight:600;">${inter ? '继续精读 →' : '查看详情 →'}</a>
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

  function openCiteModal(paperId) {
    const paper = getPaper(paperId);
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
              <a class="pv-btn pv-btn-sm" id="pvCiteArxiv" href="#" target="_blank" rel="noopener">查看原文 ↗</a>
              <button type="button" class="pv-btn pv-btn-primary pv-btn-sm" id="pvCiteCopyBtn">复制当前格式</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(citeModal);
      citeModal.querySelector('.pv-modal-close').addEventListener('click', closeAllModals);
      citeModal.addEventListener('click', (e) => { if (e.target === citeModal) closeAllModals(); });
    }

    const siteUrl = (dataCache && dataCache.site && dataCache.site.siteUrl) || '';
    const refLink = paper.arxivUrl || paper.doi || `${siteUrl}paper.html?id=${encodeURIComponent(paper.slug)}`;
    const formats = {
      bibtex: buildBibtex(paper),
      apa: buildApa(paper),
      md: `- **[${paper.shortTitle}](${siteUrl}paper.html?id=${encodeURIComponent(paper.slug)})** — *${paper.enTitle || paper.title}* (${paper.authorsShort || ''}, ${paper.date})${paper.arxiv ? ` · [arXiv:${paper.arxiv}](${paper.arxivUrl})` : ''}`
    };
    let activeFmt = 'bibtex';

    citeModal.querySelector('#pvCiteTitle').textContent = `引用 · ${paper.shortTitle}`;
    const extBtn = citeModal.querySelector('#pvCiteArxiv');
    if (paper.arxivUrl || paper.doi) {
      extBtn.href = refLink;
      extBtn.style.display = 'inline-flex';
      extBtn.textContent = paper.arxivUrl ? '查看 arXiv 原文 ↗' : '查看 DOI 原文 ↗';
    } else {
      extBtn.style.display = 'none';
    }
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

  /* ---------------- Pan & Zoom Lightbox ---------------- */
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
      const target = clamp(nextScale, 0.05, 3.5);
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
      if (scale > fitScale * 1.4) computeFit('height');
      else zoomAt(Math.max(fitScale * 2.4, 0.55), e.clientX, e.clientY, true);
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

    return {
      computeFit,
      zoomFactor,
      setImage(src, onReady) {
        img.onload = () => { computeFit('width'); if (onReady) onReady(); };
        img.src = src;
        if (img.complete && img.naturalWidth) {
          computeFit('width');
          if (onReady) onReady();
        }
      }
    };
  }

  function openMindmapModal(paperIdOrSrc, resIdxOrTitle) {
    closeAllModals();
    const paper = getPaper(paperIdOrSrc);
    let src = paperIdOrSrc;
    let title = (typeof resIdxOrTitle === 'string' && resIdxOrTitle) ? resIdxOrTitle : '思维导图预览';
    if (paper) {
      const mms = getResources(paper, 'mindmap');
      const idx = (typeof resIdxOrTitle === 'number' && mms[resIdxOrTitle]) ? resIdxOrTitle : 0;
      const res = mms[idx];
      if (!res) { showToast('该论文暂无思维导图'); return; }
      src = resolveResourceHref(res);
      title = `${paper.shortTitle} · ${res.label}${res.dimensions ? ` (${res.dimensions})` : ''}`;
    }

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

  function openPdfModal(paperId, resIdx) {
    const paper = getPaper(paperId);
    if (!paper) return;
    const pdfs = getResources(paper, ['comic', 'pdf']);
    const idx = (typeof resIdx === 'number' && pdfs[resIdx]) ? resIdx : 0;
    const res = pdfs[idx];
    if (!res) { showToast('该论文暂无 PDF 资源'); return; }
    closeAllModals();
    const src = resolveResourceHref(res);
    if (!pdfModal) {
      pdfModal = document.createElement('div');
      pdfModal.className = 'pv-modal';
      pdfModal.setAttribute('role', 'dialog');
      pdfModal.setAttribute('aria-modal', 'true');
      pdfModal.setAttribute('aria-label', 'PDF 阅读器');
      pdfModal.innerHTML = `
        <div class="pv-modal-panel is-wide">
          <div class="pv-modal-head">
            <h3 class="pv-modal-title" id="pvPdfTitle">PDF 预览</h3>
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
              <a class="pv-btn pv-btn-sm" id="pvPdfOpen" href="#" target="_blank" rel="noopener">新窗口打开 ↗</a>
              <a class="pv-btn pv-btn-primary pv-btn-sm" id="pvPdfDown" href="#" download>下载 PDF ↓</a>
              <button type="button" class="pv-modal-close" aria-label="关闭">×</button>
            </div>
          </div>
          <div class="pv-modal-body" style="padding:0;background:#26282c;display:flex;flex-direction:column;">
            <iframe id="pvPdfFrame" title="PDF 预览" style="width:100%;height:100%;border:none;flex:1;background:#26282c;"></iframe>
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
    pdfModal.querySelector('#pvPdfTitle').textContent = `${paper.shortTitle} · ${res.label}${res.size ? ` (${res.size})` : ''}`;
    pdfModal.querySelector('#pvPdfOpen').href = src;
    pdfModal.querySelector('#pvPdfDown').href = src;
    pdfModal.querySelector('#pvPdfNote').textContent = res.remoteOnly
      ? '该大文件仅托管于远端 GitHub Pages（本地预览可能返回 404）；上线后即可直接在线阅读或下载。'
      : '首次加载可能需要数秒；若手机浏览器无法内嵌预览，请点击右上角「新窗口打开」或「下载 PDF」。';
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

  window.PushView = {
    RESOURCE_META,
    state: State,
    get data() { return dataCache; },
    ready: loadData,
    getPaper,
    getCollection,
    getResources,
    getResource,
    getPaperCollections,
    getAccent,
    escapeHtml,
    encodeRelPath,
    resolvePath,
    resolveResourceHref,
    isExternalResource,
    renderCover,
    renderAutoCoverSvg,
    renderMarkdown,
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
      return loadData();
    }
  };
})();
