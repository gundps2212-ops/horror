export function settings(level,mode='auto'){
 const i=Math.max(0,Math.min(6,Math.floor(Number(level)||0))),base=[.78,.9,1,1.1,1.22,1.34,1.48];
 const m=({easy:[.78,1,.8],normal:[1,0,1],hard:[1.15,-1,1.25],nightmare:[1.3,-1,1.5]})[mode]||[1,0,1];
 return {difficulty:base[i]*m[0],lives:Math.max(1,(i<2?3:i<6?2:1)+m[1]),survival:Math.ceil((12+i*4)*m[2]),label:mode==='auto'?(i<2?'Easy':i<4?'Normal':i<6?'Hard':'Nightmare'):mode};
}
export function unlockedChapter(saved,completed){return Math.max(0,Math.min(6,Math.floor(Math.max(Number(saved)||0,Number(completed)||0))));}
export function nextEvent(random,last){const options=['knock','whisper','door','object','footstep'].filter(t=>t!==last);return options[Math.min(options.length-1,Math.floor(Math.max(0,random)*options.length))];}
export function canParanormal({hidden,grace,threat,flashReady}){return !hidden&&grace<=0&&threat<.55&&flashReady;}
export function rewardOnce(store,id){return store.includes(id)?store:[...store,id];}
export const clues=[
 ['Archive cipher','The diary reads: night, moon, dawn. Which comes between night and dawn?',['Sun','Moon','Candle'],1],
 ['Ward record','Ward 13: the patient was in the final bed, marked C. Choose the bed.',['A','B','C'],2],
 ['Keeper log','The guard wrote: open only the middle cell.',['First','Middle','Last'],1],
 ['Bride letter','The letter asks for a token worn on the ankle.',['Anklet','Crown','Ring'],0],
 ['Lab terminal','The containment note says to disconnect the red circuit.',['Blue','Green','Red'],2],
 ['Forest marker','The traveller wrote: follow the northern marker.',['North','East','South'],0],
 ['Ritual seal','The six spirits require the final key to open the seal.',['Diary','Final key','Lantern'],1]
];