const $=id=>document.getElementById(id),KEY='fanarchive';
let db={stories:[{name:'Мой фанфик',chapters:[]}],s:0,c:0,voices:{}};
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Не удалось сохранить: память заполнена')}};
const story=()=>db.stories[db.s],chap=()=>story().chapters[db.c];
const VOICES=[['irina','Ирина'],['denis','Денис'],['dmitri','Дмитрий'],['ruslan','Руслан']];
const TONES=[[1,'обычный'],[1.12,'выше, моложе'],[.9,'ниже, взрослее']];
let parts=[],i=0,playing=false,run=0,editing=false,worker,jobs={},n=0,cache=new Map();
const audio=new Audio();

function parse(t){let chat=false;return t.split(/\n+/).map(x=>x.trim()).filter(Boolean).map(x=>{
 if(/^чат(\s*[«"].*)?$/i.test(x)){chat=true;return{t:x,who:'Рассказчик',head:1}}
 const m=chat&&x.match(/^([^:]{1,30}):\s*(.+)$/);
 if(m)return{t:m[2],who:m[1],msg:1};
 chat=false;return{t:x,who:'Рассказчик'}})}
function options(sel,list,val){sel.replaceChildren(...list.map(([v,l])=>new Option(l,v)));sel.value=val}
function render(){stop();
 options($('story'),db.stories.map((s,k)=>[k,s.name]),db.s);
 options($('chap'),story().chapters.map((c,k)=>[k,c.title]),db.c);
 parts=chap()?parse(chap().text):[];i=0;
 $('text').replaceChildren(...parts.map((p,k)=>{const d=document.createElement('div');d.className='s'+(p.msg?(p.who==='Я'?' m me':' m'):'');
  if(p.msg){const b=document.createElement('b');b.textContent=p.who+'\n';d.append(b)}
  d.append(p.t);d.onclick=()=>start(k);return d}));
 if(!chap())$('text').textContent='Здесь пока пусто. Нажми «+ Глава».'}

const voiceOf=who=>db.voices[who]||{v:'irina',p:1};
function speak(text,v){const key=v+'|'+text;if(cache.has(key))return cache.get(key);
 if(!worker){worker=new Worker('tts.js',{type:'module'});
  worker.onmessage=({data:d})=>{if(d.progress!=null){$('status').textContent='Скачиваю голос: '+d.progress+'%';return}
   const j=jobs[d.id];delete jobs[d.id];d.error?j[1](Error(d.error)):j[0](URL.createObjectURL(d.blob))};
  worker.onerror=()=>{Object.values(jobs).forEach(j=>j[1](Error('не загрузился движок голоса')));jobs={};worker=null;cache.clear()}}
 const pr=new Promise((a,b)=>{jobs[++n]=[a,b];worker.postMessage({id:n,text,voiceId:`ru_RU-${v}-medium`})});
 cache.set(key,pr);pr.catch(()=>cache.delete(key));
 if(cache.size>30){const k=cache.keys().next().value;cache.get(k).then(URL.revokeObjectURL,()=>{});cache.delete(k)}
 return pr}
const chunks=t=>(t.match(/[^.!?…]+[.!?…]*["»)]*\s*/g)||[t]).reduce((a,s)=>{a.length&&(a.at(-1)+s).length<220?a[a.length-1]+=s:a.push(s);return a},[]).filter(s=>/[\p{L}\p{N}]/u.test(s));
function mark(){[...$('text').children].forEach((d,k)=>d.classList.toggle('on',k===i));$('text').children[i]?.scrollIntoView({block:'center',behavior:'smooth'})}
function stop(){playing=false;run++;audio.pause();$('play').textContent='▶'}
async function start(k){if(!parts.length)return;stop();playing=true;const my=run;i=k;$('play').textContent='⏸';
 // разрешаем звук на iPhone прямо в момент нажатия
 audio.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';audio.play().catch(()=>{});
 try{for(;i<parts.length&&my===run;i++){mark();const p=parts[i],{v,p:tone}=voiceOf(p.who),list=chunks(p.t);
   for(let j=0;j<list.length;j++){$('status').textContent='Готовлю голос…';
    const url=await speak(list[j],v);if(my!==run)return;
    const nx=list[j+1]||parts[i+1]?.t;
    if(nx)speak(list[j+1]||chunks(nx)[0]||nx,list[j+1]?v:voiceOf(parts[i+1].who).v).catch(()=>{});
    audio.src=url;audio.preservesPitch=audio.webkitPreservesPitch=tone===1;audio.playbackRate=audio.defaultPlaybackRate=tone*$('rate').value;
    $('status').textContent=p.who+' · '+(i+1)+' из '+parts.length;
    await new Promise((a,b)=>{audio.onended=a;audio.onerror=b;audio.play().catch(b)});if(my!==run)return}}
  stop();$('status').textContent='Глава закончилась'}
 catch(e){if(my===run){stop();$('status').textContent='Ошибка: '+(e.message||'звук не запустился')+'. Проверь интернет и нажми ▶'}}}
$('play').onclick=()=>playing?stop():start(Math.min(i,parts.length-1));
$('prev').onclick=()=>start(Math.max(0,i-1));$('next').onclick=()=>start(Math.min(parts.length-1,i+1));
$('story').onchange=e=>{db.s=+e.target.value;db.c=0;save();render()};
$('chap').onchange=e=>{db.c=+e.target.value;save();render()};
$('addStory').onclick=()=>{const name=prompt('Название фанфика');if(!name)return;db.stories.push({name,chapters:[]});db.s=db.stories.length-1;db.c=0;save();render()};
const open=e=>{editing=e;$('title').value=e?chap().title:'';$('body').value=e?chap().text:'';$('ed').showModal()};
$('add').onclick=()=>open(false);$('edit').onclick=()=>chap()&&open(true);$('cancel').onclick=()=>$('ed').close();
$('save').onclick=()=>{const text=$('body').value.trim();if(!text)return alert('Вставь текст');
 const c={title:$('title').value.trim()||'Без названия',text};
 if(editing)story().chapters[db.c]=c;else db.c=story().chapters.push(c)-1;save();$('ed').close();render()};
$('del').onclick=()=>{if(chap()&&confirm('Удалить главу «'+chap().title+'»?')){story().chapters.splice(db.c,1);db.c=0;save();render()}};
$('voices').onclick=()=>{stop();const names=[...new Set(['Рассказчик',...parts.map(p=>p.who)])];
 $('vlist').replaceChildren(...names.map(who=>{const box=document.createElement('div'),row=document.createElement('div'),a=document.createElement('select'),t=document.createElement('select'),b=document.createElement('button');
  row.className='row';b.textContent='▶';const cur=voiceOf(who);options(a,VOICES,cur.v);options(t,TONES,cur.p);
  a.onchange=t.onchange=()=>{db.voices[who]={v:a.value,p:+t.value};save()};
  b.onclick=async()=>{audio.play().catch(()=>{});b.textContent='…';try{audio.src=await speak('Привет! Вот так звучит мой голос.',a.value);audio.preservesPitch=+t.value===1;audio.playbackRate=audio.defaultPlaybackRate=+t.value;await audio.play();b.textContent='▶'}catch(e){b.textContent='⚠️'}};
  row.append(a,t,b);box.append(who,row);return box}));$('vd').showModal()};
$('vclose').onclick=()=>$('vd').close();$('bk').onclick=()=>$('bd').showModal();$('bclose').onclick=()=>$('bd').close();
$('exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='fanfics.json';a.click()};
$('imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
 if(!d.stories?.length||!d.stories.every(s=>Array.isArray(s.chapters)))throw 0;
 if(!confirm('Заменить текущий архив копией?'))return;db={voices:{},...d,s:0,c:0};save();$('bd').close();render()}catch(x){alert('Это не копия этого архива')}};
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();
