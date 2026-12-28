{const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],app=$("#app"),N=LETTERS.length;
const rnd=n=>Math.random()*n|0,mix=a=>{a=[...a];for(let i=a.length;i--;){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a},wait=ms=>new Promise(r=>setTimeout(r,ms));
// цвета самоцветов: светлый и тёмный
const C=[["#ff4f9a","#b80f5e"],["#ff7a5c","#c23a1c"],["#ffae1f","#b86a00"],["#2fc79f","#0b7a5e"],["#25b8d6","#0a6f87"],["#4d9bff","#1b56b8"],["#9a6bff","#5a2fc0"],["#e45be0","#97209a"]],col=i=>C[i%8];
let S={seen:[],learned:[],fl:0,mute:false,lang:/^uz/i.test(navigator.language)?"uz":"ru"};try{S={...S,...JSON.parse(localStorage.alifba||"{}")}}catch{}
// ссылка ?uz или ?ru сразу открывает нужный язык
const ask=location.search.match(/[?&](uz|ru)\b/);if(ask)S.lang=ask[1];if(!TXT[S.lang])S.lang="ru";
const t=k=>TXT[S.lang][k],nm=i=>S.lang=="uz"?UZN[i]:LETTERS[i].n,tr=i=>S.lang=="uz"?UZR[i]:LETTERS[i].r;
const save=()=>{try{localStorage.alifba=JSON.stringify(S)}catch{}};
const FL=["tulip","hibiscus","sunflower","cherry-blossom","rose","blossom"];

// ---------- звук ----------
let AC,cur,tok=0;const raw={},buf={},load=f=>raw[f]=raw[f]||fetch(f).then(r=>r.arrayBuffer()).catch(()=>null);
// арабские имена и слова в общем файле, узбекские фразы в своём
const dec=f=>buf[f]=buf[f]||load(f).then(b=>b&&AC.decodeAudioData(b)).catch(()=>null),files=()=>S.lang=="uz"?[VOICE_FILE,VOICE_UZ_FILE]:[VOICE_FILE];files().forEach(load);
const wake=()=>{if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;AC=new A();files().forEach(dec)}if(AC.state!="running")AC.resume()};
addEventListener("pointerdown",wake,true);addEventListener("keydown",wake,true);
const hush=()=>{tok++;try{cur&&cur.stop()}catch{}cur=null};
// say("find","L3"): фразы подряд; новая фраза обрывает старую
const say=async(...ks)=>{hush();const me=tok;if(S.mute||!AC)return wait(500);
 for(const k of ks){const uz=S.lang=="uz"&&VOICE_UZ[k],v=uz||VOICE[k];if(!v)continue;const b=await dec(uz?VOICE_UZ_FILE:VOICE_FILE);if(me!=tok)return;if(!b)continue;const n=AC.createBufferSource();n.buffer=b;n.connect(AC.destination);n.start(0,v[0],v[1]);cur=n;await wait(v[1]*1000+90)}};
const tone=(f,d,o={})=>{if(S.mute||!AC)return;const t=AC.currentTime+(o.at||0),n=AC.createOscillator(),v=AC.createGain();n.type=o.w||"sine";n.frequency.setValueAtTime(f,t);if(o.to)n.frequency.exponentialRampToValueAtTime(o.to,t+d);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(o.g||.14,t+.008);v.gain.exponentialRampToValueAtTime(.0008,t+d);n.connect(v).connect(AC.destination);n.start(t);n.stop(t+d+.02)};
const sfx={pop:()=>{tone(720,.12,{to:150,g:.3});tone(1900,.25,{at:.03,g:.05})},ting:()=>{for(let i=0;i<4;i++)tone(1500+Math.random()*2200,.5,{at:i*.05,g:.05})},no:()=>tone(240,.22,{to:150,g:.16}),flip:()=>tone(420,.08,{to:820,g:.08}),win:()=>{for(let i=0;i<22;i++)tone(1200+Math.random()*2800,.7,{at:i*.08,g:.04})}};

