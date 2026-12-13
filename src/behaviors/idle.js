export function startIdleBehaviors(numi){
  let timer=null;
  const choices=['look','sit','yawn','laugh','stumble','hiccup','sneeze','wiggle'];
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{
    if(numi.state.idleEnabled&&numi.canBeSpontaneous()&&Date.now()-numi.getLastInteraction()>7000){
      numi.spontaneous(choices[Math.floor(Math.random()*choices.length)]);
    }
    schedule();
  },8500+Math.random()*6500);};
  schedule();
  const onVisibility=()=>{
    if(document.hidden){numi.setBalanceTilt(0);if(numi.canBeSpontaneous())numi.setEmotion('neutral');}
    else{numi.state.lastInteraction=Date.now();numi.setStatus('¡Volviste! Me alegra verte.','♡');numi.animate('bounce',700);}
  };
  document.addEventListener('visibilitychange',onVisibility);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',onVisibility);};
}
