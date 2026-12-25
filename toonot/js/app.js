(()=>{
const app=document.getElementById('app');
const $=(s,r=app)=>r.querySelector(s), $$=(s,r=app)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cat=id=>CATS.find(c=>c.id===id)||CATS[0];
const num=n=>Math.round(n).toLocaleString('en-US');
function money(n){
  if(n>=1e9) return +(n/1e9).toFixed(2)+' тэрбум ₮';
  if(n>=1e6) return +(n/1e6).toFixed(1)+' сая ₮';
  return num(n)+' ₮';
}
const price=x=>money(x.price)+(x.deal==='rent'?' <small>/сар</small>':'');
const seedOf=x=>[...String(x.id)].reduce((a,c)=>a+c.charCodeAt(0),0);
const safePhoto=p=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p||'')||(String(p).startsWith(SB_URL+'/storage/v1/object/public/photos/')&&/^[\w\-.\/:]+$/.test(p));
const STATUS={pending:'Шалгагдаж байна',approved:'Нийтлэгдсэн',rejected:'Татгалзсан'};
const chip=x=>x.sample?'<span class="chip">Жишээ зар</span>':x.status!=='approved'?`<span class="chip warn">${STATUS[x.status]}</span>`:x.vip?'<span class="chip vip">Онцлох</span>':'<span class="chip ok">Хэрэглэгчийн зар</span>';
const picture=x=>safePhoto(x.photos?.[0])?`<img src="${x.photos[0]}" alt="" loading="lazy">`:Art.scene(x.cat,seedOf(x))+(x.sample?Photo.svg(x.id):'');
const COVER={apartment:'s1',house:'s3',ger:'s4',land:'s5',office:'s6',retail:'s8',garage:'s9',parking:'s10',warehouse:'s11',summer:'s12'};
const MORE={s1:['kitchen','bedroom'],s2:['kitchen','bedroom'],s3:['kitchen','bedroom'],s4:['gerin'],s6:['meeting'],s8:['s7'],s14:['bedroom','kitchen']};
const layer=(art,name)=>art+Photo.svg(name);
let toastT; function toast(m){const t=document.getElementById('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600)}
function badge(){const ids=new Set(Store.all().map(x=>x.id));document.getElementById('savedCount').textContent=Store.saved().filter(i=>ids.has(i)).length||''}
const heart=(id,label='')=>`<button type="button" class="heart${Store.isSaved(id)?' on':''}${label?' wide':''}" data-save="${esc(id)}" aria-pressed="${Store.isSaved(id)}" aria-label="Хадгалах"><svg viewBox="0 0 24 24"><path d="M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z"/></svg>${label}</button>`;
const card=x=>`<article class="card reveal">
  <a href="#/item/${esc(x.id)}"><div class="ph">${picture(x)}<span class="tag ${x.deal}">${x.deal==='sale'?'Зарна':'Түрээс'}</span></div>
  <div class="cb"><strong class="pr">${price(x)}</strong><h3>${esc(x.title)}</h3><p>${esc(x.district)} · ${num(x.area)} м²${x.rooms?` · ${x.rooms} өрөө`:''}</p>${chip(x)}</div></a>${heart(x.id)}</article>`;
const grid=list=>`<div class="grid">${list.map(card).join('')}</div>`;
const opts=(list,sel,first)=>(first?`<option value="">${first}</option>`:'')+list.map(([v,l])=>`<option value="${esc(v)}"${v===sel?' selected':''}>${esc(l)}</option>`).join('');
const catOpts=(s,f)=>opts(CATS.map(c=>[c.id,c.name]),s,f);
const disOpts=(s,f)=>opts(Object.keys(DISTRICTS).map(d=>[d,d]),s,f);

/* ---------- Нүүр ---------- */
const GUIDES=[
  ['kitchen','Худалдаж авах бол',['Өмчлөх эрхийн гэрчилгээ, улсын бүртгэлийн лавлагаа','Барьцаа, битүүмжлэлгүй эсэх','Талбайн хэмжээ бичиг баримттай таарч буй эсэх','Дулаан, ус, цахилгааны төлбөрийн өр']],
  ['bedroom','Түрээслэх бол',['Түрээслүүлэгч жинхэнэ эзэн мөн эсэх','Бичгээр гэрээ: хугацаа, төлбөр, барьцаа','Ашиглалтын зардлыг хэн төлөх','Орохдоо тавилга, эвдрэлийг зургаар баримтжуулах']],
  ['meeting','Зарах, түрээслүүлэх бол',['Өдрийн гэрэлд, цэвэрхэн өрөөний зураг','Бодит талбай, давхар, хаягийг зөв бичих','Ойролцоо заруудтай үнээ харьцуулах','Урьдчилгаа авахаас өмнө гэрээ бичих']]
];
const FAQ=[
  ['Энд байгаа зарууд бодит уу?','«Жишээ зар» тэмдэгтэй нь бодит биш, зургийг нь хиймэл оюунаар бүтээсэн. Бусад нь хэрэглэгчдийн оруулж, админ шалгасан зар.'],
  ['Миний нэмсэн зарыг бусад хүн харах уу?','Админ шалгаж баталсны дараа бүх хүнд харагдана.'],
  ['Зар тавих төлбөртэй юу?','Зар тавих үнэгүй. Жагсаалтын эхэнд онцлох бол QPay-ээр төлнө.'],
  ['Зээлийн тооцоолуур хэр үнэн бэ?','Таны оруулсан урьдчилгаа, хүү, хугацаанаас ойролцоо сарын төлбөрийг бодно. Бодит нөхцөлийг банкнаасаа лавлана уу.']
];
function home(){
  const all=Store.all();
  app.innerHTML=`
  <section class="hero">${Photo.svg('hero')}<div class="wrap hwrap">
      <h1>Тоонотоо <em>олоорой</em></h1>
      <p>Орон сууцнаас зогсоол хүртэл: авах, зарах, түрээслэх, түрээслүүлэх бүх зүйл нэг дор.</p>
      <form class="search" id="hs">
        <div class="seg" role="radiogroup" aria-label="Төрөл"><label><input type="radio" name="mode" value="sale" checked><span>Худалдаж авах</span></label><label><input type="radio" name="mode" value="rent"><span>Түрээслэх</span></label></div>
        <div class="fields"><label>Юу хайх вэ<select name="cat">${catOpts('','Бүх төрөл')}</select></label><label>Хаана<select name="district">${disOpts('','Бүх байршил')}</select></label><button class="btn accent">Хайх</button></div>
      </form>
  </div></section>
  <section class="wrap sec"><h2>Юу хайж байна вэ?</h2><div class="cats">${CATS.map((c,i)=>`<a class="cat reveal" href="#/search?cat=${c.id}"><div>${layer(Art.scene(c.id,i),COVER[c.id])}</div><span>${c.name}</span><small>${all.filter(x=>x.cat===c.id).length} зар</small></a>`).join('')}</div></section>
  <section class="wrap sec"><div class="head"><h2>Шинэ зарууд</h2><a href="#/search">Бүгдийг үзэх →</a></div>${grid(Store.all().slice(0,8))}</section>
  <section class="wrap sec"><h2>Та юу хийх гэж байна?</h2><div class="acts">
    ${[['Авах','Төрөл, байршил, үнээр шүүж, зээлийн төлбөрөө урьдчилан тооцоол.','#/search?mode=sale','Заруудыг үзэх'],
       ['Зарах','Дөрвөн алхмаар зураг, үнэ, тайлбараа оруулна.','#/add?deal=sale','Зар нэмэх'],
       ['Түрээслэх','Сарын төсөвтөө тохирох байр, оффис, талбайг ол.','#/search?mode=rent','Түрээс үзэх'],
       ['Түрээслүүлэх','Сул байгаа талбай, гараж, зогсоолоо орлого болго.','#/add?deal=rent','Түрээсийн зар нэмэх']]
     .map(([t,d,h,l])=>`<a class="act reveal" href="${h}"><h3>${t}</h3><p>${d}</p><span>${l} →</span></a>`).join('')}
  </div></section>
  <section class="wrap sec"><h2>Байршлаар хайх</h2><div class="places">${Object.keys(DISTRICTS).map(d=>[d,all.filter(x=>x.district===d).length]).filter(p=>p[1]).sort((p,q)=>q[1]-p[1]).map(([d,n])=>`<a class="place reveal" href="#/search?district=${encodeURIComponent(d)}"><b>${d}</b><span>${n} зар →</span></a>`).join('')}</div></section>
  <section class="wrap sec"><h2>Шийдэхээсээ өмнө шалгаарай</h2><div class="guides">${GUIDES.map(([img,t,l])=>`<article class="guide reveal"><div class="ph">${Photo.svg(img)}</div><div><h3>${t}</h3><ul>${l.map(v=>`<li>${v}</li>`).join('')}</ul></div></article>`).join('')}</div>
    <p class="note">Ерөнхий зөвлөмж. Гэрээ, бүртгэлийн асуудлаар мэргэжлийн хүнээс лавлана уу.</p></section>
  <section class="wrap sec"><div class="cta reveal">${Photo.svg('s3')}<div><h2>Байр, талбай чинь сул байна уу?</h2><p>Дөрвөн алхмаар зураг, үнэ, тайлбараа оруулаад зараа үүсгээрэй.</p><div class="ctab"><a class="btn accent" href="#/add?deal=sale">Зарах зар</a><a class="btn ghost" href="#/add?deal=rent">Түрээслүүлэх зар</a></div></div></div></section>
  <section class="wrap sec faq"><h2>Түгээмэл асуулт</h2>${FAQ.map(([q,v])=>`<details><summary>${q}</summary><p>${v}</p></details>`).join('')}</section>`;
  $('#hs').onsubmit=e=>{e.preventDefault();go('search',Object.fromEntries(new FormData(e.target)))};
}
function go(path,q={}){const s=new URLSearchParams(Object.entries(q).filter(([,v])=>v!==''&&v!=null)).toString();location.hash='#/'+path+(s?'?'+s:'')}

/* ---------- Хайлт ---------- */
let map;
function filterList(q){
  const t=(q.get('q')||'').trim().toLowerCase(), max=+q.get('max')*1e6||Infinity, min=+q.get('min')*1e6||0;
  let l=Store.all().filter(x=>(!q.get('mode')||x.deal===q.get('mode'))&&(!q.get('cat')||x.cat===q.get('cat'))&&(!q.get('district')||x.district===q.get('district'))
    &&x.price>=min&&x.price<=max&&(!q.get('rooms')||x.rooms>=+q.get('rooms'))&&(!t||`${x.title} ${x.address} ${x.district}`.toLowerCase().includes(t)));
  const s=q.get('sort'); if(s==='low')l.sort((a,b)=>a.price-b.price); if(s==='high')l.sort((a,b)=>b.price-a.price); if(s==='area')l.sort((a,b)=>b.area-a.area);
  return l;
}
function search(q){
  const mode=q.get('mode')||'';
  app.innerHTML=`<section class="wrap page">
    <div class="head"><h1>${mode==='rent'?'Түрээсийн зарууд':mode==='sale'?'Худалдах зарууд':'Бүх зар'}</h1>
      <div class="views"><button type="button" id="vl" class="on" aria-pressed="true">Жагсаалт</button><button type="button" id="vm" aria-pressed="false">Газрын зураг</button></div></div>
    <div class="pills"><a href="#/search" data-cat="" class="${!q.get('cat')?'on':''}">Бүгд</a>${CATS.map(c=>`<a href="#/search" data-cat="${c.id}" class="${q.get('cat')===c.id?'on':''}">${c.name}</a>`).join('')}</div>
    <button type="button" class="btn line ftoggle" aria-expanded="false">Шүүлтүүр</button>
    <form class="filters" id="f">
      <input type="hidden" name="cat" value="${esc(q.get('cat')||'')}">
      <label>Хайх үг<input name="q" value="${esc(q.get('q')||'')}" placeholder="Зайсан, гараж…"></label>
      <label>Төрөл<select name="mode">${opts([['sale','Худалдах'],['rent','Түрээс']],mode,'Бүгд')}</select></label>
      <label>Дүүрэг<select name="district">${disOpts(q.get('district'),'Бүгд')}</select></label>
      <label>Доод үнэ (сая ₮)<input name="min" type="number" min="0" step="any" inputmode="decimal" value="${esc(q.get('min')||'')}"></label>
      <label>Дээд үнэ (сая ₮)<input name="max" type="number" min="0" step="any" inputmode="decimal" value="${esc(q.get('max')||'')}"></label>
      <label>Өрөө<select name="rooms">${opts([['1','1+'],['2','2+'],['3','3+'],['4','4+']],q.get('rooms'),'Хамаагүй')}</select></label>
      <label>Эрэмбэ<select name="sort">${opts([['low','Үнэ өсөхөөр'],['high','Үнэ буурахаар'],['area','Талбай ихээс']],q.get('sort'),'Шинэ нь эхэнд')}</select></label>
      <button class="btn solid">Шүүх</button><a class="clear" href="#/search">Цэвэрлэх</a>
    </form>
    <p class="found" role="status"></p><div id="res"></div><div id="map" hidden></div>
  </section>`;
  const list=filterList(q);
  $('.found').textContent=`${list.length} зар олдлоо`;
  $('#res').innerHTML=list.length?grid(list):`<div class="empty"><h3>Тохирох зар алга</h3><p>Шүүлтүүрээ өөрчлөөд дахин үзээрэй.</p><a class="btn line" href="#/search">Шүүлтүүр цэвэрлэх</a></div>`;
  const f=$('#f');
  const apply=()=>go('search',Object.fromEntries(new FormData(f)));
  f.onsubmit=e=>{e.preventDefault();apply()};
  $$('select',f).forEach(s=>s.onchange=apply);
  $$('[data-cat]').forEach(a=>a.onclick=e=>{e.preventDefault();f.cat.value=a.dataset.cat;apply()});
  $('.ftoggle').onclick=e=>e.currentTarget.setAttribute('aria-expanded',f.classList.toggle('open'));
  const view=m=>{ $('#res').hidden=m; $('#map').hidden=!m; [['#vl',!m],['#vm',m]].forEach(([s,on])=>{$(s).classList.toggle('on',on);$(s).setAttribute('aria-pressed',on)});
    if(m&&!map&&window.L){ map=L.map($('#map')).setView([47.908,106.9],12);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(map);
      const n={}; list.forEach(x=>{const c=DISTRICTS[x.district];if(!c)return;const k=n[x.district]=(n[x.district]||0)+1;
        const p=[c[0]+Math.sin(k*2.4)*.011*Math.sqrt(k-1),c[1]+Math.cos(k*2.4)*.018*Math.sqrt(k-1)];
        L.marker(p,{icon:L.divIcon({className:'pin',html:`<span>${money(x.price)}</span>`,iconSize:null})}).addTo(map).bindPopup(`<a href="#/item/${esc(x.id)}"><b>${esc(x.title)}</b></a><br>${esc(x.district)} (ойролцоо байршил)`)});
    } if(m&&map)setTimeout(()=>map.invalidateSize(),50) };
  $('#vl').onclick=()=>view(false); $('#vm').onclick=()=>view(true);
}

/* ---------- Дэлгэрэнгүй ---------- */
function item(id){
  const x=Store.find(id); if(!x) return missing();
  const photos=(x.photos||[]).filter(safePhoto);
  const shots=photos.length?photos.map(p=>`<img src="${p}" alt="">`):x.sample?[picture(x),...(MORE[x.id]||[]).map(n=>layer(Art.room(seedOf(x)),n))]:[Art.scene(x.cat,seedOf(x))];
  const similar=Store.all().filter(y=>y.id!==x.id&&y.deal===x.deal).sort((a,b)=>(b.cat===x.cat)-(a.cat===x.cat)).slice(0,4);
  app.innerHTML=`<section class="wrap page">
    <a class="back" href="#/search?mode=${x.deal}">← Жагсаалт руу</a>
    <div class="gwrap"><div class="gallery n${Math.min(shots.length,3)}">${shots.map((s,i)=>`<div class="ph g${i}">${s}</div>`).join('')}</div>${shots.length>1?`<span class="gcount" aria-hidden="true">1 / ${shots.length}</span>`:''}</div>
    <div class="detail">
      <div>
        ${chip(x)}
        <h1>${esc(x.title)}</h1><p class="loc">${esc(x.district)} · ${esc(x.address)}</p>
        <dl class="specs"><div><dt>Төрөл</dt><dd>${cat(x.cat).name}</dd></div><div><dt>Талбай</dt><dd>${num(x.area)} м²</dd></div>${x.rooms?`<div><dt>Өрөө</dt><dd>${x.rooms}</dd></div>`:''}<div><dt>Нэг м²</dt><dd>${money(x.price/x.area)}</dd></div></dl>
        <h2>Тайлбар</h2><p class="desc">${esc(x.desc)}</p>
        ${x.features?.length?`<h2>Онцлог</h2><ul class="feats">${x.features.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}
      </div>
      <aside class="side">
        <div class="box"><strong class="big">${price(x)}</strong>
          <button type="button" class="btn accent full" id="contact">Эзэнтэй холбогдох</button><p class="note" id="cinfo" hidden></p>
          <div class="row">${heart(x.id,'<span>Хадгалах</span>')}<button type="button" class="btn line" id="share">Хуваалцах</button></div>${x.cloud&&x.status==='approved'?'<button type="button" class="link" id="report">Зар буруу байна уу? Мэдэгдэх</button>':''}</div>
        ${x.deal==='sale'?`<form class="box calc" id="calc"><h3>Зээлийн тооцоолуур</h3>
          <label>Урьдчилгаа (%)<input name="down" type="number" min="0" max="100" value="30" inputmode="numeric"></label>
          <label>Жилийн хүү (%)<input name="rate" type="number" min="0" max="100" step="any" value="12" inputmode="decimal"></label>
          <label>Хугацаа (жил)<input name="years" type="number" min="1" max="40" value="15" inputmode="numeric"></label>
          <output></output><p class="note">Ойролцоо тооцоо. Хүү, нөхцөлөө банкнаасаа лавлана уу.</p></form>`:''}
      </aside>
    </div>
    <h2>Төстэй зарууд</h2>${grid(similar)}
    <div class="sticky"><strong>${price(x)}</strong><button type="button" class="btn accent" id="contact2">Холбогдох</button></div>
  </section>`;
  const g=$('.gallery'),gc=$('.gcount'); if(gc)g.onscroll=()=>gc.textContent=`${Math.min(shots.length,Math.round(g.scrollLeft/g.firstElementChild.offsetWidth)+1)} / ${shots.length}`;
  $('#contact2').onclick=()=>{$('#contact').click();$('.side').scrollIntoView({behavior:'smooth',block:'center'})};
  if($('#report'))$('#report').onclick=()=>report(x);
  $('#contact').onclick=()=>{const p=$('#cinfo');p.hidden=false;p.textContent=x.sample?'Энэ бол жишээ зар тул утасны дугаар байхгүй.':`${x.name} · ${x.phone}`;
    if(!x.sample&&/^[\d+\s-]{8,}$/.test(x.phone)){const a=document.createElement('a');a.href='tel:'+x.phone.replace(/[\s-]/g,'');a.className='btn line full';a.textContent='Залгах';p.append(document.createElement('br'),a)}};
  $('#share').onclick=async()=>{try{ if(navigator.share) await navigator.share({title:x.title,url:location.href}); else {await navigator.clipboard.writeText(location.href);toast('Холбоос хуулагдлаа')} }catch(e){ if(e.name!=='AbortError') toast('Хаягийн мөрөөс холбоосоо хуулна уу') }};
  const c=$('#calc'); if(c){const run=()=>{const d=Math.min(100,Math.max(0,+c.down.value||0)),r=Math.max(0,+c.rate.value||0)/1200,n=Math.max(1,+c.years.value||1)*12,P=x.price*(1-d/100);
      const m=r?P*r/(1-Math.pow(1+r,-n)):P/n; $('output',c).innerHTML=`Сард <b>${num(m)} ₮</b><br><small>Зээлийн дүн ${money(P)}</small>`};
    c.oninput=run;c.onsubmit=e=>e.preventDefault();run()}
}

/* ---------- Зар нэмэх ---------- */
function add(q){
  if(!Cloud.user) return auth(q, 'Зар нийтлэхийн тулд эхлээд нэвтэрнэ үү.');
  const d={deal:q.get('deal')==='rent'?'rent':'sale',cat:'',district:'',address:'',area:'',rooms:'',price:'',title:'',desc:'',name:'',phone:'',photos:[]};
  let step=0; const titles=['Юу хийх вэ','Үл хөдлөх','Үнэ, зураг','Холбоо барих'];
  const views=[
    ()=>`<fieldset><legend>Та юу хийх гэж байна?</legend><div class="choice">${[['sale','Зарах'],['rent','Түрээслүүлэх']].map(([v,l])=>`<label><input type="radio" name="deal" value="${v}"${d.deal===v?' checked':''}><span>${l}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Төрөл</legend><div class="choice wrapc">${CATS.map(c=>`<label><input type="radio" name="cat" value="${c.id}" required${d.cat===c.id?' checked':''}><span>${c.name}</span></label>`).join('')}</div></fieldset>`,
    ()=>`<label>Гарчиг<input name="title" required maxlength="70" value="${esc(d.title)}" placeholder="Жишээ: Төвд 2 өрөө байр"></label>
      <label>Дүүрэг<select name="district" required>${disOpts(d.district,'Сонгох')}</select></label>
      <label>Хаяг, хороолол<input name="address" required maxlength="80" value="${esc(d.address)}"></label>
      <div class="two"><label>Талбай (м²)<input name="area" type="number" min="1" step="any" required inputmode="decimal" value="${esc(d.area)}"></label><label>Өрөө (байхгүй бол хоосон)<input name="rooms" type="number" min="0" max="50" inputmode="numeric" value="${esc(d.rooms)}"></label></div>
      <label>Тайлбар<textarea name="desc" rows="4" required maxlength="800">${esc(d.desc)}</textarea></label>`,
    ()=>`<label>${d.deal==='rent'?'Сарын түрээс (₮)':'Зарах үнэ (₮)'}<input name="price" type="number" min="1000" required inputmode="numeric" value="${esc(d.price)}"></label><p class="note" id="pv"></p>
      <label>Зураг (6 хүртэл)<input type="file" id="files" accept="image/*" multiple></label><div class="thumbs" id="thumbs"></div>`,
    ()=>`<label>Нэр<input name="name" required maxlength="40" autocomplete="name" value="${esc(d.name)}"></label>
      <label>Утас<input name="phone" type="tel" required pattern="[0-9+ \\-]{8,16}" autocomplete="tel" value="${esc(d.phone)}" title="8-аас доошгүй оронтой дугаар"></label>
      <p class="note">Админ шалгасны дараа зар нийтлэгдэнэ. Таны нэр, утас зар дээр бүх хүнд харагдана.</p>`
  ];
  const collect=f=>{for(const [k,v] of new FormData(f)) if(k in d) d[k]=v};
  function thumbs(){const t=$('#thumbs');if(!t)return;t.innerHTML=d.photos.map((p,i)=>`<button type="button" data-i="${i}" aria-label="Зураг хасах"><img src="${p}" alt=""><i>×</i></button>`).join('');
    $$('button',t).forEach(b=>b.onclick=()=>{d.photos.splice(+b.dataset.i,1);thumbs()})}
  const shrink=file=>new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const k=Math.min(1,1000/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.72))};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u});
  function render(){
    app.innerHTML=`<section class="wrap page narrow"><h1>Зар нэмэх</h1>
      <ol class="steps">${titles.map((t,i)=>`<li class="${i===step?'on':i<step?'done':''}"><span>${i+1}</span>${t}</li>`).join('')}</ol>
      <form id="af">${views[step]()}<div class="row end actions">${step?'<button type="button" class="btn line" id="prev">Буцах</button>':''}<button class="btn solid">${step===3?'Зар нийтлэх':'Үргэлжлүүлэх'}</button></div></form></section>`;
    const f=$('#af');
    if($('#prev')) $('#prev').onclick=()=>{collect(f);step--;render()};
    if(step===2){const p=()=>$('#pv').textContent=+f.price.value>0?money(+f.price.value):'';f.price.oninput=p;p();thumbs();
      $('#files').onchange=async e=>{for(const file of e.target.files){if(d.photos.length>=6){toast('6 хүртэл зураг');break}try{d.photos.push(await shrink(file))}catch{toast('Зургийг уншиж чадсангүй')}}e.target.value='';thumbs()}}
    f.onsubmit=e=>{e.preventDefault();collect(f);
      if(step===1&&['title','address','desc'].some(k=>!d[k].trim())) return toast('Хоосон талбараа бөглөнө үү');
      if(step<3){step++;render();scrollTo(0,0);return}
      if(!d.name.trim()) return toast('Нэрээ оруулна уу');
      const btn=f.querySelector('.solid'); btn.disabled=true; btn.textContent='Илгээж байна…';
      (async()=>{try{
        const photos=[]; for(const p of d.photos) photos.push(await Cloud.upload(p));
        const row={deal:d.deal,cat:d.cat,title:d.title.trim(),district:d.district,address:d.address.trim(),area:+d.area,rooms:+d.rooms||0,price:Math.round(+d.price),desc:d.desc.trim(),name:d.name.trim(),phone:d.phone.trim(),photos};
        const {error}=await Cloud.sb.from('listings').insert(row); if(error)throw error;
        await Cloud.load(); toast('Илгээлээ. Шалгасны дараа нийтлэгдэнэ.'); location.hash='#/mine';
      }catch(e){ btn.disabled=false; btn.textContent='Зар нийтлэх'; toast(String(e.message).includes('listing_limit')?'Зарын тооны хязгаарт хүрлээ':'Илгээж чадсангүй. Дахин оролдоно уу.') }})()};
  }
  render();
}

