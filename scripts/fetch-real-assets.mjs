import {selectTextureRecord} from './texture-map.mjs';
import {mkdir,writeFile,readFile,rename,stat} from 'node:fs/promises';
import {resolve,dirname,basename,sep} from 'node:path';
const root=resolve('public/real-assets');await mkdir(root,{recursive:true});
let manifest={textures:{},models:{},environment:null};try{const old=JSON.parse(await readFile(resolve(root,'manifest.json'),'utf8'));manifest={textures:old.textures||{},models:old.models||{},environment:old.environment||null};}catch{}
const resolution=process.argv.includes('--hd')?'2k':'1k';const texturesOnly=process.argv.includes('--textures-only');
const headers={'User-Agent':'Darkcore-Midnight-AssetInstaller/0.7 (https://github.com/gundps2212-ops/horror)'};
async function request(url){const r=await fetch(url,{headers,signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error('HTTP '+r.status+' '+url);return r;}
async function file(url,relative){const target=resolve(root,relative);if(!target.startsWith(root+sep))throw Error('Invalid path');try{if((await stat(target)).size>0)return;}catch{}await mkdir(dirname(target),{recursive:true});const r=await request(url);const b=Buffer.from(await r.arrayBuffer());if(b.length<32||r.headers.get('content-type')?.includes('text/html'))throw Error('Invalid asset '+url);await writeFile(target+'.tmp',b);await rename(target+'.tmp',target);}
async function attempt(name,fn){try{await fn();console.log('OK '+name);}catch(e){console.warn('SKIPPED '+name+': '+e.message);}}
async function files(id){return (await request('https://api.polyhaven.com/files/'+encodeURIComponent(id))).json();}
for(const [kind,id] of Object.entries({wood:'wood_floor_worn',plaster:'plastered_wall_04',tile:'worn_tile_floor',cloth:'dirty_carpet',brick:'worn_brick_wall',panel:'dark_paneled_wood'})){
 await attempt(kind,async()=>{const f=await files(id),out={};for(const name of ['color','normal','rough']){const rec=selectTextureRecord(f,name,resolution);if(!rec)throw Error('Map unavailable '+name+'; API keys: '+Object.keys(f).join(', '));const path='textures/'+rec.res+'/'+kind+'/'+name+'.'+rec.ext;await file(rec.url,path);out[name]='/real-assets/'+path;}manifest.textures[kind]=out;});
}
if(!texturesOnly){
for(const [name,id] of Object.entries({chair:'ArmChair_01',rocker:'Rockingchair_01',daybed:'vintage_day_bed',bookshelf:'wooden_bookshelf_worn',telephone:'vintage_telephone_wall_clock',cabinet:'vintage_cabinet_01',clock:'vintage_grandfather_clock_01',flashlight:'vintage_flashlight',powerbox:'power_box_01',gothicCabinet:'GothicCabinet_01',antiqueTable:'WoodenTable_01'})){
 await attempt(name,async()=>{const f=await files(id);const rec=f.gltf?.['1k']?.gltf;if(!rec?.url)throw Error('glTF unavailable');const folder='models/'+name+'/';const main=folder+basename(new URL(rec.url).pathname);await file(rec.url,main);for(const [path,dep] of Object.entries(rec.include||{})){if(dep.url)await file(dep.url,folder+path);}manifest.models[name]='/real-assets/'+main;});
}
await attempt('HDR lighting',async()=>{const f=await files('old_hall');const rec=f.hdri?.['1k']?.hdr;if(!rec?.url)throw Error('HDR unavailable');await file(rec.url,'environment/old_hall.hdr');manifest.environment='/real-assets/environment/old_hall.hdr';});
let catalog=null;await attempt('Ghost model catalog',async()=>{catalog=await (await request('https://models.codelove.in/catalog.json')).json();});
for(const [name,title,fallback] of [
 ['woman','Hooded Horror Woman','https://models.codelove.in/library/ghosts/hooded-horror-woman.glb'],
 ['bride','Blood-Stained Spirit','https://models.codelove.in/library/ghosts/blood-stained-spirit.glb'],
 ['crawler','Smiley Horror Monster','https://models.codelove.in/library/ghosts/smiley-horror-monster.glb'],
 ['shadow','The Human Deer','https://models.codelove.in/library/ghosts/human-deer.glb']
]){
 const match=(Array.isArray(catalog?.models)?catalog.models:[]).find(m=>String(m.name||m.title).toLowerCase()===title.toLowerCase());
 const url=match?.glb?new URL(match.glb,'https://models.codelove.in/').href:fallback;
 await attempt(name,async()=>{const path='models/'+name+'.glb';await file(url,path);const b=await readFile(resolve(root,path));if(b.toString('ascii',0,4)!=='glTF')throw Error('Not a GLB');manifest.models[name]='/real-assets/'+path;});
}
for(const [name,slug] of [['humanSleep','daniel-3d-person-lying-flat-820f78f4'],['humanSit','daniel-3d-person-sitting-up-in-bed-62bad5ed']]){
 await attempt(name,async()=>{const path='models/'+name+'.glb';await file('https://www.innerscene.com/api/library/'+slug+'/download',path);const b=await readFile(resolve(root,path));if(b.length<20||b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length){await import('node:fs/promises').then(fs=>fs.unlink(resolve(root,path)));throw Error('Invalid GLB download; retry installer');}manifest.models[name]='/real-assets/'+path;});
}
}
await writeFile(resolve(root,'manifest.json.tmp'),JSON.stringify(manifest,null,2));await rename(resolve(root,'manifest.json.tmp'),resolve(root,'manifest.json'));
console.log('Downloaded material sets: '+Object.keys(manifest.textures).length+', models: '+Object.keys(manifest.models).length);
if(!manifest.textures.wood||!manifest.textures.plaster||(!texturesOnly&&!manifest.models.woman)){console.warn('Some required assets failed. Check internet and retry npm run assets. The game falls back to procedural art.');process.exitCode=1;}
