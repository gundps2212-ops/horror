import * as T from 'three';
import './style.css';
import {renderRatio,sprintAllowed,playerFov} from './mobile-input.js';
import {bindTouchControls} from './touch-controls.js';
import {setMenuState,assetStatusLabel} from './menu-ui.js';
import {settings,unlockedChapter,nextEvent,canParanormal,rewardOnce,clues} from './ultimate.js';
import {DARK_AMBIENT,DARK_ENVIRONMENT,viewExposure,ghostFill} from './darkness.js';
import {addInteriorDetails,flashlightProfile} from './interior-art.js';
import {searchRoom,patrolDetection,nextSearchRoom,patrolStage} from './hiding.js';
import {gothicEstate} from './estate.js';
import {frameMode} from './render-policy.js';
import {tickAttack,pursuitSpeed,WINDUP,isConcealed,torchLabel} from './hunt.js';
import {FilmRenderer,rainField} from './film.js';
let Reflector=null;import('three/addons/objects/Reflector.js').then(m=>{Reflector=m.Reflector;}).catch(e=>console.warn('Mirror unavailable',e));
import {prepareAssets,realModel,animateModel,realSurface,applyEnvironment} from './real-assets.js';
import {surface,stainTexture,portraitTexture} from './art.js';
import { HorrorAudio } from './audio.js';
const sfx=new HorrorAudio();
const $=id=>document.getElementById(id);
const maps=['Haunted Mansion','Abandoned Hospital','Underground Prison','Haunted Village','Underground Lab','Dark Forest','Cursed Palace'];
const names=['Cursed Woman','Possessed Doll','Masked Keeper','Cursed Bride','Crawler','Shadow'];
const relics=[['Diary','Portrait','Brass key'],['Patient record','Doll fragment','Ward key'],['Guard log','Chain','Cell key'],['Wedding letter','Anklet','Shrine key'],['Experiment record','Fuse','Security key'],['Traveller note','Lantern','Forest key'],['Family seal','Ritual book','Final key']];
const colors=[0x6d5042,0x65736b,0x54545d,0x765642,0x405d64,0x385039,0x5c3c50];
const mobile=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>0&&!matchMedia('(pointer:fine)').matches);
document.body.classList.toggle('mobile',mobile);
const safeMode=sessionStorage.getItem('midnightSafe')==='1';let renderer;try{renderer=new T.WebGLRenderer({antialias:!mobile&&!safeMode,powerPreference:mobile?'low-power':'high-performance'});}catch(first){console.warn('Retry WebGL',first);renderer=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});}renderer.setPixelRatio(renderRatio(innerWidth,innerHeight,devicePixelRatio,mobile?'low':'medium',mobile));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=!mobile;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('game').append(renderer.domElement);const film=new FilmRenderer(renderer);
const experimental=$('experimentalEffects');experimental.checked=false;experimental.disabled=mobile;experimental.onchange=()=>{film.reset();};const quality=$('quality');quality.value=safeMode?'low':localStorage.getItem('midnightQuality')||(mobile?'low':'medium');if(!quality.value)quality.value='medium';const isHigh=()=>quality.value==='high'||quality.value==='ultra';let renderQuality=quality.value,slowFrames=0,renderWarmup=0;function applyQuality(){const q=quality.value;renderQuality=q;slowFrames=0;renderWarmup=0;localStorage.setItem('midnightQuality',q);renderer.setPixelRatio(renderRatio(innerWidth,innerHeight,devicePixelRatio,q,mobile));renderer.shadowMap.enabled=q!=='low';renderer.shadowMap.needsUpdate=true;renderer.toneMappingExposure=q==='ultra'?1.05:1.12;film.reset();if(typeof torch!=='undefined'&&torch){torch.castShadow=q!=='low';const size=q==='ultra'?2048:q==='high'?1024:512;if(torch.shadow.mapSize.x!==size){torch.shadow.mapSize.set(size,size);torch.shadow.map?.dispose();torch.shadow.map=null;}}}quality.onchange=()=>{sessionStorage.removeItem('midnightSafe');applyQuality();};
const camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.07,70);camera.rotation.order='YXZ';
const N=16,C=3.5,dirs=[[1,0],[-1,0],[0,1],[0,-1]],keys=new Set();let touchController=null,touchSprint=false;function resetInputs(){keys.clear();mx=my=0;touchSprint=false;touchController?.reset();}
let scene=new T.Scene(),grid=[],cells=[],enemies=[],items=[],hides=[],exit,torch,level=0,found=0,hold=0,battery=100,stamina=100,started=false,paused=true,ended=false,crouch=false,hidden=false,on=true,yaw=0,pitch=0,difficulty=1,scare=0,noise=0,notice=0,mx=0,my=0,ctx,hum;
const story=[
["12:03 AM — The Awakening","A knock wakes you in a room you do not recognize. A diary mentions six trapped souls.","The diary points to Ward 13. A missing child was taken there."],
["Ward 13 — The Silent Child","The missing child's doll is still moving. Recover the records before it sees you.","A patient record names the keeper of an underground prison."],
["The Keeper's Oath","The guard hid the truth behind the prison walls. Find his log and chain.","The log reveals a wedding that ended in a curse."],
["The Wedding That Never Ended","An abandoned village hides the bride's last letter. Her anklets still ring.","The letter identifies an experiment beneath the village."],
["Experiment 06","The laboratory tried to trap the souls. Something escaped into the tunnels.","The experiment record leads to the forest where the final seal was buried."],
["The Forest of Whispers","A traveller carried the seal into the woods. Follow the missing traveller's clues.","The recovered lantern reveals a route to the cursed palace."],
["The Last Ritual","All six spirits guard the source of the curse. Recover the final relics and escape.","The six souls are free. The nightmare ends."]
];
let health=3,hitCooldown=0,stepClock=0,heartClock=0,ghostClock=0,ambientClock=0,threat=0,footSide=1,journalOpen=false,journalText='';
let score=0,checkpoint=0,stageTime=0,cinematic=false,grace=0,flashlight=null,sleeper=null,flashReady=true,hiddenBonus=false,hideTime=0,beat=0,chapterIntro=true;
const difficultyLabel=()=>settings(level,mode).label;
const survivalGoal=()=>settings(level,mode).survival;
function points(n){score=Math.max(0,score+n);}
function save(){localStorage.setItem('midnight',String(level+1));localStorage.setItem('midnightScore',String(Math.floor(score)));}
let mode=localStorage.getItem('midnightMode')||'auto',eventClock=25,lastEvent='',hauntedProp=null,propMotion=0,bonusPanel=null,bonusDone=false,bonusOpen=false,achievements=[];try{achievements=JSON.parse(localStorage.getItem('midnightAchievements')||'[]');if(!Array.isArray(achievements))achievements=[];}catch{}let hudTime=0,guideTime=0;
function renderHud(){syncTorchUI();const vitals=document.querySelector('.hud-vitals');vitals.dataset.danger=grace>0?'safe':ghostState==='ATTACK'||ghostState==='CHASE'?'danger':ghostState==='SEARCH'?'search':'quiet';$('batteryMeter').value=battery;$('staminaMeter').value=stamina;$('batteryValue').textContent=Math.round(battery)+'%';$('staminaValue').textContent=Math.round(stamina)+'%'; $('ghostStatus').textContent=grace>0?'ENTITY: DORMANT':ghostState==='ATTACK'?'ENTITY: ATTACKING':ghostState==='CHASE'?'ENTITY: HUNTING':ghostState==='SEARCH'?'ENTITY: SEARCHING ROOM':ghostState==='LEAVE'?'ENTITY: LEAVING':ghostState==='OTHER'?'ENTITY: SEARCHING OTHER ROOMS':'ENTITY: ROAMING';$('room').textContent=roomName(camera.position.x,camera.position.z)+(level===0?(camera.position.x>7.5*C?' · FIRST FLOOR':camera.position.x>5.5*C?' · STAIRS':' · GROUND FLOOR'):'');$('chapter').textContent='CHAPTER '+(level+1)+' / 7 · '+maps[level]+' · '+(level===6?'All six entities':names[level]);$('objective').textContent=!flashReady?'Find the flashlight on the bedside table':found<3?'Recover: '+relics[level].join(' · '):hold<survivalGoal()?'Survive: '+Math.ceil(survivalGoal()-hold)+'s':!restored?'Restore power in the kitchen':'Reach the red exit and interact';$('health').textContent='LIVES '+health+' · '+(grace>0?'SAFE '+Math.ceil(grace)+'s':threat>.65?'DANGER':threat>.25?'NEARBY':'QUIET');$('dangerFill').style.width=Math.round(threat*100)+'%';$('stats').textContent='Score '+Math.floor(score)+' · '+difficultyLabel()+' · Relics '+found+'/3';}
const clock=new T.Clock(), v=new T.Vector3();
const key=(x,z)=>x+','+z;
const cell=(x,z)=>[Math.round(x/C),Math.round(z/C)];
const valid=(x,z)=>grid[x]?.[z]===1;
const rise=x=>level===0?T.MathUtils.clamp((x-5.5*C)/(2*C),0,1)*3.4:0;
const world=(p,y=0)=>new T.Vector3(p[0]*C,rise(p[0]*C)+y,p[1]*C);
let activeHide=null,hideSpots=[],hideReturn=null,hideLook=0,roomView=false,roomYaw=0,roomPitch=0;const roomCamera=new T.PerspectiveCamera(92,innerWidth/innerHeight,.06,70);roomCamera.rotation.order='YXZ';
let exterior=null,exteriorCamera=null,doors=[],furniture=[],panic=0,panicCooldown=0,breathClock=0,wasThreat=false;
const houseRooms=[['Bedroom',1,3,1,4],['Living room',1,3,6,8],['Kitchen',1,3,10,11],['Study',10,11,1,4],['Bathroom',10,11,6,8],['Storage room',10,11,10,11],['Secret archive',1,3,13,14],['Ritual chamber',10,11,13,14]];
function roomName(x,z){if(level!==0)return maps[level];const [a,b]=cell(x,z);return houseRooms.find(r=>a>=r[1]&&a<=r[2]&&b>=r[3]&&b<=r[4])?.[0]||(a===6||a===7?'Staircase':a>=8?'Upper hallway':'Ground-floor hallway');}
function mansionGrid(){grid=Array.from({length:N},()=>Array(N).fill(0));for(const [,x0,x1,z0,z1] of houseRooms)for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)grid[x][z]=1;for(let z=1;z<=14;z++){grid[5][z]=1;grid[8][z]=1;}for(const z of [3,7,10,13]){grid[4][z]=1;grid[9][z]=1;}grid[6][7]=grid[7][7]=1;cells=[];for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(valid(x,z))cells.push([x,z]);}

const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]);
function rng(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function texture(color,seed){const random=rng(seed),canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d');c.fillStyle='#'+new T.Color(color).getHexString();c.fillRect(0,0,128,128);for(let i=0;i<2400;i++){const n=random()*100|0;c.fillStyle='rgba('+n+','+n+','+n+','+(random()*.18)+')';c.fillRect(random()*128,random()*128,1+random()*8,1+random()*4);}c.strokeStyle='#17120f55';for(let y=0;y<128;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(128,y);c.stroke();}const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t;}
const material=(color,map)=>new T.MeshStandardMaterial({color,map,roughness:.94});
function mesh(geo,mat,pos,parent=scene){const o=new T.Mesh(geo,mat);o.position.copy(pos);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function box(x,y,z,w,h,d,mat,parent=scene){return mesh(new T.BoxGeometry(w,h,d),mat,new T.Vector3(x,y,z),parent);}
function releaseScene(root){
 const geos=new Set(),mats=new Set(),maps=new Set();root.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isLight){o.map?.dispose?.();o.dispose?.();}if(o.isInstancedMesh)o.dispose?.();});for(const m of mats){for(const k of ['map','normalMap','roughnessMap','metalnessMap','bumpMap','emissiveMap','aoMap','alphaMap'])if(m[k])maps.add(m[k]);m.dispose();}for(const t of maps)t.dispose();for(const g of geos)g.dispose();root.clear();}