// ---------- буквы ----------
const box=(l,m=60)=>[l.b[0]-m,l.b[1]-m,l.b[2]-l.b[0]+2*m,l.b[3]-l.b[1]+2*m];
const dot=(d,x="")=>`<circle cx="${d[0]}" cy="${d[1]}" r="${d[2]*1.08}" fill="url(#pearl)" stroke="#fff" stroke-width="10" ${x}/>`;
const glyph=(i,o={})=>{const l=LETTERS[i],c=o.c||"#fff",d=o.d||col(i)[1];return`<svg class="g" viewBox="${box(l)}" aria-hidden="true">${o.flat?"":`<path d="${l.p}" fill="${d}" stroke="${d}" stroke-width="44" stroke-linejoin="round" transform="translate(0 26)"/><path d="${l.p}" fill="${c=="#fff"?d:"#fff"}" stroke="${c=="#fff"?d:"#fff"}" stroke-width="44" stroke-linejoin="round"/>`}<path d="${l.p}" fill="${c}"/>${o.nodots?"":l.d.map(q=>dot(q)).join("")}</svg>`};
const mid=e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]};
const jelly=e=>{if(!e)return;e.classList.remove("jelly");void e.getBoundingClientRect();e.classList.add("jelly");setTimeout(()=>e.classList.remove("jelly"),620)};
const nope=e=>{sfx.no();e.classList.add("no");setTimeout(()=>e.classList.remove("no"),460)};
const praise=()=>"good"+(1+rnd(5));

// ---------- переходы ----------
let off=[],tap=[innerWidth/2,innerHeight/2],run=0;addEventListener("pointerdown",e=>tap=[e.clientX,e.clientY],true);
const go=h=>{const q=h.split("/"),c=q[0]=="l"||q[0]=="p"?col(+q[1])[0]:q[0]=="g"?(GM[q[1]]||[,,"#ff7fb8"])[2]:"#ff7fb8",e=$("#iris");
 if(FX.calm)return location.hash=h;e.style.cssText=`background:${c};--x:${tap[0]}px;--y:${tap[1]}px`;e.classList.remove("on");void e.offsetWidth;e.classList.add("on");setTimeout(()=>location.hash=h,330);setTimeout(()=>e.classList.remove("on"),650)};
const view=(c,html)=>{app.innerHTML=`<section class="view" style="--c:${c[0]};--d:${c[1]}">${html}</section>`};
const pearls=(n,k)=>{const e=$("#pearls");if(e.children.length!=n)e.innerHTML="<i></i>".repeat(n);[...e.children].forEach((x,i)=>x.classList.toggle("on",i<k));e.ariaLabel=n?`${k} ${t("of")} ${n}`:""};
const SPK='<svg viewBox="0 0 32 32"><path d="M4 12h6l8-7v22l-8-7H4zM21 10q5 6 0 12M25 6q9 10 0 20" stroke="currentColor" stroke-width="0"/><path d="M21 11q4 5 0 10M25 7q7 9 0 18" fill="none" stroke="var(--d)" stroke-width="3" stroke-linecap="round"/></svg>';
const task=(h2,f)=>{const h=`<div class="task"><button id="rep" aria-label="${t("rep")}">${SPK}</button><h2>${h2}</h2></div>`;setTimeout(()=>{const b=$("#rep");if(b)b.onclick=f});return h};
const ARL='<svg viewBox="0 0 32 32"><path d="M20 6 10 16l10 10"/></svg>',ARR='<svg viewBox="0 0 32 32"><path d="m12 6 10 10-10 10"/></svg>';

const win=(again,learned)=>{S.fl++;save();const f=FL[(S.fl-1)%6],id=run;sfx.win();FX.works();const w=document.createElement("div");w.id="winbox";w.innerHTML=`<img src="img/${f}.svg" alt="${t("flower")}"><h2>${learned==null?t("ura"):nm(learned)+"!"}</h2><div class="nav"><button class="btn" id="ag">${learned==null?t("again"):learned<N-1?t("next"):t("palace")}</button><button class="btn w" id="hm">${t("garden")}</button></div>`;app.append(w);
 wait(500).then(()=>{if(id==run)learned==null?say("win"):say("L"+learned,"learned")});$("#ag",w).onclick=()=>{hush();again()};$("#hm",w).onclick=()=>go("")};

