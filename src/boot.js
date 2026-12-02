import {setMenuState} from './menu-ui.js';
const status=document.getElementById('bootStatus'),start=document.getElementById('start'),cont=document.getElementById('continue');
function report(error){setMenuState('error');status.textContent='Startup error: '+(error?.message||String(error));status.classList.add('failed');console.error(error);document.getElementById('safeMode').hidden=false;}
window.addEventListener('error',e=>report(e.error||e.message));window.addEventListener('unhandledrejection',e=>report(e.reason));
document.getElementById('safeMode').onclick=()=>{localStorage.setItem('midnightQuality','low');sessionStorage.setItem('midnightSafe','1');location.reload();};
start.disabled=cont.disabled=true;status.textContent='Starting 3D engine…';
import('./main.js').then(()=>{if(!status.classList.contains('failed'))status.textContent='Engine ready · V2.3.0';}).catch(report);