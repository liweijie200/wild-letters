'use strict';
const games=[
 {id:'flight',title:'纸飞机邮差',line:'乘风穿过山谷，收集沿途的信封。',tag:'飞行',badge:'山谷信使',unit:'封',icon:'plane',goal:5},
 {id:'memory',title:'邮票翻翻乐',line:'记住邮票的位置，也可以和朋友对战。',tag:'单人 / 双人',badge:'集邮家',unit:'次',icon:'heart',goal:1},
 {id:'stars',title:'星空一笔画',line:'连起星星，让夜空里的图案亮起来。',tag:'解谜',badge:'追星人',unit:'关',icon:'spark',goal:1},
 {id:'puzzle',title:'风景拼图',line:'交换散落的碎片，拼回一整片山河。',tag:'拼图',badge:'风景修复师',unit:'步',icon:'peak',goal:1},
 {id:'guess',title:'这是哪里',line:'看一角风景，猜这封信从哪里寄来。',tag:'猜图',badge:'旅行侦探',unit:'分',icon:'compass',goal:15},
 {id:'echo',title:'山谷回声',line:'看山峰依次亮起，记住它们的顺序。',tag:'记忆',badge:'听风者',unit:'轮',icon:'star',goal:3}
];
const zones=['Europe/Rome','Atlantic/Reykjavik','Asia/Tokyo','Europe/Oslo','Africa/Windhoek'];
const passportKey='wild-letters:passport:2';
const book=readBook();
let postcardPending=false;
let switchingGame=0,session=null;
const gameSet=Object.create(null);
const assetsReady=new Map();