// ---------- дворец ----------
const cloud=(x,y,k,c="")=>`<g class="cl ${c}"><path transform="translate(${x} ${y}) scale(${k})" d="M0 60a30 30 0 0 1 8-58 46 46 0 0 1 84-14 38 38 0 0 1 58 22 26 26 0 0 1 4 50Z" fill="#fff" opacity=".92"/></g>`;
const dome=(x,y,w,c,d)=>`<g transform="translate(${x} ${y}) scale(${w/100})"><path d="M-50 0C-74-46-30-74 0-122 30-74 74-46 50 0Z" fill="${c}"/><path d="M0-122C30-74 74-46 50 0H12C40-46 22-84 0-122Z" fill="${d}"/><path d="M-34-22C-42-46-24-62-13-76-20-56-24-40-22-20Z" fill="#fff" opacity=".55"/><path d="M0-150v32" stroke="#ffd45e" stroke-width="6"/><circle cy="-152" r="9" fill="#ffd45e"/><rect x="-56" y="-4" width="112" height="14" rx="7" fill="#ffe09a"/></g>`;
const arch=(x,y,w,h,f)=>`<path d="M${x-w/2} ${y}v${-h*.55}Q${x-w/2} ${y-h*.82} ${x} ${y-h}Q${x+w/2} ${y-h*.82} ${x+w/2} ${y-h*.55}V${y}Z" fill="${f}" stroke="#ffe09a" stroke-width="7"/>`;
const tower=(x,w,h,c,d,c2,d2)=>`<rect x="${x-w/2}" y="${690-h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x+w*.16}" y="${690-h}" width="${w*.34}" height="${h}" fill="${d}"/>${arch(x,690-h*.52,w*.42,w*.72,"#7a2fa8")}${arch(x,690-h*.12,w*.42,w*.72,"#7a2fa8")}${dome(x,690-h,w*1.02,c2,d2)}`;
const scene=()=>`<svg viewBox="-500 -260 2200 1060" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<g class="rays">${Array.from({length:14},(_,i)=>`<path d="M950 190 720-1900h460Z" fill="#fff" opacity=".13" transform="rotate(${i*360/14} 950 190)"/>`).join("")}</g><circle cx="950" cy="190" r="74" fill="#ffe27a"/><circle cx="950" cy="190" r="58" fill="#fff2b8"/>
${["#ff5b8f","#ff9d4d","#ffdc4e","#4fd8a8","#58bfff","#a77bff"].map((c,i)=>`<circle cx="600" cy="720" r="${560-i*21}" fill="none" stroke="${c}" stroke-width="22" opacity=".78"/>`).join("")}
${cloud(110,190,1.15)}${cloud(860,310,.9,"b")}${cloud(300,90,.7,"b")}
<g transform="translate(-500) scale(1.834 1)"><path d="M0 620Q200 500 420 610T860 580 1200 610V800H0Z" fill="#f08fc6"/></g>
${tower(330,96,250,"#ffd3e6","#f7aed0","#4fd0c0","#23a596")}${tower(870,96,250,"#ffd3e6","#f7aed0","#4fd0c0","#23a596")}
${tower(432,108,330,"#ffe4f0","#ffc0dc","#a77bff","#7c4ae0")}${tower(768,108,330,"#ffe4f0","#ffc0dc","#a77bff","#7c4ae0")}
<rect x="470" y="380" width="260" height="310" fill="#fff0f7"/><rect x="650" y="380" width="80" height="310" fill="#ffd0e4"/>${dome(600,384,236,"#ff4f9a","#d51c74")}
<rect x="462" y="376" width="276" height="20" rx="10" fill="#ffe09a"/>${arch(600,672,206,254,"#8a2bb0")}
<g transform="translate(-500) scale(1.834 1)"><path d="M0 690Q300 640 600 672T1200 680V800H0Z" fill="#58cf8e"/><path d="M0 742Q340 700 640 736T1200 726V800H0Z" fill="#35b878"/></g></svg>`;
const seat=k=>{const row=k%2,m=k*37%100,x=row?4+m*.92:m<50?3+m*.66:64+(m-50)*.66;return`left:${x}%;bottom:${row?6:58+k*13%40}px;animation-delay:${k%12*.06}s,${-k%5}s;z-index:${row?2:1}`};
const GM={paint:["paint","artist-palette","#ff4f9a","#b80f5e"],pop:["pop","balloon","#4d9bff","#1b56b8"],pearls:["pearls",null,"#2fc79f","#0b7a5e"],pairs:["pairs","puzzle-piece","#ff7a5c","#c23a1c"],beads:["beads","gem-stone","#25b8d6","#0a6f87"],pics:["pics","strawberry","#ffae1f","#b86a00"]};
const home=()=>{document.body.classList.add("hm");const n=Math.min(Math.max(S.fl,3),36);
 app.innerHTML=`<section class="scene">${scene()}<h1>${t("title")}</h1><button class="hero" aria-label="${t("letter")}, ${t("listen")}"></button><div class="garden">${Array.from({length:n},(_,k)=>`<img src="img/${FL[k%6]}.svg" alt="" style="${seat(k)}">`).join("")}</div><button class="btn play">${t("play")}</button></section>
<section class="wall" id="w"><h2>${t("open")}</h2><div class="wins">${LETTERS.map((l,i)=>`<button class="win ${S.learned.includes(i)?"on":""}" data-go="l/${i}" style="--c:${col(i)[0]}"><span class="arch">${glyph(i)}</span>${nm(i)}${S.learned.includes(i)?`<img src="img/${FL[i%6]}.svg" alt="${t("learned")}">`:""}</button>`).join("")}</div></section>
<section class="games" id="gs"><h2>${t("games")}</h2><div class="gl">${Object.entries(GM).map(([k,g])=>`<button class="gm" data-go="g/${k}" style="--c:${g[2]};--d:${g[3]}"><span class="pic">${g[1]?`<img src="img/${g[1]}.svg" alt="">`:glyph(3)}</span>${t(g[0])}</button>`).join("")}</div></section>
<footer class="foot"><button id="rst">${t("rst")}</button> <a href="credits.html">${t("cred")}</a></footer>`;
 const h=$(".hero");let i=S.learned.length?S.learned.at(-1):1;const show=()=>{h.innerHTML=glyph(i);jelly(h.firstChild);h.dataset.i=i};show();
 const tm=setInterval(()=>{if(document.hidden||scrollY>innerHeight)return;i=(i+1)%N;show();const[x,y]=mid(h);for(let k=0;k<14;k++)FX.spark(x+rnd(120)-60,y+rnd(120)-60)},2600);off.push(()=>clearInterval(tm));
 h.onclick=()=>{const[x,y]=mid(h);say("L"+i);jelly(h.firstChild);FX.burst(x,y);sfx.ting()};
 $(".play").onclick=e=>{FX.burst(...mid(e.currentTarget));sfx.ting();say("hello");$("#w").scrollIntoView({behavior:FX.calm?"auto":"smooth"})};
 $("#rst").onclick=e=>{const b=e.currentTarget;if(!b.dataset.y){b.dataset.y=1;b.textContent=t("sure");return}S={...S,seen:[],learned:[],fl:0};save();scrollTo(0,0);route()};
 FX.rain(true);off.push(()=>FX.rain(false))};