/* ---------- Хадгалсан / Миний зар ---------- */
const empty=(h,p,href,l)=>`<div class="empty"><h3>${h}</h3><p>${p}</p><a class="btn solid" href="${href}">${l}</a></div>`;
function saved(){const l=Store.all().filter(x=>Store.isSaved(x.id));
  app.innerHTML=`<section class="wrap page"><h1>Хадгалсан зарууд</h1>${l.length?grid(l):empty('Одоогоор хоосон','Зар дээрх зүрхийг дарж хадгална.','#/search','Зар хайх')}</section>`}
function mine(){
  if(!Cloud.user) return auth(new URLSearchParams(), 'Өөрийн заруудаа харахын тулд нэвтэрнэ үү.');
  const l=Cloud.mine();
  app.innerHTML=`<section class="wrap page"><div class="head"><h1>Миний зар</h1><a class="btn solid" href="#/add">+ Зар нэмэх</a></div>
    <p class="note acct">${esc(Cloud.user.email)} · <button type="button" class="link" id="out">Гарах</button>${Cloud.admin?' · <a class="link" href="#/admin">Админ</a>':''}</p>
    ${l.length?`<div class="grid">${l.map(x=>`<div>${card(x)}<div class="row mt">${x.status==='approved'?`<button type="button" class="btn accent" data-vip="${esc(x.id)}">${x.vip?'Сунгах':'Онцлох'}</button>`:''}<button type="button" class="btn line" data-del="${esc(x.id)}">Устгах</button></div>${x.vip?`<p class="note">Онцлох хугацаа: ${new Date(x.vip_until).toLocaleDateString('mn-MN')} хүртэл</p>`:''}</div>`).join('')}</div>`:empty('Та зар нэмээгүй байна','Зарах эсвэл түрээслүүлэх зүйлээ нэмээрэй.','#/add','Зар нэмэх')}</section>`;
  $('#out').onclick=async()=>{await Cloud.sb.auth.signOut();await Cloud.load();location.hash='#/'};
  $$('[data-vip]').forEach(b=>b.onclick=()=>payModal(Store.find(b.dataset.vip)));
  $$('[data-del]').forEach(b=>b.onclick=async()=>{ if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Дахин дарж устгана';return}
    b.disabled=true; try{await Cloud.remove(Store.find(b.dataset.del));toast('Устгалаа')}catch{toast('Устгаж чадсангүй')} badge();mine()})}

