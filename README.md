# PushView · 论文精读志

围绕 OpenAI 图文多模态三部曲打造的静态**论文分享与精读网站**，零构建依赖，可直接托管于 **GitHub Pages**（`https://pushtracer.github.io/PushView/`）。

## 收录论文

| 编号 | 论文 | 领域 | 交互精讲 | 思维导图 | 漫画 PDF |
| --- | --- | --- | --- | --- | --- |
| 01 | **CLIP** — *Learning Transferable Visual Models From Natural Language Supervision* (2021.01) | 多模态对齐 | [`clip/index.html`](./clip/index.html) | `3587×8338` PNG | `22.0 MB` |
| 02 | **DALL·E 1** — *Zero-Shot Text-to-Image Generation* (2021.02) | 自回归生成 | [`dall1/index.html`](./dall1/index.html) | `4141×7938` PNG | `25.6 MB` |
| 03 | **DALL·E 2 (unCLIP)** — *Hierarchical Text-Conditional Image Generation with CLIP Latents* (2022.04) | 扩散模型 | [`dall2/index.html`](./dall2/index.html) | `4152×8738` PNG | `26.0 MB` |

## 网站主要页面与功能

- **首页论文库 (`index.html`)**：定制 SVG 架构封面（告别竖长导图裁切）、交互式演进关系图、按主题筛选/搜索/排序、卡片/列表视图切换、本地书单收藏与阅读进度记录、建议阅读路线、高频核心术语速查。
- **架构与基准横向对比 (`compare.html`)**：12 维架构全景对照表（支持按维度筛选）、MS-COCO 零样本 FID 柱状图、1,000 条人类盲测胜率对比图与三代计算链路图解。
- **高清思维导图馆 (`mindmaps.html`)**：专为竖长 4K+ 导图设计的适宽平移缩放工作台（滚轮缩放 / 拖拽平移 / 双击切换 / 手机双指缩放）+ 左侧结构化分支大纲。
- **漫画精读 PDF 图书馆 (`comics.html`)**：按需加载在线 PDF 阅读器（避免进站一次性加载 73.6 MB），附清晰的体积提示与一键下载离线阅读。
- **统一论文精读阅读器 (`clip/index.html`、`dall1/index.html`、`dall2/index.html`)**：在完整保留原有交互图解、公式推导、Canvas/SVG 模拟与自测题的基础上，统一配备顶部导航、论文切换器、阅读进度条、大屏右侧浮动章节目录、思维导图/漫画 PDF 快捷弹窗、BibTeX / APA / Markdown 一键引用与上下篇翻页。
- **全站快捷键**：`⌘K` / `Ctrl+K` / `/` 唤起全站检索（直达论文、章节与术语），`Esc` 关闭任意弹窗。

## 目录结构

```text
.
├── .nojekyll
├── index.html              # 论文库首页
├── compare.html            # 架构与基准横向对比
├── mindmaps.html           # 高清思维导图馆
├── comics.html             # 漫画精读 PDF 图书馆
├── assets/
│   ├── papers.js           # 结构化论文元数据、大纲、术语、对比与基准数据
│   ├── site.css            # 统一视觉系统与响应式样式（.pv- 前缀隔离）
│   ├── site.js             # 全局导航、检索、书单、进度、引用与缩放灯箱
│   └── reader.js           # 论文精读阅读器外壳（工具栏、浮动目录、上下篇翻页）
├── clip/
│   ├── index.html          # CLIP 交互精讲（含统一阅读外壳）
│   ├── CLIP Mind Map.png
│   ├── CLIP漫画.pdf
│   └── CLIP_原理与论文分享精讲_—_对比式语言-图像预训练交互图解.html  # 旧链接重定向
├── dall1/
│   ├── index.html          # DALL·E 1 交互精讲（含统一阅读外壳）
│   ├── DALL-1 Mind Map.png
│   ├── DALL_E_1漫画.pdf
│   └── DALL·E_1_论文精读与架构详解_—_Zero-Shot_Text-to-Image_Generation.html  # 旧链接重定向
└── dall2/
    ├── index.html          # DALL·E 2 交互精讲（含统一阅读外壳）
    ├── DALL-2 Mind Map.png
    ├── DALL_E_2漫画.pdf
    └── DALL-E_2_(unCLIP)_原理与全链路交互解析.html  # 旧链接重定向
```

## 本地预览

使用任意静态 HTTP 服务器即可完整预览：

```bash
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 新增论文指南

只需在 `assets/papers.js` 的 `papers` 数组中补充新论文的元数据、章节索引、思维导图大纲与 BibTeX 引用，并将对应资源放入 `<slug>/` 目录，即可自动接入首页卡片、全站搜索、导图馆、漫画集与引用工具。