// ---------- буква ----------
const letter=i=>{const l=LETTERS[i],c=col(i),Z="\u200d",join=!"ادذرزو".includes(l.c),T="ـ";if(!S.seen.includes(i)){S.seen.push(i);save()}
 view(c,`<h2>${nm(i)}</h2><div class="let"><button class="biglet" aria-label="${t("letter")} ${nm(i)}, ${t("listen")}">${glyph(i)}</button><div><button class="word" aria-label="${tr(i)}, ${t("listen")}"><img src="img/${l.i}.svg" alt=""><span class="a">${l.w}</span><small>${tr(i)}</small></button>
<div class="forms">${[[t("start"),l.c+(join?T:"")],[t("midd"),T+l.c+(join?T:"")],[t("end"),T+l.c]].map(f=>`<span><b class="a">${f[1]}</b>${f[0]}</span>`).join("")}</div></div></div>
<div class="nav"><button class="r" id="pv" aria-label="${t("prev")}" ${i?"":"disabled"}>${ARL}</button><button class="btn" id="pt">${t("color")}</button><button class="r" id="nx" aria-label="${t("next")}" ${i<N-1?"":"disabled"}>${ARR}</button></div>`);
 const b=$(".biglet"),w=$(".word");b.onclick=()=>{say("L"+i);jelly(b.firstChild);FX.burst(...mid(b),{n:50,v:800});sfx.ting()};w.onclick=()=>{say("W"+i,"R"+i);jelly(w);FX.burst(...mid($("img",w)),{n:22})};
 $("#pv").onclick=()=>go("l/"+(i-1));$("#nx").onclick=()=>go("l/"+(i+1));$("#pt").onclick=()=>go("p/"+i);
 const id=run;wait(450).then(()=>{if(id==run){say("L"+i,"L"+i,"W"+i,"R"+i);FX.burst(...mid(b),{n:40,v:760})}})};

