(()=>{
const $=q=>document.querySelector(q),id=s=>$('#'+s),bind=(s,fn)=>id(s).onclick=fn,txt=(s,v)=>id(s).textContent=v,hide=(s,b)=>id(s).hidden=b;
const room=id('room'),ctx=room.getContext('2d'),photo=new Image(),cover=id('cover').getContext('2d'),video=$('video');
const make=()=>document.createElement('canvas'),frame=make(),temp=make(),fc=frame.getContext('2d'),tc=temp.getContext('2d');
let mode='home',live=false,held=false,problem=false,stream,lock,serial=0,base,pose,actors=[],time=0,hits=[],clicks=[],paused=false,prev=0,lastTrack=0,loss=0,audio,sound=false,lastBeat=-1,helpUntil=0;

const en=['Tap the wreath to guide the elf','Light the left tree','Light the right tree','Wake the box snowman','Bounce on the red baubles','Open Santa’s present','Light the tree on the wall','Tap for fireworks'];



function chime(n,delay=0){
 if(!sound||!audio)return;
 let a=audio.currentTime+delay,g=audio.createGain(),o=audio.createOscillator();o.frequency.value=261.63*2**(n/12);
 g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.065,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+1.3);
 o.connect(g);g.connect(audio.destination);o.start(a);o.stop(a+1.4)
}
function speaker(){
 id('sound').innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M3 9h4l5-5v16l-5-5H3Z"/><path d="'+(sound?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6')+'"/></svg>';
 id('sound').setAttribute('aria-pressed',sound);id('sound').title=sound?'Mute':'Enable bells'
}
speaker();bind('sound',()=>{if(!audio){let A=window.AudioContext||window.webkitAudioContext;if(!A)return;audio=new A()}audio.resume();sound=!sound;speaker();chime(12)});
photo.src='assets/gift-corner.jpg';
function fit(){
 let scale=Math.min(innerWidth/room.width,innerHeight/room.height);
 room.style.width=room.width*scale+'px';room.style.height=room.height*scale+'px'
}
addEventListener('resize',fit);