/* ---------- Нэвтрэх ---------- */
function auth(q, why){
  if(!Cloud.sb){app.innerHTML=`<section class="wrap page">${empty('Холболт алга','Түр хүлээгээд дахин оролдоно уу.','#/','Нүүр рүү')}</section>`;return}
  let signup=false;
  const render=()=>{
    app.innerHTML=`<section class="wrap page auth"><h1>${signup?'Бүртгүүлэх':'Нэвтрэх'}</h1>${why?`<p class="note">${why}</p>`:''}
      <form id="lf" class="box"><label>Имэйл<input name="email" type="email" required autocomplete="email"></label>
      <label>Нууц үг<input name="pass" type="password" required minlength="8" autocomplete="${signup?'new-password':'current-password'}">${signup?'<span>8-аас доошгүй тэмдэгт</span>':''}</label>
      <p class="err" role="alert" id="le"></p><button class="btn solid full">${signup?'Бүртгүүлэх':'Нэвтрэх'}</button>
      <button type="button" class="link" id="sw">${signup?'Бүртгэлтэй юу? Нэвтрэх':'Шинэ хэрэглэгч үү? Бүртгүүлэх'}</button>
      ${signup?'':'<button type="button" class="link" id="fp">Нууц үгээ мартсан</button>'}</form></section>`;
    const f=$('#lf'), err=t=>$('#le').textContent=t, back=location.origin+location.pathname;
    $('#sw').onclick=()=>{signup=!signup;render()};
    if($('#fp'))$('#fp').onclick=async()=>{ if(!f.email.value||!f.email.checkValidity())return err('Эхлээд имэйлээ бичнэ үү.');
      const {error}=await Cloud.sb.auth.resetPasswordForEmail(f.email.value,{redirectTo:back}); err(error?'Илгээж чадсангүй. Хэсэг хүлээгээд оролдоно уу.':'Сэргээх холбоосыг имэйл рүү илгээлээ.')};
    f.onsubmit=async e=>{e.preventDefault(); const b=f.querySelector('.solid'); b.disabled=true; err('');
      const cred={email:f.email.value,password:f.pass.value};
      const {data,error}=signup?await Cloud.sb.auth.signUp({...cred,options:{emailRedirectTo:back}}):await Cloud.sb.auth.signInWithPassword(cred);
      b.disabled=false;
      if(error) return err(/confirm/i.test(error.message)?'Имэйлээ эхлээд баталгаажуулна уу.':/rate/i.test(error.message)?'Хэт олон оролдлого. Хэсэг хүлээнэ үү.':signup?'Бүртгэж чадсангүй.':'Имэйл эсвэл нууц үг буруу байна.');
      if(!data.session) return err('Баталгаажуулах холбоосыг имэйл рүү илгээлээ.');
      await Cloud.load(); route()};
  };
  render();
}
function newpass(){
  app.innerHTML=`<section class="wrap page auth"><h1>Шинэ нууц үг</h1><form id="np" class="box"><label>Шинэ нууц үг<input name="pass" type="password" required minlength="8" autocomplete="new-password"></label><p class="err" role="alert" id="le"></p><button class="btn solid full">Хадгалах</button></form></section>`;
  $('#np').onsubmit=async e=>{e.preventDefault();const {error}=await Cloud.sb.auth.updateUser({password:e.target.pass.value});
    if(error)return $('#le').textContent='Хадгалж чадсангүй.'; Cloud.recovery=false; toast('Нууц үг шинэчлэгдлээ'); location.hash='#/mine'};
}

