'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const img=id=>`images/${id}.webp`;
const pic=(id,alt='',size=700)=>`<img width="${size}" height="${size}" alt="${alt}" src="${img(size===160?id+"-thumb":id)}" decoding="async" loading="lazy">`;
const rm=matchMedia('(prefers-reduced-motion: reduce)');
const count=trips.length, cyclic=i=>(i+count)%count;
const modal=$('#modal'),panel=$('#panel'),storeKey='wild-letters:v1';
const coord=t=>t.coords.slice().reverse().map((a,i)=>Math.abs(a).toFixed(2)+'° '+(i?(a<0?'W':'E'):(a<0?'S':'N'))).join('　');
let current=0,letter=0,dialogIndex=0,dialogView='',saved=new Set(),timer,enterFrom='';
try{saved=new Set(JSON.parse(localStorage.getItem(storeKey)||'[]').filter(id=>trips.some(t=>t.id===id)))}catch{}
function notify(msg){
 const el=$('#toast');
 (modal.open?modal:document.body).append(el);el.textContent=msg;el.classList.add('show');
 clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2600);
}
function refreshLikes(){
 const num=$('.shelf b');num.textContent=saved.size;num.hidden=!saved.size;
 $('.shelf').setAttribute('aria-label',`我的收藏，${saved.size} 条路线`);
 all('.love').forEach(b=>{
  const t=trips[Number(b.dataset.index??current)],on=saved.has(t.id);
  b.setAttribute('aria-pressed',on);b.title=(on?'取消收藏':'收藏')+t.name;
  b.setAttribute('aria-label',b.title);
 });
}
function like(i){
 const id=trips[i].id,add=!saved.has(id);
 if(add)saved.add(id);else saved.delete(id);
 let msg=add?'已收藏'+trips[i].name+'路线':'已取消收藏';
 try{localStorage.setItem(storeKey,JSON.stringify([...saved]))}catch{msg+='，仅本次浏览有效'}
 refreshLikes();if(modal.open&&dialogView==='favorites')openView('favorites');
 notify(msg);
}
function postmark(t){
 return `<svg aria-hidden="true" class="mark" viewBox="0 0 160 106">
 <defs><path id="postal" d="M17 53a36 36 0 1 1 72 0"/><path id="region" d="M12 53a41 41 0 1 0 82 0"/></defs>
 <circle cx="53" cy="53" r="49"/><circle cx="53" cy="53" r="46"/><circle cx="53" cy="53" r="30"/>
 <text><textPath href="#postal" startOffset="50%" text-anchor="middle">WILD LETTERS</textPath></text>
 <text><textPath href="#region" startOffset="50%" text-anchor="middle">✧　${t.stamp}　✧</textPath></text>
 <use href="#peak" x="30" y="34" width="46" height="36" class="mark-icon"/>
 ${[37,46,55,64].map(y=>`<path d="M96 ${y}q11 -8 27 0t35 0"/>`).join('')}</svg>`;
}
function populate(){
 $('.stamps').innerHTML=trips.map((t,i)=>`<button class="stamp" data-index="${i}" data-act="switch" aria-label="切换到${t.name}" title="${t.name}"><span class="paper">${pic(t.id,'',160)}<small>${t.stamp}</small></span></button>`).join('');
 $('#places').innerHTML=trips.map((t,i)=>`<div class="place"><button class="point" data-act="point" data-index="${i}" aria-label="在地球上定位${t.name}">${pic(t.id,'',160)}<span><strong>${t.name}</strong><small>${t.country}　/　${t.days.length} 天</small></span></button><button class="round" data-act="route" data-index="${i}" aria-label="查看${t.name}路线">${icon('arrow')}</button></div>`).join('');
}
// Keep the current frame visible until the requested cover has decoded.
let frameRequest=0;
async function switchPhoto(t){
 const request=++frameRequest;
 const el=new Image();
 el.alt=t.alt;
 el.style.setProperty('--pos',t.focus+'%');
 el.fetchPriority='high';
 el.src=img(t.id);
 try{
  await el.decode();
 }catch{
  if(request!==frameRequest)return;
  el.src=img(t.id+'-thumb');
  try{await el.decode()}catch{notify('当前图片无法加载，请检查网络');return}
 }
 if(request!==frameRequest)return;
 const previous=all('.landscape');
 el.className='landscape enter';
 el.width=el.naturalWidth;el.height=el.naturalHeight;
 $('.scenery').append(el);
 setTimeout(()=>previous.forEach(n=>n.remove()),rm.matches?0:1100);
}
function select(i,init=false){
 i=cyclic(i);
 if(!init&&current===i){centerGlobe();return}
 current=i;
 const t=trips[i];
 if(!init||i!==0)switchPhoto(t);
 $('#cover').dataset.place=t.id;
 $('#headlines').innerHTML=`<div class="reveal"><div class="eyeline">${icon('pin')}${t.country}<i></i>${t.region}</div><h1 class="heading">${t.name}<span class="script" lang="en">${t.pen}</span></h1><p class="dek">${t.note}</p></div>`;
 $('#number').textContent=String(i+1).padStart(2,'0');$('.meter i').style.transform=`scaleX(${(i+1)/count})`;
 $('.mark')?.remove();
 all('.stamp').forEach((b,n)=>{
  b.setAttribute('aria-pressed',i===n);
  b.title=(i===n?'拆开来信 · ':'切换到')+trips[n].name;
  b.setAttribute('aria-label',b.title);
  if(i===n)b.insertAdjacentHTML('beforeend',postmark(t));
 });
 all('.place').forEach((b,n)=>{b.classList.toggle('selected',i===n);b.firstElementChild.setAttribute('aria-pressed',i===n)});
 $('#coordinates').textContent=coord(t);
 showClock();
 refreshLikes();setLetter(i);centerGlobe(init);retune();
}
let journalVisible=false;
const observer=new IntersectionObserver(([entry])=>{
 journalVisible=entry.isIntersecting;
 if(journalVisible)renderPrints(trips[letter]);
},{rootMargin:'220px 0px'});
observer.observe($('#journal'));
function setLetter(i){
 letter=cyclic(i);const t=trips[letter];
 if(journalVisible)renderPrints(t);
 $('#excerpt').innerHTML=`<div class="reveal"><small>第 ${String(letter+1).padStart(2,'0')} 封　／　寄自${t.name}</small><h3>${t.title}</h3><p>${t.paragraphs[0]}</p></div>`;
}
function renderPrints(t){
 if($('#prints').dataset.place===t.id)return;
 $('#prints').dataset.place=t.id;
 $('#prints').innerHTML=`${pic(t.id)}<figure>${pic(t.photo,t.photoAlt)}<figcaption>${t.pen}</figcaption></figure>`;
}
function menu(show){
 $('#bar').classList.toggle('expanded',show);$('#hamburger').setAttribute('aria-expanded',show);
 $('#hamburger use').setAttribute('href',show?'#close':'#menu');
}
let section='cover';
function onScroll(){
 const y=window.scrollY,mid=y+innerHeight*.42;
 section=mid>=$('#journal').offsetTop?'journal':mid>=$('#atlas').offsetTop?'atlas':mid>=$('#play').offsetTop?'play':'cover';
 $('#bar').classList.toggle('solid',y>60);
 all('#nav a').forEach(a=>{if(a.hash==='#'+section)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);
$('#hamburger').onclick=()=>menu(!$('#bar').classList.contains('expanded'));
document.addEventListener('click',e=>{
 if(!e.target.closest('#hamburger'))menu(false);
 const b=e.target.closest('[data-act]');if(!b)return;
 const act=b.dataset.act;
 const i=Number(b.dataset.index??(section==='journal'?letter:current));
 if(fieldAction(act,i,b))return;
 switch(act){
 case 'prev':select(current-1);break;
 case 'next':select(current+1);break;
 case 'switch':if(i===current)openView('read',i);else select(i);break;
 case 'point':select(i);showGlobe();break;
 case 'recenter':centerGlobe();break;
 case 'prevLetter':setLetter(letter-1);break;
 case 'nextLetter':setLetter(letter+1);break;
 case 'love':like(i);break;
 case 'close':closeView();break;
 case 'save':saveCard();break;
 case 'go':if(modal.open)modal.close();select(i);$('#cover').scrollIntoView();break;
 case 'read':openView(act,Number(b.dataset.index??letter));break;
 default:openView(act,i)
 }
});
document.addEventListener('keydown',e=>{
 if(modal.open||e.ctrlKey||e.altKey||e.metaKey||section==='play')return;
 if(e.key==='Escape')menu(false);
 const dir=({'ArrowLeft':-1,'ArrowRight':1})[e.key];if(!dir)return;
 e.preventDefault();if(section==='journal')setLetter(letter+dir);else select(current+dir);
});
let down;
$('#cover').addEventListener('touchstart',e=>{down=e.touches.length===1?e.touches[0]:null},{passive:true});
$('#cover').addEventListener('touchend',e=>{
 const p=e.changedTouches[0];if(!down)return;
 const dx=p.clientX-down.clientX,dy=p.clientY-down.clientY;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)select(current+(dx<0?1:-1));down=null;
},{passive:true});
const loveBtn=i=>`<button data-act="love" data-index="${i}" class="round love">${icon('heart')}</button>`;
const drafts=trips.map(t=>{
 try{
  const draft=JSON.parse(localStorage.getItem(storeKey+':'+t.id));
  if(typeof draft?.text==='string'&&typeof draft.sender==='string')return {text:draft.text.slice(0,40),sender:draft.sender.slice(0,12),style:[0,1,2].includes(draft.style)?draft.style:0,photo:draft.photo===1?1:0};
 }catch{}
 return {text:t.wish,sender:'山野来信',style:0,photo:0};
});
function openView(view,i=current){
 leaveGame();
 dialogView=view;dialogIndex=i;
 const t=trips[i],id=`data-index="${i}"`;
 const cover=`<div class="cover-photo">${pic(t.id,t.alt)}</div>`;
 let doc='';
 if(view==='route'){
  doc=`${cover}<div class="doc"><div class="route-top"><div><small>${t.country}　/　${t.region}</small><h2 id="modalTitle">${t.name}</h2></div>${loveBtn(i)}</div>
  <div class="info"><span>行程<b>${t.days.length} 天</b></span><span>建议月份<b>${t.season}</b></span><span>旅行方式<b>${t.mode}</b></span></div>
  ${t.days.map(([title,p],n)=>`<section class="day"><small>第 ${n+1} 天</small><div><h3>${title}</h3><p>${p}</p></div></section>`).join('')}
  <p class="fine">这是一条灵感路线。出发前请核实当地天气、开放情况和交通班次。</p>
  <div class="trip-extras"><button data-act="puzzle-here" ${id}>${icon('pad')}拼这张风景</button><button data-act="share-trip" ${id}>${icon('share')}分享此站</button></div>
  <div class="links"><button class="pill ink" data-act="read" ${id}>读旅行手记${icon('book')}</button><button data-act="write" ${id}>写明信片${icon('mail')}</button></div></div>`;
 }else if(view==='read'){
  doc=`<div class="doc letter-copy texture"><div class="letterhead"><span class="script">${t.pen}</span>${pic(t.photo,t.photoAlt,250)}</div>
  <small>寄自${t.country}，${t.name}</small><h2 id="modalTitle">${t.title}</h2>
  <p>${t.salutation}</p>${t.paragraphs.map(p=>`<p>${p}</p>`).join('')}<p>${t.wish}</p><div class="sign">山野来信</div>
  <div class="letter-stamp">${visitButton(i)}</div>
  <div class="links"><button class="pill ink" data-act="write" ${id}>写明信片${icon('mail')}</button><button data-act="route" ${id}>探索路线${icon('arrow')}</button></div></div>`;
 }else if(view==='favorites'){
  doc=`<div class="doc"><h2 id="modalTitle">我的收藏</h2>${saved.size?trips.map((x,k)=>saved.has(x.id)?`<div class="place"><button class="point" data-act="route" data-index="${k}">${pic(x.id,'',160)}<span><strong>${x.name}</strong><small>${x.country}　/　${x.days.length} 天</small></span></button>${loveBtn(k)}</div>`:'').join(''):`<div class="empty">${icon('heart')}<p>看见喜欢的风景，点爱心就能把路线留在这里。</p><button class="pill ink" data-act="go" ${id}>去看风景${icon('arrow')}</button></div>`}</div>`;
 }else if(view==='sources'){
  doc=`<div class="doc sources"><h2 id="modalTitle">影像与致谢</h2><p>本辑收录 5 封原创虚构旅行手记。自然声由浏览器实时合成。</p><h3>摄影 · Unsplash</h3>${trips.map(x=>`<p>${x.name}　${[x.id,x.photo].map(k=>`<a href="https://unsplash.com/photos/${photos[k].slug}" target="_blank" rel="noopener noreferrer">${photos[k].author}</a>`).join(' / ')}</p>`).join('')}
  <p><a href="https://unsplash.com/license" target="_blank" rel="noopener">Unsplash 摄影许可</a>　<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth 海岸线</a></p>
  <h3>字体</h3><p>思源宋体 · Noto Serif SC ／ WindSong ／ DM Sans</p><details><summary>查看字体授权文本</summary><pre></pre></details></div>`;
 }else if(view==='write'){
  doc=`<div class="doc composer"><h2 id="modalTitle">写明信片</h2><div class="edit"><canvas width="1600" height="1100" id="card" aria-label="明信片预览"></canvas>
  <div class="fields"><label>风景<select id="scene" name="scene">${trips.map((x,k)=>`<option value="${k}" ${k===i?'selected':''}>${x.name} · ${x.country}</option>`).join('')}</select></label>
  <div class="post-choice"><div class="choices" aria-label="明信片风格"><button data-design="0">原色</button><button data-design="1">松林</button><button data-design="2">蓝调</button></div><button id="swapPic">${icon('shuffle')}换照片</button></div>
  <label>想说的话<textarea name="message" maxlength="40" id="words" rows="3" placeholder="写一句想寄出的话…" autocomplete="off"></textarea></label>
  <label>署名<input name="author" maxlength="12" id="author" autocomplete="off" placeholder="写下你的名字…"></label>
  <button class="pill ink" data-act="save" disabled>保存图片${icon('download')}</button><p class="fine" id="feedback" role="status">PNG 图片 · 仅保存在本机</p></div></div></div>`;
 }else return;
 panel.innerHTML=doc;modal.className='view-'+view;refreshLikes();
 if(!modal.open){enterFrom=document.activeElement;modal.showModal()}
 else $('.exit').focus({preventScroll:true});
 modal.scrollTop=0;
 if(view==='sources')$('pre').textContent=licenses;
 if(view==='write')compose(i);
}
modal.addEventListener('click',e=>{
 if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}
});
modal.addEventListener('close',()=>{if(!modal.open){leaveGame();panel.innerHTML='';enterFrom?.focus?.({preventScroll:true});clearPlayHash()}});
// Orthographic projection. Cache unit vectors so that dragging only rotates them.
const globe=$('#globe'),ctx=globe.getContext('2d'),deg=Math.PI/180;
function vector(lon,lat){
 const r=Math.cos(lat*deg);return [r*Math.sin(lon*deg),Math.sin(lat*deg),r*Math.cos(lon*deg)];
}
const coast=[];
async function loadCoast(){
 if(coast.length)return;
 try{
  await loadAsset('earth.js');
  if(coast.length)return;
  for(let n=0;n<landPoints.length;n+=2)coast.push(vector(landPoints[n]/10,landPoints[n+1]/10));
  drawEarth();atlasObserver.disconnect();
 }catch{if(section==='atlas')notify('海岸线加载失败，点定位按钮可重试')}
}
const atlasObserver=new IntersectionObserver(([entry])=>{if(entry.isIntersecting)loadCoast()},{rootMargin:'400px'});
atlasObserver.observe($('#atlas'));
let lon=0,lat=0,anim,grab,markers=[];
function drawEarth(){
 const a=Math.sin(lon*deg),b=Math.cos(lon*deg),c=Math.sin(lat*deg),d=Math.cos(lat*deg),R=426;
 const project=([u,v,w])=>[500+R*(u*b-w*a),500-R*(v*d-(u*a+w*b)*c),v*c+(u*a+w*b)*d];
 const ring=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)};
 ctx.clearRect(0,0,1000,1000);
 ring(500,500,R);
 const fill=ctx.createRadialGradient(355,270,20,420,400,595);
 fill.addColorStop(0,'#37625e');fill.addColorStop(1,'#0a2124');ctx.fillStyle=fill;ctx.fill();
 ctx.lineWidth=1.3;ctx.strokeStyle='#d9e8cb66';ctx.stroke();
 ctx.beginPath();
 for(let i=0;i<2;i++){
  for(let j=-180;j<180;j+=20){
   if(i&&Math.abs(j)>=90)continue;
   let start=true;
   for(let k=i?-180:-90;k<=(i?180:90);k+=3){
    const [x,y,z]=project(vector(i?k:j,i?j:k));
    if(z<0){start=true;continue}
    if(start)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    start=false;
   }
  }
 }
 ctx.strokeStyle='#a4ccc429';ctx.stroke();
 ctx.fillStyle='#c2daca';
 for(const v of coast){
  const [x,y,z]=project(v);if(z<0)continue;
  const size=1+z*3.7;ctx.fillRect(x-size/2,y-size/2,size,size);
 }
 ctx.beginPath();
 for(let i=0;i<180;i++){
  const angle=i*2*deg,start=i%5===0?449:455;
  ctx.moveTo(500+start*Math.cos(angle),500+start*Math.sin(angle));
  ctx.lineTo(500+463*Math.cos(angle),500+463*Math.sin(angle));
 }
 ctx.strokeStyle='#c9e6d166';ctx.lineWidth=1.5;ctx.stroke();
 markers=trips.map(t=>project(vector(...t.coords)));
 markers.forEach(([x,y,z],i)=>{
  if(z<0)return;
  const on=i===current;
  ctx.lineWidth=4;ctx.strokeStyle='#0f2c30';
  ctx.fillStyle=on?'#ffd58a':'#fffbee';ring(x,y,on?14:10);ctx.fill();ctx.stroke();
  if(on){
   ctx.strokeStyle='#ffc877';ctx.lineWidth=3;ring(x,y,24);ctx.stroke();
   ctx.font='500 29px DM, sans-serif';ctx.textAlign='center';
   const name=trips[i].pen,w=ctx.measureText(name).width+38;
   const left=Math.min(990-w,Math.max(10,x-w/2)),top=y-95;
   ctx.fillStyle='#0c2529';ctx.beginPath();ctx.roundRect(left,top,w,52,12);ctx.fill();
   ctx.fillStyle='#ffdd90';ctx.fillText(name,left+w/2,top+36);
  }
 });
}
function centerGlobe(instant=false){
 if(section==='atlas'&&!coast.length)loadCoast();
 cancelAnimationFrame(anim);const [x,y]=trips[current].coords,fromX=lon,fromY=lat;
 const diff=((x-fromX)%360+540)%360-180;
 const start=performance.now();
 function tick(now){
  const t=instant||rm.matches?1:Math.min(1,(now-start)/900);
  const f=1-(1-t)**3;
  lon=fromX+f*diff;lat=fromY+f*(y-fromY);drawEarth();
  if(t<1)anim=requestAnimationFrame(tick);
 }
 tick(start);
}
globe.onpointerdown=e=>{
 cancelAnimationFrame(anim);globe.setPointerCapture(e.pointerId);
 grab={x:e.clientX,y:e.clientY,lon,lat,box:globe.getBoundingClientRect()};
};
globe.onpointermove=e=>{
 if(!grab)return;
 const speed=160/grab.box.width;
 lon=grab.lon-(e.clientX-grab.x)*speed;
 lat=Math.max(-86,Math.min(86,grab.lat+(e.clientY-grab.y)*speed));
 cancelAnimationFrame(anim);anim=requestAnimationFrame(drawEarth);
};
globe.onpointerup=e=>{
 if(!grab)return;
 const {x,y,box}=grab;grab=null;
 if(Math.hypot(e.clientX-x,e.clientY-y)<8){
  const k=1000/box.width,idx=markers.findIndex(([u,v,z])=>z>0&&Math.hypot((e.clientX-box.left)*k-u,(e.clientY-box.top)*k-v)<36);
  if(idx>=0)select(idx);
 }
};
globe.onpointercancel=()=>grab=null;
document.fonts.ready.then(drawEarth);

