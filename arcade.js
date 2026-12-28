'use strict';
// Every round owns its handlers and timeouts. A replay always starts with a clean board.
function createGame(game,opts,seed){
 const {id,title,unit,goal,badge}=game, daily=opts.daily;
 const startSeed=seed;
 function challenge(){
  const params=new URLSearchParams({seed:String(startSeed)});
  for(const name of ['level','place','size','pairs','slow','windy','two']){
   if(opts[name]!==undefined)params.set(name,String(+opts[name]));
  }
  return '#game-'+id+'?'+params;
 }
 let recordKey=id,recordUnit=unit,lower=false,done=false,earned=false,dailyWon=false;
 const jobs=new Set(),endings=[],controller=new AbortController();
 function random(){
  seed=(seed+0x6d2b79f5)|0;
  let x=Math.imul(seed^(seed>>>15),1|seed);
  x^=x+Math.imul(x^(x>>>7),61|x);
  return ((x^(x>>>14))>>>0)/4294967296;
 }
 function shuffle(list){
  const array=list.slice();
  for(let i=array.length-1;i>0;i--){
   const k=Math.floor(random()*(i+1));
   [array[i],array[k]]=[array[k],array[i]];
  }
  return array;
 }
 function listen(target,type,fn,config={}){
  target.addEventListener(type,fn,{...config,signal:controller.signal});
 }
 function later(fn,ms){
  const ref=setTimeout(()=>{jobs.delete(ref);if(!done)fn()},ms);
  jobs.add(ref);return ref;
 }
 function cancel(ref){clearTimeout(ref);jobs.delete(ref)}
 function cleanup(){
  if(done)return;
  done=true;controller.abort();jobs.forEach(clearTimeout);jobs.clear();
  endings.forEach(dispose=>dispose());
 }
 const sub=daily?'每日挑战 · '+daily.slice(5).replace('-',' / '):opts.seed!==undefined?'好友同题挑战':'山野游乐室';
 panel.innerHTML=`<div class="playbox texture game-${id}">
 <div class="game-head">
  <span class="game-symbol">${icon(game.icon)}</span>
  <div><small>${sub}</small><h2 id="modalTitle">${title}</h2></div>
  <div class="game-tools">
   <button data-act="share-game" aria-label="复制同题挑战链接" title="复制同题挑战链接">${icon('share')}</button>
   <button data-act="restart-game" aria-label="重新开始" title="重新开始">${icon('redo')}</button>
  </div>
 </div>
 <div class="playing" id="gameBody"></div>
 <div class="game-foot"><span id="target"></span><span id="best"></span></div></div>`;
 const body=$('#gameBody');
 let requirement='';
 function record(key=id,smaller=false,suffix=unit){
  recordKey=key;recordUnit=suffix;lower=smaller;
  const value=book.records[key];
  $('#best').textContent=Number.isFinite(value)?'最佳 '+value+' '+suffix:'最佳 —';
 }
 function target(text){
  requirement=text;
  $('#target').innerHTML=daily&&book.days[daily]?icon('tick')+' 今日挑战已完成':!daily&&book.badges[id]?icon('tick')+' 已获「'+badge+'」':icon('star')+' '+text+' · '+badge;
 }
 function progress(value){
  if(done||value<goal)return;
  let changed=false;
  if(!book.badges[id]){book.badges[id]=todayID();earned=changed=true}
  if(daily&&!book.days[daily]){book.days[daily]=id;dailyWon=changed=true}
  if(changed){target(requirement);writeBook()}
 }
 function finish(value,heading,detail='',extra={}){
  if(done)return;
  progress(value);
  const win=value>=goal,prev=book.records[recordKey];
  const improved=!Number.isFinite(prev)||(lower?value<prev:value>prev);
  if(improved)book.records[recordKey]=value;
  book.runs++;writeBook();cleanup();
  const score=extra.score??value+' '+recordUnit;
  const message=daily&&win?(dailyWon?'今日挑战完成':'今日已达标'):earned?'新勋章入册':win?'挑战成功':'再试一次';
  const ribbon=win?badge:requirement;
  panel.innerHTML=`<div class="game-end texture">
   <div class="end-banner"><img src="${getArt(game)}" alt=""><span>${title}</span></div>
   <div class="final-seal ${win?'won':''}">${icon(win?game.icon:'redo')}<strong>${message}</strong></div>
   <h2 id="modalTitle" tabindex="-1">${heading}</h2>
   <p class="final-score">${score}<span>${improved&&Number.isFinite(prev)?'刷新纪录':'最佳 '+book.records[recordKey]+' '+recordUnit}</span></p>
   <p>${detail}</p>
   <div class="final-badge">${icon(win?'tick':'star')} ${ribbon}${win?' · 已盖章':''}</div>
   <div class="end-buttons"><button class="pill ink" id="again">${icon('redo')}再玩一次</button>
   ${extra.next?'<button class="pill gold" id="nextRound">'+extra.next.label+icon('arrow')+'</button>':''}
   <button class="pill border" data-act="passport">${icon('passport')}查看护照</button></div>
   <div class="end-nav"><button class="back-room" data-act="share-game">${icon('share')}邀请好友玩同一局</button>
   <button class="back-room" data-act="playroom">返回游乐室 ${icon('arrow')}</button></div></div>`;
  $('#again').onclick=()=>launch(id,extra.replay||opts);
  if(extra.next)$('#nextRound').onclick=extra.next.run;
  $('#modalTitle').focus({preventScroll:true});modal.scrollTop=0;
 }
 record();
 return {id,game,opts,daily,random,shuffle,body,listen,later,cancel,record,target,progress,finish,cleanup,challenge,
  get ended(){return done},onEnd(fn){endings.push(fn)}};
}
function gameOptions(key,items,active,aria){
 return `<div role="group" aria-label="${aria}" class="game-options">${items.map(([value,label])=>`<button data-${key}="${value}" aria-pressed="${value===active}">${label}</button>`).join('')}</div>`;
}