function dispose(){hauntedProp=null;bonusPanel=null;humanSleep=null;humanSit=null;bedroomLight=null;film.reset();if(mirror&&typeof mirror.dispose==='function')mirror.dispose();if(exterior)releaseScene(exterior);exterior=null;exteriorCamera=null;stormLight=null;camera.removeFromParent();releaseScene(camera);releaseScene(scene);atmosphere=null;deathTimer=0;deathEnemy=null;mirrorGhost=null;mirrorTimer=0;weather=null;mirror=null;hand=null;supplies=[];powerBox=null;scareEvent=null;scriptDone=false;doors=[];furniture=[];}
function maze(random){grid=Array.from({length:N},()=>Array(N).fill(0));function visit(x,z){grid[x][z]=1;const ds=dirs.slice();for(let i=ds.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[ds[i],ds[j]]=[ds[j],ds[i]];}for(const [a,b] of ds){const nx=x+a*2,nz=z+b*2;if(nx>0&&nz>0&&nx<N-1&&nz<N-1&&!grid[nx][nz]){grid[x+a][z+b]=1;visit(nx,nz);}}}visit(1,1);for(let i=0;i<16;i++){const x=2+Math.floor(random()*(N-4)),z=2+Math.floor(random()*(N-4));if((valid(x-1,z)&&valid(x+1,z))||(valid(x,z-1)&&valid(x,z+1)))grid[x][z]=1;}cells=[];for(let x=0;x<N;x++)for(let z=0;z<N;z++)if(valid(x,z))cells.push([x,z]);}
function limb(a,b,r1,r2,mat,parent){const d=b.clone().sub(a);const o=mesh(new T.CylinderGeometry(r2,r1,d.length(),10),mat,a.clone().add(b).multiplyScalar(.5),parent);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
function oval(x,y,z,sx,sy,sz,mat,parent){const o=mesh(new T.SphereGeometry(1,24,18),mat,new T.Vector3(x,y,z),parent);o.scale.set(sx,sy,sz);return o;}
function ghost(kind,p){
 const group=new T.Group();group.position.copy(world(p));scene.add(group);group.visible=true;const fill=new T.PointLight(0xc4d3e5,0,4,2);fill.position.set(0,1.45,.65);group.add(fill);const modelKey=({0:'woman',3:'bride',4:'crawler',5:'shadow'})[kind];const imported=modelKey?realModel(modelKey,kind===4?1.25:kind===5?2.25:1.94):null;if(imported){const body=imported.root;group.add(body);const head=new T.Group();body.add(head);return{kind,group,body,head,fill,imported,target:p,path:[],repath:0,roam:0,special:12+kind};}const body=new T.Group();group.add(body);const head=new T.Group();head.position.y=1.77;body.add(head);
 const random=rng(941+kind),skin=surface('skin',921+kind),cloth=surface('cloth',840+kind),hair=material(0x161315),socket=material(0x100c0e),eye=new T.MeshStandardMaterial({color:0xa8a49c,emissive:0x6c1616,emissiveIntensity:.12,roughness:.48});
 skin.color.setHex(kind===5?0x17171b:0xb6b0a9);cloth.color.setHex([0xb5b1a5,0x72604d,0x383b3e,0x682326,0x64665e,0x171920][kind]);const gown=new T.LatheGeometry([new T.Vector2(.4,.06),new T.Vector2(.31,.38),new T.Vector2(.22,.84),new T.Vector2(.19,1.14),new T.Vector2(.31,1.46),new T.Vector2(.18,1.6),new T.Vector2(.09,1.67)],32);
 const pos=gown.attributes.position;for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),a=Math.atan2(z,x),f=1+.09*Math.sin(a*9+y*5)+.04*Math.cos(a*17);pos.setXYZ(i,x*f,y+(y<.12?.065*Math.sin(a*7):0),z*f*.75);}gown.computeVertexNormals();mesh(gown,cloth,new T.Vector3(),body);
 const faceGeo=new T.SphereGeometry(1,48,32),fp=faceGeo.attributes.position;for(let i=0;i<fp.count;i++){let x=fp.getX(i),y=fp.getY(i),z=fp.getZ(i);const front=Math.max(0,z),jaw=y<-.25?1-.34*Math.min(1,(-y-.25)/.75):1;const depression=Math.exp(-((Math.abs(x)-.43)**2/.055+(y-.10)**2/.025))*.23;const nose=Math.exp(-(x*x/.035+(y+.09)**2/.16))*.24;const cheeks=Math.exp(-((Math.abs(x)-.56)**2/.035+(y+.22)**2/.055))*.065;fp.setXYZ(i,x*.164*jaw,y*.237,(z+front*(nose-depression+cheeks))*.155);}faceGeo.computeVertexNormals();mesh(faceGeo,skin,new T.Vector3(),head);oval(0,-.135,.122,.047,.019,.016,socket,head);
 for(const s of [-1,1]){oval(s*.067,.027,.124,.035,.017,.017,socket,head);oval(s*.067,.027,.139,.013,.009,.006,eye,head);const shoulder=new T.Group();shoulder.position.set(s*.25,1.43,0);body.add(shoulder);const a=new T.Vector3(),b=new T.Vector3(s*.11,-.32,.015),c=new T.Vector3(s*.15,-.66,.12);limb(a,b,.09,.061,cloth,shoulder);limb(b,c,.055,.034,skin,shoulder);oval(c.x,c.y-.05,c.z,.055,.09,.035,skin,shoulder);for(let k=0;k<4;k++){const f=c.clone().add(new T.Vector3((k-1.5)*.025,-.09,0));limb(f,f.clone().add(new T.Vector3(.012,-.095,.015)),.012,.007,skin,shoulder);}shoulder.name='arm'+s;}
 if(kind===0||kind===3||kind===1){oval(0,.09,-.055,.206,.205,.18,hair,head);for(let k=0;k<44;k++){const a=Math.PI*.12+k/43*Math.PI*1.76;const start=new T.Vector3(Math.sin(a)*.18,.13,Math.cos(a)*.15),end=new T.Vector3(Math.sin(a)*(.23+random()*.09),-.43-random()*.35,Math.cos(a)*.15-.025);if(Math.cos(a)>.6&&Math.abs(Math.sin(a))<.5)continue;const mid=start.clone().lerp(end,.5);mid.x+=.04*Math.sin(k);mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(start,mid,end),9,.009+random()*.008,5,false),hair,new T.Vector3(),head);}}
 if(kind===2){oval(0,.0,.12,.195,.24,.09,material(0x4e4b44),head);for(const s of [-1,1])oval(s*.075,.045,.205,.045,.028,.018,socket,head);for(let j=0;j<5;j++)oval((j-2)*.045,-.105,.2,.009,.04,.008,socket,head);}
 if(kind===1){body.scale.setScalar(.52);oval(0,.08,.0,.20,.19,.18,cloth,head);}
 if(kind===3){const veil=new T.MeshStandardMaterial({color:0x51141c,side:T.DoubleSide,transparent:true,opacity:.65,roughness:1});const g=new T.ConeGeometry(.31,.55,24,1,true);const m=mesh(g,veil,new T.Vector3(0,-.03,-.10),head);m.rotation.z=.12;}
 if(kind===4){body.rotation.x=1.18;body.position.y=.28;body.scale.set(1.12,.9,1.1);}
 if(kind===5){body.scale.set(.72,1.5,.72);head.visible=false;oval(0,1.8,0,.14,.25,.13,hair,body);}
 if(kind===0||kind===3){body.scale.set(.94,1.12,.94);head.rotation.x=.15;for(let k=0;k<7;k++){const s=k%2?1:-1;const a=new T.Vector3(s*.13,.14,.10),b=new T.Vector3(s*(.08+random()*.06),-.19,.16),c=new T.Vector3(s*(.11+random()*.04),-.44,.11);mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a,b,c),12,.009,5,false),hair,new T.Vector3(),head);}}return{kind,group,body,head,fill,target:p,path:[],repath:0,roam:0,special:12+kind};
}
let scareEvent=null,scriptDone=false,playTime=0,bloodTime=0,firstEncounterDelay=0,encounterCount=0,seenGhost=false,subtitleTime=0,ghostState='PATROL',hitShake=0,huntFootClock=0,behindClock=0,deathTimer=0,deathEnemy=null,atmosphere=null;
function subtitle(s,seconds=3){$('subtitle').textContent=s;subtitleTime=seconds;}
function visiblePath(a,b){const d=Math.hypot(a.x-b.x,a.z-b.z);for(let t=0;t<=d;t+=.15){const k=d?t/d:0;if(!clear(T.MathUtils.lerp(a.x,b.x,k),T.MathUtils.lerp(a.z,b.z,k)))return false;}return clear(b.x,b.z);}
function beginReveal(){
 if(scareEvent||cinematic||hidden||!flashReady)return false;
 const pos=camera.position.clone(),initial=yaw;
 const candidates=[initial,initial+.35,initial-.35,initial+.8,initial-.8,initial+Math.PI/2,initial-Math.PI/2,initial+Math.PI];
 let point=null,angle=0;
 for(const distance of [2.4,1.9,1.45,1.1]){for(const a of candidates){const x=pos.x+Math.sin(a)*distance,z=pos.z+Math.cos(a)*distance;if(Math.abs(rise(x)-rise(pos.x))>.35)continue;const test=new T.Vector3(x,rise(x),z);if(visiblePath(pos,test)){point=test;angle=a;break;}}if(point)break;}
 if(!point)return false;
 const apparition=ghost(level===6?0:level,cell(point.x,point.z));apparition.group.position.copy(point);apparition.group.rotation.y=Math.atan2(pos.x-point.x,pos.z-point.z);apparition.group.visible=false;
 // Freeze normal enemies only for the short cinematic. A light on the apparition
 // ensures it is readable even with an empty flashlight battery.
 apparition.fill.intensity=7;
 scareEvent={t:0,base:initial,look:angle+Math.PI,ghost:apparition,knock:false,reveal:false,breath:false,point};
 resetInputs();scriptDone=true;encounterCount++;sfx.play('ghost',-.65,1.1,apparition.kind);sfx.play('heart',0,.8);subtitle('[A voice whispers behind you]',3);message('What was that sound...?',4);return true;
}
function removeReveal(){if(!scareEvent)return;const root=scareEvent.ghost.group;root.traverse(o=>{if(o.isMesh){o.geometry.dispose();[].concat(o.material).forEach(m=>{m.map?.dispose();m.bumpMap?.dispose();m.dispose();});}});scene.remove(root);scareEvent=null;}
function revealUpdate(dt){
 const e=scareEvent;e.t+=dt;const t=e.t,blend=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*T.MathUtils.smoothstep(k,0,1);
 let angle=e.base,p=-.02;
 if(t<.9)angle=blend(e.base,e.base+.60,t/.9);
 else if(t<1.8)angle=blend(e.base+.60,e.base-.65,(t-.9)/.9);
 else if(t<2.5)angle=blend(e.base-.65,e.base,(t-1.8)/.7);
 else if(t<3.45)angle=blend(e.base,e.look,(t-2.5)/.95);
 else angle=e.look;
 if(t>=1.5&&!e.breath){e.breath=true;sfx.play('breath',.25,.95);sfx.play('ghost',.65,.9,e.ghost.kind);}
 if(t>=3.45&&!e.reveal){e.reveal=true;e.ghost.group.visible=true;sfx.play('scare',0,1.15);sfx.play('panic',0,.8);bloodTime=2.4;scare=.7;seenGhost=true;subtitle('[A terrifying scream]',2);message('RUN!',3);speakLine('Run!','भागो!','पळ!');}
 yaw=angle;pitch=p;camera.rotation.set(p+Math.sin(t*38)*.012,angle,Math.sin(t*23)*.018);camera.fov=T.MathUtils.lerp(camera.fov,e.reveal?78:73,dt*6);camera.updateProjectionMatrix();
 $('panic').style.opacity=e.reveal?'.55':'.32';$('blood').style.opacity=e.reveal?'.48':'0';
 if(e.reveal){animateModel(e.ghost.imported,dt,false,false);torch.visible=true;torch.intensity=160;}
 if(t>=5.8){const enemy=enemies.find(g=>g.kind===e.ghost.kind)||enemies[0];if(enemy){enemy.group.position.copy(e.point);enemy.group.rotation.y=e.ghost.group.rotation.y;enemy.target=cell(camera.position.x,camera.position.z);enemy.lastSeen=enemy.target;enemy.memory=12;enemy.hunting=true;enemy.attack={phase:'idle',timer:0,cooldown:0};enemy.repath=0;enemy.path=[];}removeReveal();grace=0;hitCooldown=1.8;resetInputs();message('The ghost is here. RUN or hide!',5);}
}

function placeFittedProp(name,x,z,w,h,d,rot=0){const m=realModel(name,h);if(!m)return false;const size=new T.Box3().setFromObject(m.root).getSize(new T.Vector3());if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0))return false;m.root.scale.multiplyScalar(Math.min(1,w/size.x,d/size.z));m.root.position.set(x,rise(x),z);m.root.rotation.y=rot;scene.add(m.root);return true;}
function placeProp(name,x,z,h,rot=0){const m=realModel(name,h);if(!m)return false;m.root.position.set(x,rise(x),z);m.root.rotation.y=rot;scene.add(m.root);return true;}
let searchTime=0,mirrorGhost=null,mirrorTimer=0,endingChoice=false,chapterDeaths=0,frameCount=0,frameTime=0;
let weather=null,mirror=null,mirrorSeen=false,hand=null,supplies=[],powerBox=null,restored=false,inventory=[],stock={battery:0,medicine:0},stormClock=0,stormFlash=0,stormLight=null,puzzleOpen=false;
function batchStaticBoxes(parent,objects){
 const groups=new Map(),dummy=new T.Object3D();
 for(const o of objects){if(!o.isMesh||o.parent!==parent||o.geometry.type!=='BoxGeometry'||Array.isArray(o.material)||o.material.transparent)continue;const k=o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow;const a=groups.get(k)||[];a.push(o);groups.set(k,a);}
 for(const group of groups.values()){if(group.length<4)continue;const g=new T.BoxGeometry(1,1,1),first=group[0],batch=new T.InstancedMesh(g,first.material,group.length);batch.castShadow=first.castShadow;batch.receiveShadow=first.receiveShadow;for(let i=0;i<group.length;i++){const o=group[i],d=o.geometry.parameters;dummy.position.copy(o.position);dummy.quaternion.copy(o.quaternion);dummy.scale.set(d.width*o.scale.x,d.height*o.scale.y,d.depth*o.scale.z);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);parent.remove(o);o.geometry.dispose();}batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();parent.add(batch);}
}

