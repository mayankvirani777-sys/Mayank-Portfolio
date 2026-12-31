(()=>{
const c=document.getElementById('game'),g=c.getContext('2d'),$=id=>document.getElementById(id);
const F={T:['11111','00100','00100','00100','00100','00100','00100'],H:['10001','10001','10001','11111','10001','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],N:['10001','11001','11001','10101','10011','10011','10001'],D:['11110','10001','10001','10001','10001','10001','11110']};
const speeds=[['slow',.7],['normal',1],['fast',1.5]];
let bricks,balls,drops,px=300,score,lives,level,wide=0,state,auto=false,paused=false,speed=1,aim=0,best=0,done=0;
try{best=+localStorage.getItem('mk-best')||0;}catch(e){}
const newBall=()=>({x:px,y:580,vx:(Math.random()<.5?-1:1)*3.5,vy:-6});
function serve(){balls=[newBall()];drops=[];wide=0;state='ready';done=0;}
function build(){bricks=[];['THE','END'].forEach((w,l)=>[...w].forEach((ch,i)=>F[ch].forEach((row,r)=>[...row].forEach((v,k)=>{if(+v)bricks.push({x:45+(i*6+k)*30,y:50+(l*8+r)*22});}))));serve();}
function reset(){score=0;lives=3;level=1;build();}
const half=()=>wide>0?95:55;
const clampX=x=>Math.max(half(),Math.min(600-half(),x));
const move=e=>{if(auto)return;const r=c.getBoundingClientRect();px=clampX((e.clientX-r.left)*600/r.width);};
function act(){if(state==='over')reset();else if(state==='won'){level++;build();}else state='live';}
c.addEventListener('pointermove',move);
c.addEventListener('pointerdown',e=>{move(e);if(paused)toggle('gPause');else act();});
c.tabIndex=0;
c.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')px=clampX(px-40);else if(e.key==='ArrowRight')px=clampX(px+40);else if(e.key===' ')act();else return;e.preventDefault();});
function toggle(id){const on=id==='gAuto'?(auto=!auto):(paused=!paused);$(id).setAttribute('aria-pressed',on);if(id==='gPause')$(id).textContent=on?'Resume':'Pause';if(id==='gAuto'&&on&&paused)toggle('gPause');}
$('gAuto').onclick=()=>toggle('gAuto');$('gPause').onclick=()=>toggle('gPause');
$('gSpeed').onclick=()=>{speed=(speed+1)%3;$('gSpeed').textContent='Speed: '+speeds[speed][0];};
$('gRestart').onclick=()=>{reset();if(paused)toggle('gPause');};
function step(){
 const k=speeds[speed][1]*(1+(level-1)*.12);
 if(auto){
  if(state!=='live'){if(++done>60){done=0;act();}}
  const low=balls.filter(b=>b.vy>0).sort((a,b)=>b.y-a.y)[0]||balls[0];
  if(low){const t=clampX(low.x+aim);px+=Math.max(-14*k,Math.min(14*k,t-px));}
 }
 if(state!=='live'){if(state==='ready'){balls[0].x=px;}return;}
 wide--;
 for(const b of balls){
  // two half steps so fast balls do not skip through bricks
  for(let n=0;n<2;n++){
   b.x+=b.vx*k/2;b.y+=b.vy*k/2;
   if(b.x<8||b.x>592){b.vx*=-1;b.x=Math.max(8,Math.min(592,b.x));}
   if(b.y<8)b.vy=Math.abs(b.vy);
   if(b.vy>0&&b.y>582&&b.y<602&&Math.abs(b.x-px)<half()+8){b.vy=-Math.abs(b.vy);b.vx=(b.x-px)/half()*6;aim=(Math.random()-.5)*half()*1.5;}
   const i=bricks.findIndex(r=>b.x>r.x-7&&b.x<r.x+35&&b.y>r.y-7&&b.y<r.y+27);
   if(i>=0){const r=bricks.splice(i,1)[0];b.vy*=-1;score+=10;if(Math.random()<.08)drops.push({x:r.x+14,y:r.y,t:Math.random()<.5?'W':'M'});}
  }
 }
 for(const d of drops){d.y+=3*k;if(d.y>575&&d.y<605&&Math.abs(d.x-px)<half()+10){d.y=999;if(d.t==='W')wide=600;else if(balls.length<6)balls.push(newBall(),newBall());}}
 drops=drops.filter(d=>d.y<650);balls=balls.filter(b=>b.y<650);
 if(!auto&&score>best){best=score;try{localStorage.setItem('mk-best',best);}catch(e){}}
 if(!bricks.length)state='won';else if(!balls.length){if(!auto)lives--;if(lives>0)serve();else state='over';}
}
function draw(){
 g.clearRect(0,0,600,640);
 g.fillStyle=(document.documentElement.dataset.theme==='cyberpunk'?'#5eead4':'#e8bd55');for(const b of bricks)g.fillRect(b.x,b.y,28,20);
 g.fillStyle=(document.documentElement.dataset.theme==='cyberpunk'?'#f472b6':'#fff0bd');g.fillRect(px-half(),590,half()*2,12);
 for(const b of balls){g.beginPath();g.arc(b.x,b.y,8,0,7);g.fill();}
 g.textAlign='center';g.font='700 18px sans-serif';
 for(const d of drops){g.fillStyle=(document.documentElement.dataset.theme==='cyberpunk'?'#22d3ee':'#5eead4');g.beginPath();g.arc(d.x,d.y,12,0,7);g.fill();g.fillStyle='#0b0803';g.fillText(d.t,d.x,d.y+6);}
 g.fillStyle=(document.documentElement.dataset.theme==='cyberpunk'?'#f472b6':'#fff0bd');g.fillText(`Score ${score}    Best ${best}    Lives ${lives}    Level ${level}${auto?'    DEMO':''}`,300,28);
 const msg=paused?'Paused':state==='won'?'THE END':state==='over'?'Game over':state==='ready'?'Tap to launch':'';
 if(msg){g.font='700 44px Cinzel,serif';g.fillText(msg,300,450);
  if(state==='won'||state==='over'){g.font='20px serif';g.fillText(state==='won'?'Thank you for visiting. Tap for the next level.':'Tap to play again.',300,490);}}
}
let seen=false,last=0,acc=0;new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(c);
function loop(t){acc+=Math.min(50,t-last);last=t;while(acc>16.6){if(seen&&!paused)step();acc-=16.6;}draw();requestAnimationFrame(loop);}
reset();requestAnimationFrame(loop);
})();
