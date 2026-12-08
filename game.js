import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10232f);
scene.fog = new THREE.Fog(0x10232f, 62, 145);
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, .1, 220);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;

scene.add(new THREE.HemisphereLight(0xbdeaff, 0x142430, 2.15));
const sun = new THREE.DirectionalLight(0xdff6ff, 3.2);
sun.position.set(-18, 38, 13); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -48; sun.shadow.camera.right = 48; sun.shadow.camera.top = 52; sun.shadow.camera.bottom = -52;
sun.shadow.bias = -.0004; scene.add(sun);
const blueGlow = new THREE.PointLight(0x1bbaff, 95, 55, 2); blueGlow.position.set(-23, 8, 22); scene.add(blueGlow);
const orangeGlow = new THREE.PointLight(0xff762e, 90, 55, 2); orangeGlow.position.set(23, 8, -24); scene.add(orangeGlow);

const mat = (color, roughness=.68, metalness=.05, extra={}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const turfMat = mat(0x12635a, .9);
const lineMat = mat(0xb9eee0, .66, 0, { emissive: 0x285e55, emissiveIntensity: .2 });
const darkMat = mat(0x0b1720, .85);
const ballMat = mat(0xf1f5f4, .36, .12);
const ballPatchMat = mat(0x344652, .55, .08);
const blueMat = mat(0x13aaf0, .29, .42, { emissive: 0x0570bf, emissiveIntensity: .35 });
const orangeMat = mat(0xff783d, .3, .36, { emissive: 0xa5350c, emissiveIntensity: .24 });
const glassBlue = mat(0x122d3b, .25, .6, { metalness: .48 });
const tireMat = mat(0x11171b, .9);
const arena = new THREE.Group(); scene.add(arena);

function box(parent, x,y,z, sx,sy,sz, material, options={}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), material);
  mesh.position.set(x,y,z); mesh.castShadow = options.cast ?? true; mesh.receiveShadow = options.receive ?? true; parent.add(mesh); return mesh;
}
function line(parent, points, material, thickness=.055) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length*5), thickness, 6, false), material);
  mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function createPitch() {
  box(arena, 0,-.55,0, 51,1.1,81, mat(0x0b1720), {cast:false});
  box(arena, 0,-.02,0, 47,.12,77, turfMat, {cast:false});
  const stripeMats=[mat(0x137068,.94),mat(0x12655e,.94)];
  for(let i=0;i<10;i++) box(arena,0,.045,-34.65+i*7.7,46,.025,7.68,stripeMats[i%2],{cast:false,receive:false});
  // Crisp pitch markings
  box(arena,0,.09,0, .14,.035,74,lineMat,{cast:false,receive:false});
  box(arena,-22.6,.09,0,.12,.035,74,lineMat,{cast:false,receive:false}); box(arena,22.6,.09,0,.12,.035,74,lineMat,{cast:false,receive:false});
  for(const z of [-36.5,36.5]) box(arena,0,.09,z,45.2,.035,.13,lineMat,{cast:false,receive:false});
  // Center circle and kickoff dot
  const circlePts=[]; for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;circlePts.push([Math.cos(a)*7,.12,Math.sin(a)*7]);} line(arena,circlePts,lineMat,.075);
  box(arena,0,.12,0,.55,.07,.55,lineMat,{cast:false});
  // Goal boxes
  for(const z of [-1,1]){
    const gz=z*29.8;
    box(arena,0,.095,gz,20,.035,.12,lineMat,{cast:false,receive:false});
    box(arena,-10,.095,z*33.1,.12,.035,6.6,lineMat,{cast:false,receive:false});
    box(arena,10,.095,z*33.1,.12,.035,6.6,lineMat,{cast:false,receive:false});
  }
  // Outer low arena wall and luminous rails
  box(arena,0,1.15,-38.9,48,2.4,.75,darkMat); box(arena,0,1.15,38.9,48,2.4,.75,darkMat);
  box(arena,-23.5,1.15,0,.75,2.4,77,darkMat); box(arena,23.5,1.15,0,.75,2.4,77,darkMat);
  const cyan=mat(0x39cfff,.3,.2,{emissive:0x13a9ed,emissiveIntensity:1.6});
  const amber=mat(0xff8a4c,.3,.2,{emissive:0xf06429,emissiveIntensity:1.5});
  box(arena,-23.48,2.3,0,.12,.08,77,cyan,{cast:false}); box(arena,23.48,2.3,0,.12,.08,77,amber,{cast:false});
  box(arena,0,2.3,-38.48,48,.08,.12,amber,{cast:false}); box(arena,0,2.3,38.48,48,.08,.12,cyan,{cast:false});
  // goals, recessed nets, and luminous crossbars
  makeGoal(-1, amber); makeGoal(1, cyan);
  // Boost pads
  for(const z of [-26,-15,-5,5,15,26]) for(const x of [-17,17]) makePad(x,z);
}
function makeGoal(side, glowMat){
  const z=side*37.75, back=side*42.1, w=10.4, h=5.1;
  const postMat=mat(0xe4f6fb,.27,.25,{emissive:glowMat.color,emissiveIntensity:.3});
  box(arena,-w/2,h/2,z,.33,h,.38,postMat); box(arena,w/2,h/2,z,.33,h,.38,postMat); box(arena,0,h,z,w+.3,.34,.42,postMat);
  box(arena,-w/2,.055,side*40,w,.1,4,darkMat,{cast:false});
  const netMat=mat(0x7293a0,.8,.05,{wireframe:true,transparent:true,opacity:.36});
  const net=new THREE.Mesh(new THREE.BoxGeometry(w, h, 4),netMat); net.position.set(0,h/2,side*40); arena.add(net);
  for(let x=-w/2;x<=w/2+.1;x+=1.3) line(arena,[[x,.12,z],[x,.12,back],[x,h,back],[x,h,z]],netMat,.018);
  for(let y=.4;y<h;y+=.8) line(arena,[[-w/2,y,z],[-w/2,y,back],[w/2,y,back],[w/2,y,z]],netMat,.018);
  // slim glow over goal mouth
  box(arena,0,h+.25,z,w+.7,.055,.07,glowMat,{cast:false});
}
function makePad(x,z){
  const group=new THREE.Group(); group.position.set(x,.16,z); arena.add(group);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.68,.75,.12,20),mat(0x263e48,.42,.3)); base.position.y=.02; group.add(base);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.54,.075,8,24),mat(0x56d7ff,.27,.2,{emissive:0x1aaeff,emissiveIntensity:1.2})); ring.rotation.x=Math.PI/2; ring.position.y=.1; group.add(ring);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,.07,6),mat(0xa6eeff,.3,.1,{emissive:0x35bbff,emissiveIntensity:1})); core.position.y=.09; group.add(core);
  group.userData.ring=ring; pads.push(group);
}
const pads=[];
createPitch();