function resize(w,h){
 const r=Math.min(1536/w,1446/h);
 for(let o of [room,frame,temp]){o.width=Math.round(w*r);o.height=Math.round(h*r)}
 fit()
}
function stop(){serial++;if(stream)stream.getTracks().forEach(v=>v.stop());stream=null;video.srcObject=null}
function home(){mode='home';stop();hide('show',true);hide('close',true);document.body.classList.remove('playing');if(location.hash==='#photo')history.replaceState(null,'',location.pathname+location.search)}
bind('close',home);addEventListener('pagehide',home);
function enter(isLive){
 stop();live=isLive;held=problem=paused=false;time=loss=0;hits=[];clicks=[];actors=[];lastBeat=-1;
 document.body.classList.add('playing');hide('show',false);hide('close',false);
 for(let s of ['setup','controls','card','settings'])hide(s,true);txt('mode','');ctx.clearRect(0,0,room.width,room.height)
}
function play(){
 mode='play';hide('setup',true);hide('controls',false);hide('hold',!live);hide('align',!live);holdLabel();prev=performance.now();update();
}
async function loadCast(n){
 txt('mode','Loading Santa, the elf and the snowman…');
 try{await Spark.ready;return n===serial}
 catch{
  if(n!==serial)return false;
  stop();mode='error';txt('mode','');hide('card',false);hide('demo',true);
  $('#card h2').textContent='Characters could not load';
  $('#card p').textContent='Reload to try again. If you opened a downloaded file, use the complete Christmas Spark HTML file.';
  txt('again','Reload');bind('again',()=>location.reload());return false
 }
}
async function demo(){
 enter(false);mode='loading';let n=serial;
 if(!await loadCast(n))return;
 try{await photo.decode();if(serial!==n)return;resize(960,723);fc.drawImage(photo,0,0,frame.width,frame.height);
 base=pose=new DOMMatrix().scale(frame.width/960);play()}catch{if(n===serial)fail(false)}
}
bind('preview',demo);bind('demo',demo);$('figure').onclick=demo;
function fail(cam){
 stop();mode='error';txt('mode','');hide('card',false);hide('setup',true);hide('controls',true);
 $('#card h2').textContent=cam?'Camera unavailable':'Photo unavailable';
 $('#card p').textContent=cam?'Open the link in Safari or Chrome and allow camera access. You can also play on the office photo.':'Check your connection and try again.';
 txt('again','Try again');txt('demo','Play on photo');hide('demo',!cam);bind('again',cam?camera:demo)
}
async function camera(){
 enter(true);mode='loading';let n=serial;
 if(!await loadCast(n))return;
 txt('mode','Opening camera…');
 try{
 const src=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200},aspectRatio:{ideal:4/3}},audio:false});
 if(n!==serial){src.getTracks().forEach(t=>t.stop());return}
 stream=src;video.srcObject=stream;await video.play();if(n!==serial)return;
 stream.getVideoTracks()[0].onended=()=>{if(n===serial)fail(true)};
 reframe();
 }catch(e){if(n===serial)fail(true)}
}
bind('live',camera);
const picks=[];
let floorLift=0,viewTurn=0,capturedPortrait=false;
// A portrait-locked phone can send sideways frames. Use the same transform
// for the frozen reference, the selected points and every tracking frame.
function drawOriented(context,source,turn){
 const w=context.canvas.width,h=context.canvas.height;
 if(!turn){context.drawImage(source,0,0,w,h);return}
 context.save();
 context.translate(w/2,h/2);
 context.rotate(turn*Math.PI/2);
 if(turn%2)context.drawImage(source,-h/2,-w/2,h,w);
 else context.drawImage(source,-w/2,-h/2,w,h);
 context.restore()
}
function orientSelection(){
 if(picks.length!==2)return;
 const [a,b]=picks,dx=b.x-a.x,dy=b.y-a.y;
 if(Math.abs(dy)<=Math.abs(dx)||Math.hypot(dx,dy)<Math.min(frame.width,frame.height)*.16)return;
 const turn=dy>0?-1:1;
 const old=make();old.width=frame.width;old.height=frame.height;
 old.getContext('2d').drawImage(frame,0,0);
 resize(old.height,old.width);
 drawOriented(fc,old,turn);
 for(const p of picks){
  const u=p.x/old.width,v=p.y/old.height;
  p.x=frame.width*(turn<0?v:1-v);
  p.y=frame.height*(turn<0?1-u:u);
 }
 viewTurn=(viewTurn+turn+4)%4;
}
id('size').oninput=()=>txt('sizePct',Math.round(+id('size').value*100)+'%');
let moving=null;
function reframe(){
 mode='frame';moving=null;viewTurn=0;picks.length=0;held=problem=false;loss=0;
 hide('controls',true);hide('settings',true);hide('setup',false);
 for(const s of ['undo','retake','confirm'])hide(s,true);
 hide('freeze',false);txt('mode','');
 txt('direction','Turn sideways. Fit the wreath and box snowman in view.');
 resize(video.videoWidth,video.videoHeight)
}
bind('align',reframe);bind('retake',reframe);
function validPair(){
 if(picks.length!==2)return false;
 const [a,b]=picks;
 return b.x>a.x && Math.hypot(b.x-a.x,b.y-a.y)>=Math.min(frame.width,frame.height)*.16
}
function drawPins(){
 if(mode!=='placing')return;
 ctx.drawImage(frame,0,0);
 const k=room.width/Math.max(1,room.getBoundingClientRect().width);
 ctx.save();ctx.scale(k,k);
 if(picks.length===2){
  ctx.strokeStyle=validPair()?'#fff1ba':'#ff9b80';ctx.lineWidth=2;ctx.setLineDash([5,6]);
  ctx.beginPath();ctx.moveTo(picks[0].x/k,picks[0].y/k);ctx.lineTo(picks[1].x/k,picks[1].y/k);ctx.stroke();ctx.setLineDash([])
 }
 picks.forEach(({x,y},i)=>{
  ctx.save();ctx.translate(x/k,y/k);let tint=i?'#98f1ff':'#ffe29b';
  ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.lineWidth=5;ctx.strokeStyle='#042538';ctx.stroke();
  ctx.lineWidth=2.5;ctx.strokeStyle=tint;ctx.stroke();ctx.fillStyle=tint;
  ctx.beginPath();ctx.arc(0,0,3.5,0,Math.PI*2);ctx.fill();
  ctx.translate(x/k<32?15:-15,y/k<34?16:-16);
  ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#042538';
  ctx.font='bold 15px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,0,1);ctx.restore()
 });ctx.restore()
}
function updatePins(){
 const n=picks.length;
 hide('freeze',true);hide('retake',false);hide('undo',!n);hide('confirm',n!==2);
 id('confirm').disabled=!validPair();
 txt('direction',!n?'1 / 2 · Tap the centre of the wreath.':n===1?'2 / 2 · Tap the box snowman’s face.':validPair()?(viewTurn?'View rotated. Check both points and tap Start AR.':'Drag either point to adjust. Tap Start AR when ready.'):picks[1].x<=picks[0].x?'Check the order. Tap the wreath first, then the snowman.':'Points too close. Drag them farther apart.');
 drawPins()
}
bind('freeze',()=>{
 if(mode!=='frame')return;
 if(!video.videoWidth||video.readyState<2){txt('direction','Waiting for the camera. Tap Set view again.');return}
 resize(video.videoWidth,video.videoHeight);
 capturedPortrait=video.videoHeight>video.videoWidth;
 fc.drawImage(video,0,0,frame.width,frame.height);mode='placing';updatePins()
});
bind('undo',()=>{if(mode==='placing'){moving=null;picks.pop();updatePins()}});
addEventListener('resize',drawPins);
bind('confirm',()=>{
 if(mode!=='placing'||moving||!validPair())return;
 const [first,second]=picks;
 const dx=second.x-first.x,dy=second.y-first.y;
 // Pin both decorations without treating their height difference as camera roll.
 const scale=dx/621,slope=(dy-166*scale)/621;
 base=pose=new DOMMatrix([scale,slope,0,scale,first.x-scale*153,first.y-slope*153-scale*237]);
 // Keep feet clear of the playback bar. Compute once so panning never slides the cast.
 const bounds=room.getBoundingClientRect();
 const safeY=frame.height*Math.min(.96,(innerHeight-bounds.top-52)/bounds.height);
 floorLift=Math.max(0,(base.transformPoint({x:464,y:606}).y-safeY)/scale);
 referenceWidth=frame.width;stable=0;held=false;problem=true;loss=0;
 try{lock=new RoomLock(frame,base)}catch{lock=null}
 lastTrack=0;paused=false;helpUntil=performance.now()+1700;play();chime(12);chime(19,.14)
});
function interact(x,y){
 if(live&&(problem||held))return;
 if(time>=90){reset();return}
 let box=Spark.boxAt(x,y,time,clicks);
 const tap=pose.transformPoint({x,y});
 // The parcel faces the viewer too. Map taps through its vertical screen axes.
 if(time>=50&&time<65){
  const origin=pose.transformPoint({x:420,y:559}),z=Math.sqrt(Math.abs(pose.a*pose.d-pose.b*pose.c));
  const parcel=Spark.boxAt(420+(tap.x-origin.x)/z,559+(tap.y-origin.y)/z,time,clicks);
  if(parcel==='gift'||parcel==='lid')box=parcel;
  else if(box==='gift'||box==='lid')box='';
 }
 const index=box==='gift'||box==='lid'?5:Spark.act(time),[a,b]=Spark.targets[index];
 let actor,nearest=1;
 for(const z of actors){
  const dist=Math.hypot((tap.x-z.cx)/z.rx,(tap.y-z.cy)/z.ry);
  if(dist<=nearest){actor=z;nearest=dist}
 }
 let ok=box==='gift'||box==='lid'||(box==='snowman'&&index===3)||Math.hypot(x-a,y-b)<[66,80,80,85,87,99,140,109][index];
 if(ok&&!hits.includes(index))hits.push(index);
 clicks.push({index:ok?index:-1,kind:actor?.kind??(box==='snowman'?2:box==='gift'?1:undefined),box,x,y,time});
 clicks=clicks.filter((z,i,list)=>i>=list.length-16||(z.index>=0&&list.findIndex(v=>v.index===z.index)===i));
 if(paused)paused=false;chime(ok||box?12:7);if(ok||box){chime(16,.1);chime(19,.24)}
 update()
}
function point(e){
 const r=room.getBoundingClientRect();
 const x=(e.clientX-r.left)*room.width/r.width,y=(e.clientY-r.top)*room.height/r.height;
 return {x:Math.max(0,Math.min(room.width,x)),y:Math.max(0,Math.min(room.height,y))}
}
function tapRoom(e){
 const {x,y}=point(e);
 if(mode==='placing'){
  const k=room.width/room.getBoundingClientRect().width;
  let index=-1,limit=26*k;
  picks.forEach((p,i)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<limit){index=i;limit=d}});
  if(index<0){
   if(picks.length===2)return;
   index=picks.length;picks.push({x,y});chime(index?19:12);
   if(e.type!=='pointerdown')orientSelection();
   updatePins()
  }
  if(e.type==='pointerdown'){
   const p=picks[index];moving={id:e.pointerId,index,dx:p.x-x,dy:p.y-y};
   room.setPointerCapture(e.pointerId)
  }
 }else if(mode==='play'&&id('settings').hidden){let p=pose.inverse().transformPoint({x,y});interact(p.x,p.y)}
}
room.onpointermove=e=>{
 if(mode!=='placing'||moving?.id!==e.pointerId)return;
 const p=point(e);
 picks[moving.index]={x:Math.max(0,Math.min(room.width,p.x+moving.dx)),y:Math.max(0,Math.min(room.height,p.y+moving.dy))};
 drawPins()
};
room.onpointerup=room.onpointercancel=room.onlostpointercapture=e=>{
 if(moving?.id!==e.pointerId)return;
 moving=null;if(mode==='placing'){orientSelection();updatePins()}
};
let lastTouch=-Infinity;
room.onpointerdown=e=>{if(e.isPrimary===false||e.button!==0)return;lastTouch=performance.now();tapRoom(e)};
room.onclick=e=>{if(performance.now()-lastTouch>700)tapRoom(e)};
bind('task',()=>{
 let i=Spark.act(time);
 if(hits.includes(i)&&actors.length){
 let p=actors[Math.floor(time)%actors.length];interact(p.x,p.y)
 }else interact(...Spark.targets[i])
});
function holdLabel(){txt('hold',held?'Resume live':'Hold view');txt('align','Realign')}
bind('hold',()=>{if(!lock){reframe();return}held=!held;problem=false;loss=0;holdLabel()});
bind('tune',()=>hide('settings',!id('settings').hidden));bind('done',()=>hide('settings',true));
bind('play',()=>{if(time>=90)reset();else paused=!paused;update()});
function reset(){time=0;paused=false;hits=[];clicks=[];lastBeat=-1;update()}
bind('restart',reset);id('seek').oninput=e=>{time=+e.target.value;clicks=clicks.filter(a=>a.time<=time);hits=hits.filter(i=>clicks.some(a=>a.index===i));update()};
function update(){
 let end=time>=90,act=Spark.act(time),won=hits.includes(act);
 txt('play',end?'↻':paused?'▶':'Ⅱ');id('play').ariaLabel=end?'Replay':paused?'Play':'Pause';
 const prompt=act===5&&time>=56?'Tap Santa for a surprise':en[act];
 txt('task',end?'Replay the story':won?'✓  Tap a character to make it jump':'✦  '+prompt);
 txt('score','★ '+hits.length+' / 8');
 id('seek').value=time;$('time').textContent=Math.floor(time/60)+':'+String(Math.floor(time)%60).padStart(2,'0')
}
let referenceWidth=0,stable=0,ambient=.52;
const meter=make();meter.width=12;meter.height=9;
const light=meter.getContext('2d',{willReadFrequently:true});
function follow(now){
 if(held)return;
 if(video.readyState<2||!video.videoWidth||video.paused){problem=true;stable=0;return}
 if(now-lastTrack<(loss>1?78:30))return;
 lastTrack=now;
 const vw=video.videoWidth,vh=video.videoHeight;
 const turn=capturedPortrait&&vw>vh&&viewTurn%2?0:viewTurn;
 const w=turn%2?vh:vw,h=turn%2?vw:vh;
 if(Math.abs(w/h-frame.width/frame.height)>.02){
   resize(w,h);problem=true;stable=0
 }
 drawOriented(tc,video,turn);
 // Use the current frame even when the overlay is suppressed.
 fc.drawImage(temp,0,0);
 let m;try{m=lock?.follow(temp)}catch{m=null}
 if(!m){loss++;stable=0;problem=true;return}
 const r=frame.width/referenceWidth;
 pose=new DOMMatrix([m[0]*r,m[1]*r,m[4]*r,m[5]*r,m[2]*frame.width,m[3]*frame.width]).multiply(base);
 const centre=pose.transformPoint({x:480,y:350});
 if(centre.x<0||centre.y<0||centre.x>room.width||centre.y>room.height){
   stable=0;loss++;problem=true;return
 }
 loss=0;stable++;problem=stable<2;
 if(stable%8===2){
   light.drawImage(frame,0,0,12,9);
   const data=light.getImageData(0,0,12,9).data;
   let lum=0;for(let i=0;i<data.length;i+=4)lum+=.21*data[i]+.72*data[i+1]+.07*data[i+2];
   ambient=ambient*.72+.28*Math.min(1,lum/(108*185))
 }
}
let lastPaint=0;
function loop(now){
 requestAnimationFrame(loop);
 if(document.hidden||now-lastPaint<(mode==='home'?40:16))return;
 lastPaint=now;
 if(id('arcade').open){prev=now;return}
 if(mode==='home'){
 window.drawGlobe(cover,now/1000);return
 }
 if(mode==='frame'&&video.readyState>=2){
 if(Math.abs(video.videoWidth/video.videoHeight-room.width/room.height)>.02)resize(video.videoWidth,video.videoHeight);
 ctx.drawImage(video,0,0,room.width,room.height);return
 }
 if(mode!=='play')return;
 if(live)follow(now);
 let dt=Math.max(0,Math.min(.15,(now-prev)/1000));prev=now;
 const waiting=live&&(problem||held);
 const pick=time>=12&&time<20?0:time>=35&&time<43?1:time>=65&&time<73?2:time>=90?3:-1;
 const offer=id('offer');
 offer.hidden=waiting||pick<0||!id('settings').hidden;
 if(!offer.hidden&&offer.dataset.pick!==String(pick)){
    offer.dataset.pick=pick;
    offer.textContent=['Play Gift Catch','Play Bell Memory','Play Star Rush','Mini games & scores'][pick]
 }
 if(!paused&&!waiting&&time<90&&id('settings').hidden){
 time=Math.min(90,time+dt*+id('speed').value);
 let step=Math.floor(time/.52);if(step!==lastBeat){
 lastBeat=step;let note=[12,16,19,16,9,12,16,19,7,11,14,19,5,9,12,14][step%16];
 chime(note);if(step%4===0)chime(note-12,.025)}
 update()
 }
 let label=!live?'Photo preview':held?'Paused • View held':problem?(loss>1?'Paused • Aim at the display':'Finding display…'):now<helpUntil?'✓ Live AR started':'● Live AR';
 if(id('mode').textContent!==label)txt('mode',label);
 if(waiting)txt('task',held?'Resume live to continue':loss>17?'Can’t find the scene. Tap Realign.':'Keep the display in view');
 if(!waiting&&id('task').disabled)update();
 id('task').disabled=waiting;id('seek').disabled=waiting;id('play').disabled=waiting;
 ctx.drawImage(frame,0,0);
 if(live&&problem){actors=[];return}
 ctx.save();ctx.setTransform(pose);
 actors=Spark.draw(ctx,time,{brand:$('header img'),ambient:live?ambient:.38,hits,clicks,hints:time<90,size:+id('size').value,snow:+id('snow').value,
   floorLift:live?floorLift:0,floorSlope:live?base.b/base.a:0});ctx.restore();
 if(time<5.65||time>83){
   const rect=room.getBoundingClientRect(),bottom=id('mode').getBoundingClientRect().bottom;
   const margin=innerHeight<=540&&innerWidth>innerHeight?id('status').getBoundingClientRect().bottom:bottom;
   const u=Math.min(room.width/720,room.height/506);
   const pad=(margin+5-rect.top)*room.height/rect.height-Math.max(64*u,room.height*.145)+25*u;
   const top=(margin-rect.top)*room.height/rect.height;
   const compact=time<5.65&&(live||+id('size').value>1.3);
   ctx.save();
   if(compact){
    // The persistent header already carries the logo. Leave faces unobstructed.
    ctx.translate(room.width/2,Math.max(18*u,top+18*u));ctx.scale(u,u);
    ctx.globalAlpha=Math.min(1,time*3,Math.max(0,5.6-time)*2);
    ctx.fillStyle='#042236ed';ctx.beginPath();ctx.roundRect(-152,-16,304,32,16);ctx.fill();
    ctx.textAlign='center';ctx.font='bold 19px Georgia';ctx.fillStyle='#ffe1a1';
    ctx.fillText('InTalent IT Team presents',0,6,282)
   }else{
    ctx.translate(0,Math.max(0,pad));Spark.credits(ctx,time,$('header img'))
   }
   ctx.restore()
 }
}
id('arcade').addEventListener('close',()=>{
 prev=performance.now();hide('settings',true);
 if(mode==='play'&&live&&!held){problem=true;stable=0;lastTrack=0}
});
requestAnimationFrame(loop);
if(location.hash==='#photo')demo();
})();
