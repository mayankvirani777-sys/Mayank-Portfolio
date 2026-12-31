import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

// One character on one fixed canvas. Scrolling moves it continuously:
// close-up (home) -> turns right (about) -> pulls back and sits down to work (#work).
const COLORS={ // change these to restyle the character
  skin:0xc98a68, shirt:0x17181d, pant:0x2b3448, shoe:0xf1f1f1, sole:0xe8bd55, chair:0x222a36, desk:0x3a4353
};
const PARTS={BODYSHIRT:'shirt',Ear001:'skin',Face002:'skin',Hand:'skin',Neck:'skin',Plane007:'skin',Pant:'pant',Shoe:'shoe',Sole:'sole',Cube002:'chair',Plane003:'desk'};
const DESK=/^(KEYS|Keyboard|screenlight|ground|Plane00[234]$|Cube002$|Plane$|Plane_)/;
const W=1331,H=1181;

const canvas=document.getElementById('hero3d'),work=document.getElementById('work');
const still=()=>document.body.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});}catch(e){console.warn('WebGL unavailable',e);}

if(renderer){
  renderer.setSize(W,H,false);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(20,W/H,1,300),target=new THREE.Vector3();
  const hemi=new THREE.HemisphereLight(0xffffff,0x334155,1.75);scene.add(hemi);
  // Light thrown by the monitor onto his face while he works.
  const screenGlow=new THREE.PointLight(0x6fd8ff,0,16,1.4);scene.add(screenGlow);
  const sun=new THREE.DirectionalLight(0xfff1e6,1.7);sun.position.set(6,14,12);scene.add(sun);
  const light=(color,x)=>{const l=new THREE.DirectionalLight(color,0);l.position.set(x,5,-5);scene.add(l);return l;};
  const cyan=light(0xd99a2b,-10),pink=light(0xf7e2a6,10);

  const bytes=Uint8Array.from(atob(window.CHARACTER_GLB),c=>c.charCodeAt(0));
  const load=()=>new Promise((res,rej)=>new GLTFLoader().parse(bytes.buffer.slice(0),'',res,rej));

  // `shown` is drawn. `typing` only runs the animations, and `shown` blends towards it.
  Promise.all([load(),load()]).then(([shown,typing])=>{
    const model=shown.scene;scene.add(model);
    const desk=[];
    model.traverse(o=>{
      if(!o.isMesh)return;o.frustumCulled=false;
      o.material=o.material.clone();
      const part=PARTS[o.name]||PARTS[o.parent.name];
      if(part){o.material.color.set(COLORS[part]);o.material.roughness=.65;}
      let n=o;while(n&&!DESK.test(n.name))n=n.parent;
      if(n)desk.push({mesh:o,opacity:o.material.opacity,transparent:o.material.transparent});
    });
    const roots=model.children.flatMap(c=>c.name==='Scene'?c.children:[c]);

    const a=[],b=[];model.traverse(o=>a.push(o));typing.scene.traverse(o=>b.push(o));
    // The starting pose: the file's rest pose with the arms lowered.
    model.updateMatrixWorld(true);
    for(const n of ['upper_armL','upper_armR']){
      const arm=model.getObjectByName(n);if(!arm)continue;
      const side=Math.sign(arm.getWorldPosition(new THREE.Vector3()).x);
      const parent=arm.parent.getWorldQuaternion(new THREE.Quaternion());
      const down=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),-side*1.1);
      arm.quaternion.premultiply(parent.clone().invert().multiply(down).multiply(parent));
    }
    const nodes=a.map((o,i)=>({o,from:b[i],q:o.quaternion.clone(),p:o.position.clone(),s:o.scale.clone()}));
    // Desk pieces that are not animated, with their resting heights, so they can rise into place.
    const rise=[...new Set(desk.map(d=>{let n=d.mesh;while(n.parent&&n.parent!==model&&DESK.test(n.parent.name))n=n.parent;return n;}))];

    const mixer=new THREE.AnimationMixer(typing.scene);
    for(const name of ['typing','Blink','key1','key2','key3','key4','key5','key6']){
      const clip=THREE.AnimationClip.findByName(typing.animations,name);if(clip)mixer.clipAction(clip).play();
    }
    // Where the screen rests, measured before any pose is blended in.
    const screen=model.getObjectByName('screenlight'),screenAt=new THREE.Vector3(),headAt=new THREE.Vector3();
    model.updateMatrixWorld(true);
    if(screen)new THREE.Box3().setFromObject(screen).getCenter(screenAt);
    const headBone=model.getObjectByName('spine006');
    // Sitting happens in stages: legs bend, hips lower, then the hands reach the keys.
    const stage=name=>/^(thigh|shin|foot|toe|heel|pelvis)/.test(name)?[.25,.66]
      :/^spine/.test(name)?[.38,.76]
      :/^(shoulder|upper_arm|forearm|hand|palm|thumb|f_)/.test(name)?[.6,.96]:[.3,.8];
    for(const n of nodes)n.stage=stage(n.o.name);
    const chest=model.getObjectByName('spine001');
    let u=0;

    // Mouse and mousepad, placed beside the keyboard on the side of his right hand.
    const bone=n=>model.getObjectByName(n);
    const kb=new THREE.Box3().setFromObject(bone('Keyboard')),kc=kb.getCenter(new THREE.Vector3()),ks=kb.getSize(new THREE.Vector3());
    const side=Math.sign(bone('upper_armR').getWorldPosition(new THREE.Vector3()).x)||-1;
    const rig=new THREE.Group();scene.add(rig);
    const mat=(color,glow)=>new THREE.MeshStandardMaterial({color,roughness:.45,transparent:true,emissive:glow?color:0,emissiveIntensity:glow?.8:0});
    const part=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);rig.add(o);return o;};
    const reachX=ks.x/2+.62,home=new THREE.Vector3(kc.x+side*reachX,kb.min.y,kc.z);
    const pad=part(new THREE.BoxGeometry(1.05,.04,1.15),mat(0x10131a),0,.02,0);
    // A shaped mouse: flat base, hump under the palm, slight waist, two buttons, wheel and cable.
    const mouse=new THREE.Group();rig.add(mouse);
    const mouseParts=[pad];
    const add=(geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);mouse.add(o);mouseParts.push(o);return o;};
    // Maps a point on a unit sphere to the mouse shell. +z is the front.
    const shape=(x,y,z,lift=0)=>new THREE.Vector3(
      x*.23*(1-.13*Math.exp(-((z-.1)**2)/.1))*(1-.06*z),
      .075+(y>0?y*.19*(1-.28*Math.max(0,z))*(1+.1*Math.exp(-((z+.3)**2)/.2)):y*.035)+lift,
      z*.36);
    const shellGeo=new THREE.SphereGeometry(1,48,32),sp=shellGeo.attributes.position;
    for(let i=0;i<sp.count;i++)sp.setXYZ(i,...shape(sp.getX(i),sp.getY(i),sp.getZ(i)).toArray());
    shellGeo.computeVertexNormals();
    add(shellGeo,mat(0x252a33));
    const top=(x,z,lift)=>shape(x,Math.sqrt(Math.max(0,1-x*x-z*z)),z,lift);
    // One button surface on each side of the centre gap.
    const buttons=[-1,1].map(sx=>{
      const g=new THREE.PlaneGeometry(1,1,10,14),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const z=.08+(p.getY(i)+.5)*.82,edge=Math.sqrt(1-z*z)*.93;
        p.setXYZ(i,...top(sx*(.05+(p.getX(i)+.5)*Math.max(0,edge-.05)),z,.006).toArray());
      }
      g.computeVertexNormals();
      const m=mat(0x333a46);m.side=THREE.DoubleSide;
      return {o:add(g,m),sx};
    });
    const wheel=add(new THREE.CylinderGeometry(.058,.058,.045,24),mat(0xcfd6e0),0,top(0,.46,-.012).y,.46*.36);
    wheel.rotation.z=Math.PI/2;
    const rim=[...Array(64)].map((_,i)=>{const t=i/64*Math.PI*2;return shape(Math.sin(t)*1.005,0,Math.cos(t)*1.005);});
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim,true),96,.011,8,true),mat(0xaab4c2));
    add(new THREE.SphereGeometry(.016,12,8),mat(0xe8bd55,true),...top(0,-.25,.004).toArray());
    mouse.scale.set(1.3,1.35,1.42);
    const ring=new THREE.Mesh(new THREE.RingGeometry(.34,.45,40),new THREE.MeshBasicMaterial({color:0xe8bd55,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
    ring.rotation.x=-Math.PI/2;ring.position.y=.06;rig.add(ring);
    // His right hand holds still on the mouse; only the index finger clicks.
    const axis=new THREE.Vector3();
    // A single click, then a double click, repeating every 3.2 seconds. Returns 0 (up) to 1 (down).
    const clickAt=s=>Math.max(...[.5,2,2.24].map(c=>{const d=(s%3.2-c)/.09;return Math.abs(d)<1?Math.cos(d*Math.PI/2):0;}));
    let view=1;
    const arms={};
    for(const s of ['L','R']){
      const own=nodes.filter(n=>new RegExp('^(palm|thumb|f_).*'+s+'$').test(n.o.name));
      const arm={upper:bone('upper_arm'+s),fore:bone('forearm'+s),hand:bone('hand'+s),finger:bone('f_middle01'+s),
        index:bone('f_index01'+s),tip:bone('f_index03'+s),own,rest:own.map(n=>n.from.quaternion.clone())};
      arm.x=Math.sign(arm.upper.getWorldPosition(new THREE.Vector3()).x);arms[s]=arm;
    }
    // Each keyboard key and which half of the keyboard it is on.
    const keys=[];model.traverse(o=>{if(/^KEYS/.test(o.name)&&o.isMesh)keys.push({o,x:Math.sign(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).x-kc.x)});});
    const goal=new THREE.Vector3(),reach=new THREE.Vector3();
    const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
    const dq=new THREE.Quaternion(),pq=new THREE.Quaternion(),flat=new THREE.Quaternion(),id=new THREE.Quaternion();
    // Turns a bone so that the wrist moves towards the goal.
    const aim=(hand,j,to,weight)=>{
      j.getWorldPosition(A);hand.getWorldPosition(B);
      dq.setFromUnitVectors(B.sub(A).normalize(),C.copy(to).sub(A).normalize());
      dq.slerp(id,1-weight);j.parent.getWorldQuaternion(pq);
      j.quaternion.premultiply(pq.clone().invert().multiply(dq).multiply(pq));j.updateMatrixWorld(true);
    };
    const head=['spine005','spine006'].map(n=>model.getObjectByName(n)).filter(Boolean);
    const turn=new THREE.Quaternion(),euler=new THREE.Euler();

    let mx=0,my=0,hx=0,hy=0,q=0,m=0,x=0,alpha=1,last=performance.now();
    addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5;},{passive:true});

    // Where he sits behind the later sections: [sideways shift, opacity]
    const SPOTS={skills:[.25,.9],journey:[-.25,1],contact:[-.25,.8]};
    function frame(t){
      requestAnimationFrame(frame);
      const dt=Math.min(.05,(t-last)/1000);last=t;
      const calm=still(),wide=innerWidth>800,k=calm?1:1-Math.exp(-dt*9);

      let cur='home';
      for(const s of document.querySelectorAll('main>section[id]'))if(s.getBoundingClientRect().top<innerHeight*.5)cur=s.id;

      // Scroll positions: m is home -> about, q is close-up -> sitting at the desk.
      const top=work.offsetTop;
      m+=(clamp(window.scrollY/((top-innerHeight*.2)*.85||1))*(wide?1:0)-m)*k;
      // Scrolling past this point starts the sit-down, which then plays on its own.
      const want=window.scrollY>top-innerHeight*.55?1:0;
      u=calm||work.getBoundingClientRect().bottom<innerHeight*.5?want:clamp(u+Math.sign(want-u)*Math.min(Math.abs(want-u),dt/1.5));
      q=u;

      // Sideways position and visibility of the canvas.
      const past=work.getBoundingClientRect().bottom<innerHeight*.6;
      let tx,op;
      if(past)[tx,op]=SPOTS[cur]||[.25,.15];
      else{tx=-.27*ease(m,0,1)*(1-ease(q,.15,.75));op=1;}
      if(!wide){tx=0;op=cur==='home'||cur==='work'?1:.14;}
      x+=(tx-x)*k;alpha+=(op-alpha)*k;
      canvas.classList.toggle('behind',!wide&&cur!=='home');
      canvas.style.transform=`translateX(${x*100}vw)`;
      canvas.style.opacity=alpha;
      canvas.style.setProperty('--fade',ease(q,0,.3));
      if(alpha<.02)return;

      // View from the right while he is on the right of the page, from the left when he crosses over.
      const goalView=wide&&past&&tx<0?-1:1;
      view=calm?goalView:view+(goalView-view)*(1-Math.exp(-dt*3.5));

      // Pose: blend from the standing close-up into the seated typing animation.
      mixer.update(calm?0:dt);
      for(const n of nodes){
        const sit=ease(q,n.stage[0],n.stage[1]);
        n.o.position.lerpVectors(n.p,n.from.position,sit);
        n.o.quaternion.slerpQuaternions(n.q,n.from.quaternion,sit);
        n.o.scale.lerpVectors(n.s,n.from.scale,sit);
        if(n.o.morphTargetInfluences)n.from.morphTargetInfluences.forEach((v,i)=>n.o.morphTargetInfluences[i]=v);
      }

      // Lean forward a little on the way down, as a person does before sitting.
      if(chest)chest.quaternion.multiply(turn.setFromEuler(euler.set(Math.sin(Math.PI*ease(q,.25,.8))*.28,0,0)));

      // Head: follows the cursor, and faces the About text on the right.
      const face=m*(1-ease(q,0,.6));
      hx+=((calm?.7*face:mx*.8*(1-face)+.7*face)-hx)*.09;hy+=((calm?0:my*.45*(1-.5*face))-hy)*.09;
      for(const bone of head)bone.quaternion.multiply(turn.setFromEuler(euler.set(hy*.5,hx*.45,0)));

      // Desk, chair and computer rise into place while fading in.
      const show=ease(q,.2,.45);
      for(const o of rise)o.position.y-=(1-show)*5;
      for(const d of desk){
        d.mesh.visible=show>.01;
        d.mesh.material.transparent=d.transparent||show<.99;
        d.mesh.material.opacity=d.opacity*show;
      }

      // Camera: one continuous pull back and swing to a three-quarter view.
      const c=ease(q,0,.55),angle=mix(0,view>0?view*52:view*42,c)*Math.PI/180,dist=mix(16.5,47,c);
      target.set(0,mix(12.05,7.1,c),0);
      camera.fov=mix(20,24,c);camera.updateProjectionMatrix();
      camera.position.set(Math.sin(angle)*dist,target.y+mix(.2,8,c),Math.cos(angle)*dist);
      camera.lookAt(target);
      cyan.intensity=mix(2.2,1.2,c);pink.intensity=mix(2.2,.3,c);
      // Move the right hand from the keyboard to the mouse, with small natural movements.
      const slide=calm?0:Math.sin(t*.0017)*.09,drift=calm?0:Math.sin(t*.0011)*.07;
      // The mouse sits on the side you can see: it changes hands while he crosses the page.
      const arm=view>0?Object.values(arms).find(a=>a.x!==side):Object.values(arms).find(a=>a.x===side);
      const near=ease(Math.abs(view),.35,.9),{upper,fore,hand,finger,index,tip}=arm;
      home.x=kc.x+arm.x*reachX;
      rig.position.set(home.x,home.y-(1-show)*5,home.z);
      const press=calm||q<.99?0:clickAt(t/1000);
      mouse.position.set(slide,0,drift+.1);
      // The button under the index finger dips and lights up on each click.
      for(const bt of buttons){const down=bt.sx===-arm.x?press:0;bt.o.position.y=-down*.008;bt.o.material.emissive.set(0xe8bd55);bt.o.material.emissiveIntensity=down*.6;}
      const wave=calm||q<.99?1:clamp(((t/1000%3.2)-(t/1000%3.2<2?.5:2.24))/.4);
      ring.position.set(slide,.06,drift);ring.scale.setScalar(1+wave*1.1);
      ring.material.opacity=wave>0&&wave<1?(1-wave)*near:0;
      for(const o of mouseParts){o.visible=show>.01;o.material.opacity=show*near;}
      const grab=ease(q,.82,1)*near;
      // The hand on the mouse is not typing, so the keys on its side stay up (0 is the unpressed height).
      for(const key of keys)if(key.x===arm.x)key.o.position.y*=1-grab;
      if(grab>0&&upper&&fore&&hand&&finger){
        arm.own.forEach((n,i)=>n.o.quaternion.slerp(arm.rest[i],grab));
        model.updateMatrixWorld(true);
        hand.getWorldQuaternion(flat);
        hand.getWorldPosition(A);finger.getWorldPosition(B);
        // Point the hand straight ahead over the mouse, whatever angle the typing pose had.
        B.sub(A);C.set(B.x,0,B.z).normalize();
        dq.setFromUnitVectors(C,new THREE.Vector3(0,0,1));
        B.applyQuaternion(dq);flat.premultiply(dq);
        goal.set(home.x+slide,home.y+.37,home.z+drift-.07).sub(B);
        hand.getWorldPosition(reach).lerp(goal,grab);
        reach.y+=Math.sin(Math.PI*grab)*.35;
        for(let i=0;i<8;i++){aim(hand,fore,reach,1);aim(hand,upper,reach,.6);}
        hand.parent.getWorldQuaternion(pq);hand.quaternion.copy(pq.invert().multiply(flat));
        // Curl the fingers onto the mouse; the index finger also dips on each click.
        for(const n of arm.own){
          const o=n.o;if(!/^f_(index|middle|ring|pinky)0?2|^f_(index|middle|ring|pinky)\.?02/.test(o.name)&&o!==index)continue;
          const bend=o===index?grab*(.15+.6*press):.45*grab;if(!bend)continue;
          model.updateMatrixWorld(true);
          o.getWorldPosition(A);(o.children[0]||o).getWorldPosition(B);
          axis.crossVectors(B.sub(A).normalize(),C.set(0,-1,0)).normalize();
          dq.setFromAxisAngle(axis,bend);o.parent.getWorldQuaternion(pq);
          o.quaternion.premultiply(pq.clone().invert().multiply(dq).multiply(pq));
        }
      }

      // Monitor light: fades in once he is seated, with a slight flicker like a live screen.
      const lit=ease(q,.6,1),flicker=calm?1:1+Math.sin(t*.0041)*.07+Math.sin(t*.0137)*.04;
      if(headBone){
        model.updateMatrixWorld(true);headBone.getWorldPosition(headAt);
        screenGlow.position.lerpVectors(headAt,screenAt,.55);
      }
      screenGlow.intensity=34*lit*flicker;
      // Dim the room a little so the screen light reads on his face.
      hemi.intensity=mix(1.75,1.15,lit);sun.intensity=mix(1.7,.8,lit);
      renderer.render(scene,camera);
    }
    requestAnimationFrame(frame);
  }).catch(err=>console.error('Character failed to load',err));
}
