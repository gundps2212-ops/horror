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

// A completed room search is not a new detection. During the follow-up patrol,
// quiet players are noticed only within a forward-facing cone, not behind walls.
export function patrolDetection({concealed,visible,distance,facing,noise,lit,quiet=0}){
 if(concealed)return false;
 if(noise>=4&&distance<9)return true;
 if(!visible)return false;
 if(lit&&distance<8)return true;
 if(quiet>0)return false;
 return facing>.57&&distance<8;
}
export function nextSearchRoom(rooms,visited,origin){
 return rooms.filter(r=>r.id!==origin&&!visited.includes(r.id)&&Number.isFinite(r.cost))
 .sort((a,b)=>a.cost-b.cost)[0]||null;
}
export function patrolStage(state,dt,arrived){
 if(state.phase==='retreat'||state.phase==='travel'){
  if(!arrived)return 'walk';
  if(state.phase==='retreat')return 'next';
  state.phase='inspect';state.time=4.5;return 'inspect';
 }
 if(state.phase==='inspect'){state.time=Math.max(0,state.time-dt);return state.time>0?'inspect':'next';}
 return 'done';
}