/* ---------- Модал: гомдол, төлбөр ---------- */
const modal=document.getElementById('modal'), body=document.getElementById('mbody');
let poll; const stop=()=>{clearInterval(poll);poll=null};
modal.addEventListener('close',stop);
document.getElementById('mx').onclick=()=>modal.close();
function report(x){
  if(!Cloud.user){toast('Эхлээд нэвтэрнэ үү');location.hash='#/login';return}
  body.innerHTML=`<h2>Зарыг мэдэгдэх</h2><form id="rf"><label>Юу буруу байна вэ?<textarea name="reason" rows="3" required minlength="3" maxlength="300"></textarea></label><button class="btn solid full">Илгээх</button></form>`;
  modal.showModal();
  body.querySelector('#rf').onsubmit=async e=>{e.preventDefault();const {error}=await Cloud.sb.from('reports').insert({listing_id:x.id,reason:e.target.reason.value.trim()});
    modal.close();toast(!error?'Баярлалаа, шалгана':error.code==='23505'?'Та аль хэдийн мэдэгдсэн':'Илгээж чадсангүй')};
}
async function payModal(x){
  body.innerHTML='<h2>Зараа онцлох</h2><p class="note">Уншиж байна…</p>'; modal.showModal();
  const {data:plans,error}=await Cloud.sb.from('plans').select('*').order('amount');
  if(error||!plans.length){body.innerHTML='<h2>Зараа онцлох</h2><p>Багцыг уншиж чадсангүй.</p>';return}
  body.innerHTML=`<h2>Зараа онцлох</h2><p class="note">Онцлох зар жагсаалтын эхэнд, тэмдэгтэй харагдана.</p><div class="plans">${plans.map(p=>`<button type="button" data-plan="${esc(p.id)}"><b>${esc(p.name)}</b><span>${num(p.amount)} ₮</span></button>`).join('')}</div><p class="err" role="alert" id="pe"></p>`;
  body.querySelectorAll('[data-plan]').forEach(b=>b.onclick=async()=>{
    const err=t=>{const e=body.querySelector('#pe');if(e)e.textContent=t};
    body.querySelectorAll('[data-plan]').forEach(n=>n.disabled=true); err('Нэхэмжлэх үүсгэж байна…');
    let r; try{r=await Cloud.pay({action:'create',listing_id:x.id,plan:b.dataset.plan})}catch{r={error:'server'}}
    if(r.error){body.querySelectorAll('[data-plan]').forEach(n=>n.disabled=false); return err({not_configured:'QPay төлбөр хараахан холбогдоогүй байна.',too_many:'Хэт олон оролдлого. Цагийн дараа дахин оролдоно уу.',not_approved:'Зар батлагдсаны дараа онцолно.'}[r.error]||'Нэхэмжлэх үүсгэж чадсангүй.')}
    const qr=/^[A-Za-z0-9+/=]+$/.test(r.qr_image||'')?`<img class="qr" src="data:image/png;base64,${r.qr_image}" alt="QPay QR код">`:'';
    const links=(r.urls||[]).filter(u=>/^[a-z][a-z0-9+.\-]*:/i.test(u.link)&&!/^(javascript|data|vbscript|file):/i.test(u.link));
    body.innerHTML=`<h2>${num(r.amount)} ₮ төлөх</h2>${qr}<p class="note">QR-ыг банкны аппаараа уншуулна, эсвэл утсан дээрээ банкаа сонгоно.</p><div class="banks">${links.map(u=>`<a href="${esc(u.link)}">${esc(u.name)}</a>`).join('')}</div><p class="err" role="status" id="pe"></p><button type="button" class="btn solid full" id="chk">Төлбөр шалгах</button>`;
    let tries=0,busy=false;
    const check=async manual=>{if(busy||!modal.open)return;busy=true;
      try{const c=await Cloud.pay({action:'check',payment_id:r.payment_id});
        if(c.paid){stop();modal.close();await Cloud.load();toast('Төлбөр амжилттай. Зар онцлогдлоо.');route()} else if(manual)err('Төлбөр хараахан ороогүй байна.')}catch{if(manual)err('Шалгаж чадсангүй.')} busy=false};
    body.querySelector('#chk').onclick=()=>check(true);
    stop(); poll=setInterval(()=>{if(++tries>60)return stop();check()},5000);
  });
}

