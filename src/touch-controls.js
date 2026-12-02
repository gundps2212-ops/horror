import {joystick} from './mobile-input.js';
export function bindTouchControls({stick,knob,look,run,active,move,turn,sprint,radius=()=>52,sensitivity=()=>.0045}){
 const bindings=[];
 function track(el,{start,change,end}){
  let pointer=null,x=0,y=0;
  const reset=()=>{if(pointer!==null){const id=pointer;pointer=null;try{if(el.hasPointerCapture(id))el.releasePointerCapture(id);}catch{}end();}};
  el.addEventListener('pointerdown',e=>{if(pointer!==null||!active()||e.button!==0)return;e.preventDefault();pointer=e.pointerId;x=e.clientX;y=e.clientY;try{el.setPointerCapture(pointer);}catch{}start?.();});
  el.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;if(!active()){reset();return;}e.preventDefault();const dx=e.clientX-x,dy=e.clientY-y;change?.(dx,dy);if(el===look){x=e.clientX;y=e.clientY;}});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(e.pointerId===pointer)reset();});
  bindings.push(reset);
 }
 track(stick,{change(dx,dy){const v=joystick(dx,dy,radius());knob.style.transform='translate('+v.knobX+'px,'+v.knobY+'px)';move(v.x,v.y);},end(){knob.style.transform='translate(0px,0px)';move(0,0);}});
 track(look,{change(dx,dy){turn(dx*sensitivity(),dy*sensitivity());},end(){}});
 track(run,{start(){sprint(true);run.setAttribute('aria-pressed','true');},end(){sprint(false);run.setAttribute('aria-pressed','false');}});
 return {reset(){for(const reset of bindings)reset();move(0,0);sprint(false);}};
}
