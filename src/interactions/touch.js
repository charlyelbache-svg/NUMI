export function attachTouchInteractions(numi) {
  const {character,stage,wrap}=numi.elements;
  let drag=null; let lastBodyTap=0;
  character.addEventListener('pointerdown',(event)=>{
    event.preventDefault();
    const zone=event.target.closest('[data-zone]')?.dataset.zone||'body';
    drag={x:event.clientX,y:event.clientY,zone,moved:false};
    try{character.setPointerCapture(event.pointerId);}catch{}
  });
  character.addEventListener('pointermove',(event)=>{
    if(!drag)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.abs(dx)+Math.abs(dy)>10)drag.moved=true;
    if(!drag.moved)return;
    if(drag.zone==='head'){
      const rect=stage.getBoundingClientRect();
      const relative=Math.max(-12,Math.min(12,(event.clientX-(rect.left+rect.width/2))/12));
      character.style.setProperty('--eye-look',`${relative}px`);
      character.querySelectorAll('.pupil').forEach(p=>p.setAttribute('transform',`translate(${relative*.35},0)`));
    }else if(numi.state.lying||numi.state.dead){
      wrap.style.translate=`${Math.max(-45,Math.min(45,dx*.35))}px ${Math.min(0,dy*.25)}px`;
    }
  });
  function finish(event){
    if(!drag)return;const d=drag;drag=null;
    character.querySelectorAll('.pupil').forEach(p=>p.removeAttribute('transform'));
    character.style.removeProperty('--eye-look');wrap.style.translate='';
    if(d.moved){
      if(numi.state.lying||numi.state.dead)numi.lift();
      else if(Math.abs(event.clientX-d.x)>45||Math.abs(event.clientY-d.y)>45)numi.push();
      else if(d.zone==='head')numi.pet();
      return;
    }
    if(d.zone==='head')numi.pet();
    else {const now=Date.now();if(now-lastBodyTap<650){lastBodyTap=0;numi.tickle();}else{lastBodyTap=now;numi.poke();}}
    numi.ripple(event.clientX,event.clientY);
  }
  character.addEventListener('pointerup',finish);
  character.addEventListener('pointercancel',()=>{drag=null;wrap.style.translate='';});
  stage.addEventListener('pointerdown',(event)=>{
    if(event.target===stage||event.target.classList.contains('stage-glow')||event.target.classList.contains('ambient')){
      const rect=stage.getBoundingClientRect();const look=Math.max(-10,Math.min(10,(event.clientX-rect.left-rect.width/2)/10));
      character.querySelectorAll('.pupil').forEach(p=>p.setAttribute('transform',`translate(${look*.35},0)`));
      setTimeout(()=>character.querySelectorAll('.pupil').forEach(p=>p.removeAttribute('transform')),900);
    }
  });
  document.addEventListener('contextmenu',event=>{if(event.target.closest('.stage'))event.preventDefault();});
}
