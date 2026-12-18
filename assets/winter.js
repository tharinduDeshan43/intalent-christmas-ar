(()=>{
const sky=document.querySelector('.sky'),pi=Math.PI,rand=n=>Math.abs(Math.sin(n*31.7)*7562.7)%1;
let c;
function gradient(g,colors){colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function vert(y,h,...cols){return gradient(c.createLinearGradient(0,y,0,y+h),cols)}
function rad(x,y,r,...cols){return gradient(c.createRadialGradient(x,y,0,x,y,r),cols)}
function dot(x,y,r,col,h=r){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,2*pi);c.fill()}
function path(d,col,stroke,w=1){let p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}}
function shine(x,y,r,col='#ffda83'){
 c.save();c.translate(x,y);c.scale(r,r);
 dot(0,0,2,rad(0,0,2,col+'99',col+'00'));
 path('M0 -1.4 Q.08 -.09 .9 0 Q.08 .09 0 1.4 Q-.08 .09 -.9 0 Q-.08 -.09 0 -1.4','#fff9d4');c.restore()
}
function pine(x,y,h,col,snow){
 c.save();c.translate(x,y);c.scale(h/100,h/100);c.fillStyle=col;c.fillRect(-2,-70,4,72);
 for(let i=5;i>=0;i--){
 let w=10+i*3.4,top=-100+i*11;
 c.save();c.translate(0,top);c.scale(w/25,.98);
 path('M0 0 Q-10 24 -25 33 L-15 32 L-22 38 L-8 35 L-11 40 L0 36 L11 40 L8 35 L22 38 L15 32 L25 33 Q8 22 0 0',col);
 if(snow)path('M0 0 Q-10 21 -23 31Q-19 35 -9 29 Q-7 36 -1 30 Q5 37 10 31 Q18 34 23 31 Q9 18 0 0',snow);
 c.restore()
 }
 c.restore()
}
function landscape(){
 if(!sky)return;
 const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio,2);
 sky.width=w*d;sky.height=h*d;c=sky.getContext('2d');c.scale(d,d);
 const scale=Math.min(w/1250,h/690),s=Math.max(.62,scale);
 for(let i=1;i<w*h/2350;i++){
 let x=w*rand(i),y=h*rand(232+i);c.globalAlpha=.27+.65*rand(512+i);
 if(i%20===0&&(x>w*.48||x<w*.07||y<h*.1))shine(x,y,2+rand(i)*4);
 else dot(x,y,.45+1.12*rand(72+i),'#e9faff')
 }
 c.globalAlpha=1;
 for(let k=0;k<3;k++){
 let color=['#0b5369','#073e56','#042c42'][k],a=90-k*23;
 for(let x=0;x<w+30;x+=6+k*4){
 let y=h-s*(a+12*Math.sin(x/w*9+k)+16*Math.cos(x/w*5+k*2)),z=rand(x+k*243);
 c.fillStyle=color;c.fillRect(x,y,22,h-y+1);
 pine(x,y+2,s*(10+z*(w<700?39:66)),color)
 }
 }
 for(let side of [-1,1])for(let j=0;j<3;j++){
 const x=(side<0?0:w)+(-side)*(j*34-2)*s;
 pine(x,h-14*s,(285-76*j+(side>0?26:0))*s,'#032943','#216178')
 }
 c.save();c.translate(0,h);c.scale(w/1440,s);
 path('M0 -38 Q186 -88 478 -32 T1000 -39 Q1250 -90 1440 -45 L1440 0H0Z','#b1d8e5');
 path('M0 -52 Q178 -4 341 -26 Q500 -58 780 -34 T1274 -29 Q1350 -28 1440 -54 L1440 1 H0Z','#f5fbfd');
 c.restore()
}
if(sky){landscape();new ResizeObserver(landscape).observe(sky)}

if(!document.getElementById('cover'))return;
const glass=new Image();glass.src='assets/glass.png';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let rendered=false;
window.drawGlobe=(ctx,t)=>{
 if((reduce.matches&&rendered)||!glass.naturalWidth)return;
 c=ctx;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,540,540);
 dot(270,270,270,rad(270,270,270,'#5de3f399','#80ddff38','#45fff000'));
 dot(270,503,228,rad(270,503,228,'#00152ca1','#00264500'),28);
 c.drawImage(glass,25,15,490,490);
 c.save();c.beginPath();c.arc(270,224,195,0,pi*2);c.clip();c.beginPath();c.rect(0,20,540,342);c.clip();
 c.save();c.translate(27,1);c.scale(.9,.9);Spark.draw(c,t,{globe:true});c.restore();
 for(let i=0;i<84;i++){
 let x=78+387*rand(i+2)+Math.sin(t+i)*9,y=30+(345*rand(i+34)+t*(7+18*rand(i)))%345;
 dot(x,y,rand(i+6)*1.36+.4,'#ffffffa0')
 }
 c.restore();
 for(let [x,y,r] of [[269,66,9],[132,83,6],[453,281,10],[96,317,6]])shine(x,y,r*(1+.24*Math.sin(3*t+x)));
 c.save();c.font='bold 18px Georgia';c.fillStyle='#ffdda1';c.textAlign='center';c.shadowColor='#000';c.shadowBlur=4;
 c.fillText('InTalent IT Team',270,420);c.restore();
 rendered=true
}
})();
