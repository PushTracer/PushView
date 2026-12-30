# PushView · 论文精读志

可扩展、零构建依赖的静态**论文分享与精读网站**，可直接托管于 **GitHub Pages**（`https://pushtracer.github.io/PushView/`）。

每篇论文独立存放在 `papers/<slug>/` 目录，通过 `meta.json` 描述元数据与可选资源；新增论文**无需修改任何 HTML 或 JS 代码**，自动接入首页论文库、筛选检索、通用详情页、合集、导图馆与 PDF 资源库。

## 如何新增一篇论文（4 步）

1. **生成论文目录**（或直接复制 `papers/_template/`）：
   ```bash
   node scripts/new-paper.mjs attention-is-all-you-need --title "Attention Is All You Need" --domain "自然语言处理" --year 2017
   ```
2. **填写 `papers/<slug>/meta.json`**：补充作者、机构、摘要、标签、核心要点以及可选的 `resources`（支持 `interactive` / `mindmap` / `comic` / `pdf` / `notes` / `slides` / `video` / `code` / `link`；缺失的类型会自动隐藏，封面留空时会按主题色自动生成统一风格 SVG 封面）。
3. **放入配套文件**（可选）：例如 `cover.svg`、`interactive.html`、`mindmap.png`、`notes.md`、`paper.pdf`。如果某个大文件仅存在于远端 GitHub 仓库、不在本地，可给该资源加上 `"remoteOnly": true`。
4. **重建索引并提交**：
   ```bash
   node scripts/build-index.mjs
   ```
   推送到 GitHub `main` 分支后，`.github/workflows/build-index.yml` 也会自动运行索引构建并提交更新后的 `data/papers.json` 与 `data/collections.json`（使用 `[skip ci]` 防止循环触发）。

## `meta.json` 核心字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` / `slug` | 是 | 唯一标识，须与文件夹名一致（仅允许小写字母、数字和连字符） |
| `title` / `shortTitle` | 是 | 中文/展示标题与简称 |
| `domain` / `date` / `year` | 是 | 领域分类、发表年月（`YYYY-MM`）与四位年份整数 |
| `summary` | 是 | 1–3 句简介 |
| `enTitle` / `authors` / `org` / `venue` / `arxiv` / `doi` | 否 | 完整学术元数据与原文链接（缺省 `bibtex`/`apa` 时自动生成） |
| `tags` / `collections` / `accent` / `featured` | 否 | 标签筛选、所属合集、主题色（`slate`/`amber`/`pine`/`terra`/`indigo`/`plum`）、首页精选 |
| `cover` | 否 | 封面路径（`./cover.svg`、`/path` 或外链；留空自动生成 SVG） |
| `kpis` / `highlights` / `glossary` / `sections` / `mindmapOutline` | 否 | 指标卡、要点、术语、精讲目录与导图大纲 |
| `resources` | 否 | 资源数组：`{ type, label, path \| url, size?, dimensions?, remoteOnly?, description? }` |

详见 [`papers/_template/README.md`](./papers/_template/README.md)。

## 目录结构

```text
.
├── .nojekyll
├── .github/workflows/build-index.yml  # push 到 main 自动重建 data/*.json
├── index.html                         # 通用论文库首页（动态统计、筛选、排序、分页、聚合术语）
├── paper.html                         # 通用论文详情页 (?id=<slug>)
├── collections.html                   # 专题合集列表
├── collection.html                    # 专题合集详情 (?id=<slug>，含时间线/矩阵/基准)
├── compare.html                       # 专题深度对比 + 自由 2–4 篇对比工作台
├── mindmaps.html                      # 数据驱动思维导图馆（自动聚合所有 mindmap 资源）
├── comics.html                        # 数据驱动漫画与 PDF 库（按需加载）
├── assets/
│   ├── site.css                       # 统一纸感学术期刊视觉系统（.pv- 前缀隔离）
│   ├── site.js                        # 异步加载索引、搜索、书单、引用、自动封面、缩放灯箱、Markdown 渲染
│   └── reader.js                      # 交互精讲统一外壳（工具栏、浮动目录、上下篇）
├── data/                              # 由 scripts/build-index.mjs 自动生成，勿手改
│   ├── papers.json
│   └── collections.json
├── collections/                       # 专题合集定义 JSON（如 openai-multimodal-trilogy.json）
├── papers/
│   ├── _template/                     # 新论文模板与字段说明
│   ├── clip/                          # 01 CLIP（meta.json + cover.svg + interactive.html + 导图 PNG + 漫画 PDF）
│   ├── dall1/                         # 02 DALL·E 1
│   └── dall2/                         # 03 DALL·E 2 (unCLIP)
└── scripts/
    ├── build-index.mjs                # 校验元数据与本地文件，生成 data/*.json
    ├── new-paper.mjs                  # 从模板快速生成新论文目录
    └── serve.mjs                      # 零依赖本地静态预览服务器
```

## 目录与访问说明

每篇论文的全部资料（`meta.json`、封面、交互精讲、思维导图与漫画 PDF）均集中存放在对应的 `papers/<slug>/` 目录下，旧的根目录 `clip/`、`dall1/`、`dall2/` 已移除。首页和合集卡片默认打开通用详情页 `paper.html?id=<slug>`，详情页内可一键进入交互精讲、导图缩放预览、PDF 阅读与引用复制。

## 本地预览

由于站点通过 `fetch()` 读取 `data/*.json`，请使用本地 HTTP 服务器预览（不支持直接双击 `file://` 打开）：

```bash
node scripts/serve.mjs 8000
# 或
python -m http.server 8000
```

然后访问 `http://127.0.0.1:8000`。

## 本地学习版

Windows 下可以双击 `start-local.cmd`，也可运行 `node scripts/serve.mjs 18474`，打开 [本地首页](http://127.0.0.1:18474/)。该站只监听本机回环地址。需在本机安装 Node.js 20 或更新版本，运行站点和静态检查都无需 npm 安装。用 Ctrl+C 结束服务器。

- 在三篇论文原有的 `interactive.html` 顶部切换训练与推理，点击模块或用左右方向键、Home、End 切换步骤。
- 当前路径和步骤保存在浏览器本地。分享地址中的 `?mode=infer&step=3` 可直接指定推理的第三步，原有章节锚点仍有效。
- 通过“查看对应章节”进入原有长文与更完整的交互实验。标题旁的原论文链接指向 arXiv，对外访问需要联网。
- 新内容在 `assets/guide/` 中，`lessons.js` 管理论文讲解，`paths.js` 定义数据流，`labs.js` 提供交互示例，`guide.js` 管理渲染与步骤状态。没有引入前端打包流程。
- 本地的 KaTeX 0.18.2 与 Lucide 1.43.0 位于 `assets/vendor/`，各自附许可证。插图取自 CLIP 图 21、DALL·E 图 2b、unCLIP 图 8，均在实验旁列出出处。

### 验证

```sh
node scripts/build-index.mjs
node scripts/check-learning.mjs
```

浏览器自动验收是可选的开发步骤。单独安装 Playwright 1.62.1，并确保已安装 Microsoft Edge。启动网站后，运行 `node scripts/browser-check.mjs http://127.0.0.1:18474/`。可用环境变量 PV_BROWSER 指定其他 Playwright Chromium 通道，PV_SHOTS 可指定已存在的截图目录。说明和验证范围见 [验收记录](./ACCEPTANCE.md)。
