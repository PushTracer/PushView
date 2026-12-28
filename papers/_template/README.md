# 新增论文模板说明

复制本目录为 `papers/<slug>/`（推荐直接运行 `node scripts/new-paper.mjs <slug>`），然后编辑 `meta.json` 即可接入全站。

## 文件夹结构示例

```text
papers/<slug>/
├── meta.json         # 必填：论文元数据与资源清单
├── cover.svg         # 可选：自定义封面图（留空时自动生成统一风格 SVG 封面）
├── interactive.html  # 可选：交互式精讲网页（resources 中 type: "interactive"）
├── mindmap.png       # 可选：高清思维导图（type: "mindmap"）
├── notes.md          # 可选：Markdown 精读笔记（type: "notes"）
└── paper.pdf         # 可选：论文原文 / 漫画 PDF（type: "pdf" 或 "comic"）
```

## `resources` 支持的资源类型

- `interactive`：自定义交互式 HTML 精讲页面（如 `./interactive.html`）
- `mindmap`：思维导图图片（如 `./mindmap.png`，可附 `dimensions`、`size`）
- `comic`：漫画精读 PDF（如 `./comic.pdf`，远端大文件可标记 `"remoteOnly": true` 跳过本地存在校验）
- `pdf`：论文原文或讲义 PDF
- `notes`：Markdown 笔记文件（详情页自动安全渲染）
- `slides`：演示幻灯片（本地文件或外链）
- `video`：讲解视频链接
- `code`：代码仓库链接
- `link`：其他外链资源

路径写法：
- `./foo.png`：相对于当前 `papers/<slug>/` 目录
- `/clip/CLIP Mind Map.png`：相对于仓库根目录
- `https://...`：外部链接（请用 `url` 字段，也可放 `path`）

## 校验与生成索引

新增或修改 `meta.json` 后运行：

```bash
node scripts/build-index.mjs
```

推送到 GitHub `main` 分支后，GitHub Actions 也会自动运行此脚本并更新 `data/papers.json` 与 `data/collections.json`。
