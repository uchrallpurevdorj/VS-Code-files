(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,TOUCH=matchMedia('(hover:none)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t;
let st;try{st=sessionStorage}catch(e){st=null}
/* i18n */
const base={};
function setLang(l){try{localStorage.setItem('ax-lang',l)}catch(e){}
 document.documentElement.lang=l==='mn'?'mn':'en';
 $$('[data-i18n]').forEach(el=>{const k=el.dataset.i18n;if(!(k in base))base[k]=el.innerHTML;const t=l==='mn'&&window.I18N.mn[k];
  if(el.matches('[data-roll]')){const txt=t||base[k];el.dataset.txt=txt;roll(el,txt)}else el.innerHTML=t||base[k]});
 $$('[data-lang]').forEach(b=>b.matches('button')&&b.setAttribute('aria-pressed',b.dataset.lang===l))}
function roll(el,txt){el.innerHTML='<span class="rl" aria-hidden="true">'+[...txt].map((c,i)=>`<b style="--i:${i}" data-c="${c===' '?' ':c}">${c===' '?' ':c}</b>`).join('')+'</span><span class="sr">'+txt+'</span>'}
$$('[data-roll]').forEach(el=>{const k=el.dataset.i18n;base[k]=el.textContent;roll(el,el.textContent)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-lang]');if(b){e.preventDefault();setLang(b.dataset.lang)}});
let saved='en';try{saved=localStorage.getItem('ax-lang')||'en'}catch(e){}
if(saved==='mn')setLang('mn');
/* nav */
const nav=$('#nav'),menuBtn=$('#menuBtn'),drawer=$('#drawer');
menuBtn&&menuBtn.addEventListener('click',()=>{const o=drawer.classList.toggle('open');menuBtn.setAttribute('aria-expanded',o);drawer.setAttribute('aria-hidden',!o);document.documentElement.style.overflow=o?'hidden':''});
$$('#drawer a').forEach(a=>a.addEventListener('click',()=>{drawer.classList.remove('open');document.documentElement.style.overflow=''}));
/* smooth scroll (own lerp, no library) */
let target=scrollY,cur=scrollY,smooth=!RM&&!TOUCH;
if(smooth){addEventListener('wheel',e=>{if(e.ctrlKey||document.documentElement.classList.contains('is-intro')||drawer&&drawer.classList.contains('open'))return;e.preventDefault();target=clamp(target+e.deltaY*(e.deltaMode===1?32:1),0,document.documentElement.scrollHeight-innerHeight)},{passive:false});
 addEventListener('scroll',()=>{if(Math.abs(scrollY-cur)>2&&Math.abs(scrollY-target)>2){target=cur=scrollY}},{passive:true});
 addEventListener('keydown',e=>{if(['Home','End','PageUp','PageDown','ArrowUp','ArrowDown',' '].includes(e.key)&&!/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName))setTimeout(()=>{target=scrollY},50)})}
document.addEventListener('click',e=>{const a=e.target.closest('a[href*="#"]');if(!a)return;const u=new URL(a.href,location.href);if(u.pathname!==location.pathname||!u.hash)return;const t=$(u.hash);if(!t)return;e.preventDefault();const y=t.getBoundingClientRect().top+scrollY-20;if(smooth)target=y;else scrollTo({top:y,behavior:RM?'auto':'smooth'});history.replaceState(null,'',u.hash)});
/* reveals */
let io;function startReveal(){io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.35});$$('.mk,.rv').forEach(el=>io.observe(el))}
/* intro */
const intro=$('#intro');
function endIntro(){document.documentElement.classList.remove('is-intro');startReveal();heroOn=true}
let heroOn=false;
if(intro&&!RM){
 const iw=$('#iw'),ic=$('#ic'),g=$('#ilg'),NS='http://www.w3.org/2000/svg',FINAL='ASTRIXE';
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2,l=document.createElementNS(NS,'line');l.setAttribute('x1',720);l.setAttribute('y1',720);l.setAttribute('x2',720+Math.cos(a)*1100);l.setAttribute('y2',720+Math.sin(a)*1100);l.style.strokeDasharray='1100';l.style.strokeDashoffset='1100';l.style.transition='stroke-dashoffset 1.6s cubic-bezier(.22,1,.36,1) '+(i%4)*.12+'s';g.appendChild(l)}
 const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ',rnd=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
 const sp=[...FINAL].map(c=>{const s=document.createElement('span');s.textContent=A[rnd(0,25)];s.dataset.c=c;iw.appendChild(s);return s});
 let ix=0,iy=0;const mv=e=>{ix=e.clientX;iy=e.clientY};addEventListener('pointermove',mv);
 const blurTimer=setInterval(()=>{if(TOUCH)return;sp.forEach(s=>{if(s.classList.contains('done')){s.style.filter='';return}const r=s.getBoundingClientRect();let b=Math.hypot(ix-r.left-r.width/2,iy-r.top-r.height/2)*.02;b=b>10?10:b<2?0:b;s.style.filter=b?`blur(${b.toFixed(1)}px)`:''})},120);
 let left=sp.length;const t0=performance.now();
 requestAnimationFrame(()=>[...g.children].forEach(l=>l.style.strokeDashoffset='0'));
 sp.forEach((s,i)=>{const max=rnd(50,80);let n=0;const iv=setInterval(()=>{n++;if(n<max)s.textContent=A[rnd(0,25)];else{clearInterval(iv);s.textContent=s.dataset.c;s.classList.add('done');s.style.filter='';if(--left===0)finish()}const p=Math.min(1,(performance.now()-t0)/2400);ic.textContent=String(Math.round(p*100)).padStart(3,'0')+'%'},30)});
 const finish=()=>{ic.textContent='100%';clearInterval(blurTimer);removeEventListener('pointermove',mv);$('#ie').textContent='Ready';setTimeout(()=>{intro.classList.add('fade');setTimeout(()=>{intro.classList.add('open');setTimeout(()=>{intro.classList.add('done');endIntro()},700)},350)},500)};
}else{intro&&intro.remove();endIntro()}
/* progress + clock */
const prog=$('#prog'),clk=$('#clk');
function tick(){if(clk){try{clk.textContent='Denver '+new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date())}catch(e){}}}tick();setInterval(tick,30000);
/* cursor + magnetic */
const cu=$('#cur');let mx=innerWidth/2,my=innerHeight/2,cx=mx,cy=my;
if(!TOUCH){addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;if(cu)cu.style.opacity=1;onMove()});
 document.addEventListener('pointerover',e=>{const a=e.target.closest('.btn.red,[data-cur]');cu&&cu.classList.toggle('big',!!a&&!e.target.closest('.nav'))})}