// Stadium tiers, animated crowd lights, and roof trusses frame the field.
const crowdMats=[mat(0x193240,.98),mat(0x223b48,.98),mat(0x162b38,.98),mat(0x29414a,.98)];
for(const side of [-1,1]){
  const z=side*48;
  for(let row=0;row<5;row++){
    box(arena,0,2.2+row*1.35,z+side*row*.75,58-row*1.2,1.05,2.3,crowdMats[row%4]);
    box(arena,0,2.72+row*1.35,z+side*row*.75,57-row*1.2,.07,.12,mat(row%2?0x567580:0x41616d,.45,.2));
  }
}
for(const side of [-1,1]){
  for(let row=0;row<3;row++) box(arena,side*(27+row*2),3.7+row*1.4,0,2.2,1.1,75,crowdMats[(row+1)%4]);
}
const roofMat=mat(0x152a36,.62,.3);
for(const z of [-53,53]){
  box(arena,0,11.3,z,61,.38,2.4,roofMat);
  for(let x=-27;x<=27;x+=9){box(arena,x,10.8,z,.18,2.1,.2,mat(0x3f6474,.5,.5)); const lamp=new THREE.PointLight(0xdff8ff,35,18,2);lamp.position.set(x,9.3,z);scene.add(lamp);}
}
for(const x of [-29,29]){box(arena,x,11.4,0,2,.4,93,roofMat);for(let z=-35;z<=35;z+=14)box(arena,x,10.8,z,.18,2,.18,mat(0x3f6474,.5,.5));}
// Tiny crowd pixels give the stands scale without clutter.
const crowdGeo=new THREE.BufferGeometry(), crowdPos=[], crowdCol=[];
const crowdColors=[new THREE.Color(0x52bbdc),new THREE.Color(0xff8953),new THREE.Color(0xe4f5ef),new THREE.Color(0x243b49)];
for(let i=0;i<1450;i++){
  const side=Math.random()<.5?0:1, u=Math.random()*54-27, row=Math.floor(Math.random()*5), y=2.8+row*1.35+Math.random()*.55;
  let x,z; if(side===0){x=u;z=(Math.random()<.5?-1:1)*(49+row*.75);}else{x=(Math.random()<.5?-1:1)*(27+Math.floor(Math.random()*3)*2);z=Math.random()*72-36;}
  crowdPos.push(x,y,z);const c=crowdColors[Math.floor(Math.random()*crowdColors.length)];crowdCol.push(c.r,c.g,c.b);
}
crowdGeo.setAttribute('position',new THREE.Float32BufferAttribute(crowdPos,3));crowdGeo.setAttribute('color',new THREE.Float32BufferAttribute(crowdCol,3));
const crowd=new THREE.Points(crowdGeo,new THREE.PointsMaterial({size:.16,vertexColors:true,sizeAttenuation:true}));arena.add(crowd);

