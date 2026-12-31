(()=>{
const el=(t,p,txt)=>{const n=document.createElement(t);if(txt)n.textContent=txt;p.appendChild(n);return n;};
const bar=el('nav',document.body);bar.className='dock';bar.setAttribute('aria-label','Apps');
const win=el('div',document.body);win.className='win';win.hidden=true;win.setAttribute('role','dialog');
const head=el('div',win);head.className='win-head';const title=el('b',head),x=el('button',head,'×');x.setAttribute('aria-label','Close window');
const body=el('div',win);let timer;
const close=()=>{win.hidden=true;clearInterval(timer);};x.onclick=close;
addEventListener('keydown',e=>{if(e.key==='Escape')close();});
let drag;head.onpointerdown=e=>{if(e.target===x)return;const r=win.getBoundingClientRect();drag=[e.clientX-r.left,e.clientY-r.top];head.setPointerCapture(e.pointerId);};
head.onpointermove=e=>{if(!drag)return;win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,e.clientX-drag[0]))+'px';win.style.top=Math.max(0,Math.min(innerHeight-60,e.clientY-drag[1]))+'px';};
head.onpointerup=()=>drag=null;
const apps={
Notes(){const t=el('textarea',body);t.rows=7;t.setAttribute('aria-label','Your notes');try{t.value=localStorage.getItem('mk-notes')||'';}catch(e){}t.oninput=()=>{try{localStorage.setItem('mk-notes',t.value);}catch(e){}};},
Calculator(){const i=el('input',body);i.placeholder='12*(4+1) then Enter';i.setAttribute('aria-label','Calculation');const o=el('h3',body,'0');
i.onkeydown=e=>{if(e.key!=='Enter')return;try{if(!/^[0-9+*/(). -]+$/.test(i.value))throw 0;o.textContent=Function('return ('+i.value+')')();}catch(err){o.textContent='Check the expression';}};},
Clock(){const o=el('h3',body),f=()=>o.textContent=new Date().toLocaleString();f();timer=setInterval(f,1000);}
};
const open=n=>{close();body.replaceChildren();title.textContent=n;apps[n]();win.hidden=false;};
for(const n in apps)el('button',bar,n).onclick=()=>open(n);
for(const [n,id] of [['Projects','projects'],['Terminal','terminal']])el('button',bar,n).onclick=()=>document.getElementById(id).scrollIntoView({behavior:'smooth'});
})();
// On phones the app bar collapses into one button so it does not cover the page.
(()=>{const bar=document.querySelector('.dock'),b=document.createElement('button');
b.type='button';b.className='dock-toggle';b.textContent='▦ Apps';b.setAttribute('aria-expanded','false');bar.prepend(b);
const set=o=>{bar.classList.toggle('open',o);b.setAttribute('aria-expanded',String(o));};
bar.addEventListener('click',e=>{const t=e.target.closest('button');if(t)set(t===b&&!bar.classList.contains('open'));});})();
