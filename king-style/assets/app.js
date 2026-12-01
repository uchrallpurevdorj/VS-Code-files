(function(){
'use strict';
var TZ='America/Denver';
var BOOKSY='https://booksy.com/en-us/1452610_king-style-barbersop_barber-shop_134779_aurora';
var SERVICES=[
 {id:'cut',name:"Men's Haircut",min:30,price:40,d:'Fade, taper or scissor cut, finished clean.'},
 {id:'combo',name:'Haircut + Beard',min:45,price:55,d:'The full cut with beard shaping and line-up.'},
 {id:'kids',name:'Kids Haircut',min:30,price:40,d:'Calm, unhurried cuts for the little ones.'}
];
var HOURS={0:null,1:[10,19],2:[10,19],3:[10,19],4:[10,19],5:[10,19],6:[10,17]};
var DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],DF=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
var MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
var KEY='ks-bookings-v1';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

function denverNow(){return new Date(new Date().toLocaleString('en-US',{timeZone:TZ}))}
function pad(n){return n<10?'0'+n:''+n}
function dkey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function fmt(mins){var h=Math.floor(mins/60),m=mins%60,ap=h>=12?'PM':'AM',h12=h%12||12;return h12+':'+pad(m)+' '+ap}
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}
function hash(str){var h=2166136261;for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0)}

/* ---------- static fills ---------- */
(function(){
 var mq=$('#mq'),w=['Fades','Line-ups','Beard shaping','Kids cuts','Hot lather','Scissor work','Aurora, CO'],h='';
 for(var r=0;r<4;r++)w.forEach(function(x){h+='<span>'+x+'</span><span><i>&#9733;</i></span>'});
 mq.innerHTML=h;
 var rows='';SERVICES.forEach(function(s,i){rows+='<div class="row" data-svc="'+s.id+'" role="button" tabindex="0"><span class="n">0'+(i+1)+'</span><div><h3>'+s.name+'</h3><small>'+s.d+' &middot; '+s.min+' min</small></div><span class="dots"></span><span class="p">$'+s.price+'</span><span class="go">Book</span></div>'});
 $('#rows').innerHTML=rows;
 var sv='';SERVICES.forEach(function(s){sv+='<button type="button" data-id="'+s.id+'"><span><b>'+s.name+'</b><em>'+s.d+' &middot; '+s.min+' min</em></span><span class="pr">$'+s.price+'</span></button>'});
 $('#svc').innerHTML=sv;
 var hh='';[1,2,3,4,5,6,0].forEach(function(d){var o=HOURS[d];hh+='<li data-d="'+d+'"><span>'+DF[d]+'</span><span>'+(o?fmt(o[0]*60)+' – '+fmt(o[1]*60):'Closed')+'</span></li>'});
 $('#hrs').innerHTML=hh;
 var q=$$('#quote blockquote'),dots='';q.forEach(function(_,i){dots+='<button aria-label="Review '+(i+1)+'"'+(i?'':' class="on"')+'></button>'});
 $('#qdots').innerHTML=dots;
 var cur=0,dd=$$('#qdots button'),t;
 function show(i){cur=i;q.forEach(function(e,j){e.classList.toggle('on',j===i)});dd.forEach(function(e,j){e.classList.toggle('on',j===i)})}
 function auto(){clearInterval(t);t=setInterval(function(){show((cur+1)%q.length)},5200)}
 dd.forEach(function(b,i){b.addEventListener('click',function(){show(i);auto()})});auto();
})();

/* ---------- open now ---------- */
(function(){
 var n=denverNow(),d=n.getDay(),o=HOURS[d],m=n.getHours()*60+n.getMinutes(),el=$('#open');
 $$('#hrs li').forEach(function(li){if(+li.dataset.d===d)li.classList.add('today')});
 if(o&&m>=o[0]*60&&m<o[1]*60){el.classList.add('on');el.textContent='Open now · until '+fmt(o[1]*60)}
 else{var nx=null;for(var i=0;i<8;i++){var dd=(d+i)%7,oo=HOURS[dd];if(oo&&(i>0||m<oo[0]*60)){nx=[i,oo[0],dd];break}}
  el.textContent='Closed · opens '+(nx?(nx[0===0?0:0]===0?'today':nx[0]===1?'tomorrow':DF[nx[2]])+' '+fmt(nx[1]*60):'soon')}
})();