function makeCar(colorMat, accent, isPlayer){
  const root=new THREE.Group(); scene.add(root);
  const body=new THREE.Group(); root.add(body);
  const paint=colorMat;
  const darkAccent=mat(accent,.3,.4,{emissive:accent,emissiveIntensity:.42});
  const chassis=box(body,0,.63,0,1.65,.55,2.8,paint);
  chassis.geometry.dispose(); chassis.geometry=new THREE.BoxGeometry(1.65,.48,2.6);
  const hood=new THREE.Mesh(new THREE.BoxGeometry(1.5,.24,1.12),paint);hood.position.set(0,.94,-.66);hood.rotation.x=-.06;hood.castShadow=true;body.add(hood);
  const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.05,.48,1.02),glassBlue);cabin.position.set(0,1.13,.18);cabin.castShadow=true;body.add(cabin);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.12,.13,.95),paint);roof.position.set(0,1.42,.16);body.add(roof);
  box(body,0,.52,1.16,1.9,.13,.2,darkAccent);
  box(body,0,1.08,1.36,1.75,.12,.12,paint);
  box(body,0,.72,-1.15,1.72,.1,.18,darkAccent);
  const bumper=box(body,0,.46,-1.38,1.72,.18,.22,mat(0x172630,.4,.4));
  // Headlamps + rear lights
  const headMat=mat(0xc8f6ff,.2,.1,{emissive:0x79dfff,emissiveIntensity:2});
  const tailMat=mat(0xff4a48,.3,.1,{emissive:0xe51e22,emissiveIntensity:1.4});
  for(const x of [-.57,.57]){box(body,x,.77,-1.315,.34,.1,.06,headMat,{cast:false});box(body,x,.72,1.315,.32,.08,.05,tailMat,{cast:false});}
  const wheels=[];
  for(const x of [-.83,.83])for(const z of [-.88,.92]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.24,16),tireMat);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.43,z);wheel.castShadow=true;body.add(wheel);wheels.push(wheel);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.21,.21,.25,12),darkAccent);hub.rotation.z=Math.PI/2;hub.position.set(x*1.01,.43,z);body.add(hub);
  }
  // Angular fenders
  for(const x of [-.82,.82])for(const z of [-.88,.92]){const f=new THREE.Mesh(new THREE.BoxGeometry(.24,.18,.94),paint);f.position.set(x,.77,z);body.add(f);}
  // Team stripe on hood, roof beacon
  box(body,0,1.069,-.67,.17,.025,.88,darkAccent,{cast:false});
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.13,12,8),darkAccent);beacon.position.set(0,1.56,.16);body.add(beacon);
  const flameGroup=new THREE.Group();body.add(flameGroup);
  const flame=new THREE.Mesh(new THREE.ConeGeometry(.25,.95,10),mat(0x58d9ff,.25,.1,{emissive:0x16aeff,emissiveIntensity:2}));flame.rotation.x=Math.PI/2;flame.position.set(0,.55,1.87);flameGroup.add(flame);
  const glow=new THREE.PointLight(isPlayer?0x21bfff:0xff7840,0,8,2);glow.position.set(0,.65,2.05);body.add(glow);
  root.userData={body,wheels,flameGroup,glow,isPlayer};return root;
}
const player=makeCar(blueMat,0x55d7ff,true);
const bot=makeCar(orangeMat,0xffa45d,false);
player.position.set(0,0,22);player.rotation.y=0;
bot.position.set(0,0,-22);bot.rotation.y=Math.PI;

