// Плеер урока поверх ролика: анимация и подписи на языке сайта. Собирается плеер/сайт.py, руками не править.
window.PLR=code=>{
const host=document.createElement("div");host.className="plr";
const sh=host.attachShadow({mode:"open"});
sh.innerHTML=`<style>

:host{--gold:#d9b36c;--ink:#f3ebdc;--mut:#c0b69f;--line:#35594c;--card:#12382d;--ism:#e3bd78;--fil:#86d9bb;--harf:#f0a894;--red:#ff6f5e}
*{box-sizing:border-box;margin:0}
#stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;overflow:hidden;background:linear-gradient(160deg,#11392e,#0a261e 70%);color:var(--ink);font:500 48px/1.3 Montserrat}
#bg{position:absolute;left:-330px;top:190px;width:1300px;height:1300px;color:var(--gold);opacity:.07}
rect{fill:none;stroke:currentColor;stroke-width:1.6}
#ttl{position:absolute;left:100px;top:74px;font:400 50px/1.3 Prata;color:var(--mut)}
.x{position:absolute;left:0;top:0;white-space:nowrap;opacity:0;will-change:transform}
.ar{font-family:Amiri;direction:rtl;line-height:1.6}.ru{font:400 56px/1.25 Prata;text-align:center}.ru .a,#ttl .a{font-family:Amiri;font-size:1.22em;line-height:1;color:var(--gold);direction:rtl;unicode-bidi:isolate;display:inline-block}
.gold{color:var(--gold)}.harf{color:var(--harf)}.fil{color:var(--fil)}.ism{color:var(--ism)}.red{color:var(--red)}
.only{color:transparent}.lit{color:transparent}.lit b{font-weight:400;color:#ffc9b8;text-shadow:0 0 34px #ffd77d,0 0 12px #ffe9b0}.only b{font-weight:400;color:#ffd77d;text-shadow:0 0 26px #ffcf6a}
.box{border:5px dashed var(--harf);border-radius:26px;background:#f0a89412}
.pill{font:600 44px/1.2 Montserrat;padding:14px 34px;border-radius:60px;border:3px solid var(--red);color:#ffd9d2;background:#ff6f5e22}
svg.ov{position:absolute;inset:0;width:1920px;height:1080px;overflow:visible}
svg.ov path{fill:none;stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
.ru small,.x small{font:500 .62em Montserrat;color:var(--mut)}
.card{border:3px solid var(--line);border-radius:30px;background:var(--card)}
:host{position:absolute;inset:0;overflow:hidden;pointer-events:none;background:linear-gradient(160deg,#11392e,#0a261e 70%);direction:ltr;user-select:none}:host([hidden]){display:none}
#stage{overflow:hidden}
#stage.nop .ru,#stage.nop #ttl{font-family:Montserrat}
.ru.g{color:var(--mut)}
</style><div id="stage"><svg id="bg" viewBox="-6 -6 242 242"></svg><div id="ttl"></div><svg id="ring"></svg><div id="root" class="sc"></div><svg class="ov sc" id="ov"></svg></div>`;
const [stage,bg,ttl,root,ov]=["stage","bg","ttl","root","ov"].map(i=>sh.getElementById(i));
let S={},D={},lang="ru",topic="",RW=null;const TOPIC={},META={};
let T0=0,V=c=>c,DUR=1;
const cl=x=>x<0?0:x>1?1:x,ez=x=>1-(1-cl(x))**3,io=x=>{x=cl(x);return x<.5?4*x**3:1-(-2*x+2)**3/2};
const R=s=>TR(s).replace(/[\u0600-\u06FF][\u0600-\u06FF ]*[\u0600-\u06FF]|[\u0600-\u06FF]/g,m=>`<span class="a">${m}</span>`).replace(/\[(.+?)\]/g,'<span class="gold">$1</span>').replace(/\{(.+?)\}/g,'<span class="red">$1</span>');
const EL=[],LN=[];let SC=null;const SCN=[];
// сцена: с, до (чистые секунды), заголовок
const scene=(s,e,t,f)=>{SC={s:V(s),e,t};SCN.push(SC);f()};
// элемент: k — дорожки {o,x,y,s,r}: [[время, значение, длительность]…]
const add=(html,cls,size,x,y,k={},ax=.5)=>{const n=document.createElement("div");n.className="x "+cls;n.innerHTML=html;TRN(n);n.style.fontSize=size+"px";root.appendChild(n);const e={n,x,y,k,ax,sc:SC};EL.push(e);return e};
const ar=(s,c,size,x,y,k)=>add(s,"ar "+c,size,x,y,k),ru=(s,size,x,y,k)=>add(R(s),"ru",size,x,y,k);
// подсветка: слово мягко светится, пока его называют; hl — [[с, до], …] чистых секунд
const glow=(e,...h)=>{e.hl=h;return e};
const show=(a,b,d=.4)=>b==null?[[a,1,d]]:[[a,1,d],[b,0,d]];
// линия: рисуется с a, гаснет с b
const line=(d,c,a,b,o={})=>{const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d",d);p.setAttribute("stroke",c);if(o.w)p.style.strokeWidth=o.w;ov.appendChild(p);const l=p.getTotalLength();if(!o.dash){p.style.strokeDasharray=l;}else p.setAttribute("stroke-dasharray","2 20");LN.push({p,l,a:V(a),b:b?V(b):1e9,sc:SC,dash:o.dash,D:o.d||.45})};
const arrow=(x1,y1,x2,y2,bend,c,a,b,o)=>{const mx=(x1+x2)/2+bend[0],my=(y1+y2)/2+bend[1],an=Math.atan2(y2-my,x2-mx),h=(q)=>`${x2-30*Math.cos(an+q)} ${y2-30*Math.sin(an+q)}`;line(`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`,c,a,b,o);line(`M${h(.5)}L${x2} ${y2}L${h(-.5)}`,c,a+.3,b,{d:.2})};
const val=(k,t,v)=>{if(k)for(const[a,to,d=.45]of k){const q=(t-V(a))/d;if(q>0)v+=(to-v)*io(q)}return v};
const W=s=>{const c=W.c||(W.c=document.body.appendChild(document.createElement("div")));return c};
const width=(s,size)=>{const n=document.createElement("span");n.className="ar";n.style.cssText=`position:absolute;visibility:hidden;white-space:nowrap;font-size:${size}px`;n.innerHTML=s;stage.appendChild(n);const w=n.offsetWidth;n.remove();return w};
// ряд слов справа налево: центры каждого
const row=(L,size,cx,gap)=>{const w=L.map(s=>width(s,size)),all=w.reduce((a,b)=>a+b,0)+gap*(L.length-1);let x=cx+all/2;return w.map(v=>{const c=x-v/2;x-=v+gap;return{c,w:v,l:c-v/2,r:c+v/2}})};
const DIM=.26;
// короткие помощники
const G=(e,...h)=>glow(e,...h);
// арабская фраза по словам: A(слова,классы,кегль,y,[[появление,[свет…]]…]) — ряд справа налево, слово проявляется и светится, когда его называют
const phrase=(L,C,size,y,tm,o={})=>{const p=row(L,size,o.x||960,o.gap??40);return p.map((q,i)=>{const[a,...h]=tm[i];const e=G(ar(L[i],C[i]||"",size,q.c,y,{o:[[o.from??a,o.dim??(o.from!=null?DIM:1)],[a,1,.2],...(o.to!=null?[[o.to,0,.3]]:[])],s:[[a,1.07,.2],[a+.35,1]]}),...h);e.p=q;return e})};
const box=(x,y,w,h,k,c)=>{const e=add("","box",10,x,y,k);e.box=[w,h];if(c)e.n.style.borderColor=c;return e};
const card=(x,y,w,h,k,c)=>{const e=add("","card",10,x,y,k);e.box=[w,h];if(c)e.n.style.borderColor=c;return e};
const pill=(s,size,x,y,k)=>add(R(s),"pill",size,x,y,k);
const tick=(x,y,a,b)=>line(`M${x-34} ${y}l24 26l48 -56`,"#86d9bb",a,b,{w:11,d:.35});
const cross=(x,y,r,a,b)=>{line(`M${x-r} ${y-r}L${x+r} ${y+r}`,"#ff6f5e",a,b,{w:12,d:.25});line(`M${x+r} ${y-r}L${x-r} ${y+r}`,"#ff6f5e",a+.15,b,{w:12,d:.25})};

const layout=()=>{SCN.forEach((s,i)=>{s.s-=i?.2:.25;if(i)SCN[i-1].e=s.s});SCN.at(-1).e=T0+DUR;SCN[0].s=T0;
for(const e of EL){if(e.box){e.n.style.width=e.box[0]+"px";e.n.style.height=e.box[1]+"px"}if(e.n.classList.contains("ringm"))e.n.style.cssText+="border:6px solid #ffd77d;border-radius:50%";if(e.clip)e.n.style.clipPath=e.clip;e.w=e.n.offsetWidth;e.h=e.n.offsetHeight}
;fit()};

let lt=null;
const draw=u=>{const t=u+T0,c=SCN.find(s=>t>=s.s&&t<s.e);const h=c?c.t:"";if(h!==lt){ttl.innerHTML=R(h);lt=h}
 const fd=s=>s==c?ez((t-s.s)/.2)*(1-ez((t-s.e+.2)/.2)):0;
 for(const e of EL){const f=fd(e.sc),o=f*val(e.k.o,t,0);e.n.style.display=o>.004?"block":"none";if(o<=.004)continue;const x=val(e.k.x,t,e.x),s=val(e.k.s,t,1),r=val(e.k.r,t,0);let y=e.y;if(e.k.y)y=e.k.y[0][1]<200&&e.k.y[0][1]<=0?e.y+val(e.k.y,t,0):val(e.k.y,t,e.y);let g=0;for(const[a,b]of e.hl||[])g=Math.max(g,io((t-V(a)+.08)/.16)*(1-io((t-V(b)+.05)/.3)));
  if(e.hl){const q=g.toFixed(2),c=`0 0 14px rgba(255,236,190,${(.4*g).toFixed(2)}),0 0 46px rgba(255,207,106,${(.6*g).toFixed(2)})`;if(e.n.matches(".box,.pill"))e.n.style.boxShadow=c;else if(e.n.matches(".only"))e.n.lastChild.style.textShadow=`0 0 26px #ffcf6a,0 0 12px rgba(255,255,255,${q}),0 0 60px rgba(255,207,106,${q})`;else{e.n.style.textShadow=c;e.n.style.filter=g>.01?`brightness(${(1+.12*g).toFixed(2)})`:""}}
  e.n.style.opacity=o.toFixed(3);e.n.style.transform=`translate(${(x-e.w/2).toFixed(2)}px,${(y-e.h/2).toFixed(2)}px) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(4)})`}
 for(const l of LN){const f=fd(l.sc)*(t<l.a?0:1-ez((t-l.b)/.3));l.p.style.opacity=f.toFixed(3);if(!l.dash)l.p.style.strokeDashoffset=(l.l*(1-io((t-l.a)/l.D))).toFixed(1)}};

const RING=[...Array(8).keys()].map(i=>{const r=i*45,a=(r-90)*Math.PI/180;return`<rect x="-24" y="-24" width="48" height="48" transform="translate(${115+85*Math.cos(a)} ${115+85*Math.sin(a)}) rotate(${i%2?0:45})"/>`}).join("");
bg.innerHTML=RING;
const CYR=(()=>{
const D={sh:"ш",ch:"ч",ya:"я",yu:"ю",yo:"ё",ye:"е"},M={a:"а",b:"б",d:"д",f:"ф",g:"г",h:"ҳ",i:"и",j:"ж",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",q:"қ",r:"р",s:"с",t:"т",u:"у",v:"в",x:"х",y:"й",z:"з",c:"к",w:"в"},
// слова, которые пишутся не по буквам
W=[[/^yanvar/,"январь"],[/^fevral/,"февраль"],[/^aprel/,"апрель"],[/^iyun/,"июнь"],[/^iyul/,"июль"],[/^sentabr/,"сентябрь"],[/^oktabr/,"октябрь"],[/^noyabr/,"ноябрь"],[/^dekabr/,"декабрь"]],
word=w=>{const l=w.toLowerCase().replace(/[ʻ`]/g,"‘").replace(/[ʼ']/g,"’").replace(/([og])[’]/g,"$1‘");let o="",i=0;
 for(const[r,c]of W){const m=l.match(r);if(m){o=c;i=m[0].length;break}}
 const v=/[аеёиоуўэюя]$/;
 while(i<l.length){const c=l[i],n=l[i+1],up=w[i]!=c;let r,k=1;
  if((c=="o"||c=="g")&&n=="‘"){r=c=="o"?"ў":"ғ";k=2}
  else if(c=="y"&&n=="o"&&l[i+2]=="‘"){r="йў";k=3}
  else if(D[c+n]){r=D[c+n];k=2}
  else if(c=="e")r=!o||v.test(o)?"э":"е";
  else if(c=="’"||c=="‘")r=l[i-1]=="s"&&n=="h"?"":"ъ";
  else r=M[c]||c;
  o+=up?r[0].toUpperCase()+r.slice(1):r;i+=k}
 if(w.length>1&&w==w.toUpperCase()&&w!=w.toLowerCase())o=o.toUpperCase();
 else if(w[0]!=w[0].toLowerCase())o=o[0].toUpperCase()+o.slice(1);
 return o},
cyr=s=>/[a-z]/i.test(s)?s.replace(/https?:\S+|\S+@\S+|[a-z][a-z‘’ʻʼ`']*/gi,m=>/^https?:|@/.test(m)?m:word(m)):s;
return cyr})();

// Готовые раскладки для сцен уроков 2–6: времена — секунды звука темы. **буквы** — подсветка.
const A=(s,c)=>s.replace(/\*\*(.+?)\*\*/g,`<span class="${c=="harf"?"gold":"harf"}">$1</span>`);
const txt=(t,y,at,off,size=56,cls="",x=960,w=1700)=>G(add(R(t),"ru "+cls,size,x,y,{o:show(at,off),w}),[at,at+1.3]);
const big=(a,c,y,at,off,size=200,x=960,...hl)=>G(ar(A(a,c),c,size,x,y,{o:show(at,off),s:[[at,1.08,.2],[at+.35,1]],w:1750}),[at,at+1],...hl);
const note=(t,y,at,off,x=960)=>G(pill(t,46,x,y,{o:show(at,off)}),[at,at+1.4]);
// ряд карточек справа налево: [арабский, цвет, подпись, когда, вторая строка, когда]
const cards=(L,{y=560,h=440,off,from,size}={})=>{const n=L.length,W=Math.min(540,(1800-36*(n-1))/n);
 L.forEach(([a,c,label,at,sub,sat],i)=>{const x=960+((n-1)/2-i)*(W+36);card(x,y,W,h,{o:from!=null?[[from+i*.1,.5],[at-.1,1]]:show(at-.15,off)});
  G(ar(A(a,c),c,size||(n>3?105:140),x,y-85,{o:show(at,off),w:W-30}),[at,at+1]);
  if(label)G(add(R(label),"ru",46,x,y+65,{o:show(at+.1,off),w:W-30}),[at+.1,at+1.1]);
  if(sub)G(add(R(sub),"ru g",40,x,y+145,{o:show(sat??at+.6,off),w:W-30}),[sat??at+.6,(sat??at+.6)+1.1])})};
// строки: [арабский, цвет, объяснение, когда]
const rows=(L,{y=360,step=200,off,size=90}={})=>L.forEach(([a,c,t,at],i)=>{const Y=y+i*step;card(960,Y,1680,step-28,{o:show(at-.15,off)});
 G(ar(A(a,c),c,size,1360,Y,{o:show(at,off),w:820}),[at,at+1]);G(add(R(t),"ru",48,520,Y,{o:show(at+.1,off),w:760}),[at+.1,at+1.2])});

// перевод: D[русская строка]=[узбекский, казахский]; разметку <…> кириллица не трогает
const cyr=s=>s.split(/(<[^>]*>)/).map((x,i)=>i%2?x:CYR(x)).join("");
const SEEN=new Set(),HAS=/[а-яё]/i;
const TR=s=>{if(HAS.test(s))SEEN.add(s);const d=lang!="ru"&&D[s];return !d?s:lang=="kk"?d[1]:lang=="uz"?d[0]:cyr(d[0])};
const TRN=n=>{const W=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);for(let t;t=W.nextNode();){const k=t.data.trim();if(HAS.test(k)){SEEN.add(k);const d=lang!="ru"&&D[k];if(d)t.data=t.data.replace(k,TR(k))}}};
const w=k=>{const a=S[k];return lang=="uz"?a[1]:lang=="uzc"?CYR(a[1]):lang=="kk"?a[2]:a[0]};

const make=()=>{EL.length=LN.length=SCN.length=0;SC=null;lt=null;root.innerHTML="";ov.innerHTML="";
const T=TOPIC[topic];DUR=T.dur;T0=T.t0||0;V=T.v||(c=>c);stage.classList.toggle("nop",lang=="kk"||lang=="uzc");T.build();layout()};
// сначала по-русски: запоминаем ширины, чтобы перевод не вылезал за место русского
const rebuild=()=>{const l=lang;RW=null;if(l!="ru"){lang="ru";make();RW=EL.map(e=>e.w);lang=l}make()};

// длинный перевод сам уменьшается до своей ширины
const fit=()=>{for(const e of EL){if(e.box)continue;const i=EL.indexOf(e),m=e.k.w||(RW?Math.min(1780,Math.max(220,RW[i]*1.2)):1780);if(e.w>m){const f=parseFloat(e.n.style.fontSize)*m/e.w;e.n.style.display="block";e.n.style.fontSize=f.toFixed(1)+"px";e.w=e.n.offsetWidth;e.h=e.n.offsetHeight}}};

eval(code);
let got="",ready=0;
const fonts=()=>ready||(ready=Promise.all(['400 40px Amiri','700 40px Amiri','400 40px Prata','500 40px Montserrat','600 40px Montserrat'].map(f=>document.fonts.load(f,"Аяқ ب a"))).catch(()=>0).then(()=>{got=""}));
return{host,has:id=>!!TOPIC[id],
// cur — секунда ролика; до и после речи темы (заставка) виден сам ролик
show(id,l,cur){if(!host.isConnected||!host.parentNode.clientWidth)return;fonts();
 const[lag,gaps]=META[id]||[0,[]];let t=cur;for(const[a,n]of gaps)if(cur>a)t-=Math.min(n,cur-a);t-=lag;
 const out=t<-.05||t>TOPIC[id].dur+.05;host.style.visibility=out?"hidden":"";if(out)return;
 if(got!=id+l){got=id+l;topic=id;lang=l;rebuild()}
 stage.style.transform=`translate(-50%,-50%) scale(${Math.min(host.clientWidth/1920,host.clientHeight/1080)})`;
 draw(Math.max(0,t))}}};