function buildMansion(wall,floor,dark,trim){
 const previous=new Set(scene.children);
 const wood=surface('wood',551),plaster=surface('plaster',552),iron=material(0x303033),fabric=surface('cloth',553),porcelain=surface('tile',554),glass=new T.MeshStandardMaterial({color:0x37454e,metalness:.55,roughness:.35}),paper=material(0x8b795b);
 const B=(x,y,z,w,h,d,m)=>box(x,rise(x)+y,z,w,h,d,m);
 for(let x=0;x<N;x++)for(let z=0;z<N;z++){
  const X=x*C,Z=z*C,Y=rise(X);
  if(!valid(x,z)){
   // boundary panels are constructed on the walkable side, at the correct floor elevation.
   continue;
  }
  if(x===6||x===7){for(let k=0;k<10;k++){const left=X-C/2+k*C/10,mid=left+C/20,h=rise(left+C/10);box(mid,h-.12,Z,C/10+.004,.24,C,wood);for(const s of [-1,1]){box(mid,h+.03,Z+s*1.64,C/10,.11,.18,iron);if(k%3===0)box(mid,h+.45,Z+s*1.52,.075,.9,.075,iron);} } }
  else{B(X,-.10,Z,C,.2,C,wood);B(X,3.28,Z,C,.16,C,plaster);}
  for(const [a,b] of dirs)if(!valid(x+a,z+b)){B(X+a*1.79,1.65,Z+b*1.79,a?.18:C,3.3,b?.18:C,plaster);B(X+a*1.68,.13,Z+b*1.68,a?.14:C,.26,b?.14:C,wood);B(X+a*1.67,.94,Z+b*1.67,a?.12:C,.10,b?.12:C,wood);B(X+a*1.68,3.13,Z+b*1.68,a?.12:C,.16,b?.12:C,wood);for(let k=0;k<3;k++){const off=-1.1+k*1.1;B(X+a*1.665+b*off,.51,Z+b*1.665+a*off,a?.10:.07,.7,b?.10:.07,wood);}}
  if((x+z)%8===0){B(X,2.9,Z,.38,.18,.38,iron);}
 }
 // Railings follow the rise of the staircase.
 for(const s of [-1,1]){const a=new T.Vector3(5.5*C,.92,7*C+s*1.52),b=new T.Vector3(7.5*C,4.32,7*C+s*1.52);limb(a,b,.055,.055,wood,scene);}
 // Door frames and proximity-opening panels at room entrances.
 for(const x of [4,9])for(const z of [3,7,10,13]){
 const X=x*C,Z=z*C,Y=rise(X);B(X,1.45,Z-1.55,.24,2.9,.24,wood);B(X,1.45,Z+1.55,.24,2.9,.24,wood);B(X,2.9,Z,.25,.22,3.25,wood);
 const hinge=new T.Group();hinge.position.set(X,Y,Z-1.43);scene.add(hinge);box(0,1.35,1.42,.12,2.7,2.84,wood,hinge);for(const side of [-1,1])for(const yy of [.65,1.96]){box(side*.071,yy,1.42,.035,.94,2.36,wood,hinge);for(const zz of [.34,2.5])box(side*.09,yy,zz,.035,.94,.09,iron,hinge);}box(.08,1.35,2.56,.13,.1,.1,iron,hinge);doors.push({hinge,open:false});
 }
 function table(x,z,w=1.4,d=.8){if(placeFittedProp('antiqueTable',x,z,w,.82,d))return;B(x,.82,z,w,.12,d,wood);for(const a of [-1,1])for(const b of [-1,1])B(x+a*(w/2-.12),.4,z+b*(d/2-.12),.12,.8,.12,wood);}
 function shelf(x,z){if(placeProp('bookshelf',x,z,2.25,-Math.PI/2))return;B(x,1.18,z,.32,2.36,1.8,wood);for(let y of [.35,.85,1.35,1.85]){B(x+.24,y,z,.48,.08,1.8,wood);for(let k=0;k<5;k++)B(x+.25,y+.18,z-.63+k*.3,.24,.28,.19,k%2?paper:iron);}}
 function picture(x,z,y=1.8){B(x,y,z,.08,.95,.75,wood);B(x+.06,y,z,.035,.78,.58,new T.MeshStandardMaterial({map:portraitTexture(),roughness:.95}));}
 // living room: worn sofa, table, framed picture, rug
 if(!placeProp('daybed',1*C+.35,7*C,1.05,Math.PI/2)){B(1*C+.25,.45,7*C,1.25,.8,2.8,fabric);B(1*C-.24,1,7*C,.3,1.0,2.8,fabric);for(const s of [-1,1])B(1*C+.25,.8,7*C+s*1.23,1.25,.42,.27,fabric);}placeProp('chair',3*C+.5,8*C,1.05,-Math.PI/2);placeProp('rocker',2*C,2*C,1.1,Math.PI/3);
 table(2*C,7*C);B(2*C,.018,7*C,3,.025,2.4,fabric);picture(1*C-1.58,7*C);
 // kitchen: sink, counters, stove and dining table
 for(let z=10*C-1;z<11*C+1;z+=1.2){B(C-.75,.48,z,.82,.96,1.08,wood);B(C-.75,1.01,z,.9,.1,1.12,porcelain);}
 B(C-.72,1.08,10*C,.65,.09,.5,iron);for(let k=0;k<4;k++)B(C-.73+(k%2)*.25,1.09,11*C+Math.floor(k/2)*.28,.19,.025,.2,iron);table(2*C,10*C,1.6,1);
 // study: desk, bookcases, ruined documents
 table(10*C,3*C,1.6,.95);shelf(11*C+.85,2*C);shelf(11*C+.85,3*C);for(let k=0;k<5;k++)B(10*C-.55+k*.2,.9,3*C+.23,.13,.022,.21,paper);
 // bathroom: bathtub, sink, damaged mirror
 B(11*C+.3,.35,7*C,1.05,.65,2.3,porcelain);B(11*C+.3,.68,7*C,.78,.025,1.9,glass);B(10*C-.7,.85,6*C,.65,.2,.85,porcelain);B(10*C-.9,1.6,6*C,.08,.83,.7,glass);if(isHigh()&&Reflector){mirror=new Reflector(new T.PlaneGeometry(.68,.79),{textureWidth:384,textureHeight:384,color:0x999999});mirror.position.set(10*C-.847,rise(10*C)+1.6,6*C);mirror.rotation.y=Math.PI/2;mirror.visible=false;scene.add(mirror);}
 // storage: crates and tall shelves
 table(10*C,10*C);shelf(3*C+.8,13*C);shelf(3*C+.8,14*C);table(2*C,13*C,1.5,.9);picture(C-1.58,13*C);table(10*C,13*C,1.6,1.2);B(11*C,.11,14*C,2,.22,2,iron);for(let k=0;k<8;k++){const a=k*Math.PI/4;B(11*C+Math.cos(a)*.8,.35,14*C+Math.sin(a)*.8,.09,.5,.09,wood);}for(let k=0;k<5;k++)B(11*C+.45,.28+k*.09,10*C-1+k*.46,.65,.56,.65,wood);shelf(11*C+.85,11*C);
 // bedroom dresser and old portrait, the bed is built by bedroom().
 shelf(3*C+.75,2*C);picture(C-1.58,2*C);if(!placeFittedProp('gothicCabinet',3*C+.5,3*C,1.15,1.85,1.1,-Math.PI/2))placeProp('cabinet',3*C+.5,3*C,1.8,-Math.PI/2);placeProp('clock',5*C+.9,5*C,1.85,Math.PI);placeProp('telephone',2*C+.6,7*C+.9,.65,0);
 // Distinct environmental storytelling and irregular, transparent stains.
 const blood=new T.MeshStandardMaterial({map:stainTexture(82),transparent:true,depthWrite:false,side:T.DoubleSide,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2});
 function decal(x,y,z,w,h,rx,ry=0){const m=mesh(new T.PlaneGeometry(w,h),blood,new T.Vector3(x,y,z));m.rotation.set(rx,ry,0);m.castShadow=false;m.receiveShadow=true;return m;}
 const r=rng(559);
 for(const [x,z] of [[1,2],[2,7],[1,10],[5,3],[5,6],[5,10],[10,3],[11,7],[10,10],[8,7]]){
  let X=x*C,Z=z*C;for(let k=0;k<4;k++){let xx=X+(r()-.5)*1.6,zz=Z+(r()-.5)*2.1;const o=decal(xx,rise(xx)+.024,zz,.42+r()*.85,.3+r()*.9,-Math.PI/2);o.rotateZ(r()*6);}
 }
 for(const [x,z] of [[1,2],[1,7],[1,10],[10,3],[10,7],[10,10],[5,5],[8,9]]){
  const X=x*C,Z=z*C;let wallDir=dirs.find(([a,b])=>!valid(x+a,z+b));if(!wallDir)continue;const [a,b]=wallDir;decal(X+a*1.685,rise(X)+1.38,Z+b*1.685,1.35,1.65,0,a?Math.PI/2:0);
 }
 // Dirty bathroom mirror, cracked glass and candles in the study.
 decal(10*C-.84,rise(10*C)+1.6,6*C,.67,.77,0,Math.PI/2);
 for(let k=0;k<4;k++){const x=10*C-.5+k*.29,z=3*C-.3;B(x,.99,z,.075,.23,.075,paper);B(x,1.13,z,.03,.08,.03,iron);}
 
 for(let k=0;k<9;k++){const x=10*C+(r()-.5)*2.4,z=3*C+(r()-.5)*2.4;const o=B(x,.026,z,.22,.014,.31,paper);o.rotation.y=r()*6;}
 // Architectural window treatment and wall panels.
 addInteriorDetails(scene,C,rise,houseRooms,valid,wood,fabric,realSurface('panel')||wood,quality.value);
 for(const z of [2,4,6,8,10]){B(5*C,.019,z*C,1.4,.024,2.75,fabric);if(z!==8)picture(5*C-1.65,z*C,1.85);}
 // Architectural detail: worn ceiling beams and window sills.
 for(const z of [2,4,6,8,10]){B(5*C,3.05,z*C,3.48,.22,.20,wood);B(8*C,3.05,z*C,3.48,.22,.20,wood);}
 for(const z of [2,7,10]){B(C-1.58,1.02,z*C,.28,.12,1.85,wood);B(C-1.58,2.72,z*C,.26,.16,1.88,wood);}
 // Stairs have visible scuffs; each mark follows an individual tread.
 for(let k=0;k<8;k++){const x=5.5*C+(k+.5)*.85;const step=5.5*C+Math.ceil((x-5.5*C)/.35)*.35;decal(x,rise(step)+.018,7*C+(r()-.5)*.6,.20,.35,-Math.PI/2);}

 batchStaticBoxes(scene,scene.children.filter(o=>!previous.has(o)));
 hauntedProp=new T.Group();hauntedProp.position.copy(world([2,8]));scene.add(hauntedProp);box(0,.48,0,.52,.13,.50,wood,hauntedProp);box(0,.91,-.23,.52,.8,.10,wood,hauntedProp);for(const a of [-1,1])for(const b of [-1,1])box(a*.20,.22,b*.19,.07,.44,.07,wood,hauntedProp);
}
let estate=null;
function buildExterior(){
 exterior=new T.Scene();exterior.background=new T.Color(0x0c1a2a);exterior.fog=new T.FogExp2(0x142635,.012);
 exterior.add(new T.HemisphereLight(0x9ac5eb,0x28303a,1.05));const moonlight=new T.DirectionalLight(0x87b8ee,2.8);moonlight.position.set(-9,16,8);exterior.add(moonlight);
 const porch=new T.PointLight(0xffb35d,18,9,2);porch.position.set(0,3.2,6);exterior.add(porch);
 estate=gothicEstate(exterior,quality.value);weather=rainField(exterior,quality.value==='low'?220:580);stormLight=new T.DirectionalLight(0xa3c5ff,0);stormLight.position.set(3,15,7);exterior.add(stormLight);applyEnvironment(exterior,.20);exteriorCamera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.1,130);
}
let humanSleep=null,humanSit=null,bedroomLight=null;
function bedroom(){
 const x=C,z=C,wood=surface('wood',51),sheet=surface('cloth',52),skin=material(0xa78a74),shirt=material(0x45494d),pants=material(0x292d34);
 box(x-.85,.28,z,.92,.5,2.25,wood);box(x-.85,.58,z,.86,.18,2.1,sheet);box(x-.85,.75,z+.72,.76,.17,.48,sheet);box(x-.85,.85,z+1.13,.95,1.15,.1,wood);for(const side of [-1,1]){box(x-.85+side*.48,.76,z+1.13,.09,1.45,.11,wood);mesh(new T.SphereGeometry(.08,10,8),wood,new T.Vector3(x-.85+side*.48,1.51,z+1.13));}box(x-.85,1.24,z+1.19,.98,.12,.15,wood);
 sleeper=new T.Group();sleeper.position.set(x-.85,.77,z);scene.add(sleeper);const fallbackHuman=new T.Group();sleeper.add(fallbackHuman);oval(0,.12,.16,.27,.16,.52,shirt,fallbackHuman);oval(0,.15,.75,.115,.14,.145,skin,fallbackHuman);oval(0,.22,.81,.12,.09,.13,material(0x211b18),fallbackHuman);
 for(const s of [-1,1]){limb(new T.Vector3(s*.19,.12,.48),new T.Vector3(s*.31,.08,.04),.075,.06,shirt,fallbackHuman);limb(new T.Vector3(s*.31,.08,.04),new T.Vector3(s*.26,.08,-.19),.055,.04,skin,fallbackHuman);limb(new T.Vector3(s*.12,.09,-.12),new T.Vector3(s*.12,.06,-.84),.12,.08,pants,fallbackHuman);}
 // The matched models are fixed poses, not a skeletal animation. Normalize their long axis to the mattress.
 const lying=realModel('humanSleep',.37),sitting=realModel('humanSit',.92);
 function fitHuman(m,maxW,maxD){if(!m)return null;const root=m.root;let size=new T.Box3().setFromObject(root).getSize(new T.Vector3());if(size.x>size.z){root.rotation.y=Math.PI/2;root.updateMatrixWorld(true);size=new T.Box3().setFromObject(root).getSize(new T.Vector3());}root.scale.multiplyScalar(Math.min(1,maxW/Math.max(.001,size.x),maxD/Math.max(.001,size.z)));return root;}
 humanSleep=fitHuman(lying,.80,1.95);humanSit=fitHuman(sitting,.82,1.80);
 if(humanSleep){fallbackHuman.visible=false;sleeper.add(humanSleep);}if(humanSit&&humanSleep){humanSit.visible=false;humanSit.position.z=.12;sleeper.add(humanSit);}else humanSit=null;
 box(x+1,.42,z+.9,.65,.84,.65,wood);flashlight=new T.Group();flashlight.position.set(x+1,.94,z+.9);scene.add(flashlight);const lightbody=mesh(new T.CylinderGeometry(.075,.075,.28,12),material(0x272a30),new T.Vector3(),flashlight);lightbody.rotation.x=Math.PI/2;const cap=mesh(new T.CylinderGeometry(.1,.1,.07,12),new T.MeshStandardMaterial({color:0xe3c16c,emissive:0x67521c}),new T.Vector3(0,0,-.16),flashlight);cap.rotation.x=Math.PI/2;
 bedroomLight=new T.PointLight(0x8da8cc,13,5);bedroomLight.position.set(x+1.2,2.6,z+1);scene.add(bedroomLight);
}
function cinematicStart(){$('introProgress').style.width='0%';film.reset();cinematic=true;$('storm').style.opacity='0';$('blood').style.opacity='0';$('panic').style.opacity='0';$('scare').style.opacity='0';stageTime=0;grace=level===0?25:12;$('cinematic').hidden=false;$('cinematicTitle').textContent=story[level][0];$('cinematicText').textContent=story[level][1];$('hud').hidden=true;if(level===0){if(exteriorCamera){exteriorCamera.position.set(2.5,4.3,32);exteriorCamera.lookAt(0,6.8,0);}$('cinematicText').textContent='12:03 AM. A lonely mansion stands in silence.';camera.position.set(C+1.22,2.08,C-.85);camera.lookAt(C-.85,.9,C+.25);torch.visible=false;}}
function finishIntro(){film.reset();cinematic=false;$('cinematic').hidden=true;$('hud').hidden=false;if(exterior){releaseScene(exterior);exterior=null;exteriorCamera=null;estate=null;weather=null;stormLight=null;}resetInputs();if(sleeper)sleeper.visible=false;if(bedroomLight)bedroomLight.intensity=0;camera.position.copy(world([1,1],1.57));yaw=0;pitch=0;camera.rotation.set(0,0,0);message(level===0?'Pick up the flashlight. Press E or Interact.':story[level][1],7);renderHud();}
function introUpdate(dt){const old=stageTime;stageTime+=dt;$('introProgress').style.width=Math.min(100,stageTime/(level===0?10.5:4.5)*100)+'%';if(level!==0){if(stageTime>=4.5)finishIntro();return;}if(stageTime<3.5&&exteriorCamera){const k=T.MathUtils.smoothstep(stageTime,0,3.5);exteriorCamera.position.lerpVectors(new T.Vector3(2.5,4.3,32),new T.Vector3(.4,3.8,27),k);exteriorCamera.lookAt(0,6.8,0);estate?.update(stageTime);return;}if(old<3.5&&stageTime>=3.5){$('cinematicText').textContent='Inside the bedroom, someone is sleeping.';sfx.play('breath',0,.35);}if(stageTime>=3.5&&stageTime<5.5&&sleeper){sleeper.scale.y=1+Math.sin(stageTime*3)*.012;}if(old<5.5&&stageTime>=5.5){sfx.play('knock',.65,1.35);$('cinematicText').textContent='BANG! Someone is at the door.';}if(stageTime>=5.5&&stageTime<8){camera.position.set(C+1.22+Math.sin(stageTime*35)*.025,2.08,C-.85);camera.lookAt(C-.85,.9,C+.25);const k=Math.min(1,(stageTime-5.5)/1.4);if(sleeper){sleeper.scale.y=1;if(humanSleep&&humanSit){humanSleep.visible=k<.48;humanSit.visible=k>=.48;sleeper.rotation.x=0;sleeper.position.y=.67;if(k>=.48){camera.position.x=C+1.38;camera.lookAt(C-.85,1.15,C+.25);}}else if(humanSleep){sleeper.rotation.x=-k*.58;sleeper.position.y=.77+k*.15;}else{sleeper.rotation.x=-k*.9;sleeper.position.y=.77+k*.2;}}}if(old<8&&stageTime>=8){$('cinematicText').textContent='Who is there? I need to get out.';sfx.play('panic',0,1);sfx.play('heart');speakLine('Who is there? I need to get out.','कौन है? मुझे यहाँ से निकलना होगा।','कोण आहे? मला इथून बाहेर पडायला हवं.');}if(stageTime>=8){let k=Math.min(1,(stageTime-8)/2);camera.position.lerpVectors(new T.Vector3(C+1.22,2.08,C-.85),world([1,1],1.57),k);camera.lookAt(C+1,.95,C+.9);}if(stageTime>=10.5)finishIntro();}
function themedGrid(n,random){
 grid=Array.from({length:N},()=>Array(N).fill(0));const open=(x,z)=>{if(x>0&&x<N-1&&z>0&&z<N-1)grid[x][z]=1;};
 if(n===5){for(let x=1;x<=11;x++)for(let z=1;z<=11;z++)open(x,z);for(const x of [3,6,9])for(const z of [3,6,9]){grid[x][z]=0;grid[x][z+1]=0;}}
 else if(n===3){for(let x=1;x<=11;x++)for(let z=1;z<=11;z++)if(x===1||x===6||x===11||z===1||z===6||z===11)open(x,z);for(const x of [2,7])for(const z of [2,7]){for(let a=x;a<x+3;a++)for(let b=z;b<z+3;b++)open(a,b);open(x+1,z+3);}}
 else{const mid=n===2?4:6;for(let z=1;z<=11;z++){open(1,z);open(mid,z);open(11,z);}for(const z of [1,6,11])for(let x=1;x<=11;x++)open(x,z);for(let x=2;x<=10;x++)for(let z=2;z<=10;z++){if(x===mid)continue;if((n===1&&z%3!==2)||(n===2&&z%2===0)||(n===4&&x%3!==0&&z!==5)||(n===6&&z!==4&&z!==8))open(x,z);}}
 // Only retain cells reachable from the start, ensuring every mission can be completed.
 const reached=new Set(['1,1']),q=[[1,1]];for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [a,b] of dirs){const u=x+a,v=z+b,k=key(u,v);if(valid(u,v)&&!reached.has(k)){reached.add(k);q.push([u,v]);}}}for(let x=1;x<N-1;x++)for(let z=1;z<N-1;z++)if(!reached.has(key(x,z)))grid[x][z]=0;cells=q;
}
function decorateMap(n){
 const metal=material(0x424747),fabric=surface('cloth',705+n),wood=surface('wood',708+n),white=surface('tile',715+n),r=rng(915+n);
 const at=(q,y=0)=>world(q,y),B=(q,x,y,z,w,h,d,m)=>{const a=at(q);return box(a.x+x,y,a.z+z,w,h,d,m);};
 const places=cells.filter(c=>dist(c,[1,1])>3).filter((c,i)=>i%8===0).slice(0,12);
 for(const q of places){
 if(n===1){B(q,1,.45,0,.82,.16,1.85,white);for(const z of [-.82,.82])B(q,1,.65,z,.82,.75,.08,metal);B(q,1,.58,.57,.67,.15,.40,fabric);B(q,-1,.5,-.9,.55,1,.55,metal);}
 if(n===2){for(let j=0;j<5;j++)B(q,1.45,1.45,-1.25+j*.55,.075,2.9,.075,metal);B(q,1.45,2.75,0,.1,.14,2.9,metal);B(q,-1,.5,0,.8,.25,1.8,wood);}
 if(n===3){B(q,1.1,.5,.8,.8,1,1.1,wood);B(q,-1,.7,.9,.6,1.4,.65,wood);if(r()<.6)B(q,.9,1.4,-1,.12,2.8,.12,wood);}
 if(n===4){B(q,1.15,.55,.6,.72,1.1,1.5,metal);for(let k=0;k<3;k++)B(q,1.15,1.15,.15+k*.4,.21,.20,.15,new T.MeshStandardMaterial({color:0x406d79,emissive:0x17445a,emissiveIntensity:.6}));}
 if(n===5){for(const s of [-1,1]){const x=q[0]*C+s*1.15,z=q[1]*C+(.4-r())*.8;const trunk=mesh(new T.CylinderGeometry(.1,.22,4.7,9),wood,new T.Vector3(x,2.35,z));trunk.rotation.z=(r()-.5)*.08;mesh(new T.ConeGeometry(1.25,3.4,9),material(0x27382d),new T.Vector3(x,4.25,z));}}
 if(n===6){B(q,1.2,1.6,0,.4,3.2,.4,white);B(q,-1.1,.025,0,.75,.05,2.3,fabric);B(q,1.2,.6,-.9,.28,1.2,.3,metal);}
 }
}