const ballGroup=new THREE.Group();scene.add(ballGroup);
const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(1.25,32,24),ballMat);ballMesh.castShadow=true;ballMesh.receiveShadow=true;ballGroup.add(ballMesh);
// Dark pentagonal panels create a classic stitched ball motif.
for(let i=0;i<12;i++){
  const v=new THREE.Vector3(Math.sin(i*2.399)*.74,Math.cos(i*2.399)*.67,Math.sin(i*1.73)*.72).normalize();
  const patch=new THREE.Mesh(new THREE.CircleGeometry(.27,5),ballPatchMat);
  patch.position.copy(v.multiplyScalar(1.247));patch.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),v);ballGroup.add(patch);
}
const ballAura=new THREE.Mesh(new THREE.SphereGeometry(1.34,20,16),new THREE.MeshBasicMaterial({color:0xb8f4ff,transparent:true,opacity:.07,side:THREE.BackSide}));ballGroup.add(ballAura);
const ballShadow=new THREE.Mesh(new THREE.CircleGeometry(1.1,24),new THREE.MeshBasicMaterial({color:0x031017,transparent:true,opacity:.34}));ballShadow.rotation.x=-Math.PI/2;ballShadow.position.y=.065;scene.add(ballShadow);

const keys=new Set();const touchKeys=new Set();
const ui={overlay:document.querySelector('#overlay'),play:document.querySelector('#playBtn'),status:document.querySelector('#statusText'),statusWrap:document.querySelector('#status'),player:document.querySelector('#playerScore'),bot:document.querySelector('#botScore'),timer:document.querySelector('#timer'),boost:document.querySelector('#boostValue'),boostArc:document.querySelector('#boostArc'),speed:document.querySelector('#speedValue'),goal:document.querySelector('#goalFlash'),goalText:document.querySelector('#goalText'),toast:document.querySelector('#toast'),controls:document.querySelector('#controlsCard'),paused:document.querySelector('#pausedTag')};
let playerScore=0,botScore=0,boost=100,seconds=300,active=false,paused=false,finished=false,kickoff=3,goalTimer=0,toastTimer=0,boosting=false;
const ball={p:new THREE.Vector3(0,1.3,0),v:new THREE.Vector3(),spin:new THREE.Vector3()};
const carState={p:player.position,v:new THREE.Vector3(),yaw:0,grounded:true,jumpLock:false};
const botState={p:bot.position,v:new THREE.Vector3(),yaw:Math.PI,grounded:true};
const clock=new THREE.Clock();let elapsed=0, cameraLook=new THREE.Vector3();

function setStatus(text){ui.status.innerHTML=text;ui.statusWrap.style.opacity=text?1:0;}
function toast(text){ui.toast.textContent=text;ui.toast.classList.add('show');toastTimer=1.6;}
function showGoal(text){ui.goalText.textContent=text;ui.goal.classList.add('show');goalTimer=2.5;}
function resetPositions(){
  carState.p.set(0,.03,22);carState.v.set(0,0,0);carState.yaw=0;carState.grounded=true;player.rotation.y=0;
  botState.p.set(0,.03,-22);botState.v.set(0,0,0);botState.yaw=Math.PI;bot.rotation.y=Math.PI;
  ball.p.set(0,1.3,0);ball.v.set(0,0,0);ball.spin.set(0,0,0);ballGroup.position.copy(ball.p);
  kickoff=3;setStatus(`KICK OFF IN <b>${kickoff}</b>`);
}
function startMatch(){ui.overlay.classList.add('hidden');active=true;paused=false;finished=false;playerScore=0;botScore=0;boost=100;seconds=300;ui.player.textContent='0';ui.bot.textContent='0';ui.paused.classList.remove('show');resetPositions();toast('FIRST TO 3 GOALS WINS');}
ui.play.addEventListener('click',startMatch);
window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(key))e.preventDefault();keys.add(key);if(key==='escape'||key==='p')togglePause();if(key==='r'&&active){playerScore=0;botScore=0;boost=100;seconds=300;ui.player.textContent='0';ui.bot.textContent='0';finished=false;resetPositions();}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>keys.clear());
for(const button of document.querySelectorAll('[data-key]')){
  const key=button.dataset.key;const down=e=>{e.preventDefault();touchKeys.add(key);};const up=e=>{e.preventDefault();touchKeys.delete(key);};
  button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('pointerleave',up);
}
function held(...names){return names.some(n=>keys.has(n)||touchKeys.has(n));}
function togglePause(){if(!active||finished)return;paused=!paused;ui.paused.classList.toggle('show',paused);if(paused)setStatus('MATCH PAUSED');else setStatus('');}
document.querySelector('#pauseBtn').addEventListener('click',togglePause);document.querySelector('#resumeBtn').addEventListener('click',togglePause);
document.querySelector('#soundBtn').addEventListener('click',e=>{e.currentTarget.classList.toggle('muted');toast('SOUND EFFECTS COMING SOON');});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));});

