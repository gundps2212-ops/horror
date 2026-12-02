// Search begins on loss of a pursued player, not on a random timer.
export function searchRoom(state,dt,{hidden,lit,tracking,arrived,atExit}){
 if(!hidden){state.phase='idle';state.time=0;return 'normal';}
 if(lit){state.phase='idle';state.time=0;return 'exposed';}
 if(!state.phase||state.phase==='idle'){if(!tracking)return 'normal';state.phase='approach';}
 if(state.phase==='approach'){if(arrived){state.phase='inspect';state.time=5.5;}return 'approach';}
 if(state.phase==='inspect'){state.time=Math.max(0,state.time-dt);if(state.time===0){state.phase='leave';return 'leave';}return 'inspect';}
 if(state.phase==='leave'){if(atExit)state.phase='clear';return 'leave';}
 return 'clear';
}