/* ---------- booking ---------- */
var st={svc:null,day:null,time:null,step:1};
var ticketEl=$('#tk'),totEl=$('#tot');
function svcObj(){return SERVICES.filter(function(s){return s.id===st.svc})[0]}
function dayLabel(k){var p=k.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);return DN[d.getDay()]+', '+MN[d.getMonth()]+' '+d.getDate()}
function renderTicket(){
 var s=svcObj(),h='';
 h+='<dt>Service</dt><dd>'+(s?s.name:'<span class="empty">—</span>')+'</dd>';
 h+='<dt>Length</dt><dd>'+(s?s.min+' min':'<span class="empty">—</span>')+'</dd>';
 h+='<dt>Date</dt><dd>'+(st.day?dayLabel(st.day):'<span class="empty">—</span>')+'</dd>';
 h+='<dt>Time</dt><dd>'+(st.time!=null?fmt(st.time):'<span class="empty">—</span>')+'</dd>';
 h+='<dt>Barber</dt><dd>Kirill</dd>';
 ticketEl.innerHTML=h;totEl.textContent='$'+(s?s.price:0);
}
function setStep(n){
 st.step=n;
 $$('.panel').forEach(function(p){p.classList.remove('on')});
 $('#p'+n).classList.add('on');
 $$('#steps span').forEach(function(s,i){s.classList.toggle('on',i+1===Math.min(n,3));s.classList.toggle('done',i+1<n)});
 var top=$('#book').getBoundingClientRect().top+window.scrollY-70;
 if(n>1&&window.scrollY>top+200||n===4)window.scrollTo({top:top,behavior:'smooth'});
}
function busy(day,slot,mins){
 // sample availability + real saved bookings
 if(hash(day+':'+slot)%100<27)return true;
 var b=load(),end=slot+mins;
 for(var i=0;i<b.length;i++){if(b[i].day!==day)continue;var s2=b[i].time,e2=s2+b[i].min;if(slot<e2&&end>s2)return true}
 return false;
}
function renderDays(){
 var n=denverNow(),h='';
 for(var i=0;i<14;i++){
  var d=new Date(n.getFullYear(),n.getMonth(),n.getDate()+i),o=HOURS[d.getDay()],k=dkey(d);
  var past=o&&i===0&&(n.getHours()*60+n.getMinutes()>=o[1]*60-(svcObj()?svcObj().min:30));
  var dis=!o||past;
  h+='<button type="button" data-k="'+k+'"'+(dis?' disabled':'')+(st.day===k?' class="sel"':'')+'><small>'+(i===0?'Today':DN[d.getDay()])+'</small><b>'+d.getDate()+'</b></button>';
 }
 $('#days').innerHTML=h;
}
function renderTimes(){
 var box=$('#times'),hd=$('#timesH');
 if(!st.day){box.innerHTML='';hd.textContent='Pick a day';return}
 var p=st.day.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]),o=HOURS[d.getDay()],s=svcObj(),n=denverNow(),isToday=dkey(n)===st.day,nowM=n.getHours()*60+n.getMinutes()+20,h='',cnt=0;
 hd.textContent=DF[d.getDay()]+', '+MN[d.getMonth()]+' '+d.getDate()+' · '+s.min+' min';
 for(var t=o[0]*60;t+s.min<=o[1]*60;t+=30){
  var dis=(isToday&&t<nowM)||busy(st.day,t,s.min);if(!dis)cnt++;
  h+='<button type="button" data-t="'+t+'"'+(dis?' disabled':'')+(st.time===t?' class="sel"':'')+'>'+fmt(t).replace(' ','&nbsp;')+'</button>';
 }
 box.innerHTML=cnt?h:'<div class="none">Fully booked this day — try another.</div>';
}
function updNext(){$('#to2').disabled=!st.svc;$('#to3').disabled=!(st.day&&st.time!=null)}

$('#svc').addEventListener('click',function(e){
 var b=e.target.closest('button');if(!b)return;
 st.svc=b.dataset.id;st.time=null;
 $$('#svc button').forEach(function(x){x.classList.toggle('sel',x===b)});
 renderTicket();updNext();
});
function pickSvc(id){
 st.svc=id;st.time=null;
 $$('#svc button').forEach(function(x){x.classList.toggle('sel',x.dataset.id===id)});
 renderTicket();updNext();
}
$$('.row').forEach(function(r){
 function go(){pickSvc(r.dataset.svc);setStep(1);var t=$('#book').getBoundingClientRect().top+window.scrollY-70;window.scrollTo({top:t,behavior:'smooth'})}
 r.addEventListener('click',go);r.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}});
});
$('#to2').addEventListener('click',function(){renderDays();renderTimes();setStep(2);updNext()});
$('#days').addEventListener('click',function(e){
 var b=e.target.closest('button');if(!b||b.disabled)return;
 st.day=b.dataset.k;st.time=null;
 $$('#days button').forEach(function(x){x.classList.toggle('sel',x===b)});
 renderTimes();renderTicket();updNext();
});
$('#times').addEventListener('click',function(e){
 var b=e.target.closest('button');if(!b||b.disabled)return;
 st.time=+b.dataset.t;
 $$('#times button').forEach(function(x){x.classList.toggle('sel',x===b)});
 renderTicket();updNext();
});
$('#to3').addEventListener('click',function(){setStep(3)});
$$('[data-back]').forEach(function(b){b.addEventListener('click',function(){setStep(+b.dataset.back)})});

