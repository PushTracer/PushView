// Deterministic teaching examples. No request to an inference service.
export const scores = [[.81,.36,.15],[.12,.76,.28],[.24,.20,.69]];
export function softmax(row, temperature) {
  const max = Math.max(...row);
  const exps = row.map(s => Math.exp((s-max)/temperature));
  const total = exps.reduce((a,b)=>a+b);
  return exps.map(v=>v/total);
}

export function clipLab(root, url) {
  const names = ['狗','蜂鸟','摩托车'];
  root.innerHTML = `<div class="sg-flex"><label for="sg-temp">温度 τ</label><output for="sg-temp"></output></div>
    <input id="sg-temp" type="range" min="0.05" max="1" step="0.05" value="0.35">
    <div class="sg-flex sg-line"><select aria-label="查询方向"><option>以图找文</option><option>以文找图</option></select>
    <select aria-label="查询对象">${names.map(n=>'<option>'+n+'</option>').join('')}</select></div>
    <div class="sg-flex sg-scores"><img alt="" width="94" height="94"><div></div></div>
    <p class="sg-aside"></p><small>教学分数，非实测。图片取自论文图 21。</small>`;
  const [axis, item]=root.querySelectorAll('select'), temp=root.querySelector('input');
  function update() {
    const idx=item.selectedIndex;
    const row=axis.selectedIndex ? scores.map(r=>r[idx]) : scores[idx];
    const probs=softmax(row,Number(temp.value));
    root.querySelector('output').textContent=Number(temp.value).toFixed(2);
    const img=root.querySelector('img');
    img.src=url(['dog','bird','bike'][idx]); img.alt=names[idx];
    root.querySelector('.sg-scores div').innerHTML=probs.map((p,i)=>
      `<div class="sg-bar"><span>${names[i]}</span><span><i style="width:${p*100}%"></i></span><b>${(100*p).toFixed(1)}%</b></div>`).join('');
    root.querySelector('.sg-aside').textContent='余弦分数为 '+row.map(v=>v.toFixed(2)).join('、')+'。'+(temp.value<.3?'当前温度较低，最高分获得更多概率。':'降低温度，观察最高分的概率变化。');
  }
  root.addEventListener('input',update); update();
}

export function prefixAt(k,infer) {
  const training=[317,42,906,111,81,450,13,802,65,194,871,51,326,316,252,105];
  const sampled=[317,58,721,142,94,402,61,709,82,352,191,68,244,388,417,672];
  return (infer ? sampled : training).slice(0,k-1);
}

export function codeLab(root,url) {
  root.innerHTML=`<div class="sg-flex"><label for="sg-pos">预测位置 k</label><output for="sg-pos"></output></div>
    <input id="sg-pos" type="range" min="1" max="16" step="1" value="3">
    <div class="sg-flex sg-code"><div class="sg-grid"></div><div><img src="${url('hedgehog')}" alt="论文图 2b 中的生成样本"><button type="button">再走一格 →</button></div></div>
    <p class="sg-aside"></p><small>4 × 4 教学网格，编号为示例。右图取自论文图 2b。</small>`;
  const slider=root.querySelector('input');
  let infer=false;
  function update() {
    const k=Number(slider.value), prefix=prefixAt(k,infer);
    root.querySelector('output').textContent=k+' / 16';
    root.querySelector('.sg-grid').innerHTML=Array.from({length:16},(_,i)=>
      `<span class="${i<k-1?'known':i===k-1?'now':''}">${prefix[i]??(i===k-1?'?':'·')}</span>`).join('');
    root.querySelector('.sg-aside').textContent=(infer?'采样前缀':'真实前缀')+'共 '+prefix.length+' 个码。'+(k<3?'推进到第 3 格，比较训练与推理。':'第二格'+(infer?'采到 58，后面的预测随之改变。':'使用目标码 42。切到推理，看看第二格。'));
    root.querySelector('button').textContent=k===16?'从头开始':'再走一格 →';
  }
  root.querySelector('button').onclick=()=>{slider.value=Number(slider.value)%16+1;update()};
  slider.oninput=update;
  return (mode)=>{infer=mode;update()};
}

export function priorLab(root,url) {
  const observations=[
    '移除图像条件，解码器只读原始描述。这种输入在训练时很少出现。',
    '把文本向量放进图像向量的输入位置。两种向量维数一致，分布却有差异。',
    '将自回归先验预测的图像向量交给同一解码器。观察柯基的轮廓、帽子和笔触。'
  ];
  root.innerHTML=`<div class="sg-options" role="group" aria-label="解码条件">${['只用文字','加文本向量','加先验向量'].map((n,i)=>`<button type="button" data-condition="${i}">${n}</button>`).join('')}</div>
    <div class="sg-flex sg-example"><img width="137" height="137"><p></p></div>
    <small>论文图 8 的固定样本，第三组使用自回归先验。主图讲解扩散先验。</small>`;
  function show(i) {
    const img=root.querySelector('img');
    img.src=url('corgi'+i);
    img.alt='论文图 8 第 '+(i+1)+' 行，柯基犬油画提示词';
    root.querySelector('p').textContent=observations[i];
    root.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  }
  root.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>show(i));
  show(2);
}
