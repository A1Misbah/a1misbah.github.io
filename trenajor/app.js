/* ===== Хранилище и состояние ===== */
const KEY='hadith_trainer_v1';
const DAY=86400000;
const INTERVALS=[1,2,4,8,16,32,60];           // уровни 1..7
const STAGES=[L("Чтение"),L("Сборка"),L("Пропуски"),L("По памяти"),L("Тасмиʿ")];
const today=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};

const DEFAULT={
  srs:{},            // "h3" / "w3_0"  ->  {lvl, due, stage, lapses, seen}
  streak:0, lastDay:0, history:{},   // "2026-12-23": {h:3,w:12}
  cfg:{ newPerDay:1, wordsPerDay:15, arPerDay:12, trPerDay:10, strict:false, typing:false, ru:true },
  sec:'h',
  v:1
};
let S=load();
function load(){
  try{const r=localStorage.getItem(KEY); if(r){const o=JSON.parse(r); return Object.assign({},DEFAULT,o,{cfg:Object.assign({},DEFAULT.cfg,o.cfg||{})});}}catch(e){}
  return JSON.parse(JSON.stringify(DEFAULT));
}
function save(){ S.u=Date.now(); try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){} push(); cloudPush(); }

function item(id){ if(!S.srs[id]) S.srs[id]={lvl:0,due:0,stage:0,lapses:0,seen:0}; return S.srs[id]; }
function hid(h){return 'h'+h.id}
function wid(h,i){return 'w'+h.id+'_'+i}

function schedule(it,ok){
  it.seen=(it.seen||0)+1;
  if(ok){ it.lvl=Math.min((it.lvl||0)+1,INTERVALS.length); }
  else { it.lapses=(it.lapses||0)+1; it.lvl=Math.max(1,Math.floor((it.lvl||1)/2)); }
  it.due=today()+INTERVALS[Math.max(0,it.lvl-1)]*DAY;
}
function markDay(kind){
  const k=new Date().toISOString().slice(0,10);
  S.history[k]=S.history[k]||{h:0,w:0,a:0};
  S.history[k][kind]=(S.history[k][kind]||0)+1;
  const t=today();
  if(S.lastDay!==t){ S.streak = (t-S.lastDay===DAY)? (S.streak||0)+1 : 1; S.lastDay=t; }
  save();
}

/* ===== Очереди ===== */
function hadithState(h){
  const it=S.srs[hid(h)];
  if(!it||!it.seen&&it.stage===0&&!it.due) return {st:'new',it:it||null};
  if(it.stage<5) return {st:'learning',it};
  return {st: it.due<=today() ? 'due':'known', it};
}
function dueHadiths(){ return HADITHS.filter(h=>{const it=S.srs[hid(h)]; return it && it.stage>=5 && it.due<=today();}); }
function learningHadiths(){ return HADITHS.filter(h=>{const it=S.srs[hid(h)]; return it && it.stage>0 && it.stage<5;}); }
function newHadiths(){ return HADITHS.filter(h=>!S.srs[hid(h)] || (!S.srs[hid(h)].stage && !S.srs[hid(h)].seen)); }
function unlockedWords(){
  const out=[];
  HADITHS.forEach(h=>{ const it=S.srs[hid(h)]; if(it&&it.stage>=1) h.words.forEach((w,i)=>out.push({h,w,i,id:wid(h,i)})); });
  return out;
}
function dueWords(){ return unlockedWords().filter(o=>{const it=S.srs[o.id]; return it&&it.due<=today();}); }
function newWords(){ return unlockedWords().filter(o=>!S.srs[o.id]); }

/* ===== Арабский раздел: очереди ===== */
const AR_PICS=AR_WORDS.filter(w=>w.i!=null);
const AR_LETTERS=(()=>{const o=[];AR_PICS.forEach(w=>{if(!o.includes(w.l))o.push(w.l)});return o})();
function awid(w){return 'aw'+w.i}
function arSeen(){ return AR_PICS.filter(w=>S.srs[awid(w)]); }
function arDue(){ return AR_PICS.filter(w=>{const it=S.srs[awid(w)]; return it&&it.due<=today();}); }
function arNew(){ return AR_PICS.filter(w=>!S.srs[awid(w)]); }
function arKnown(){ return AR_PICS.filter(w=>(S.srs[awid(w)]?.lvl||0)>=3); }
/* режим «слово и перевод»: та же база слов, свой прогресс */
function atid(w){return 'at'+w.t}
function trSeen(){ return AR_WORDS.filter(w=>S.srs[atid(w)]); }
function trDue(){ return AR_WORDS.filter(w=>{const it=S.srs[atid(w)]; return it&&it.due<=today();}); }
function trNew(){ return AR_WORDS.filter(w=>!S.srs[atid(w)]); }
function trKnown(){ return AR_WORDS.filter(w=>(S.srs[atid(w)]?.lvl||0)>=3); }
function trQueue(){
  const d=trDue(); const q=Math.max(0,S.cfg.trPerDay-(S.history[new Date().toISOString().slice(0,10)]?.t||0));
  return d.length + Math.min(trNew().length, Math.max(0,q-d.length));
}
function arLetterStat(l){
  const ws=AR_PICS.filter(w=>w.l===l);
  return {all:ws.length, seen:ws.filter(w=>S.srs[awid(w)]).length, known:ws.filter(w=>(S.srs[awid(w)]?.lvl||0)>=3).length, words:ws};
}
function arQueue(){
  const d=arDue(); const q=Math.max(0,S.cfg.arPerDay-(S.history[new Date().toISOString().slice(0,10)]?.a||0));
  return d.length + Math.min(arNew().length, Math.max(0,q-d.length));
}