// ---------- раскраска ----------
const paint=i=>{const l=LETTERS[i],c=col(i),SW=["rainbow","#ff4f9a","#ffc21f","#2fc79f","#8f5bff"];if(!S.seen.includes(i)){S.seen.push(i);save()}
 view(c,`${task(t("tpaint")(nm(i)),()=>say("paint","L"+i))}<div class="stage"><canvas class="pt"></canvas></div><div class="sw">${SW.map((s,k)=>`<button data-k="${k}" aria-pressed="${!k}" aria-label="${t("col")} ${k+1}" style="--s:${k?s:"conic-gradient(#ff4f9a,#ffc21f,#2fc79f,#4d9bff,#a86bff,#ff4f9a)"}"></button>`).join("")}</div>`);
 const cv=$(".pt"),g=cv.getContext("2d"),ink=document.createElement("canvas"),q=ink.getContext("2d"),path=new Path2D(l.p);l.d.forEach(d=>{path.moveTo(d[0]+d[2]*1.1,d[1]);path.arc(d[0],d[1],d[2]*1.1,0,7)});
 const pts=[],b=l.b;for(let x=b[0];x<=b[2];x+=26)for(let y=b[1];y<=b[3];y+=26)if(g.isPointInPath(path,x,y))pts.push([x,y,0]);const total=pts.length;
 let M,D,done=false,hue=330,pen=0,p0=null,fresh=true,raf;const RAD=92;
 const fit=()=>{const r=cv.getBoundingClientRect();if(!r.width)return;D=Math.min(devicePixelRatio||1,2);const old=ink.width?ink.cloneNode():null;if(old){old.getContext("2d").drawImage(ink,0,0)}cv.width=ink.width=r.width*D;cv.height=ink.height=r.height*D;const v=box(l,50),s=Math.min(cv.width/v[2],cv.height/v[3]);M=[s,0,0,s,(cv.width-v[2]*s)/2-v[0]*s,(cv.height-v[3]*s)/2-v[1]*s];if(old&&old.width)q.drawImage(old,0,0,ink.width,ink.height)};
 const draw=ts=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(...M);g.lineJoin="round";g.fillStyle=g.strokeStyle=c[1];g.lineWidth=54;g.save();g.translate(0,24);g.stroke(path);g.restore();g.strokeStyle="#fff";g.lineWidth=46;g.stroke(path);g.fillStyle="#ffe3ef";g.fill(path);g.save();g.clip(path);g.setTransform(1,0,0,1,0,0);g.drawImage(ink,0,0);g.restore();
  if(fresh){const k=1+.18*Math.sin(ts/180),[x,y]=l.s;g.fillStyle="#ffcb3d";g.strokeStyle="#fff";g.lineWidth=12;g.beginPath();g.arc(x,y,44*k,0,7);g.fill();g.stroke()}
  raf=requestAnimationFrame(draw)};
 fit();raf=requestAnimationFrame(draw);const ro=new ResizeObserver(fit);ro.observe(cv);off.push(()=>{cancelAnimationFrame(raf);ro.disconnect()});
 const at=e=>{const r=cv.getBoundingClientRect();return[((e.clientX-r.left)*D-M[4])/M[0],((e.clientY-r.top)*D-M[5])/M[0]]};
 const line=(a,z)=>{q.setTransform(...M);q.lineCap="round";q.lineWidth=RAD*2;hue=(hue+Math.hypot(z[0]-a[0],z[1]-a[1])*.35+1)%360;q.strokeStyle=pen?SW[pen]:`hsl(${hue} 95% 62%)`;q.beginPath();q.moveTo(...a);q.lineTo(z[0]+.1,z[1]);q.stroke();
  const dx=z[0]-a[0],dy=z[1]-a[1],L=dx*dx+dy*dy||1;for(const p of pts)if(!p[2]){const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L));if(Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)<RAD)p[2]=1}
  if(!done&&pts.filter(p=>p[2]).length/total>.93)finish()};
 const finish=()=>{done=true;const[x,y]=mid(cv);q.setTransform(...M);const gr=q.createLinearGradient(b[0],0,b[2],0);["#ff4f9a","#ffc21f","#2fc79f","#4d9bff","#a86bff"].forEach((k,n,a)=>gr.addColorStop(n/(a.length-1),k));if(!pen){q.fillStyle=gr;q.fill(path)}else{q.fillStyle=SW[pen];q.fill(path)}
  FX.burst(x,y,{n:90,v:1000});sfx.ting();if(!S.learned.includes(i))S.learned.push(i);save();const id=run;say("L"+i,praise());wait(1700).then(()=>{if(id==run)win(()=>go(i<N-1?"l/"+(i+1):""),i)})};
 cv.onpointerdown=e=>{if(done)return;cv.setPointerCapture(e.pointerId);fresh=false;p0=at(e);line(p0,p0)};cv.onpointermove=e=>{if(!p0||done)return;for(const v of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const z=at(v);line(p0,z);p0=z;if(done)break}FX.spark(e.clientX,e.clientY,pen?SW[pen]:`hsl(${hue} 95% 70%)`)};cv.onpointerup=cv.onpointercancel=()=>p0=null;
 $$(".sw button").forEach(x=>x.onclick=()=>{pen=+x.dataset.k;sfx.flip();$$(".sw button").forEach(y=>y.ariaPressed=y==x)});
 const id=run;wait(450).then(()=>id==run&&say("paint","L"+i))};