gameSet.memory=s=>{
 const pairs=s.daily?6:s.opts.pairs||6;
 const two=!s.daily&&!!s.opts.two;
 const photos=trips.map(t=>[t.id+'-thumb',t.name]).concat(trips.map(t=>[t.photo,t.photoAlt]));
 const deck=s.shuffle(s.shuffle(photos).slice(0,pairs).flatMap(x=>[x,x]));
 let moves=0,active=0,locked=false,first=-1;
 const wins=[0,0],taken=new Set();
 s.target('配齐全部邮票');
 s.record('memory-'+pairs+(two?'-duo':''),true);
 s.body.innerHTML=`<div class="config-line">${s.daily?'<b>6 对邮票 · 单人挑战</b>':
  gameOptions('pairs',[[4,'4 对'],[6,'6 对'],[8,'8 对']],pairs,'邮票对数')+
  gameOptions('players',[[1,'单人'],[2,'双人']],two?2:1,'玩家人数')}</div>
  <p class="guide">${two?'共用一台设备。配对成功继续翻，翻错换人。':'翻开两张相同的邮票，用更少的次数配齐它们。'}</p>
  <div id="memoryLine" class="metrics" role="status"></div>
  <div class="mem-board" style="--rows:${pairs/2}">${deck.map(([key,label],i)=>`<button class="mem-card" data-card="${i}" aria-label="第 ${i+1} 张，未翻开">
    <span class="mem-inner"><span class="mem-back">${icon('peak')}<small>WILD LETTERS</small></span>
    <span class="mem-face"><img alt="" src="${img(key)}"><i>${icon('tick')}</i></span></span></button>`).join('')}</div>`;
 const cards=all('.mem-card');
 function update(){
  const counter=two?wins.map((v,i)=>`<span class="team-${i} ${i===active?'my-turn':''}">${i===active?'轮到 ':''}${i+1}P　${v} 对</span>`).join(''):`<span>已配对 <b>${taken.size/2} / ${pairs}</b></span>`;
  $('#memoryLine').innerHTML=counter+`<span>尝试 <b>${moves}</b> 次</span>`;
 }
 update();
 function flip(i,show){
  cards[i].classList.toggle('face-up',show);
  cards[i].setAttribute('aria-label','第 '+(i+1)+' 张，'+(show?deck[i][1]:'未翻开'));
 }
 function choose(i){
  if(locked||taken.has(i)||i===first)return;
  flip(i,true);
  if(first===-1){first=i;return}
  const a=first;first=-1;locked=true;moves++;
  const match=deck[a]===deck[i];
  if(match){
   wins[active]++;
   [a,i].forEach(k=>{
    taken.add(k);
    cards[k].classList.add('paired','team-'+active);
    cards[k].setAttribute('aria-disabled','true');cards[k].tabIndex=-1;
    cards[k].setAttribute('aria-label',deck[k][1]+'，已配对');
   });
  }
  update();
  s.later(()=>{
   if(!match){
    flip(a,false);flip(i,false);
    if(two)active=1-active;
    update();
   }
   locked=false;
   if(taken.size===deck.length){
    const result=two?(wins[0]===wins[1]?'默契平局！':(wins[0]>wins[1]?'1P':'2P')+' 赢了！'):'一整套邮票集齐了';
    s.finish(moves,result,two?`1P 收集 ${wins[0]} 对，2P 收集 ${wins[1]} 对。`:`用 ${moves} 次翻牌找到了 ${pairs} 对邮票。`,
     pairs<8&&!s.daily?{next:{label:'挑战 '+(pairs+2)+' 对',run:()=>launch('memory',{pairs:pairs+2,two})}}:{});
   }
  },match?(taken.size===deck.length?650:240):920);
 }
 cards.forEach((b,i)=>b.onclick=()=>choose(i));
 all('[data-pairs]').forEach(b=>b.onclick=()=>{if(+b.dataset.pairs!==pairs)launch('memory',{pairs:+b.dataset.pairs,two})});
 all('[data-players]').forEach(b=>b.onclick=()=>{if((+b.dataset.players===2)!==two)launch('memory',{pairs,two:+b.dataset.players===2})});
};

