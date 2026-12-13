export function attachPhoneSensors(numi) {
  const {sensorButton,sensorStatus,sensorIndicator}= {
    sensorButton:document.querySelector('#sensorButton'),sensorStatus:document.querySelector('#sensorStatus'),sensorIndicator:document.querySelector('#sensorIndicator')
  };
  let lastMotion=null,lastShakeAt=0,enabled=false;
  const available=()=>('DeviceMotionEvent' in window)||('DeviceOrientationEvent' in window);
  function onMotion(event){
    const raw=event.acceleration||event.accelerationIncludingGravity;if(!raw)return;
    const current={x:raw.x||0,y:raw.y||0,z:raw.z||0};
    if(lastMotion){const dx=current.x-lastMotion.x,dy=current.y-lastMotion.y,dz=current.z-lastMotion.z;const delta=Math.hypot(dx,dy,dz);const now=Date.now();
      if(delta>17&&now-lastShakeAt>1700){lastShakeAt=now;numi.sensorShake(true);}else if(delta>8&&now-lastShakeAt>2300){lastShakeAt=now;numi.sensorShake(false);}}
    lastMotion=current;
  }
  function onOrientation(event){if(event.beta==null||event.gamma==null)return;const gamma=Math.max(-35,Math.min(35,event.gamma));const tilt=Math.max(-10,Math.min(10,gamma*.22));numi.setBalanceTilt(-tilt);
    if((Math.abs(event.beta)>30||Math.abs(event.gamma)>30)&&Date.now()-lastShakeAt>1800){lastShakeAt=Date.now();numi.setEmotion('surprised');numi.setStatus('¡Buscando el equilibrio!','↔');}}
  async function enable(){
    if(!available()){sensorStatus.textContent='Este navegador no ofrece sensores de movimiento.';numi.setStatus('No encuentro sensores aquí. Usa los botones de prueba.','ℹ');return;}
    try{
      if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'){const p=await DeviceMotionEvent.requestPermission();if(p!=='granted')throw new Error('Permiso de movimiento no concedido.');}
      if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted')throw new Error('Permiso de orientación no concedido.');}
      if(enabled)return;enabled=true;lastMotion=null;
      window.addEventListener('devicemotion',onMotion,true);window.addEventListener('deviceorientation',onOrientation,true);
      sensorIndicator.classList.add('active');sensorStatus.textContent='Sensores activados. ¡Mueve el teléfono!';sensorButton.textContent='Sensores activados';sensorButton.disabled=true;
      numi.setStatus('¡Listo! Ahora puedo notar cómo mueves el teléfono.','↔');
    }catch(error){sensorStatus.textContent=error.message||'No se pudieron activar los sensores.';numi.setStatus('No pude acceder a los sensores. Revisa los permisos del navegador.','ℹ');}
  }
  sensorButton.addEventListener('click',enable);
}
