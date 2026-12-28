#!/usr/bin/env node
/**
 * PushView New Paper Scaffolder (zero dependencies)
 * Usage: node scripts/new-paper.mjs <slug> [--title "中文标题"] [--domain "研究领域"] [--year 2026]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const TEMPLATE_META = path.join(ROOT, 'papers', '_template', 'meta.json');
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const args = process.argv.slice(2);
const slug = args[0];

if (!slug || slug.startsWith('-')) {
  console.error('用法: node scripts/new-paper.mjs <slug> [--title "中文标题"] [--domain "研究领域"] [--year 2026]');
  process.exit(1);
}

if (!SLUG_RE.test(slug)) {
  console.error(`错误: slug "${slug}" 仅允许小写字母、数字和连字符（例如 attention-is-all-you-need）。`);
  process.exit(1);
}

const targetDir = path.join(ROOT, 'papers', slug);
if (fs.existsSync(targetDir)) {
  console.error(`错误: papers/${slug}/ 已存在。`);
  process.exit(1);
}

function getFlag(name) {
  const idx = args.indexOf(`--${name}`);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return '';
}

const today = new Date();
const yyyy = today.getFullYear();
const mm = String(today.getMonth() + 1).padStart(2, '0');
const dd = String(today.getDate()).padStart(2, '0');

const titleArg = getFlag('title');
const domainArg = getFlag('domain');
const yearArg = Number(getFlag('year')) || yyyy;

const template = JSON.parse(fs.readFileSync(TEMPLATE_META, 'utf8').replace(/^\uFEFF/, ''));
const shortTitle = slug.toUpperCase().replace(/-/g, ' ');

const meta = {
  ...template,
  id: slug,
  slug,
  title: titleArg || `待填写标题（${shortTitle}）`,
  shortTitle,
  enTitle: '',
  domain: domainArg || '待分类',
  date: `${yearArg}-${mm}`,
  year: yearArg,
  addedAt: `${yyyy}-${mm}-${dd}`,
  summary: '请补充 1–3 句中文简介，说明研究问题、核心方法与主要结论。',
  tags: domainArg ? [domainArg] : [],
  highlights: [],
  resources: [],
  cover: ''
};

fs.mkdirSync(targetDir, { recursive: true });
fs.writeFileSync(path.join(targetDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');

console.log(`✓ 已创建 papers/${slug}/meta.json`);
console.log('下一步：');
console.log(`  1. 编辑 papers/${slug}/meta.json 填写标题、作者、摘要与可选 resources`);
console.log('  2. 运行 node scripts/build-index.mjs 更新站点索引');