// A trail defines the undirected edges. Hints check the remaining graph, so alternate solutions work.
const starMaps=[
 ['山间小屋',[[26,55],[26,26],[50,7],[74,26],[74,55]],[0,1,2,3,4,0,3,1,4]],
 ['风筝',[[17,56],[33,49],[44,52],[52,39],[29,23],[54,6],[74,20]],[0,1,2,3,4,5,6,3,5]],
 ['山谷的信',[[18,20],[82,20],[82,54],[18,54],[50,36],[50,6]],[3,0,5,1,2,3,4,0,1,4,2]],
 ['双子峰',[[9,53],[29,16],[50,53],[71,8],[91,53],[40,36],[61,29]],[5,1,0,2,5,6,3,4,2,6]],
 ['白帆',[[10,44],[90,44],[75,58],[25,58],[47,7],[47,44],[22,36],[47,36],[76,35]],[5,0,3,2,1,5,7,6,4,8,7,4]],
 ['小狐狸',[[16,10],[38,23],[62,23],[84,10],[80,40],[50,57],[20,40],[50,38]],[6,0,1,2,3,4,5,6,1,7,2,4,7,6]],
 ['风车',[[49,32],[31,9],[49,6],[79,14],[86,32],[67,56],[49,59],[19,50],[12,32]],[0,1,2,0,3,4,0,5,6,0,7,8,0]],
 ['北国雪晶',[[50,32],[50,5],[75,17],[75,47],[50,60],[25,47],[25,17],[50,20],[61,26],[61,39],[50,45],[39,39],[39,26]],[7,1,2,8,0,7,8,9,0,10,9,3,4,10,11,0,12,11,5,6,12,7]]
];
function canTrace(edges,start){
 if(!edges.length)return true;
 const degree=new Map(),seen=new Set([start]);
 for(const [a,b] of edges)for(const i of [a,b])degree.set(i,1+(degree.get(i)||0));
 const odd=[...degree].filter(([,n])=>n%2);
 if(!degree.has(start)||odd.length&&!(odd.length===2&&degree.get(start)%2))return false;
 for(const n of seen)for(const [a,b] of edges){
  if(a===n)seen.add(b);if(b===n)seen.add(a);
 }
 return seen.size===degree.size;
}
gameSet.stars=s=>{
 const firstOpen=starMaps.findIndex((_,i)=>!book.stars[i]);
 const level=s.daily?Math.floor(s.random()*starMaps.length):(s.opts.level??Math.max(0,firstOpen));
 s.opts.level=level;
 const [name,points,trail]=starMaps[level];
 const edges=trail.slice(1).map((b,i)=>[trail[i],b]);
 const path=[],used=[],keyOf=(a,b)=>a<b?a+'-'+b:b+'-'+a;
 const hasEdge=(a,b)=>edges.some(([x,y])=>a===x&&b===y||a===y&&b===x);
 let complete=false,pointer=null,dragFrom=-1;
 s.target('点亮任意星图');
 s.body.innerHTML=`<div class="config-line">
  <label class="level-select">星图 ${s.daily?`${level+1} · ${name}`:`<select id="levels" aria-label="选择星图">${starMaps.map(([title],i)=>`<option value="${i}" ${i===level?'selected':''}>${String(i+1).padStart(2,'0')}　${title}${book.stars[i]?'　✓':''}</option>`).join('')}</select>`}</label>
  <span class="numerals" id="lines"></span></div>
  <p class="guide">点选或划过星星，沿虚线一笔走完。每条线只能走一次。</p>
  <div class="night-sky" id="sky">
   <svg class="trails" viewBox="0 0 100 65" preserveAspectRatio="none" aria-hidden="true">${edges.map(([a,b])=>`<line x1="${points[a][0]}" y1="${points[a][1]}" x2="${points[b][0]}" y2="${points[b][1]}"/>`).join('')}</svg>
   ${points.map(([x,y],i)=>`<button class="star-point" data-point="${i}" aria-label="星星 ${i+1}" style="left:${x}%;top:${y/65*100}%"><span></span></button>`).join('')}
  </div>
  <div class="utility-row">
   <span id="starStatus" role="status"></span>
   <div><button id="undo">${icon('redo')}撤销</button><button id="hint">${icon('bulb')}提示</button><button id="reset">重画</button></div>
  </div>`;
 const sky=$('#sky'),buttons=all('.star-point'),lines=all('.trails line'),status=$('#starStatus');
 const remaining=()=>edges.filter(e=>!used.includes(keyOf(...e)));
 function draw(){
  const last=path.at(-1);
  buttons.forEach((b,i)=>{
   b.classList.remove('hinted');
   b.setAttribute('aria-label','星星 '+(i+1));
   b.classList.toggle('lit',path.includes(i));b.classList.toggle('here',i===last);
   b.setAttribute('aria-pressed',i===last);
  });
  lines.forEach((l,i)=>l.classList.toggle('lit',used.includes(keyOf(...edges[i]))));
  $('#lines').textContent=used.length+' / '+edges.length+' 条';
  $('#undo').disabled=$('#reset').disabled=!path.length||complete;
  $('#hint').disabled=complete;
  status.textContent=!path.length?'选一颗星作为起点':canTrace(remaining(),last)?'继续连向下一颗星':'这条路走不通，试试撤销';
 }
 function connect(i,dragging=false){
  const start=path.at(-1);
  if(complete||i===start||i<0)return;
  if(start!==undefined){
   const key=keyOf(start,i);
   if(!hasEdge(start,i)||used.includes(key)){
    if(!dragging)status.textContent=used.includes(key)?'这条线已经亮了':'请沿虚线连接相邻的星';
    return;
   }
   used.push(key);
  }
  path.push(i);
  complete=used.length===edges.length;
  draw();
  if(complete){
   book.stars[level]=true;sky.classList.add('solved');status.textContent='星图已点亮！';
   s.progress(1);writeBook();
   const total=starMaps.filter((_,k)=>book.stars[k]).length;
   const next=starMaps.findIndex((_,i)=>!book.stars[i]);
   const index=next<0?(level+1)%starMaps.length:next;
   s.later(()=>s.finish(total,'点亮了「'+name+'」','已完成 '+total+' / '+starMaps.length+' 张星图。',{
    score:total+' 张星图',next:{label:next<0?'下一张':'继续解谜',run:()=>launch('stars',{level:index})}
   }),1050);
  }
 }
 function hint(){
  if(complete)return;
  const last=path.at(-1),left=remaining();
  const i=points.findIndex((_,i)=>last===undefined?canTrace(left,i):left.some(e=>e.includes(last)&&e.includes(i)&&last!==i&&canTrace(left.filter(m=>m!==e),i)));
  if(i<0){status.textContent='先撤销到能继续的位置';return}
  buttons[i].classList.add('hinted');status.textContent='试试金色光环里的星';
  buttons[i].setAttribute('aria-label','星星 '+(i+1)+'，建议下一步');
 }
 buttons.forEach((b,i)=>b.onclick=e=>{if(e.detail===0)connect(i)});
 const closest=e=>{
  const r=sky.getBoundingClientRect();
  let best=-1,distance=Math.max(19,Math.min(30,r.width*.062));
  points.forEach(([x,y],i)=>{
   const d=Math.hypot(r.left+r.width*x/100-e.clientX,r.top+r.height*y/65-e.clientY);
   if(d<distance){distance=d;best=i}
  });
  return best;
 };
 sky.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  sky.setPointerCapture(e.pointerId);pointer=e.pointerId;dragFrom=closest(e);connect(dragFrom);
 };
 sky.onpointermove=e=>{
  if(e.pointerId!==pointer)return;
  const next=closest(e);if(next!==dragFrom){dragFrom=next;connect(next,true)}
 };
 sky.onlostpointercapture=()=>{pointer=null};
 $('#undo').onclick=()=>{if(!complete){path.pop();used.pop();draw()}};
 $('#reset').onclick=()=>{if(!complete){path.length=used.length=0;draw()}};
 $('#hint').onclick=hint;
 if($('#levels'))$('#levels').onchange=e=>launch('stars',{level:+e.target.value});
 draw();
};