function load(n){resetInputs();renderWarmup=0;slowFrames=0;hudTime=guideTime=0;dispose();scene=new T.Scene();applyEnvironment(scene,DARK_ENVIRONMENT);inventory=[];stock={battery:0,medicine:0};restored=n!==0;mirrorSeen=false;mirrorGhost=null;mirrorTimer=0;endingChoice=false;$('ending').hidden=true;stormClock=8;stormFlash=0;puzzleOpen=false;$('puzzle').hidden=true;$('pack').hidden=true;scene.background=new T.Color(0x080c12);scene.fog=new T.FogExp2(0x080c12,n===5?.065:.032);scene.add(new T.HemisphereLight(0x8493b0,0x32291f,DARK_AMBIENT));level=n;difficulty=settings(n,mode).difficulty;checkpoint=score;health=settings(n,mode).lives;eventClock=22+Math.random()*12;lastEvent='';propMotion=0;bonusDone=false;bonusOpen=false;$('bonusPanel').hidden=true;hitCooldown=0;stepClock=heartClock=ghostClock=0;ambientClock=8;threat=0;journalText=story[n][1];journalOpen=false;$('journal').hidden=true;flashlight=null;sleeper=null;flashReady=n!==0;hiddenBonus=false;hideTime=0;beat=0;found=hold=0;battery=stamina=100;hidden=crouch=false;on=true;scare=0;ended=false;started=true;paused=false;enemies=[];items=[];hides=[];hideSpots=[];activeHide=null;hideReturn=null;roomView=false;const random=rng(350+n*987);panic=panicCooldown=breathClock=0;scriptDone=false;playTime=0;bloodTime=0;hitShake=0;huntFootClock=0;behindClock=0;deathTimer=0;deathEnemy=null;firstEncounterDelay=0;encounterCount=0;seenGhost=false;subtitleTime=0;ghostState='PATROL';$('subtitle').textContent='';$('blood').style.opacity='0';wasThreat=false;camera.fov=playerFov(innerWidth,innerHeight,mobile);camera.updateProjectionMatrix();if(n===0)mansionGrid();else themedGrid(n,random);const walls=realSurface(n===2?'brick':'plaster')||material(0xffffff,texture(colors[n],70+n)),floor=realSurface(n===1||n===4?'tile':'wood')||material(0xaaa5a2,texture(colors[n],120+n)),dark=material(0x252629),trim=material(colors[n]),gold=new T.MeshStandardMaterial({color:0xb99036,emissive:0x765014,emissiveIntensity:.8,roughness:.5});if(n===0){
 buildMansion(walls,floor,dark,trim);
 const positions=[[2,7],[10,3],[10,10]];
 for(let i=0;i<3;i++){const pos=world(positions[i],.86);const obj=mesh(i===2?new T.TorusGeometry(.13,.035,8,20):new T.BoxGeometry(.32,.075,.43),gold,pos);items.push({obj,name:relics[n][i],taken:false});}
 exit=box(5*C,1.15,11*C,1.1,2.3,.2,new T.MeshStandardMaterial({color:0x57141b,emissive:0x6b0814,emissiveIntensity:.75}));
 buildHideSpots();
 enemies.push(ghost(0,[2,6]));
}else{
for(let x=0;x<N;x++)for(let z=0;z<N;z++){if(!valid(x,z)){if(n===5){const a=world([x,z]);mesh(new T.CylinderGeometry(.18,.36,5.5,9),walls,new T.Vector3(a.x,2.75,a.z));}else if(dirs.some(([a,b])=>valid(x+a,z+b)))box(x*C,1.65,z*C,C,3.3,C,walls);continue;}box(x*C,-.1,z*C,C,.2,C,floor);if(n!==3&&n!==5)box(x*C,3.3,z*C,C,.2,C,dark);if((x*7+z)%13===0){box(x*C,3,z*C,.4,.2,.4,trim);}}
decorateMap(n);const pool=cells.filter(p=>dist(p,[1,1])>2).sort((a,b)=>dist(b,[1,1])-dist(a,[1,1]));const end=pool.shift();exit=box(end[0]*C,1.15,end[1]*C,1.1,2.3,.2,new T.MeshStandardMaterial({color:0x57141b,emissive:0x6b0814,emissiveIntensity:.75}));function pick(){return pool.splice(Math.floor(random()*pool.length),1)[0];}for(let i=0;i<3;i++){const p=pick();const obj=mesh(new T.BoxGeometry(.37,.29,.43),gold,world(p,.55));items.push({obj,name:relics[n][i],taken:false});}for(let i=0;i<5;i++){const p=pick();makeHide(p,n===5?'screen':n===1?'bed':'wardrobe','Shelter');}for(let i=0;i<10;i++){const p=pick();if(n===5){mesh(new T.CylinderGeometry(.16,.3,2.5,7),trim,world(p,1.25).add(new T.Vector3(1,0,1)));}else if(n===1||n===4){box(p[0]*C+.9,.42,p[1]*C,.7,.8,1.2,trim);}else box(p[0]*C+1,.4,p[1]*C,.5,.8,.65,trim);}for(let i=0;i<(n===6?6:1);i++)enemies.push(ghost(n===6?i:n,pool.shift()));
}
camera.position.copy(world([1,1],1.57));yaw=pitch=0;camera.rotation.set(0,0,0);scene.add(camera);torch=new T.SpotLight(0xf2ebdc,135,23,Math.PI/6,.72,2);if(isHigh()&&!safeMode)torch.map=flashlightProfile();torch.shadow.camera.near=.16;torch.shadow.camera.far=23;torch.position.set(0,0,0);torch.target.position.set(0,0,-1);torch.castShadow=quality.value!=='low';const shadowSize=quality.value==='ultra'?2048:quality.value==='high'?1024:512;torch.shadow.mapSize.set(shadowSize,shadowSize);torch.shadow.bias=-.00015;torch.shadow.normalBias=.035;camera.add(torch,torch.target);$('menu').hidden=true;$('chapterOptions').hidden=true;$('hud').hidden=false;$('resume').hidden=true;$('pauseTorch').hidden=true;if(n===0){bedroom();buildExterior();buildPowerPuzzle();}buildSupplies();buildBonusPanel();createHand();buildAtmosphere();renderHud();cinematicStart();lock();}
function path(a,b){const q=[a],prev=new Map([[key(...a),null]]);for(let i=0;i<q.length;i++){const p=q[i];if(key(...p)===key(...b)){const out=[];let node=p;while(prev.get(key(...node))){out.push(node);node=prev.get(key(...node));}return out.reverse();}for(const [dx,dz] of dirs){const n=[p[0]+dx,p[1]+dz],k=key(...n);if(valid(...n)&&!prev.has(k)){prev.set(k,p);q.push(n);}}}return [];}
function clear(x,z){for(const dx of [-.23,.23])for(const dz of [-.23,.23])if(!valid(...cell(x+dx,z+dz)))return false;return true;}
function sight(a,b){if(Math.abs((b.y-1.57)-a.y)>2.2)return false;const d=a.distanceTo(b);for(let t=.3;t<d-.15;t+=.3){v.copy(a).lerp(b,t/d);if(!valid(...cell(v.x,v.z)))return false;}return true;}
function audio(){try{sfx.start();sfx.active(true);}catch(e){console.warn('Audio unavailable',e);}}
function sting(){sfx.play('scare',0,1.05);}
function message(t,s=3){$('hint').textContent=t;notice=s;}
function lock(){if(!mobile&&!hidden)try{renderer.domElement.requestPointerLock()?.catch(()=>{});}catch{}}
function menu(title,description,allowResume=false){setMenuState(allowResume?'pause':'result',level);$('pauseContext').hidden=false;$('pauseContext').textContent=title+' · '+description+' · '+maps[level]+' · '+Math.floor(score)+' pts · '+health+' lives';$('returnTitle').hidden=false;$('bestScore').textContent='Best score: '+(Number(localStorage.getItem('midnightBest'))||0);window.speechSynthesis?.cancel();$('chapterOptions').hidden=started&&!ended;refreshChapters();$('pauseTorch').hidden=!allowResume;syncTorchUI();$('testGhost').hidden=!(allowResume&&flashReady&&!cinematic&&!scareEvent);paused=true;sfx.active(false);$('cinematic').hidden=true;resetInputs();document.exitPointerLock?.();$('menu').hidden=false;$('intro').textContent=title+' — '+description;$('resume').hidden=!allowResume;$('start').textContent=ended?'New campaign':'Restart chapter';$('continue').hidden=true;}
function finishEnding(ritual){if(!endingChoice)return;endingChoice=false;$('ending').hidden=true;ended=true;if(ritual){points(1000);achievement('curse','Break the curse');}else achievement('escape','Escape the palace');localStorage.removeItem('midnight');localStorage.removeItem('midnightScore');const best=Math.max(Number(localStorage.getItem('midnightBest')||0),Math.floor(score));localStorage.setItem('midnightBest',String(best));menu(ritual?'CURSE BROKEN':'THE CURSE REMAINS',(ritual?'You freed the six souls.':'You escaped, but the curse lives on.')+' Final score: '+Math.floor(score)+' · Best: '+best);}
function createHand(){
 hand=new T.Group();camera.add(hand);hand.position.set(.29,-.27,-.55);const imported=realModel('flashlight',.18);if(imported){imported.root.rotation.x=Math.PI/2;hand.add(imported.root);}else{const m=material(0x242a2d),rim=material(0x7c7970);const a=mesh(new T.CylinderGeometry(.045,.047,.23,24),m,new T.Vector3(0,0,0),hand);a.rotation.x=Math.PI/2;const b=mesh(new T.CylinderGeometry(.072,.045,.10,24),rim,new T.Vector3(0,0,-.13),hand);b.rotation.x=Math.PI/2;const c=mesh(new T.CircleGeometry(.06,24),new T.MeshStandardMaterial({color:0xdde7e7,emissive:0x4a5150}),new T.Vector3(0,0,-.186),hand);c.rotation.y=Math.PI;}
 const sleeve=mesh(new T.CapsuleGeometry(.074,.34,8,20),surface('cloth',928),new T.Vector3(.095,-.18,.14),hand);sleeve.rotation.x=-.65;
 const handSkin=surface('skin',971);handSkin.color.setHex(0xc3a68e);const palm=mesh(new T.SphereGeometry(1,24,16),handSkin,new T.Vector3(.015,-.061,.035),hand);palm.scale.set(.055,.057,.083);for(let i=0;i<4;i++){const finger=mesh(new T.CapsuleGeometry(.012,.035,5,10),handSkin,new T.Vector3(-.022+i*.016,-.024,.027-i*.024),hand);finger.rotation.z=-.85;}const thumb=mesh(new T.CapsuleGeometry(.017,.04,6,12),handSkin,new T.Vector3(.055,-.03,-.035),hand);thumb.rotation.z=.7;hand.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});hand.visible=false;
}
function buildSupplies(){const locs=level===0?[[2,4],[2,10],[10,8],[11,11]]:cells.filter(c=>dist(c,[1,1])>4).filter((c,i)=>i%11===0).slice(0,4);for(let i=0;i<locs.length;i++){const q=locs[i],kind=i%2?'medicine':'battery',m=new T.MeshStandardMaterial({color:kind==='battery'?0x465e37:0xb8b6a8,emissive:0x333319,emissiveIntensity:.3});const obj=mesh(kind==='battery'?new T.CylinderGeometry(.065,.065,.19,12):new T.BoxGeometry(.19,.12,.23),m,world(q,.18));supplies.push({kind,obj,taken:false});}}
function buildPowerPuzzle(){const pos=world([2,10]);const m=realModel('powerbox',.52);if(m){m.root.position.set(pos.x+.9,pos.y+1.05,pos.z);m.root.rotation.y=-Math.PI/2;scene.add(m.root);powerBox=m.root;}else powerBox=box(pos.x+.9,pos.y+1.35,pos.z,.26,.55,.49,material(0x4d5352));}
function updatePack(){const lines=['Flashlight: '+(flashReady?'owned':'missing'),'Spare batteries: '+stock.battery,'Medicine: '+stock.medicine,...inventory.map(s=>'Recovered: '+s),...(level===0?['Power: '+(restored?'restored':'offline')]:[])];$('packList').textContent=lines.join('\n');$('batteryUse').disabled=stock.battery<1||battery>95;$('medicineUse').disabled=stock.medicine<1||health>=settings(level,mode).lives;}
function useSupply(kind){if(!stock[kind])return;if(kind==='battery'){if(battery>95)return;battery=Math.min(100,battery+55);}else{const max=settings(level,mode).lives;if(health>=max)return;health++;}stock[kind]--;sfx.play('pickup');updatePack();renderHud();}
function packToggle(){if(!started||cinematic||scareEvent||deathEnemy||journalOpen||puzzleOpen)return;if(!$('pack').hidden){$('pack').hidden=true;paused=false;audio();lock();}else if(!paused){paused=true;resetInputs();document.exitPointerLock?.();sfx.active(false);updatePack();$('pack').hidden=false;}}
function openPuzzle(){puzzleOpen=true;paused=true;resetInputs();document.exitPointerLock?.();sfx.active(false);$('puzzle').hidden=false;$('fuseA').checked=$('fuseB').checked=$('fuseC').checked=false;$('puzzleResult').textContent='Maintenance note: A and C ON. B OFF.';}
function closePuzzle(){puzzleOpen=false;$('puzzle').hidden=true;paused=false;audio();lock();}
function solvePuzzle(){if(!($('fuseA').checked&&!$('fuseB').checked&&$('fuseC').checked)){$('puzzleResult').textContent='Wrong circuit. Read the note.';sfx.play('click');return;}restored=true;points(150);sfx.play('escape');closePuzzle();message('Power restored +150. The front door can now be unlocked.',6);renderHud();}
function stormUpdate(dt){if(weather&&cinematic&&stageTime<3.5)weather.update(dt);stormClock-=dt;stormFlash=Math.max(0,stormFlash-dt);if(stormClock<=0){stormClock=12+Math.random()*23;stormFlash=.65;sfx.play('knock',-.7,.55);}if(stormLight)stormLight.intensity=stormFlash>0?3*stormFlash:0;$('storm').style.opacity=String(cinematic&&level===0&&stageTime<3.5?stormFlash*.20:0);}