function readBook(){
 let obj;
 try{obj=JSON.parse(localStorage.getItem(passportKey)||'{}')}catch{}
 const dictionary=a=>a&&typeof a==='object'&&!Array.isArray(a)?a:{};
 return {badges:dictionary(obj?.badges),places:dictionary(obj?.places),records:dictionary(obj?.records),
  days:dictionary(obj?.days),stars:dictionary(obj?.stars),runs:Number.isFinite(obj?.runs)?obj.runs:0};
}
function writeBook(){
 try{localStorage.setItem(passportKey,JSON.stringify(book))}catch{notify('浏览器未开启存储，本次进度仅在当前页面有效。')}
 refreshShelf();
}
function todayID(){
 const d=new Date();
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
function dailyGame(day=todayID()){
 return games[Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%games.length];
}
function startingPlace(){
 return Math.max(0,trips.findIndex(t=>t.id===new URLSearchParams(location.search).get('place')));
}
function showClock(){
 const t=trips[current];
 let now='';
 try{now=new Intl.DateTimeFormat('zh-CN',{hourCycle:'h23',hour:'2-digit',minute:'2-digit',timeZone:zones[current]}).format(new Date())}catch{}
 const el=$('#localTime');el.innerHTML=`${t.name}${now?'　当地 '+now:''} ${icon('arrow')}`;
 el.setAttribute('aria-label','前往'+t.name+'封面'+(now?'，当地时间 '+now:''));
}
function refreshShelf(){
 const day=todayID(),g=dailyGame(day);
 const n=games.filter(g=>book.badges[g.id]).length,m=trips.filter(t=>book.places[t.id]).length;
 $('#passCount').textContent=`游戏勋章 ${n}/6　·　旅行邮戳 ${m}/5`;
 $('#dailyTicket').innerHTML=`<i>${icon(book.days[day]?'tick':'spark')}</i><span><small>${book.days[day]?'今日已完成 · 再玩一次':'每日挑战'}　${day.slice(5).replace('-',' / ')}</small><strong>${g.title}</strong></span>${icon('arrow')}`;
 all('.poster').forEach((b,i)=>{
  const won=!!book.badges[games[i].id];
  b.classList.toggle('earned',won);
  b.querySelector('small').innerHTML=won?icon('tick')+' 已获章':games[i].tag;
 });
}
function visitButton(i){
 const t=trips[i],done=!!book.places[t.id];
 return done?`<button class="inkprint" data-act="passport">${icon('tick')} 已盖章 · 查看护照${icon('passport')}</button>`:
 `<button class="inkprint" data-act="visit" data-index="${i}">${icon('passport')}盖上${t.name}邮戳</button>`;
}
function fieldAction(act,i,b){
 switch(act){
  case 'random':select(current+1+Math.floor(Math.random()*(count-1)));showGlobe();break;
  case 'passport':openPassport();break;
  case 'scratch':openScratch();break;
  case 'keepsake':if(fullBook())openKeepsake();break;
  case 'visit':
   book.places[trips[i].id]=todayID();writeBook();
   b.parentElement.innerHTML=visitButton(i);
   notify('护照里多了一枚'+trips[i].name+'邮戳');break;
  case 'puzzle-here':launch('puzzle',{place:i});break;
  case 'game':launch(b.dataset.game);break;
  case 'daily':launch(dailyGame().id,{daily:todayID()});break;
  case 'share-trip':shareURL('?place='+trips[i].id+'#cover');break;
  case 'share-game':if(session)shareURL(session.challenge(),'同题链接已复制，朋友打开就能玩同一局');break;
  case 'album':exportBook(b);break;
  case 'playroom':
   modal.close();$('#play').scrollIntoView();break;
  case 'restart-game':if(session)launch(session.id,session.opts);break;
  default:return false;
 }
 return true;
}
function closeView(){modal.close()}
function showGlobe(){
 const box=globe.getBoundingClientRect();
 if(box.top<70||box.bottom>innerHeight)globe.scrollIntoView({block:'center'});
}
function clearPlayHash(){
 if(location.hash.startsWith('#game-')||['#passport','#daily','#scratch'].includes(location.hash)){
  try{history.replaceState(null,'',location.pathname+location.search+'#'+section)}catch{}
 }
}
async function shareURL(end,msg='已复制链接，可以发给朋友了'){
 const root=location.protocol.startsWith('http')?location.origin+location.pathname:'https://liweijie200.github.io/wild-letters/';
 const url=root+end;
 try{await navigator.clipboard.writeText(url);notify(msg)}
 catch{window.prompt('复制这个链接',url)}
}
function getArt(g){return 'images/play-'+g.id+'.svg'}
function readChallenge(query){
 const params=new URLSearchParams(query),opts={};
 if(!/^\d{1,10}$/.test(params.get('seed')||''))return opts;
 opts.seed=Number(params.get('seed'))>>>0;
 for(const [key,ids] of Object.entries({level:[0,1,2,3,4,5,6,7],place:[0,1,2,3,4],size:[2,3,4,5],pairs:[4,6,8]})){
  if(params.has(key)&&ids.includes(+params.get(key)))opts[key]=+params.get(key);
 }
 for(const name of ['slow','windy','two'])if(params.get(name)==='1')opts[name]=true;
 return opts;
}
function startField(){
 $('#games').innerHTML=games.map((g,i)=>`<button class="poster" data-act="game" data-game="${g.id}">
  <div class="art"><img loading="lazy" decoding="async" width="600" height="344" src="${getArt(g)}" alt=""><small>${g.tag}</small></div>
  <div class="caption"><div><h3>${g.title}</h3><p>${g.line}</p></div><span class="play-circle">${icon('start')}</span></div></button>`).join('');
 refreshShelf();
 setInterval(()=>{if(!document.hidden){showClock();refreshShelf()}},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){showClock();refreshShelf()}});
 const deepLink=()=>{
  const [page,query]=location.hash.split('?');
  const daily=page==='#daily';
  const g=daily?dailyGame():games.find(g=>page==='#game-'+g.id);
  if(g){$('#play').scrollIntoView({behavior:'instant'});launch(g.id,daily?{daily:todayID()}:readChallenge(query))}
  else if(location.hash==='#passport')openPassport();
  else if(location.hash==='#scratch')openScratch();
  else if(modal.open)modal.close();
 };
 addEventListener('hashchange',deepLink);deepLink();
}
function showField(view,html){
 dialogView=view;
 panel.innerHTML=html;modal.className='view-'+view;
 if(!modal.open){enterFrom=document.activeElement;modal.showModal()}
 else $('.exit').focus({preventScroll:true});
 modal.scrollTop=0;
}
function fullBook(){return games.every(g=>book.badges[g.id])&&trips.every(t=>book.places[t.id])}
function openKeepsake(){
 showField('keepsake',`<div class="cover-photo"><img src="images/play-stars.svg" alt="星空下，营地的小帐篷亮着灯"></div>
  <div class="doc letter-copy texture"><small>第六封信　／　只寄给集齐印章的你</small><h2 id="modalTitle">给下一次出发的你</h2>
  <p>展信好，山野探险家。</p>
  <p>今晚收摊时，我在邮局的木桌上捡到一架纸飞机。把它展开，背面印着五枚沾了泥土的邮戳，边角还有一粒细小的沙。</p>
  <p>我把沙倒进窗台上那盆薄荷里，拿铅笔在空白处画了一扇门。门外是一条你走过很多次的路，今天却有一棵树开花了。</p>
  <p>下一封信，想听听你家门口的风景。</p><div class="sign">山野邮局</div>
  <div class="links"><button class="pill ink" data-act="write">写明信片${icon('mail')}</button><button data-act="passport">返回护照${icon('passport')}</button></div></div>`);
}
function openPassport(){
 leaveGame();const won=games.filter(g=>book.badges[g.id]).length,visits=trips.filter(t=>book.places[t.id]).length;
 const subtitle=won===6&&visits===5?'山野探险家':won>=4?'远行邮差':won>=1||visits?'山野旅人':'初来旅人';
 showField('passport',`<div class="doc booklet texture">
  <div class="passport-head">${icon('passport')}<h2 id="modalTitle">旅行护照</h2><span>${subtitle}</span></div>
  <p class="intro-book">完成 ${book.runs} 局　·　每日挑战 ${Object.keys(book.days).length} 天　·　${fullBook()?'印章已集齐':'集齐 11 枚章，解锁第六封信'}</p>
  ${fullBook()?`<button class="secret-letter" data-act="keepsake">${icon('mail')}第六封信 · 给下一次出发的你${icon('arrow')}</button>`:''}
  <div class="book-div"><h3>游戏勋章</h3><b>${won} / 6</b></div>
  <div class="badge-grid">${games.map((g,i)=>`<button data-act="game" data-game="${g.id}" class="badge tint-${i} ${book.badges[g.id]?'has-ink':''}" aria-label="玩${g.title}">
   <i>${icon(g.icon)}</i><strong>${g.badge}</strong><span>${book.badges[g.id]?g.title+' · 已获得':g.title}</span>
  </button>`).join('')}</div>
  <div class="book-div"><h3>旅行邮戳</h3><b>${visits} / 5</b></div>
  <div class="visa-grid">${trips.map((t,i)=>`<button data-act="read" data-index="${i}" class="visa ${book.places[t.id]?'has-ink':''}">${pic(t.id,'',160)}<span>${t.name}</span>${book.places[t.id]?icon('tick'):''}</button>`).join('')}</div>
  <p class="fine">点照片读信，在信末盖章。进度只保存在此浏览器。</p>
  <div class="links"><button class="pill ink" data-act="album">保存纪念卡${icon('download')}</button><button data-act="playroom">去游乐室${icon('pad')}</button></div></div>`);
}
async function exportBook(btn){
 if(postcardPending)return;
 postcardPending=true;btn.disabled=true;
 try{
  const cuts=await Promise.all(trips.map(async t=>{const a=new Image();a.src=img(t.id+'-thumb');await a.decode();return a}));
  await document.fonts.ready;
  if(!btn.isConnected)return;
  const c=document.createElement('canvas');c.width=1440;c.height=1680;
  const p=c.getContext('2d');
  function text(value,x,y,font,color){p.font=font;p.fillStyle=color;p.fillText(value,x,y)}
  function circle(x,y,r){p.beginPath();p.arc(x,y,r,0,2*Math.PI);p.stroke()}
  p.fillStyle='#123c3b';p.fillRect(0,0,c.width,c.height);
  p.fillStyle='#fcf7e7';p.fillRect(36,36,1368,1608);
  p.strokeStyle='#ad884c';p.lineWidth=2;p.strokeRect(57,57,1326,1566);
  p.textAlign='center';
  text('山 野 来 信    /    W I L D   L E T T E R S',720,160,'600 29px DM, sans-serif','#8d6232');
  text('旅行护照',720,288,'90px Song,Field,serif','#174841');
  text('My Journey',748,375,'108px Pen','#956635');
  const inks=['#286054','#a3452b','#244f76','#88562f','#744058','#485c19'];
  games.forEach((g,i)=>{
   const stamped=book.badges[g.id];
   const col=stamped?inks[i]:'#797970';
   p.save();p.translate(321+i%3*399,594+Math.floor(i/3)*339);p.rotate([-.1,.04,-.06,.06,-.08,.09][i]);
   p.globalAlpha=stamped?1:.5;p.strokeStyle=col;p.lineWidth=4;
   circle(0,0,136);p.lineWidth=1.8;circle(0,0,127);p.setLineDash([2,10]);p.lineWidth=5;circle(0,0,113);p.setLineDash([]);
   text('✦  0'+(i+1)+'  ✦',0,-59,'600 24px DM',col);
   text(g.badge,0,12,'34px Song,Field,serif',col);
   text(stamped||'尚未获得',0,67,'500 23px DM,sans-serif',col);
   p.restore();
  });
  trips.forEach((t,i)=>{
   const x=240+240*i;
   p.save();p.translate(x,1278);p.rotate([-.08,.04,-.02,.06,-.08][i]);
   p.fillStyle='#fff';p.fillRect(-100,-108,200,226);
   p.globalAlpha=book.places[t.id]?1:.24;p.drawImage(cuts[i],-87,-95,174,174);p.globalAlpha=1;
   text(t.name,0,108,'24px Song,serif','#1e423e');
   if(book.places[t.id]){p.strokeStyle=p.fillStyle='#b64f30';p.lineWidth=4;circle(72,78,38);circle(72,78,33);text('✓',72,90,'900 38px sans-serif','#b64f30')}
   p.restore();
  });
  text(`勋章 ${games.filter(g=>book.badges[g.id]).length}/6      邮戳 ${trips.filter(t=>book.places[t.id]).length}/5      ${todayID()}`,720,1516,'32px DM, sans-serif','#204640');
  const a=document.createElement('a');a.download='山野来信-旅行护照.png';a.href=c.toDataURL();modal.append(a);a.click();a.remove();
  notify('纪念卡已生成，请查看下载');
 }catch{notify('保存失败，请在网站上重试')}
 finally{postcardPending=false;btn.disabled=false}
}
function leaveGame(){
 switchingGame++;if(session){session.cleanup();session=null}
}
async function openScratch(){
 leaveGame();const key=switchingGame;
 showField('scratch','<div class="doc loading"><h2 id="modalTitle">今日旅行卡</h2><p>正在投递…</p></div>');
 try{
  await loadAsset('scratch.js');
  if(key===switchingGame&&modal.open)drawLetter(todayID());
 }catch{
  if(key===switchingGame&&modal.open)panel.innerHTML='<div class="doc loading"><h2 id="modalTitle">旅行卡还在路上</h2><button class="pill ink" data-act="scratch">重新加载</button></div>';
 }
}
function loadAsset(path){
 if(!assetsReady.has(path))assetsReady.set(path,new Promise((resolve,reject)=>{
  const css=path.endsWith('.css');
  const el=document.createElement(css?'link':'script');
  if(css){el.rel='stylesheet';el.href=path+'?v=2'}else{el.src=path+'?v=2';el.async=false}
  el.onload=resolve;el.onerror=()=>{el.remove();reject(new Error(path))};document.head.append(el);
 }).catch(e=>{assetsReady.delete(path);throw e}));
 return assetsReady.get(path);
}
async function launch(id,opts={}){
 const game=games.find(g=>g.id===id);if(!game)return;
 leaveGame();const key=switchingGame;
 showField('game',`<div class="doc loading"><h2 id="modalTitle">${game.title}</h2><p>正在准备游戏…</p></div>`);
 try{
  await Promise.all(['arcade.css','arcade.js',...(id==='flight'?['airmail.js']:[])].map(loadAsset));
  if(key!==switchingGame||!modal.open)return;
  const seed=opts.daily?Number(opts.daily.replaceAll('-','')):opts.seed??Math.floor(Math.random()*0xffffffff);
  session=createGame(game,opts,seed);
  gameSet[id](session);
 }catch(err){
  if(!modal.open||key!==switchingGame)return;
  console.warn(err);
  leaveGame();
  panel.innerHTML=`<div class="doc loading"><h2 id="modalTitle">${game.title}</h2><p>游戏加载失败，请检查网络。</p><button class="pill ink" id="retryGame">重新加载</button></div>`;
  $('#retryGame').onclick=()=>launch(id,opts);
 }
}
