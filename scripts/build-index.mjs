#!/usr/bin/env node
/**
 * PushView Index Builder (zero dependencies)
 * Scans papers/<slug>/meta.json and collections/*.json, validates fields & local
 * file references, and outputs deterministic data/papers.json and data/collections.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const PAPERS_DIR = path.join(ROOT, 'papers');
const COLLECTIONS_DIR = path.join(ROOT, 'collections');
const DATA_DIR = path.join(ROOT, 'data');

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const REQUIRED_PAPER_FIELDS = ['id', 'slug', 'title', 'shortTitle', 'domain', 'date', 'year', 'summary'];
const VALID_RESOURCE_TYPES = new Set([
  'interactive', 'mindmap', 'comic', 'pdf', 'slides', 'video', 'code', 'notes', 'link'
]);

const errors = [];
const warnings = [];

function isExternalUrl(value) {
  return /^https?:\/\//i.test(String(value || ''));
}

function normalizeRepoPath(rawPath, slug) {
  const s = String(rawPath || '').trim().replace(/\\/g, '/');
  if (!s) return '';
  if (isExternalUrl(s)) return s;
  if (s.startsWith('./')) {
    return `papers/${slug}/${s.slice(2)}`;
  }
  if (s.startsWith('/')) {
    return s.slice(1);
  }
  return `papers/${slug}/${s}`;
}

function fileExistsInRepo(repoRelPath) {
  const full = path.join(ROOT, repoRelPath.split('/').join(path.sep));
  return fs.existsSync(full) && fs.statSync(full).isFile();
}

function readJsonFile(fullPath) {
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

// 1. Load & validate papers
const papers = [];
const seenIds = new Set();
const seenSlugs = new Set();

if (!fs.existsSync(PAPERS_DIR)) {
  errors.push('缺少 papers/ 目录。');
} else {
  const entries = fs.readdirSync(PAPERS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  for (const folderName of entries) {
    const metaPath = path.join(PAPERS_DIR, folderName, 'meta.json');
    if (!fs.existsSync(metaPath)) {
      warnings.push(`跳过 papers/${folderName}/：未找到 meta.json`);
      continue;
    }

    let meta;
    try {
      meta = readJsonFile(metaPath);
    } catch (err) {
      errors.push(`papers/${folderName}/meta.json JSON 解析失败：${err.message}`);
      continue;
    }

    const prefix = `papers/${folderName}/meta.json`;
    for (const field of REQUIRED_PAPER_FIELDS) {
      const val = meta[field];
      if (val === undefined || val === null || (typeof val === 'string' && !val.trim())) {
        errors.push(`${prefix} 缺少必填字段 "${field}"`);
      }
    }

    if (meta.slug && !SLUG_RE.test(meta.slug)) {
      errors.push(`${prefix} slug "${meta.slug}" 格式不合法（仅允许小写字母、数字和连字符）`);
    }
    if (meta.slug && meta.slug !== folderName) {
      errors.push(`${prefix} slug "${meta.slug}" 必须与目录名 "${folderName}" 一致`);
    }
    if (seenIds.has(meta.id)) {
      errors.push(`${prefix} 存在重复 id "${meta.id}"`);
    }
    if (seenSlugs.has(meta.slug)) {
      errors.push(`${prefix} 存在重复 slug "${meta.slug}"`);
    }
    if (meta.id) seenIds.add(meta.id);
    if (meta.slug) seenSlugs.add(meta.slug);

    if (meta.year !== undefined && (!Number.isInteger(meta.year) || meta.year < 1900 || meta.year > 2100)) {
      errors.push(`${prefix} year 必须为有效四位整数年份，当前为 ${JSON.stringify(meta.year)}`);
    }

    // Normalize cover
    let normalizedCover = '';
    if (meta.cover && String(meta.cover).trim()) {
      normalizedCover = normalizeRepoPath(meta.cover, folderName);
      if (!isExternalUrl(normalizedCover) && !fileExistsInRepo(normalizedCover)) {
        errors.push(`${prefix} cover 文件不存在：${normalizedCover}`);
      }
    }

    // Normalize resources
    const rawResources = Array.isArray(meta.resources) ? meta.resources : [];
    const resources = rawResources.map((res, idx) => {
      const label = res.label || res.type || `资源 ${idx + 1}`;
      const type = String(res.type || '').trim();
      if (!VALID_RESOURCE_TYPES.has(type)) {
        errors.push(`${prefix} resources[${idx}].type "${type}" 不在支持列表中`);
      }
      const item = {
        type,
        label,
        ...(res.description ? { description: res.description } : {}),
        ...(res.size ? { size: res.size } : {}),
        ...(res.dimensions ? { dimensions: res.dimensions } : {}),
        ...(res.remoteOnly ? { remoteOnly: true } : {})
      };

      const rawUrl = res.url ? String(res.url).trim() : '';
      const rawPath = res.path ? String(res.path).trim() : '';

      if (rawUrl && isExternalUrl(rawUrl)) {
        item.url = rawUrl;
      } else if (rawPath && isExternalUrl(rawPath)) {
        item.url = rawPath;
      } else if (rawPath) {
        const norm = normalizeRepoPath(rawPath, folderName);
        item.path = norm;
        if (!res.remoteOnly && !fileExistsInRepo(norm)) {
          errors.push(`${prefix} resources[${idx}] 本地文件不存在：${norm}（如仅存在于远端仓库请添加 "remoteOnly": true）`);
        }
      } else {
        errors.push(`${prefix} resources[${idx}] 必须提供 path 或 url`);
      }
      return item;
    });

    const authors = Array.isArray(meta.authors)
      ? meta.authors.map((a) => String(a).trim()).filter(Boolean)
      : (meta.authors ? String(meta.authors).split(',').map((a) => a.trim()).filter(Boolean) : []);

    papers.push({
      id: meta.id,
      slug: meta.slug,
      title: meta.title,
      shortTitle: meta.shortTitle,
      enTitle: meta.enTitle || '',
      authors,
      authorsShort: meta.authorsShort || (authors.length ? `${authors[0]}${authors.length > 1 ? ' et al.' : ''}` : ''),
      org: meta.org || '',
      date: meta.date,
      dateFull: meta.dateFull || meta.date,
      year: meta.year,
      addedAt: meta.addedAt || `${meta.date}-01`,
      venue: meta.venue || '',
      arxiv: meta.arxiv || '',
      arxivUrl: meta.arxivUrl || (meta.arxiv ? `https://arxiv.org/abs/${meta.arxiv.replace(/v\d+$/i, '')}` : ''),
      doi: meta.doi || '',
      domain: meta.domain,
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      collections: Array.isArray(meta.collections) ? meta.collections : [],
      accent: meta.accent || 'slate',
      featured: Boolean(meta.featured),
      readTime: meta.readTime || '',
      difficulty: meta.difficulty || '',
      cover: normalizedCover,
      summary: meta.summary,
      kpis: Array.isArray(meta.kpis) ? meta.kpis : [],
      highlights: Array.isArray(meta.highlights) ? meta.highlights : [],
      resources,
      sections: Array.isArray(meta.sections) ? meta.sections : [],
      mindmapOutline: Array.isArray(meta.mindmapOutline) ? meta.mindmapOutline : [],
      glossary: Array.isArray(meta.glossary) ? meta.glossary : [],
      bibtex: meta.bibtex || '',
      apa: meta.apa || '',
      keywords: Array.isArray(meta.keywords) ? meta.keywords : []
    });
  }
}

// Deterministic default sort: addedAt desc, date desc, slug asc
papers.sort((a, b) => {
  const byAdded = String(b.addedAt).localeCompare(String(a.addedAt));
  if (byAdded !== 0) return byAdded;
  const byDate = String(b.date).localeCompare(String(a.date));
  if (byDate !== 0) return byDate;
  return a.slug.localeCompare(b.slug);
});

// 2. Load & validate collections
const collections = [];
const seenColIds = new Set();
const paperIdSet = new Set(papers.map((p) => p.id));

if (fs.existsSync(COLLECTIONS_DIR)) {
  const colFiles = fs.readdirSync(COLLECTIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.json') && !d.name.startsWith('_'))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b));

  for (const fileName of colFiles) {
    const full = path.join(COLLECTIONS_DIR, fileName);
    let col;
    try {
      col = readJsonFile(full);
    } catch (err) {
      errors.push(`collections/${fileName} JSON 解析失败：${err.message}`);
      continue;
    }

    const prefix = `collections/${fileName}`;
    for (const f of ['id', 'slug', 'title', 'paperIds']) {
      if (!col[f]) errors.push(`${prefix} 缺少必填字段 "${f}"`);
    }
    if (seenColIds.has(col.id)) errors.push(`${prefix} 存在重复 id "${col.id}"`);
    seenColIds.add(col.id);

    if (Array.isArray(col.paperIds)) {
      for (const pid of col.paperIds) {
        if (!paperIdSet.has(pid)) {
          errors.push(`${prefix} 引用了不存在的 paperId "${pid}"`);
        }
      }
    } else {
      errors.push(`${prefix} paperIds 必须为数组`);
    }

    collections.push({
      id: col.id,
      slug: col.slug,
      title: col.title,
      subtitle: col.subtitle || '',
      description: col.description || '',
      accent: col.accent || 'slate',
      featured: Boolean(col.featured),
      paperIds: Array.isArray(col.paperIds) ? col.paperIds : [],
      timeline: Array.isArray(col.timeline) ? col.timeline : [],
      compareRows: Array.isArray(col.compareRows) ? col.compareRows : [],
      benchmarks: col.benchmarks || null,
      pipelines: Array.isArray(col.pipelines) ? col.pipelines : []
    });
  }
}

// Ensure every paper's collections list reflects membership symmetrically
const colMap = new Map(collections.map((c) => [c.id, c]));
for (const p of papers) {
  for (const cid of p.collections) {
    if (!colMap.has(cid)) {
      warnings.push(`papers/${p.slug}/meta.json 引用了未找到的合集 "${cid}"`);
    }
  }
}
for (const c of collections) {
  for (const pid of c.paperIds) {
    const p = papers.find((x) => x.id === pid);
    if (p && !p.collections.includes(c.id)) p.collections.push(c.id);
  }
}

if (warnings.length) {
  console.warn('警告：');
  for (const w of warnings) console.warn('  ⚠', w);
}

if (errors.length) {
  console.error('索引构建失败，发现以下错误：');
  for (const e of errors) console.error('  ✗', e);
  process.exit(1);
}

// 3. Compute stats & facets (no volatile timestamp so CI stays clean)
const domainCounts = {};
const yearCounts = {};
const tagCounts = {};
const resourceCounts = {};
let totalResources = 0;

for (const p of papers) {
  domainCounts[p.domain] = (domainCounts[p.domain] || 0) + 1;
  yearCounts[String(p.year)] = (yearCounts[String(p.year)] || 0) + 1;
  for (const t of p.tags) tagCounts[t] = (tagCounts[t] || 0) + 1;
  const seenTypesForPaper = new Set();
  for (const r of p.resources) {
    totalResources += 1;
    if (!seenTypesForPaper.has(r.type)) {
      seenTypesForPaper.add(r.type);
      resourceCounts[r.type] = (resourceCounts[r.type] || 0) + 1;
    }
  }
}

const sortKeys = (obj) => Object.keys(obj).sort((a, b) => a.localeCompare(b, 'zh-CN'));
const orderedObj = (keys, obj) => Object.fromEntries(keys.map((k) => [k, obj[k]]));

const stats = {
  totalPapers: papers.length,
  totalCollections: collections.length,
  totalDomains: Object.keys(domainCounts).length,
  totalResources,
  domains: orderedObj(sortKeys(domainCounts), domainCounts),
  years: orderedObj(Object.keys(yearCounts).sort((a, b) => Number(b) - Number(a)), yearCounts),
  tags: orderedObj(sortKeys(tagCounts), tagCounts),
  resourceCounts: orderedObj(sortKeys(resourceCounts), resourceCounts)
};

const site = {
  name: 'PushView',
  title: '论文精读志',
  subtitle: 'Paper Sharing Archive',
  description: '持续收录多领域经典与前沿论文，按“统一元数据 + 可选多形态资料”组织，支持筛选检索、通用详情页、专题对比、思维导图与 PDF 阅读。',
  repoUrl: 'https://github.com/PushTracer/PushView',
  siteUrl: 'https://pushtracer.github.io/PushView/'
};

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.writeFileSync(
  path.join(DATA_DIR, 'papers.json'),
  JSON.stringify({ site, stats, papers }, null, 2) + '\n',
  'utf8'
);
fs.writeFileSync(
  path.join(DATA_DIR, 'collections.json'),
  JSON.stringify({ collections }, null, 2) + '\n',
  'utf8'
);

console.log(`✓ 已生成 data/papers.json (${papers.length} 篇论文, ${stats.totalDomains} 个领域, ${totalResources} 项资料)`);
console.log(`✓ 已生成 data/collections.json (${collections.length} 个合集)`);
