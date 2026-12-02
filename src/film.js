import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
export class FilmRenderer {
 constructor(renderer){this.renderer=renderer;this.composer=null;this.scene=null;this.camera=null;}
 reset(){if(this.composer){for(const pass of this.composer.passes)pass.dispose?.();this.composer.dispose();}this.composer=null;this.scene=null;}
 draw(scene,camera,quality){if(quality!=='high'){this.renderer.render(scene,camera);return;}if(this.scene!==scene||this.camera!==camera||!this.composer){this.reset();this.scene=scene;this.camera=camera;this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(scene,camera));const ao=new SSAOPass(scene,camera,Math.max(1,Math.floor(innerWidth*.7)),Math.max(1,Math.floor(innerHeight*.7)),16);ao.kernelRadius=9;ao.minDistance=.002;ao.maxDistance=.15;this.composer.addPass(ao);this.composer.addPass(new OutputPass());}this.composer.render();}
 resize(){if(this.composer){this.composer.setPixelRatio(this.renderer.getPixelRatio());this.composer.setSize(innerWidth,innerHeight);}}
}
export function rainField(scene,count=650){const data=new Float32Array(count*6),positions=[];for(let i=0;i<count;i++){positions.push(new T.Vector3((Math.random()-.5)*45,Math.random()*14,(Math.random()-.5)*45));}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(data,3));const m=new T.LineBasicMaterial({color:0xa3bfd1,transparent:true,opacity:.35,depthWrite:false});const lines=new T.LineSegments(g,m);lines.frustumCulled=false;scene.add(lines);return{lines,update(dt){for(let i=0;i<count;i++){const p=positions[i];p.y-=dt*14;p.x+=dt*.8;if(p.y<0)p.y=14;if(p.x>22.5)p.x=-22.5;data.set([p.x,p.y,p.z,p.x-.045,p.y+.55,p.z],i*6);}g.attributes.position.needsUpdate=true;}};}
