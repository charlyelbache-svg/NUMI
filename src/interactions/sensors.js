export function attachPhoneSensors(numi) {
  const sensorButton = document.querySelector('#sensorButton');
  const sensorStatus = document.querySelector('#sensorStatus');
  const sensorIndicator = document.querySelector('#sensorIndicator');

  let lastMotion = null;
  let lastShakeAt = 0;
  let enabled = false;

  const available = () => ('DeviceMotionEvent' in window) || ('DeviceOrientationEvent' in window);

  function updateControl() {
    sensorButton.classList.toggle('is-active', enabled);
    sensorIndicator.classList.toggle('active', enabled);
    sensorButton.setAttribute('aria-pressed', String(enabled));
    const label = enabled ? 'Desactivar sensores de movimiento' : 'Activar sensores de movimiento';
    sensorButton.setAttribute('aria-label', label);
    sensorButton.title = label;
    sensorStatus.textContent = enabled ? 'Sensores activados' : 'Sensores desactivados';
  }

  function onMotion(event) {
    const raw = event.acceleration || event.accelerationIncludingGravity;
    if (!raw) return;
    const current = { x: raw.x || 0, y: raw.y || 0, z: raw.z || 0 };
    if (lastMotion) {
      const dx = current.x - lastMotion.x;
      const dy = current.y - lastMotion.y;
      const dz = current.z - lastMotion.z;
      const delta = Math.hypot(dx, dy, dz);
      const now = Date.now();
      if (delta > 17 && now - lastShakeAt > 1700) {
        lastShakeAt = now;
        numi.sensorShake(true);
      } else if (delta > 8 && now - lastShakeAt > 2300) {
        lastShakeAt = now;
        numi.sensorShake(false);
      }
    }
    lastMotion = current;
  }

  function onOrientation(event) {
    if (event.beta == null || event.gamma == null) return;
    const gamma = Math.max(-35, Math.min(35, event.gamma));
    const tilt = Math.max(-10, Math.min(10, gamma * 0.22));
    numi.setBalanceTilt(-tilt);
    if ((Math.abs(event.beta) > 30 || Math.abs(event.gamma) > 30) && Date.now() - lastShakeAt > 1800) {
      lastShakeAt = Date.now();
      numi.setEmotion('surprised');
      numi.setStatus('¡Buscando el equilibrio!', '↔');
    }
  }

  function disable() {
    window.removeEventListener('devicemotion', onMotion, true);
    window.removeEventListener('deviceorientation', onOrientation, true);
    enabled = false;
    lastMotion = null;
    numi.setBalanceTilt(0);
    updateControl();
    numi.setStatus('Sensores desactivados. Puedes activarlos cuando quieras.', '♡');
  }

  async function enable() {
    if (!available()) {
      sensorStatus.textContent = 'Este dispositivo no ofrece sensores de movimiento en esta vista.';
      numi.setStatus('No encuentro sensores de movimiento en este dispositivo.', 'ℹ');
      return;
    }

    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const motionPermission = await DeviceMotionEvent.requestPermission();
        if (motionPermission !== 'granted') throw new Error('Permiso de movimiento no concedido.');
      }
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const orientationPermission = await DeviceOrientationEvent.requestPermission();
        if (orientationPermission !== 'granted') throw new Error('Permiso de orientación no concedido.');
      }

      if (enabled) return;
      enabled = true;
      lastMotion = null;
      window.addEventListener('devicemotion', onMotion, true);
      window.addEventListener('deviceorientation', onOrientation, true);
      updateControl();
      numi.setStatus('¡Ahora noto cómo mueves el teléfono!', '↔');
    } catch (error) {
      sensorStatus.textContent = error.message || 'No se pudieron activar los sensores.';
      numi.setStatus('No pude acceder a los sensores. Revisa los permisos.', 'ℹ');
    }
  }

  sensorButton.addEventListener('click', () => {
    if (enabled) disable();
    else enable();
  });
  updateControl();
}
