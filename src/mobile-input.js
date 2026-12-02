// Shared pure input math, independent of DOM and Three.js.
export function joystick(dx,dy,radius=52,dead=.12){
 const distance=Math.hypot(dx,dy),r=Math.max(1,radius),ratio=Math.min(1,distance/r);
 if(!distance||ratio<=dead)return {x:0,y:0,knobX:0,knobY:0};
 const mag=(ratio-dead)/(1-dead);
 return {x:dx/distance*mag,y:-dy/distance*mag,knobX:dx/distance*ratio*r,knobY:dy/distance*ratio*r};
}
export function sprintAllowed({hidden,crouched,stamina,requested,magnitude}){return !hidden&&!crouched&&stamina>1&&requested&&magnitude>.12;}
export function renderRatio(width,height,dpr,quality,mobile){
 const max=mobile?({low: .85,medium:1,high:1.1,ultra:1.15}[quality]||.85):({low:1,medium:1.15,high:1.3,ultra:1.5}[quality]||1);
 const budget=mobile?({low:650000,medium:900000,high:1200000,ultra:1500000}[quality]||650000):quality==='ultra'?3500000:2400000;
 return Math.min(dpr||1,max,Math.sqrt(budget/Math.max(1,width*height)));
}
export function playerFov(width,height,mobile){return mobile&&height>width?82:70;}