/* ===== Утилиты ===== */
const TASHKEEL=/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g;
function stripT(s){return s.replace(TASHKEEL,'')}
function norm(s,strict){
  s=(s||'').replace(/[«»"'(),.:؛؟!–—\-]/g,' ').replace(/\s+/g,' ').trim();
  if(!strict){ s=stripT(s).replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه'); }
  return s;
}
function tokens(t){ return t.split(/\s+/).filter(Boolean); }
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(arr,n,not){ return shuffle(arr.filter(x=>x!==not)).slice(0,n); }
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function plural(n,a,b,c){const m=n%100;if(m>=11&&m<=14)return c;const k=n%10;return k===1?a:(k>=2&&k<=4?b:c)}

/* ===== Роутер ===== */
let route={name:'home',arg:null}, session=null;
const V=document.getElementById('view');
const TOP=['home','hadiths','words','letters','arwords','progress','settings','me','teacher'];
function go(name,arg){ route={name,arg:arg??null}; session=null; if(TOP.includes(name)) location.hash=name; render(); window.scrollTo(0,0); }
function setSec(sec){ if(S.sec===sec)return; S.sec=sec; save(); go('home'); }
addEventListener('hashchange',()=>{const h=location.hash.slice(1); if(h&&h!==route.name&&TOP.includes(h))go(h);});

const TABS={
 h:[['home',"Сегодня",'M3 10.5 12 3l9 7.5|M5 9.5V20h14V9.5'],
    ['hadiths',"Хадисы",'M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z|M4 18.5h15v2H6a2 2 0 0 1-2-2z'],
    ['words',"Слова",'M4 7h16M4 12h10M4 17h7'],
    ['progress',"Прогресс",'M4 19V10M10 19V5M16 19v-6M22 19H2'],
    ['settings',"Ещё",'M4 7h16M4 12h16M4 17h16']],
 a:[['home',"Сегодня",'M3 10.5 12 3l9 7.5|M5 9.5V20h14V9.5'],
    ['letters',"Буквы",'M4 20 10 4l6 16M6.5 14h7|M18 20V9'],
    ['arwords',"Слова",'M3 5h18v14H3z|M3 10h18M9 10v9'],
    ['progress',"Прогресс",'M4 19V10M10 19V5M16 19v-6M22 19H2'],
    ['settings',"Ещё",'M4 7h16M4 12h16M4 17h16']]
};
const SUBOF={hadith:'hadiths',drill:'hadiths',wordquiz:'words',letter:'letters',arquiz:'arwords',trquiz:'arwords'};
function paintTabs(){
  const box=document.getElementById('tabs'); box.innerHTML='';
  const cur=SUBOF[route.name]||route.name;
  TABS[S.sec].forEach(([id,label,path])=>{
    const b=el(`<button class="tab ${cur===id?'on':''}" data-go="${id}"><svg viewBox="0 0 24 24">${path.split('|').map(d=>`<path d="${d}"/>`).join('')}</svg>${L(label)}</button>`);
    b.onclick=()=>go(id); box.appendChild(b);
  });
}
function secSwitch(){
  const n=add(`<div class="secsw"><button class="${S.sec==='h'?'on':''}${L("\">Хадисы")}</button><button class="${S.sec==='a'?'on':''}${L("\">Арабский")}</button></div>`);
  n.children[0].onclick=()=>setSec('h'); n.children[1].onclick=()=>setSec('a');
}

function render(){
  document.body.dataset.sec=S.sec;
  document.getElementById('brandsub').textContent = S.sec==='a' ? 'اللغة العربية — كتاب الدروس' : 'مقرر الحديث — المستوى الأول';
  document.getElementById('streak').textContent='🔥 '+(S.streak||0);
  const f={home:vHome,hadiths:vHadiths,hadith:vHadith,drill:vDrill,words:vWords,wordquiz:vWordQuiz,
           letters:vLetters,letter:vLetter,arwords:vArWords,arquiz:vArQuiz,
           progress:vProgress,settings:vSettings,me:vMe,teacher:vTeacher,trquiz:vTrQuiz}[route.name]||vHome;
  V.innerHTML=''; V.className='wrap fade';
  if(TOP.includes(route.name)&&route.name!=='settings'&&route.name!=='me'&&route.name!=='teacher') secSwitch();
  f(); paintTabs();
}
function picStyle(i){ const c=i%SPRITE_COLS, r=(i/SPRITE_COLS)|0;
  return `background-position:${c/(SPRITE_COLS-1)*100}% ${r/(SPRITE_ROWS-1)*100}%`; }
function el(html){ const d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstElementChild; }
function add(html){ const n=el(html); V.appendChild(n); return n; }

/* ===== Экран: Сегодня ===== */
function vHome(){ return S.sec==='a'?vHomeAr():vHomeH(); }
function vHomeH(){
  const dh=dueHadiths(), lh=learningHadiths(), dw=dueWords(), nw=newWords();
  const quotaW=Math.max(0,S.cfg.wordsPerDay-(S.history[new Date().toISOString().slice(0,10)]?.w||0));
  const wQueue=dw.length+Math.min(nw.length,Math.max(0,quotaW-dw.length));
  const hQueue=dh.length+lh.length;
  const k=new Date().toISOString().slice(0,10), hist=S.history[k]||{h:0,w:0};
  const doneToday=(hist.h||0)+(hist.w||0);
  const goalTotal=Math.max(1,doneToday+dh.length+lh.length*2+wQueue);
  const pc=Math.min(100,Math.round(doneToday/goalTotal*100));

  add(`<h1>${L("Сегодня")}</h1>`);
  add(`<p class="lead">${pc>=100?L("Норма на сегодня выполнена. Можно продолжать."):L("Норма на сегодня: ")+goalTotal+' '+plural(goalTotal,L("повторение"),L("повторения"),L("повторений"))+'.'}</p>`);
  const prog=add(`<div class="card"><div class="row" style="margin-bottom:9px"><b>${doneToday} ${L("из")} ${goalTotal}</b><span class="badge ${pc>=100?'':'grey'}" style="margin-inline-start:auto">${pc}%</span></div><div class="bar"><i style="width:${pc}%"></i></div></div>`);

  if(hQueue===0&&wQueue===0&&newHadiths().length===0){
    add(`<div class="note">${L("На сегодня всё повторено. Возвращайся завтра — или открой любой хадис и повтори вручную.")}</div>`);
  }

  if(hQueue>0){
    const c=add(`<div class="card tap"><div class="row"><div style="flex:1">
      <b>${L("Хадисы")}</b><div class="small muted">${dh.length?dh.length+' '+plural(dh.length,L("хадис к повторению"),L("хадиса к повторению"),L("хадисов к повторению")):''}${dh.length&&lh.length?' · ':''}${lh.length?lh.length+L(" в процессе заучивания"):''}</div>
      </div><span class="badge">${hQueue}</span></div></div>`);
    c.onclick=()=>startHadithSession();
  }
  if(wQueue>0){
    const c=add(`<div class="card tap"><div class="row"><div style="flex:1">
      <b>${L("Слова из шарха")}</b><div class="small muted">${dw.length?dw.length+L(" к повторению"):''}${dw.length&&wQueue-dw.length>0?' · ':''}${wQueue-dw.length>0?(wQueue-dw.length)+L(" новых"):''}</div>
      </div><span class="badge">${wQueue}</span></div></div>`);
    c.onclick=()=>startWordSession(wQueue);
  }
  const nh=newHadiths();
  if(nh.length && lh.length<2){
    const h=nh[0];
    const c=add(`<div class="card tap"><div class="row"><div style="flex:1">
      <b>${L("Новый хадис №")} ${h.id}</b><div class="small muted">${esc(L(h.titleRu))}</div></div><span class="badge grey">${L("начать")}</span></div></div>`);
    c.onclick=()=>go('drill',{ids:[h.id],mode:'learn'});
  }

  add(`<h3>${L("Разделы книги")}</h3>`);
  ['الفضائل','الطهارة'].forEach(sec=>{
    const list=HADITHS.filter(h=>h.section===sec);
    const done=list.filter(h=>(S.srs[hid(h)]?.stage||0)>=5).length;
    add(`<div class="card"><div class="row" style="margin-bottom:8px"><b class="ar-sm" style="font-size:1.05rem">${sec}</b>
      <span class="small muted">${L(list[0].sectionRu)}</span><span class="small muted" style="margin-inline-start:auto">${done}/${list.length}</span></div>
      <div class="bar"><i style="width:${Math.round(done/list.length*100)}%"></i></div></div>`);
  });
}

/* ===== Экран: список хадисов ===== */
function vHadiths(){
  add(`<h1>${L("12 хадисов")}</h1>`);
  add(`<p class="lead">${L("Нажми на хадис, чтобы открыть карточку: текст, разбор слов, смысл и пользы.")}</p>`);
  let week=0;
  HADITHS.forEach(h=>{
    if(h.week!==week){ week=h.week; add(`<h3>${L("Неделя")} ${week} · ${h.section==='الفضائل'?L("Достоинства"):L("Очищение")}</h3>`); V.appendChild(el('<div class="card" data-wk></div>')); }
    const box=V.querySelector('.card[data-wk]:last-of-type');
    const st=S.srs[hid(h)]||{stage:0};
    const stage=st.stage||0;
    const lbl = stage>=5 ? (st.due<=today()?L("повторить"):L("выучен")) : (stage>0?STAGES[stage]:L("не начат"));
    const n=el(`<div class="listitem"><div class="n ${stage>=5?'done':''}">${h.id}</div>
      <div class="t"><b>${esc(L(h.titleRu))}</b><span>${esc(stripT(h.text).slice(0,52))}…</span></div>
      <span class="badge ${stage>=5?(st.due<=today()?'warn':''):'grey'}">${lbl}</span></div>`);
    n.onclick=()=>go('hadith',h.id);
    box.appendChild(n);
  });
}

/* ===== Экран: карточка хадиса ===== */
function vHadith(){
  const h=HADITHS.find(x=>x.id===route.arg); if(!h)return go('hadiths');
  const st=S.srs[hid(h)]||{stage:0,lvl:0};
  const b=add(`<button class="back">${L("← Все хадисы")}</button>`); b.onclick=()=>go('hadiths');
  add(`<h1>${L("Хадис №")} ${h.id}</h1>`);
  add(`<p class="lead">${esc(L(h.titleRu))} · ${esc(L(h.sectionRu))} ${L("· неделя")} ${h.week}</p>`);
  add(`<div class="card"><div class="ar-sm muted" style="font-size:1rem">${esc(h.narrator)}</div>
    <div class="ar" style="color:var(--accent-ink);margin:10px 0">${esc(h.text)}</div>
    <div class="ar-sm muted" style="font-size:.95rem">${esc(h.takhrij)}</div></div>`);
  add(`<div class="note">${esc(L(h.textRu))}</div>`);

  add(`<h3>${L("شرح الكلمات — разбор слов")}</h3>`);
  add(`<div class="card" style="padding:4px 14px">
    ${h.words.map(w=>`<div class="wrow">
      <div class="ar-sm" style="font-size:1.45rem;color:var(--accent-ink);margin-bottom:2px">${esc(w.ar)}</div>
      <div class="ar-sm" style="font-size:1.1rem">${esc(w.ma)}</div>
      <div class="ar-sm muted" style="font-size:1rem">مثال: ${esc(w.ex)}</div>
      ${true?`<div class="small muted" style="margin-top:3px">${esc(L(w.ru))}</div>`:''}
    </div>`).join('')}</div>`);

  add(`<h3>${L("المعنى الإجمالي — общий смысл")}</h3>`);
  add(`<div class="card"><div class="ar-sm">${esc(h.meaningAr)}</div></div>`);

  add(`<h3>${L("فوائد الحديث — пользы")}</h3>`);
  add(`<div class="card"><ol class="ben ar-sm" style="font-size:1.05rem">${h.benefits.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`);

  add(`<h3>${L("Твой прогресс по этому хадису")}</h3>`);
  add(`<div class="card"><div class="row"><span class="small muted">${(st.stage||0)>=5?L("Выучен, в повторении (уровень ")+(st.lvl||1)+')':L("Ступень: ")+STAGES[st.stage||0]}</span>
    <span class="small muted" style="margin-inline-start:auto">${st.due?(L("следующее повторение: ")+new Date(st.due).toLocaleDateString(LOCALE())):''}</span></div>
    <div class="steps">${STAGES.map((_,i)=>`<i class="${(st.stage||0)>i?'done':((st.stage||0)===i?'now':'')}"></i>`).join('')}</div></div>`);
  const t=add(`<button class="btn primary wide" style="margin-top:6px">${L("Тренировать этот хадис")}</button>`);
  t.onclick=()=>go('drill',{ids:[h.id],mode:'single'});
}

/* ===== Сессия хадисов ===== */
function startHadithSession(){
  const ids=[...learningHadiths(),...dueHadiths()].map(h=>h.id);
  if(!ids.length) return;
  go('drill',{ids:shuffle(ids),mode:'session'});
}
function vDrill(){
  if(!session){
    const a=route.arg||{ids:[],mode:'single'};
    session={ids:a.ids.slice(),mode:a.mode,i:0,done:0,fail:0,sub:null};
  }
  if(session.i>=session.ids.length) return drillDone();
  const h=HADITHS.find(x=>x.id===session.ids[session.i]);
  const it=item(hid(h));
  let stage=it.stage||0;
  if(stage>=5) stage=[2,3,4][Math.floor(Math.random()*3)];   // повторение: пропуски / по памяти / тасмиʿ
  drawStage(h,it,stage);
}
function drillHeader(h,stage){
  const b=add(`<button class="back">${L("← Выйти")}</button>`); b.onclick=()=>go(session.mode==='session'?'home':'hadiths');
  add(`<div class="q-top"><span class="q-kind">${L("Хадис")} ${h.id} · ${STAGES[stage]}</span>
    <div class="bar" style="max-width:140px"><i style="width:${Math.round((session.i+stage/5)/session.ids.length*100)}%"></i></div>
    <span class="small muted">${session.i+1}/${session.ids.length}</span></div>`);
}
function nextCard(ok,it,kind){
  let stay=false;
  if(kind==='advance'){
    it.stage=Math.min(5,(it.stage||0)+1);
    if(it.stage===5){ it.lvl=1; it.due=today()+DAY; }
    else stay=true;               // тот же хадис — следующая ступень, в один присест
  } else { schedule(it,ok); }
  markDay('h');
  session.done++; if(!ok)session.fail++;
  if(!stay) session.i++;
  save(); render(); window.scrollTo(0,0);
}
function drillDone(){
  V.innerHTML='';
  add(`<div class="done-screen"><div class="big">${session.fail===0?'✅':'👍'}</div>
    <h1 style="margin:0">${L("Готово")}</h1>
    <p class="lead">${session.done} ${plural(session.done,L("карточка"),L("карточки"),L("карточек"))}${session.fail?L(", ошибок: ")+session.fail:L(", без ошибок")}.</p></div>`);
  const dw=dueWords().length+Math.min(newWords().length,S.cfg.wordsPerDay);
  if(dw>0){ const b=add(`<button class="btn primary wide">${L("Перейти к словам (")}${dw})</button>`); b.onclick=()=>startWordSession(dw); }
  const b2=add(`<button class="btn wide ghost" style="margin-top:9px">${L("На главную")}</button>`); b2.onclick=()=>go('home');
}

function drawStage(h,it,stage){
  drillHeader(h,stage);
  if(stage===0) return stRead(h,it);
  if(stage===1) return stAssemble(h,it);
  if(stage===2) return stCloze(h,it);
  if(stage===3) return stRecall(h,it);
  return stTasmi(h,it);
}

/* Ступень 0 — чтение */
function stRead(h,it){
  add(`<div class="card"><div class="ar-sm muted" style="font-size:.95rem">${esc(h.narrator)}</div>
    <div class="ar" style="color:var(--accent-ink);margin:8px 0">${esc(h.text)}</div>
    <div class="ar-sm muted" style="font-size:.9rem">${esc(h.takhrij)}</div></div>`);
  add(`<div class="note small">${esc(L(h.textRu))}</div>`);
  add(`<div class="card"><h3 style="margin-top:0">${L("Слова")}</h3>${h.words.map(w=>
    `<div style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="ar-sm" style="font-size:1.15rem">${esc(w.ar)}</span>
     <span class="ar-sm muted" style="font-size:.98rem"> — ${esc(w.ma)}</span>
     ${true?`<div class="small muted">${esc(L(w.ru))}</div>`:''}</div>`).join('')}</div>`);
  add(`<div class="hint">${L("Прочитай вслух три раза, следя за огласовками. Потом нажми «Прочитала» — начнётся сборка из слов.")}</div>`);
  const b=add(`<button class="btn primary wide">${L("Прочитала")}</button>`);
  b.onclick=()=>nextCard(true,it,'advance');
}

/* Общий сборщик: совпадение по тексту, одинаковые слова взаимозаменяемы */
function buildAssembler(area, toks, onFinish){
  area.innerHTML=`<div class="card"><div class="answer-box ar" id="ansbox"></div></div>
    <div id="pool" style="margin-bottom:12px"></div>
    <button class="btn ghost wide sm" id="undo">${L("Убрать последнее слово")}</button>`;
  const ansbox=area.querySelector('#ansbox'), pool=area.querySelector('#pool');
  let used=[], wrong=0;
  const paint=()=>ansbox.innerHTML=toks.slice(0,used.length).map(esc).join(' ');
  shuffle(toks.map((t,i)=>({t,i}))).forEach(o=>{
    const c=el(`<span class="chip">${esc(o.t)}</span>`);
    c.onclick=()=>{
      if(c.classList.contains('used')) return;
      if(o.t===toks[used.length]){
        used.push(c); c.classList.add('used'); paint();
        if(used.length===toks.length) onFinish(wrong);
      } else { c.classList.add('wrongf'); wrong++; setTimeout(()=>c.classList.remove('wrongf'),320); }
    };
    pool.appendChild(c);
  });
  area.querySelector('#undo').onclick=()=>{ const c=used.pop(); if(c){ c.classList.remove('used'); paint(); } };
  paint();
}
function assembleResult(area,h,it,wrong,allow){
  area.insertAdjacentHTML('beforeend',
    `<div class="${wrong===0?'note':'hint'}" style="margin-top:12px">${wrong===0?L("Собрано без единой ошибки."):L("Ошибок при сборке: ")+wrong+L(". Перечитай хадис ещё раз.")}</div>
     <div class="card"><div class="ar" style="color:var(--accent-ink)">${esc(h.text)}</div></div>`);
  const b=el(`<button class="btn primary wide">${L("Дальше")}</button>`);
  b.onclick=()=>nextCard(wrong<=allow, it, (it.stage||0)>=5?'srs':'advance');
  area.appendChild(b);
}

/* Ступень 1 — сборка с показом текста */
function stAssemble(h,it){
  const toks=tokens(h.text);
  const preview=add(`<div class="card"><div class="ar" style="color:var(--accent-ink)">${esc(h.text)}</div></div>`);
  const hint=add(`<div class="hint">${L("Запомни порядок, затем собери хадис заново. Текст скоро исчезнет.")}</div>`);
  const area=add(`<div></div>`);
  let started=false, sk=null;
  const begin=()=>{ if(started)return; started=true;
    preview.remove(); hint.remove(); if(sk)sk.remove();
    buildAssembler(area,toks,w=>assembleResult(area,h,it,w,1)); };
  sk=add(`<button class="btn ghost wide sm">${L("Скрыть текст и собрать")}</button>`);
  sk.onclick=begin;
  setTimeout(begin,Math.min(14000,4000+toks.length*400));
}

/* Ступень 2 — пропуски */
function stCloze(h,it){
  const toks=tokens(h.text);
  const level=(it.stage||0)>=5?2:1;                       // в повторении прячем больше
  const every=level===1?3:2;
  const hide=toks.map((t,i)=>i>0&&i%every===0).map((v,i)=>v&&toks[i].length>1);
  if(!hide.some(Boolean)) hide[Math.max(1,toks.length-1)]=true;
  const idxs=hide.map((v,i)=>v?i:-1).filter(i=>i>=0);
  add(`<div class="card"><div class="ar" id="cz"></div></div>`);
  const optBox=add(`<div id="opts"></div>`);
  let cur=0, wrong=0;
  const paint=()=>{
    document.getElementById('cz').innerHTML=toks.map((t,i)=>{
      if(!hide[i]) return esc(t);
      const k=idxs.indexOf(i);
      if(k<cur) return `<span style="color:var(--accent)">${esc(t)}</span>`;
      return `<span class="blank ${k===cur?'on':''}">___</span>`;
    }).join(' ');
  };
  const ask=()=>{
    paint();
    if(cur>=idxs.length) return finish();
    const right=toks[idxs[cur]];
    const hiddenNow=idxs.slice(cur+1).map(i=>toks[i]).filter(t=>t!==right&&t.length>1);
    const others=shuffle([...new Set(hiddenNow)]).slice(0,3);
    const pool=shuffle([...new Set(HADITHS.flatMap(x=>tokens(x.text)))]).filter(t=>t.length>2&&t!==right&&!others.includes(t));
    while(others.length<3&&pool.length) others.push(pool.pop());
    optBox.innerHTML='';
    shuffle([right,...others]).forEach(o=>{
      const b=el(`<button class="opt ar-sm" style="font-size:1.25rem">${esc(o)}</button>`);
      b.onclick=()=>{
        if(o===right){ b.classList.add('ok'); cur++; setTimeout(ask,260); }
        else { b.classList.add('no'); wrong++; }
      };
      optBox.appendChild(b);
    });
  };
  const finish=()=>{
    optBox.innerHTML=`<div class="${wrong===0?'note':'hint'}">${wrong===0?L("Все пропуски заполнены верно."):L("Ошибок: ")+wrong+'.'}</div>`;
    const b=el(`<button class="btn primary wide">${L("Дальше")}</button>`);
    b.onclick=()=>nextCard(wrong===0,it,(it.stage||0)>=5?'srs':'advance');
    optBox.appendChild(b);
  };
  ask();
}

/* Ступень 3 — по памяти */
function stRecall(h,it){
  if(S.cfg.typing){
    add(`<div class="hint">${L("Напиши хадис целиком по памяти.")} ${S.cfg.strict?L("Огласовки проверяются строго."):L("Огласовки можно не ставить — проверяются только буквы.")}</div>`);
    const ta=add(`<textarea class="ta" placeholder="اكتبي الحديث هنا..."></textarea>`);
    const b=add(`<button class="btn primary wide" style="margin-top:10px">${L("Проверить")}</button>`);
    b.onclick=()=>{
      const got=tokens(norm(ta.value,S.cfg.strict)), want=tokens(norm(h.text,S.cfg.strict)), real=tokens(h.text);
      let okc=0;
      const html=real.map((t,i)=>{
        const w=want[i], g=got[i];
        if(g===undefined) return `<span class="miss">${esc(t)}</span>`;
        if(g===w){okc++;return `<span class="ok">${esc(t)}</span>`}
        return `<span class="no">${esc(t)}</span>`;
      }).join(' ');
      const pc=Math.round(okc/want.length*100);
      b.remove(); ta.disabled=true;
      add(`<div class="card"><div class="small muted" style="margin-bottom:6px">${L("Совпало")} ${okc} ${L("из")} ${want.length} ${L("слов —")} ${pc}%</div><div class="ar diff">${html}</div></div>`);
      const n=add(`<button class="btn primary wide">${L("Дальше")}</button>`);
      n.onclick=()=>nextCard(pc>=90,it,(it.stage||0)>=5?'srs':'advance');
    };
    const sw=add(`<button class="btn ghost wide sm" style="margin-top:8px">${L("Собрать из слов вместо набора")}</button>`);
    sw.onclick=()=>{ V.innerHTML=''; drillHeader(h,3); stAssembleBlind(h,it); };
  } else {
    stAssembleBlind(h,it);
  }
}
function stAssembleBlind(h,it){
  add(`<div class="hint">${L("Собери хадис целиком по памяти. Текст не показывается.")}</div>`);
  const area=add(`<div></div>`);
  buildAssembler(area,tokens(h.text),w=>assembleResult(area,h,it,w,0));
}

/* Ступень 4 — тасмиʿ */
function stTasmi(h,it){
  add(`<div class="hint">${L("Тасмиʿ: прочитай хадис вслух по памяти целиком, как на уроке. Засеки время, потом открой текст и проверь себя честно.")}</div>`);
  const t=add(`<div class="timer">0:00</div>`);
  let sec=0; const iv=setInterval(()=>{sec++;t.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')},1000);
  const show=add(`<button class="btn primary wide">${L("Показать текст")}</button>`);
  show.onclick=()=>{
    clearInterval(iv); show.remove();
    add(`<div class="card"><div class="ar" style="color:var(--accent-ink)">${esc(h.text)}</div>
      <div class="ar-sm muted" style="font-size:.9rem">${esc(h.takhrij)}</div></div>`);
    add(`<h3>${L("Как прошло?")}</h3>`);
    const g=add(`<button class="btn good wide" style="margin-bottom:9px">${L("Рассказала полностью, без ошибок")}</button>`);
    const m=add(`<button class="btn wide" style="margin-bottom:9px">${L("Вспомнила, но с запинками")}</button>`);
    const bd=add(`<button class="btn bad wide">${L("Сбилась, надо учить заново")}</button>`);
    g.onclick=()=>{ if((it.stage||0)<5){it.stage=5;it.lvl=1;it.due=today()+DAY;markDay('h');session.i++;session.done++;save();render();} else nextCard(true,it,'srs'); };
    m.onclick=()=>{ if((it.stage||0)<5){it.stage=5;it.lvl=1;it.due=today()+DAY;markDay('h');session.i++;session.done++;save();render();} else nextCard(true,it,'srs'); };
    bd.onclick=()=>{ it.stage=Math.max(1,(it.stage||0)>=5?2:(it.stage||1)-1); it.lvl=1; it.due=today(); it.lapses=(it.lapses||0)+1;
      markDay('h'); session.i++; session.done++; session.fail++; save(); render(); };
  };
}

/* ===== Экран: слова ===== */
function vWords(){
  add(`<h1>${L("Слова из шарха")}</h1>`);
  const unl=unlockedWords(), dw=dueWords(), nwd=newWords();
  add(`<p class="lead">${L("Всего в книге 51 слово. Слово открывается, когда ты начала учить его хадис.")}</p>`);
  if(!unl.length){
    add(`<div class="hint">${L("Пока нет ни одного открытого слова. Начни первый хадис на вкладке «Сегодня» — и слова из его таблицы появятся здесь.")}</div>`);
  } else {
    const n=Math.min(unl.length, dw.length+Math.min(nwd.length,S.cfg.wordsPerDay));
    const b=add(`<button class="btn primary wide">${L("Тренировать")} ${n} ${plural(n,L("слово"),L("слова"),L("слов"))}</button>`);
    b.onclick=()=>startWordSession(n);
    const b2=add(`<button class="btn ghost wide" style="margin-top:9px">${L("Все открытые слова вперемешку (")}${unl.length})</button>`);
    b2.onclick=()=>startWordSession(unl.length,true);
  }
  add(`<h3>${L("Словарь по хадисам")}</h3>`);
  HADITHS.forEach(h=>{
    const open=(S.srs[hid(h)]?.stage||0)>=1;
    const known=h.words.filter((w,i)=>(S.srs[wid(h,i)]?.lvl||0)>=3).length;
    const c=add(`<div class="card"><div class="row" style="margin-bottom:${open?'8px':'0'}">
      <span class="n badge ${open?'':'grey'}">${h.id}</span><b style="font-size:.93rem">${esc(L(h.titleRu))}</b>
      <span class="small muted" style="margin-inline-start:auto">${open?known+'/'+h.words.length:L("закрыто")}</span></div>
      ${open?`<div style="display:flex;flex-wrap:wrap;gap:6px">${h.words.map((w,i)=>{
        const lv=S.srs[wid(h,i)]?.lvl||0;
        return `<span class="chip" style="font-size:1.05rem;padding:4px 10px;margin:0;${lv>=3?'border-color:var(--accent);background:var(--accent-soft)':''}">${esc(w.ar)}</span>`;
      }).join('')}</div>`:''}</div>`);
  });
}

/* ===== Сессия слов ===== */
const WTYPES=[
  {k:'ar2ru', q:()=>L("Как это слово переводится?"), kind:L("Арабский → русский")},
  {k:'ru2ar', q:()=>L("Какое арабское слово это значит?"), kind:L("Русский → арабский")}
];
function startWordSession(n,all){
  let pool = all? shuffle(unlockedWords()) : [...shuffle(dueWords()), ...shuffle(newWords())];
  pool=pool.slice(0,Math.max(1,n));
  if(!pool.length) return;
  session={queue:pool,i:0,done:0,fail:0};
  route={name:'wordquiz',arg:null}; render(); window.scrollTo(0,0);
}
function vWordQuiz(){
  if(!session||!session.queue) return go('words');
  if(session.i>=session.queue.length){
    V.innerHTML='';
    add(`<div class="done-screen"><div class="big">${session.fail===0?'🌟':'👍'}</div><h1 style="margin:0">${L("Слова пройдены")}</h1>
      <p class="lead">${session.done} ${plural(session.done,L("слово"),L("слова"),L("слов"))}${session.fail?L(", ошибок: ")+session.fail:L(", без ошибок")}.</p></div>`);
    const b=add(`<button class="btn primary wide">${L("На главную")}</button>`); b.onclick=()=>go('home'); return;
  }
  const o=session.queue[session.i];
  const it=item(o.id);
  const t=WTYPES[((it.seen||0)+session.i)%WTYPES.length];
  const all=unlockedWords().length>=4?unlockedWords():HADITHS.flatMap(h=>h.words.map((w,i)=>({h,w,i,id:wid(h,i)})));
  const sameH=all.filter(x=>x.h.id===o.h.id&&x.id!==o.id);
  const others=[...shuffle(sameH),...shuffle(all.filter(x=>x.h.id!==o.h.id&&x.id!==o.id))].slice(0,3);

  const b=add(`<button class="back">${L("← Выйти")}</button>`); b.onclick=()=>go('words');
  add(`<div class="q-top"><span class="q-kind">${t.kind}</span>
    <div class="bar" style="max-width:130px"><i style="width:${Math.round(session.i/session.queue.length*100)}%"></i></div>
    <span class="small muted">${session.i+1}/${session.queue.length}</span></div>`);
  add(`<p class="lead" style="margin-bottom:10px">${t.q()}</p>`);

  let prompt='', right='', opts=[], ruOpts=false;
  if(t.k==='ar2ru'){ prompt=`<div class="ar" style="font-size:2rem;color:var(--accent-ink);text-align:center">${esc(o.w.ar)}</div>`;
    right=L(o.w.ru); opts=[L(o.w.ru),...others.map(x=>L(x.w.ru))]; ruOpts=true; }
  if(t.k==='ru2ar'){ prompt=`<div style="font-size:1.2rem;text-align:center;font-weight:500">${esc(L(o.w.ru))}</div>`;
    right=o.w.ar; opts=[o.w.ar,...others.map(x=>x.w.ar)]; }
  opts=[...new Set(opts)];
  add(`<div class="card" style="padding:22px 16px">${prompt}</div>`);
  const box=add(`<div></div>`);
  let answered=false;
  shuffle(opts).forEach(x=>{
    const btn=el(`<button class="opt ${ruOpts?'ru':'ar-sm'}" ${ruOpts?'':'style="font-size:1.2rem"'}>${esc(x)}</button>`);
    btn.onclick=()=>{
      if(answered)return; answered=true;
      const ok=x===right;
      btn.classList.add(ok?'ok':'no');
      if(!ok) [...box.children].forEach(c=>{ if(c.textContent===right) c.classList.add('ok'); });
      schedule(it,ok); markDay('w'); session.done++; if(!ok)session.fail++;
      save();
      const info=el(`<div class="card" style="margin-top:12px">
        <div class="ar-sm" style="font-size:1.45rem;color:var(--accent-ink)">${esc(o.w.ar)}</div>
        <div style="font-weight:600;margin:2px 0 6px">${esc(L(o.w.ru))}</div>
        <div class="ar-sm">${esc(o.w.ma)}</div>
        <div class="ar-sm muted" style="font-size:1rem">مثال: ${esc(o.w.ex)}</div>
        <div class="small muted" style="margin-top:6px">${L("Хадис №")} ${o.h.id} · ${esc(L(o.h.titleRu))}</div></div>`);
      box.appendChild(info);
      const nx=el(`<button class="btn primary wide" style="margin-top:10px">${L("Дальше")}</button>`);
      nx.onclick=()=>{ session.i++; render(); window.scrollTo(0,0); };
      box.appendChild(nx);
    };
    box.appendChild(btn);
  });
}

/* ===== Экран: прогресс ===== */
function vProgress(){ return S.sec==='a'?vProgressAr():vProgressH(); }
function vProgressH(){
  add(`<h1>${L("Прогресс: хадисы")}</h1>`);
  const learned=HADITHS.filter(h=>(S.srs[hid(h)]?.stage||0)>=5).length;
  const inwork=learningHadiths().length;
  const allW=HADITHS.reduce((a,h)=>a+h.words.length,0);
  const knownW=HADITHS.reduce((a,h)=>a+h.words.filter((w,i)=>(S.srs[wid(h,i)]?.lvl||0)>=3).length,0);
  add(`<div class="card" style="text-align:center">
    <div class="ring" style="--p:${Math.round(learned/12*100)}"><div>${learned}/12</div></div>
    <div class="small muted">${L("хадисов выучено наизусть")}</div></div>`);
  add(`<div class="grid2">
    <div class="stat"><b>${inwork}</b><span>${L("в процессе")}</span></div>
    <div class="stat"><b>${knownW}/${allW}</b><span>${L("слов усвоено")}</span></div>
    <div class="stat"><b>${S.streak||0}</b><span>${plural(S.streak||0,L("день подряд"),L("дня подряд"),L("дней подряд"))}</span></div>
    <div class="stat"><b>${dueHadiths().length+dueWords().length}</b><span>${L("к повторению сегодня")}</span></div>
  </div>`);

  add(`<h3>${L("Последние 14 дней")}</h3>`);
  const days=[];
  for(let i=13;i>=0;i--){ const d=new Date(Date.now()-i*DAY); const k=d.toISOString().slice(0,10);
    days.push({k,d,n:((S.history[k]?.h||0)+(S.history[k]?.w||0))}); }
  const mx=Math.max(5,...days.map(d=>d.n));
  add(`<div class="card"><div style="display:flex;align-items:flex-end;gap:4px;height:90px">
    ${days.map(d=>`<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%">
      <div title="${d.k}: ${d.n}" style="background:${d.n?'var(--accent)':'var(--line)'};border-radius:4px;height:${Math.max(4,d.n/mx*84)}px"></div></div>`).join('')}
    </div><div class="row small muted" style="margin-top:7px"><span>${days[0].d.toLocaleDateString(LOCALE(),{day:'numeric',month:'short'})}</span>
    <span style="margin-inline-start:auto">${L("сегодня")}</span></div></div>`);

  add(`<h3>${L("По каждому хадису")}</h3>`);
  const box=add(`<div class="card"></div>`);
  HADITHS.forEach(h=>{
    const st=S.srs[hid(h)]||{stage:0};
    const due=st.due?new Date(st.due).toLocaleDateString(LOCALE(),{day:'numeric',month:'short'}):'—';
    const n=el(`<div class="listitem"><div class="n ${(st.stage||0)>=5?'done':''}">${h.id}</div>
      <div class="t"><b>${esc(L(h.titleRu))}</b><span style="direction:ltr;text-align:left;font-family:inherit">${(st.stage||0)>=5?L("повторение, уровень ")+(st.lvl||1)+' · '+due:STAGES[st.stage||0]}</span></div>
      <div class="steps" style="width:66px;flex:none">${STAGES.map((_,i)=>`<i class="${(st.stage||0)>i?'done':''}"></i>`).join('')}</div></div>`);
    n.onclick=()=>go('hadith',h.id); box.appendChild(n);
  });
}

/* ===== Экран: настройки ===== */
function vSettings(){
  add(`<h1>${L("Настройки")}</h1>`);
  const lw=add(`<div class="card"><b>${L("Язык")}</b>
    <div class="small muted" style="margin-top:3px">${L("Язык интерфейса и переводов")}</div>
    <div class="row" style="gap:8px;margin-top:10px">
      <button class="btn ${LANG==='ru'?'primary':'ghost'}" data-l="ru" style="flex:1">Русский</button>
      <button class="btn ${LANG==='uz'?'primary':'ghost'}" data-l="uz" style="flex:1">O\u02bbzbekcha</button>
    </div></div>`);
  lw.querySelectorAll('button[data-l]').forEach(b=>b.onclick=()=>setLang(b.dataset.l));
  add(`<div class="card"><b>${L("Прогресс и устройства")}</b>
    <div class="small muted" style="margin-top:3px" id="cloudnote">${esc(cloudText())}</div>
    ${CUID?L("<div class=\"small muted\" style=\"margin-top:6px\">Открой этот же сайт на другом телефоне под своим аккаунтом Claude, и прогресс будет там же.</div>"):''}</div>`);
  if(hasAPI()){
    const a=add(`<div class="card tap"><b>${W?esc(plainName(W.n)):L("Вход по имени и коду")}</b>
      <div class="small muted" style="margin-top:3px">${W?L("Прогресс сохраняется в общей базе"):L("Запасной вход, если аккаунта Claude нет")}</div></div>`);
    a.onclick=()=>go('me');
  }
  const c=add(`<div class="card"></div>`);
  const sw=(label,desc,key,onchange)=>{
    const n=el(`<div class="sw"><div><b style="font-size:.95rem">${label}</b><div class="small muted">${desc}</div></div>
      <button class="toggle ${S.cfg[key]?'on':''}"></button></div>`);
    n.querySelector('.toggle').onclick=e=>{ S.cfg[key]=!S.cfg[key]; save(); e.target.classList.toggle('on',S.cfg[key]); onchange&&onchange(); };
    c.appendChild(n);
  };
  sw(L("Строгие огласовки"),L("При наборе по памяти проверять харакаты точно"),'strict');
  sw(L("Набор с клавиатуры"),L("В ступени «По памяти» печатать текст вместо сборки из слов"),'typing');

  add(`<h3>${L("Дневная норма")}</h3>`);
  const c2=add(`<div class="card"></div>`);
  const num=(label,desc,key,min,max)=>{
    const n=el(`<div class="sw"><div><b style="font-size:.95rem">${label}</b><div class="small muted">${desc}</div></div>
      <input class="num" type="number" min="${min}" max="${max}" value="${S.cfg[key]}"></div>`);
    n.querySelector('input').onchange=e=>{ S.cfg[key]=Math.max(min,Math.min(max,+e.target.value||min)); save(); };
    c2.appendChild(n);
  };
  num(L("Слов из шарха в день"),L("Раздел «Хадисы»: сколько слов спрашивать"),'wordsPerDay',5,51);
  num(L("Новых хадисов в день"),L("Сколько новых хадисов открывать"),'newPerDay',1,3);
  num(L("Слов по картинкам в день"),L("Раздел «Арабский»: сколько слов спрашивать"),'arPerDay',5,40);
  num(L("Слов с переводом в день"),L("Раздел «Арабский»: заучивание слов без картинок"),'trPerDay',5,40);

  add(`<h3>${L("Как устроено повторение")}</h3>`);
  add(`<div class="card small">
    <p style="margin-top:0">${L("Каждый хадис проходит пять ступеней:")} <b>${L("чтение → сборка из слов → пропуски → по памяти → тасмиʿ")}</b>${L(". После тасмиʿ хадис считается выученным и уходит в интервальное повторение.")}</p>
    <p>${L("Интервалы: 1 → 2 → 4 → 8 → 16 → 32 → 60 дней. Ответила верно — интервал растёт. Ошиблась — уровень падает вдвое и хадис возвращается скоро.")}</p>
    <p style="margin-bottom:0">${L("Слова из таблиц شرح الكلمات открываются вместе со своим хадисом и спрашиваются пятью способами, в том числе с русским переводом.")}</p></div>`);

  add(`<h3>${L("Данные")}</h3>`);
  const c3=add(`<div class="card"></div>`);
  c3.appendChild(el(`<p class="small muted" style="margin-top:0">${L("Когда сайт открыт на claude.ai под своим аккаунтом, прогресс лежит в личном хранилище и подхватывается на любом устройстве. В скачанном файле он остаётся в браузере этого телефона.")}</p>`));
  const exp=el(`<button class="btn wide sm" style="margin-bottom:9px">${L("Скопировать прогресс в буфер")}</button>`);
  exp.onclick=async()=>{ try{ await navigator.clipboard.writeText(JSON.stringify(S)); exp.textContent=L("Скопировано"); }catch(e){ exp.textContent=L("Не получилось скопировать"); } };
  c3.appendChild(exp);
  const imp=el(`<button class="btn wide sm ghost" style="margin-bottom:9px">${L("Вставить прогресс из буфера")}</button>`);
  imp.onclick=()=>{
    const ta=el(`<textarea class="ta" style="font-family:monospace;font-size:.8rem;direction:ltr;text-align:left;min-height:90px" placeholder="Вставь сюда сохранённый прогресс"></textarea>`);
    const ok=el(`<button class="btn primary wide sm" style="margin-top:8px">${L("Загрузить")}</button>`);
    ok.onclick=()=>{ try{ const o=JSON.parse(ta.value); S=Object.assign({},DEFAULT,o,{cfg:Object.assign({},DEFAULT.cfg,o.cfg||{})}); save(); go('home'); }catch(e){ ok.textContent=L("Не похоже на сохранение"); } };
    imp.replaceWith(ta); ta.after(ok);
  };
  c3.appendChild(imp);
  const rst=el(`<button class="btn wide sm" style="color:var(--bad);border-color:var(--bad)">${L("Сбросить весь прогресс")}</button>`);
  let armed=false;
  rst.onclick=()=>{ if(!armed){armed=true;rst.textContent=L("Нажми ещё раз, чтобы стереть");return;} S=JSON.parse(JSON.stringify(DEFAULT)); save(); go('home'); };
  c3.appendChild(rst);

  add(`<h3>${L("Про тренажёр")}</h3>`);
  add(`<div class="card small muted"><p style="margin-top:0">${L("Раздел «Хадисы»: тексты, таблицы «شرح الكلمات», «المعنى الإجمالي» и «فوائد الحديث» из учебника\n    «مقرر الحديث الشريف — الأذكار والآداب», المستوى الأول.")}</p>
    <p style="margin-bottom:0">${L("Раздел «Арабский»:")} ${AR_WORDS.length} ${L("слов со страниц учебника, у")} ${AR_PICS.length} ${L("из них картинка из книги\n    «اللغة العربية للناطقين بغيرها — كتاب الدروس (١)». Русские переводы добавлены для понимания.")}</p></div>`);
}


/* ========== РАЗДЕЛ «АРАБСКИЙ» ========== */
function vHomeAr(){
  const d=arDue(), n=arNew(), k=arKnown();
  const key=new Date().toISOString().slice(0,10), hist=S.history[key]||{};
  const doneToday=(hist.a||0)+(hist.t||0), q=arQueue(), qt=trQueue();
  const goal=Math.max(1,doneToday+q+qt), pc=Math.min(100,Math.round(doneToday/goal*100));
  add(`<h1>${L("Сегодня")}</h1>`);
  add(`<p class="lead">${q+qt?L("Слова из учебника арабского: по картинкам и с переводом. Норма на сегодня: ")+goal+'.':L("Норма на сегодня выполнена.")}</p>`);
  add(`<div class="card"><div class="row" style="margin-bottom:9px"><b>${doneToday} ${L("из")} ${goal}</b>
    <span class="badge ${pc>=100?'':'grey'}" style="margin-inline-start:auto">${pc}%</span></div>
    <div class="bar"><i style="width:${pc}%"></i></div></div>`);
  const td=trDue();
  const sub=(due,tot)=>`${due?due+L(" к повторению"):''}${due&&tot-due>0?' · ':''}${tot-due>0?(tot-due)+L(" новых"):''}`;
  if(q>0){
    const c=add(`<div class="card tap"><div class="row"><div style="flex:1"><b>${L("Слова по картинкам")}</b>
      <div class="small muted">${sub(d.length,q)}</div></div>
      <span class="badge">${q}</span></div></div>`);
    c.onclick=()=>startAr(q);
  }
  if(qt>0){
    const c2=add(`<div class="card tap"><div class="row"><div style="flex:1"><b>${L("Слово и перевод")}</b>
      <div class="small muted">${sub(td.length,qt)}</div></div>
      <span class="badge">${qt}</span></div></div>`);
    c2.onclick=()=>startTr(qt);
  }
  if(!q&&!qt) add(`<div class="note">${L("На сегодня всё повторено. Можно открыть любую букву и потренироваться вручную.")}</div>`);
  add(`<h3>${L("Где ты сейчас")}</h3>`);
  const cur=AR_LETTERS.find(l=>arLetterStat(l).seen<arLetterStat(l).all)||AR_LETTERS[AR_LETTERS.length-1];
  const st=arLetterStat(cur);
  const cc=add(`<div class="card tap"><div class="row"><div class="lt" style="width:44px;height:44px;border-radius:14px;background:var(--accent-soft);color:var(--accent-ink);display:grid;place-items:center;font-family:Amiri,serif;font-size:1.6rem">${esc(cur)}</div>
    <div style="flex:1"><b>${L("Буква")} <bdi class="ar-sm" style="display:inline-block;font-size:1.25rem">${esc(cur)}</bdi></b><div class="small muted">${st.seen} ${L("из")} ${st.all} ${L("слов начато")}</div></div>
    <span class="badge grey">${L("открыть")}</span></div></div>`);
  cc.onclick=()=>go('letter',cur);
  add(`<div class="grid2"><div class="stat"><b>${k.length}/${AR_PICS.length}</b><span>${L("узнаёт по картинке")}</span></div>
    <div class="stat"><b>${trKnown().length}/${AR_WORDS.length}</b><span>${L("знает перевод")}</span></div></div>`);
}

function vLetters(){
  add(`<h1>${L("Буквы и слова")}</h1>`);
  add(`<p class="lead">${L("28 букв из учебника, у каждой свои слова с картинками. Нажми на букву, чтобы посмотреть или потренировать её.")}</p>`);
  const box=add(`<div class="card"></div>`);
  AR_LETTERS.forEach(l=>{
    const st=arLetterStat(l);
    const full=st.known===st.all;
    const n=el(`<div class="letterbtn"><div class="lt ${full?'done':''}">${esc(l)}</div>
      <div style="flex:1"><b style="font-size:.95rem">${st.all} ${plural(st.all,L("слово"),L("слова"),L("слов"))}</b>
      <div class="bar" style="margin-top:6px"><i style="width:${Math.round(st.known/st.all*100)}%"></i></div></div>
      <span class="badge ${full?'':'grey'}">${st.known}/${st.all}</span></div>`);
    n.onclick=()=>go('letter',l); box.appendChild(n);
  });
}

function vLetter(){
  const l=route.arg; const st=arLetterStat(l);
  const b=add(`<button class="back">${L("← Все буквы")}</button>`); b.onclick=()=>go('letters');
  add(`<h1>${L("Буква")} <bdi class="ar-sm" style="display:inline-block;font-size:1.7rem">${esc(l)}</bdi></h1>`);
  add(`<p class="lead">${st.all} ${plural(st.all,L("слово"),L("слова"),L("слов"))} ${L("из учебника · усвоено")} ${st.known}</p>`);
  const box=add(`<div class="card"></div>`);
  st.words.forEach(w=>{
    const lvl=S.srs[awid(w)]?.lvl||0;
    box.appendChild(el(`<div class="wordcard">
      <span class="pic sm" style="${picStyle(w.i)}"></span>
      <div style="flex:1"><div class="ar-sm" style="font-size:1.4rem;color:var(--accent-ink);line-height:1.5">${esc(w.ar)}</div>
      <div class="small muted">${esc(L(w.ru))}</div></div>
      <span class="badge ${lvl>=3?'':'grey'}">${lvl>=3?L("знаю"):(lvl?L("учу"):L("новое"))}</span></div>`));
  });
  const t=add(`<button class="btn primary wide" style="margin-top:6px">${L("Тренировать эту букву")}</button>`);
  t.onclick=()=>startArList(shuffle(st.words));
}

function vArWords(){
  add(`<h1>${L("Слова по картинкам")}</h1>`);
  const k=arKnown(), q=arQueue();
  add(`<p class="lead">${AR_PICS.length} ${L("слов с картинками со страниц учебника. Усвоено")} ${k.length}.</p>`);
  if(q>0){ const b=add(`<button class="btn primary wide">${L("Тренировать")} ${q} ${plural(q,L("слово"),L("слова"),L("слов"))}</button>`); b.onclick=()=>startAr(q); }
  const seen=arSeen();
  if(seen.length){ const b2=add(`<button class="btn ghost wide" style="margin-top:9px">${L("Все начатые вперемешку (")}${seen.length})</button>`);
    b2.onclick=()=>startArList(shuffle(seen)); }
  const qt=trQueue();
  add(`<h3>${L("Слово и перевод")}</h3>`);
  add(`<p class="lead">${L("Те же слова, но без картинок: арабское слово и его перевод в обе стороны, плюс проверка по памяти. Перевод знает")} ${trKnown().length} ${plural(trKnown().length,L("слова"),L("слов"),L("слов"))}.</p>`);
  if(qt>0){ const b3=add(`<button class="btn primary wide">${L("Учить")} ${qt} ${plural(qt,L("слово"),L("слова"),L("слов"))}</button>`); b3.onclick=()=>startTr(qt); }
  else { const b3=add(`<button class="btn ghost wide">${L("Повторить 10 слов сверх нормы")}</button>`);
    b3.onclick=()=>{ const pool=[...shuffle(trSeen()),...shuffle(trNew())].slice(0,10);
      if(!pool.length)return; session={queue:pool,i:0,done:0,fail:0,mode:'tr'}; route={name:'trquiz',arg:null}; render(); window.scrollTo(0,0); }; }
  add(`<h3>${L("Весь словарь")}</h3>`);
  AR_LETTERS.forEach(l=>{
    const st=arLetterStat(l);
    const c=add(`<div class="card"><div class="row" style="margin-bottom:10px">
      <span class="badge">${esc(l)}</span><span class="small muted">${st.known}/${st.all} ${L("усвоено")}</span></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
      ${st.words.map(w=>`<div style="text-align:center"><span class="pic md" style="${picStyle(w.i)}"></span>
        <div class="ar-sm" style="font-size:1.1rem;text-align:center;margin-top:4px">${esc(w.ar)}</div>
        <div class="small muted" style="font-size:.74rem">${esc(L(w.ru))}</div></div>`).join('')}
      </div></div>`);
  });
}

/* --- сессия слов арабского --- */
const ARTYPES=[
  {k:'p2a', q:L("Что это за слово?"),            kind:L("Картинка → арабский")},
  {k:'a2p', q:L("Выбери картинку к слову"),      kind:L("Арабский → картинка")},
  {k:'a2ru',q:L("Как это переводится?"),         kind:L("Арабский → русский")},
  {k:'ru2a',q:L("Какое арабское слово это значит?"), kind:L("Русский → арабский")}
];
function startAr(n){
  const pool=[...shuffle(arDue()), ...arNew()].slice(0,Math.max(1,n));
  if(!pool.length)return; startArList(pool);
}
function startArList(list){
  session={queue:list.slice(),i:0,done:0,fail:0};
  route={name:'arquiz',arg:null}; render(); window.scrollTo(0,0);
}
function vArQuiz(){
  if(!session||!session.queue) return go('arwords');
  if(session.i>=session.queue.length){
    V.innerHTML='';
    add(`<div class="done-screen"><div class="big">${session.fail===0?'🌸':'👍'}</div><h1 style="margin:0">${L("Готово")}</h1>
      <p class="lead">${session.done} ${plural(session.done,L("слово"),L("слова"),L("слов"))}${session.fail?L(", ошибок: ")+session.fail:L(", без ошибок")}.</p></div>`);
    const b=add(`<button class="btn primary wide">${L("На главную")}</button>`); b.onclick=()=>go('home'); return;
  }
  const w=session.queue[session.i], it=item(awid(w));
  const t=ARTYPES[((it.seen||0)+session.i)%ARTYPES.length];
  const same=AR_PICS.filter(x=>x.l===w.l&&x.i!==w.i);
  const others=[...shuffle(same),...shuffle(AR_PICS.filter(x=>x.l!==w.l&&x.i!==w.i))].slice(0,3);

  const b=add(`<button class="back">${L("← Выйти")}</button>`); b.onclick=()=>go('arwords');
  add(`<div class="q-top"><span class="q-kind">${t.kind}</span>
    <div class="bar" style="max-width:120px"><i style="width:${Math.round(session.i/session.queue.length*100)}%"></i></div>
    <span class="small muted">${session.i+1}/${session.queue.length}</span></div>`);
  add(`<p class="lead" style="margin-bottom:10px">${t.q}</p>`);
  const box=document.createElement('div');
  let answered=false;
  const finish=(ok,markEl)=>{
    if(answered)return; answered=true;
    schedule(it,ok); markDay('a'); session.done++; if(!ok)session.fail++; save();
    const info=el(`<div class="card" style="margin-top:14px"><div class="row" style="align-items:flex-start;gap:12px">
      <span class="pic sm" style="${picStyle(w.i)};width:64px;height:64px"></span>
      <div><div class="ar-sm" style="font-size:1.5rem;color:var(--accent-ink);line-height:1.4">${esc(w.ar)}</div>
      <div style="font-weight:600">${esc(L(w.ru))}</div>
      <div class="small muted">${L("буква")} <bdi class="ar-sm" style="display:inline-block;font-size:1.05rem">${esc(w.l)}</bdi></div></div></div></div>`);
    V.appendChild(info);
    const nx=el(`<button class="btn primary wide" style="margin-top:10px">${L("Дальше")}</button>`);
    nx.onclick=()=>{ session.i++; render(); window.scrollTo(0,0); };
    V.appendChild(nx);
  };

  if(t.k==='p2a'||t.k==='a2ru'){
    if(t.k==='p2a') add(`<div class="card" style="padding:20px"><span class="pic big" style="${picStyle(w.i)}"></span></div>`);
    else add(`<div class="card" style="padding:24px 16px"><div class="ar" style="font-size:2.1rem;color:var(--accent-ink);text-align:center">${esc(w.ar)}</div></div>`);
    const right = t.k==='p2a'? w.ar : L(w.ru);
    const opts=[...new Set([right,...others.map(x=>t.k==='p2a'?x.ar:L(x.ru))])];
    V.appendChild(box);
    shuffle(opts).forEach(x=>{
      const btn=el(`<button class="opt ${t.k==='p2a'?'ar-sm':'ru'}" ${t.k==='p2a'?'style="font-size:1.3rem"':''}>${esc(x)}</button>`);
      btn.onclick=()=>{ if(answered)return; const ok=x===right; btn.classList.add(ok?'ok':'no');
        if(!ok)[...box.children].forEach(c=>{if(c.textContent===right)c.classList.add('ok')}); finish(ok,btn); };
      box.appendChild(btn);
    });
  } else if(t.k==='ru2a'){
    add(`<div class="card" style="padding:22px 16px"><div style="font-size:1.25rem;text-align:center;font-weight:600">${esc(L(w.ru))}</div></div>`);
    V.appendChild(box);
    shuffle([...new Set([w.ar,...others.map(x=>x.ar)])]).forEach(x=>{
      const btn=el(`<button class="opt ar-sm" style="font-size:1.3rem">${esc(x)}</button>`);
      btn.onclick=()=>{ if(answered)return; const ok=x===w.ar; btn.classList.add(ok?'ok':'no');
        if(!ok)[...box.children].forEach(c=>{if(c.textContent===w.ar)c.classList.add('ok')}); finish(ok,btn); };
      box.appendChild(btn);
    });
  } else {
    add(`<div class="card" style="padding:22px 16px"><div class="ar" style="font-size:2.1rem;color:var(--accent-ink);text-align:center">${esc(w.ar)}</div></div>`);
    box.className='picgrid'; V.appendChild(box);
    shuffle([w,...others]).forEach(x=>{
      const btn=el(`<div class="picopt"><span class="pic md" style="${picStyle(x.i)}"></span></div>`);
      btn.onclick=()=>{ if(answered)return; const ok=x.i===w.i; btn.classList.add(ok?'ok':'no');
        if(!ok)[...box.children].forEach((c,j)=>{}); finish(ok,btn); };
      box.appendChild(btn);
    });
  }
}

function vProgressAr(){
  add(`<h1>${L("Прогресс: арабский")}</h1>`);
  const k=arKnown().length, seen=arSeen().length;
  const doneLetters=AR_LETTERS.filter(l=>{const st=arLetterStat(l);return st.known===st.all}).length;
  const kt=trKnown().length;
  add(`<div class="grid2">
    <div class="card" style="text-align:center">
      <div class="ring" style="--p:${Math.round(k/AR_WORDS.length*100)}"><div>${k}/${AR_WORDS.length}</div></div>
      <div class="small muted">${L("по картинкам")}</div></div>
    <div class="card" style="text-align:center">
      <div class="ring" style="--p:${Math.round(kt/AR_WORDS.length*100)}"><div>${kt}/${AR_WORDS.length}</div></div>
      <div class="small muted">${L("перевод")}</div></div></div>`);
  add(`<div class="grid2">
    <div class="stat"><b>${doneLetters}/28</b><span>${L("букв пройдено")}</span></div>
    <div class="stat"><b>${seen}</b><span>${L("слов начато")}</span></div>
    <div class="stat"><b>${S.streak||0}</b><span>${plural(S.streak||0,L("день подряд"),L("дня подряд"),L("дней подряд"))}</span></div>
    <div class="stat"><b>${arDue().length+trDue().length}</b><span>${L("к повторению сегодня")}</span></div></div>`);
  add(`<h3>${L("Последние 14 дней")}</h3>`);
  const days=[];
  for(let i=13;i>=0;i--){const d=new Date(Date.now()-i*DAY),key=d.toISOString().slice(0,10);days.push({d,n:(S.history[key]?.a||0)+(S.history[key]?.t||0)})}
  const mx=Math.max(5,...days.map(d=>d.n));
  add(`<div class="card"><div style="display:flex;align-items:flex-end;gap:4px;height:90px">
    ${days.map(d=>`<div style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;height:100%">
    <div style="background:${d.n?'var(--accent)':'var(--line)'};border-radius:4px;height:${Math.max(4,d.n/mx*84)}px"></div></div>`).join('')}
    </div><div class="row small muted" style="margin-top:7px"><span>${days[0].d.toLocaleDateString(LOCALE(),{day:'numeric',month:'short'})}</span>
    <span style="margin-inline-start:auto">${L("сегодня")}</span></div></div>`);
  add(`<h3>${L("По буквам")}</h3>`);
  const box=add(`<div class="card"></div>`);
  AR_LETTERS.forEach(l=>{ const st=arLetterStat(l);
    const n=el(`<div class="letterbtn"><div class="lt ${st.known===st.all?'done':''}">${esc(l)}</div>
      <div style="flex:1"><div class="bar"><i style="width:${Math.round(st.known/st.all*100)}%"></i></div></div>
      <span class="small muted">${st.known}/${st.all}</span></div>`);
    n.onclick=()=>go('letter',l); box.appendChild(n); });
}


/* ===== Общая база: вход по имени и коду, кабинет учителя =====
   Работает, только если в config.js задан адрес API. Пусто — всё как раньше,
   прогресс живёт в браузере. */
const WKEY='hadith_trainer_who';
const NSUF=(typeof NS==='string'&&NS)?' '+NS:'';        // приставка к имени в общей базе
const fullName=n=>n+NSUF;
const plainName=n=>NSUF&&n.endsWith(NSUF)?n.slice(0,-NSUF.length):n;
const hasAPI=()=>typeof API==='string'&&API.length>0;
let W=null, syncMsg='', syncTimer=null, syncBusy=false;
try{ if(hasAPI()) W=JSON.parse(localStorage.getItem(WKEY)||'null'); }catch(e){}

function callApi(o){
  return fetch(API,{method:'POST',body:JSON.stringify(o),signal:AbortSignal.timeout(25000)})
    .then(r=>r.json()).catch(()=>({e:'net'}));
}
function setWho(w){ W=w; try{ w?localStorage.setItem(WKEY,JSON.stringify(w)):localStorage.removeItem(WKEY) }catch(e){} }
function adoptState(s){
  if(!s||typeof s!=='object') return;
  const sec=S.sec;
  S=Object.assign({},DEFAULT,s,{cfg:Object.assign({},DEFAULT.cfg,s.cfg||{})});
  S.sec=sec; try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
}
function push(){ if(!W||!hasAPI())return; clearTimeout(syncTimer); syncTimer=setTimeout(sendState,1500); }
function syncNote(t){ syncMsg=t; const n=document.getElementById('syncnote'); if(n)n.textContent=t; }
async function sendState(){
  if(!W||!hasAPI()||syncBusy) return;
  clearTimeout(syncTimer); syncBusy=true;
  const who=W, stamp=S.u; syncNote(L("Сохраняю…"));
  const r=await callApi({a:'save',n:who.n,t:who.t,s:S});
  syncBusy=false;
  if(W!==who) return;
  if(r.e==='out'){ setWho(null); syncNote(''); render(); return; }
  if(r.e){ syncNote(L("Нет связи. Пока сохранено на этом телефоне.")); syncTimer=setTimeout(sendState,30000); return; }
  if(S.u!==stamp) return sendState();
  adoptState(r.s); syncNote(L("Прогресс сохранён."));
  if(route.name==='me') render();
}
const ERRU={
  name:L("Впиши имя буквами."), pin:L("Код — четыре цифры."),
  none:L("Такого имени нет. Если ты здесь впервые, поставь отметку."),
  taken:L("Это имя занято. Сними отметку «впервые» или допиши фамилию."),
  wrong:L("Код не подходит."), wait:L("Много неверных попыток. Подожди 15 минут."),
  key:L("Ключ не подходит."), net:L("Нет связи. Попробуй ещё раз.")
};
// esc уже объявлена выше

function vMe(){
  add(`<h1>${L("Вход")}</h1>`);
  if(!hasAPI()){ add(`<div class="card small">${L("Общая база не подключена. Прогресс хранится в этом браузере.")}</div>`); return; }
  if(W){
    add(`<div class="card"><b>${esc(plainName(W.n))}</b>
      <div class="small muted" id="syncnote" style="margin-top:4px">${esc(syncMsg||L("Прогресс сохраняется."))}</div></div>`);
    add(`<div class="card small">${L("С этим именем и кодом прогресс откроется на любом телефоне. Код запомни, он нужен для входа с другого устройства.")}</div>`);
    const out=el(`<button class="btn wide sm">${L("Выйти")}</button>`);
    out.onclick=()=>{ out.disabled=true; clearTimeout(syncTimer);
      callApi({a:'save',n:W.n,t:W.t,s:S}).then(r=>{
        if(r.e&&r.e!=='out'){ out.disabled=false; syncNote(L("Сначала нужна связь, чтобы сохранить прогресс.")); return; }
        setWho(null); syncMsg=''; S=JSON.parse(JSON.stringify(DEFAULT)); save(); go('home');
      });
    };
    add('<div></div>').appendChild(out);
    const tc=el(`<button class="btn wide sm ghost" style="margin-top:9px">${L("Кабинет учителя")}</button>`);
    tc.onclick=()=>go('teacher'); add('<div></div>').appendChild(tc);
    return;
  }
  add(`<div class="card small">${L("С именем и кодом прогресс откроется на любом телефоне, и учитель видит результаты.")}</div>`);
  const f=add(`<form class="card" style="display:grid;gap:12px">
    <label class="small">${L("Имя и фамилия")}<input class="num" name="n" style="width:100%" autocomplete="name" maxlength="40" required></label>
    <label class="small">${L("Код из четырёх цифр")}<input class="num" name="p" style="width:100%" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required></label>
    <label class="small" style="display:flex;align-items:center;gap:9px"><input type="checkbox" name="w" style="width:20px;height:20px">${L("Я здесь впервые")}</label>
    <div class="small" style="color:var(--bad);min-height:1.3em" id="merr"></div>
    <button class="btn primary wide sm">${L("Войти")}</button></form>`);
  f.onsubmit=async e=>{
    e.preventDefault();
    const b=f.querySelector('button'); b.disabled=true;
    const d=new FormData(f);
    const r=await callApi({a:'in',n:fullName(String(d.get('n')).trim()),p:String(d.get('p')).trim(),new:!!d.get('w'),s:S});
    if(r.e){ b.disabled=false; document.getElementById('merr').textContent=ERRU[r.e]||ERRU.net; return; }
    setWho({n:r.n,t:r.t}); adoptState(r.s); syncMsg=L("Прогресс сохранён."); go('home');
  };
  const tc=el(`<button class="btn wide sm ghost">${L("Кабинет учителя")}</button>`);
  tc.onclick=()=>go('teacher'); add('<div></div>').appendChild(tc);
}

/* кабинет: ключ живёт до закрытия вкладки, список — только в памяти */
let TL=null, TERR='';
const TKEY='hadith_trainer_key';
const tkey=v=>{ try{ if(v===undefined)return sessionStorage.getItem(TKEY); v?sessionStorage.setItem(TKEY,v):sessionStorage.removeItem(TKEY) }catch(e){} };
async function tload(k){
  const r=await callApi({a:'all',k});
  if(r.e){ TERR=r.e; if(r.e==='key'){ TL=null; tkey('') } }
  else { TL=(r.list||[]).sort((a,b)=>b.t-a.t); TERR=''; tkey(k); }
  if(route.name==='teacher') render();
}
function vTeacher(){
  add(`<h1>${L("Кабинет учителя")}</h1>`);
  if(!hasAPI()){ add(`<div class="card small">${L("Общая база не подключена.")}</div>`); return; }
  if(!TL){
    const f=add(`<form class="card" style="display:grid;gap:12px">
      <label class="small">${L("Ключ учителя")}<input class="num" name="k" type="password" style="width:100%" required></label>
      <div class="small" style="color:var(--bad);min-height:1.3em">${TERR?(ERRU[TERR]||ERRU.net):''}</div>
      <button class="btn primary wide sm">${L("Открыть")}</button></form>`);
    f.onsubmit=e=>{ e.preventDefault(); f.querySelector('button').disabled=true; tload(String(new FormData(f).get('k')).trim()); };
    return;
  }
  const up=el(`<button class="btn wide sm" style="margin-bottom:12px">${L("Обновить")}</button>`);
  up.onclick=()=>{ up.disabled=true; tload(tkey()); }; add('<div></div>').appendChild(up);
  if(!TL.length){ add(`<div class="card small">${L("Пока никто не вошёл.")}</div>`); return; }
  TL.forEach(r=>{
    const s=r.s||{}, srs=s.srs||{};
    const hd=HADITHS.filter(h=>(srs['h'+h.id]||{}).stage>=5).length;
    const wr=Object.keys(srs).filter(k=>k[0]==='w').length;
    const aw=Object.keys(srs).filter(k=>k.slice(0,2)==='aw').length;
    const at=Object.keys(srs).filter(k=>k.slice(0,2)==='at').length;
    add(`<div class="card"><b>${esc(plainName(r.n))}</b>
      <div class="small muted" style="margin-top:3px">${L("Занималась:")} ${new Date(r.t).toLocaleString('ru',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</div>
      <div class="small" style="margin-top:8px">${L("Хадисов выучено:")} <b>${hd}</b> ${L("из")} ${HADITHS.length}</div>
      <div class="small">${L("Слов из шарха начато:")} <b>${wr}</b></div>
      <div class="small">${L("Арабских слов по картинкам:")} <b>${aw}</b> ${L("из")} ${AR_WORDS.length}</div>
      <div class="small">${L("Арабских слов с переводом:")} <b>${at}</b> ${L("из")} ${AR_WORDS.length}</div>
      <div class="small">${L("Серия дней:")} <b>${s.streak||0}</b></div></div>`);
  });
}
addEventListener('online',()=>{ if(W)sendState(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&W)sendState(); });
if(W) sendState();

/* ===== Арабский: тренажёр «Слово и перевод» (без картинок) ===== */
const TRTYPES=[
  {k:'card',  kind:L("Знакомство")},
  {k:'a2ru',  kind:L("Арабский → русский"), q:L("Что значит это слово?")},
  {k:'ru2a',  kind:L("Русский → арабский"), q:L("Какое арабское слово это значит?")},
  {k:'recall',kind:L("Вспомни сама"),       q:L("Вспомни перевод, потом проверь себя")}
];
function startTr(n){
  const pool=[...shuffle(trDue()), ...trNew()].slice(0,Math.max(1,n));
  if(!pool.length)return;
  session={queue:pool,i:0,done:0,fail:0,mode:'tr'};
  route={name:'trquiz',arg:null}; render(); window.scrollTo(0,0);
}
function vTrQuiz(){
  if(!session||!session.queue) return go('arwords');
  if(session.i>=session.queue.length){
    V.innerHTML='';
    add(`<div class="done-screen"><div class="big">${session.fail===0?'🌸':'👍'}</div><h1 style="margin:0">${L("Готово")}</h1>
      <p class="lead">${session.done} ${plural(session.done,L("слово"),L("слова"),L("слов"))}${session.fail?L(", ошибок: ")+session.fail:L(", без ошибок")}.</p></div>`);
    const b=add(`<button class="btn primary wide">${L("На главную")}</button>`); b.onclick=()=>go('home'); return;
  }
  const w=session.queue[session.i], it=item(atid(w));
  session.total=session.total||session.queue.length;
  const seen=it.seen||0;
  const t = seen===0 ? TRTYPES[0] : TRTYPES[1+((seen-1+session.i)%3)];
  const others=shuffle(AR_WORDS.filter(x=>x.i!==w.i)).slice(0,3);

  const back=add(`<button class="back">${L("← Выйти")}</button>`); back.onclick=()=>go('arwords');
  add(`<div class="q-top"><span class="q-kind">${t.kind}</span>
    <div class="bar" style="max-width:120px"><i style="width:${Math.round(session.i/session.queue.length*100)}%"></i></div>
    <span class="small muted">${session.i+1}/${session.queue.length}</span></div>`);

  const arBox=`<div class="card" style="padding:24px 16px"><div class="ar" style="font-size:2.3rem;color:var(--accent-ink);text-align:center">${esc(w.ar)}</div>
    <div class="small muted" style="text-align:center;margin-top:6px">${L("буква")} <bdi class="ar-sm" style="display:inline-block;font-size:1.05rem">${esc(w.l)}</bdi></div></div>`;
  let answered=false;
  const finish=ok=>{
    if(answered)return; answered=true;
    schedule(it,ok); markDay('t'); session.done++; if(!ok)session.fail++; save();
    V.appendChild(el(`<div class="note" style="margin-top:14px"><b class="ar-sm" style="font-size:1.4rem">${esc(w.ar)}</b> — ${esc(L(w.ru))}</div>`));
    const nx=el(`<button class="btn primary wide" style="margin-top:10px">${L("Дальше")}</button>`);
    nx.onclick=()=>{ session.i++; render(); window.scrollTo(0,0); };
    V.appendChild(nx);
  };

  if(t.k==='card'){
    add(`<p class="lead" style="margin-bottom:10px">${L("Новое слово. Прочитай и запомни перевод.")}</p>`);
    add(arBox);
    const ru=add(`<div class="card" style="padding:20px 16px;text-align:center"><span class="small muted">${L("нажми, чтобы увидеть перевод")}</span></div>`);
    ru.classList.add('tap');
    let shown=false;
    ru.onclick=()=>{ if(shown)return; shown=true;
      ru.innerHTML=`<div style="font-size:1.3rem;font-weight:600">${esc(L(w.ru))}</div>`;
      const ok=el(`<button class="btn primary wide" style="margin-top:12px">${L("Запомнила")}</button>`);
      ok.onclick=()=>{ it.seen=1; it.lvl=1; it.due=today()+DAY; save();
        session.queue.push(w);            // то же слово вернётся в конце подхода уже вопросом
        session.i++; render(); window.scrollTo(0,0); };
      V.appendChild(ok);
    };
    return;
  }

  add(`<p class="lead" style="margin-bottom:10px">${t.q}</p>`);

  if(t.k==='recall'){
    add(arBox);
    const r=add(`<button class="btn wide">${L("Показать перевод")}</button>`);
    r.onclick=()=>{
      r.remove();
      V.appendChild(el(`<div class="card" style="padding:20px 16px;text-align:center"><div style="font-size:1.3rem;font-weight:600">${esc(L(w.ru))}</div></div>`));
      const row=el(`<div class="grid2" style="margin-top:10px"></div>`);
      const yes=el(`<button class="btn good wide">${L("Знала")}</button>`);
      const no=el(`<button class="btn wide" style="color:var(--bad);border-color:var(--bad)">${L("Не знала")}</button>`);
      yes.onclick=()=>finish(true); no.onclick=()=>finish(false);
      row.appendChild(yes); row.appendChild(no); V.appendChild(row);
    };
    return;
  }

  const box=document.createElement('div');
  if(t.k==='a2ru'){
    add(arBox);
    V.appendChild(box);
    shuffle([...new Set([L(w.ru),...others.map(x=>L(x.ru))])]).forEach(x=>{
      const btn=el(`<button class="opt ru">${esc(x)}</button>`);
      btn.onclick=()=>{ if(answered)return; const ok=x===L(w.ru); btn.classList.add(ok?'ok':'no');
        if(!ok)[...box.children].forEach(c=>{if(c.textContent===L(w.ru))c.classList.add('ok')}); finish(ok); };
      box.appendChild(btn);
    });
  } else {
    add(`<div class="card" style="padding:22px 16px"><div style="font-size:1.3rem;text-align:center;font-weight:600">${esc(L(w.ru))}</div></div>`);
    V.appendChild(box);
    shuffle([...new Set([w.ar,...others.map(x=>x.ar)])]).forEach(x=>{
      const btn=el(`<button class="opt ar-sm" style="font-size:1.35rem">${esc(x)}</button>`);
      btn.onclick=()=>{ if(answered)return; const ok=x===w.ar; btn.classList.add(ok?'ok':'no');
        if(!ok)[...box.children].forEach(c=>{if(c.textContent===w.ar)c.classList.add('ok')}); finish(ok); };
      box.appendChild(btn);
    });
  }
}

/* ===== Синхронизация через хранилище артефакта =====
   Если страница открыта на claude.ai и человек вошёл в свой аккаунт,
   прогресс лежит в его личном документе и подхватывается на любом устройстве.
   В скачанном файле этого нет — там всё остаётся в браузере. */
let CDB=null, CUID=null, cloudTimer=null, cloudBusy=false, cloudState='off', cloudWhen=0;
const cloudRef=()=>CDB&&CUID?CDB.doc('data/users/'+CUID+'/state'):null;
function cloudSet(st){ cloudState=st; const n=document.getElementById('cloudnote'); if(n)n.textContent=cloudText(); }
function cloudText(){
  if(cloudState==='off') return L("Прогресс хранится в этом браузере.");
  if(cloudState==='saving') return L("Сохраняю…");
  if(cloudState==='err') return L("Не удалось сохранить. Попробую ещё раз.");
  if(cloudState==='ok') return L("Сохранено")+(cloudWhen?L(" в ")+new Date(cloudWhen).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'}):'')+'.';
  return L("Подключаюсь…");
}
function cloudPush(){
  if(!cloudRef())return;
  clearTimeout(cloudTimer); cloudTimer=setTimeout(cloudSave,1200);
}
async function cloudSave(){
  const ref=cloudRef(); if(!ref||cloudBusy)return;
  cloudBusy=true; cloudSet('saving');
  const stamp=S.u||Date.now();
  try{
    await ref.set({u:stamp,s:S});
    cloudBusy=false; cloudWhen=Date.now(); cloudSet('ok');
    if((S.u||0)!==stamp) cloudPush();
  }catch(e){
    cloudBusy=false; cloudSet('err');
    clearTimeout(cloudTimer); cloudTimer=setTimeout(cloudSave,20000);
  }
}
function cloudAdopt(s){
  const sec=S.sec;
  S=Object.assign({},DEFAULT,s,{cfg:Object.assign({},DEFAULT.cfg,s.cfg||{})});
  S.sec=sec; try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  render();
}
(async function cloudInit(){
  try{
    if(!window.claude||!window.claude.use)return;
    cloudSet('wait');
    const db=await window.claude.use('db'); if(!db)return cloudSet('off');
    const u=await window.claude.use('user'); if(!u)return cloudSet('off');
    const id=await u.id(); if(!id)return cloudSet('off');
    CDB=db; CUID=id;
    let snap=null;
    try{ snap=await cloudRef().get(); }catch(e){}
    if(snap&&snap.exists){
      const r=snap.data()||{};
      if(r.s&&(r.u||0)>(S.u||0)) cloudAdopt(r.s); else cloudPush();
    } else cloudPush();
    cloudSet(cloudState==='saving'?'saving':'ok');
    if(route.name==='settings'||route.name==='me')render();
  }catch(e){ cloudSet('off'); }
})();
addEventListener('online',()=>{ if(cloudRef())cloudSave(); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&cloudRef())cloudSave(); });

/* ===== Старт ===== */
(function init(){
  document.documentElement.style.setProperty('--sprite','url('+SPRITE+')');
  applyLangChrome();
  document.documentElement.style.setProperty('--sprite-size',(SPRITE_COLS*100)+'% '+(SPRITE_ROWS*100)+'%');
  const h=location.hash.slice(1);
  if(TOP.includes(h)) route.name=h;
  // сброс серии, если пропущено больше суток
  const t=today();
  if(S.lastDay && t-S.lastDay>DAY) S.streak=0;
  render();
})();
