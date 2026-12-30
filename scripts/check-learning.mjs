import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {lessons} from '../assets/guide/lessons.js';
import {paths,compactNames} from '../assets/guide/paths.js';
import {softmax,prefixAt} from '../assets/guide/labs.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>fs.readFileSync(join(root,p),'utf8');
const items=JSON.parse(read('data/papers.json')).papers;
for (const [id,l] of Object.entries(lessons)) {
 const p=items.find(x=>x.id===id);
 assert.equal(l.ref,p.arxiv);
 assert.equal(l.steps.length,5);
 const src=read('papers/'+id+'/interactive.html');
 for(const s of p.sections)assert(src.includes('id="'+s.id+'"'),s.id);
 for(const r of p.resources)if(r.path&&!r.remoteOnly)assert(fs.existsSync(join(root,r.path)),r.path);
 for(const [i,d] of l.steps.entries()){
   assert(p.sections.some(x=>x.id===d.section));
   assert(d.train!==d.infer&&d.trainFlow.length===2&&d.inferFlow.length===2);
   assert(d.source[0]>0);
   for(const mode of [0,1]){
     assert.equal(paths[id][mode][i].length,3);
     assert(compactNames[id][mode][i]);
   }
 }
 assert(l.quiz[1][l.quiz[2]]);
 assert.equal((src.match(/sg-chapter-help/g)||[]).length,6);
 console.log(id+' · guide, anchors, references and resources OK');
}
for(const t of [.05,.2,.35,1]){
 const probs=softmax([.81,.36,.15],t);
 assert(Math.abs(probs.reduce((a,b)=>a+b)-1)<1e-12);
 assert(probs[0]>probs[1]&&probs[1]>probs[2]);
}
assert(softmax([.81,.36,.15],.05)[0]>softmax([.81,.36,.15],1)[0]);
assert.deepEqual(prefixAt(3,false),[317,42]);
assert.deepEqual(prefixAt(3,true),[317,58]);
for(let i=1;i<=16;i++)assert.equal(prefixAt(i,false).length,i-1);
console.log('Teaching examples OK');
