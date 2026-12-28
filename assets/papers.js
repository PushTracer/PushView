/* PushView · 论文精读志 — Structured Paper Metadata & Site Content
 * All facts, numbers, and summaries are grounded directly in the repository's
 * CLIP, DALL·E 1, and DALL·E 2 (unCLIP) deep dives and mind maps.
 */
window.PUSHVIEW_DATA = {
  site: {
    name: 'PushView',
    title: '论文精读志',
    subtitle: 'Multimodal Paper Archive',
    description: '围绕 OpenAI 图文多模态三部曲（CLIP、DALL·E 1、DALL·E 2）打造的论文分享与精读站点，集成交互式原理图解、高清思维导图、漫画版 PDF 与跨论文横向对比。',
    repoUrl: 'https://github.com/PushTracer/PushView',
    siteUrl: 'https://pushtracer.github.io/PushView/'
  },

  papers: [
    {
      id: 'clip',
      number: '01',
      slug: 'clip',
      shortTitle: 'CLIP',
      zhTitle: '用自然语言监督学习可迁移视觉表征',
      enTitle: 'Learning Transferable Visual Models From Natural Language Supervision',
      authors: 'Alec Radford, Jong Wook Kim, Chris Hallacy, Aditya Ramesh, Gabriel Goh, Sandhini Agarwal, Girish Sastry, Amanda Askell, Pamela Mishkin, Jack Clark, Gretchen Krueger, Ilya Sutskever',
      authorsShort: 'Radford et al.',
      org: 'OpenAI',
      date: '2021-01',
      dateFull: '2021-02-26 (arXiv)',
      venue: 'ICML 2021 · arXiv:2103.00020',
      arxiv: '2103.00020',
      arxivUrl: 'https://arxiv.org/abs/2103.00020',
      category: 'alignment',
      categoryLabel: '多模态对齐',
      accent: 'slate',
      accentHex: '#1f4e5f',
      accentSoft: '#e7f0f3',
      readTime: '约 18 分钟',
      difficulty: '入门友好 · 必修基石',
      summary: '抛弃固定类别标签与逐字标题生成，在 4 亿互联网图文对上以对称对比损失（InfoNCE）联合训练双编码器，将图像与文本对齐至共享单位超球面，解锁强大的 Zero-Shot 泛化与 Prompt 工程范式。',
      chips: ['双编码器', 'InfoNCE', 'Prompt 集成', 'Zero-Shot'],
      kpis: [
        { value: '400M', label: '图文预训练对' },
        { value: '32,768', label: '对比批次大小' },
        { value: '76.2%', label: 'ImageNet 零样本' },
        { value: '512-d', label: '共享潜空间维度' }
      ],
      paths: {
        reader: 'clip/index.html',
        mindmap: 'clip/CLIP Mind Map.png',
        mindmapUrl: 'clip/CLIP%20Mind%20Map.png',
        comic: 'clip/CLIP漫画.pdf',
        comicUrl: 'clip/CLIP漫画.pdf',
        legacy: 'clip/CLIP_原理与论文分享精讲_—_对比式语言-图像预训练交互图解.html'
      },
      fileSizes: {
        html: '109 KB',
        mindmap: '1.74 MB',
        comic: '22.0 MB',
        mindmapDim: '3587 × 8338 px'
      },
      sections: [
        { id: 'sec-motivation', num: '01', title: '动机与 12× 训练效率' },
        { id: 'sec-architecture', num: '02', title: '双编码器动效管线' },
        { id: 'sec-contrastive', num: '03', title: '对称对比矩阵剧场' },
        { id: 'sec-zeroshot', num: '04', title: '零样本与 Prompt 实验' },
        { id: 'sec-ecosystem', num: '05', title: '生态应用与方法对比' },
        { id: 'sec-limitations', num: '06', title: '局限性与核心总结' }
      ],
      highlights: [
        '对比目标相比逐字生成标题（Caption）带来 4× 至 12× 的训练效率跃升',
        '单批 32,768 图文对构造超 10 亿个负样本配对，驱动高区分度语义对齐',
        '零样本 Top-1 76.2% 追平使用 128 万张标注图全监督训练的 ResNet-50',
        '用文本编码器“即时合成”线性分类头权重，成为文生图与 VLM 的通用底座'
      ],
      mindmapOutline: [
        { branch: 'CLIP 模型概述', items: ['核心概念：对比式语言-图像预训练、OpenAI (2021)、双编码器', '设计动机：突破固定类别限制、利用海量互联网图文对、零样本迁移'] },
        { branch: '核心架构与组件', items: ['图像编码器：ResNet 或 ViT，提取特征并线性投影', '文本编码器：12 层 Transformer，最大 77 tokens，基础版 6300 万参数', '共享嵌入空间：降维与 L2 归一化、计算余弦相似度矩阵'] },
        { branch: '对比预训练机制', items: ['训练数据：4 亿组图文对，批次大小 32,768', '损失函数：对称 InfoNCE 交叉熵损失 + 可学习温度参数 logit_scale', '优化目标：最大化正确图文对相似度、最小化错误对相似度'] },
        { branch: '零样本分类与应用', items: ['提示工程：A photo of a {label} 模板，选取最高余弦相似度标签', '下游应用：语义搜索、文生图条件控制、开放词汇检测、VLM 编码器、数据筛选'] },
        { branch: '局限性与相关方法', items: ['局限：细粒度/计数抽象任务较弱、受网络图文偏差影响', '对比方法：SigLIP (sigmoid 替代 softmax)、SimCLR、生成式 VLM'] }
      ],
      bibtex: `@inproceedings{radford2021learning,
  title={Learning Transferable Visual Models From Natural Language Supervision},
  author={Radford, Alec and Kim, Jong Wook and Hallacy, Chris and Ramesh, Aditya and Goh, Gabriel and Agarwal, Sandhini and Sastry, Girish and Askell, Amanda and Mishkin, Pamela and Clark, Jack and Krueger, Gretchen and Sutskever, Ilya},
  booktitle={International Conference on Machine Learning (ICML)},
  pages={8748--8763},
  year={2021},
  organization={PMLR},
  eprint={2103.00020},
  archivePrefix={arXiv}
}`,
      apa: 'Radford, A., Kim, J. W., Hallacy, C., Ramesh, A., Goh, G., Agarwal, S., Sastry, G., Askell, A., Mishkin, P., Clark, J., Krueger, G., & Sutskever, I. (2021). Learning transferable visual models from natural language supervision. In Proceedings of the 38th International Conference on Machine Learning (ICML, PMLR 139:8748–8763). arXiv:2103.00020.',
      keywords: ['clip', '对比学习', '零样本', 'zero-shot', 'vit', 'resnet', '语义对齐', 'infonce', 'prompt', 'openai', '2021', '多模态', 'bpe', '余弦相似度', 'laion', 'llava']
    },
    {
      id: 'dall1',
      number: '02',
      slug: 'dall1',
      shortTitle: 'DALL·E 1',
      zhTitle: '把文本与图像压进同一条自回归序列',
      enTitle: 'Zero-Shot Text-to-Image Generation',
      authors: 'Aditya Ramesh, Mikhail Pavlov, Gabriel Goh, Scott Gray, Chelsea Voss, Alec Radford, Mark Chen, Ilya Sutskever',
      authorsShort: 'Ramesh et al.',
      org: 'OpenAI',
      date: '2021-02',
      dateFull: '2021-02-24 (arXiv)',
      venue: 'ICML 2021 · PMLR 139:8821–8831 · arXiv:2102.12092v2',
      arxiv: '2102.12092v2',
      arxivUrl: 'https://arxiv.org/abs/2102.12092',
      category: 'autoregressive',
      categoryLabel: '自回归生成',
      accent: 'amber',
      accentHex: '#b87600',
      accentSoft: '#f7ebd0',
      readTime: '约 24 分钟',
      difficulty: '进阶 · 含工程与公式',
      summary: '开创性地采用两阶段框架：先通过 dVAE 将 256×256 图像压缩为 32×32 离散视觉 Token（词表 8192），再用 120 亿参数 64 层稀疏注意力 Transformer 统一建模文本与图像联合分布，并在推理期用 CLIP 重排序筛选。',
      chips: ['dVAE', 'Logit-Laplace', '12B Transformer', 'PowerSGD'],
      kpis: [
        { value: '12B', label: 'Transformer 参数量' },
        { value: '192×', label: '上下文压缩倍率' },
        { value: '250M', label: '图文训练对' },
        { value: '90.0%', label: 'MS-COCO 盲测胜率' }
      ],
      paths: {
        reader: 'dall1/index.html',
        mindmap: 'dall1/DALL-1 Mind Map.png',
        mindmapUrl: 'dall1/DALL-1%20Mind%20Map.png',
        comic: 'dall1/DALL_E_1漫画.pdf',
        comicUrl: 'dall1/DALL_E_1漫画.pdf',
        legacy: 'dall1/DALL·E_1_论文精读与架构详解_—_Zero-Shot_Text-to-Image_Generation.html'
      },
      fileSizes: {
        html: '112 KB',
        mindmap: '1.73 MB',
        comic: '25.6 MB',
        mindmapDim: '4141 × 7938 px'
      },
      sections: [
        { id: 'sec-1', num: '01', title: '两阶段分解与 ELB 目标函数' },
        { id: 'sec-2', num: '02', title: 'Stage 1：dVAE、Gumbel-Softmax 与 Logit-Laplace' },
        { id: 'sec-3', num: '03', title: 'Stage 2：1280-Token 单流序列与稀疏注意力' },
        { id: 'sec-4', num: '04', title: '千卡工程：逐块梯度缩放与 PowerSGD' },
        { id: 'sec-5', num: '05', title: 'CLIP 重排序、模糊实验与零样本涌现' },
        { id: 'sec-6', num: '06', title: '核心要点与细节自测' }
      ],
      highlights: [
        'dVAE 将 256×256×3 像素网格压缩 192× 至 32×32=1024 个离散视觉 Token',
        '64 层 Decoder-only 稀疏注意力（d_model=3968，62 头）交替使用行、列与卷积掩码',
        '借助逐残差块梯度缩放、ZeRO 参数分片与 PowerSGD 通信压缩稳定训练 12B 模型',
        '推理期采样 N=512 候选图并由 CLIP 重排，MS-COCO 人工盲测逼真度 90.0% 胜过 DF-GAN'
      ],
      mindmapOutline: [
        { branch: '两阶段解耦架构', items: ['阶段 1 视觉码本：dVAE 将图像降维至 32×32 网格（1024 Token），词表 8192，空间压缩 8×', '阶段 2 先验分布：120 亿参数自回归 Transformer，拼接最多 256 文本 Token 与视觉 Token'] },
        { branch: '第一阶段：dVAE 细节', items: ['网络：卷积 ResNet 结构，编码器最大池化下采样，解码器最近邻插值上采样', '优化：Gumbel-Softmax 松弛（τ 退火至 1/16）、Logit-Laplace 分布、KL 权重 β = 6.6'] },
        { branch: '第二阶段：Transformer 细节', items: ['注意力：64 层、62 头，文本标准因果掩码，图像采用行/列/卷积掩码交替', '分布式工程：FP16/FP32 混合精度、逐残差块梯度缩放、PowerSGD 压缩、ZeRO 分片'] },
        { branch: '采样与 CLIP 重排序', items: ['自回归采样生成候选集 N = 512 张图像', '使用 CLIP 图文匹配度评分筛选最优结果'] },
        { branch: '模型能力与泛化', items: ['零样本生成：MS-COCO 评估、跨概念组合与拟人化、图像内文字渲染', '图生图转换：零样本风格迁移与编辑'] }
      ],
      bibtex: `@inproceedings{ramesh2021zero,
  title={Zero-Shot Text-to-Image Generation},
  author={Ramesh, Aditya and Pavlov, Mikhail and Goh, Gabriel and Gray, Scott and Voss, Chelsea and Radford, Alec and Chen, Mark and Sutskever, Ilya},
  booktitle={International Conference on Machine Learning (ICML)},
  pages={8821--8831},
  year={2021},
  organization={PMLR},
  eprint={2102.12092},
  archivePrefix={arXiv}
}`,
      apa: 'Ramesh, A., Pavlov, M., Goh, G., Gray, S., Voss, C., Radford, A., Chen, M., & Sutskever, I. (2021). Zero-shot text-to-image generation. In Proceedings of the 38th International Conference on Machine Learning (ICML, PMLR 139:8821–8831). arXiv:2102.12092v2.',
      keywords: ['dall-e 1', 'dalle1', 'dvae', 'vq-vae', '离散vae', '自回归', 'transformer', 'logit-laplace', 'gumbel-softmax', 'powersgd', 'zero', '稀疏注意力', 'clip重排序', 'ms-coco', '2021', '文生图']
    },
    {
      id: 'dall2',
      number: '03',
      slug: 'dall2',
      shortTitle: 'DALL·E 2',
      zhTitle: '从 CLIP 语义潜空间“逆向画图” (unCLIP)',
      enTitle: 'Hierarchical Text-Conditional Image Generation with CLIP Latents',
      authors: 'Aditya Ramesh, Prafulla Dhariwal, Alex Nichol, Casey Chu, Mark Chen',
      authorsShort: 'Ramesh et al.',
      org: 'OpenAI',
      date: '2022-04',
      dateFull: '2022-04-13 (arXiv)',
      venue: 'OpenAI Technical Report · arXiv:2204.06125',
      arxiv: '2204.06125',
      arxivUrl: 'https://arxiv.org/abs/2204.06125',
      category: 'diffusion',
      categoryLabel: '扩散模型',
      accent: 'pine',
      accentHex: '#2b6e52',
      accentSoft: '#e6f2ec',
      readTime: '约 22 分钟',
      difficulty: '进阶 · 含 Canvas 交互实验',
      summary: '冻结 CLIP 编码器作为语义蓝图：先由 Diffusion Prior 将文本嵌入映射为图像嵌入，再通过级联扩散解码器（64→256→1024）逆向还原像素，同时破解了强 CFG 引导下的构图坍缩难题，并解锁变体、球面插值与文本差分编辑。',
      chips: ['Diffusion Prior', 'unCLIP Decoder', 'SLERP 插值', 'DDIM 反演'],
      kpis: [
        { value: '1,024 D', label: 'CLIP 潜空间维度' },
        { value: '5.5B', label: '级联总参数量' },
        { value: '10.39', label: 'MS-COCO 零样本 FID' },
        { value: '70.5%', label: '多样性盲测胜率' }
      ],
      paths: {
        reader: 'dall2/index.html',
        mindmap: 'dall2/DALL-2 Mind Map.png',
        mindmapUrl: 'dall2/DALL-2%20Mind%20Map.png',
        comic: 'dall2/DALL_E_2漫画.pdf',
        comicUrl: 'dall2/DALL_E_2漫画.pdf',
        legacy: 'dall2/DALL-E_2_(unCLIP)_原理与全链路交互解析.html'
      },
      fileSizes: {
        html: '106 KB',
        mindmap: '2.01 MB',
        comic: '26.0 MB',
        mindmapDim: '4152 × 8738 px'
      },
      sections: [
        { id: 'sec-clip', num: '01', title: 'CLIP 语义瓶：保留什么，丢弃什么' },
        { id: 'sec-pipeline', num: '02', title: '五级串联全链路动效管线' },
        { id: 'sec-prior', num: '03', title: '扩散先验：模态鸿沟与 17.2× 缩放' },
        { id: 'sec-guidance', num: '04', title: '为何强引导下 unCLIP 仍保持多样性' },
        { id: 'sec-manipulations', num: '05', title: '双分潜变量：变体、SLERP 与文本差分' },
        { id: 'sec-eval', num: '06', title: '探针实验、基准评测与三大局限' }
      ],
      highlights: [
        '联合分布链式拆解 P(x|y) = P(x|z_i,y) · P(z_i|y)，先定语义再绘像素',
        '1B Diffusion Prior 将嵌入放大 17.2× 以优化信噪比，配合 64 步 Analytic-DPM 采样',
        '3.5B GLIDE 主干解码器 + 700M/300M 两级超分辨率，将画面升至 1024×1024',
        '零样本 MS-COCO FID 10.39 优于 GLIDE (12.24)，16 宫格多样性胜率 70.5% ± 2.8%'
      ],
      mindmapOutline: [
        { branch: 'unCLIP 整体架构', items: ['两阶段生成：Prior P(z_i|y) + Decoder P(x|z_i,y)', '相比初代：摒弃离散 dVAE，复用 CLIP 语义并显著提升多样性'] },
        { branch: 'CLIP 联合嵌入空间', items: ['ViT-H/16 图像编码器 + 因果 Transformer 文本编码器', '约 6.5 亿图文对训练，搭配 SAM 锐度感知最小化优化器'] },
        { branch: '扩散先验模型 (Prior)', items: ['24 层 Transformer（1B 参数），直接预测无噪图像嵌入 z_i', '关键技巧：嵌入放大 17.2×、64 步 Analytic-DPM、Two-sample selection'] },
        { branch: '扩散解码器与超分', items: ['主干基于 GLIDE 3.5B U-Net，融合时间步、文本与 CLIP 图像嵌入', '级联超分：64→256 (700M)、256→1024 (300M)；CFG 引导保持多样性'] },
        { branch: '图像编辑与局限', items: ['变体生成：DDIM 反演提取残差 x_T，参数 η 控制随机性', 'SLERP 球面插值与文本差分编辑；局限为属性绑定失效、文字拼写错误、细节丢失'] }
      ],
      bibtex: `@article{ramesh2022hierarchical,
  title={Hierarchical Text-Conditional Image Generation with CLIP Latents},
  author={Ramesh, Aditya and Dhariwal, Prafulla and Nichol, Alex and Chu, Casey and Chen, Mark},
  journal={arXiv preprint arXiv:2204.06125},
  year={2022}
}`,
      apa: 'Ramesh, A., Dhariwal, P., Nichol, A., Chu, C., & Chen, M. (2022). Hierarchical text-conditional image generation with CLIP latents. arXiv preprint arXiv:2204.06125.',
      keywords: ['dall-e 2', 'dalle2', 'unclip', '扩散模型', 'diffusion prior', 'glide', '潜空间', '逆向画图', 'slerp', 'ddim', 'cfg', 'analytic-dpm', '17.2', '模态鸿沟', '2022', '文生图', '属性绑定']
    }
  ],

  glossary: [
    {
      term: 'InfoNCE 对称对比损失',
      paper: 'clip',
      paperLabel: 'CLIP',
      desc: '在一个 N×N 图文余弦相似度矩阵中，沿“图像→文本”和“文本→图像”两个方向分别计算交叉熵损失并取平均，同时拉近 N 个正样本、推远 N²−N 个负样本。'
    },
    {
      term: 'Zero-Shot 零样本迁移',
      paper: 'clip',
      paperLabel: 'CLIP',
      desc: '无需在目标数据集上微调或使用任何标注样本，直接把类别名填入提示词模板（如 “A photo of a {label}”），用余弦相似度完成分类或匹配。'
    },
    {
      term: 'dVAE 离散变分自编码器',
      paper: 'dall1',
      paperLabel: 'DALL·E 1',
      desc: '将 256×256×3 连续图像压缩为 32×32 = 1024 个来自 8192 大小词表的离散视觉 Token，使 Transformer 能以序列建模方式生成图像。'
    },
    {
      term: 'Logit-Laplace 分布',
      paper: 'dall1',
      paperLabel: 'DALL·E 1',
      desc: 'DALL·E 1 在 Stage 1 用来替代传统 L1/L2 像素重构损失的有界概率分布，更贴合 [0, 1] 区间内的 RGB 像素取值特性。'
    },
    {
      term: 'PowerSGD 梯度压缩',
      paper: 'dall1',
      paperLabel: 'DALL·E 1',
      desc: '利用低秩矩阵近似压缩分布式训练中的跨节点梯度同步通信，帮助 120 亿参数自回归模型突破千卡集群带宽瓶颈。'
    },
    {
      term: 'Diffusion Prior 扩散先验',
      paper: 'dall2',
      paperLabel: 'DALL·E 2',
      desc: '一个 24 层 1B 参数的 Transformer 扩散模型，在 CLIP 语义潜空间中学习 P(z_i | y)，把文本嵌入转化为可能对应的图像嵌入，弥合跨模态鸿沟。'
    },
    {
      term: '模态鸿沟 (Modality Gap)',
      paper: 'dall2',
      paperLabel: 'DALL·E 2',
      desc: '即便经过对比预训练，CLIP 的图像嵌入与文本嵌入仍聚集在单位超球面的不同锥形区域内，因此不能直接跳过 Prior 把文本向量硬喂给解码器。'
    },
    {
      term: 'SLERP 球面线性插值',
      paper: 'dall2',
      paperLabel: 'DALL·E 2',
      desc: '沿着单位超球面的大圆弧对两个 CLIP 图像嵌入进行平滑插值，避免普通线性插值导致的向量模长塌缩，实现自然的语义渐变融合。'
    },
    {
      term: 'DDIM 反演 (Inversion)',
      paper: 'dall2',
      paperLabel: 'DALL·E 2',
      desc: '反向运行确定性扩散采样以从原图提取近似噪声残差 x_T；配合控制随机性的参数 η，可在保持原图语义的同时生成丰富变体。'
    },
    {
      term: 'Classifier-Free Guidance (CFG)',
      paper: 'dall2',
      paperLabel: 'DALL·E 2',
      desc: '无分类器引导通过线性外推有条件与无条件预测来增强图文贴合度；在 unCLIP 中语义已由 Prior 锁定，强引导时依然保持构图多样性。'
    }
  ],

  benchmarks: {
    cocoFid: [
      { model: 'DALL·E 1 (VQ-VAE)', fid: 28.0, note: '初代自回归 · ~28', color: '#b87600', approx: true },
      { model: 'LAFITE (零样本)', fid: 26.94, note: '26.94', color: '#8f939a', approx: false },
      { model: 'GLIDE (3.5B 主干)', fid: 12.24, note: '12.24（去重 12.89）', color: '#6c6e73', approx: false },
      { model: 'Make-A-Scene', fid: 11.84, note: '11.84（去重过滤版）', color: '#1f4e5f', approx: false },
      { model: 'unCLIP (AR 先验)', fid: 10.63, note: '10.63（去重 11.08）', color: '#3b8b6a', approx: false },
      { model: 'unCLIP (扩散先验)', fid: 10.39, note: '10.39（去重 10.87）', color: '#2b6e52', approx: false, winner: true }
    ],
    humanEval: [
      { pair: 'DALL·E 1 vs DF-GAN', metric: '画面逼真度胜率', score: 90.0, note: '1,000 条 MS-COCO 盲测 · CLIP N=512 重排', color: '#b87600' },
      { pair: 'DALL·E 1 vs DF-GAN', metric: '图文贴合度胜率', score: 93.3, note: '1,000 条 MS-COCO 盲测 · CLIP N=512 重排', color: '#d99000' },
      { pair: 'unCLIP (扩散) vs GLIDE', metric: '画面逼真度胜率', score: 48.9, note: '48.9% ± 3.1%（50% 为平手）', color: '#2b6e52' },
      { pair: 'unCLIP (扩散) vs GLIDE', metric: '图文贴合度胜率', score: 45.3, note: '45.3% ± 3.0%（50% 为平手）', color: '#3b8b6a' },
      { pair: 'unCLIP (扩散) vs GLIDE', metric: '4×4 网格多样性胜率', score: 70.5, note: '70.5% ± 2.8% · 显著优于 GLIDE', color: '#1f4e5f' }
    ]
  },

  compareRows: [
    { group: '基础信息', dim: '发布时间', clip: '2021.01（arXiv:2103.00020）', dall1: '2021.02（ICML 2021 · 2102.12092v2）', dall2: '2022.04（arXiv:2204.06125）' },
    { group: '基础信息', dim: '核心定位', clip: '跨模态表征对齐 / 通用视觉语义底座', dall1: '首个大规模零样本文生图自回归模型', dall2: '高分辨率层次化潜空间扩散文生图' },
    { group: '模型架构', dim: '核心组件', clip: '图像编码器 (ResNet / ViT) + 12 层文本 Transformer', dall1: 'dVAE 离散码本 + 64 层 Decoder-only Transformer', dall2: '冻结 CLIP + Diffusion Prior + 级联扩散解码器' },
    { group: '模型架构', dim: '潜空间形态', clip: '连续 512/1024-d 单位超球面嵌入 (L2 = 1)', dall1: '32×32 = 1024 个离散视觉 Token（词表 8192）', dall2: '连续 CLIP 语义向量 z_t → z_i + 像素残差' },
    { group: '模型架构', dim: '参数规模', clip: '基础文本端 63M（视觉端可选 ResNet / ViT）', dall1: '12B Transformer（d_model=3968，62 头）', dall2: '5.5B（1B Prior + 3.5B 主解码 + 700M/300M 超分）' },
    { group: '训练数据', dim: '数据集规模', clip: '4 亿 (400M) 互联网图文对', dall1: '2.5 亿 (250M) 图文对（另留 60.6 万验证）', dall2: '约 6.5 亿图文对（CLIP 空间）/ 级联扩散数据' },
    { group: '训练与优化', dim: '核心目标', clip: '对称 InfoNCE 对比交叉熵 + 可学习温度', dall1: 'ELB：dVAE (Logit-Laplace+KL) + 自回归交叉熵', dall2: 'Prior 直接预测无噪 z_i + 扩散去噪 + CFG' },
    { group: '训练与优化', dim: '关键技巧', clip: '32,768 超大 Batch + Prompt 模板集成', dall1: 'Gumbel-Softmax 退火、逐残差块缩放、PowerSGD、ZeRO', dall2: '17.2× 嵌入缩放、64 步 Analytic-DPM、SAM 优化器' },
    { group: '生成与推理', dim: '输出规格', clip: '相似度分数 / 表征向量（无直接生成图像）', dall1: '256×256 图像（采样 N=512 后 CLIP 重排）', dall2: '64→256→1024 三级高分辨率图像' },
    { group: '生成与推理', dim: '特色编辑', clip: '零样本分类、图文检索、数据集过滤', dall1: '跨概念组合、文字渲染、零样本图生图', dall2: '语义变体生成、SLERP 插值、文本差分编辑' },
    { group: '评价与局限', dim: '关键指标', clip: 'ImageNet 零样本 Top-1 76.2%', dall1: 'MS-COCO 盲测 90.0% 逼真 / ~28 FID', dall2: 'MS-COCO FID 10.39 / 多样性胜率 70.5%' },
    { group: '评价与局限', dim: '主要局限', clip: '细粒度计数较弱、易受网络偏见与排版攻击', dall1: '分辨率较低、逐 Token 推理慢、CUB 细粒度弱', dall2: '属性绑定偶发失效、文字拼写错误、拥挤细节模糊' }
  ]
};
