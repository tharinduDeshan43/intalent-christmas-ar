// The Christmas Spark • scene coordinates match the full 960 × 723 room.
window.Spark=(()=>{
 const targets=[[153,237],[358,226],[498,234],[774,403],[521,477],[420,525],[817,199],[480,177]];
 const beats=[0,10,20,30,42,51,66,78,90];
 const giftTime=events=>Math.min(56,events.find(a=>a.index===5)?.time??56);
 function boxAt(x,y,t,events){
   if(x>=695&&x<=853&&y>=332&&y<=575)return 'snowman';
   if(x>=97&&x<=204&&y>=385&&y<=522)return 'sign';
   if(t<50||t>=65)return '';
   if(x>=326&&x<=515&&y>=368&&y<=586)return 'gift';
   if(t>=giftTime(events)&&x>214&&x<425&&y>250&&y<462)return 'lid';
   return '';
 }
 const act=t=>Math.min(7,beats.filter(n=>t>=n).length-1);
 const {PI,sin,cos,abs,pow}=Math,tau=2*PI,clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,f)=>a+(b-a)*f,ease=x=>(x=clamp(x),x*x*(3-2*x)),rnd=i=>((sin(i*765.434+43)*74579)%1+1)%1;

 const images=['assets/elf-frames.png','assets/santa-frames.png','assets/snow-frames.png','assets/parcel-frames.png'].map(src=>{const img=new Image();img.src=src;return img});
 const ready=Promise.all(images.map(im=>im.decode()));ready.catch(()=>{});
 const cache=new Map();
 const frames=[
 [[120,0,190,510,204,500],[435,0,267,509,550,499],[788,0,325,509,947,496],[1158,0,378,504,1350,436],[0,512,421,509,204,941],[422,512,333,510,580,1015],[786,512,320,510,949,1013],[1200,512,308,510,1338,1013]],
 Array.from({length:8},(_,i)=>[384*(i%4),i>3?512:0,384,512,384*(i%4)+202,i>3?1008:496]),
 [[0,0,615,619,304,609],[633,0,621,619,949,609],[0,630,600,624,244,1242],[614,630,640,624,991,1243]]
 ];
 function renderPose(kind,i){
   const key=kind*16+i;
   if(cache.has(key))return cache.get(key);
   const img=images[kind];if(!img.naturalWidth)return null;
   const [sx,sy,sw,sh,cx,cy]=frames[kind][i],layer=document.createElement('canvas');layer.width=sw;layer.height=sh;
   const l=layer.getContext('2d');
   l.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);
   l.globalCompositeOperation='source-atop';
   const rim=l.createLinearGradient(0,0,sw,0);
   rim.addColorStop(0,'#5882ff88');rim.addColorStop(.27,'#6788ff30');rim.addColorStop(.55,'#ff9b5608');rim.addColorStop(.82,'#bf178229');rim.addColorStop(1,'#fe579e72');
   l.fillStyle=rim;l.fillRect(0,0,sw,sh);
   let pose={layer,x:sx-cx,y:sy-cy};cache.set(key,pose);return pose
 }
 function credits(c,t,logo){
   // Screen-space titles never roll with the room.
   const end=t>83,age=end?t-83:t;
   if(!end&&t>5.6)return;
   const w=c.canvas.width,h=c.canvas.height,u=Math.min(w/720,h/506);
   c.save();c.translate(w/2,Math.max(64*u,h*.145));c.scale(u,u);
   c.globalAlpha=ease(age/.6)*(end?1:1-ease((age-4.65)/.95));
   const veil=c.createLinearGradient(0,-80,0,124);
   veil.addColorStop(0,'#04132300');veil.addColorStop(.34,'#031124c7');veil.addColorStop(.68,'#031124bf');veil.addColorStop(1,'#04132300');
   c.fillStyle=veil;c.fillRect(-w/u/2,-80,w/u,204);
   c.fillStyle='#fffffffa';c.beginPath();c.roundRect(-84,-25,168,38,7);c.fill();
   if(logo?.naturalWidth)c.drawImage(logo,-75,-19,150,26);
   c.textAlign='center';c.shadowColor='#000';c.shadowBlur=4;c.fillStyle='#ffe1a1';
   c.font='bold 22px Georgia';c.fillText(end?'Merry Christmas from the InTalent IT Team':'InTalent IT Team presents',0,42,590);
   if(end){c.fillStyle='white';c.font='600 19px Arial';c.fillText('Yowel   /   Shanika   /   Janani   /   Thilakshith   /   Tharindu',0,69,600)}
   c.restore()
 }
 function draw(c,t,opt={}){
   const {hits=[],clicks=[],hints=false,size=1,snow=1,ambient=.42}=opt,sec=act(t),q=(a,b)=>ease((t-a)/(b-a)),on=i=>hits.includes(i),actors=[];
   const gold='#ffc36a',ice='#8ee6ff',warm='#ffe8b3',rose='#fa8baa',mint='#8bfadb';
   const at=(x,y,s=1,r=0)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s,s)},pop=()=>c.restore();
   function dot(x,y,r,col,h=r){c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=col;c.fill()}
   function pool(x,y,w,h,col,strength=.5,blend='lighter'){
     if(w<.02||h<.02||strength<=0)return;
     c.save();c.globalCompositeOperation=blend;c.globalAlpha*=clamp(strength);
     c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);
     g.addColorStop(0,col);g.addColorStop(.33,col+'82');g.addColorStop(.72,col+'21');g.addColorStop(1,col+'00');dot(0,0,1,g);pop()
   }
   function bulb(x,y,r,col=gold,power=1){
     if(r<=0)return;
     if(!cache.has(col)){
       let tile=document.createElement('canvas');tile.width=tile.height=64;
       let cx=tile.getContext('2d'),g=cx.createRadialGradient(32,32,0,32,32,32);
       g.addColorStop(0,'#ffffff');g.addColorStop(.09,'#fff5dd');g.addColorStop(.14,col+'db');g.addColorStop(.31,col+'49');g.addColorStop(.6,col+'18');g.addColorStop(1,col+'00');
       cx.fillStyle=g;cx.fillRect(0,0,64,64);cache.set(col,tile)
     }
     c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=clamp(power);
     c.drawImage(cache.get(col),x-6*r,y-6*r,12*r,12*r);pop()
   }
   function motes(x,y,f,col=gold,d=86,n=37){
     if(f<0||f>1)return;at(x,y);c.globalAlpha*=1-f*f;
     for(let i=0;i<n;i++){
       const theta=tau*rnd(i+12),v=d*(.36+rnd(i+4)),l=v*(1-(1-f)**2);
       let px=cos(theta)*l,py=sin(theta)*l+f*f*70;
       const r=.65+1.15*rnd(i+5);
       if(i%7===0)bulb(px,py,r,col);else dot(px,py,r,col)
     }
     pop()
   }
   // Keep each foot attached to the tracked scene. The artwork and its touch
   // region share one screen-space scale, even when the tracker estimates roll.
   const world=c.getTransform(),inverse=world.inverse();
   const zoom=Math.sqrt(Math.abs(world.a*world.d-world.b*world.c));
   const screen=(x,y)=>world.transformPoint({x,y});
   function upright(p,s=1){
     c.save();c.setTransform(zoom*s,0,0,zoom*s,p.x,p.y)
   }
   const floorOffset=(x,y)=>ease((y-463)/75)*((opt.floorLift||0)+(opt.floorSlope||0)*(x-464));
   function figure(kind,i,x,y,height,dir=1,ground=y,fade=1){
     if(height<1)return;const sprite=renderPose(kind,i);if(!sprite)return;
     let click=-9;for(let e of clicks)if(e.kind===kind&&e.time<=t)click=e.time;
     const p=clamp((t-click)/.8),leap=4*p*(1-p);
     const H=height*size,unit=H/[490,481,610][kind],offset=floorOffset(x,ground);
     const foot=screen(x,y-offset),shadow=screen(x,ground-offset);
     foot.y-=H*zoom*leap*.16;
     const cx=foot.x,cy=foot.y-H*zoom*.5,centre=inverse.transformPoint({x:cx,y:cy});
     actors.push({kind,x:centre.x,y:centre.y,r:H*.48,cx,cy,rx:H*zoom*(kind===2?.4:.32),ry:H*zoom*.55});
     const above=Math.max(0,ground-y+H*leap*.16),a=H*(kind===2?.31:.23);
     upright(shadow);c.globalAlpha*=fade;
     pool(2,0,a*1.95,a*.35,'#0a0211',.8/(1+above*.05),'multiply');
     pool(1,0,a,a*.15,'#040209',.95/(1+above*.24),'multiply');
     pool(15,0,a*1.9,a*.37,'#ff974c',.12);pop();
     upright(foot,unit);c.scale(dir,1);
     c.globalAlpha*=fade;
     const {layer}=sprite;
     c.drawImage(layer,sprite.x,sprite.y);
     if(ambient<.5&&!opt.globe){
       c.globalCompositeOperation='multiply';c.globalAlpha*=.15;
       c.drawImage(layer,sprite.x,sprite.y)
     }
     pop();return foot
   }
   const wave=f=>[0,0,1,2,3,4,3,4,3,4,5,2,1,0,0,0,0,7,7,7,7,6,6,6,0,0][Math.floor(f*4.8)%26];
   if(opt.globe){
     figure(0,sin(t)>.6?7:0,172,360,147);
     figure(2,0,376,362,130);
     figure(1,wave(t),268,380,199);return
   }
   function route(segments,time=t){
     let a=segments[0];
     for(let b of segments.slice(1)){
       if(time<=b[0]){
         const f=clamp((time-a[0])/(b[0]-a[0])),p=ease(f),jump=4*f*(1-f)*(b[4]||0);
         let floor=lerp(a[2],b[2],p);
         return [lerp(a[1],b[1],p),floor-jump,lerp(a[3],b[3],p),f,b[1]-a[1],floor,jump]
       }
       a=b
     }
     return [a[1],a[2],a[3],1,0,a[2],0]
   }
   function comet(keys,col){
     if(t<keys[0][0]||t>keys.at(-1)[0])return;
     for(let k=20;k>=0;k--){
       const [x,y]=route(keys,t-k*.026);
       if(!k){bulb(x,y,5,col);pool(x,y,45,11,col,.23)}
       else dot(x+sin(27*t+k)*k*.26,y+sin(19*t+k)*k*.18,(21-k)*.079,k%2?col:warm)
     }
   }

   function present(x,y,scale,lid){
     if(!images[3].naturalWidth||scale<.015)return;
     upright(screen(x,y),scale);pool(0,0,122,20,'#0a0310',.9,'multiply');
     pool(0,-24,128,85,gold,.15+.38*lid);
     c.drawImage(images[3],75,100,786,735,-75,-140,150,143);
     if(lid>.01){
       pool(0,-120,94,36,gold,.78*lid);
       pool(0,-175,68,116,warm,.36*lid)
     }
     if(lid<1){
       at(-102*lid,-100-lid*48-410*lid*(1-lid),1,-.78*lid);
       c.globalAlpha*=1-ease((lid-.62)/.38);
       c.drawImage(images[3],905,246,805,600,-79,-98,158,104);pop()
     }
     pop()
   }
   const recent=k=>t-(clicks.findLast?.(e=>e.index===k)?.time??-10);
   const flash=k=>clamp(1-recent(k)/2);
   function garland(points,f,col,step){
     for(let i=1;i<points.length;i++){
       let [x,y]=points[i-1],[X,Y]=points[i],n=Math.ceil(Math.hypot(X-x,Y-y)/step);
       for(let j=0;j<n;j++){
         let a=j/n;if((i-1+a)/(points.length-1)>f)return;
         const phase=t*3.7+i*5+j;
         bulb(lerp(x,X,a),lerp(y,Y,a),1.55+.48*sin(phase),j%4?col:warm,.75+.23*sin(phase))
       }
     }
   }
   c.save();
   const portal=1-q(8,10);
   if(portal>0){
     pool(153,236,73,76,gold,portal*(.24+.55*flash(0)));
     for(let i=0;i<24;i++){
       let a=i*tau/24;
       bulb(153+24*cos(a),236+23*sin(a),portal*(1.6+.7*sin(i+t*4)),i%3?gold:ice)
     }
   }
   comet([[0,150,450,0],[1.8,249,357,0,53],[3.5,153,236,0,75]],warm);
   motes(153,237,(t-3.4)/1.65,warm);
   for(let j=0;j<2;j++){
     let x=j?498:359,y=j?168:149,col=j?ice:gold,f=on(j+1)?1:q(10+j*10,18+j*10);
     pool(x,y+86,83,116,col,.16*f+.18*flash(j+1));
     for(let k=0;k<5;k++){
       let r=17+7*k,Y=y+34+k*24;
       for(let n=0;n<=10;n++){
         const a=n/10;
         if((k+a)/5>f)continue;
         bulb(x-r+2*r*a,Y+4*sin(PI*a),1.4+.36*sin(n+t*3+k),n%3?col:warm)
       }
     }
     if(f>.95)bulb(x,y,4+.6*sin(t*3),col)
   }
   comet([[29,498,166,0],[31,657,192,0,55],[32,774,405,0,12]],ice);
   if(t>41)for(const [i,[x,y]] of [[521,448],[495,481],[543,479],[512,516],[553,509]].entries()){
     const power=q(41+i*.67,42+i*.67)*(.67+.28*sin(t*4+i));
     pool(x,y,35,35,rose,power*.6);if(power>0)bulb(x-7,y-8,power*2.8,gold)
   }
   comet([[43,520,441,0],[44.5,493,481,0,84],[46,555,505,0,101],[48,517,436,0,79],[51,420,450,0,108]],gold);
   const wall=[[815,75],[778,171],[795,186],[773,228],[793,248],[759,314],[780,337],[840,345],[872,329],[828,247],[857,232],[835,179],[833,150],[815,75]];
   if(t>65){
     const f=on(6)?1:q(66,75);
     garland(wall,f,gold,10);pool(820,221,122,215,gold,.17*f);
     if(f>.98){bulb(815,75,5,gold);pool(815,75,60,8,gold,.31)}
     comet([[65,445,408,0],[67,815,75,0,100],[70,768,320,0,15],[73,868,327,0,58],[76,815,75,0,33]],warm)
   }
   if(t>70){
     const power=q(70,78);
     for(let x=55;x<950;x+=49){
       let y=42+58*rnd(x);
       const z=power*(1.3+.6*sin(x+t*2));
       bulb(x,y,z,warm);pool(x,y,23,72,gold,z*.09)
     }
   }
   const elfPath=[
     [0,296,582,207],[3.35,296,582,207],[4.85,153,270,87,118],[6.35,153,270,87],[7.7,244,492,144,94],
     [10.9,244,492,144],[11.96,358,292,103,100],[14.1,358,292,103],[14.85,329,244,89,60],
     [16.25,329,244,89],[17,374,210,87,56],[18.1,374,210,87],[18.8,356,163,92,59],
     [20.8,356,163,92],[22.05,497,302,99,107],[23.8,497,302,99],[24.6,468,256,88,63],[26,468,256,88],[26.7,517,217,88,72],
     [27.9,517,217,88],[28.7,496,174,86,46],[31.6,496,174,86],[33,583,348,106,70],
     [34.45,583,348,106],[35.72,591,546,169,82],[41.8,591,546,169],[42.7,520,442,126,85],[44,520,442,126],[44.8,493,483,111,63],
     [46,493,483,111],[46.75,554,504,116,69],[47.9,554,504,116],[48.84,517,435,122,91],
     [49.43,517,435,122],[50.7,275,548,175,131],[66.8,275,548,175],[68,235,486,122,73],
     [70.7,235,486,122],[72,355,294,98,92],[73.7,355,294,98],[74.9,498,302,97,99],[76.2,498,302,97],[77.74,296,601,208,79],[90,296,601,208]
   ];
   let [ex,ey,eh,phase,dx,floor,lift]=route(elfPath);
   if(on(0)&&t<4)eh=Math.max(eh,65*ease(recent(0)*2.4));
   if(on(4)&&recent(4)<1.25)ey-=35*abs(sin(recent(4)*PI/1.25));
   let ef=lift>0?[1,2,2,3,3,4,4,5,6][Math.min(8,Math.floor(phase*9))]:((t>8&&t<11)||(t>36&&t<39)||(t>52&&t<54)||(t>64&&t<67)||t>79&&t<83?7:0);
   if(t<50){
     const retreat=q(48,50),walk=q(5.6,9.2);
     const sx=468-69*walk+21*retreat,ground=591-18*walk-14*retreat;
     let frameNo=wave(t+.48);
     for(const e of clicks)if(e.kind===1&&t-e.time<2)frameNo=wave(t-e.time+.42);
     pool(sx,ground-110,117,156,gold,.09+.35*retreat);
     figure(1,frameNo,sx,ground-104*sin(PI*retreat),lerp(253,211,walk)*(1-retreat),1,ground,1-retreat);
     motes(420,445,(t-49.6)/1.95,gold,109,42);
   }
   {
     let [x,y,h,f,move,ground,air]=route([[0,658,577,175],[8.25,658,577,175],[9.4,716,547,164,61],[19.4,716,547,164],[20.5,649,563,168,49],[29.9,649,563,168],[31.6,774,465,112,99],[34.4,774,465,112],[35.54,717,541,156,96],
     [38.3,717,541,156],[39,698,560,171,28],[46.25,698,560,171],[47.2,640,558,176,58],[51,640,558,176],[52,675,557,169,43],
     [66.7,675,557,169],[67.7,746,531,144,81],[70.8,746,531,144],[71.9,774,453,112,77],[76,774,453,112],[77.5,660,583,177,117],[90,660,583,177]]);
     let throwTime=t-(t<19?11.6:t<31?23.7:36.4);
     for(const a of clicks)if((a.box==='snowman'||a.index===3||a.kind===2)&&t-a.time<2.5)throwTime=t-a.time;
     const si=throwTime<0||throwTime>2.25?0:throwTime<.58?1:throwTime<.98?2:3;
     const foot=figure(2,si,x,y,h,1,ground);
     const flight=(throwTime-.98)/1.24;
     if(foot&&flight>0&&flight<1){
       const start=inverse.transformPoint({x:foot.x-h*size*zoom*.39,y:foot.y-h*size*zoom*.88});
       const X=lerp(start.x,355,flight),Y=lerp(start.y,289,flight)-490*flight*(1-flight);
       dot(X,Y,10,(()=>{let g=c.createRadialGradient(X-3,Y-3,0,X,Y,11);g.addColorStop(0,'#fff');g.addColorStop(1,'#87a7c1');return g})())
     }
     motes(355,289,(flight-1)*1.8,ice,69,46)
   }
   const opening=giftTime(clicks),lid=q(opening,opening+.67);
   if(t>50&&t<65){
     const p=Math.max(q(50,51),lid)*(1-q(60,62));
     present(420,559,p,lid);
     motes(420,432,(t-opening)/2.25,gold,115,62)
   }
   if(t>=opening+.22){
     const since=t-opening-.22,k=ease(since/1.36),ground=459+146*q(59.6,61.75);
     let index=wave(since);if(t>72&&t<77)index=6;if(t>84.5)index=7;
     for(let a of clicks)if(a.kind===1&&t-a.time<2)index=wave(t-a.time+.3);
     const sx=420+58*q(59.6,61.75);
     pool(sx,ground-133,137,176,gold,.13+.34*(1-k));
     figure(1,index,sx,ground-32*sin(PI*k),k*(167+94*q(59.6,61.75)),1,ground,k)
   }
   figure(0,t<3.35?7:ef,ex,ey,eh,lift>0&&dx<0?-1:1,floor);
   if(t>76){
     for(let i=0;i<16;i++)motes(110+rnd(i+6)*750,75+rnd(i+15)*186,(t-76-i*.79)/1.95,[gold,mint,rose][i%3],104,56);
     if(t<83){
       upright(screen(480,195));c.globalAlpha=ease((t-76)/1.4)*(1-q(82,83));
       pool(0,0,335,111,'#071022',.93,'multiply');
       c.font='italic bold 57px Georgia';c.textAlign='center';c.shadowColor='#321907';c.shadowBlur=9;c.fillStyle='#ffead1';c.fillText('Merry Christmas',0,10);
       c.font='600 15px Arial';c.fillStyle=warm;c.fillText('I N T A L E T   P V T   L T D',0,45);pop()
     }
   }
   for(let a of clicks.slice(-12)){
     let f=(t-a.time)/2;if(f<0||f>1)continue;
     if(a.box==='sign')present(152,484,.55*ease(f*9)*(1-ease((f-.67)/.33)),ease(f*3));
     motes(a.x,a.y,f,a.index===3?ice:gold,a.index===7?177:68,a.index===7?68:22);
     if(a.box==='gift'||a.box==='lid'||a.index===5)pool(420,438,95,175,gold,.62*(1-f))
   }
   if(hints&&!on(sec)&&t<83){
     const [x,y]=targets[sec];const pulse=(t*.83)%1;
     pool(x,y,52,52,gold,.15);at(x,y);c.globalAlpha=.83*(1-pulse);
     c.strokeStyle='#ffe7bd';c.lineWidth=1.6;c.beginPath();c.arc(0,0,19+19*pulse,0,tau);c.stroke();pop();
     bulb(x+16*cos(t*2.5),y+16*sin(t*2.5),2.4,warm)
   }
   for(let i=0;i<96*snow;i++){
     const z=rnd(i+900),x=rnd(i+65)*960+sin(t*.52+i)*15,y=(rnd(i+420)*723+t*(7+34*z))%723;
     c.globalAlpha=.17+.46*z;dot(x,y,.5+z*z*1.56,'#fcfdff');if(z>.94)pool(x,y,6,6,ice,.36)
   }
   pop();return actors
 }
 return {targets,beats,act,draw,boxAt,credits,ready}
})();