gameSet.puzzle=s=>{
 const n=s.daily?3:(s.opts.size||3),place=s.daily?Number(s.daily.replaceAll('-',''))%count:(s.opts.place??current),t=trips[place];
 s.opts.place=place;
 const order=Array.from({length:n*n},(_,i)=>i);
 let pieces,selected=-1,drag,solved=false,preview=false,moves=0;
 do{pieces=s.shuffle(order)}while(pieces.filter((v,k)=>v!==k).length<Math.ceil(n*n*.72));
 const history=[];
 s.target('拼完一幅风景');
 s.record('puzzle-'+n,true);
 s.body.innerHTML=`<div class="config-line puzzle-config">
  ${s.daily?`<b>${t.name} · 3 × 3</b>`:`<select id="puzzlePlace" aria-label="选择风景">${trips.map((x,i)=>`<option value="${i}" ${i===place?'selected':''}>${x.name}</option>`).join('')}</select>
  ${gameOptions('size',[[2,'2×2'],[3,'3×3'],[4,'4×4'],[5,'5×5']],n,'拼图难度')}`}
  <span id="steps" class="numerals"></span></div>
  <p class="guide">点两块或拖动交换位置。打开编号，按从左到右的顺序排列。</p>
  <div id="puzzle" class="jigsaw" style="--n:${n};--crop:${t.focus}%">
  ${pieces.map((_,i)=>`<button data-tile="${i}"><img src="${img(t.id)}" draggable="false" alt=""><span></span></button>`).join('')}
  <img class="reference" src="${img(t.id)}" alt="${t.alt}" draggable="false" hidden></div>
  <div class="utility-row puzzle-toolbar"><span id="inPlace" role="status"></span><div>
   <button id="preview" aria-pressed="false">${icon('peak')}原图</button>
   <button id="numbers" aria-pressed="false">编号</button>
   <button id="undo">${icon('redo')}撤销</button></div>
  </div>`;
 const board=$('#puzzle'),tiles=all('[data-tile]'),ref=$('.reference');
 function draw(){
  let ok=0;
  tiles.forEach((b,i)=>{
   const piece=pieces[i],image=b.firstElementChild;
   if(piece===i)ok++;
   b.classList.toggle('fits',piece===i);
   b.setAttribute('aria-pressed',selected===i);
   b.setAttribute('aria-label',`第 ${i+1} 格，碎片 ${piece+1}${piece===i?'，位置正确':''}`);
   image.style.left=-(piece%n)*100+'%';
   image.style.top=-Math.floor(piece/n)*100+'%';
   b.lastElementChild.textContent=piece+1;
  });
  $('#steps').textContent=moves+' 步';
  $('#undo').disabled=!history.length||solved||preview;
  $('#inPlace').textContent=ok===pieces.length?'风景完整了！':`归位 ${ok} / ${pieces.length}`;
 }
 function swap(a,b,undo=false){
  if(solved||preview||a===b)return;
  [pieces[a],pieces[b]]=[pieces[b],pieces[a]];
  if(!undo){history.push([a,b]);moves++}else moves--;
  selected=-1;solved=order.every(i=>pieces[i]===i);draw();
  if(!rm.matches)for(const k of [a,b])tiles[k].animate([{opacity:.64,scale:'.93'},{opacity:1,scale:'1'}],{duration:200});
  if(solved){
   board.classList.add('solved');s.progress(moves);
   $('#numbers').disabled=$('#preview').disabled=true;
   s.later(()=>s.finish(moves,'重逢，'+t.name,`这幅 ${n} × ${n} 的风景，用了 ${moves} 步。`,{
    next:{label:'写张明信片',run:()=>openView('write',place)}
   }),1250);
  }
 }
 function choose(i){
  if(preview||solved)return;
  if(selected<0||selected===i){selected=selected===i?-1:i;draw()}else swap(selected,i);
 }
 const hovered=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-tile]');
 function clearDrag(){
  if(drag){
   drag.b.classList.remove('held');drag.b.style.translate='';
   drag=null;
  }
  tiles.forEach(b=>b.classList.remove('drop-on'));
 }
 tiles.forEach((b,i)=>{
  b.onclick=e=>{if(e.detail===0)choose(i)};
  b.onpointerdown=e=>{
   if(solved||preview||!e.isPrimary||e.button!==0)return;
   b.setPointerCapture(e.pointerId);drag={b,i,x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  b.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.started&&Math.hypot(dx,dy)<7)return;
   drag.started=true;b.classList.add('held');b.style.translate=dx+'px '+dy+'px';
   const drop=hovered(e);
   tiles.forEach(t=>t.classList.toggle('drop-on',drop===t));
  };
  b.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return;
   const dropped=hovered(e),moved=drag.started;
   clearDrag();
   if(!moved)choose(i);else if(dropped)swap(i,+dropped.dataset.tile);
  };
  b.onlostpointercapture=clearDrag;
 });
 $('#preview').onclick=e=>{
  preview=!preview;ref.hidden=!preview;
  tiles.forEach(b=>b.inert=preview);
  e.currentTarget.setAttribute('aria-pressed',preview);
  e.currentTarget.innerHTML=icon('peak')+(preview?'返回':'原图');draw();
 };
 $('#numbers').onclick=e=>e.currentTarget.setAttribute('aria-pressed',board.classList.toggle('numbered'));
 $('#undo').onclick=()=>{if(!solved&&history.length&&!preview)swap(...history.pop(),true)};
 if($('#puzzlePlace'))$('#puzzlePlace').onchange=e=>launch('puzzle',{place:+e.target.value,size:n});
 all('[data-size]').forEach(b=>b.onclick=()=>{if(+b.dataset.size!==n)launch('puzzle',{place,size:+b.dataset.size})});
 ref.onerror=()=>{if(!s.ended)notify('照片加载失败，请检查网络后重试')};
 draw();
};

