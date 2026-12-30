import {paths,compactNames} from './paths.js';
import {lessons} from './lessons.js';
import {clipLab,codeLab,priorLab} from './labs.js';

const slug=document.body.dataset.paperId;
const lesson=lessons[slug];
const parent=document.getElementById('study');
if(lesson && parent) mountGuide(parent,lesson);

function mountGuide(root,l) {
  const q=s=>root.querySelector(s);
  const paperLink=(p,caption)=>`<a target="_blank" rel="noopener" href="https://arxiv.org/pdf/${l.ref}#page=${p}">${caption} ↗</a>`;
  const image=n=>new URL('./'+n+'.webp',import.meta.url).href;
  const [question,opts,answer,reason]=l.quiz;
  const [number,finding,page,source]=l.result;
  const key='pv:study:v1:'+slug;
  const params=new URLSearchParams(location.search);
  let stored={};
  try { stored=JSON.parse(localStorage.getItem(key))||{} } catch {}
  let index=Number(params.get('step')??stored.step??1)-1;
  if(!Number.isInteger(index)||index<0||index>=l.steps.length) index=0;
  let infer=(params.get('mode')??stored.mode)==='infer';
  const format=i=>String(i+1).padStart(2,'0');
  root.innerHTML=`
    <div class="sg-intro">
      <div><div class="sg-meta">${l.model}　 /　${l.by}　 /　${paperLink(1,'原论文')}</div>
      <h1>${l.title}</h1><p>${l.caption}</p></div>
      <div class="sg-options" role="group" aria-label="学习路径">
        <button type="button" data-route="train">训练</button><button type="button" data-route="infer">推理</button>
      </div>
    </div>
    <div class="sg-path" role="group" aria-label="架构步骤">${l.steps.map((d,i)=>`
      <button type="button" data-point="${i}"><span class="sg-num">${format(i)}</span><b></b><b class="sg-short"></b><small></small></button>`).join('')}
    </div>
    <div class="sg-split">
      <div class="sg-detail">
        <div class="sg-flex sg-meta"><span id="sg-phase"></span><a href="#deep">全部章节 ↓</a></div>
        <div aria-live="polite" aria-atomic="true"><h2></h2><div class="sg-trace"><span></span><em></em><span></span></div><p class="sg-prose"></p><div class="sg-formula"></div><p class="sg-note"></p></div>
        <div class="sg-flex sg-ref"></div>
        <div class="sg-flex sg-pager"><button type="button" id="sg-prev">← 上一步</button><span></span><button type="button" id="sg-next"></button></div>
      </div>
      <div class="sg-lab"><div class="sg-flex sg-meta"><span>交互实验</span><a id="sg-extension"></a></div>
        <h2>${l.experiment}</h2><div class="sg-experiment"></div>
      </div>
    </div>
    <div id="sg-review" tabindex="-1">
      <div><div class="sg-meta">随堂自测</div><h2>${question}</h2>
        <div class="sg-answers">${opts.map((t,i)=>`<button type="button" data-answer="${i}">${t}</button>`).join('')}</div>
        <p role="status"></p></div>
      <div class="sg-result"><div class="sg-flex sg-meta">论文实测 ${paperLink(page,source)}</div><strong>${number}</strong><p>${finding}</p></div>
    </div>`;
  const updateLab=({clip:clipLab,dall1:codeLab,dall2:priorLab})[slug](q('.sg-experiment'),image);
  const [ext,extText]=({clip:['sec-contrastive','完整矩阵'],dall1:['sec-3','注意力掩码'],dall2:['sec-prior','先验采样']})[slug];
  q('#sg-extension').href='#'+ext;
  q('#sg-extension').textContent=extText+' ↓';
  const points=[...root.querySelectorAll('[data-point]')];
  q('.sg-experiment small').insertAdjacentHTML('beforeend',' '+paperLink(l.figPage,'查看'+l.figure));
  function draw(save=true) {
    const d=l.steps[index];
    for(const btn of root.querySelectorAll('[data-route]'))btn.setAttribute('aria-pressed',btn.dataset.route===(infer?'infer':'train'));
    points.forEach((btn,i)=>{
      const [name,dim]=l.steps[i][infer?'inferFlow':'trainFlow'];
      btn.className=i<index?'sg-done':i===index?'sg-current':'';
      if(i===index)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current');
      btn.querySelector('b').textContent=name;
      btn.querySelector('.sg-short').textContent=compactNames[slug][+infer][i];
      btn.setAttribute('aria-label',format(i)+' '+name+' '+dim);
      btn.querySelector('small').textContent=dim;
    });
    q('#sg-phase').textContent=(infer?'推理':'训练')+'　/　'+format(index)+'　'+(infer?d.inferFlow[0]:d.label);
    const inferTitles={
      clip:['新图片需要哪些候选文字？','能否预先算好所有类别向量？','新图像的特征从哪里读出？','同一类有多个提示词怎么办？','怎样选出预测类别？'],
      dall1:['没有真实图片，第一步输入什么？','首个视觉码从哪里来？','已采出的码怎样影响后续结果？','为什么要逐格等待？','怎样从候选图片中挑选结果？'],
      dall2:['没有原图，CLIP 还能提供什么？','怎样从文字采样图像向量？','在哪一步首次生成像素？','如何放大底图？','更高分辨率能修正颜色关系吗？']
    };
    q('.sg-detail h2').textContent=infer ? inferTitles[slug][index] : d.title;
    [...q('.sg-trace').children].forEach((el,i)=>el.textContent=paths[slug][+infer][index][i]);
    q('.sg-prose').textContent=infer?d.infer:d.train;
    const inference = {
      clip:['3 个类名，各写一句提示词','图像端 B = 1，类别端 B = 3','取每条描述的 EOS 特征','先逐个归一化，再按类求均值并归一化','预测类别 = argmaxⱼ (u · tⱼ)'],
      dall1:['文本词表 16,384 项','首码分布 p(z₁ | y)','预测第 k 格时，已有 k − 1 个码','p(z | y) = ∏ₖ p(zₖ | y, z₁ … zₖ₋₁)','按图文余弦相似度选出高分候选'],
      dall2:['文本编码 zₜ = E文本(y)','取两个候选向量中与文本点积更大的一个','条件分布 p(x | zᵢ, y)','256² / 64² = 16','1,024² = 1,048,576 像素']
    };
    q('.sg-formula').textContent=infer ? inference[slug][index] : d.formula;
    const inferTerms = {
      clip:['模板示例为 “a photo of a dog.”。每个类别使用相同模板，比较的是类别内容。','图像和文字各自编码。只有两边权重与提示模板都保持不变时，旧的类别向量才可以直接复用。'],
      dall1:['图像编码器只在需要从已有图片提取码时使用。纯文生图只需要文本前缀。','文字和视觉使用不同的词表。一个视觉词元代表一个局部码，并非一个 RGB 像素。'],
      dall2:['这里的文本向量提供条件。先验还会读取描述的编码序列。','先验在连续向量上去噪，解码器才开始处理像素。采样步数见原文表 3。']
    };
    q('.sg-note').textContent=(infer && inferTerms[slug][index]) || d.term;
    const ref = infer && slug==='dall1' && index<2 ? [3,'§2.2 · 文本与图像码'] :
      infer && slug==='clip' && [0,3,4].includes(index) ? [7,'§3.1.4 · 零样本提示'] :
      infer && slug==='dall2' && [2,3,4].includes(index) ? [24,'表 3 · 采样参数'] :
      !infer && slug==='dall1' && index===4 ? [4,'§2.2 · 损失权重'] : d.source;
    q('.sg-ref').innerHTML=paperLink(...ref)+'<a href="#'+d.section+'">查看对应章节 ↓</a>';
    q('#sg-prev').disabled=index===0;
    q('#sg-next').textContent=index===points.length-1?'随堂自测 ↓':'下一步 →';
    const target = infer && slug==='clip' ? 'sec-zeroshot' : d.section;
    q('.sg-ref a:last-child').href='#'+target;
    q('.sg-pager span').textContent=(index+1)+' / '+points.length;
    updateLab?.(infer);
    if(save) {
      const state={step:index+1,mode:infer?'infer':'train'};
      try{localStorage.setItem(key,JSON.stringify(state))}catch{}
      const url=new URL(location.href);
      Object.entries(state).forEach(([k,v])=>url.searchParams.set(k,v));
      if(url.hash && url.hash!=='#study') url.hash='study';
      history.replaceState(history.state,'',url);
    }
  }
  function move(i) {
    index=i;draw();
    const path=q('.sg-path');
    if(q('.sg-detail').getBoundingClientRect().top<path.offsetHeight || path.getBoundingClientRect().top<0){
      window.scrollTo({top:q('.sg-detail').getBoundingClientRect().top+scrollY-path.offsetHeight-17});
    }
  }
  points.forEach((btn,i)=>{
    btn.onclick=()=>move(i);
    btn.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
      e.preventDefault();
      const dest=({ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:points.length-1})[e.key];
      if(points[dest]) {move(dest);points[dest].focus({preventScroll:true})}
    };
  });
  root.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>{infer=b.dataset.route==='infer';draw()});
  q('#sg-prev').onclick=()=>move(Math.max(index-1,0));
  q('#sg-next').onclick=()=>{
    if(index<points.length-1)move(index+1);
    else {q('#sg-review').focus({preventScroll:true});q('#sg-review').scrollIntoView({block:'start'})}
  };
  root.querySelectorAll('[data-answer]').forEach((btn,i)=>btn.onclick=()=>{
    root.querySelectorAll('[data-answer]').forEach(b=>b.removeAttribute('data-verdict'));
    btn.dataset.verdict=i===answer?'correct':'retry';
    q('[role=status]').textContent=(i===answer?'答对了。':'再想一下。')+reason;
  });
  draw(false);
}
