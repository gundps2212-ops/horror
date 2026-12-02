import * as T from 'three';
// Low-cost, original environmental detail; no extra shadow lights or postprocessing.
export function addInteriorDetails(scene,C,rise,rooms,valid,wood,cloth,panel,quality){
 const brass=new T.MeshStandardMaterial({color:0x806747,metalness:.62,roughness:.55});
 const frame=new T.MeshStandardMaterial({color:0x382c25,roughness:.82});
 const nightGlass=new T.MeshStandardMaterial({color:0x263a4b,emissive:0x304f69,emissiveIntensity:.30,roughness:.36});
 function add(geo,mat,x,y,z,ry=0){const o=new T.Mesh(geo,mat);o.position.set(x,rise(x)+y,z);o.rotation.y=ry;o.receiveShadow=true;scene.add(o);return o;}
 function box(x,y,z,w,h,d,m){return add(new T.BoxGeometry(w,h,d),m,x,y,z);}
 // Wainscoting follows room boundaries, with the original doors left unobstructed.
 for(const [,x0,x1,z0,z1] of rooms){
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){if(valid(x+a,z+b))continue;
    const X=x*C+a*1.685,Z=z*C+b*1.685;
    const o=box(X,.55,Z,a?.032:C-.025,.77,b?.032:C-.025,panel);o.castShadow=false;
   }
  }
 }
 // Recessed-looking arched windows and pleated curtains on the exterior-facing wall.
 const shape=new T.Shape();shape.moveTo(-.72,0);shape.lineTo(.72,0);shape.lineTo(.72,1.12);shape.absarc(0,1.12,.72,0,Math.PI,false);shape.closePath();
 for(const [x,z,sign] of [[1,3,-1],[1,7,-1],[1,11,-1],[11,3,1],[11,7,1],[11,11,1]]){
  const X=x*C+sign*1.66,Z=z*C,rot=-sign*Math.PI/2;
  const o=add(new T.ShapeGeometry(shape,16),nightGlass,X,1.04,Z,rot);o.material.side=T.DoubleSide;
  box(X-sign*.035,1.75,Z,.08,1.48,.065,frame);box(X-sign*.035,1.66,Z,.08,.07,1.42,frame);
  box(X-sign*.12,1.01,Z,.30,.10,1.74,wood);box(X-sign*.15,2.94,Z,.14,.075,2.3,brass);
  for(const side of [-1,1]){
   const g=new T.PlaneGeometry(.66,1.94,12,14),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i);p.setZ(i,.065*Math.sin(u*39)+.045*Math.sin(v*2+u*12));p.setX(i,u*(1+.12*(.97-v)));}
   g.computeVertexNormals();const curtain=cloth.clone();curtain.side=T.DoubleSide;add(g,curtain,X-sign*.18,1.92,Z+side*.90,rot);
  }
 }
 // Decorative antique wall lamps with warm self-illuminated glass, not new light sources.
 const amber=new T.MeshStandardMaterial({color:0xb09568,emissive:0xd19850,emissiveIntensity:.38,roughness:.52});
 for(const [x,z,sign] of [[5,2,-1],[5,6,-1],[5,9,-1],[8,2,1],[8,6,1],[8,9,1]]){
  if(valid(x+sign,z))continue;const X=x*C+sign*1.55,Z=z*C;
  box(X,2.12,Z,.12,.31,.19,brass);box(X-sign*.19,2.06,Z,.38,.06,.06,brass);
  add(new T.CylinderGeometry(.15,.105,.26,12),amber,X-sign*.32,2.22,Z);
  add(new T.ConeGeometry(.19,.13,12),brass,X-sign*.32,2.415,Z);
 }
}
// Photographic-style nonuniform flashlight falloff, applied only with existing shadow renderer.
export function flashlightProfile(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),img=g.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){const r=Math.hypot(x-63.5,y-63.5)/63.5;const edge=Math.max(0,Math.min(1,(1-r)/.18));const value=Math.round(255*edge*(.60+.40*Math.exp(-r*r*4))*(.985+.015*Math.cos(r*32)));const i=(y*128+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=value;img.data[i+3]=255;}
 g.putImageData(img,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;return t;
}
