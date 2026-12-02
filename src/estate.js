import * as T from 'three';
import {surface} from './art.js';

// Original Victorian Gothic exterior, modeled from the supplied visual reference.
// The scene is a cinematic exterior, separate from the playable mansion interior.
export function gothicEstate(scene,quality='medium'){
 let seed=64329;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const stone=surface('brick',700),slate=surface('roof',701),timber=surface('wood',702),paving=surface('tile',703);
 stone.color.set(0x63717a);slate.color.set(0x394651);timber.color.set(0x4e4842);paving.color.set(0x596771);paving.roughness=.42;
 const trim=new T.MeshStandardMaterial({color:0x424b50,roughness:.88}),metal=new T.MeshStandardMaterial({color:0x22292c,roughness:.6,metalness:.35}),glassDark=new T.MeshStandardMaterial({color:0x101b25,roughness:.45,metalness:.12}),glassLit=new T.MeshStandardMaterial({color:0xa17639,emissive:0xffaa43,emissiveIntensity:1.1,roughness:.62}),dirt=new T.MeshStandardMaterial({color:0x161e20,roughness:.99}),bark=new T.MeshStandardMaterial({color:0x242c2c,roughness:1});
 function mesh(g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=false;scene.add(o);return o;}
 const boxes=[];
 function b(x,y,z,w,h,d,m){const o=mesh(new T.BoxGeometry(w,h,d),m,x,y,z);boxes.push(o);return o;}
 function rod(a,c,r1,r2,m){const d=c.clone().sub(a),o=mesh(new T.CylinderGeometry(r2,r1,d.length(),6),m,0,0,0);o.position.copy(a).add(c).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 function archShape(w,h){const s=new T.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s;}
 function arch(x,y,z,w,h,lit=false,door=false){const outer=archShape(w+.24,h+.15),inner=archShape(w,h);const hole=new T.Path(inner.getPoints(20).reverse());outer.holes.push(hole);const frame=mesh(new T.ExtrudeGeometry(outer,{depth:.14,bevelEnabled:false,curveSegments:12}),trim,x,y,z);const g=mesh(new T.ShapeGeometry(inner,16),door?timber:lit?glassLit:glassDark,x,y,z+.10);
  b(x,y-.055,z+.12,w+.37,.14,.38,trim);b(x,y+(h-w/2)*.49,z+.17,.055,h-w/2,.07,metal);
  if(!door){for(const yy of [.32,.65])b(x,y+(h-w/2)*yy,z+.17,w,.045,.055,metal);for(const side of [-1,1]){const o=b(x+side*w*.28,y+(h-w/2)*.50,z+.18,.035,(h-w/2)*.96,.045,metal);}}
  else{for(const side of [-1,1])b(x+side*.16,y+.85,z+.19,.06,.10,.06,metal);}
 }
 function cornice(x,y,z,w,d){for(let k=0;k<3;k++)b(x,y+k*.13,z,w+.16*k,.13,d+.16*k,trim);}
 function mansard(x,y,z,w,d,h){const geo=new T.BufferGeometry(),vertices=[];const rings=[[w/2,d/2,0],[w*.38,d*.38,h*.76],[w*.30,d*.30,h]];const points=rings.map(([a,c,Y])=>[[-a,Y,-c],[a,Y,-c],[a,Y,c],[-a,Y,c]]);
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){const k=(i+1)%4,A=points[j][i],B=points[j][k],C=points[j+1][k],D=points[j+1][i];vertices.push(...A,...B,...C,...A,...C,...D);}vertices.push(...points[2][0],...points[2][2],...points[2][1],...points[2][0],...points[2][3],...points[2][2]);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));const uv=[];for(let i=0;i<vertices.length/3;i++)uv.push((i%6===1||i%6===2||i%6===4)?1:0,(i%6===2||i%6===4||i%6===5)?1:0);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();const mat=slate;mat.side=T.DoubleSide;mesh(geo,mat,x,y,z);cornice(x,y,z,w,d);
  for(let i=0;i<8;i++){const xx=x-w*.3+i*w*.6/7;b(xx,y+h+.18,z+d*.3,.055,.38,.055,metal);}b(x,y+h+.29,z+d*.3,w*.65,.055,.05,metal);
 }
 function chimney(x,z,y){b(x,y+1.15,z,.82,2.3,.86,stone);for(const yy of [y+.22,y+1.95,y+2.25])b(x,yy,z,1.01,.14,1.03,trim);for(const xx of [-.22,.22])b(x+xx,y+2.43,z,.26,.33,.26,stone);}
 function wing(x,w,h,z,d){b(x,h/2+.95,z,w,h,d,stone);cornice(x,1.02,z,w,d);cornice(x,4.2,z,w,d);cornice(x,h+.9,z,w,d);mansard(x,h+1.25,z,w+.36,d+.36,2.65);
  const front=z+d/2+.025;for(const side of [-1,1]){const px=x+side*(w/2-.22);for(let i=0;i<13;i++)b(px,1.25+i*.58,front+.06,.39,.48,.16,trim);}
  const count=w>5?3:2;for(let i=0;i<count;i++){const xx=x+(i-(count-1)/2)*w/(count+.28);arch(xx,1.5,front,1.02,2.25,(i+Math.round(x))%3===0);arch(xx,4.75,front,1.02,2.15,(i+Math.round(x)+1)%3===0);}
  const dorm=x;const df=front-.60;b(dorm,h+1.9,df,.98,1.65,1.05,stone);arch(dorm,h+1.26,df+.54,.58,1.12,false);const a=b(dorm-.3,h+2.83,df,.76,.13,1.35,slate),c=b(dorm+.3,h+2.83,df,.76,.13,1.35,slate);a.rotation.z=.62;c.rotation.z=-.62;
 }
 b(0,-.27,0,100,.5,100,dirt);b(0,.025,15,7,.07,24,paving);
 wing(-5.5,5.5,6.7,-.40,7.7);wing(5.5,5.5,6.7,-.40,7.7);
 // Tall central entrance pavilion with a projecting portico and balcony.
 b(0,4.35,.45,5.6,6.8,8.7,stone);cornice(0,1.02,.45,5.8,8.9);cornice(0,7.75,.45,5.9,8.9);mansard(0,8.07,.45,5.95,8.95,3.05);
 const f=4.825;
 arch(0,1.3,f,1.55,2.85,false,true);for(const x of [-1.75,1.75])arch(x,1.55,f,1.00,2.15,true);
 arch(0,5.02,f,1.45,2.20,true);for(const x of [-1.75,1.75])arch(x,5.02,f,.93,1.8,false);
 b(0,4.68,5.62,5.65,.34,2.1,trim);b(0,4.91,6.65,5.5,.10,.13,trim);
 for(const x of [-2.45,-1.22,1.22,2.45]){mesh(new T.CylinderGeometry(.15,.20,3.23,12),trim,x,2.94,6.12);b(x,1.29,6.12,.43,.20,.43,trim);b(x,4.5,6.12,.43,.19,.43,trim);}
 for(let i=0;i<=20;i++){const x=-2.6+i*.26;mesh(new T.CylinderGeometry(.046,.075,.54,7),trim,x,5.19,6.62);}b(0,5.5,6.62,5.48,.10,.12,trim);for(const side of [-1,1]){for(let i=0;i<6;i++)b(side*2.69,5.18,5.0+i*.28,.065,.58,.065,metal);b(side*2.69,5.5,5.8,.12,.1,1.75,trim);}
 // Clock dormer and four ornate chimneys.
 b(0,9.49,3.30,2.05,2.08,1.65,stone);arch(0,8.78,4.15,1.30,1.68,false);const clock=mesh(new T.CircleGeometry(.50,40),glassLit,0,9.66,4.26);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const o=b(Math.sin(a)*.42,9.66+Math.cos(a)*.42,4.28,.035,.075,.025,metal);o.rotation.z=-a;}const minute=b(0,9.85,4.29,.035,.36,.025,metal);minute.rotation.z=.02;const hour=b(.10,9.70,4.30,.035,.24,.025,metal);hour.rotation.z=-1.15;
 for(const [x,z,y] of [[-7.4,-1,9.5],[-3.2,-1,9.9],[2.3,-1,10.4],[7.4,-1,9.4]])chimney(x,z,y);
 for(let j=0;j<9;j++){const h=.13*(j+1);b(0,h/2,9.5-j*.36,5.8,h,.39,trim);}b(0,1.12,6.5,5.8,.24,1.0,trim);
 for(const side of [-1,1]){rod(new T.Vector3(side*2.97,.65,9.75),new T.Vector3(side*2.97,1.84,6.52),.075,.075,trim);for(let j=0;j<5;j++)b(side*2.97,.43+j*.24,9.6-j*.72,.23,.86,.23,trim);}
 // Weathered fence, gate posts, bare branching trees, wet path and ground fog.
 for(const side of [-1,1]){for(let i=0;i<28;i++){const x=side*(4+i*.43);b(x,.72,12,.045,1.44,.045,metal);const tip=mesh(new T.ConeGeometry(.075,.19,4),metal,x,1.52,12);tip.rotation.y=Math.PI/4;}b(side*9.8,.45,12,12,.045,.06,metal);b(side*9.8,1.18,12,12,.045,.06,metal);b(side*3.55,.85,12,.56,1.7,.65,stone);b(side*3.55,1.75,12,.78,.17,.83,trim);}
 function branch(a,dir,len,r,depth){const end=a.clone().addScaledVector(dir,len);rod(a,end,r,r*.60,bark);if(depth<=0)return;for(let i=0;i<2;i++){const next=dir.clone().add(new T.Vector3((rand()-.5)*1.3,.25,(rand()-.5)*1.3)).normalize();branch(end,next,len*(.53+rand()*.16),r*.58,depth-1);}}
 for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*(10+rand()*10),z=3+rand()*19,h=4.7+rand()*3;const base=new T.Vector3(x,0,z);branch(base,new T.Vector3((rand()-.5)*.17,1,(rand()-.5)*.15).normalize(),h*.52,.23,3);for(let j=0;j<2;j++)branch(new T.Vector3(x,h*.34,z),new T.Vector3(side*(.5+rand()*.4),.8,(rand()-.5)).normalize(),h*.42,.13,2);}
 const puddle=new T.MeshStandardMaterial({color:0x293f4e,roughness:.16,metalness:.38,transparent:true,opacity:.76,depthWrite:false});
 for(let i=0;i<19;i++){const o=mesh(new T.CircleGeometry(1,22),puddle,(rand()-.5)*5.6,.069,10+rand()*18);o.rotation.x=-Math.PI/2;o.scale.set(.28+rand()*1.3,.17+rand()*.5,1);}
 // Textured moon and diffuse cloud banks, no remote assets required.
 const cn=document.createElement('canvas');cn.width=cn.height=256;const ctx=cn.getContext('2d');const g=ctx.createRadialGradient(128,128,15,128,128,126);g.addColorStop(0,'#e9f5ff');g.addColorStop(.44,'#c4e3fa');g.addColorStop(.46,'#b3d9f4');g.addColorStop(.47,'rgba(112,180,230,.30)');g.addColorStop(1,'rgba(52,111,168,0)');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);ctx.save();ctx.beginPath();ctx.arc(128,128,58,0,Math.PI*2);ctx.clip();for(let i=0;i<260;i++){ctx.fillStyle='rgba(57,101,140,'+(rand()*.15)+')';ctx.beginPath();ctx.arc(72+rand()*112,72+rand()*112,2+rand()*13,0,Math.PI*2);ctx.fill();}ctx.restore();const mt=new T.CanvasTexture(cn);mt.colorSpace=T.SRGBColorSpace;const moon=new T.Sprite(new T.SpriteMaterial({map:mt,transparent:true,depthWrite:false,fog:false}));moon.position.set(-1,18,-22);moon.scale.set(13,13,1);scene.add(moon);
 const fogCanvas=document.createElement('canvas');fogCanvas.width=256;fogCanvas.height=128;const fc=fogCanvas.getContext('2d');for(let i=0;i<18;i++){const x=40+rand()*176,y=30+rand()*68,r=18+rand()*45;const q=fc.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(137,167,185,.085)');q.addColorStop(1,'rgba(137,167,185,0)');fc.fillStyle=q;fc.fillRect(x-r,y-r,r*2,r*2);}const fogMap=new T.CanvasTexture(fogCanvas);
 const mist=[];for(let i=0;i<12;i++){const s=new T.Sprite(new T.SpriteMaterial({map:fogMap,transparent:true,opacity:.44,depthWrite:false}));s.position.set((rand()-.5)*25,.5+rand()*1.6,6+rand()*17);s.scale.set(6+rand()*5,1.8+rand(),1);scene.add(s);mist.push({s,x:s.position.x,p:rand()*6});}
 // Instance static opaque boxes to reduce draw calls.
 const groups=new Map(),dummy=new T.Object3D();for(const o of boxes){if(o.material.transparent)continue;const a=groups.get(o.material)||[];a.push(o);groups.set(o.material,a);}
 for(const [m,objects] of groups){if(objects.length<4)continue;const inst=new T.InstancedMesh(new T.BoxGeometry(1,1,1),m,objects.length);for(let i=0;i<objects.length;i++){const o=objects[i],p=o.geometry.parameters;dummy.position.copy(o.position);dummy.quaternion.copy(o.quaternion);dummy.scale.set(p.width,p.height,p.depth);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);scene.remove(o);o.geometry.dispose();}inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();scene.add(inst);}
 return {update(t){for(const {s,x,p} of mist)s.position.x=x+Math.sin(t*.35+p)*1.2;}};
}