function ics(b){
 var p=b.day.split('-'),s=new Date(+p[0],+p[1]-1,+p[2],0,b.time),e=new Date(+p[0],+p[1]-1,+p[2],0,b.time+b.min);
 function f(d){return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+'00'}
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//King Style//EN','BEGIN:VEVENT','UID:'+b.id+'@kingstyle','DTSTAMP:'+f(new Date())+'Z',
  'DTSTART;TZID=America/Denver:'+f(s),'DTEND;TZID=America/Denver:'+f(e),'SUMMARY:'+b.svcName+' – King Style Barbershop','LOCATION:2323 S Troy St Bldg 1 Suite 1-216\\, Aurora\\, CO 80014',
  'DESCRIPTION:Barber: Kirill. Phone (720) 843-8295.','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
function chip(){
 var b=load().filter(function(x){return x.day>=dkey(denverNow())}).sort(function(a,c){return a.day===c.day?a.time-c.time:(a.day<c.day?-1:1)})[0],c=$('#mychip');
 if(b){c.textContent='Your cut · '+dayLabel(b.day).split(', ')[1]+' '+fmt(b.time);c.classList.add('on')}else c.classList.remove('on');
}
$('#form').addEventListener('submit',function(e){
 e.preventDefault();
 var n=$('#fn').value.trim(),ph=$('#fp').value.replace(/\D/g,''),ok=true;
 $('#e1').textContent='';$('#e2').textContent='';
 if(n.length<2){$('#e1').textContent='Please enter your name.';ok=false}
 if(ph.length<10){$('#e2').textContent='Enter a 10-digit mobile number.';ok=false}
 if(!ok)return;
 var s=svcObj(),b={id:'KS'+Math.floor(1000+Math.random()*9000),day:st.day,time:st.time,min:s.min,svc:s.id,svcName:s.name,price:s.price,name:n,phone:ph,note:$('#fnote').value.trim()};
 var all=load();all.push(b);save(all);chip();
 var url=URL.createObjectURL(new Blob([ics(b)],{type:'text/calendar'}));
 $('#p4').innerHTML='<div class="done"><div class="chk"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg></div><h3>You\'re in,<br>'+n.split(' ')[0].replace(/[<>&"]/g,'')+'.</h3><p>'+s.name+' with Kirill on <b>'+dayLabel(b.day)+' at '+fmt(b.time)+'</b>. Booking '+b.id+'. Pay in the chair.</p><div class="acts"><a class="btn" download="king-style-appointment.ics" href="'+url+'">Add to calendar</a><button class="btn ghost" id="again">Book another</button></div></div>';
 $('#again').addEventListener('click',function(){st={svc:null,day:null,time:null,step:1};$$('#svc button').forEach(function(x){x.classList.remove('sel')});$('#form').reset();renderTicket();updNext();setStep(1)});
 setStep(4);
});
renderTicket();updNext();chip();

/* ---------- motion ---------- */
var nav=$('#nav');
function navState(){nav.classList.toggle('solid',window.scrollY>60)}
window.addEventListener('scroll',navState,{passive:true});navState();
if(window.gsap&&window.ScrollTrigger&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 gsap.registerPlugin(ScrollTrigger);
 if(window.Lenis){var lenis=new Lenis({lerp:.1});lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(function(t){lenis.raf(t*1000)});gsap.ticker.lagSmoothing(0)}
 gsap.from('.hero h1 .ln span',{yPercent:110,duration:1.2,ease:'power4.out',stagger:.12,delay:1.9});
 gsap.from('.hero .sub > *',{y:30,opacity:0,duration:.9,ease:'power3.out',stagger:.15,delay:2.4});
 gsap.from('nav.top',{y:-40,opacity:0,duration:.8,delay:2.2});
 gsap.from('.badge,.hero .outline',{opacity:0,scale:.9,duration:1.2,delay:2.5,ease:'power3.out'});
 gsap.utils.toArray('h2.big').forEach(function(el){gsap.fromTo(el,{clipPath:'inset(0 0 100% 0)',y:44},{clipPath:'inset(0 0 0% 0)',y:0,duration:1,ease:'power4.out',scrollTrigger:{trigger:el,start:'top 85%'}})});
 if(matchMedia('(hover:hover) and (pointer:fine)').matches)$$('.btn').forEach(function(b){var xt=gsap.quickTo(b,'x',{duration:.4,ease:'power3'}),yt=gsap.quickTo(b,'y',{duration:.4,ease:'power3'});b.addEventListener('mousemove',function(e){var r=b.getBoundingClientRect();xt((e.clientX-r.left-r.width/2)*.25);yt((e.clientY-r.top-r.height/2)*.35)});b.addEventListener('mouseleave',function(){xt(0);yt(0)})});
 gsap.utils.toArray('[data-speed]').forEach(function(el){
  var sp=parseFloat(el.dataset.speed);
  gsap.fromTo(el,{yPercent:-sp*40},{yPercent:sp*40,ease:'none',scrollTrigger:{trigger:el.parentElement,start:'top bottom',end:'bottom top',scrub:true}});
 });
 gsap.utils.toArray('.hero .bg').forEach(function(el){gsap.to(el,{yPercent:18,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}})});
 gsap.from('.kir > div:last-child > *',{y:40,opacity:0,duration:.8,stagger:.1,ease:'power3.out',scrollTrigger:{trigger:'.kir',start:'top 70%'}});
 gsap.from('.row',{y:40,opacity:0,duration:.7,stagger:.12,ease:'power3.out',scrollTrigger:{trigger:'#rows',start:'top 80%'}});
 gsap.from('.gal figure',{y:60,opacity:0,duration:.8,stagger:.08,ease:'power3.out',scrollTrigger:{trigger:'.gal',start:'top 80%'}});
 gsap.from('.rev .stars',{scale:.8,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:'.rev',start:'top 70%'}});
 gsap.from('.ticket',{x:50,opacity:0,duration:.8,ease:'power3.out',scrollTrigger:{trigger:'.bk',start:'top 75%'}});
 $$('[data-count]').forEach(function(el){
  var end=parseFloat(el.dataset.count),dec=+(el.dataset.dec||0),o={v:0};
  gsap.to(o,{v:end,duration:1.8,ease:'power2.out',delay:2.3,onUpdate:function(){el.textContent=o.v.toFixed(dec)}});
 });
 gsap.to('.marq',{x:-60,ease:'none',scrollTrigger:{trigger:'.marq',start:'top bottom',end:'bottom top',scrub:true}});
}
$$('a[href^="#"]').forEach(function(a){a.addEventListener('click',function(e){var t=$(a.getAttribute('href'));if(t&&a.getAttribute('href')!=='#'){e.preventDefault();window.scrollTo({top:t.getBoundingClientRect().top+window.scrollY-60,behavior:'smooth'})}})});

/* ---------- polish: progress, cursor, peek, lightbox ---------- */
var prog=$('#prog');
function pr(){var m=document.documentElement.scrollHeight-innerHeight;prog.style.transform='scaleX('+(m>0?Math.min(1,scrollY/m):0)+')'}
window.addEventListener('scroll',pr,{passive:true});pr();
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 var cur=$('#cur'),cx=0,cy=0,tx=0,ty=0;document.body.classList.add('hc');
 window.addEventListener('mousemove',function(e){tx=e.clientX;ty=e.clientY},{passive:true});
 (function loop(){cx+=(tx-cx)*.2;cy+=(ty-cy)*.2;cur.style.transform='translate('+cx+'px,'+cy+'px)';requestAnimationFrame(loop)})();
 document.addEventListener('mouseover',function(e){cur.classList.toggle('big',!!e.target.closest('.gal figure'))});
 var peek=$('#peek'),pi=$('img',peek),px=0,py=0,ptx=0,pty=0,IMG={cut:'1648221122323',combo:'1599011176306',kids:'1640301133857'};
 $$('.row').forEach(function(r){
  r.addEventListener('mouseenter',function(){pi.src='https://images.unsplash.com/photo-'+IMG[r.dataset.svc]+'?auto=format&fit=crop&w=500&q=60';peek.classList.add('on')});
  r.addEventListener('mouseleave',function(){peek.classList.remove('on')});
  r.addEventListener('mousemove',function(e){ptx=e.clientX+28;pty=e.clientY-160});
 });
 (function pl(){px+=(ptx-px)*.14;py+=(pty-py)*.14;peek.style.left=px+'px';peek.style.top=py+'px';requestAnimationFrame(pl)})();
}
var lb=$('#lb'),lbi=$('img',lb);
$$('.gal figure').forEach(function(f){f.addEventListener('click',function(){var s=$('img',f).src.replace(/w=\d+/,'w=1800');lbi.src=s;lb.classList.add('on')})});
lb.addEventListener('click',function(){lb.classList.remove('on')});
document.addEventListener('keydown',function(e){if(e.key==='Escape')lb.classList.remove('on')});
})();