// ---------- игры ----------
// играем знакомыми буквами; пока их мало, берём первые шесть
const pool=()=>[...new Set([0,1,2,3,4,5,...S.seen])];
const others=(t,n,from=pool())=>mix(from.filter(x=>x!=t)).slice(0,n);
const G={
paint:()=>{const n=LETTERS.findIndex((_,i)=>!S.learned.includes(i));paint(n<0?rnd(N):n)},
pop:()=>{const c=C[5],ts=mix(pool()).slice(0,2),NEED=6;let k=0,aim=ts[0],same=0;const id=run,ask=()=>say("pop","L"+aim);view(c,`${task("",ask)}<div class="stage" style="max-width:none"></div>`);const st=$(".stage"),hd=$(".task h2"),title=()=>hd.textContent=t("tpop")(nm(aim));title();pearls(NEED,0);
 const lanes=innerWidth<600?4:7;const put=(b,first)=>{const lane=+b.dataset.n,on=$$(".bl",st).filter(x=>+x.dataset.i==aim&&!x.gone).length;const i=on<2||on<4&&Math.random()<.3?aim:others(aim,1)[0]??0,w=Math.min(innerWidth/lanes*.8,150);b.dataset.i=i;b.gone=false;b.ariaLabel=t("ball")+" "+nm(i);b.style.cssText=`--w:${w}px;--l:calc(${(lane+.5)/lanes*100}% - ${w/2}px);--t:${7+Math.random()*4}s;--b:${col(rnd(8))[0]};--y:${10+lane%3*28}%;animation-delay:${first?-lane*37%50/10:Math.random()*.8}s`;b.innerHTML=`<span><i></i><b>${glyph(i,{d:"#5a0f43"})}</b></span>`};
 for(let n=0;n<lanes;n++){const b=document.createElement("button");b.className="bl";b.dataset.n=n;st.append(b);put(b,true);b.onanimationend=e=>{if(e.target==b)again(b)};
  const hit=()=>{if(b.gone||k>=NEED)return;const i=+b.dataset.i;if(i!=aim){nope(b.firstChild);say("L"+i);return}b.gone=true;const[x,y]=mid(b);FX.burst(x,y,{c:[b.style.getPropertyValue("--b"),"#fff","#ffcb3d"],n:44});sfx.pop();b.innerHTML="";k++;pearls(NEED,k);say("L"+aim);
   if(k==NEED)return void wait(900).then(()=>id==run&&win(()=>route()));if(++same==3){same=0;aim=ts[1];title();wait(900).then(()=>id==run&&ask());$$(".bl",st).forEach((o,j)=>{if(o!=b&&j%3==0)again(o)})}wait(500).then(()=>id==run&&again(b))};
  b.onpointerdown=hit;b.onclick=e=>{if(!e.detail)hit()}}
 function again(b){b.style.animation="none";void b.offsetWidth;b.style.animation="";put(b)}
 wait(450).then(()=>id==run&&ask())},
pearls:()=>{const all=LETTERS.map((_,i)=>i).filter(i=>LETTERS[i].d.length&&i!=4),kn=all.filter(i=>pool().includes(i)),qs=mix([...new Set([...mix(kn).slice(0,5),...all])].slice(0,5));let r=0;const id=run;
 const round=()=>{const i=qs[r],l=LETTERS[i],ask=()=>say("L"+i,"pearls"),md=(Math.min(...[l.b[1]])+l.b[3])/2,up=l.d[0][1]<md;let k=0;view(C[3],`${task(t("tpearls")(nm(i)),ask)}<div class="stage"><div class="pz">${glyph(i,{nodots:1})}<button class="up" aria-label="${t("up")}"></button><button class="dn" aria-label="${t("down")}"></button></div><div class="tray">${`<button class="prl" aria-label="${t("pearl")}"></button>`.repeat(3)}</div></div>`);pearls(qs.length,r);
  const pz=$(".pz"),sv=$("svg",pz);sv.insertAdjacentHTML("beforeend",l.d.map(d=>`<circle class="slot" cx="${d[0]}" cy="${d[1]}" r="${d[2]}"/>`).join(""));
  const put=(top,p)=>{if(k>=l.d.length)return;p=p||$$(".prl").find(x=>!x.classList.contains("gone"));if(top!=up){nope(p);pz.classList.add("hint");say("again");return}p.classList.add("gone");sv.insertAdjacentHTML("beforeend",dot(l.d[k],'class="dotin"'));const[x,y]=mid(sv.lastChild);FX.burst(x,y,{n:20,v:420});sfx.pop();
   if(++k==l.d.length){pz.classList.remove("hint");jelly(sv);wait(200).then(()=>{FX.burst(...mid(sv),{n:60,v:850});sfx.ting()});pearls(qs.length,++r);say("L"+i,praise());wait(2300).then(()=>{if(id==run)r<qs.length?round():win(()=>route())})}};
  $(".up").onclick=()=>put(true);$(".dn").onclick=()=>put(false);
  $$(".prl").forEach(p=>{let a;p.onpointerdown=e=>{a=[e.clientX,e.clientY];p.setPointerCapture(e.pointerId);sfx.flip()};p.onpointermove=e=>{if(a)p.style.transform=`translate(${e.clientX-a[0]}px,${e.clientY-a[1]}px) scale(1.15)`};p.onpointercancel=()=>{a=null;p.style.transform=""};p.onpointerup=e=>{if(!a)return;const mv=Math.hypot(e.clientX-a[0],e.clientY-a[1]);a=null;p.style.transform="";const z=pz.getBoundingClientRect();if(mv<14||e.clientY>z.bottom){pz.classList.add("hint");return}
    const m=sv.getScreenCTM(),y=(e.clientY-m.f)/m.d;put(y<md,p)}});
  wait(r?100:450).then(()=>id==run&&ask())};round()},
pairs:()=>{const ls=mix(pool()).slice(0,6),cs=mix([...ls,...ls]),id=run;let op=[],k=0;view(C[1],`${task(t("tpairs"),()=>say("pairs"))}<div class="stage"><div class="cards">${cs.map(i=>`<button class="cd" data-i="${i}" style="--k:${col(i)[0]}" aria-label="${t("card")}"><span><i><img src="img/rose.svg" alt=""></i><i>${glyph(i)}</i></span></button>`).join("")}</div></div>`);pearls(6,0);
 $$(".cd").forEach(b=>b.onclick=()=>{if(b.classList.contains("f")||op.length==2)return;const i=+b.dataset.i;b.classList.add("f");b.ariaLabel=nm(i);sfx.flip();say("L"+i);op.push(b);if(op.length<2)return;const[x,y]=op;
  if(x.dataset.i==y.dataset.i)wait(450).then(()=>{if(id!=run)return;op=[];for(const e of[x,y]){e.classList.add("ok");FX.burst(...mid(e),{n:30,c:[col(i)[0],"#fff","#ffcb3d"]})}sfx.ting();pearls(6,++k);if(k==6)wait(1200).then(()=>id==run&&win(()=>route()))});
  else wait(1100).then(()=>{for(const e of[x,y]){e.classList.remove("f");e.ariaLabel=t("card")}op=[]})});wait(450).then(()=>id==run&&say("pairs"))},
beads:()=>{let r=0;const id=run,top=Math.max(6,...S.seen);const round=()=>{const s=rnd(top-3),m=s+rnd(5),row=[0,1,2,3,4].map(n=>s+n),op=mix([m,...others(m,2,[...Array(top+1).keys()].filter(x=>!row.includes(x)).concat(mix(row)).slice(0,6))]);view(C[4],`${task(t("tbeads"),()=>say("beads"))}<div class="stage"><div class="str">${row.map(i=>`<span class="bd ${i==m?"q":""}" style="--b:${col(i)[0]}">${i==m?"":glyph(i)}</span>`).join("")}</div><div class="pick">${pickers(op)}</div></div>`);pearls(5,r);
  choose(m,async()=>{const q=$(".bd.q");q.className="bd in";q.innerHTML=glyph(m);FX.burst(...mid(q),{n:60,v:800});sfx.ting();pearls(5,++r);await say(...row.map(i=>"L"+i));await wait(500);if(id==run)r<5?round():win(()=>route())});wait(r?100:450).then(()=>id==run&&say("beads"))};round()},
pics:()=>{const qs=mix(pool()).slice(0,5);let r=0;const id=run;const round=()=>{const i=qs[r],l=LETTERS[i],ask=()=>say("W"+i,"R"+i,"pics");view(C[2],`${task(t("tpics"),ask)}<div class="stage"><button class="pw" aria-label="${tr(i)}, ${t("listen")}"><img src="img/${l.i}.svg" alt=""><span class="a">${l.w}</span></button><div class="pick">${pickers(mix([i,...others(i,2)]))}</div></div>`);pearls(5,r);$(".pw").onclick=()=>say("W"+i);
  choose(i,async b=>{FX.burst(...mid($(".pw")),{n:70,v:850});sfx.ting();pearls(5,++r);await say("L"+i,"W"+i,praise());await wait(400);if(id==run)r<5?round():win(()=>route())});wait(r?100:450).then(()=>id==run&&ask())};round()}};