gameSet.guess=s=>{
 const clues=[
  '山壁会在落日下泛起粉色，草甸上能听见牛铃。',
  '这段旅程沿一号公路展开，有冰川融水和黑沙滩。',
  '在山梨县，可以看见湖里的雪顶倒影。',
  '北极圈里的渔村，夏天午夜也能见到太阳。',
  '这里在南半球，清晨适合沿着红沙丘的脊线步行。'
 ];
 const questions=s.shuffle(trips.map((t,i)=>({i,image:s.random()<.5?t.id:t.photo})));
 let round=0,score=0,hits=0;
 s.target('一局取得 15 分');
 s.body.innerHTML=`<div class="metrics" id="quizStats"></div>
  <div id="peek"><img alt="局部风景" draggable="false"><small></small></div>
  <div class="quiz-message" role="status"></div>
  <div id="answers"></div>
  <div class="quiz-tools"><button id="clue">${icon('bulb')}看线索</button>
   <button class="pill ink" id="continue" hidden></button></div>`;
 const peek=$('#peek'),photo=peek.firstElementChild,clue=$('#clue'),go=$('#continue'),msg=$('.quiz-message');
 function stats(){
  $('#quizStats').innerHTML=`<span>第 <b>${round+1} / ${questions.length}</b> 题</span><span>得分 <b>${score}</b> / 25</span>`;
 }
 function question(){
  const {i,image}=questions[round],t=trips[i];
  const choices=s.shuffle([i,...s.shuffle(trips.map((_,k)=>k).filter(k=>k!==i)).slice(0,2)]);
  let value=5,answered=false;
  stats();msg.textContent='这是哪一站？猜对得 5 分，用线索后得 3 分。';
  go.hidden=true;clue.hidden=false;
  peek.classList.remove('revealed','wider','ready');
  photo.alt='猜猜这片风景在哪里';
  photo.style.setProperty('--focus',t.focus+'%');
  photo.onload=()=>peek.classList.add('ready');
  photo.onerror=()=>{if(!s.ended)msg.textContent='照片加载失败，仍可用线索作答。'};
  photo.src=img(image);
  peek.lastElementChild.textContent='局部 · 3×';
  $('#answers').innerHTML=choices.map(k=>`<button data-answer="${k}">${trips[k].name}</button>`).join('');
  clue.onclick=()=>{
   value=3;clue.hidden=true;peek.classList.add('wider');
   peek.lastElementChild.textContent='线索 · 1.5×';
   msg.textContent=clues[i]+'（答对得 3 分）';
  };
  all('[data-answer]').forEach(b=>b.onclick=()=>{
   if(answered)return;answered=true;
   const correct=+b.dataset.answer===i;
   if(correct){hits++;score+=value}
   stats();peek.classList.add('revealed');peek.lastElementChild.textContent=t.country+' · '+t.name;
   photo.alt=image===t.id?t.alt:t.photoAlt;
   for(const opt of all('[data-answer]')){
    opt.classList.toggle('right',+opt.dataset.answer===i);
    opt.classList.toggle('wrong',opt===b&&!correct);
    opt.disabled=true;
   }
   msg.textContent=(correct?'答对了，+'+value+' 分。':'这是'+t.name+'。')+photo.alt+'。';
   clue.hidden=true;go.hidden=false;
   go.innerHTML=(round+1<questions.length?'下一题':'看成绩')+icon('arrow');
   if(round+1===questions.length)s.progress(score);
   go.focus({preventScroll:true});
  });
 }
 go.onclick=()=>{
  if(++round===questions.length){
   s.finish(score,score===25?'每一站都认出来了！':score>=15?'你有一双旅行家的眼睛':'沿途还有新的发现',`5 张照片里猜对了 ${hits} 张。`,{
    next:{label:'读一封信',run:()=>openView('read',questions.at(-1).i)}
   });
  }else{question();$('[data-answer]').focus({preventScroll:true})}
 };
 question();
};

