# 论文分享精读志 · Multimodal Paper Archive

浙江工商大学多模态与生成式 AI 经典论文分享静态网站，可直接托管于 **GitHub Pages**。目前已收录 OpenAI 图文多模态三部曲：

- **01 · CLIP** (`clip/`) — *Learning Transferable Visual Models From Natural Language Supervision* (2021.01)
- **02 · DALL·E 1** (`dall1/`) — *Zero-Shot Text-to-Image Generation* (2021.02)
- **03 · DALL·E 2 (unCLIP)** (`dall2/`) — *Hierarchical Text-Conditional Image Generation with CLIP Latents* (2022.04)

每篇论文均包含三类配套资料：
1. **交互式原理图解（HTML）** — 含公式推导、架构拆解与可交互组件
2. **思维导图（PNG）** — 主站内支持点击高清灯箱预览
3. **漫画精读（PDF）** — 通俗化故事线导读

## 目录结构

```text
.
├── index.html          # 主站入口（温暖纸感学术期刊排版）
├── .nojekyll           # 禁用 Jekyll，确保静态资源与中文路径正常访问
├── README.md
├── clip/
│   ├── CLIP_原理与论文分享精讲_—_对比式语言-图像预训练交互图解.html
│   ├── CLIP Mind Map.png
│   └── CLIP漫画.pdf
├── dall1/
│   ├── DALL·E_1_论文精读与架构详解_—_Zero-Shot_Text-to-Image_Generation.html
│   ├── DALL-1 Mind Map.png
│   └── DALL_E_1漫画.pdf
└── dall2/
    ├── DALL-E_2_(unCLIP)_原理与全链路交互解析.html
    ├── DALL-2 Mind Map.png
    └── DALL_E_2漫画.pdf
```

> 说明：三个漫画 PDF 文件大小在 22–26 MB 之间，低于 GitHub 单文件 100 MB 限制，无需配置 Git LFS 即可直接推送。

## 本地预览

直接双击打开根目录的 `index.html` 即可浏览全部内容，或使用任意本地静态服务器：

```bash
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## 部署到 GitHub Pages

1. 在 GitHub 新建一个公开仓库（例如 `paper-sharing`）。
2. 在当前文件夹执行以下命令推送代码：

```bash
git init
git add .
git commit -m "init: paper sharing archive (CLIP, DALL·E 1 & 2)"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

3. 打开仓库 **Settings → Pages**，在 **Build and deployment → Source** 中选择 `Deploy from a branch`，分支选择 `main`、目录选择 `/ (root)`，保存后等待约 1 分钟即可通过 `https://<你的用户名>.github.io/<仓库名>/` 访问。
