'use strict';
function drawLetter(day){
 const index=(Math.floor(Date.parse(day+'T00:00:00Z')/86400000)+2)%trips.length;
 const t=trips[index];
 panel.innerHTML=`<div class="scratch-paper texture"><div class="letter-date">山野邮局　/　${day.replaceAll('-',' . ')}</div>
 <h2 id="modalTitle">今日旅行卡</h2>
 <div class="scratch-area">
  <img src="${img(t.id)}" alt="" style="object-position:${t.focus}% center">
  <div class="scratch-title" aria-hidden="true"><strong>${t.name}</strong><span class="script">${t.pen}</span></div>
  <canvas id="silver" width="1000" height="650" aria-label="在卡片上滑动刮开风景，或点击下方直接揭晓"></canvas>
 </div>
 <div class="scratch-under"><div id="scratched" role="status">用手指或鼠标划开涂层，看看信从哪里来。</div>
 <button class="scratch-skip" id="skipScratch">直接揭晓 ${icon('spark')}</button></div>
 <div class="links" id="revealActions" hidden>
  <button class="pill ink" data-act="read" data-index="${index}">读信盖章${icon('mail')}</button>
  <button data-act="write" data-index="${index}">写明信片${icon('arrow')}</button>
 </div></div>`;
 const c=$('#silver'),p=c.getContext('2d'),status=$('#scratched');
 let pointer=null,prev,complete=false;
 const seen=new Set();
 const bg=p.createLinearGradient(0,0,1000,650);
 bg.addColorStop(0,'#17605a');bg.addColorStop(.55,'#2d6f63');bg.addColorStop(1,'#174146');
 p.fillStyle=bg;p.fillRect(0,0,1000,650);
 p.lineWidth=2;p.strokeStyle='#e9c27a';
 p.strokeRect(17,17,966,616);
 p.lineWidth=1;p.strokeStyle='#ffe3ab68';
 p.strokeRect(25,25,950,600);
 for(let i=0;i<20;i++){
  p.beginPath();
  for(let k=-10;k<=1010;k+=6){
   const y=508+24*i-48*Math.sin(k/159+1.04)-71*Math.sin(k/96+.008*i)-23*Math.sin(k/39-i*.04);
   p.lineTo(k,y);
  }
  p.stroke();
 }
 p.strokeStyle='#eec578';p.lineWidth=3;p.setLineDash([7,12]);p.beginPath();
 p.moveTo(12,214);p.bezierCurveTo(150,198,173,28,304,123);p.bezierCurveTo(396,208,205,245,248,137);
 p.bezierCurveTo(273,39,414,118,477,149);p.quadraticCurveTo(643,224,732,85);p.stroke();p.setLineDash([]);
 p.save();p.translate(753,88);p.rotate(-.19);p.lineWidth=4;p.strokeStyle='#fff2c7';
 p.beginPath();p.moveTo(-10,8);p.lineTo(91,-30);p.lineTo(42,37);p.lineTo(27,17);p.lineTo(91,-30);
 p.lineTo(21,8);p.lineTo(13,27);p.lineTo(11,11);p.closePath();p.stroke();p.restore();
 p.fillStyle='#ffedb6';p.textAlign='center';p.font='500 23px DM, sans-serif';
 p.fillText('W I L D   L E T T E R S',500,246);
 p.font='61px Song,Field,serif';p.fillText('刮开一片远方',500,349);
 p.font='65px Pen, cursive';p.fillText('Wild Letters',500,423);
 p.globalCompositeOperation='destination-out';p.lineCap='round';p.lineJoin='round';p.lineWidth=134;
 function reveal(){
  if(complete)return;
  complete=true;pointer=null;c.classList.add('vanish');
  $('.scratch-area img').alt=t.alt;
  $('.scratch-title').setAttribute('aria-hidden','false');
  $('#modalTitle').textContent='寄自'+t.country+' · '+t.name;
  status.textContent=t.wish;
  $('#skipScratch').hidden=true;$('#revealActions').hidden=false;
  if(document.activeElement===$('#skipScratch'))$('#revealActions button').focus({preventScroll:true});
 }
 function sweep(e){
  const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*c.width/r.width,y=(e.clientY-r.top)*c.height/r.height;
  const [ox,oy]=prev||[x,y];
  p.beginPath();p.moveTo(ox,oy);p.lineTo(x+.1,y);p.stroke();
  const samples=Math.ceil(Math.hypot(x-ox,y-oy)/28)||1;
  for(let m=1;m<=samples;m++){
   const a=ox+(x-ox)*m/samples,b=oy+(y-oy)*m/samples;
   for(let i=Math.max(0,Math.floor((a-68)/25));i<Math.min(40,(a+68)/25);i++)
    for(let j=Math.max(0,Math.floor((b-68)/25));j<Math.min(26,(b+68)/25);j++)
     if(Math.hypot(i*25+12-a,j*25+12-b)<66)seen.add(i+j*40);
  }
  prev=[x,y];
  if(seen.size>431)reveal();
 }
 c.onpointerdown=e=>{
  if(complete||!e.isPrimary||e.button!==0)return;
  pointer=e.pointerId;prev=null;c.setPointerCapture(pointer);sweep(e);
 };
 c.onpointermove=e=>{if(e.pointerId===pointer)sweep(e)};
 c.onlostpointercapture=()=>{pointer=null;prev=null};
 $('#skipScratch').onclick=reveal;
 $('.scratch-area img').onerror=e=>{e.currentTarget.onerror=null;e.currentTarget.src=img(t.id+'-thumb')};
 modal.scrollTop=0;
}
