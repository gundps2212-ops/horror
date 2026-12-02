import {mkdir,writeFile,readFile,rename,stat} from 'node:fs/promises';
import {resolve,dirname,basename,sep} from 'node:path';
const root=resolve('public/real-assets');await mkdir(root,{recursive:true});
const manifest={textures:{},models:{},environment:null};
const headers={'User-Agent':'Darkcore-Midnight-AssetInstaller/0.7 (https://github.com/gundps2212-ops/horror)'};
async function request(url){const r=await fetch(url,{headers,signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return r;}
async function file(url,relative){const target=resolve(root,relative);if(!target.startsWith(root+sep))throw Error('Invalid path');try{if((await stat(target)).size>0)return;}catch{}await mkdir(dirname(target),{recursive:true});const r=await request(url);const b=Buffer.from(await r.arrayBuffer());if(b.length<32||r.headers.get('content-type')?.includes('text/html'))throw Error('Invalid asset '+url);await writeFile(target+'.tmp',b);await rename(target+'.tmp',target);}
async function attempt(name,fn){try{await fn();console.log('OK '+name);}catch(e){console.warn('SKIPPED '+name+': '+e.message);}}
async function files(id){return (await request('https://api.polyhaven.com/files/'+encodeURIComponent(id))).json();}
for(const [kind,id] of Object.entries({wood:'wood_floor_worn',plaster:'plastered_wall_04',tile:'worn_tile_floor',cloth:'dirty_carpet',brick:'worn_brick_wall'})){
 await attempt(kind,async()=>{const f=await files(id),out={};for(const [name,key] of Object.entries({color:'diff',normal:'nor_gl',rough:'rough'})){const x=f[key]?.['1k'];const rec=x?.jpg||x?.png;if(!rec?.url)throw Error('Map unavailable '+key);const ext=rec.url.split('.').pop().split('?')[0];const path='textures/'+kind+'/'+name+'.'+ext;await file(rec.url,path);out[name]='/real-assets/'+path;}manifest.textures[kind]=out;});
}
for(const [name,id] of Object.entries({chair:'ArmChair_01',rocker:'Rockingchair_01',daybed:'vintage_day_bed',cabinet:'vintage_cabinet_01',clock:'vintage_grandfather_clock_01',flashlight:'vintage_flashlight',powerbox:'power_box_01'})){
 await attempt(name,async()=>{const f=await files(id);const rec=f.gltf?.['1k']?.gltf;if(!rec?.url)throw Error('glTF unavailable');const folder='models/'+name+'/';const main=folder+basename(new URL(rec.url).pathname);await file(rec.url,main);for(const [path,dep] of Object.entries(rec.include||{})){if(dep.url)await file(dep.url,folder+path);}manifest.models[name]='/real-assets/'+main;});
}
await attempt('HDR lighting',async()=>{const f=await files('old_hall');const rec=f.hdri?.['1k']?.hdr;if(!rec?.url)throw Error('HDR unavailable');await file(rec.url,'environment/old_hall.hdr');manifest.environment='/real-assets/environment/old_hall.hdr';});
for(const [name,url] of Object.entries({woman:'https://models.codelove.in/library/ghosts/hooded-horror-woman.glb',bride:'https://models.codelove.in/library/ghosts/blood-stained-spirit.glb'})){
 await attempt(name,async()=>{const path='models/'+name+'.glb';await file(url,path);const b=await readFile(resolve(root,path));if(b.toString('ascii',0,4)!=='glTF')throw Error('Not a GLB');manifest.models[name]='/real-assets/'+path;});
}
await writeFile(resolve(root,'manifest.json'),JSON.stringify(manifest,null,2));
console.log('Downloaded material sets: '+Object.keys(manifest.textures).length+', models: '+Object.keys(manifest.models).length);
if(!Object.keys(manifest.textures).length||!manifest.models.woman){console.warn('Some required assets failed. Check internet and retry npm run assets. The game falls back to procedural art.');process.exitCode=1;}
