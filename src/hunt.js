// Pure combat state, shared by every entity.
export const ATTACK_RANGE=1.5;
export const HIT_RANGE=1.85;
export function tickAttack(state,dt,{distance,canReach,hidden,protectedPlayer}){
 state.cooldown=Math.max(0,(state.cooldown||0)-dt);
 if(state.phase==='windup'){
  state.timer-=dt;
  if(state.timer<=0){state.phase='recover';state.timer=1.45;state.cooldown=2.2;return canReach&&!hidden&&!protectedPlayer&&distance<=HIT_RANGE?'hit':'miss';}
  return 'windup';
 }
 if(state.phase==='recover'){
  state.timer-=dt;
  if(state.timer<=0)state.phase='idle';
  return 'recover';
 }
 if(!hidden&&!protectedPlayer&&canReach&&distance<=ATTACK_RANGE&&state.cooldown<=0){state.phase='windup';state.timer=.48;return 'start';}
 return 'move';
}
export function pursuitSpeed(kind,difficulty,distance,sprinting){
 const base=[3.25,3.0,3.55,3.4,3.85,3.65][kind]||3.25;
 const speed=base*(.88+difficulty*.12)+(distance>8?.28:0);
 return Math.min(sprinting?4.45:4.1,speed);
}
