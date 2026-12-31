(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];

  // Loading screen: count to 100, say welcome, then the pill grows over the page.
  const loader=$('#loader'), pct=$('#ldPct'), t0=performance.now();
  let leaving=false;
  const done=()=>{if(leaving)return;leaving=true;loader.classList.add('open');setTimeout(()=>loader.classList.add('done'),700);};
  (function count(t){const n=Math.max(0,Math.min(100,Math.round((t-t0)/18)));pct.textContent=n+'%';
    if(n<100&&!leaving)requestAnimationFrame(count);else if(!leaving){loader.classList.add('ready');setTimeout(done,500);}})(t0);
  addEventListener('keydown',done,{once:true}); loader.addEventListener('click',done);
  // Navigation and motion preference.
  const menu = $('#menuToggle'), nav = $('#navLinks');
  menu.addEventListener('click', () => { const open=nav.classList.toggle('open'); menu.setAttribute('aria-expanded',String(open)); });
  $$('#navLinks a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
  $('#motionToggle').addEventListener('click', e => { document.body.classList.toggle('reduce-motion'); e.currentTarget.textContent=document.body.classList.contains('reduce-motion')?'○':'✦'; });

  // Scroll progress and reveal transitions.
  const progress=$('#scrollProgress');
  const updateScroll=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max>0?scrollY/max*100:0)+'%';};
  addEventListener('scroll',updateScroll,{passive:true}); updateScroll();
  if ('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.12});
    $$('.reveal').forEach(el=>observer.observe(el));
  } else $$('.reveal').forEach(el=>el.classList.add('visible'));

  // Canvas starfield with pointer parallax.
  const canvas=$('#starfield'), ctx=canvas.getContext('2d');
  let stars=[], pointer={x:0,y:0};
  function resizeCanvas(){
    const dpr=Math.min(devicePixelRatio||1,2);canvas.width=innerWidth*dpr;canvas.height=innerHeight*dpr;
    canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
    stars=Array.from({length:Math.min(115,Math.floor(innerWidth/9))},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*1.35+.25,a:Math.random()*.55+.15,s:Math.random()*.18+.035}));
  }
  function drawStars(){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    for(const p of stars){p.y-=p.s;if(p.y<0)p.y=innerHeight;const x=p.x+pointer.x*p.a*.018;ctx.beginPath();ctx.arc(x,p.y,p.r,0,Math.PI*2);ctx.fillStyle=`rgba(${document.documentElement.dataset.theme==='cyberpunk'?'94,234,212':'247,232,182'},${p.a})`;ctx.fill();}
    if(!document.body.classList.contains('reduce-motion')) requestAnimationFrame(drawStars);
  }
  addEventListener('resize',resizeCanvas);addEventListener('pointermove',e=>{pointer.x=e.clientX-innerWidth/2;pointer.y=e.clientY-innerHeight/2;},{passive:true});
  resizeCanvas();drawStars();

  // Mouse tilt on the hero orb.
  const core=$('#coreWrap'), stage=$('.hero-stage');
  if(matchMedia('(pointer:fine)').matches) stage.addEventListener('pointermove',e=>{
    if(document.body.classList.contains('reduce-motion'))return;
    const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    core.style.transform=`rotateY(${x*18}deg) rotateX(${-y*18}deg)`;
  });
  stage.addEventListener('pointerleave',()=>core.style.transform='');

  // Skill constellation content.
  const skillContent={
    overview:{eyebrow:'SELECT A CONSTELLATION',title:'Growing through practice.',body:'My toolkit is a work in progress. Each skill grows through coursework, experiments, and projects.',tags:['C','Python','HTML','CSS','JavaScript','Arduino','Git & GitHub']},
    programming:{eyebrow:'NODE 01 / PROGRAMMING',title:'Logic into solutions.',body:'Practicing programming fundamentals, problem solving, and structured thinking through small exercises and projects.',tags:['C Programming','Python','Problem Solving']},
    web:{eyebrow:'NODE 02 / WEB',title:'Interfaces with intent.',body:'Building responsive interfaces and experimenting with interactions, animation, layout, and browser-based experiences.',tags:['HTML','CSS','JavaScript','Responsive UI']},
    ai:{eyebrow:'NODE 03 / AI & ML',title:'Exploring intelligent systems.',body:'Learning AI and machine-learning foundations, reinforcement learning concepts, and goal-driven agent systems.',tags:['AI Fundamentals','ML Fundamentals','Reinforcement Learning','AI Agents']},
    hardware:{eyebrow:'NODE 04 / HARDWARE',title:'Code meets the physical world.',body:'Experimenting with microcontrollers, sensors, and connected-device concepts through hands-on prototypes.',tags:['Arduino','Tinkercad','Sensors','IoT']}
  };
  $$('.skill-node').forEach(btn=>btn.addEventListener('click',()=>{
    $$('.skill-node').forEach(n=>n.classList.remove('active'));btn.classList.add('active');
    const d=skillContent[btn.dataset.skill];
    $('#skillDetail').innerHTML=`<p class="mono accent">${d.eyebrow}</p><h3>${d.title}</h3><p>${d.body}</p><div class="skill-tags">${d.tags.map(t=>`<span>${t}</span>`).join('')}</div>`;
  }));

  // Contact form prepares an email; it does not claim to send it.
  $('#contactForm').addEventListener('submit',e=>{
    e.preventDefault();const data=new FormData(e.currentTarget),form=e.currentTarget;
    const KEY=''; // paste your free Web3Forms access key here
    if(KEY){data.append('access_key',KEY);$('#formNote').textContent='Sending…';
      fetch('https://api.web3forms.com/submit',{method:'POST',body:data}).then(r=>r.json()).then(r=>{if(!r.success)throw 0;form.reset();$('#formNote').textContent='Message sent.';}).catch(()=>$('#formNote').textContent='Could not send. Please email mayankvirani777@gmail.com.');return;}
    const subject=encodeURIComponent('Portfolio enquiry from '+data.get('name'));
    const body=encodeURIComponent(`Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`);
    $('#formNote').textContent='Opening your email application…';
    window.location.href=`mailto:mayankvirani777@gmail.com?subject=${subject}&body=${body}`;
  });
  // Luxury theme switcher.
  const themes=['luxury','cyberpunk'];let themeIndex=0;
  $('#themeToggle').addEventListener('click',()=>{themeIndex=(themeIndex+1)%themes.length;document.body.dataset.theme=document.documentElement.dataset.theme=themes[themeIndex];dispatchEvent(new CustomEvent('mk-theme'));$('#themeToggle').innerHTML='◐ <span>'+themes[themeIndex].toUpperCase()+'</span>';});

  // Desktop magnetic cursor with gentle attraction to interactive elements.
  const cursor=document.createElement('div');cursor.className='magnetic-cursor';document.body.appendChild(cursor);
  if(matchMedia('(pointer:fine)').matches){let mx=0,my=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;cursor.style.left=mx+'px';cursor.style.top=my+'px';cursor.classList.add('active');const target=e.target.closest('a,button');if(target){const r=target.getBoundingClientRect();const dx=(mx-(r.left+r.width/2))*.08,dy=(my-(r.top+r.height/2))*.08;if(target.classList.contains('magnetic'))target.style.transform=`translate(${dx}px,${dy}px)`;}else $$('.magnetic').forEach(el=>el.style.transform='');},{passive:true});document.addEventListener('pointerleave',()=>cursor.classList.remove('active'));}

  // Rotating case-study disclosures.
  $$('.case-toggle').forEach(btn=>btn.addEventListener('click',()=>{const detail=btn.nextElementSibling,open=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',String(open));detail.hidden=!open;btn.querySelector('span').textContent=open?'－':'＋';}));


  // ===== Certificates =====
  const certs=[
    {src:'assets/certificates/power-bi-workshop.jpg',title:'Microsoft Power BI Workshop',org:'Google Developer Groups On Campus · Karnavati University',cat:'tech',date:'WORKSHOP',tag:'TECH'},
    {src:'assets/certificates/science-techno-festival.jpg',title:'1st Position, Science Techno Festival',org:'4th Bhartiya Science Techno Festival · Raman Science and Technology Foundation',cat:'academic',date:'JAN 2024',tag:'SCIENCE'},
    {src:'assets/certificates/student-development-swot.jpg',title:'Student Development Programme (SWOT Analysis)',org:'Karnavati University',cat:'academic',date:'DEC 2023',tag:'ACADEMICS'},
    {src:'assets/certificates/badminton-national.jpg',title:'Badminton National Championship',org:'Badminton Association of India',cat:'sport',date:'JAN 2024',tag:'SPORT'},
    {src:'assets/certificates/academic-top-performer.jpg',title:'Academics Top Performer',org:'Shree Swaminarayan Gurukul International School',cat:'academic',date:'SEP 2023',tag:'ACADEMICS'},
    {src:'assets/certificates/best-harmonium-player.jpg',title:'Best Harmonium Player',org:'Swaranjali Cultural Society',cat:'music',date:'JUN 2022',tag:'MUSIC'}
  ];
  const grid=$('#certGrid');
  certs.forEach((c,i)=>{const card=document.createElement('button');card.type='button';card.className='cert-card reveal';card.dataset.cat=c.cat;card.dataset.i=i;
    card.innerHTML=`<div class="cert-img"><img src="${c.src}" alt="${c.title} certificate" loading="lazy"><span class="cert-shine"></span></div><div class="cert-info"><div class="mono cert-top"><span>${c.tag}</span><span>${c.date}</span></div><h3>${c.title}</h3><p>${c.org}</p><span class="mono cert-open">VIEW CERTIFICATE ↗</span></div>`;
    grid.appendChild(card);
    if('IntersectionObserver' in window){const o=new IntersectionObserver(en=>en.forEach(x=>{if(x.isIntersecting){card.classList.add('visible');o.disconnect();}}),{threshold:.1});o.observe(card);}else card.classList.add('visible');
    card.addEventListener('pointermove',e=>{if(!matchMedia('(pointer:fine)').matches)return;const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;card.style.setProperty('--rx',((.5-y)*8)+'deg');card.style.setProperty('--ry',((x-.5)*10)+'deg');card.style.setProperty('--mx',x*100+'%');card.style.setProperty('--my',y*100+'%');});
    card.addEventListener('pointerleave',()=>{card.style.setProperty('--rx','0deg');card.style.setProperty('--ry','0deg');});
    card.addEventListener('click',()=>openLb(i));});
  function setCertFilter(f){$$('.cert-filter').forEach(b=>b.classList.toggle('active',b.dataset.cf===f));$$('.cert-card').forEach(c=>c.classList.toggle('hidden',f!=='all'&&c.dataset.cat!==f));}
  $$('.cert-filter').forEach(b=>b.addEventListener('click',()=>setCertFilter(b.dataset.cf)));
  const lb=$('#lightbox');let lbIndex=0;
  const visibleIdx=()=>$$('.cert-card:not(.hidden)').map(c=>+c.dataset.i);
  function showLb(i){const c=certs[i];lbIndex=i;$('#lbImg').src=c.src;$('#lbImg').alt=c.title+' certificate';$('#lbTitle').textContent=c.title;$('#lbMeta').textContent=c.org+' · '+c.date;}
  function openLb(i){showLb(i);lb.hidden=false;document.body.style.overflow='hidden';}
  function closeLb(){lb.hidden=true;document.body.style.overflow='';}
  function stepLb(d){const v=visibleIdx();if(!v.length)return;const p=v.indexOf(lbIndex);showLb(v[(p+d+v.length)%v.length]);}
  $('#lbClose').addEventListener('click',closeLb);$('#lbPrev').addEventListener('click',()=>stepLb(-1));$('#lbNext').addEventListener('click',()=>stepLb(1));
  lb.addEventListener('click',e=>{if(e.target===lb)closeLb();});
  document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')closeLb();if(e.key==='ArrowLeft')stepLb(-1);if(e.key==='ArrowRight')stepLb(1);});


  // ===== Extra motion =====
  const still=()=>document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Name rises letter by letter once the loader clears.
  let n=0;
  $$('.hero h1, .hero h1 .gradient').forEach(el=>[...el.childNodes].forEach(node=>{
    if(node.nodeType!==3||!node.textContent.trim())return;
    const frag=document.createDocumentFragment();
    [...node.textContent.trim()].forEach(ch=>{const s=document.createElement('span');s.className='letter';s.textContent=ch;s.style.animationDelay=(2.9+n++*.07)+'s';frag.appendChild(s);});
    node.replaceWith(frag);
  }));
  // Journey line draws itself as you scroll.
  const tl=$('.timeline');
  const draw=()=>{const r=tl.getBoundingClientRect();tl.style.setProperty('--draw',still()?1:Math.max(0,Math.min(1,(innerHeight*.75-r.top)/r.height)));};
  addEventListener('scroll',draw,{passive:true});draw();
  // Sparks burst where you click.
  addEventListener('click',e=>{
    if(still()||!e.clientX)return;
    for(let i=0;i<8;i++){const s=document.createElement('i'),a=i*Math.PI/4;s.className='spark';
      s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';
      s.style.setProperty('--x',Math.cos(a)*34+'px');s.style.setProperty('--y',Math.sin(a)*34+'px');
      document.body.appendChild(s);setTimeout(()=>s.remove(),600);}
  });

  try{
    const want=localStorage.getItem('mk-theme');
    for(let i=0;i<4&&want&&(document.body.dataset.theme||'luxury')!==want;i++)$('#themeToggle').click();
    if(localStorage.getItem('mk-still')==='1')$('#motionToggle').click();
    $('#themeToggle').addEventListener('click',()=>localStorage.setItem('mk-theme',document.body.dataset.theme));
    $('#motionToggle').addEventListener('click',()=>localStorage.setItem('mk-still',document.body.classList.contains('reduce-motion')?'1':'0'));
  }catch(e){}
  $('#year').textContent=new Date().getFullYear();
})();