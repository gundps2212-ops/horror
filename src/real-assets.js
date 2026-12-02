import * as T from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
let environment=null;
export function applyEnvironment(scene,intensity=.22){if(environment){scene.environment=environment;scene.environmentIntensity=intensity;}}
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
const textures=new Map(),models=new Map(),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),tl=new T.TextureLoader();
export async function prepareAssets(report){
 const errors=[];let m;try{const r=await fetch('/real-assets/manifest.json',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('not downloaded');m=await r.json();}catch{return {textures:0,models:0,textureNames:[],modelNames:[],errors:['Local asset manifest missing'],hdr:false};}
 const tasks=[];if(m.environment)tasks.push((async()=>{try{environment=await new RGBELoader().loadAsync(m.environment);environment.mapping=T.EquirectangularReflectionMapping;}catch(e){console.warn('HDR',e);}})());
 for(const [key,paths] of Object.entries(m.textures||{}))tasks.push((async()=>{try{const [color,normal,rough]=await Promise.all([paths.color,paths.normal,paths.rough].map(p=>tl.loadAsync(p)));color.colorSpace=T.SRGBColorSpace;for(const t of [color,normal,rough]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}textures.set(key,{color,normal,rough});}catch(e){errors.push(key+': '+e.message);console.warn(key,e);}})());
 for(const [key,path] of Object.entries(m.models||{}))tasks.push((async()=>{try{const g=await loader.loadAsync(path);models.set(key,g);}catch(e){errors.push(key+': '+e.message);console.warn(key,e);}})());
 await Promise.allSettled(tasks);const out={textures:textures.size,models:models.size,textureNames:[...textures.keys()],modelNames:[...models.keys()],errors,hdr:!!environment};report?.(out);return out;
}
export function realSurface(kind){const t=textures.get(kind);if(!t)return null;return new T.MeshStandardMaterial({map:t.color.clone(),normalMap:t.normal.clone(),roughnessMap:t.rough.clone(),roughness:1,normalScale:new T.Vector2(.75,.75)});}
export function realModel(key,height){const g=models.get(key);if(!g)return null;const model=clone(g.scene);model.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of [].concat(o.material)){for(const k of ['map','normalMap','roughnessMap','metalnessMap','bumpMap','emissiveMap','aoMap'])if(m[k])m[k]=m[k].clone();}o.castShadow=true;o.receiveShadow=true;}});
 const bounds=new T.Box3().setFromObject(model),s=bounds.getSize(new T.Vector3());if(!Number.isFinite(s.y)||s.y<1e-6)return null;const center=bounds.getCenter(new T.Vector3()),wrap=new T.Group();model.position.sub(center);model.position.y+=s.y/2;wrap.add(model);wrap.scale.setScalar(height/s.y);const root=new T.Group();root.add(wrap);let mixer=null,actions={};if(g.animations.length){mixer=new T.AnimationMixer(model);for(const clip of g.animations){const k=clip.name.toLowerCase();if(k.includes('idle'))actions.idle=mixer.clipAction(clip);if(k.includes('walk'))actions.walk=mixer.clipAction(clip);if(k.includes('run'))actions.run=mixer.clipAction(clip);}if(!Object.keys(actions).length)actions.idle=mixer.clipAction(g.animations[0]);}return{root,mixer,actions,current:null};}
export function animateModel(m,dt,moving=false,fast=false){if(!m?.mixer)return;const a=(moving?(fast?m.actions.run:m.actions.walk):m.actions.idle)||m.actions.walk||m.actions.idle||m.actions.run;if(a&&m.current!==a){m.current?.fadeOut(.18);a.reset().fadeIn(.18).play();m.current=a;}m.mixer.update(dt);}
