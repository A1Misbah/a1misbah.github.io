// узбекский на кириллице (S.c=1): тексты хранятся латиницей, буквы меняются на экране; новые уроки переводить не нужно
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
// on() — включена ли кириллица, names() — имена учеников, их не трогаем
const cyrOn=(on,names=()=>[])=>{
 const SK="script,style,textarea,input,[lang=en],[lang=kk],[data-l],[data-raw]",AT=["aria-label","title","placeholder"];
 const t=s=>{const N=names().filter(n=>n&&/[a-z]/i.test(n)&&s.includes(n)).sort((a,b)=>b.length-a.length);if(!N.length)return CYR(s);
  const e=N.map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));return s.split(new RegExp(`(?<![a-zA-Z‘’])(${e.join("|")})(?![a-zA-Z‘’])`)).map((x,i)=>i%2?x:CYR(x)).join("")};
 const txt=n=>{if(!/[a-z]/i.test(n.data)||!n.parentElement||n.parentElement.closest(SK))return;const c=t(n.data);if(c!=n.data)n.data=c},
 att=e=>{if(!e.closest("[lang=en],[lang=kk],[data-l],[data-raw]"))for(const a of AT){const v=e.getAttribute(a);if(v&&/[a-z]/i.test(v)){const c=t(v);if(c!=v)e.setAttribute(a,c)}}},
 walk=n=>{if(n.nodeType==3)return txt(n);if(n.nodeType!=1)return;att(n);const w=document.createTreeWalker(n,5);let x;while(x=w.nextNode())x.nodeType==3?txt(x):att(x)};
 new MutationObserver(l=>{if(on())for(const m of l){if(m.type=="childList")m.addedNodes.forEach(walk);else if(m.type=="characterData")txt(m.target);else att(m.target)}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});
};