function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
function updateCar(dt){
  const throttle=(held('w','arrowup')?1:0)-(held('s','arrowdown')?1:0);
  const steer=(held('a','arrowleft')?1:0)-(held('d','arrowright')?1:0);
  const speed=Math.hypot(carState.v.x,carState.v.z);
  const reversing=throttle<0?-1:1;
  carState.yaw+=steer*dt*(1.9+Math.min(speed*.14,2.1))*reversing*(held('shift')?.72:1);
  const forward=new THREE.Vector3(Math.sin(carState.yaw),0,-Math.cos(carState.yaw));
  const boostingNow=held('shift')&&boost>0&&throttle>=0&&kickoff<=0;
  boosting=boostingNow;
  if(throttle)carState.v.addScaledVector(forward,throttle*(boostingNow?30:15)*dt);
  if(boostingNow){boost=Math.max(0,boost-31*dt);carState.v.addScaledVector(forward,14*dt);}
  else boost=Math.min(100,boost+8.5*dt);
  if(held(' ')&&carState.grounded&&!carState.jumpLock){carState.p.y=.16;carState.v.y=7.6;carState.grounded=false;carState.jumpLock=true;}
  if(!held(' '))carState.jumpLock=false;
  if(!carState.grounded){carState.v.y-=18*dt;carState.p.y+=carState.v.y*dt;if(carState.p.y<=.03){carState.p.y=.03;carState.v.y=0;carState.grounded=true;}}
  const drag=Math.pow(throttle===0? .978 : .992,dt*60);carState.v.x*=drag;carState.v.z*=drag;
  const max=boostingNow?25:17;const vlen=Math.hypot(carState.v.x,carState.v.z);if(vlen>max){carState.v.x*=max/vlen;carState.v.z*=max/vlen;}
  carState.p.x+=carState.v.x*dt;carState.p.z+=carState.v.z*dt;
  carState.p.x=clamp(carState.p.x,-21.5,21.5);carState.p.z=clamp(carState.p.z,-36.6,36.6);
  player.rotation.y=carState.yaw;player.userData.body.rotation.z=clamp(-steer*speed*.008,-.12,.12);
  player.userData.wheels.forEach((w,i)=>{w.rotation.x+=speed*dt*(i%2?1:-1)*.7;});
  player.userData.flameGroup.visible=boostingNow;player.userData.flameGroup.scale.setScalar(.78+Math.random()*.55);player.userData.glow.intensity=boostingNow?7:0;
  if(boostingNow&&Math.random()<.48){const spark=new THREE.Mesh(new THREE.SphereGeometry(.08,6,5),mat(0x61dfff,.3,0,{emissive:0x18aaff,emissiveIntensity:2}));spark.position.copy(player.position).add(new THREE.Vector3((Math.random()-.5)*.4,.48,1.7));scene.add(spark);setTimeout(()=>{scene.remove(spark);spark.geometry.dispose();},230);}
}
function updateBot(dt){
  const toBall=new THREE.Vector3(ball.p.x-botState.p.x,0,ball.p.z-botState.p.z);
  // Stay behind the ball relative to the player's goal, then commit toward the shot.
  const target=new THREE.Vector3(ball.p.x*.72,0,ball.p.z-4.1);
  if(ball.p.z>botState.p.z-1)target.set(ball.p.x*.8,0,ball.p.z-2.0);
  target.x=clamp(target.x,-18,18);target.z=clamp(target.z,-34,32);
  const desire=target.sub(botState.p);let desiredYaw=Math.atan2(desire.x,-desire.z);
  let angle=Math.atan2(Math.sin(desiredYaw-botState.yaw),Math.cos(desiredYaw-botState.yaw));
  botState.yaw+=clamp(angle,-2.6*dt,2.6*dt);
  const alignment=Math.max(.15,Math.cos(angle));const forward=new THREE.Vector3(Math.sin(botState.yaw),0,-Math.cos(botState.yaw));
  const pace=toBall.length()>5?11.2:7.8;
  botState.v.addScaledVector(forward,pace*dt*alignment);
  botState.v.x*=Math.pow(.985,dt*60);botState.v.z*=Math.pow(.985,dt*60);
  const len=Math.hypot(botState.v.x,botState.v.z);if(len>12){botState.v.multiplyScalar(12/len);}
  botState.p.x+=botState.v.x*dt;botState.p.z+=botState.v.z*dt;
  botState.p.x=clamp(botState.p.x,-21.4,21.4);botState.p.z=clamp(botState.p.z,-36,36);
  bot.rotation.y=botState.yaw;bot.userData.body.rotation.z=clamp(-angle*.055,-.1,.1);
  bot.userData.wheels.forEach((w,i)=>{w.rotation.x+=len*dt*(i%2?1:-1)*.7;});
  bot.userData.flameGroup.visible=len>10.7;bot.userData.flameGroup.scale.setScalar(.9+Math.random()*.35);bot.userData.glow.intensity=len>10.7?3:0;
}
function hitCar(carState,car,force=1){
  const dx=ball.p.x-carState.p.x,dz=ball.p.z-carState.p.z;
  const d=Math.hypot(dx,dz),min=1.25+1.15;
  if(d<min&&ball.p.y<carState.p.y+2.25){
    const nx=d>.001?dx/d:0,nz=d>.001?dz/d:-1,overlap=min-d;
    ball.p.x+=nx*overlap;ball.p.z+=nz*overlap;
    const carSpeed=carState.v.x*nx+carState.v.z*nz;
    const forwardX=Math.sin(carState.yaw),forwardZ=-Math.cos(carState.yaw);
    const hitPower=Math.max(4.5,Math.abs(carSpeed)*.78+carState.v.length()*.5);
    ball.v.x+=nx*hitPower*.68+forwardX*1.25*force;
    ball.v.z+=nz*hitPower*.68+forwardZ*1.25*force;
    ball.v.y=Math.max(ball.v.y,Math.min(7,2.2+Math.max(0,carState.p.y-.1)*2+carState.v.length()*.1));
    ball.spin.set(ball.v.z*.3,ball.v.x*.3,-ball.v.x*.2);
    if(car===player&&Math.random()<.24)toast('NICE TOUCH');
  }
}
function updateBall(dt){
  ball.v.y-=9.8*dt;ball.p.addScaledVector(ball.v,dt);
  if(ball.p.y<1.25){ball.p.y=1.25;if(ball.v.y<0)ball.v.y=-ball.v.y*.62;ball.v.x*=.994;ball.v.z*=.994;if(Math.abs(ball.v.y)<.8)ball.v.y=0;}
  if(Math.abs(ball.p.x)>22.15){ball.p.x=Math.sign(ball.p.x)*22.15;ball.v.x=-ball.v.x*.72;}
  const inMouth=Math.abs(ball.p.x)<5.05&&ball.p.y<5.05;
  if(!inMouth&&Math.abs(ball.p.z)>37.8){ball.p.z=Math.sign(ball.p.z)*37.8;ball.v.z=-ball.v.z*.74;}
  if(Math.abs(ball.p.z)>42){ball.p.z=Math.sign(ball.p.z)*42;ball.v.z=-ball.v.z*.6;}
  ball.v.multiplyScalar(Math.pow(.997,dt*60));ball.spin.x+=ball.v.z*dt*.55;ball.spin.z-=ball.v.x*dt*.55;
  ballGroup.position.copy(ball.p);ballMesh.rotation.set(ball.spin.x,ball.spin.y,ball.spin.z);
  ballShadow.position.set(ball.p.x,.07,ball.p.z);const shadowScale=clamp(1.4-(ball.p.y-1.25)*.09,.55,1.4);ballShadow.scale.setScalar(shadowScale);
  hitCar(carState,player,1);hitCar(botState,bot,1.08);
  for(const pad of pads){if(pad.userData.ring.visible&&Math.hypot(ball.p.x-pad.position.x,ball.p.z-pad.position.z)<1.5){ball.v.x+=(ball.p.x-pad.position.x)*2;ball.v.z+=(ball.p.z-pad.position.z)*2;}}
  if(Math.abs(ball.p.z)>37.7&&inMouth){
    const scorer=ball.p.z<0?'player':'bot';scoreGoal(scorer);return;
  }
  for(const pad of pads){pad.userData.ring.rotation.z+=dt*.9;pad.children[2].rotation.y+=dt*.7;}
}
function scoreGoal(scorer){
  if(scorer==='player'){playerScore++;ui.player.textContent=playerScore;showGoal('GOAL!');}
  else{botScore++;ui.bot.textContent=botScore;showGoal('BOT SCORES');}
  active=false;setStatus('');ball.v.set(0,0,0);
  if(playerScore>=3||botScore>=3){finished=true;goalTimer=3.1;const win=playerScore>=3;ui.goalText.textContent=win?'YOU WIN!':'GAME OVER';ui.goal.querySelector('.goal-kicker').textContent=win?'ARENA CHAMPION':'THE BOT TAKES IT';setTimeout(()=>{ui.overlay.classList.remove('hidden');ui.overlay.querySelector('.eyebrow').innerHTML=`<span></span> ${win?'VICTORY — FINAL SCORE':'MATCH COMPLETE'}`;ui.overlay.querySelector('h1').innerHTML=win?'YOU OWNED<br><em>THE ARENA.</em>':'RUN IT<br><em>BACK.</em>';ui.overlay.querySelector('p').textContent=`Final score ${playerScore} — ${botScore}. First to 3.`;ui.play.querySelector('span').textContent='PLAY AGAIN';},1200);}
  else{setTimeout(()=>{resetPositions();active=true;},2100);}
}
function updateUI(dt){
  ui.boost.textContent=Math.round(boost);ui.boostArc.style.strokeDashoffset=270.18*(1-boost/100);
  const speed=Math.round(Math.hypot(carState.v.x,carState.v.z)*13.2);ui.speed.textContent=String(speed).padStart(3,'0');
  if(active&&!paused){seconds=Math.max(0,seconds-dt);const mm=Math.floor(seconds/60),ss=Math.floor(seconds%60);ui.timer.textContent=`${mm}:${String(ss).padStart(2,'0')}`;if(seconds===0){finished=true;active=false;setStatus('TIME EXPIRED');showGoal(playerScore>botScore?'YOU WIN!':'DRAW!');setTimeout(()=>ui.overlay.classList.remove('hidden'),2200);}}
  if(goalTimer>0){goalTimer-=dt;if(goalTimer<=0)ui.goal.classList.remove('show');}
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.classList.remove('show');}
  if(kickoff>0&&active){countdownAcc-=dt;if(countdownAcc<=0){kickoff--;countdownAcc=1;if(kickoff>0)setStatus(`KICK OFF IN <b>${kickoff}</b>`);else{setStatus('');toast('GO!');}}}
  if(seconds<30&&active)ui.timer.style.color='#ff9975';else ui.timer.style.color='';
}
let countdownAcc=1;
function updateCamera(dt){
  const offset=new THREE.Vector3(0,7.8,12.7);offset.applyAxisAngle(new THREE.Vector3(0,1,0),carState.yaw);
  const desired=player.position.clone().add(offset);
  camera.position.lerp(desired,1-Math.exp(-dt*3.1));
  const look=player.position.clone().add(new THREE.Vector3(0,1.2,-4.8).applyAxisAngle(new THREE.Vector3(0,1,0),carState.yaw));
  look.lerp(ball.p,.16);cameraLook.lerp(look,1-Math.exp(-dt*4));camera.lookAt(cameraLook);
}
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.035);elapsed+=dt;
  if(active&&!paused){if(kickoff<=0){updateCar(dt);updateBot(dt);updateBall(dt);}else{player.userData.body.rotation.y=Math.sin(elapsed*2)*.012;updateBall(dt*.35);}}
  else{player.userData.flameGroup.visible=false;player.userData.glow.intensity=0;}
  updateUI(dt);
  if(!active||paused){pads.forEach((p,i)=>{p.userData.ring.rotation.z+=dt*.5;p.children[2].rotation.y+=dt*.45;});}
  crowd.rotation.y=Math.sin(elapsed*.08)*.002;
  updateCamera(dt);
  renderer.render(scene,camera);
}
resetPositions();setStatus('READY FOR KICKOFF');animate();