function makeHide(q,type,name){
 const v=world(q),group=new T.Group();group.position.copy(v);group.position.z-=.75;scene.add(group);
 const wood=surface('wood',890+hideSpots.length),cloth=surface('cloth',940+hideSpots.length),metal=material(0x383737);
 const b=(x,y,z,w,h,d,m)=>box(x,y,z,w,h,d,m,group);
 let eye=1.16;
 if(type==='bed'){
  eye=.28;b(0,.61,0,1.34,.16,1.65,wood);b(0,.76,0,1.28,.18,1.57,cloth);
  for(const x of [-.56,.56])for(const z of [-.66,.66])b(x,.29,z,.11,.58,.11,wood);
  b(0,.50,.83,1.36,.15,.08,wood);
 }else if(type==='screen'){
  eye=.87;b(-.65,.8,0,.10,1.6,1.2,wood);b(.65,.8,0,.1,1.6,1.2,wood);b(0,.8,-.57,1.3,1.6,.12,wood);
  b(0,.36,.57,1.32,.72,.12,cloth);
 }else{
  b(-.64,1.07,0,.1,2.14,1.16,wood);b(.64,1.07,0,.1,2.14,1.16,wood);b(0,1.07,-.55,1.24,2.14,.1,wood);b(0,2.15,0,1.38,.13,1.24,wood);b(0,.08,0,1.28,.16,1.18,wood);
  // Front has a real narrow viewing slit at eye level.
  b(0,.51,.55,1.18,.86,.08,wood);b(0,1.68,.55,1.18,.82,.08,wood);for(const x of [-.61,.61])b(x,1.08,.55,.09,2.05,.1,wood);
  b(.20,.84,.61,.05,.16,.07,metal);b(-.20,.84,.61,.05,.16,.07,metal);
  for(let i=0;i<3;i++)b(0,1.33+i*.11,.607,1.1,.025,.03,metal);
 }
 const entry=v.clone().add(new T.Vector3(0,0,.30)),inside=group.position.clone().add(new T.Vector3(0,eye,.18));
 const room=houseRooms.find(r=>q[0]>=r[1]&&q[0]<=r[2]&&q[1]>=r[3]&&q[1]<=r[4]);
 const exitZ=room?(room[3]>=13?13:room[3]<=3?3:room[3]<=6?7:10):q[1];
 const candidates=level===0&&room?[[q[0]<5?5:8,exitZ],[q[0]<5?5:8,exitZ===13?12:exitZ===10?8:exitZ+1]]:cells.filter(c=>dist(c,q)>=4&&dist(c,q)<=7);
 const retreat=candidates.find(c=>valid(...c))||cells.find(c=>dist(c,q)>3)||q;
 hides.push(entry);hideSpots.push({name,type,entry,inside,q,retreat,yaw:Math.PI,eye});
}
function buildHideSpots(){
 for(const [q,type,name] of [[[2,1],'wardrobe','Bedroom wardrobe'],[[2,4],'bed','Under the bed'],[[3,8],'screen','Behind living-room screen'],[[3,11],'wardrobe','Kitchen cupboard'],[[10,1],'wardrobe','Study cabinet'],[[10,8],'screen','Bathroom screen'],[[10,11],'wardrobe','Storage locker'],[[2,14],'wardrobe','Archive cabinet'],[[10,14],'screen','Ritual chamber screen']])makeHide(q,type,name);
}
function nearbyHide(){if(hidden)return activeHide;return hideSpots.find(s=>Math.hypot(s.entry.x-camera.position.x,s.entry.z-camera.position.z)<1.65&&Math.abs(s.entry.y-rise(camera.position.x))<.75);}
function initRoomView(s){
 const q=s.q,room=level===0?houseRooms.find(r=>q[0]>=r[1]&&q[0]<=r[2]&&q[1]>=r[3]&&q[1]<=r[4]):null;
 const cx=room?(room[1]+room[2])*C/2:q[0]*C,cz=room?(room[3]+room[4])*C/2:q[1]*C;
 const x=room?(room[1]-.5)*C+.62:q[0]*C-.95,z=room?(room[3]-.5)*C+.62:q[1]*C-.95;
 roomCamera.position.set(x,rise(x)+2.65,z);roomCamera.lookAt(cx,rise(cx)+.65,cz);
 roomYaw=roomCamera.rotation.y;roomPitch=roomCamera.rotation.x;roomView=true;
}
function lookDelta(dx,dy){
 if(hidden&&roomView){roomYaw-=dx;roomPitch=T.MathUtils.clamp(roomPitch-dy,-1.45,1.25);return;}
 yaw-=dx;pitch=T.MathUtils.clamp(pitch-dy,-1.4,1.4);
}
function toggleRoomView(){if(!hidden||paused||deathEnemy)return;roomView=!roomView;syncTorchUI();}
function hiddenViewUpdate(dt){
 if(!hidden||!roomView)return;
 const horizontal=(keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0),vertical=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0);
 roomYaw+=horizontal*dt*1.65;roomPitch=T.MathUtils.clamp(roomPitch+vertical*dt*1.25,-1.45,1.25);
 roomCamera.rotation.set(roomPitch,roomYaw,0);
}
function roomSearchLabel(){
 if(!hidden)return '';
 if(on&&flashReady&&battery>0)return 'TORCH ON · YOU CAN BE FOUND';
 const phases=enemies.map(e=>e.roomSearch?.phase||'idle');
 if(phases.includes('inspect'))return 'GHOST IN ROOM · STAY HIDDEN';
 if(phases.includes('approach'))return 'GHOST APPROACHING · STAY HIDDEN';
 if(phases.includes('leave'))return 'GHOST LEAVING · WAIT';
 if(phases.includes('clear'))return 'SEARCH OVER · GHOST SEARCHING ELSEWHERE';
 return 'HIDDEN · LISTEN AND LOOK AROUND';
}

