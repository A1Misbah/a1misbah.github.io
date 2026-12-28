// Эффекты на одном холсте: лепестки, блёстки, сердечки, жемчуг, салют
const FX=(()=>{
 const cv=document.getElementById("fx"),g=cv.getContext("2d"),calm=matchMedia("(prefers-reduced-motion:reduce)").matches,P=[],R=[],MAX=520;
 let W,H,D,last=0,on=false,rain=false,next=0;
 const COL=["#ff4f9a","#ffcb3d","#35cfae","#a86bff","#4cc3ff","#ff8a5c","#fff"];
 const size=()=>{D=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D};size();addEventListener("resize",size);
 const SH={
  petal:new Path2D("M0-1C.9-.6.8.6 0 1-.8.6-.9-.6 0-1Z"),
  star:new Path2D("M0-1Q.12-.12 1 0 .12.12 0 1-.12.12-1 0-.12-.12 0-1Z"),
  heart:new Path2D("M0 .9C-1.5-.2-.8-1.1 0-.4.8-1.1 1.5-.2 0 .9Z"),
  gem:new Path2D("M-.6-.6H.6L1-.1 0 1-1-.1Z"),
  bit:new Path2D("M-.4-.9H.4V.9H-.4Z")};
 const rnd=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.random()*a.length|0];
 const add=p=>{if(P.length<MAX)P.push(p);if(!on){on=true;last=performance.now();requestAnimationFrame(tick)}};
 const burst=(x,y,o={})=>{const n=(o.n||34)*(calm?.25:1);for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(.25,1)*(o.v||620);
   add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(o.lift??140),s:rnd(5,15)*(o.k||1),r:rnd(0,6),vr:rnd(-7,7),c:any(o.c||COL),t:any(o.t||["petal","star","heart","gem"]),l:0,m:rnd(.7,1.5),gr:o.gr??820,dr:2.1})}ring(x,y,(o.c||COL)[0])};
 const ring=(x,y,c)=>{if(!calm){R.push({x,y,c,l:0});add({x:-99,y:-99,vx:0,vy:0,s:0,r:0,vr:0,c,t:"star",l:0,m:.6,gr:0,dr:0})}};
 const spark=(x,y,c)=>{if(!calm)add({x:x+rnd(-12,12),y:y+rnd(-12,12),vx:rnd(-50,50),vy:rnd(-70,30),s:rnd(3,10),r:rnd(0,1),vr:rnd(-2,2),c:c||any(COL),t:"star",l:0,m:rnd(.35,.8),gr:120,dr:1})};
 const works=()=>{for(let i=0;i<(calm?2:11);i++)setTimeout(()=>burst(rnd(.12,.88)*W,rnd(.12,.6)*H,{n:46,v:rnd(560,860),k:1.25}),i*260);
  if(!calm)for(let i=0;i<90;i++)setTimeout(()=>add({x:rnd(0,W),y:-20,vx:rnd(-40,40),vy:rnd(120,260),s:rnd(7,14),r:rnd(0,6),vr:rnd(-6,6),c:any(COL),t:any(["bit","petal"]),l:0,m:4,gr:60,dr:.2}),i*30)};
 function tick(now){const dt=Math.min(.04,(now-last)/1000);last=now;
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
  if(rain&&now>next&&P.length<60){next=now+420;add({x:rnd(-.1,1)*W,y:-20,vx:rnd(15,60),vy:rnd(45,95),s:rnd(6,12),r:rnd(0,6),vr:rnd(-1.5,1.5),c:any(["#fff","#ffd9ea","#ff9cc8"]),t:"petal",l:0,m:14,gr:0,dr:0,w:rnd(0,6)})}
  for(let i=R.length;i--;){const r=R[i];r.l+=dt/.5;if(r.l>=1){R.splice(i,1);continue}g.globalAlpha=1-r.l;g.strokeStyle=r.c;g.lineWidth=14*(1-r.l)+1;g.beginPath();g.arc(r.x,r.y,20+150*(1-(1-r.l)**3),0,7);g.stroke()}
  for(let i=P.length;i--;){const p=P[i];p.l+=dt;if(p.l>p.m||p.y>H+40){P[i]=P[P.length-1];P.pop();continue}
   const k=Math.exp(-p.dr*dt);p.vx*=k;p.vy=p.vy*k+p.gr*dt;p.x+=(p.vx+(p.w!=null?Math.sin(p.l*1.6+p.w)*40:0))*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
   const f=1-p.l/p.m,q=p.t=="petal"||p.t=="bit"?Math.cos(p.l*5+p.r):1,s=p.s*(p.t=="star"?.6+.6*Math.abs(Math.sin(p.l*12)):1);
   g.globalAlpha=Math.min(1,f*2.5);g.fillStyle=p.c;g.setTransform(D*s*Math.cos(p.r)*q,D*s*Math.sin(p.r)*q,-D*s*Math.sin(p.r),D*s*Math.cos(p.r),p.x*D,p.y*D);g.fill(SH[p.t]||SH.star)}
  g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;
  if(P.length||R.length||rain)requestAnimationFrame(tick);else on=false}
 let lt=0;addEventListener("pointermove",e=>{const n=performance.now();if(n-lt>28&&(e.pointerType!="mouse"||e.buttons||n-lt>60)){lt=n;spark(e.clientX,e.clientY)}},{passive:true});
 return{burst,ring,spark,works,calm,COL,rain:v=>{rain=v&&!calm;if(rain&&!on){on=true;last=performance.now();requestAnimationFrame(tick)}}}})();
