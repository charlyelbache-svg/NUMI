import { createNumi } from './core/numi.js';
import { attachTouchInteractions } from './interactions/touch.js';
import { attachPhoneSensors } from './interactions/sensors.js';
import { startIdleBehaviors } from './behaviors/idle.js';

async function loadCharacter() {
  const mount = document.querySelector('#characterWrap');
  const image = document.createElement('img');
  image.id = 'numi';
  image.className = 'character';
  image.alt = 'Numi, una pequeña criatura verde menta con ojos grandes y brillantes';
  image.draggable = false;
  image.decoding = 'async';
  image.src = new URL('../assets/numi-character.png', import.meta.url).href;
  await image.decode();
  mount.replaceChildren(image);
}

async function boot() {
  try {
    await loadCharacter();
    const numi = createNumi();
    attachTouchInteractions(numi);
    attachPhoneSensors(numi);
    startIdleBehaviors(numi);

    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((error) => {
          console.warn('[NUMI] No se pudo registrar el modo sin conexión:', error);
        });
      });
    }

    document.documentElement.dataset.numiReady = 'true';
  } catch (error) {
    console.error('[NUMI] Error al iniciar:', error);
    const status = document.querySelector('#statusText');
    if (status) status.textContent = 'No pude aparecer. Comprueba que se haya subido assets/numi-character.png.';
  }
}

boot();