function searchArea(q){
 if(level===0){const r=houseRooms.find(r=>q[0]>=r[1]&&q[0]<=r[2]&&q[1]>=r[3]&&q[1]<=r[4]);if(r)return r[0];}
 return 'zone:'+Math.floor(q[0]/3)+','+Math.floor(q[1]/3);
}
function startOtherRoomSearch(e,s){
 e.postSearch={phase:'retreat',waypoint:s.retreat.slice(),origin:searchArea(s.q),visited:[],quiet:0,time:0};
 e.hunting=false;e.memory=0;e.repath=0;e.path=[];
}
function pickOtherRoom(e){
 const st=e.postSearch,at=cell(e.group.position.x,e.group.position.z),rooms=[];
 if(level===0){
  for(const [id,x0,x1,z0,z1] of houseRooms){const q=[Math.round((x0+x1)/2),Math.round((z0+z1)/2)],route=path(at,q);if(route.length||key(...at)===key(...q))rooms.push({id,q,cost:route.length});}
 }else{
  const unique=new Map();
  for(const q of cells){if(dist(q,at)<3)continue;const id=searchArea(q),cost=path(at,q).length;if(cost&&(!unique.has(id)||cost<unique.get(id).cost))unique.set(id,{id,q,cost});}
  rooms.push(...unique.values());
 }
 // Keep searching other rooms. The just-cleared room is excluded throughout this patrol.
 let next=nextSearchRoom(rooms,st.visited,st.origin);
 if(!next){st.visited=[];next=nextSearchRoom(rooms,st.visited,st.origin);}
 if(!next){e.postSearch=null;e.roam=0;e.repath=0;return;}
 st.visited.push(next.id);st.waypoint=next.q;st.phase='travel';st.time=0;e.repath=0;e.path=[];
}
function updateOtherRoomSearch(e,dt){
 const st=e.postSearch;if(!st)return null;st.quiet=Math.max(0,st.quiet-dt);
 const p=e.group.position,w=world(st.waypoint),arrived=Math.hypot(p.x-w.x,p.z-w.z)<.35;
 const action=patrolStage(st,dt,arrived);
 if(action==='next'){pickOtherRoom(e);return e.postSearch?'walk':null;}
 return action;
}
function enterHide(s){
 if(!s||paused||cinematic||scareEvent||deathEnemy||!flashReady)return false;
 activeHide=s;hideReturn=camera.position.clone();hidden=true;on=false;hideTime=0;resetInputs();camera.position.copy(s.inside);yaw=s.yaw;pitch=0;hideLook=yaw;initRoomView(s);
 for(const e of enemies){e.roomSearch={phase:'idle',time:0};e.hiddenTime=0;e.repath=0;}
 if(!mobile)document.exitPointerLock?.();sfx.play('creak',0,.5);syncTorchUI();message(mobile?'Hidden. Drag to look around. Torch OFF. Tap Leave to exit.':'Hidden. Drag to look around the room. Torch OFF. E to leave.',5);return true;
}
function leaveHide(){
 if(!hidden)return;resetInputs();hidden=false;if(hideReturn)camera.position.copy(hideReturn);activeHide=null;hideReturn=null;roomView=false;
 let quietExit=false;
 for(const e of enemies){
  if(e.postSearch){e.postSearch.quiet=2.5;e.hunting=false;e.memory=0;quietExit=true;}
  e.roomSearch={phase:'idle',time:0};e.repath=0;
 }
 syncTorchUI();lock();message(quietExit?'The ghost is searching elsewhere. Walk quietly, torch off.':'You left the hiding place',4);
}
function hideAction(){if(!started||paused||cinematic||scareEvent||deathEnemy)return;if(hidden)leaveHide();else if(!enterHide(nearbyHide()))message('Move closer to a hiding place.',3);}

function syncTorchUI(){const label=torchLabel(flashReady,on,battery);for(const id of ['torchBtn','light','pauseTorch']){const b=$(id);if(b){if(b.textContent!==label)b.textContent=label;b.disabled=!started||!flashReady||battery<=0;b.setAttribute('aria-pressed',String(on&&flashReady&&battery>0));}}const spot=nearbyHide();$('hideBtn').hidden=!spot||!flashReady;$('hideBtn').textContent=hidden?(mobile?'Leave hiding':'Leave hiding (E)'):(mobile?'Hide: ':'Hide (E): ')+(spot?.name||'');$('hud').classList.toggle('is-hidden',hidden);$('crouch').setAttribute('aria-pressed',String(crouch));$('crouch').textContent=crouch?'Stand':'Crouch';$('run').disabled=hidden||crouch||stamina<=1;$('use').textContent=hidden?'Leave':!flashReady?'Pick up':spot?'Hide':'Use';$('hideStatus').textContent=hidden?(on&&battery>0?'HIDING · LIGHT EXPOSED':ghostState==='SEARCH'?'HIDING · GHOST SEARCHING':ghostState==='LEAVE'?'HIDING · GHOST LEAVING':'HIDING · LIGHT OFF'):'';$('hideMask').style.opacity=hidden&&!roomView?(activeHide?.type==='bed'?'.45':'.28'):'0';$('roomViewControls').hidden=!hidden;$('viewBtn').textContent=roomView?(mobile?'Inside view':'Inside view (V)'):(mobile?'Room view':'Room view (V)');$('searchStatus').textContent=roomSearchLabel();}
function toggleTorch(){if(!started||cinematic||scareEvent||deathEnemy||!flashReady||battery<=0)return;on=!on;sfx.play('click');syncTorchUI();if(hidden)message(on?'Light may reveal your hiding place.':'Torch off. Stay quiet.',3);}
function speakLine(en,hi,mr){
 const lang=$('voiceLang').value;if(lang==='off'||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
 try{const u=new SpeechSynthesisUtterance(lang==='mr'?mr:lang==='hi'?hi:en);u.lang=lang==='mr'?'mr-IN':lang==='hi'?'hi-IN':'en-IN';u.rate=.83;u.pitch=.85;u.volume=Math.min(.7,sfx.volume);speechSynthesis.cancel();speechSynthesis.speak(u);}catch{}
}
function achievement(id,label){const next=rewardOnce(achievements,id);if(next===achievements)return;achievements=next;localStorage.setItem('midnightAchievements',JSON.stringify(achievements));$('achievements').textContent=achievements.length+' achievements unlocked';subtitle('Achievement: '+label,3);}
function refreshChapters(){const max=unlockedChapter(localStorage.getItem('midnight'),localStorage.getItem('midnightUnlocked'));const sel=$('chapterSelect');sel.replaceChildren();for(let i=0;i<=max;i++){const opt=document.createElement('option');opt.value=String(i);opt.textContent=(i+1)+' · '+maps[i];sel.append(opt);}$('achievements').textContent=achievements.length+' achievements unlocked';}
function unlockNext(){const max=Math.min(6,Math.max(level+1,unlockedChapter(localStorage.getItem('midnight'),localStorage.getItem('midnightUnlocked'))));localStorage.setItem('midnightUnlocked',String(max));achievement('chapter'+level,'Chapter '+(level+1)+' escaped');refreshChapters();}
function buildBonusPanel(){const q=level===0?[2,13]:cell(exit.position.x,exit.position.z),pos=world(q,.9);bonusPanel=new T.Group();bonusPanel.position.copy(pos);if(level!==0)bonusPanel.position.x+=.85;scene.add(bonusPanel);const metal=material(0x3a332d),label=new T.MeshStandardMaterial({color:0xb2a084,emissive:0x382411,emissiveIntensity:.25});box(0,0,0,.36,.44,.18,metal,bonusPanel);for(let j=0;j<3;j++)box(-.11+j*.11,0,.10,.07,.08,.025,label,bonusPanel);}
function showBonus(){bonusOpen=true;paused=true;resetInputs();document.exitPointerLock?.();sfx.active(false);const c=clues[level];$('bonusTitle').textContent=c[0];$('bonusClue').textContent=c[1];$('bonusResult').textContent='Optional bonus · +200 points';const sel=$('bonusAnswer');sel.replaceChildren();c[2].forEach((x,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=x;sel.append(o);});$('bonusPanel').hidden=false;}
function closeBonus(){bonusOpen=false;$('bonusPanel').hidden=true;paused=false;audio();lock();}
function solveBonus(){if(!bonusOpen||bonusDone)return;if(Number($('bonusAnswer').value)!==clues[level][3]){$('bonusResult').textContent='Incorrect. Read the clue again.';sfx.play('click');return;}bonusDone=true;points(200);sfx.play('pickup');achievement('cipher'+level,'Hidden clue solved');closeBonus();message('Secret clue solved +200',4);}
function paranormalUpdate(dt){
 if(propMotion>0&&hauntedProp){propMotion=Math.max(0,propMotion-dt);hauntedProp.rotation.y=Math.sin(propMotion*6)*.27;hauntedProp.position.x=2*C+Math.sin(propMotion*4)*.18;if(propMotion===0){hauntedProp.position.x=2*C;hauntedProp.rotation.y=0;}}
 if(!canParanormal({hidden,grace,threat,flashReady}))return;eventClock-=dt;if(eventClock>0)return;
 eventClock=19+Math.random()*28;lastEvent=nextEvent(Math.random(),lastEvent);const pan=Math.random()<.5?-.85:.85;
 if(lastEvent==='knock'){sfx.play('knock',pan,.9);subtitle('[A sudden knock]',3);}
 else if(lastEvent==='whisper'){sfx.play('ghost',pan,.75,level===6?0:level);subtitle('[A distant whisper]',3);}
 else if(lastEvent==='door'){const d=doors.find(d=>d.open&&d.hinge.position.distanceTo(camera.position)<7);if(d)d.hinge.rotation.y=0;sfx.play('slam',pan,.95);subtitle('[A door slams somewhere]',3);}
 else if(lastEvent==='object'){if(hauntedProp&&hauntedProp.position.distanceTo(camera.position)<10)propMotion=3;sfx.play('creak',pan,.8);subtitle('[Something moves in the dark]',3);}
 else{sfx.play('step',pan,.9);subtitle('[Unseen footsteps]',3);}
}
function interact(){if(paused||cinematic||scareEvent||deathEnemy)return;if(!flashReady){if(flashlight&&flashlight.position.distanceTo(camera.position)<2.3){flashReady=true;flashlight.visible=false;points(50);achievement('torch','First light');sfx.play('pickup');renderHud();message('Flashlight recovered +50. Find the diary.',5);}else message('Find the bedside flashlight first.');return;}if(hidden){leaveHide();return;}if(!bonusDone&&bonusPanel&&bonusPanel.position.distanceTo(camera.position)<1.45){showBonus();return;}if(enterHide(nearbyHide()))return;for(const q of supplies){if(!q.taken&&q.obj.position.distanceTo(camera.position)<2){q.taken=true;q.obj.visible=false;stock[q.kind]++;sfx.play('pickup');message(q.kind+' added to inventory (I)',4);return;}}if(level===0&&!restored&&powerBox&&powerBox.position.distanceTo(camera.position)<2.2){openPuzzle();return;}for(const i of items)if(!i.taken&&i.obj.position.distanceTo(camera.position)<2.2){i.taken=true;i.obj.visible=false;found++;inventory.push(i.name);points(100);sfx.play('pickup');journalText=story[level][1]+'\n\nRecovered '+i.name+'. '+(found===3?story[level][2]:'Find the remaining relics.');battery=Math.min(100,battery+15);message(i.name+' recovered +100');if(found===3)message(story[level][2],8);return;}if(exit.position.distanceTo(camera.position)<2.1){if(found<3)return message('Find all three relics first');if(hold<survivalGoal())return message('Survive the curse a little longer');if(!restored)return message('Restore power at the kitchen fuse box before escaping.',6);points(500);unlockNext();sfx.play('escape');if(level===6){endingChoice=true;paused=true;resetInputs();document.exitPointerLock?.();$('ending').hidden=false;return;}save();safeStart(level+1);return;}message('Nothing within reach');}
function buildAtmosphere(){
 if(quality.value==='low')return;
 const count=quality.value==='ultra'?220:95,arr=new Float32Array(count*3),r=rng(184+level);
 for(let i=0;i<count;i++){const q=cells[Math.floor(r()*cells.length)],x=q[0]*C+(r()-.5)*2.6;arr.set([x,rise(x)+.3+r()*2.5,q[1]*C+(r()-.5)*2.6],i*3);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(arr,3));
 const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),gradient=g.createRadialGradient(16,16,0,16,16,16);gradient.addColorStop(0,'rgba(255,244,215,.85)');gradient.addColorStop(1,'rgba(255,244,215,0)');g.fillStyle=gradient;g.fillRect(0,0,32,32);const texture=new T.CanvasTexture(c);
 const mat=new T.PointsMaterial({map:texture,color:0xc7bfae,size:.028,transparent:true,opacity:.30,depthWrite:false});atmosphere=new T.Points(geo,mat);scene.add(atmosphere);
}
function updateAtmosphere(dt){if(atmosphere){atmosphere.visible=flashReady&&on&&battery>0;atmosphere.position.y=Math.sin(playTime*.45)*.12;atmosphere.position.x=Math.sin(playTime*.18)*.05;}}
function hurtPlayer(e){
 sting();scare=.8;bloodTime=3.2;hitShake=1;health--;points(-100);hitCooldown=2.6;subtitle('[The entity strikes]',2);sfx.play('breath',0,1);e.hunting=true;
 if(health<=0){ended=false;score=Math.max(0,checkpoint-100);checkpoint=score;deathTimer=1.25;deathEnemy=e;message('CAUGHT!',2);return;}
 message('ATTACKED! '+health+' lives left. RUN! −100',4);
}
function deathUpdate(dt){
 deathTimer-=dt;const e=deathEnemy;if(e){const aim=e.group.position.clone().add(new T.Vector3(0,e.kind===1?.65:1.35,0));camera.lookAt(aim);e.fill.intensity=9;torch.visible=true;torch.intensity=180;animateModel(e.imported,dt,false,false,true);}
 $('blood').style.opacity='.82';$('panic').style.opacity='.72';if(deathTimer<=0){deathEnemy=null;menu('CAUGHT','The apparition found you. Retry the chapter. Score: '+Math.floor(score));}
}

