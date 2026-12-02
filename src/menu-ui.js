const $=id=>document.getElementById(id);
export function showMenuTab(tab='play'){
 for(const p of document.querySelectorAll('[data-menu-panel]'))p.hidden=p.dataset.menuPanel!==tab;
 for(const b of document.querySelectorAll('[data-menu-tab]'))b.setAttribute('aria-pressed',String(b.dataset.menuTab===tab));
}
export function setMenuState(state,chapter=0){
 $('menu').dataset.state=state;$('menuPhase').textContent=state==='pause'?'GAME PAUSED':state==='error'?'RECOVERY':state==='result'?'CHAPTER RESULT':'MAIN MENU';
 $('pauseContext').hidden=true;if(state==='error')$('diagnostics').open=true;else $('diagnostics').open=false;const index=document.querySelector('.console-index');index.textContent=String(chapter+1).padStart(2,'0')+' / 07';showMenuTab('play');
}
export function assetStatusLabel(state){
 $('assetSummary').textContent=state==='ready'?'HD assets ready · details':state==='partial'?'Some HD assets missing · details':state==='loading'?'Loading HD assets…':'Fallback graphics · details';
 $('diagnostics').dataset.status=state;
}
for(const b of document.querySelectorAll('[data-menu-tab]'))b.addEventListener('click',()=>showMenuTab(b.dataset.menuTab));
