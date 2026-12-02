// Pure combat state, shared by every entity.
export const ATTACK_RANGE=1.5;
export const HIT_RANGE=1.85;
export const WINDUP=.78;
export const RECOVERY=1.75;
export function tickAttack(state,dt,{distance,canReach,hidden,protectedPlayer}){
 state.cooldown=Math.max(0,(state.cooldown||0)-dt);
 if(state.phase==='windup'){
  state.timer-=dt;
  if(state.timer<=0){state.phase='recover';state.timer=RECOVERY;state.cooldown=2.2;return canReach&&!hidden&&!protectedPlayer&&distance<=HIT_RANGE?'hit':'miss';}
  return 'windup';
 }
 if(state.phase==='recover'){
  state.timer-=dt;
  if(state.timer<=0)state.phase='idle';
  return 'recover';
 }
 if(!hidden&&!protectedPlayer&&canReach&&distance<=ATTACK_RANGE&&state.cooldown<=0){state.phase='windup';state.timer=WINDUP;return 'start';}
 return 'move';
}
export function pursuitSpeed(kind,difficulty,distance,sprinting){
 const base=[1.85,1.60,2.05,1.90,2.12,2.0][kind]||1.85;
 return Math.min(2.45,base+Math.max(0,difficulty-.78)*.22+(distance>9?.10:0));
}
export function isConcealed(hidden,torchOn,hasLight,battery){return hidden&&!(torchOn&&hasLight&&battery>0);}
export function torchLabel(owned,on,battery){return !owned?'Torch: find it':battery<=0?'Torch: empty':on?'Torch ON':'Torch OFF';}
