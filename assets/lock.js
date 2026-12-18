// Template matching against the same reference each time prevents accumulated drift.
window.RoomLock=function(frame,base){
 const w=3*Math.round(104*Math.min(1,frame.width/frame.height)),h=Math.round(frame.height*w/frame.width),buf=document.createElement('canvas');
 buf.width=w;buf.height=h;
 const c=buf.getContext('2d',{willReadFrequently:true}),gray=new Float32Array(w*h),points=[];
 function read(src){
 c.drawImage(src,0,0,w,h);const pix=c.getImageData(0,0,w,h).data;
 for(let i=0;i<w*h;i++)gray[i]=(pix[i*4]+pix[i*4+1]*2+pix[i*4+2])*.25;
 }
 read(frame);
 for(let y=11;y<h-10;y+=Math.ceil((h-20)/5))for(let x=11;x<w-10;x+=34){
 let best=0,p;
 for(let v=y;v<Math.min(y+(h-20)/5,h-10);v+=3)for(let u=x;u<Math.min(x+34,w-10);u+=3){
 let xx=0,yy=0,xy=0;
 for(let j=v-4;j<=v+4;j+=2)for(let i=u-4;i<=u+4;i+=2){
 let k=j*w+i,a=gray[k+1]-gray[k-1],b=gray[k+w]-gray[k-w];xx+=a*a;yy+=b*b;xy+=a*b}
 let score=(xx*yy-xy*xy)/(xx+yy+1);
 if(score>best){best=score;p={x:u,y:v}}}
 if(best<620)continue;
 if(base){
   const spot=base.inverse().transformPoint({x:p.x*frame.width/w,y:p.y*frame.width/w});
   if(spot.x<0||spot.x>960||spot.y<20||spot.y>685)continue;
 }
 let arr=[],sum=0,sq=0;
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){let z=gray[(p.y+j)*w+p.x+i];sum+=z;sq+=z*z;arr.push(z)}
 const norm=Math.sqrt(sq-sum*sum/121);
 if(norm>70)points.push({...p,arr:Float32Array.from(arr,z=>(z-sum/121)/norm)})
 }
 // Reproject the camera into the calibrated view before comparing patches.
 // A second resolution provides a wide search when a quick pan skips frames.
 const smallW=w/3,smallH=Math.floor(h/3),small=new Float32Array(smallW*smallH);
 function reduce(){
   for(let y=0;y<smallH;y++)for(let x=0;x<smallW;x++){
     let k=3*(y*w+x),s=0;
     for(let j=0;j<3;j++,k+=w)s+=gray[k]+gray[k+1]+gray[k+2];
     small[y*smallW+x]=s/9
   }
 }
 reduce();
 const wide=[];
 for(const p of points){
   let x=Math.round((p.x-1)/3),y=Math.round((p.y-1)/3),v=[],s=0,z=0;
   if(x<4||x>=smallW-4||y<4||y>=smallH-4)continue;
   for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
     let g=small[(y+j)*smallW+x+i];v.push(g);s+=g;z+=g*g
   }
   let norm=Math.sqrt(z-s*s/81);
   if(norm>58)wide.push({x,y,patch:Float32Array.from(v,n=>(n-s/81)/norm)})
 }
 function broadSearch(radius){
   reduce();let found=[];
   for(const p of wide){
     let best=.72,win=null;
     for(let y=Math.max(4,p.y-radius);y<=Math.min(smallH-5,p.y+radius);y++){
       for(let x=Math.max(4,p.x-radius);x<=Math.min(smallW-5,p.x+radius);x++){
         let sum=0,sq=0,dot=0,k=0;
         for(let j=-4;j<=4;j++){
           let start=(y+j)*smallW+x-4;
           for(let i=start;i<start+9;i++){let g=small[i];sum+=g;sq+=g*g;dot+=g*p.patch[k++]}
         }
         let score=dot/Math.sqrt(sq-sum*sum/81+1);
         if(score>best){best=score;win={x:3*p.x+1,y:3*p.y+1,u:3*x+1,v:3*y+1}}
       }
     }
     if(win)found.push(win)
   }
   let inliers=consensus(found,39,5);return inliers&&fit(inliers)
 }
 let state=[1,0,0,0,0,1],miss=0;
 function match(p,u,v,rad){
 let score=.69,out=null;
 for(let y=Math.max(5,v-rad);y<=Math.min(h-6,v+rad);y++)for(let x=Math.max(5,u-rad);x<=Math.min(w-6,u+rad);x++){
 let sum=0,sq=0,dot=0,k=0;
 for(let j=-5;j<=5;j++){let start=(y+j)*w+x-5;for(let i=start;i<start+11;i++){let z=gray[i];sum+=z;sq+=z*z;dot+=p.arr[k++]*z}}
 let a=dot/Math.sqrt(sq-sum*sum/121+1);
 if(a>score){score=a;out={x:p.x,y:p.y,u:x,v:y}}}
 return out
 }
 function fit(P){
 let x=0,y=0,u=0,v=0,n=P.length;for(let p of P){x+=p.x/n;y+=p.y/n;u+=p.u/n;v+=p.v/n}
 let a=0,b=0,d=0;
 for(let p of P){let i=p.x-x,j=p.y-y;a+=i*(p.u-u)+j*(p.v-v);b+=i*(p.v-v)-j*(p.u-u);d+=i*i+j*j}
 if(d<850)return null;a/=d;b/=d;
 if(Math.abs(b)>.75||a<.52||a>1.8)return null;
 return [a,b,u-x*a+y*b,v-x*b-y*a]
 }
 function consensus(matches,tol,minimum){
 let best=[];
 for(let i=0;i<matches.length;i++)for(let j=i+1;j<matches.length;j++){
 let v=fit([matches[i],matches[j]]);if(!v)continue;let [A,B,X,Y]=v;
 let good=matches.filter(p=>(A*p.x-B*p.y+X-p.u)**2+(B*p.x+A*p.y+Y-p.v)**2<tol);
 if(good.length>best.length)best=good}
 return best.length>=minimum?best:null
 }

 // Use the measured affine component only if it explains enough distributed points.
 function solve(samples){
   const p=fit(samples);if(!p)return null;
   let x=0,y=0,u=0,v=0,n=samples.length;
   for(const e of samples){x+=e.x/n;y+=e.y/n;u+=e.u/n;v+=e.v/n}
   let xx=0,xy=0,yy=0,xu=0,yu=0,xv=0,yv=0;
   for(const e of samples){
     const X=e.x-x,Y=e.y-y;xx+=X*X;yy+=Y*Y;xy+=X*Y;
     xu+=X*(e.u-u);yu+=Y*(e.u-u);xv+=X*(e.v-v);yv+=Y*(e.v-v)
   }
   const det=xx*yy-xy*xy;
   if((xx+yy)/n<Math.min(w,h)**2*.032)return null;
   const simple=[...p,-p[1],p[0]];
   if(n<9||det<.035*(xx+yy)**2)return simple;
   const a=(xu*yy-yu*xy)/det,b=(xv*yy-yv*xy)/det,C=(yu*xx-xu*xy)/det,D=(yv*xx-xv*xy)/det;
   if(Math.abs(a-D)+Math.abs(b+C)>.29)return simple;
   const m=[a,b,u-x*a-y*C,v-x*b-y*D,C,D];
   const err=A=>samples.reduce((r,e)=>r+(e.u-e.x*A[0]-e.y*A[4]-A[2])**2+(e.v-e.x*A[1]-e.y*A[5]-A[3])**2,0);
   return err(m)+n*.038<err(simple)?m:simple
 }
 function refine([a,b,x,y],rad){
   let matches=[];
   for(let p of points){
     let m=match(p,Math.round(a*p.x-b*p.y+x),Math.round(b*p.x+a*p.y+y),rad);
     if(m)matches.push(m)
   }
   const min=Math.max(6,Math.ceil(points.length*.2)),group=consensus(matches,8,min);
   if(!group)return null;
   let p=solve(group);if(!p)return null;
   let good=matches.filter(m=>(p[0]*m.x+p[4]*m.y+p[2]-m.u)**2+(p[1]*m.x+p[5]*m.y+p[3]-m.v)**2<6);
   return good.length>=min?solve(good):null
 }
 function compose([a,b,x,y,C,D],[u,v,i,j,E,F]){
   return [a*u+C*v,b*u+D*v,x+a*i+C*j,y+b*i+D*j,a*E+C*F,b*E+D*F]
 }
 const unit=[1,0,0,0,0,1];
 // Search all roll angles on a small intensity map when local registration fails.
 // The thumbnail only proposes poses. Full-resolution patch consensus must confirm each one.
 const mini=document.createElement('canvas'),mc=mini.getContext('2d',{willReadFrequently:true});
 const W=60,H=Math.round(h*W/w);mini.width=W;mini.height=H;
 function thumb(src,height){
   if(mini.height!==height)mini.height=height;
   mc.drawImage(src,0,0,W,height);
   const raw=mc.getImageData(0,0,W,height).data,out=new Float32Array(W*height);
   for(let i=0;i<out.length;i++)out[i]=(raw[4*i]+raw[4*i+1]*2+raw[4*i+2])/4;
   return out
 }
 const sample=thumb(frame,H),spots=[];
 for(let j=3;j<H-2;j+=Math.max(3,Math.floor(H/12)))for(let i=3;i<W-2;i+=5){
   spots.push([i+.5-W/2,j+.5-H/2,sample[i+j*W]])
 }
 function search(src,hh){
   const hhSmall=Math.round(hh*W/w),map=thumb(src,hhSmall),list=[];
   for(let degree=-180;degree<180;degree+=10){
     let r=degree*Math.PI/180,s=Math.sin(r),k=Math.cos(r);
     let ratio=Math.sqrt(hh/h);
     for(let f of [ratio,ratio*.82,ratio*1.22]){
       const A=k*f,B=s*f;
       for(let I=-2;I<=2;I++)for(let J=-2;J<=2;J++){
         let tx=W/2+I*5,ty=hhSmall/2+J*5,n=0,a=0,b=0,aa=0,ab=0,bb=0;
         for(let l=0;l<spots.length;l++){
           const p=spots[l],i=Math.floor(A*p[0]-B*p[1]+tx),j=Math.floor(B*p[0]+A*p[1]+ty);
           if(i<0||j<0||i>=W||j>=hhSmall)continue;
           const X=p[2],Y=map[j*W+i];a+=X;b+=Y;aa+=X*X;ab+=X*Y;bb+=Y*Y;n++
         }
         if(n<spots.length*.44||n*bb-b*b<n*n*40)continue;
         const score=(n*ab-a*b)/Math.sqrt((n*aa-a*a)*(n*bb-b*b)+1);
         if(score>.38)list.push({score,degree,m:[A,B,tx*w/W-(w*A-h*B)/2,ty*w/W-(w*B+h*A)/2,-B,A]})
       }
     }
   }
   list.sort((a,b)=>b.score-a.score);
   const out=[];
   for(let p of list){if(!out.some(o=>o.degree===p.degree))out.push(p);if(out.length===3)break}
   return out.map(o=>o.m)
 }
 function attempt(src,prior,hh,rad){
   const [u,v,i,j,C,D]=prior,d=u*D-v*C;
   c.resetTransform();c.fillStyle='black';c.fillRect(0,0,w,h);
   c.setTransform(D/d,-v/d,-C/d,u/d,(C*j-D*i)/d,(v*i-u*j)/d);
   c.drawImage(src,0,0,w,hh);c.resetTransform();
   const pix=c.getImageData(0,0,w,h).data;
   for(let k=0;k<w*h;k++)gray[k]=(pix[4*k]+pix[4*k+1]*2+pix[4*k+2])*.25;
   let fix=refine(unit,7);
   if(!fix&&rad){
     const guess=broadSearch(rad);
     if(guess)fix=refine(guess,6)
   }
   if(!fix)return null;
   let next=compose(prior,fix),scale=Math.sqrt((next[0]*next[5]-next[1]*next[4])*h/hh);
   if(!Number.isFinite(scale)||scale<.48||scale>2.2||Math.abs(next[0]-next[5])+Math.abs(next[1]+next[4])>scale*.5)return null;
   return next
 }
 let lastH=h;
 this.follow=src=>{
   const hh=w*src.height/src.width,turned=Math.abs(hh-lastH)>2;
   let next=turned?null:attempt(src,state,hh,miss?24:18);
   if(!next&&miss&&Math.abs(hh-h)<2)next=attempt(src,unit,hh,0);
   if(!next&&(!miss||miss%2===1||turned)){
     for(const p of search(src,hh)){
       next=attempt(src,p,hh,12);if(next)break
     }
   }
   if(!next){miss++;return null}
   const delta=Math.max(...[0,w].flatMap(x=>[0,h].map(y=>Math.hypot((next[0]-state[0])*x+(next[4]-state[4])*y+next[2]-state[2],(next[1]-state[1])*x+(next[5]-state[5])*y+next[3]-state[3]))));
   if(delta>9||turned||miss)next=attempt(src,next,hh,0)||next;
   const weight=miss||turned||delta>2?1:delta<.24?.13:delta<.85?.56:.94;
   state=state.map((z,i)=>z+(next[i]-z)*weight);miss=0;lastH=hh;
   return [state[0],state[1],state[2]/w,state[3]/w,state[4],state[5]]
 }
};
