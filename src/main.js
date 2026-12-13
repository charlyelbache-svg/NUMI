import {createNumi} from './core/numi.js';
import {attachTouchInteractions} from './interactions/touch.js';
import {attachPhoneSensors} from './interactions/sensors.js';
import {startIdleBehaviors} from './behaviors/idle.js';

async function loadCharacter(){
  const mount=document.querySelector('#characterWrap');
  const response=await fetch(new URL('../assets/numi.svg',import.meta.url));
  if(!response.ok)throw new Error(`No se pudo cargar assets/numi.svg (${response.status})`);
  mount.innerHTML=await response.text();
}
async function boot(){
  try{
    await loadCharacter();
    const numi=createNumi();
    document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>numi.perform(button.dataset.action)));
    attachTouchInteractions(numi);
    attachPhoneSensors(numi);
    startIdleBehaviors(numi);
    if('serviceWorker' in navigator&&location.protocol!=='file:'){
      window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
    }
    document.documentElement.dataset.numiReady='true';
  }catch(error){
    console.error('[NUMI] Error al iniciar:',error);
    const status=document.querySelector('#statusText');
    if(status)status.textContent='No pude cargar a Numi. Comprueba que has subido todos los archivos y carpetas.';
  }
}
boot();
