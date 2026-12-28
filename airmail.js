'use strict';
// Motion is measured in seconds to the flight path, independent of screen width.
gameSet.flight=s=>{
 const windy=!s.daily&&!!s.opts.windy;
 s.target('收集 5 封信');s.record(windy?'flight-wind':'flight');
 s.body.innerHTML=`<div class="config-line flight-stats">
  <span id="routeName"></span>
  <div><span id="health" aria-label="剩余机会"></span><b id="mailCount"></b>
   <button id="hold" title="暂停" aria-label="暂停" disabled>${icon('pause')}</button></div></div>
  <div class="flight-frame">
   <canvas id="air" width="840" height="440" aria-label="在山谷飞行，上下拖动或按方向键操纵纸飞机"></canvas>
   <div id="departure">
    <strong>把信送到山那边</strong>
    <p>收集信封，避开红气球。<br>金色信封算两封，共有三次机会。</p>
    <button id="takeOff" class="pill gold">开始飞行${icon('plane')}</button>
   </div>
  </div>
  <div class="flight-help"><p class="guide">轻点或上下拖动控制高度，也可以用 ↑ ↓ 键。空格暂停。</p>
   ${s.daily?'':gameOptions('wind',[[0,'观光'],[1,'疾风']],Number(windy),'飞行模式')}</div>`;
 const air=$('#air'),p=air.getContext('2d',{alpha:false}),overlay=$('#departure'),pause=$('#hold'),go=$('#takeOff');
 const H=440,flightX=.21,skyNames=['晨雾谷','落日岭','星河湾'];
 const colors=[
  ['#589fb4','#f9dea2','#ffefd0','#e29a67','#b36d54','#427b76','#235955','#113f43'],
  ['#8b7494','#ffbf7a','#ffe996','#dc7955','#aa5260','#694b61','#483f57','#233245'],
  ['#0a2449','#6999af','#fff1c3','#54789c','#415c7d','#234967','#183551','#0b253d']
 ];
 let W=840,time=0,last=0,frame=0,stage=0,hitUntil=0,count=0,lives=3,dy=0,y=213,target=y,state='ready',key=0,finger=null;
 const clamp=n=>Math.max(38,Math.min(H-38,n));
 const entries=[],dust=[],wake=[];
 let when=2.35,prev=y;
 const steps=windy?36:24,per=steps/3;
 for(let i=0;i<steps;i++){
  const k=Math.floor(i/per),limit=(windy?132:95)+k*19;
  const mailY=i?Math.min(364,Math.max(73,prev+(s.random()*2-1)*limit)):y;
  const side=mailY<220?1:-1;
  const obstacle=i<(windy?1:2)?null:mailY+side*(107+s.random()*54);
  const other=windy&&k>0&&i%3===1?mailY-side*110:null;
  entries.push({when,mailY,obstacle,other,bonus:i%6===5,done:false,hit:false});
  prev=mailY;when+=(windy?1.25:1.54)-k*.12;
 }
 const stars=Array.from({length:70},(_,i)=>[(i*113.7%1243)/1243,(i*83.1%289),i%3*.6+.8]);
 function fit(){
  const r=air.getBoundingClientRect(),scale=Math.min(2,devicePixelRatio||1);
  if(!r.height)return;
  W=H*r.width/r.height;
  air.width=Math.round(r.width*scale);air.height=Math.round(r.height*scale);
  p.setTransform(air.width/W,0,0,air.height/H,0,0);
  draw();
 }
 function shape(color,points){
  p.beginPath();p.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
  p.closePath();p.fillStyle=color;p.fill();
 }
 function ellipse(x,y,r,h,color){
  p.beginPath();p.ellipse(x,y,r,h,0,0,Math.PI*2);p.fillStyle=color;p.fill();
 }
 function stroke(color,width,x,y,...coords){
  p.beginPath();p.moveTo(x,y);
  for(let k=0;k<coords.length;k+=2)p.lineTo(coords[k],coords[k+1]);
  p.strokeStyle=color;p.lineWidth=width;p.stroke();
 }
 function envelope(x,y,gold,tilt){
  p.save();p.translate(x,y);p.rotate(tilt);p.scale(gold?1.19:1,gold?1.19:1);
  ellipse(0,0,34,34,'#fff2a441');ellipse(0,0,28,28,'#fff7cf66');
  p.beginPath();p.roundRect(-20,-14,40,28,3);
  p.fillStyle=gold?'#ffd461':'#fffceb';p.fill();
  p.strokeStyle=gold?'#aa5c0f':'#914525';p.lineWidth=1.7;p.stroke();
  stroke('#b76833',1.4,-19,12,0,-2,19,12);
  shape(gold?'#ffb425':'#ffe0a1',[-19,-13,19,-13,0,4]);
  stroke('#b75929',1.8,-19,-13,0,4,19,-13);
  ellipse(0,3,4.5,4.5,'#c44328');
  if(gold){ellipse(17,-12,8,8,'#8b451d');p.fillStyle='white';p.font='bold 12px DM';p.textAlign='center';p.fillText('2',17,-8)}
  p.restore();
 }
 function balloon(x,y){
  p.save();p.translate(x,y);
  stroke('#5d3626',2,-10,14,-5,33,5,33,10,14);
  shape('#713a2d',[-7,30,7,30,5,40,-5,40]);
  p.beginPath();p.moveTo(-9,21);p.bezierCurveTo(-68,-49,68,-49,9,21);
  p.closePath();p.fillStyle='#b64030';p.fill();p.lineWidth=1.5;p.strokeStyle='#762623';p.stroke();
  for(const d of [-1,1]){
   p.beginPath();p.moveTo(0,-31);p.bezierCurveTo(24*d,-29,18*d,0,6*d,20);
   p.lineTo(3*d,20);p.quadraticCurveTo(13*d,-17,0,-31);
   p.fillStyle='#ffe4ab';p.fill();
  }
  stroke('#612f1a',3,-9,21,9,21);
  p.restore();
 }
 function plane(){
  const x=W*flightX;
  p.save();p.translate(x,y);p.rotate(Math.max(-.45,Math.min(.38,dy*.0018))+.075);
  if(time<hitUntil&&Math.floor(time*9)%2)p.globalAlpha=.54;
  p.scale(W<490?.85:1,W<490?.85:1);
  p.shadowColor='#16304075';p.shadowOffsetY=4;p.shadowBlur=7;
  shape('#fdf9df',[-39,-15,40,-10,-19,5]);p.shadowBlur=p.shadowOffsetY=0;
  shape('#95422a',[-19,5,40,-10,-15,22]);
  shape('#fda751',[-15,22,-11,11,40,-10]);
  shape('#919d95',[-19,5,40,-10,-11,11]);
  shape('#fff9de',[-11,11,40,-10,11,22]);
  shape('#ef9840',[-39,-15,35,-10,-34,-12]);
  stroke('#766344',1,40,-10,-39,-15,-19,5,-15,22,-6,13,11,22,40,-10);
  p.restore();
 }
 function sky(){
  const k=colors[stage];
  const g=p.createLinearGradient(0,0,0,H*.85);
  g.addColorStop(0,k[0]);g.addColorStop(1,k[1]);p.fillStyle=g;p.fillRect(0,0,W,H);
  const sx=W*.73,sy=stage===1?181:98;
  ellipse(sx,sy,90,90,'#fff8cf28');ellipse(sx,sy,65,65,k[2]);
  if(stage===2){
   ellipse(sx+21,sy-17,57,57,'#224369');
   for(const [x,y,r] of stars)ellipse(x*W,y,r,r,'#ffffde');
  }
  for(let j=0;j<6;j++){
   const w=W+300,px=(j*w/6-time*(5+j)+w*3)%w-145,h=36+(j*67)%143;
   const shade=stage===2?'#eeeada38':'#fff5d787';
   p.beginPath();p.moveTo(px,h);p.bezierCurveTo(px+6,h-12,px+16,h-10,px+23,h-12);
   p.bezierCurveTo(px+50,h-46,px+78,h-20,px+80,h-11);
   p.quadraticCurveTo(px+119,h-7,px+122,h);p.fillStyle=shade;p.fill();
  }
  const mountain=(layer,baseY,amplitude,speed,span)=>{
   const shift=rm.matches?0:time*speed,idx=Math.floor(shift/span);
   const ridge=j=>baseY+Math.sin(j*2.337+layer*17)*amplitude*.72+Math.cos(j*.71+layer*13)*amplitude*.28;
   const a=[-span,H+1];let first=idx-1;
   for(let j=first;j*span-shift<W+span*2;j++)a.push(j*span-shift,ridge(j));
   a.push(W+span,H+1);shape(k[layer],a);
   if(layer===3){
    for(let j=first;j*span-shift<W+span;j++){
     const x=j*span-shift,y=ridge(j),l=ridge(j-1)-y,r=ridge(j+1)-y;
     if(Math.min(l,r)<20)continue;
     shape('#ffedc196',[x-span*.35,y+.35*l,x,y,x+span*.43,y+.43*r,x+6,y+20,x+1,y+29,x-9,y+14]);
    }
   }
   if(layer===7)for(let j=Math.floor(shift/13)-1;j<=(shift+W)/13+1;j++){
    const x=j*13-shift,a=Math.floor(j*13/span),f=j*13/span-a;
    const y=ridge(a)*(1-f)+ridge(a+1)*f+3,h=25+21*Math.sin(j*3.6)+15;
    shape(k[7],[x-12,y+5,x,y-h,x+12,y+5]);
   }
  };
  mountain(3,212,80,8,75);mountain(4,267,76,15,83);
  mountain(5,313,80,27,111);mountain(6,367,46,44,89);mountain(7,427,22,65,105);
 }


 function atX(o){return W*(flightX+(o.when-time)*.315)}
 function bob(o){return Math.sin(time*2.2+o.when)*(windy?14:7)}
 function draw(){
  sky();
  p.lineCap='round';p.lineJoin='round';
  p.save();
  p.strokeStyle='#fff7ddad';p.lineWidth=2.1;
  p.setLineDash([6,9]);p.beginPath();
  if(wake.length){
   for(const point of wake)p.lineTo(W*(flightX-(time-point.t)*.315)-20,point.y);
   p.lineTo(W*flightX-20,y);
  }else{
   p.moveTo(-10,210);p.quadraticCurveTo(W*.09,242,W*flightX-19,215);
  }
  p.stroke();p.restore();
  for(const o of entries){
   const x=atX(o);
   if(x<-55||x>W+55)continue;
   if(!o.done)envelope(x,o.mailY+bob(o),o.bonus,Math.sin(o.when+time)*.1);
   if(!o.hit){
    if(o.obstacle!==null)balloon(x,o.obstacle-bob(o));
    if(o.other!==null)balloon(x,o.other+bob(o));
   }
  }
  plane();
  for(const m of dust){
   const age=time-m.t;
   p.save();p.globalAlpha=Math.max(0,1-age/1.15);p.textAlign='center';
   p.font='bold 24px DM, sans-serif';p.lineWidth=4;p.strokeStyle='#193332bf';
   p.strokeText(m.label,W*flightX+23,m.y-age*51-23);
   p.fillStyle='#fff5cc';p.fillText(m.label,W*flightX+23,m.y-age*51-23);p.restore();
  }
  if(time<hitUntil){p.fillStyle='#bd2a1526';p.fillRect(0,0,W,H)}
  p.fillStyle='#15383a4a';p.fillRect(0,H-5,W,5);p.fillStyle='#ffda81';p.fillRect(0,H-5,W*Math.min(1,time/entries.at(-1).when),5);
 }
 function hud(){
  $('#routeName').textContent=(stage+1)+' / 3  ·  '+skyNames[stage];
  $('#health').innerHTML=Array.from({length:3},(_,i)=>`<i class="${i<lives?'full':''}">${icon('heart')}</i>`).join('');
  $('#health').setAttribute('aria-label','剩余 '+lives+' 次机会');
  $('#mailCount').innerHTML=icon('mail')+' '+count;
 }
 function finish(){
  state='landed';pause.disabled=true;
  s.finish(count,lives===0?'纸飞机在山谷里降落了':'邮件已送达星河湾！',
   lives===0?'三次机会已用完。把机头对准信封，留意红气球。':'穿过三段山谷，共收到了 '+count+' 封信。',!windy&&!s.daily?{
    next:{label:'挑战疾风',run:()=>launch('flight',{windy:true})}
   }:{});
 }
 function tick(stamp){
  if(state!=='flying'||s.ended)return;
  const dt=last?Math.max(0,Math.min(.06,(stamp-last)/1000)):0;
  last=stamp;time+=dt;
  if(key)target=clamp(y+key*380*dt);
  const lastY=y;
  const delta=Math.sign(target-y)*Math.min(Math.abs(target-y),dt*(windy?520:460));
  y=clamp(y+delta);
  dy+=(Math.max(-400,Math.min(400,(y-lastY)/(dt||1)))-dy)*Math.min(1,dt*9);
  wake.push({t:time,y});while(wake[0]?.t<time-1)wake.shift();
  while(dust[0]?.t<time-1.15)dust.shift();
  if(stage<2&&time>entries[per*(stage+1)].when-.75){stage++;hud()}
  for(const o of entries){
   const dx=(o.when-time)*.315*W;
   if(Math.abs(dx)>56)continue;
   const z=bob(o);
   if(!o.done&&Math.hypot(dx*.85,o.mailY+z-y)<(o.bonus?42:35)){
    o.done=true;count+=o.bonus?2:1;dust.push({t:time,y,label:o.bonus?'+2':'+1'});hud();
    if(count>=5&&count-(o.bonus?2:1)<5)s.progress(count);
   }
   if(o.obstacle!==null&&!o.hit&&time>hitUntil){
    const hit=h=>Math.hypot(dx*.91,h-y)<30;
    if(hit(o.obstacle-z)||o.other!==null&&hit(o.other+z)){
     lives--;o.hit=true;hitUntil=time+1.2;dust.push({t:time,y,label:'−1'});hud();
    }
   }
  }
  draw();
  if(lives<=0||time>entries.at(-1).when+.9){finish();return}
  frame=requestAnimationFrame(tick);
 }
 function fly(){
  if(state==='landed'||state==='flying')return;
  state='flying';overlay.hidden=true;last=0;
  pause.innerHTML=icon('pause');pause.disabled=false;pause.title='暂停';pause.setAttribute('aria-label','暂停');
  air.focus({preventScroll:true});frame=requestAnimationFrame(tick);
 }
 function stop(){
  if(state!=='flying')return;
  cancelAnimationFrame(frame);
  state='paused';key=0;finger=null;
  overlay.hidden=false;overlay.querySelector('strong').textContent='在山谷歇一会儿';
  overlay.querySelector('p').textContent='已收集 '+count+' 封信，剩余 '+lives+' 次机会。';
  go.innerHTML='继续飞行'+icon('start');
  pause.innerHTML=icon('start');pause.title='继续飞行';pause.setAttribute('aria-label','继续飞行');
 }
 function steer(e){
  const r=air.getBoundingClientRect();target=clamp(H*(e.clientY-r.top)/r.height);
 }
 air.tabIndex=0;
 air.onpointerdown=e=>{
  if(!e.isPrimary||state!=='flying')return;
  air.setPointerCapture(e.pointerId);finger=e.pointerId;key=0;steer(e);
 };
 air.onpointermove=e=>{if(e.pointerId===finger)steer(e)};
 air.onlostpointercapture=()=>{finger=null};
 go.onclick=fly;
 pause.onclick=()=>state==='flying'?stop():fly();
 s.listen(window,'blur',stop);
 s.listen(document,'visibilitychange',()=>{if(document.hidden)stop()});
 s.listen(document,'keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.code==='Space'&&(!e.target.closest('button')||e.target===pause)){
   e.preventDefault();if(!e.repeat)state==='flying'?stop():fly();
  }
  if(state!=='flying')return;
  if(e.key==='ArrowUp'||e.key==='ArrowDown'||e.code==='KeyW'||e.code==='KeyS'){
   e.preventDefault();key=e.key==='ArrowUp'||e.code==='KeyW'?-1:1;
   if(!e.repeat)target=clamp(y+key*22);
  }
 });
 s.listen(document,'keyup',e=>{
  if(['ArrowDown','ArrowUp','KeyW','KeyS'].includes(e.code)){key=0}
 });
 all('[data-wind]').forEach(b=>b.onclick=()=>{if(+b.dataset.wind!==Number(windy))launch('flight',{windy:!windy})});
 const ro=new ResizeObserver(()=>{if(!s.ended)fit()});ro.observe(air);
 s.onEnd(()=>{ro.disconnect();cancelAnimationFrame(frame)});
 hud();fit();
};
