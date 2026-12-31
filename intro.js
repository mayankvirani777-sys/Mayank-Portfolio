// Right-hand intro alternates every 2 seconds.
(()=>{
const box=document.querySelector('#home .hero-right'),p=box.querySelector('p'),[back,front]=box.querySelectorAll('.stack span');
const roles=[['An','AI & ML','Student'],['And an Aspiring','Web','Developer']];let i=0;
setInterval(()=>{box.classList.add('swap');setTimeout(()=>{i=1-i;[p.textContent,back.textContent,front.textContent]=roles[i];box.classList.remove('swap');},300);},2000);
})();