// Filtered noise models wind, distant spray and surf. Playback is opt-in.
let audio,mix,wind,foam,playing=false,offTimer;
const sound=$('#sound');
function retune(){
 if(!audio)return;
 const [lo,hi,strength]=[[340,1850,.13],[690,4100,.32],[220,1250,.09],[440,2620,.2],[540,800,.08]][current];
 wind.frequency.setTargetAtTime(lo,audio.currentTime,.6);
 foam.frequency.setTargetAtTime(hi,audio.currentTime,.7);
 mix.gain.setTargetAtTime(playing?strength:0,audio.currentTime,.35);
}
sound.onclick=async()=>{
 try{
  if(!audio){
   audio=new AudioContext();mix=audio.createGain();mix.gain.value=0;mix.connect(audio.destination);
   const buf=audio.createBuffer(2,audio.sampleRate*9,audio.sampleRate);
   for(let k=0;k<2;k++){
    const channel=buf.getChannelData(k);
    for(let j=0;j<channel.length;j++)channel[j]=Math.random()*2-1;
   }
   const noise=audio.createBufferSource();noise.loop=true;noise.buffer=buf;
   function layer(freq,volume){
    const filter=audio.createBiquadFilter(),amp=audio.createGain();
    filter.type='lowpass';filter.Q.value=-5;filter.frequency.value=450;
    amp.gain.value=volume;noise.connect(filter).connect(amp).connect(mix);
    const wave=audio.createOscillator(),depth=audio.createGain();
    wave.frequency.value=freq;depth.gain.value=volume*.55;
    wave.connect(depth).connect(amp.gain);wave.start();return filter;
   }
   wind=layer(.083,1.7);foam=layer(.123,.32);noise.start();
  }
  clearTimeout(offTimer);playing=!playing;
  if(playing)await audio.resume();else offTimer=setTimeout(()=>audio.suspend(),1500);
  retune();sound.setAttribute('aria-pressed',playing);
  sound.title=playing?'关闭自然声':'开启自然声';sound.setAttribute('aria-label',sound.title);
  notify(playing?'自然声已开启':'自然声已关闭');
 }catch{playing=false;notify('当前浏览器无法播放自然声，请使用新版浏览器')}
};
function compose(i){
 const t=trips[i],draft=drafts[i],canvas=$('#card'),c=canvas.getContext('2d');
 const words=$('#words'),author=$('#author'),save=$('[data-act=save]');
 words.value=draft.text;author.value=draft.sender;
 const scene=$('#scene');
 scene.onchange=()=>{dialogIndex=Number(scene.value);compose(dialogIndex)};
 const photo=new Image();photo.src=img(draft.photo?t.photo:t.id);save.disabled=true;
 const run=++postcardRun;
 const active=()=>canvas.isConnected&&dialogIndex===i&&run===postcardRun;
 const persist=()=>{
  try{localStorage.setItem(storeKey+':'+t.id,JSON.stringify(draft));$('#feedback').textContent='草稿已保存在此浏览器中'}
  catch{$('#feedback').textContent='草稿仅本次有效，记得保存图片'}
 };
 const design=()=>all('[data-design]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.design)===draft.style));
 design();
 all('[data-design]').forEach(b=>b.onclick=()=>{draft.style=Number(b.dataset.design);design();persist();paint()});
 $('#swapPic').onclick=()=>{draft.photo=1-draft.photo;persist();compose(i)};
 c.clearRect(0,0,1600,1100);
 $('#feedback').textContent='正在准备照片…';
 function paint(){
  if(!active()||!photo.naturalWidth)return;
  const [paper,ink,stamp]=[['#fffcf2','#193b38','#a44f37'],['#103b35','#fff7e6','#f5cb83'],['#e6edf6','#2a446b','#28538e']][draft.style];
  c.fillStyle=paper;c.fillRect(0,0,1600,1100);
  const scale=Math.max(1520/photo.width,745/photo.height);
  c.save();c.beginPath();c.rect(40,40,1520,745);c.clip();
  const shift=t.photo==='valley'&&draft.photo?0.71:0.5;
  c.drawImage(photo,800-photo.width*scale/2,40+(745-photo.height*scale)*shift,photo.width*scale,photo.height*scale);
  const shade=c.createLinearGradient(0,460,0,795);shade.addColorStop(0,'#09181f00');shade.addColorStop(1,'#09181fc4');c.fillStyle=shade;c.fillRect(40,460,1520,330);
  c.translate(106,690);c.rotate(-.08);c.fillStyle='#ffe4a0';c.font='116px Pen';c.fillText(t.pen,0,0);c.restore();
  c.fillStyle=ink;c.font='40px Song, serif';
  const rows=[''];
  for(const ch of draft.text.replace(/\s+/g,' ')){
   if(c.measureText(rows.at(-1)+ch).width>1110)rows.push('');
   rows[rows.length-1]+=ch;
  }
  rows.forEach((line,j)=>c.fillText(line,88,rows.length===1?926:896+j*61,1110));
  c.font='31px Song, serif';if(draft.sender.trim())c.fillText('— '+draft.sender,88,1036);
  c.save();c.translate(1394,942);c.rotate(-.19);c.strokeStyle=c.fillStyle=stamp;c.lineWidth=3;c.textAlign='center';
  for(const r of [111,103]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()}
  c.font='bold 18px DM';c.fillText('WILD LETTERS',0,-58);c.font='bold 19px DM';c.fillText(t.stamp,0,68);
  c.beginPath();c.moveTo(-103,-33);c.lineTo(103,-33);c.moveTo(-103,34);c.lineTo(103,34);c.stroke();
  c.font='32px Song';c.fillText(t.name,0,12,178);c.restore();
 }
 words.oninput=author.oninput=()=>{
  draft.text=words.value;draft.sender=author.value;paint();
  persist();
 };
 Promise.all([photo.decode(),document.fonts.load('116px Pen'),document.fonts.load('40px Song')]).then(()=>{
  if(active()){paint();save.disabled=false;$('#feedback').textContent='PNG 图片 · 仅保存在本机'}
 }).catch(()=>{if(active())$('#feedback').textContent='图片加载失败，请重选风景'});
}
function saveCard(){
 const feedback=$('#feedback'),name=trips[dialogIndex].name;
 try{
  // Keep the download within the original user gesture, including when offline.
  const link=document.createElement('a');
  link.href=$('#card').toDataURL('image/png');
  link.download=`山野来信-${name}.png`;
  modal.append(link);link.click();link.remove();
  feedback.textContent='已生成图片，请查看浏览器下载';
 }catch{feedback.textContent='请从正式网址或本地预览服务打开，再保存图片。'}
}
let postcardRun=0;
populate();select(startingPlace(),true);onScroll();startField();