function update(dt){if(paused||!started)return;if(deathEnemy){deathUpdate(dt);return;}stormUpdate(dt);subtitleTime=Math.max(0,subtitleTime-dt);if(subtitleTime===0)$('subtitle').textContent='';if(cinematic){if(hand)hand.visible=false;introUpdate(dt);return;}if(scareEvent){revealUpdate(dt);return;}playTime+=dt;paranormalUpdate(dt);updateAtmosphere(dt);hitShake=Math.max(0,hitShake-dt*2.2);huntFootClock=Math.max(0,huntFootClock-dt);behindClock=Math.max(0,behindClock-dt);bloodTime=Math.max(0,bloodTime-dt);$('blood').style.opacity=String(Math.min(.82,bloodTime*.45));if(mirrorGhost){mirrorTimer-=dt;if(mirrorTimer<=0){scene.remove(mirrorGhost.group);mirrorGhost.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();[].concat(o.material).forEach(m=>m.dispose());}});mirrorGhost=null;}}if(level===0&&!mirrorSeen&&mirror&&flashReady&&camera.position.distanceTo(mirror.position)<2.3&&!hidden){mirrorSeen=true;mirrorGhost=ghost(0,[10,6]);mirrorGhost.group.position.set(10*C+.85,rise(10*C),6*C+.65);mirrorGhost.group.rotation.y=-Math.PI/2;mirrorTimer=2.2;const baseRender=mirror.onBeforeRender;mirrorGhost.group.visible=false;if(!mirror.userData.ghostHook){mirror.userData.ghostHook=true;mirror.onBeforeRender=function(...args){if(mirrorGhost)mirrorGhost.group.visible=true;try{return baseRender.apply(this,args);}finally{if(mirrorGhost)mirrorGhost.group.visible=false;}};}sfx.play('ghost',-.7,1,0);bloodTime=1.3;scare=.7;message('Something moved in the mirror...',3);}if(flashReady&&!hidden)firstEncounterDelay+=dt;if(!scriptDone&&flashReady&&!hidden&&!enemies.some(e=>e.postSearch)&&firstEncounterDelay>(level===0?8:16)&&beginReveal())return;grace=Math.max(0,grace-dt);hitCooldown=Math.max(0,hitCooldown-dt);if(isConcealed(hidden,on,flashReady,battery)&&!hiddenBonus){hideTime+=dt;if(hideTime>=5){points(50);hiddenBonus=true;achievement('hide','Survive in hiding');message('Safe hiding +50');}}notice-=dt;if(notice<0)$('hint').textContent='';scare=Math.max(0,scare-dt);let x=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+mx,z=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)+my;let mag=Math.hypot(x,z);if(mag>1){x/=mag;z/=mag;mag=1;}if(hidden){x=z=mag=0;hiddenViewUpdate(dt);}const sprint=sprintAllowed({hidden,crouched:crouch,stamina,requested:keys.has('ShiftLeft')||keys.has('ShiftRight')||touchSprint,magnitude:mag}),speed=hidden?0:crouch?1.4:sprint?4.7:2.8;stamina=T.MathUtils.clamp(stamina+(sprint&&mag>.1?-19:12)*dt,0,100);noise=mag*speed;const dx=(Math.cos(yaw)*x-Math.sin(yaw)*z)*speed*dt,dz=(-Math.sin(yaw)*x-Math.cos(yaw)*z)*speed*dt;const oldX=camera.position.x,oldZ=camera.position.z;if(clear(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(clear(camera.position.x,camera.position.z+dz))camera.position.z+=dz;const moved=Math.hypot(camera.position.x-oldX,camera.position.z-oldZ);stepClock+=moved;if(stepClock>(sprint?1.25:crouch?.85:1.05)){stepClock=0;footSide=-footSide;sfx.play('step',footSide*.23,crouch?.25:sprint?1:.65);}camera.position.y=T.MathUtils.lerp(camera.position.y,rise(camera.position.x)+(hidden?(activeHide?.eye||.65):crouch?1:1.57),dt*12)+(moved>.002?Math.sin(performance.now()*(sprint?.016:.011))*(sprint?.014:.007):0);if(hidden&&activeHide){yaw=hideLook+T.MathUtils.clamp(Math.atan2(Math.sin(yaw-hideLook),Math.cos(yaw-hideLook)),-.48,.48);pitch=T.MathUtils.clamp(pitch,-.24,.24);}camera.rotation.set(pitch+Math.sin(performance.now()*.014)*(panic*.012+hitShake*.055),yaw+Math.sin(performance.now()*.021)*(panic*.015+hitShake*.045),Math.sin(performance.now()*.009)*(panic*.022+hitShake*.075));camera.fov=T.MathUtils.lerp(camera.fov,playerFov(innerWidth,innerHeight,mobile)+panic*7,dt*4);camera.updateProjectionMatrix();for(const d of doors){const near=Math.abs(d.hinge.position.x-camera.position.x)<2.7&&Math.abs(d.hinge.position.z+1.43-camera.position.z)<2.9||enemies.some(e=>Math.abs(e.group.position.x-d.hinge.position.x)<2.6&&Math.abs(e.group.position.z-d.hinge.position.z-1.43)<2.9);if(near&&!d.open)sfx.play('creak',0,.35);d.open=near;d.hinge.rotation.y=T.MathUtils.lerp(d.hinge.rotation.y,near?1.48:0,dt*5);}if(on&&flashReady)battery=Math.max(0,battery-dt*.24*difficulty);if(hand){hand.visible=flashReady;hand.position.x=.29+Math.sin(performance.now()*.012)*(panic*.014+moved*.035);hand.position.y=-.27+Math.sin(performance.now()*.018)*(panic*.013+moved*.045);hand.rotation.z=Math.sin(performance.now()*.015)*panic*.045;}torch.visible=flashReady&&on&&battery>0;torch.intensity=135*(scare>0?.65+.35*Math.sin(playTime*11)**2:1)*(battery<12?.65:1);if(found===3&&hold<survivalGoal()){const delta=Math.min(dt,survivalGoal()-hold);hold+=delta;points(delta*10);}const concealed=isConcealed(hidden,on,flashReady,battery);const target=cell(camera.position.x,camera.position.z);let nearest=Infinity,nearGhost=null;ghostState='PATROL';for(const e of enemies){const p=e.group.position,d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z,(p.y-rise(camera.position.x))*2);if(d<nearest){nearest=d;nearGhost=e;}e.group.visible=true;e.fill.intensity=ghostFill(d,sight(p,camera.position),on&&flashReady&&battery>0);const visible=sight(p,camera.position);
 const dxPlayer=camera.position.x-p.x,dzPlayer=camera.position.z-p.z;
 const facing=(Math.sin(e.group.rotation.y)*dxPlayer+Math.cos(e.group.rotation.y)*dzPlayer)/Math.max(.001,Math.hypot(dxPlayer,dzPlayer));
 const sees=grace<=0&&!concealed&&d<13*difficulty&&visible;
 const detected=grace<=0&&!concealed&&(e.postSearch?patrolDetection({concealed,visible,distance:d,facing,noise,lit:on&&flashReady&&battery>0,quiet:e.postSearch.quiet}):(sees||(noise>1.8&&d<(e.kind===2?18:14)*difficulty)||d<2.5));
 e.memory=Math.max(0,(e.memory||0)-dt);if(detected){if(e.postSearch)e.repath=0;e.postSearch=null;e.hunting=true;e.memory=12;e.lastSeen=target;}
 const hs=e.roomSearch||(e.roomSearch={phase:'idle',time:0});const spot=activeHide;
 const searchPos=spot?world(spot.q):null,retreatPos=spot?world(spot.retreat):null;
 const arrived=searchPos&&Math.hypot(p.x-searchPos.x,p.z-searchPos.z)<.35,atExit=retreatPos&&Math.hypot(p.x-retreatPos.x,p.z-retreatPos.z)<.4;
 const previousPhase=hs.phase,mode=grace>0?'normal':searchRoom(hs,dt,{hidden:!!spot&&hidden,lit:!concealed,tracking:!!(!e.postSearch&&(e.hunting||e.memory>0||d<7&&visible)),arrived:!!arrived,atExit:!!atExit});
 const searching=mode==='approach'||mode==='inspect',leaving=mode==='leave'||mode==='clear';
 if(previousPhase!==hs.phase){e.repath=0;if(hs.phase==='inspect'){subtitle('[The ghost is searching the room]',3);sfx.play('ghost',0,.55,e.kind);}if(hs.phase==='leave'){startOtherRoomSearch(e,spot);subtitle('[Footsteps are moving away]',3);}if(hs.phase==='clear'){e.hunting=false;e.memory=0;message('The ghost has left this room and is searching elsewhere.',4);}}
 if(mode==='exposed'&&d<9&&visible){e.postSearch=null;e.hunting=true;e.memory=12;e.repath=0;}
 const chase=grace<=0&&!concealed&&(detected||e.hunting||e.memory>0);const patrolAction=chase?null:updateOtherRoomSearch(e,dt);if(chase)ghostState='CHASE';else if(searching&&ghostState!=='CHASE')ghostState='SEARCH';else if((e.postSearch||leaving)&&ghostState==='PATROL')ghostState=e.postSearch?.phase==='retreat'?'LEAVE':'OTHER';if(grace<=0&&d<10&&sight(p,camera.position)){const f=new T.Vector3();camera.getWorldDirection(f);const toward=p.clone().add(new T.Vector3(0,1.4,0)).sub(camera.position).normalize();if(f.dot(toward)>.5&&!seenGhost){seenGhost=true;subtitle('[The entity is watching you]',3);}}if(grace<=0){
 const reachable=Math.abs(p.y-rise(camera.position.x))<.75&&visiblePath(p,camera.position);
 const attack=e.attack||(e.attack={phase:'idle',timer:0,cooldown:0});
 const result=tickAttack(attack,dt,{distance:d,canReach:reachable,hidden:concealed,protectedPlayer:hitCooldown>0||!!e.postSearch&&!detected});
 if(result==='start'||result==='windup'||result==='hit'||result==='miss'||result==='recover'){
  const face=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);e.group.rotation.y+=Math.atan2(Math.sin(face-e.group.rotation.y),Math.cos(face-e.group.rotation.y))*Math.min(1,dt*12);
  if(result==='start'){sfx.play('ghost',0,1.1,e.kind);subtitle('[The entity lunges]',1);}
  if(result==='hit'){hurtPlayer(e);if(deathEnemy)return;}
  if(result==='miss')sfx.play('breath',0,.55);
  if(result==='start'||result==='windup')ghostState='ATTACK';
  animateModel(e.imported,dt,false,false,result!=='recover');
  const lunge=result==='start'||result==='windup'?Math.sin(Math.PI*(1-Math.max(0,attack.timer)/WINDUP))*.16:0;
  e.body.position.z=lunge;
  if(!e.imported){for(const s of [-1,1]){const arm=e.body.getObjectByName('arm'+s);if(arm)arm.rotation.x=-1.0*Math.min(1,Math.max(0,lunge*8));}}
  continue;
 }
 e.body.position.z=0;
}
if(grace>0){animateModel(e.imported,dt,false,false);continue;}if(mode==='inspect'){e.body.position.z=0;const face=Math.atan2(spot.inside.x-p.x,spot.inside.z-p.z)+Math.sin(hs.time*1.8)*.9;e.group.rotation.y+=Math.atan2(Math.sin(face-e.group.rotation.y),Math.cos(face-e.group.rotation.y))*Math.min(1,dt*3);animateModel(e.imported,dt,false,false);continue;}if(patrolAction==='inspect'){const face=e.group.rotation.y+Math.sin(e.postSearch.time*1.4)*dt*.9;e.group.rotation.y=face;animateModel(e.imported,dt,false,false);continue;}e.special-=dt;if(e.special<0){e.special=14+Math.random()*10;if(!hidden&&!e.postSearch&&!scriptDone&&!chase&&(e.kind===3||e.kind===5)){const near=cells.filter(c=>dist(c,target)>=3&&dist(c,target)<=5);if(near.length){p.copy(world(near[Math.floor(Math.random()*near.length)]));e.path=[];e.repath=0;scare=.7;sting();}}}if(e.kind===1&&sees&&d>2.2){const f=new T.Vector3();camera.getWorldDirection(f);if(f.dot(p.clone().sub(camera.position).normalize())>.65)continue;}e.repath-=dt;e.roam-=dt;if(e.repath<0){e.repath=chase?.25:.7;if(chase)e.target=target;else if(e.postSearch)e.target=e.postSearch.waypoint;else if(mode==='approach')e.target=spot.q;else if(mode==='leave'&&spot)e.target=spot.retreat;else if(e.roam<0){e.target=cells[Math.floor(Math.random()*cells.length)];e.roam=6;}e.path=path(cell(p.x,p.z),e.target);}let dest=e.path.length?world(e.path[0]):world(e.target);if(chase&&visiblePath(p,camera.position)&&Math.abs(p.y-rise(camera.position.x))<.75)dest=new T.Vector3(camera.position.x,rise(camera.position.x),camera.position.z);let delta=dest.clone().sub(p);delta.y=0;let len=delta.length(),step=(chase?pursuitSpeed(e.kind,difficulty,d,sprint):1.25)*dt;if(len>.015){const angle=Math.atan2(delta.x,delta.z);e.group.rotation.y+=Math.atan2(Math.sin(angle-e.group.rotation.y),Math.cos(angle-e.group.rotation.y))*Math.min(1,dt*8);const next=p.clone().addScaledVector(delta,Math.min(step,len)/len);if(clear(next.x,next.z)){p.copy(next);p.y=rise(p.x);}else{const c=world(cell(p.x,p.z));const center=c.clone().sub(p);center.y=0;if(center.length()>.03)p.addScaledVector(center,Math.min(step,center.length())/center.length());p.y=rise(p.x);e.repath=0;}}if(e.path.length){const next=world(e.path[0]);if(Math.hypot(p.x-next.x,p.z-next.z)<.12)e.path.shift();}animateModel(e.imported,dt,len>.03,false);if((chase||e.postSearch||mode==='approach'||mode==='leave')&&d<13&&huntFootClock<=0){const rel=p.clone().sub(camera.position),pan=T.MathUtils.clamp((rel.x*Math.cos(yaw)-rel.z*Math.sin(yaw))/Math.max(1,d),-1,1);sfx.play('step',pan,.32+Math.max(0,1-d/13)*.65);huntFootClock=.84;}const phase=performance.now()*.006;if(!e.imported&&e.kind!==4)e.body.position.y=Math.sin(phase)*.035;e.head.rotation.z=Math.sin(phase*.41)*.14;for(const s of [-1,1]){const arm=e.body.getObjectByName('arm'+s);if(arm)arm.rotation.x=Math.sin(phase+s*1.7)*(chase?.38:.12);}if(d<6&&Math.random()<dt*.025){scare=.4;sfx.play('breath',0,.8);}}
if(nearGhost&&grace<=0&&!hidden&&nearest<9&&behindClock<=0){const f=new T.Vector3();camera.getWorldDirection(f);const rel=nearGhost.group.position.clone().sub(camera.position);rel.y=0;f.y=0;if(f.normalize().dot(rel.normalize())<-.35){subtitle('[Footsteps behind you]',2);behindClock=5;}}threat=grace>0?0:T.MathUtils.clamp(1-nearest/13,0,1);panic=T.MathUtils.lerp(panic,concealed?0:threat,dt*3);panicCooldown=Math.max(0,panicCooldown-dt);breathClock-=dt;if(panic>.55&&panicCooldown===0&&!wasThreat){sfx.play('panic',0,1.05);panicCooldown=9;wasThreat=true;}if(panic<.28)wasThreat=false;if(panic>.35&&breathClock<=0){sfx.play('breath',0,.55+panic*.4);breathClock=1.4-panic*.55;}$('panic').style.opacity=String(panic*.72);heartClock-=dt;ghostClock-=dt;ambientClock-=dt;if(heartClock<=0&&threat>.15){sfx.play('heart',0,.48+threat*.7);heartClock=1.7-threat*1.05;}if(ghostClock<=0&&nearGhost&&nearest<18&&grace<=0){const p=nearGhost.group.position.clone().sub(camera.position);const pan=T.MathUtils.clamp((p.x*Math.cos(yaw)-p.z*Math.sin(yaw))/Math.max(1,nearest),-1,1);sfx.play('ghost',pan,.4+Math.max(0,1-nearest/18)*.95,nearGhost.kind);ghostClock=3+Math.random()*3;}if(ambientClock<=0){sfx.play(level===0?'knock':'creak',Math.random()>.5?.75:-.75,.45);ambientClock=15+Math.random()*18;}if(grace<=0&&Math.random()<dt*.012*difficulty){message('Something is watching you...',2);scare=.3;}for(const i of items)if(!i.taken)i.obj.rotation.y+=dt;hudTime-=dt;if(hudTime<=0){renderHud();hudTime=.13;}guideTime-=dt;if(guideTime>0)return;guideTime=.24;const goal=!flashReady?flashlight:found<3?items.filter(i=>!i.taken).sort((a,b)=>a.obj.position.distanceTo(camera.position)-b.obj.position.distanceTo(camera.position))[0]?.obj:!restored?powerBox:exit;if(goal&&level<4&&!hidden){const d=goal.position.clone().sub(camera.position);const route=level===0?path(cell(camera.position.x,camera.position.z),cell(goal.position.x,goal.position.z)):[];const step=route.length?world(route[0],1.57).sub(camera.position):d;const angle=Math.atan2(step.x,-step.z)+yaw;$('guide').textContent=(found===3&&hold<survivalGoal()?'Escape after timer · ':'Objective · ')+Math.round(d.length())+' m';$('arrow').style.transform='rotate('+angle+'rad)';$('guideWrap').hidden=false;}else $('guideWrap').hidden=true;}

