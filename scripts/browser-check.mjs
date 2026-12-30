// Optional QA. Serve the local directory before running this script.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {lessons} from '../assets/guide/lessons.js';
import fs from 'node:fs';
const base = process.argv[2]||'http://127.0.0.1:8000/';
const output=process.env.PV_SHOTS;
const browser=await chromium.launch({headless:true,channel:process.env.PV_BROWSER||'msedge'});
const errors=[], notes=[];
function verify(condition,msg) {if(!condition) errors.push(msg)}
try {
 for(const width of [1280,390,768,320]){
 const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
 page.setDefaultTimeout(4200);
 let label;
 page.on('pageerror',e=>errors.push(label+' JS '+e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(label+' '+r.status()+' '+r.url())});
 await page.route('**/*',r=>{
   if(!r.request().url().startsWith(new URL(base).origin)){errors.push(label+' external '+r.request().url());return r.abort()}
   return r.continue();
 });
 const save=async n=>{if(output)await page.screenshot({path:output+'/'+width+'-'+n+'.png'})};
 const loc=s=>page.locator(s);
 async function layout(test) {
   await page.evaluate(()=>document.fonts.ready);
   const size=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   verify(size<=1,label+' '+test+' overflow '+size);
 }
 const click=async s=>loc(s).first().click();
 const key=async (s,k)=>loc(s).first().press(k);
 const txt=s=>loc(s).first().innerText();
 const open=async url=>{
  label=width+' '+url;
  await page.goto(new URL(url,base).href,{waitUntil:'load'});
  await loc('.pv-topbar').waitFor();
  await page.waitForTimeout(110);await layout('open');
 };
 const close=async()=>{await page.keyboard.press('Escape');await loc('.pv-modal.open').waitFor({state:'hidden'})};
 for(const url of ['index.html','collections.html','collection.html?id=openai-multimodal-trilogy','compare.html','mindmaps.html','comics.html',...Object.keys(lessons).map(k=>'paper.html?id='+k)]){
  try{
   await open(url);
   verify((await txt('body')).length>170,label+' empty');
   if(url==='index.html'){
    await save('home');
    verify(await loc('.paper-card').count()===3,label+' cards');
    await loc('#paperSearch').fill('zz-nomatch-zz');await page.waitForTimeout(350);
    verify(await loc('.paper-card').count()===0,label+' search-empty');
    await loc('#paperSearch').fill('');await page.waitForTimeout(350);
    verify(await loc('.paper-card').count()===3,label+' search-reset');
    await click('#pvOpenSearchBtn');await loc('#pvGlobalSearchInput').fill('CLIP');
    await loc('#pvSearchResults a').first().waitFor();await close();
    if(width<800){await click('#pvMenuBtn');await loc('#pvMobileDrawer a').first().waitFor();await click('#pvMenuBtn')}
   }
   if(url==='compare.html'){await click('#modeFreeBtn');await click('#pickGrid input');verify(await loc('#pickGrid input:checked').count()===2,label+' pick');await click('#modeColBtn')}
   if(url.startsWith('paper.html')) verify(await loc('a[href*="interactive.html"]').count()>0,label+' reader link');
   notes.push(label);
  }catch(e){errors.push(label+' '+e.message.slice(0,170))}
 }
 for (const [id,l] of Object.entries(lessons)) {
  try{
    await open('papers/'+id+'/interactive.html');
    await loc('.sg-current').waitFor();await save(id);
    verify(await loc('.sg-path button').count()===5,label+' no steps');
    verify(await loc('section[id]').count()===6,label+' legacy sections');
    verify(await loc('.pv-paper-switcher a').count()===3,label+' pager');
    for(const mode of ['train','infer']){
      await click('[data-route="'+mode+'"]');
      for(let i=0;i<5;i++){
        await click('[data-point="'+i+'"]');
        verify((await txt('.sg-prose'))===l.steps[i][mode],label+' prose '+i+mode);
        verify((await loc('.sg-done').count())===i,label+' progress '+i);
        verify((await loc('.sg-ref a').first().getAttribute('href')).includes(l.ref+'#page='),label+' ref');
        await layout(mode+i);
        if(i===2 && mode==='infer')await save(id+'-infer');
      }
    }
    await key('[data-point="4"]','Home');
    await click('#sg-next');await click('#sg-prev');
    await key('[data-point="0"]','ArrowRight');
    verify(await loc('[data-point="1"]').getAttribute('aria-current')==='step',label+' keyboard');
    await page.reload({waitUntil:'load'});
    await loc('.sg-current').waitFor();
    verify(await loc('[data-route=infer]').getAttribute('aria-pressed')==='true' && await loc('[data-point="1"]').getAttribute('aria-current')==='step',label+' reload');
    await page.goto(new URL('papers/'+id+'/interactive.html',base).href);
    await loc('.sg-current').waitFor();verify(await loc('[data-point="1"]').getAttribute('aria-current')==='step',label+' persistence');
    if(id==='clip'){
      const prev=await txt('.sg-bar b');await key('#sg-temp','Home');verify(await txt('.sg-bar b')!==prev,label+' softmax');
      await loc('.sg-line select').nth(0).selectOption({index:1});await loc('.sg-line select').nth(1).selectOption({index:2});
      verify((await loc('.sg-scores img').getAttribute('src')).includes('bike.webp'),label+' object');
    }else if(id==='dall1'){
      verify((await txt('.sg-grid')).includes('58'),label+' sampling');
      await click('[data-route=train]');verify((await txt('.sg-grid')).includes('42'),label+' teacher');
      await click('.sg-code button');verify((await txt('.sg-grid')).includes('906'),label+' advance');
      await key('#sg-pos','End');await click('.sg-code button');verify(await loc('#sg-pos').inputValue()==='1',label+' replay');
    }else{
      for(let j=0;j<3;j++){
       await click('[data-condition="'+j+'"]');
       verify((await loc('.sg-example img').getAttribute('src')).includes('corgi'+j+'.webp'),label+' condition');
      }
    }
    await loc('#study img').evaluate(el=>el.decode());
    await click('[data-point="4"]');await click('#sg-next');
    await click('[data-answer="0"]');verify((await txt('#sg-review [role=status]')).includes('再想'),label+' retry');
    await click('[data-answer="'+l.quiz[2]+'"]');verify((await txt('#sg-review [role=status]')).includes('答对'),label+' quiz');
    await click('#pvToolBookmark');verify(await loc('#pvToolBookmark.is-saved').count()===1,label+' saved');await click('#pvToolBookmark');
    for(const [button,kind] of [['Cite','#pvCiteTitle'],['Mindmap','img'],['Pdf','#pvPdfOpen']]){
     await click('#pvTool'+button);await loc('.pv-modal.open '+kind).first().waitFor({state:'visible'});
     if(button==='Mindmap')await loc('.pv-modal.open img').first().evaluate(el=>el.decode());
     if(button==='Pdf')verify((await loc(kind).getAttribute('href')).endsWith('.pdf'),label+' PDF');
     await close();
    }
    await click('.sg-ref a:last-child');await page.waitForTimeout(400);
    const target=await loc('.sg-ref a:last-child').getAttribute('href');
    verify(await loc(target).evaluate(el=>el.getBoundingClientRect().top<innerHeight),label+' jump');
    await click('#sg-extension');await page.waitForTimeout(420);await save(id+'-deep');
    if(id==='clip'){
      await click('#ptab-4');await click('#mode-row');await key('#temp-slider','End');
      verify((await txt('#temp-val-display')).includes('100'),label+' legacy temp');
    }else if(id==='dall1'){
      await click('#attn-preset-64');verify((await txt('#attn-layer-readout')).includes('64 / 64'),label+' legacy mask');
      await key('#dvae-step-slider','Home');
    }else{
      await click('[onclick="samplePriorPoint()"]');verify(Number(await txt('#prior-count'))>0,label+' legacy sample');
      await key('#slider-step','End');verify((await txt('#readout-step')).includes('999'),label+' legacy step');
    }
    for (const section of await loc('section[id]').all()){
      await section.scrollIntoViewIfNeeded();await page.waitForTimeout(70);
      verify(await section.evaluate(e=>getComputedStyle(e).opacity!=='0'),label+' hidden '+await section.getAttribute('id'));
      await layout('deep');
      verify(await section.locator('a.sg-resource').count()>=1,label+' citation');
      verify(await section.locator('.katex-error').count()===0,label+' math error');
    }
    const links=await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].filter(a=>a.hash.length>1&&!document.getElementById(a.hash.slice(1))).map(a=>a.hash));
    verify(!links.length,label+' broken anchors '+links.join(','));
    await click('.pv-paper-switcher a:not(.is-current)');
    await page.waitForSelector('body:not([data-paper-id="'+id+'"]) #study h1');
    notes.push(label+' guide and deep interactions');
  }catch(e){errors.push(label+' '+e.message.slice(0,300))}
 }
 console.log(width+'px complete; errors so far '+errors.length);
 await page.close()
 }
}finally{await browser.close()}
if(output)fs.writeFileSync(output+'/qa.json',JSON.stringify({notes,errors},null,2));
console.log(notes.length+' routes checked',errors);
assert.equal(errors.length,0);
