// Poly Haven file API uses capitalized Diffuse and Rough, unlike filename suffixes.
export function selectTextureRecord(files,channel,resolution){
 const aliases={color:['Diffuse','diff','diffuse','Color','col'],normal:['nor_gl','Normal','normal'],rough:['Rough','rough','Roughness','roughness']};
 const match=(aliases[channel]||[]).map(k=>files[k]).filter(Boolean);
 for(const group of match)for(const res of [...new Set([resolution,'1k','2k'])])for(const ext of ['jpg','png','webp']){const r=group[res]?.[ext];if(r?.url)return {url:r.url,ext,res};}
 return null;
}
