// Keep world lighting independent from the hidden spectator camera.
export const DARK_AMBIENT=.085;
export const DARK_ENVIRONMENT=.035;
export function viewExposure(hidden,roomView,cinematic,base){
 return cinematic?base:hidden&&roomView?base*2.6:base;
}
export function ghostFill(distance,visible,torchOn){
 return visible&&torchOn&&distance<9?Math.max(0,1-distance/10)*.7:0;
}