/* ---------- Админ ---------- */
async function admin(){
  if(!Cloud.admin) return missing();
  const wait=Cloud.rows.filter(x=>x.status==='pending');
  app.innerHTML=`<section class="wrap page"><h1>Шалгах зарууд (${wait.length})</h1>${wait.length?wait.map(x=>`<div class="box review"><div class="thumbs">${x.photos.filter(safePhoto).map(p=>`<a href="${p}" target="_blank" rel="noopener"><img src="${p}" alt=""></a>`).join('')}</div><h3>${esc(x.title)}</h3><p class="loc">${esc(x.district)} · ${esc(x.address)} · ${num(x.area)} м²</p><strong>${price(x)}</strong><p class="desc">${esc(x.desc)}</p><p>${esc(x.name)} · ${esc(x.phone)}</p><div class="row"><button type="button" class="btn solid" data-ok="${esc(x.id)}">Батлах</button><button type="button" class="btn line" data-no="${esc(x.id)}">Татгалзах</button></div></div>`).join(''):'<p>Хүлээгдэж буй зар алга.</p>'}<h2>Гомдол</h2><div id="reps"></div></section>`;
  const set=async(id,status)=>{const {error}=await Cloud.sb.from('listings').update({status}).eq('id',id);if(error)return toast('Амжилтгүй');await Cloud.load();admin()};
  $$('[data-ok]').forEach(b=>b.onclick=()=>set(b.dataset.ok,'approved'));
  $$('[data-no]').forEach(b=>b.onclick=()=>set(b.dataset.no,'rejected'));
  const {data}=await Cloud.sb.from('reports').select('*').order('created_at',{ascending:false}).limit(100); const box=$('#reps'); if(!box)return;
  box.innerHTML=data?.length?data.map(r=>`<p class="box"><a class="link" href="#/item/${esc(r.listing_id)}">Зарыг харах</a>${esc(r.reason)}<button type="button" class="btn line" data-off="${esc(r.listing_id)}">Зарыг нуух</button></p>`).join(''):'<p>Гомдол алга.</p>';
  $$('[data-off]').forEach(b=>b.onclick=()=>set(b.dataset.off,'rejected'));
}
function missing(){app.innerHTML=`<section class="wrap page">${empty('Хуудас олдсонгүй','Энэ зар устсан эсвэл холбоос буруу байна.','#/','Нүүр рүү')}</section>`}

