import * as T from 'three';

let environment=null;
export function applyEnvironment(scene,intensity=.22){if(environment){scene.environment=environment;scene.environmentIntensity=intensity;}}



const textures=new Map(),models=new Map(),tl=new T.TextureLoader();let cloneModel=null;
export async function prepareAssets(report){
 const errors=[];let m;try{const r=await fetch('/real-assets/manifest.json',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('not downloaded');m=await r.json();}catch{return {textures:0,models:0,textureNames:[],modelNames:[],errors:['Local asset manifest missing'],hdr:false};}
 const tasks=[];if(m.environment)tasks.push((async()=>{try{const {RGBELoader}=await import('three/addons/loaders/RGBELoader.js');environment=await new RGBELoader().loadAsync(m.environment);environment.mapping=T.EquirectangularReflectionMapping;}catch(e){console.warn('HDR',e);}})());
 for(const [key,paths] of Object.entries(m.textures||{}))tasks.push((async()=>{try{const [color,normal,rough]=await Promise.all([paths.color,paths.normal,paths.rough].map(p=>tl.loadAsync(p)));color.colorSpace=T.SRGBColorSpace;for(const t of [color,normal,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}textures.set(key,{color,normal,rough});}catch(e){errors.push(key+': '+e.message);console.warn(key,e);}})());
 if(Object.keys(m.models||{}).length)tasks.push((async()=>{try{const [{GLTFLoader},utils]=await Promise.all([import('three/addons/loaders/GLTFLoader.js'),import('three/addons/utils/SkeletonUtils.js')]);cloneModel=utils.clone;const loader=new GLTFLoader();try{const {MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');loader.setMeshoptDecoder(MeshoptDecoder);}catch(e){errors.push('Meshopt decoder: '+e.message);}await Promise.allSettled(Object.entries(m.models).map(async([key,path])=>{try{const g=await loader.loadAsync(path);models.set(key,g);}catch(e){errors.push(key+': '+e.message);}}));}catch(e){errors.push('Model loader: '+e.message);}})());
 await Promise.allSettled(tasks);const out={textures:textures.size,models:models.size,textureNames:[...textures.keys()],modelNames:[...models.keys()],errors,hdr:!!environment};report?.(out);return out;
}
export function realSurface(kind){const t=textures.get(kind);if(!t)return null;return new T.MeshStandardMaterial({map:t.color.clone(),normalMap:t.normal.clone(),roughnessMap:t.rough.clone(),roughness:1,normalScale:new T.Vector2(.75,.75)});}
export function realModel(key,height){
 const g=models.get(key);if(!g)return null;
 try{
 const model=cloneModel?cloneModel(g.scene):g.scene.clone(true);let count=0;
 model.traverse(o=>{if(!o.isMesh)return;count++;o.visible=true;o.frustumCulled=false;o.geometry=o.geometry.clone();o.geometry.computeBoundingBox();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of [].concat(o.material)){for(const k of ['map','normalMap','roughnessMap','metalnessMap','bumpMap','emissiveMap','aoMap'])if(m[k])m[k]=m[k].clone();if(m.opacity<.05&&!m.alphaMap){m.opacity=1;m.transparent=false;}if(['woman','bride','crawler','shadow'].includes(key)){m.side=T.DoubleSide;if(m.isMeshStandardMaterial){m.emissive.setHex(0x171717);m.emissiveIntensity=.13;m.roughness=Math.max(.68,m.roughness);m.metalness=Math.min(.08,m.metalness);}}}o.castShadow=true;o.receiveShadow=true;});
 if(!count)return null;
 // Normalize around the actual world-space rest-pose mesh bounds. Use a parent offset,
 // not model.position, so imported animation tracks cannot undo the grounding.
 model.updateMatrixWorld(true);
 const bounds=new T.Box3();model.traverse(o=>{if(o.isMesh){if(o.isSkinnedMesh){o.skeleton?.update();o.computeBoundingBox();}const b=(o.isSkinnedMesh?o.boundingBox:o.geometry.boundingBox);if(b&&!b.isEmpty())bounds.union(b.clone().applyMatrix4(o.matrixWorld));}});
 const s=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
 if(![s.x,s.y,s.z,center.x,center.y,center.z].every(Number.isFinite)||s.y<.00001||s.y/Math.max(s.x,s.z,.00001)<.05)return null;
 const offset=new T.Group();offset.position.set(-center.x,-bounds.min.y,-center.z);offset.add(model);
 const wrap=new T.Group();wrap.add(offset);wrap.scale.setScalar(height/s.y);
 const root=new T.Group();root.add(wrap);let mixer=null,actions={};if(g.animations.length){mixer=new T.AnimationMixer(model);for(const clip of g.animations){const k=clip.name.toLowerCase();if(k.includes('idle'))actions.idle=mixer.clipAction(clip);if(k.includes('walk'))actions.walk=mixer.clipAction(clip);if(k.includes('run'))actions.run=mixer.clipAction(clip);if(/attack|strike|lunge/.test(k)){actions.attack=mixer.clipAction(clip);actions.attack.setLoop(T.LoopOnce,1);actions.attack.clampWhenFinished=true;}}}
 return{root,mixer,actions,current:null,key};
 }catch(e){console.warn('Model fallback',key,e);return null;}
}
export function animateModel(m,dt,moving=false,fast=false,attacking=false){if(!m?.mixer)return;const a=(attacking&&m.actions.attack)|| (moving?(fast?(m.actions.run||m.actions.walk):m.actions.walk):m.actions.idle)||m.actions.idle||m.actions.walk;if(a&&m.current!==a){m.current?.fadeOut(.18);a.reset().fadeIn(.18).play();m.current=a;}if(a&&a===m.actions.walk)a.setEffectiveTimeScale(moving?.82:.4);m.mixer.update(dt);}
