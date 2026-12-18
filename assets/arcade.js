(()=>{
'use strict';
const $=id=>document.getElementById(id),dialog=$('arcade'),panel=$('panel'),back=$('gameBack');
const games=[
 {name:'Gift Catch',short:'Catch the presents',time:'25 seconds',rules:'Drag the sleigh or tap a lane. Catch gifts for 10 points each. Coal costs 5 points. Use the arrow keys on a keyboard.'},
 {name:'Bell Memory',short:'Repeat the melody',time:'5 rounds',rules:'Watch the bells light up, then repeat the pattern in order. Each correct bell earns 5 points. A perfect round adds 10. One mistake ends that round.'},
 {name:'Star Rush',short:'Find the golden star',time:'20 seconds',rules:'Tap the gold star before it moves. Each star earns 10 points. Every third correct tap in a row adds 5. Hitting a snowflake costs 5 and breaks your streak.'}
];
const symbols=[
 '<rect x="8" y="26" width="48" height="31" rx="4" fill="#bf173c"/><rect x="4" y="18" width="56" height="13" rx="3" fill="#ff5363"/><path d="M32 18Q8 19 14 8Q20-1 32 18Q43-1 50 8Q56 19 32 18Z" stroke="#ffde83" stroke-width="5" fill="none"/><path fill="#ffe598" d="M27 17h10v40H27z"/>',
 '<circle cx="32" cy="52" r="7" fill="#c8892e"/><circle cx="32" cy="10" r="6" fill="none" stroke="#ffc557" stroke-width="4"/><path fill="#ffcd64" d="M9 45C21 39 9 12 32 12S43 39 55 45v5H9Z"/><path d="M22 35Q22 20 30 19" stroke="#fff3b9" stroke-width="5" stroke-linecap="round" fill="none"/><rect x="7" y="44" width="50" height="7" rx="3.5" fill="#f09537"/>',
 '<path d="M32 2L41 22L63 25L47 40L51 61L32 51L13 61L17 40L1 25L23 22Z" fill="#ffd35e"/><path d="M32 2L32 34L1 25L23 22Z" fill="#fff5c9"/><path d="M32 34L51 61L47 40L63 25Z" fill="#e99929"/>',
 '<path d="M32 5V59M8 18L56 46M8 46L56 18M23 10L32 18L41 10M23 54L32 46L41 54M8 29L19 24L17 14M56 35L45 40L47 50M8 35L19 40L17 50M56 29L45 24L47 14" fill="none" stroke="#b6e7fc" stroke-linecap="round" stroke-width="4"/>',
 '<path d="M8 47L3 26L24 6L47 10L60 34L46 55L17 56Z" fill="#1a2233" stroke="#9ab1c9" stroke-width="3"/><path d="M4 26L25 30L47 10L24 6Z" fill="#57687c"/><path d="M25 30L44 48L60 34L47 10Z" fill="#36495c"/>',
 '<path d="M4 11L12 42H47L60 24H23L18 11Z" fill="#d8193b"/><path d="M5 11H19L24 23H59M15 42L19 52M40 42L44 52M5 53H51Q61 53 60 44" fill="none" stroke="#ffe297" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="33" r="5" fill="#ffd578"/>'
];
const svg=n=>'<svg aria-hidden="true" viewBox="0 0 64 64">'+symbols[n]+'</svg>';
const text=(id,v)=>$(id).textContent=v;
const button=(id,label,main=false)=>'<button id="'+id+'" class="'+(main?'go':'minor')+'">'+label+'</button>';
const set=(id,fn)=>$(id).onclick=fn;
const clean=s=>typeof s==='string'?s.normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e]/g,'').trim().replace(/\s+/g,' ').slice(0,32):'';
const key=s=>clean(s).toLowerCase(),db='intalent.spark.scores.v1';
const valid=e=>e&&typeof e.id==='string'&&e.id.length<90&&clean(e.name)&&Number.isInteger(e.game)&&e.game>=0&&e.game<3&&Number.isInteger(e.score)&&e.score>=0&&e.score<=100000&&Number.isSafeInteger(e.date)&&e.date>0&&e.date<9e12;
let records=[],name='',disk=true,game=0,playing=false,stage='',endFrame=0,dispose=()=>{},sound=null;
function load(){
 try{
 const d=JSON.parse(localStorage.getItem(db)||'{}');name=clean(d.name);
 records=Array.isArray(d.rounds)?d.rounds.filter(valid):[];
 }catch{disk=false}
}
function save(){
 try{localStorage.setItem(db,JSON.stringify({name,rounds:records}));disk=true}catch{disk=false}
}
load();
const mine=()=>records.filter(r=>key(r.name)===key(name));
const best=i=>mine().reduce((n,r)=>r.game===i?Math.max(n,r.score):n,0);
const story=()=>document.body.classList.contains('playing');
const returnLabel=()=>story()?'Back to story':'Back to home';
const notice=()=>disk?'Scores stay in this browser. Use a nickname on shared devices.':'Storage is unavailable. Download your scores before closing.';
function stop(){
 playing=false;cancelAnimationFrame(endFrame);dispose();dispose=()=>{}
}
function screen(s,html,goBack=menu){
 stop();stage=s;dialog.dataset.screen=s;dialog.scrollTop=0;
 back.style.visibility=goBack?'visible':'hidden';back.onclick=goBack;
 panel.innerHTML=html;
 if(!dialog.open)dialog.showModal();
 const h=$('gameTitle');h.tabIndex=-1;h.focus({preventScroll:true})
}
function exit(){
 if(playing){confirmQuit();return}
 stop();dialog.close()
}
dialog.addEventListener('cancel',e=>{e.preventDefault();exit()});
dialog.addEventListener('close',stop);
set('leave',exit);
document.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>{
 if(!dialog.open){if(el.dataset.open==='team')team();else if(el.dataset.open==='scores')profile();else menu(el.id==='offer'?Number(el.dataset.pick):-1)}
});
function team(){
 screen('team','<div class="ag-kicker">About the team</div><h2 id="gameTitle">InTalent IT Team</h2><p>Meet the people behind The Christmas Spark.</p><ul class="ag-team">'+['Yowel','Shanika','Janani','Thilakshith','Tharindu'].map(n=>'<li>'+n+'</li>').join('')+'</ul><div class="ag-actions">'+button('goHome','Back to home',true)+'</div>',null);
 set('goHome',exit)
}
function menu(suggest=-1){
 screen('menu','<div class="ag-kicker">The Christmas Spark</div><h2 id="gameTitle">Choose a game</h2><p>'+(story()?'The story is paused. Pick any game or go back.':'Pick a game and enter your name to start.')+'</p><div class="choices">'+games.map((g,i)=>'<button data-game="'+i+'" class="choice c'+i+(i===suggest?' suggested':'')+'">'+svg(i)+'<span><b>'+g.name+'</b><small>'+g.short+'</small></span><em>'+g.time+'</em></button>').join('')+'</div><div class="ag-actions">'+button('board','My Scores')+button('resumeStory',returnLabel(),true)+'</div>',null);
 panel.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>register(+b.dataset.game));
 set('resumeStory',exit);set('board',profile)
}
function register(i){
 game=i;const g=games[i];
 screen('register','<div class="ag-kicker">'+g.time+'</div><h2 id="gameTitle">'+g.name+'</h2><p>'+g.rules+'</p><form id="join"><label for="nickname">Player name</label><input id="nickname" maxlength="32" placeholder="Enter your name" autocomplete="off" required><small id="saveNote"></small><button class="go" type="submit">Start game</button></form>');
 $('nickname').value=name;text('saveNote',notice());$('nickname').oninput=()=>$('nickname').setCustomValidity('');
 $('join').onsubmit=e=>{
   e.preventDefault();let n=clean($('nickname').value);
   if(!n){$('nickname').setCustomValidity('Please enter a name.');$('nickname').reportValidity();return}
   name=n;save();start()
 }
}
function profile(){
 const own=mine().sort((a,b)=>b.date-a.date),players=new Map();
 for(let r of records)players.set(key(r.name),clean(r.name));
 if(name)players.set(key(name),name);
 screen('scores','<h2 id="gameTitle">My Scores</h2><div class="profile-name"><label for="profilePick">Player</label><select aria-label="Select a player" id="profilePick"></select></div><p id="totals"></p><div class="personal">'+games.map((g,i)=>'<div>'+svg(i)+'<b>'+best(i)+'</b><small>'+g.name+' best</small></div>').join('')+'</div><div id="results"></div><div class="ag-actions">'+button('saveFile','Download')+button('loadFile','Import')+button('more','Play a game',true)+'</div><input type="file" accept=".json,application/json" id="restore" hidden><small role="status" id="fileNote"></small><div class="ag-actions">'+button('goHome',returnLabel())+'</div>');
 for(let [k,n] of players)$('profilePick').add(new Option(n,k));$('profilePick').value=key(name);

 $('profilePick').onchange=e=>{name=players.get(e.target.value);save();profile()};
 if(!players.size)panel.querySelector('.profile-name').hidden=true;
 text('totals',own.length?own.length+(own.length===1?' game played  ·  ':' games played  ·  ')+own.reduce((a,r)=>a+r.score,0)+' total points':'No scores yet. Finish a game to save your first score.');
 if(own.length){
 let history=document.createElement('table');history.innerHTML='<thead><tr><th>Game</th><th>Played</th><th>Points</th></tr></thead>';
 let body=history.createTBody();for(let r of own){
 const row=body.insertRow();row.insertCell().textContent=games[r.game].name;row.insertCell().textContent=new Date(r.date).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});row.insertCell().textContent=r.score}
 $('results').append(history)
 }
 text('fileNote',notice());$('saveFile').disabled=!own.length;
 const backup=()=>JSON.stringify({version:1,rounds:own});
 const transfer=document.createElement('details');
 transfer.className='ag-transfer';
 transfer.innerHTML='<summary>Copy or paste scores</summary><label for="transferText">Copy your results or paste a backup here.</label><textarea id="transferText" rows="3" spellcheck="false" maxlength="2000000"></textarea><div class="ag-actions">'+button('copyBackup','Copy')+button('pasteBackup','Import text')+'</div><small id="copyStatus" role="status"></small>';
 $('fileNote').after(transfer);
 const area=$('transferText');if(own.length)area.value=backup();
 set('copyBackup',async()=>{
  area.focus();area.select();
  try{if(!area.value.trim())throw Error();await navigator.clipboard.writeText(area.value);text('copyStatus','Copied. Paste this into My Scores on your other device.')}
  catch{text('copyStatus',area.value?'Use Copy on the selected text.':'No scores to copy yet.')}
 });
 set('pasteBackup',()=>{try{restore(area.value)}catch{text('copyStatus','Paste the complete backup text and try again.')}});
 set('saveFile',()=>{
   let url=URL.createObjectURL(new Blob([backup()],{type:'application/json'}));
   let link=document.createElement('a');link.href=url;link.download='Christmas-Spark-Scores.json';panel.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
 });
 set('loadFile',()=>$('restore').click());
 $('restore').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   try{
     if(f.size>2000000)throw Error();restore(await f.text())
   }catch{if($('fileNote'))text('fileNote','Choose a Christmas Spark scores JSON file.')}
 };
 function restore(raw){
     const data=JSON.parse(raw);
     if(stage!=='scores')return;
     if(data.version!==1||!Array.isArray(data.rounds)||!data.rounds.length||!data.rounds.every(valid))throw Error();
     const seen=new Set(records.map(r=>r.id));let n=0;
     for(let r of data.rounds)if(!seen.has(r.id)){
       records.push({id:r.id,name:clean(r.name),game:r.game,score:r.score,date:r.date});n++;seen.add(r.id)
     }
     name=clean(data.rounds[0].name);save();profile();text('fileNote',(n===1?'1 new result imported. ':n+' new results imported. ')+notice())
 }
 set('more',menu);set('goHome',exit)
}
function finish(score){
 if(!playing)return;
 const previous=best(game),before=mine().filter(r=>r.game===game).length;
 const date=Date.now();records.push({id:date.toString(36)+'-'+Math.random().toString(36).slice(2),name,game,score,date});save();
 screen('result','<div class="medal">'+svg(game)+'</div><div class="ag-kicker">'+games[game].name+'</div><h2 id="gameTitle">Game complete</h2><p id="winner"></p><div class="points">'+score+' <small>points</small></div><p id="best"></p><small id="saved"></small><div class="ag-actions">'+button('repeat','Play again')+button('seeScores','My Scores')+button('againMenu','All games')+button('returnGame',returnLabel(),true)+'</div>');
 text('winner',name);text('best',before&&score>previous?'New personal best!':'Personal best · '+best(game));
 text('saved',disk?'Saved in this browser.':notice());
 set('repeat',()=>register(game));set('againMenu',menu);set('seeScores',profile);set('returnGame',exit)
}
let paused=false;
function confirmQuit(){
 if(!playing)return;paused=true;$('pauseSheet').hidden=false;$('continueRound').focus()
}
function tone(n){
 if(!sound||sound.state!=='running'||$('sound').getAttribute('aria-pressed')!=='true')return;
 let osc=sound.createOscillator(),g=sound.createGain();osc.frequency.value=[523,659,784,988][n];g.gain.value=.055;g.gain.exponentialRampToValueAtTime(.001,sound.currentTime+.36);osc.connect(g);g.connect(sound.destination);osc.start();osc.stop(sound.currentTime+.4)
}
function start(){
 screen('play','<div class="ag-hud"><h2 id="gameTitle">'+games[game].name+'</h2><span id="timer"></span><b id="tally">0 pts</b></div><div id="field"></div><div id="tip" role="status"></div><div id="pauseSheet" hidden><strong>Game paused</strong><p>Leaving now discards this round.</p><div class="ag-actions">'+button('quitRound','Leave game')+button('continueRound','Continue',true)+'</div></div>',confirmQuit);
 back.textContent='Pause';playing=true;paused=false;
 if($('sound').getAttribute('aria-pressed')==='true'){
   const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){sound??=new Audio();sound.resume()}
 }
 let last=performance.now(),age=0,score=0,keys=()=>{},tick=()=>{};
 const field=$('field');
 const add=n=>{score=Math.max(0,score+n);text('tally',score+' pts')};
 const keydown=e=>{if(!paused&&!e.repeat)keys(e)};
 function visibility(){if(document.hidden&&playing)confirmQuit()}
 document.addEventListener('visibilitychange',visibility);document.addEventListener('keydown',keydown);
 dispose=()=>{document.removeEventListener('keydown',keydown);document.removeEventListener('visibilitychange',visibility);back.textContent='Back'};
 set('continueRound',()=>{last=performance.now();paused=false;$('pauseSheet').hidden=true;$('gameTitle').focus({preventScroll:true})});
 set('quitRound',()=>menu());
 const end=()=>finish(score);
 if(game===0){
   field.className='catch';
   field.innerHTML='<div class="runners">'+Array.from({length:5},(_,i)=>'<button aria-label="Lane '+(i+1)+'"></button>').join('')+'</div><div id="sleigh">'+svg(5)+'</div>';
   text('tip','Move the sleigh · Gifts +10 · Coal −5');
   let lane=2,next=.2,index=0,drops=[],swipe=false;
   function move(l){if(paused)return;lane=Math.max(0,Math.min(4,l));$('sleigh').style.left=(10+lane*20)+'%'}
   function point(e){let r=field.getBoundingClientRect();move(Math.floor((e.clientX-r.left)*5/r.width))}
   field.onpointerdown=e=>{swipe=true;field.setPointerCapture(e.pointerId);point(e)};
   field.onpointermove=e=>{if(swipe)point(e)};
   field.onpointercancel=field.onpointerup=()=>swipe=false;
   field.querySelectorAll('button').forEach((b,i)=>b.onclick=e=>{if(e.detail===0)move(i)});
   keys=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(lane+(e.key==='ArrowRight'?1:-1))}};
   tick=()=>{
     text('timer',Math.max(0,Math.ceil(25-age))+'s');
     if(age>=25){end();return}
     if(age>=next&&age<23.5){
       let l=Math.floor(Math.random()*5),bad=++index%4===0,el=document.createElement('div');
       el.className='drop';el.innerHTML=svg(bad?4:0);el.style.left=(10+l*20)+'%';field.append(el);
       drops.push({l,bad,el,at:age,duration:1.94-age*.024});next=age+.88-age*.012
     }
     drops=drops.filter(o=>{
       let f=(age-o.at)/o.duration;o.el.style.top=(6+78*f)+'%';
       if(f<1)return true;
       if(lane===o.l){add(o.bad?-5:10);tone(o.bad?0:3);$('sleigh').animate([{opacity:.35},{opacity:1}],{duration:240})}
       o.el.remove();return false
     })
   }
 }else if(game===1){
   field.className='bells';
   field.innerHTML=Array.from({length:4},(_,i)=>'<button aria-label="Bell '+(i+1)+'">'+svg(1)+'<b>'+(i+1)+'</b></button>').join('');
   const bells=[...field.children];let round=0,pattern=[],pos=0,when=.35,lit=-1,off=0,step='new';
   function light(i){clear();lit=i;bells[i].classList.add('lit');tone(i);off=age+.36}
   function clear(){if(lit>=0)bells[lit].classList.remove('lit');lit=-1}
   function input(i){
     if(paused||step!=='listen')return;
     light(i);
     if(i!==pattern[pos]){text('tip','Almost! The next bell was '+(pattern[pos]+1)+'.');step='new';when=age+1.25;return}
     add(5);pos++;
     if(pos===pattern.length){add(10);text('tip','Perfect round! +10 bonus');step='new';when=age+1}
     else text('tip','Your turn · '+pos+' of '+pattern.length)
   }
   bells.forEach((b,i)=>b.onclick=()=>input(i));keys=e=>{if(/^[1-4]$/.test(e.key))input(+e.key-1)};
   tick=()=>{
     if(age>=off)clear();
     if(age<when)return;
     if(step==='new'){
       if(round===5){end();return}
       round++;text('timer',round+' / 5');
       pattern=Array.from({length:round+1},()=>Math.floor(Math.random()*4));pos=0;
       text('tip','Watch the bells · '+pattern.length+' notes');step='watch';when=age+.59
     }else if(step==='watch'){
       if(pos<pattern.length){light(pattern[pos++]);when=age+.68}
       else{pos=0;step='listen';text('tip','Your turn · Repeat the pattern')}
     }
   }
 }else{
   field.className='rush';let active=-1,until=0,streak=0;
   field.innerHTML=Array.from({length:9},()=>'<button></button>').join('');
   const squares=[...field.children];
   function spin(){
     let i=active;while(i===active)i=Math.floor(Math.random()*9);active=i;until=age+1.48-age*.037;
     squares.forEach((b,k)=>{b.innerHTML=svg(i===k?2:3);b.ariaLabel=(i===k?'Star ':'Snowflake ')+(k+1);b.classList.toggle('lit',k===i)})
   }
   function tap(i){
     if(paused||active<0)return;
     if(i===active){streak++;add(10+(streak%3===0?5:0));tone(streak%4);text('tip',streak%3===0?'Streak bonus +5':'Streak · '+streak)}
     else{add(-5);streak=0;text('tip','Snowflake! −5 points')}
     spin()
   }
   squares.forEach((b,i)=>b.onclick=()=>tap(i));keys=e=>{if(/^[1-9]$/.test(e.key))tap(+e.key-1)};
   text('tip','Tap the gold star · Skip the snowflakes');
   tick=()=>{
     text('timer',Math.max(0,Math.ceil(20-age))+'s');
     if(age>=20){end();return}
     if(age>=until){streak=0;spin()}
   }
 }
 function frame(now){
   if(!playing)return;
   if(!paused&&!document.hidden){age+=Math.max(0,(now-last)/1000);tick()}
   last=now;if(playing)endFrame=requestAnimationFrame(frame)
 }
 tick();endFrame=requestAnimationFrame(frame)
}
})();