renderer.domElement.addEventListener('click',()=>{if(started&&!paused)lock();});let hadLock=false;document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===renderer.domElement;if(hadLock&&!locked&&started&&!paused&&!mobile&&!cinematic&&!hidden)menu('PAUSED','Click resume to return.',true);hadLock=locked;});document.addEventListener('mousemove',e=>{if(!paused&&!cinematic&&!scareEvent&&!deathEnemy&&(document.pointerLockElement===renderer.domElement||hidden&&e.buttons===1)){if(!hidden)lookDelta(e.movementX*.0023,e.movementY*.0023);}});addEventListener('keydown',e=>{keys.add(e.code);if(e.repeat)return;if(e.code==='KeyR'&&started){experimental.checked=false;film.reset();if(!paused)message('Standard renderer active',3);return;}if(e.code==='KeyF'&&paused){if(!$('menu').hidden)toggleTorch();return;}if(paused)return;if(cinematic&&e.code==='Space'){finishIntro();return;}if(e.code==='KeyE')interact();if(e.code==='KeyH')hideAction();if(e.code==='KeyV')toggleRoomView();if(e.code==='KeyF')toggleTorch();if(e.code==='KeyJ'&&!scareEvent)toggleJournal();if(e.code==='KeyI')packToggle();if(e.code==='KeyC')crouch=!crouch;if(e.code==='KeyG'&&!scriptDone&&flashReady&&!cinematic){beginReveal();}if(e.code==='Escape')menu('PAUSED','Return to the nightmare.',true);});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',resetInputs);document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInputs();if(started&&!paused&&!deathEnemy&&!endingChoice)menu('PAUSED','Game paused while you were away.',true);sfx.active(false);window.speechSynthesis?.cancel();}});$('testGhost').onclick=()=>{if(!started||ended||!flashReady||cinematic||scareEvent||!paused)return;audio();paused=false;$('menu').hidden=true;lock();if(!beginReveal())message('Move into an open room, then press G.',5);};function safeStart(n){try{film.reset();load(n);$('bootStatus').textContent='Engine ready · V2.3.0';$('bootStatus').classList.remove('failed');}catch(e){console.error('Chapter startup',e);setMenuState('error',n);paused=true;started=false;cinematic=false;$('resume').hidden=true;$('menu').hidden=false;$('hud').hidden=true;$('cinematic').hidden=true;$('bootStatus').textContent='Chapter error: '+e.message;$('bootStatus').classList.add('failed');$('safeMode').hidden=false;}}
$('modeSelect').value=['auto','easy','normal','hard','nightmare'].includes(mode)?mode:'auto';mode=$('modeSelect').value;$('modeSelect').onchange=()=>{mode=$('modeSelect').value;localStorage.setItem('midnightMode',mode);};$('voiceLang').value=localStorage.getItem('midnightVoice')||'off';$('voiceLang').onchange=()=>{localStorage.setItem('midnightVoice',$('voiceLang').value);window.speechSynthesis?.cancel();};refreshChapters();$('chapterReplay').onclick=()=>{if($('start').disabled)return;audio();score=0;safeStart(Number($('chapterSelect').value)||0);};$('bonusClose').onclick=closeBonus;$('bonusSolve').onclick=solveBonus;$('start').onclick=()=>{audio();if(!started||ended){localStorage.removeItem('midnight');localStorage.removeItem('midnightScore');score=0;}else score=checkpoint;safeStart(started&&!ended?level:0);};$('continue').hidden=localStorage.getItem('midnight')===null;$('continue').onclick=()=>{audio();score=Number(localStorage.getItem('midnightScore'))||0;safeStart(Math.max(0,Math.min(6,Number(localStorage.getItem('midnight'))||0)));};$('returnTitle').onclick=()=>{if(window.confirm('Return to main menu? Unsaved progress in this chapter will be lost. Completed chapter checkpoints are kept.')){window.speechSynthesis?.cancel();location.reload();}};$('bestScore').textContent='Best score: '+(Number(localStorage.getItem('midnightBest'))||0);$('resume').onclick=()=>{audio();paused=false;$('menu').hidden=true;$('cinematic').hidden=!cinematic;lock();};$('skip').onclick=()=>{if(cinematic&&!paused){finishIntro();lock();}};$('pause').onclick=()=>menu('PAUSED','Return to the nightmare.',true);$('use').onclick=interact;$('light').onclick=toggleTorch;$('torchBtn').onclick=toggleTorch;$('hideBtn').onclick=hideAction;$('viewBtn').onclick=toggleRoomView;$('viewLeft').onclick=()=>{if(hidden&&roomView)roomYaw+=Math.PI/4;};$('viewRight').onclick=()=>{if(hidden&&roomView)roomYaw-=Math.PI/4;};$('pauseTorch').onclick=toggleTorch;$('crouch').onclick=()=>{if(!started||paused||cinematic||scareEvent||deathEnemy||hidden)return;crouch=!crouch;touchSprint=false;syncTorchUI();};
function toggleJournal(){if(!started||cinematic||ended||scareEvent||deathEnemy)return;if(journalOpen){journalOpen=false;$('journal').hidden=true;paused=false;audio();lock();}else if(!paused){journalOpen=true;paused=true;resetInputs();sfx.active(false);document.exitPointerLock?.();$('journal').hidden=false;$('journalStory').textContent=journalText;}}$('journalBtn').onclick=toggleJournal;$('journalClose').onclick=toggleJournal;$('packBtn').onclick=packToggle;$('packClose').onclick=packToggle;$('batteryUse').onclick=()=>useSupply('battery');$('medicineUse').onclick=()=>useSupply('medicine');$('puzzleClose').onclick=closePuzzle;$('puzzleSolve').onclick=solvePuzzle;$('endEscape').onclick=()=>finishEnding(false);$('endRitual').onclick=()=>finishEnding(true);applyQuality();const startButton=$('start'),continueButton=$('continue');startButton.disabled=continueButton.disabled=true;assetStatusLabel('loading');$('assetStatus').textContent='Checking local HD assets…';const assetLoad=safeMode?Promise.resolve({textureNames:[],modelNames:[],hdr:false,errors:['Safe mode: external assets disabled']}):prepareAssets();const release=setTimeout(()=>{startButton.disabled=continueButton.disabled=false;$('assetStatus').textContent='Assets still loading. Start with fallback graphics if needed.';assetStatusLabel('partial');},6500);assetLoad.then(a=>{const needed=['wood','plaster'].every(k=>a.textureNames.includes(k))&&a.modelNames.includes('woman');$('assetStatus').textContent=(needed?'HD mansion ready':'WARNING: missing mansion or ghost HD assets')+' | Materials: '+(a.textureNames.join(', ')||'none')+' | Models: '+(a.modelNames.join(', ')||'none')+' | Human: '+(a.modelNames.includes('humanSleep')&&a.modelNames.includes('humanSit')?'HD poses ready':'fallback or partial')+' | HDR: '+(a.hdr?'loaded':'missing')+(a.errors.length?' | Failed: '+a.errors.join('; '):'');$('assetStatus').classList.toggle('missing',!needed);assetStatusLabel(needed?'ready':'partial');}).catch(()=>{$('assetStatus').textContent='HD assets unavailable. Procedural fallback active.';assetStatusLabel('fallback');}).finally(()=>{clearTimeout(release);startButton.disabled=continueButton.disabled=false;});const volume=$('volume');volume.value=Math.round(sfx.volume*100);volume.oninput=()=>sfx.setVolume(Number(volume.value)/100);
const sensitivity=$('lookSensitivity');sensitivity.value=localStorage.getItem('midnightLook')||'100';sensitivity.oninput=()=>{localStorage.setItem('midnightLook',sensitivity.value);$('lookValue').textContent=sensitivity.value+'%';};sensitivity.oninput();
touchController=bindTouchControls({stick:$('stick'),knob:$('stickKnob'),look:$('look'),run:$('run'),active:()=>started&&!paused&&!cinematic&&!scareEvent&&!deathEnemy,move:(x,y)=>{mx=hidden?0:x;my=hidden?0:y;},turn:lookDelta,sprint:v=>{touchSprint=v&&!hidden&&!crouch;},radius:()=>Math.max(28,$('stick').clientWidth*.32),sensitivity:()=>.0045*Number(sensitivity.value)/100});
$('fullscreen').hidden=!document.documentElement.requestFullscreen;
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{message('Fullscreen not supported by this browser.',3);}};
document.addEventListener('fullscreenchange',()=>{$('fullscreen').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';});
let hideDrag=null;renderer.domElement.addEventListener('pointerdown',e=>{if(!hidden||paused||mobile)return;hideDrag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});renderer.domElement.addEventListener('pointermove',e=>{if(!hidden||paused||!hideDrag||hideDrag.id!==e.pointerId)return;lookDelta((e.clientX-hideDrag.x)*.006,(e.clientY-hideDrag.y)*.006);hideDrag.x=e.clientX;hideDrag.y=e.clientY;});for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>{hideDrag=null;});
addEventListener('resize',()=>{resetInputs();renderer.setPixelRatio(renderRatio(innerWidth,innerHeight,devicePixelRatio,renderQuality,mobile));roomCamera.aspect=innerWidth/innerHeight;roomCamera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();film.resize();});renderer.setAnimationLoop(()=>{const elapsed=clock.getDelta(),dt=Math.min(elapsed,.05);if(!started||paused)return;try{renderWarmup+=elapsed;frameTime+=elapsed;frameCount++;if(frameTime>1){const fps=Math.round(frameCount/frameTime);$('fps').textContent=fps+' FPS · '+renderQuality.toUpperCase();if(renderWarmup>4&&fps<20&&!cinematic)slowFrames++;else slowFrames=0;if(slowFrames>=3&&renderQuality!=='low'){renderQuality=renderQuality==='ultra'?'high':renderQuality==='high'?'medium':'low';film.reset();renderer.setPixelRatio(renderRatio(innerWidth,innerHeight,devicePixelRatio,renderQuality,mobile));renderer.shadowMap.enabled=renderQuality!=='low';if(torch){torch.castShadow=renderQuality!=='low';const size=renderQuality==='high'?1024:512;if(torch.shadow.mapSize.x!==size){torch.shadow.map?.dispose();torch.shadow.map=null;torch.shadow.mapSize.set(size,size);}}slowFrames=0;message('Graphics adjusted to '+renderQuality+' for smoother play.',4);}frameTime=0;frameCount=0;}update(dt);$('scare').style.opacity=String(Math.min(.75,scare));if(cinematic&&level===0&&stageTime<3.5&&exterior&&exteriorCamera){exteriorCamera.aspect=innerWidth/innerHeight;exteriorCamera.updateProjectionMatrix();film.draw(exterior,exteriorCamera,'direct');}else{if(mirror)mirror.visible=!cinematic&&['high','ultra'].includes(renderQuality)&&camera.position.distanceTo(mirror.position)<5;const mode=frameMode({quality:renderQuality,cinematic,experimental:experimental.checked&&!safeMode&&!mobile,reflecting:!!mirror?.visible,warmup:renderWarmup});const base=quality.value==='ultra'?1.05:1.12;renderer.toneMappingExposure=viewExposure(hidden,roomView,cinematic,base);if(hidden&&roomView&&!deathEnemy&&!scareEvent){if(mirror)mirror.visible=false;film.draw(scene,roomCamera,'direct');}else film.draw(scene,camera,mode);}}catch(e){console.error('Gameplay error',e);setMenuState('error',level);paused=true;$('resume').hidden=true;$('menu').hidden=false;$('hud').hidden=true;$('cinematic').hidden=true;$('bootStatus').textContent='Gameplay error: '+e.message;$('bootStatus').classList.add('failed');$('safeMode').hidden=false;}});renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();paused=true;setMenuState('error',level);$('resume').hidden=true;$('bootStatus').classList.add('failed');$('menu').hidden=false;$('bootStatus').textContent='GPU context lost. Close other game tabs, then use Safe Mode.';$('safeMode').hidden=false;});