const mags=$$('[data-mag]').map(el=>({el,x:0,y:0,tx:0,ty:0,vx:0,vy:0}));
function onMove(){mags.forEach(m=>{const r=m.el.getBoundingClientRect(),dx=mx-(r.left+r.width/2),dy=my-(r.top+r.height/2);const near=Math.hypot(dx,dy)<r.width*.8;m.tx=near?dx*.35:0;m.ty=near?dy*.35:0})}
/* hero */
const hero=$('#hero'),hcopy=$('#hcopy'),hcard=$('#hcard'),wash=$('#wash'),tl=$('#tl');let hp=0;
const cv=$('#bg'),ctx=cv&&cv.getContext('2d');let W=0,H=0,dpr=1,vis=true;
function size(){if(!cv)return;dpr=Math.min(devicePixelRatio||1,1.5);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
if(cv){size();addEventListener('resize',size);new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(hero)}
function drawBg(t){if(!ctx||!vis)return;t*=.001;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#1A0508';ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation='lighter';
 const px=(cx/W-.5),py=(cy/H-.5);const bl=[[.2,.3,.5,.7,0],[.8,.2,.4,.5,2],[.55,.9,.55,.9,4],[.5,.5,.35,.6,1]];
 bl.forEach(([x,y,r,a,o],i)=>{const X=(x+Math.sin(t*.25+o)*.12+px*(i+1)*.04)*W,Y=(y+Math.cos(t*.21+o)*.12+py*(i+1)*.04-hp*.25)*H,R=r*Math.max(W,H)*(1+hp*.5);
  const g=ctx.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(255,20,20,${.34*a})`);g.addColorStop(.5,`rgba(140,0,10,${.14*a})`);g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)});
 const g=ctx.createRadialGradient(cx,cy,0,cx,cy,220);g.addColorStop(0,'rgba(255,60,60,.25)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(cx-220,cy-220,440,440)}
const steps=$$('#steps li'),l2b=$('#l2b'),chat=$('#chat');let lastK=-1;
const bubs=chat?$$('[data-k]',chat):[];
function typeBub(b){if(b.dataset.t&&!b.dataset.done){b.dataset.done=1;const full=b.dataset.t;let i=0;b.textContent='';const iv=setInterval(()=>{i+=1;b.textContent=full.slice(0,i);if(i>=full.length)clearInterval(iv)},RM?1:28)}}
function setK(k){if(k===lastK)return;lastK=k;steps.forEach((s,i)=>s.classList.toggle('on',i===k));bubs.forEach(b=>{const bk=+b.dataset.k;const show=bk<=k;b.classList.toggle('in',show);if(show)typeBub(b)})}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(smooth){cur=lerp(cur,target,1-Math.pow(.001,dt*1.0));if(Math.abs(cur-target)<.3)cur=target;if(Math.abs(scrollY-cur)>.1)scrollTo(0,cur)}
 const y=scrollY;prog&&(prog.style.transform=`scaleX(${clamp(y/(document.documentElement.scrollHeight-innerHeight||1),0,1)})`);
 nav&&nav.classList.toggle('compact',y>innerHeight*.6&&innerWidth>900);
 cx=lerp(cx,mx,.08);cy=lerp(cy,my,.08);if(cu&&!TOUCH)cu.style.transform=`translate(${cx}px,${cy}px)`;
 mags.forEach(m=>{m.vx+=((m.tx-m.x)*180-m.vx*14)*dt;m.vy+=((m.ty-m.y)*180-m.vy*14)*dt;m.x+=m.vx*dt;m.y+=m.vy*dt;m.el.style.transform=`translate(${m.x.toFixed(2)}px,${m.y.toFixed(2)}px)`});
 if(hero&&!RM){const hpp=clamp(y/innerHeight,0,1);hp=hpp;const sp=$('#hspark');
  if(hcopy)hcopy.style.transform=`translateY(${hpp*-40}px)`;
  if(sp)sp.style.transform=`translateY(${hpp*90}px) rotate(${hpp*40}deg)`;
  drawBg(now)}else if(cv){drawBg(now)}
 if(l2b&&!RM){const r=l2b.getBoundingClientRect(),p=clamp(-r.top/(r.height-innerHeight),0,1);setK(Math.min(3,Math.floor(p*4.2)))}
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
if(RM)setK(3);
/* chat play */
const cb=$('#chatbox');if(cb){const ms=$$('.m',cb),ty=$('.typing',cb);let played=false;
 const full=m=>{m.textContent=m.dataset.t};
 const play=()=>{if(played)return;played=true;if(RM){ms.forEach(m=>{full(m);m.classList.add('in')});return}
  let t=300;ms.forEach(m=>{setTimeout(()=>{m.classList.add('in');const s=m.dataset.t;let i=0;const iv=setInterval(()=>{i+=2;m.textContent=s.slice(0,i);if(i>=s.length){m.textContent=s;clearInterval(iv)}},18)},t);t+=Math.max(1100,m.dataset.t.length*28)});
  setTimeout(()=>ty.classList.add('in'),t)};
 new IntersectionObserver(e=>e[0].isIntersecting&&play(),{threshold:.35}).observe(cb)}
/* form */
const cf=$('#cf');cf&&cf.addEventListener('submit',e=>{e.preventDefault();const fm=$('#fm');fm.textContent=cf.checkValidity()&&$('#nm').value&&$('#em').value?'Thanks. This is a demo form, so nothing was sent. Email hello@astrixe.com instead.':'Please add your name and email.'});
})();
