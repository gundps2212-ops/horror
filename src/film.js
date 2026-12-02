import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
export class FilmRenderer {
 constructor(renderer){this.renderer=renderer;this.composer=null;this.scene=null;this.camera=null;this.quality=null;this.failed=false;}
 reset(){if(this.composer){for(const pass of this.composer.passes)pass.dispose?.();this.composer.dispose();}this.composer=null;this.scene=null;this.quality=null;}
 draw(scene,camera,quality){if(!['high','ultra'].includes(quality)||this.failed){this.renderer.render(scene,camera);return;}try{if(this.scene!==scene||this.camera!==camera||this.quality!==quality||!this.composer){this.reset();this.scene=scene;this.camera=camera;this.quality=quality;this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(scene,camera));const ao=new SSAOPass(scene,camera,innerWidth,innerHeight,quality==='ultra'?32:16);ao.kernelRadius=quality==='ultra'?12:7;ao.minDistance=.003;ao.maxDistance=.13;this.composer.addPass(ao);if(quality==='ultra')this.composer.addPass(new UnrealBloomPass(new T.Vector2(innerWidth,innerHeight),.18,.35,1.1));this.composer.addPass(new OutputPass());}this.composer.render();}catch(e){console.warn('Advanced rendering disabled',e);this.reset();this.failed=true;this.renderer.setRenderTarget(null);this.renderer.render(scene,camera);}}
 resize(){if(this.composer){this.composer.setPixelRatio(this.renderer.getPixelRatio());this.composer.setSize(innerWidth,innerHeight);}}
}
export function rainField(scene,count=650){const data=new Float32Array(count*6),positions=[];for(let i=0;i<count;i++){positions.push(new T.Vector3((Math.random()-.5)*45,Math.random()*14,(Math.random()-.5)*45));}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(data,3));const m=new T.LineBasicMaterial({color:0xa3bfd1,transparent:true,opacity:.35,depthWrite:false});const lines=new T.LineSegments(g,m);lines.frustumCulled=false;scene.add(lines);return{lines,update(dt){for(let i=0;i<count;i++){const p=positions[i];p.y-=dt*14;p.x+=dt*.8;if(p.y<0)p.y=14;if(p.x>22.5)p.x=-22.5;data.set([p.x,p.y,p.z,p.x-.045,p.y+.55,p.z],i*6);}g.attributes.position.needsUpdate=true;}};}
