export function attachTouchInteractions(numi) {
  const { character, stage, wrap } = numi.elements;
  let drag = null;
  let lastBodyTap = 0;
  let gazeTimer = null;

  function zoneFromPoint(event) {
    const rect = character.getBoundingClientRect();
    const relativeY = (event.clientY - rect.top) / Math.max(rect.height, 1);
    // La cabeza ocupa aproximadamente los dos tercios superiores del diseño.
    return relativeY < 0.67 ? 'head' : 'body';
  }

  function clearGaze() {
    clearTimeout(gazeTimer);
    wrap.style.setProperty('--gaze-tilt', '0deg');
    wrap.style.setProperty('--gaze-shift', '0px');
  }

  character.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    const zone = zoneFromPoint(event);
    drag = { x: event.clientX, y: event.clientY, zone, moved: false };
    try { character.setPointerCapture(event.pointerId); } catch { /* Algunos WebViews no admiten captura. */ }
  });

  character.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 10) drag.moved = true;
    if (!drag.moved) return;

    if (drag.zone === 'head' && !numi.state.lying && !numi.state.dead) {
      const tilt = Math.max(-5, Math.min(5, dx * 0.07));
      const shift = Math.max(-8, Math.min(8, dx * 0.12));
      wrap.style.setProperty('--gaze-tilt', `${tilt}deg`);
      wrap.style.setProperty('--gaze-shift', `${shift}px`);
    } else if (numi.state.lying || numi.state.dead) {
      wrap.style.translate = `${Math.max(-55, Math.min(55, dx * 0.35))}px ${Math.min(0, dy * 0.22)}px`;
    }
  });

  function finish(event) {
    if (!drag) return;
    const current = drag;
    drag = null;
    clearGaze();
    wrap.style.translate = '';

    if (current.moved) {
      if (numi.state.lying || numi.state.dead) {
        numi.lift();
      } else if (current.zone === 'head') {
        numi.pet();
      } else if (Math.abs(event.clientX - current.x) > 48 || Math.abs(event.clientY - current.y) > 48) {
        numi.push();
      }
      return;
    }

    if (current.zone === 'head') {
      numi.pet();
    } else {
      const now = Date.now();
      if (now - lastBodyTap < 650) {
        lastBodyTap = 0;
        numi.tickle();
      } else {
        lastBodyTap = now;
        numi.poke();
      }
    }
    numi.ripple(event.clientX, event.clientY);
  }

  character.addEventListener('pointerup', finish);
  character.addEventListener('pointercancel', () => {
    drag = null;
    wrap.style.translate = '';
    clearGaze();
  });

  stage.addEventListener('pointerdown', (event) => {
    if (event.target === stage || event.target.classList.contains('stage-light') || event.target.classList.contains('ambient')) {
      const rect = stage.getBoundingClientRect();
      const direction = (event.clientX - rect.left - rect.width / 2) / Math.max(rect.width, 1);
      const tilt = Math.max(-3, Math.min(3, direction * 7));
      wrap.style.setProperty('--gaze-tilt', `${tilt}deg`);
      clearTimeout(gazeTimer);
      gazeTimer = setTimeout(clearGaze, 850);
    }
  });

  document.addEventListener('contextmenu', (event) => {
    if (event.target.closest('.stage')) event.preventDefault();
  });
}