gameSet.echo=s=>{
 const slow=!s.daily&&!!s.opts.slow;
 const names=['松林','赤岩','雪岭','远海'];
 const shades=[['#92c7a1','#317860','#174e47'],['#f8b276','#c76142','#82392a'],['#9cbfd2','#496b91','#233f63'],['#edcf89','#4b908e','#215d65']];
 const sequence=[];
 let mode='ready',round=0,step=0,speaker=null,muted=true,version=0;
 const litTimers=[];
 s.target('连续完成 3 轮');s.record(slow?'echo-slow':'echo');
 s.body.innerHTML=`<div class="config-line">
  <span class="numerals" id="echoCount">第 1 轮</span>
  ${s.daily?'':gameOptions('tempo',[[0,'标准'],[1,'慢速']],Number(slow),'播放速度')}
  <button id="chime" aria-pressed="false">音效关</button>
 </div>
 <p class="guide">看山峰亮起，再按相同顺序点回来。也可以用数字键 1 到 4。</p>
 <div class="echo-board">
  ${names.map((name,i)=>`<button class="echo-key" data-key="${i}" aria-label="${i+1} 号 ${name}" style="--sun:${shades[i][0]};--rock:${shades[i][1]};--shadow:${shades[i][2]}">
  <svg class="echo-view" aria-hidden="true" viewBox="0 0 260 150" preserveAspectRatio="xMidYMax slice">
   <circle cx="${[96,166,72,170][i]}" cy="67" r="38" fill="#ffefbe"/>
   <path fill="#fff5d29c" d="M0 59 46 59Q41 54 35 54Q27 37 15 47Q8 39 0 47M260 50H184Q188 43 195 44Q207 31 217 42Q238 15 251 38L260 37"/>
   <g transform="${i%2?'translate(260 0) scale(-1 1)':''}">
    <path fill="var(--rock)" opacity=".65" d="M0 66 73 104 101 80 147 112 245 54 260 70V150H0Z"/>
    <path fill="var(--rock)" d="M6 150 87 85 130 27 179 87 245 150Z"/>
    <path fill="var(--shadow)" d="M130 27 179 87 245 150H112Z"/>
    <path fill="#fffadf" d="M130 27 166 71 145 62 143 76 130 58 119 72 115 61 103 64Z"/>
    <path fill="var(--shadow)" d="M0 93Q95 137 179 115L260 76V151H0Z"/>
    <path fill="#122f38" opacity=".8" d="M0 94 12 120 24 81 41 128 49 101 61 133Q128 160 198 123L209 81 221 122 235 70 246 104 257 60 260 150H0Z"/>
   </g>
  </svg><span>${i+1}</span><b>${name}</b></button>`).join('')}
 </div>
 <div class="echo-footer"><div><p id="echoStatus" role="status">准备好记住第一串回声了吗？</p><div id="sequence"></div></div>
  <button id="echoStart" class="pill ink">开始 ${icon('start')}</button></div>`;
 const keys=all('.echo-key'),start=$('#echoStart'),label=$('#echoStatus');
 function ping(i){
  if(!speaker||muted||speaker.state!=='running')return;
  const osc=speaker.createOscillator(),gain=speaker.createGain(),now=speaker.currentTime;
  osc.type='sine';osc.frequency.value=[410,530,710,890][i];
  gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(.09,now+.012);
  gain.gain.exponentialRampToValueAtTime(.001,now+.28);
  osc.connect(gain).connect(speaker.destination);osc.start();osc.stop(now+.31);
 }
 $('#chime').onclick=async e=>{
  const b=e.currentTarget;
  try{
   if(!speaker)speaker=new AudioContext();
   if(speaker.state!=='running')await speaker.resume();
   muted=!muted;b.textContent=muted?'音效关':'音效开';b.setAttribute('aria-pressed',!muted);
   if(!muted&&mode==='ready')ping(0);
  }catch{notify('本机无法播放音效，仍可看灯光游戏')}
 };
 s.onEnd(()=>{if(speaker)speaker.close().catch(()=>{})});
 function flash(i,ms){
  const b=keys[i];s.cancel(litTimers[i]);b.classList.add('on');ping(i);
  litTimers[i]=s.later(()=>b.classList.remove('on'),ms);
 }
 function dots(){
  $('#sequence').innerHTML=sequence.map((v,i)=>`<i class="${i<step?'filled':''}">${i<step?v+1:''}</i>`).join('');
 }
 function play(){
  if(document.hidden){pauseEcho();return}
  mode='watch';step=0;dots();
  const stamp=++version,tempo=slow?1110:Math.max(535,850-round*42);
  start.hidden=true;label.textContent='看好山峰亮起的顺序…';
  $('#echoCount').textContent='第 '+(round+1)+' 轮';
  keys.forEach(b=>{b.classList.remove('wrong','on');b.setAttribute('aria-disabled','true')});
  sequence.forEach((n,i)=>s.later(()=>{
   if(stamp!==version)return;
   flash(n,tempo*.64);label.textContent='记住 · '+(n+1)+' 号 '+names[n];
  },470+tempo*i));
  s.later(()=>{
   if(stamp!==version)return;
   mode='input';label.textContent='轮到你了，按顺序点亮山峰';
   keys.forEach(b=>b.removeAttribute('aria-disabled'));
   keys[0].focus({preventScroll:true});
  },470+tempo*sequence.length);
 }
 function next(){sequence.push(Math.floor(s.random()*4));play()}
 function respond(i){
  if(mode!=='input')return;
  if(i!==sequence[step]){
   mode='over';keys[i].classList.add('wrong');flash(sequence[step],800);
   const hint=sequence.map(x=>x+1).join(' · ');
   label.textContent='这一回是 '+hint;
   s.later(()=>s.finish(round,'回声留在第 '+(round+1)+' 轮','正确顺序为 '+hint+'。'),1450);
   return;
  }
  flash(i,245);step++;dots();
  if(step===sequence.length){
   mode='between';round++;s.progress(round);
   label.textContent=round===3?'听风者勋章到手，继续挑战！':'记对了！下一轮多一座山。';
   if(round===10)s.later(()=>s.finish(round,'山谷记住了你的回声','十轮全部完成，最后记住了 11 座山峰。'),750);
   else s.later(next,1150);
  }
 }
 start.onclick=()=>{if(mode==='ready'){sequence.push(Math.floor(s.random()*4));next()}else if(mode==='paused')play()};
 keys.forEach((b,i)=>b.onclick=()=>respond(i));
 s.listen(document,'keydown',e=>{
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&/^[1-4]$/.test(e.key))respond(+e.key-1);
 });
 function pauseEcho(){
  version++;mode='paused';start.hidden=false;start.textContent='继续';label.textContent='已暂停，继续时重播这一轮';
  keys.forEach(b=>b.classList.remove('on'));
 }
 s.listen(document,'visibilitychange',()=>{if(document.hidden&&(mode==='watch'||mode==='input'))pauseEcho()});
 all('[data-tempo]').forEach(b=>b.onclick=()=>{if(+b.dataset.tempo!==Number(slow))launch('echo',{slow:!slow})});
};