/* ---------- Router ---------- */
const io='IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -5% 0px'}):null;
function route(){
  if(map){map.remove();map=null}
  if(modal.open)modal.close();
  const acc=document.getElementById('acc'); acc.textContent=Cloud.user?'Бүртгэл':'Нэвтрэх'; acc.href=Cloud.user?'#/mine':'#/login';
  const [path,qs]=location.hash.replace(/^#\/?/,'').split('?'), q=new URLSearchParams(qs), [a,b]=path.split('/');
  ({'':home,search:()=>search(q),item:()=>item(b),add:()=>add(q),saved,mine,login:()=>Cloud.user?mine():auth(q),newpass,admin}[a]||missing)();
  const key=a===''?'home':a; 
  document.querySelectorAll('[data-nav]').forEach(n=>{const k=n.dataset.nav,on=k===key||(a==='search'&&k===q.get('mode'));n.classList.toggle('on',on);on?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current')});
  if(io) $$('.reveal').forEach((el,i)=>{el.classList.add('wait');el.style.transitionDelay=(i%4)*60+'ms';io.observe(el)});
  badge();
}
app.addEventListener('click',e=>{const h=e.target.closest('[data-save]');if(!h)return;e.preventDefault();
  const on=Store.toggle(h.dataset.save);h.classList.toggle('on',on);h.setAttribute('aria-pressed',on);badge();toast(on?'Хадгаллаа':'Хадгалснаас хаслаа');
  if(location.hash.startsWith('#/saved'))saved()});
addEventListener('hashchange',()=>{route();scrollTo(0,0);app.focus({preventScroll:true})});
app.innerHTML='<section class="wrap page"><p class="note">Уншиж байна…</p></section>';
if(Cloud.sb) Cloud.sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'){Cloud.recovery=true;location.hash='#/newpass'}});
Promise.race([Cloud.load(),new Promise(r=>setTimeout(r,4000))]).then(()=>{
  if(location.search.includes('code=')) history.replaceState(null,'',location.pathname+location.hash);
  if(Cloud.recovery) location.hash='#/newpass'; route()});
})();
