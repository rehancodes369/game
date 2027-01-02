const $=id=>document.getElementById(id);
const paint=$('paint'), swatches=[...document.querySelectorAll('[data-paint]')];
function updateSwatches(){for(const b of swatches)b.setAttribute('aria-pressed',String(b.dataset.paint.toLowerCase()===paint.value.toLowerCase()));}
for(const b of swatches)b.addEventListener('click',()=>{paint.value=b.dataset.paint;paint.dispatchEvent(new Event('input',{bubbles:true}));updateSwatches();});
paint.addEventListener('input',updateSwatches);paint.addEventListener('change',updateSwatches);
function status(message){$('status').hidden=false;$('status').textContent=message;}
window.addEventListener('error',e=>status('Game error: '+e.message));window.addEventListener('unhandledrejection',e=>status('Game error: '+String(e.reason)));
try{
 if(new URLSearchParams(location.search).get('mode')==='compat')throw new Error('Compatibility mode requested');
 await import('./game.mjs?v=101');
}catch(error){
 console.warn('3D startup unavailable:',error);
 status('3D unavailable. Starting compatibility mode…');
 try{status('3D startup failed: '+error.message);$('drive').disabled=true;$('drive').textContent='3D unavailable';}
 catch(fallbackError){status('Unable to start: '+fallbackError.message);}
}
