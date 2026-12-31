// Home -> About transition, driven by the scroll position.
(()=>{
const about=document.getElementById('about'),root=document.documentElement,wide=matchMedia('(min-width:801px)');
const clamp=v=>Math.max(0,Math.min(1,v));
function update(){
 const p=wide.matches?clamp(scrollY/(about.offsetTop*.85)):0;
 // The character fades out as the About section leaves the screen.
 const show=wide.matches?clamp((about.getBoundingClientRect().bottom/innerHeight-.35)/.5):1;
 window.introScroll=p;
 root.style.setProperty('--p',p.toFixed(3));
 root.style.setProperty('--show',show.toFixed(3));
}
addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();
})();
