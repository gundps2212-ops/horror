// The direct renderer is the default on all graphics presets.
// Effects are opt-in and never active during a cutscene or while reflecting.
export function frameMode({quality,cinematic,experimental,reflecting,warmup}){
 return experimental&&!cinematic&&!reflecting&&warmup>=3&&['high','ultra'].includes(quality)?quality:'direct';
}