const pickers=a=>a.map(i=>`<button data-i="${i}" style="--b:${col(i)[0]}" aria-label="${nm(i)}">${glyph(i)}</button>`).join("");
const choose=(aim,ok)=>{let fin=false;$$(".pick button").forEach(b=>b.onclick=()=>{if(fin)return;if(+b.dataset.i!=aim){nope(b);say("L"+b.dataset.i,"again");return}fin=true;jelly(b);FX.burst(...mid(b),{n:24});ok(b)})};

const route=()=>{off.forEach(f=>f());off=[];run++;hush();document.body.classList.remove("hm");pearls(0,0);const[a,b]=location.hash.slice(1).split("/"),n=+b;
 if(a=="l"&&LETTERS[n])letter(n);else if(a=="p"&&LETTERS[n])paint(n);else if(a=="g"&&G[b])G[b]();else home();
 scrollTo(0,a||!back?0:back)};
let back=0;
app.addEventListener("click",e=>{const b=e.target.closest("[data-go]");if(!b)return;back=scrollY;if(!e.detail)tap=mid(b);sfx.ting();FX.burst(...tap,{n:26});go(b.dataset.go)});
$("#home").onclick=()=>go("");
// переключатель языка на главной
const lg=$("#lang"),ll=()=>{document.documentElement.lang=S.lang;document.title=t("title");$("#home").ariaLabel=t("home");$("#mute").ariaLabel=t("sound");$$("button",lg).forEach(b=>b.ariaPressed=b.dataset.l==S.lang)};ll();
lg.onclick=e=>{const b=e.target.closest("button");if(!b||b.dataset.l==S.lang)return;S.lang=b.dataset.l;save();ll();files().forEach(f=>AC?dec(f):load(f));const y=scrollY;route();scrollTo(0,y);FX.burst(...mid(b),{n:30});say("hello")};
const mu=$("#mute"),ms=()=>{mu.ariaPressed=!S.mute};ms();mu.onclick=()=>{S.mute=!S.mute;save();if(S.mute)hush();ms()};
addEventListener("hashchange",route);route();
if("serviceWorker"in navigator&&location.protocol=="https:")navigator.serviceWorker.register("sw.js");
}
