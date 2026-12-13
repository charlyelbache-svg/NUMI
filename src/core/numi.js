const ANIMATIONS = ['bounce','pet','tickle','poke','push','dizzy','dance','sleep','yawn','wake','laugh','sneeze','hiccup','stumble','sit','startle','lying','wiggle','walk','look','dead'];
const MOODS = {
  neutral: ['Tranquilo','#8ee0b7'], happy: ['Contento','#8ee0b7'], laugh: ['Muerto de risa','#ffd27a'],
  annoyed: ['Un poquito molesto','#ff9b83'], surprised: ['Sorprendido','#ffcf7b'], scared: ['¡Qué susto!','#ff9b83'],
  dizzy: ['Mareado','#8fbfff'], sleepy: ['Con sueño','#a9b1d8']
};
const pick = (items) => items[Math.floor(Math.random()*items.length)];

export function createNumi() {
  const el = {
    character: document.querySelector('#numi'), wrap: document.querySelector('#characterWrap'),
    status: document.querySelector('#statusText'), icon: document.querySelector('#statusIcon'),
    mood: document.querySelector('#moodLabel'), dot: document.querySelector('#moodDot'),
    hint: document.querySelector('#stageHint'), stage: document.querySelector('#stage'), ripple: document.querySelector('#ripple')
  };
  const state = {
    emotion:'neutral', sleeping:false, lying:false, dead:false, annoyedUntil:0, dizzyUntil:0,
    lastInteraction:Date.now(), tickleCount:0, lastBodyTap:0, lastShakeAt:0, lastMotion:null,
    idleEnabled:true, drag:null
  };
  const animationTimers = new Map();

  function status(message, icon='✦') { el.status.textContent=message; el.icon.textContent=icon; }
  function emotion(name) {
    state.emotion=name;
    const [label,color]=MOODS[name] || MOODS.neutral;
    el.character.dataset.emotion=name; el.mood.textContent=label;
    el.dot.style.background=color; el.dot.style.boxShadow=`0 0 9px ${color}`;
  }
  function clearAnimations() {
    ANIMATIONS.forEach(name=>el.character.classList.remove(`anim-${name}`));
    for (const timer of animationTimers.values()) clearTimeout(timer);
    animationTimers.clear();
  }
  function animate(name,duration=900) {
    clearAnimations(); void el.character.getBoundingClientRect();
    el.character.classList.add(`anim-${name}`);
    animationTimers.set(name,setTimeout(()=>{el.character.classList.remove(`anim-${name}`);animationTimers.delete(name);},duration));
  }
  function setStateClass(name,enabled) { el.character.classList.toggle(name,enabled); }
  function interacted() {
    state.lastInteraction=Date.now(); el.hint.style.opacity='0';
    if(state.sleeping) wake(false);
    if(state.dead) revive(false);
  }
  function temporaryMood(name,ms=2200) {
    emotion(name);
    setTimeout(()=>{
      if(Date.now()>state.annoyedUntil && Date.now()>state.dizzyUntil && !state.sleeping && !state.dead) emotion('neutral');
    },ms);
  }
  function ripple(x,y) {
    const rect=el.stage.getBoundingClientRect();
    el.ripple.style.left=`${x-rect.left-13}px`; el.ripple.style.top=`${y-rect.top-13}px`;
    el.ripple.classList.remove('show'); void el.ripple.offsetWidth; el.ripple.classList.add('show');
  }
  function pet() {
    interacted(); state.annoyedUntil=0; temporaryMood('happy',3000); animate('pet',850);
    status(pick(['Mmm… así sí. Me gusta.','¡Qué a gusto! No pares todavía.','Je, je… tienes buenas manos.','Me has puesto de buen humor.']),'♡');
  }
  function tickle() {
    interacted(); state.tickleCount++; temporaryMood('laugh',2400); animate('tickle',1050);
    status(pick(['¡JA, JA! ¡Eso hace cosquillas!','¡Nooo! ¡Por ahí no!','¡Me voy a desarmar de la risa!','¡Para, que no puedo parar!']),'♫');
    if(state.tickleCount%3===0) setTimeout(()=>status('¡Necesito un descansito…! ¡JA, JA!','☺'),650);
  }
  function poke() {
    interacted(); state.annoyedUntil=Date.now()+5000; temporaryMood('annoyed',4500); animate('poke',500);
    status(pick(['¡Eh! ¿Y eso?','Oye… con cuidado.','¡No soy un botón!','Te estoy mirando…']),'');
  }
  function push() {
    interacted(); setStateClass('state-dead',false); setStateClass('state-peeking',false);
    state.lying=true; state.dead=false; temporaryMood('surprised',1800); animate('push',950);
    status(pick(['¡Epa! ¡Que me caigo!','¡Aaaah! ¡Suelo!','¡Eso no me lo esperaba!']),'✦');
    clearTimeout(state.lieTimer);
    state.lieTimer=setTimeout(()=>{if(state.lying&&!state.dead){clearAnimations();setStateClass('state-lying',true);status('Bueno… ¿alguien me ayuda a levantarme?','…');}},1000);
  }
  function toy() {
    interacted(); setStateClass('state-lying',false); state.dead=true; state.lying=true;
    temporaryMood('scared',1300); animate('push',950); status('¡Pum! Numi se ha hecho el muerto…','✦');
    clearTimeout(state.lieTimer);
    state.lieTimer=setTimeout(()=>{if(state.dead){clearAnimations();setStateClass('state-dead',true);status('…¿Sigue mirando? Creo que ya se fue. 👀','·');setTimeout(()=>{if(state.dead)setStateClass('state-peeking',true);},700);}},950);
  }
  function shake(strong=true) {
    interacted(); state.dizzyUntil=Date.now()+(strong?5200:1800);
    temporaryMood(strong?'dizzy':'surprised',strong?5000:1900); animate(strong?'dizzy':'wiggle',strong?1000:700);
    status(strong?'¡Uuuuy! ¡El mundo está dando vueltas!':'¡Eh! Un poquito más despacio…','〰');
    if(strong)setTimeout(()=>{if(Date.now()<state.dizzyUntil)status('Creo que necesito sentarme un momento…','◌');},1300);
  }
  function dance() { interacted();temporaryMood('happy',3500);animate('dance',1250);status(pick(['¡Una vuelta más!','¡Mira cómo me muevo!','¡Esta es mi canción imaginaria!']),'♫'); }
  function sleep() {
    interacted(); state.lying=false;state.sleeping=true;state.dead=false;setStateClass('state-lying',false);emotion('sleepy');animate('yawn',850);
    status('Bostezooo… creo que voy a dormir un ratito.','☾');
    setTimeout(()=>{if(state.sleeping){clearAnimations();setStateClass('state-sleeping',true);status('Zzz… Numi está soñando.','Z');}},950);
  }
  function wake(show=true) {
    state.sleeping=false;setStateClass('state-sleeping',false);emotion('happy');animate('wake',700);
    if(show)status('¡Oh! ¡Ya estoy despierto! ¡Hola!','☀');
  }
  function revive(show=true) {
    state.dead=false;state.lying=false;clearTimeout(state.lieTimer);
    ['state-dead','state-lying','state-peeking'].forEach(c=>setStateClass(c,false));emotion('surprised');animate('wake',700);
    if(show)status('¡Je! ¡Era una broma! ¿Te lo creíste?','✦');
  }
  function lift() { revive(false); emotion('happy'); status(pick(['¡Gracias! ¡Arriba otra vez!','¡Uf! Ya estaba viendo el techo.','¡Me has salvado!']),'♡'); }
  function laugh() { interacted();temporaryMood('laugh',2500);animate('laugh',1000);status(pick(['¡Je, je, je!','¡JAJAJA! ¡No puedo parar!','¡Me has contagiado la risa!']),'☺'); }
  function sneeze() { interacted();temporaryMood('surprised',1600);animate('sneeze',750);status('¡ACHÍS! …Perdón. ¿Qué estábamos haciendo?','✿'); }
  function hiccup() { interacted();temporaryMood('surprised',2400);animate('hiccup',1000);status('¡Hip! ¡Hip! ¿Por qué tengo hipo?','♡'); }
  function idle() { interacted();const a=pick(['sit','look','stumble','walk','wiggle']);animate(a,1300);emotion('neutral');status(pick(['Voy a explorar un poquito.','¿Qué habrá por aquí?','Estoy pensando en cosas importantes…','¡Mira lo que sé hacer!']),'· · ·'); }
  function tilt() { interacted();animate('wiggle',900);el.wrap.style.setProperty('--balance-tilt','12deg');setTimeout(()=>el.wrap.style.setProperty('--balance-tilt','-10deg'),330);setTimeout(()=>el.wrap.style.setProperty('--balance-tilt','0deg'),730);temporaryMood('surprised',1500);status('¡Uuuh! ¡Me inclino para no caerme!','↔'); }
  function spontaneous(kind) {
    if(state.sleeping||state.dead||state.lying)return;
    const map={look:['neutral','Curioso','look','¿Qué habrá por ahí?','◌'],sit:['neutral','A mi aire','sit','Un descansito no viene mal.','·'],yawn:['sleepy','Un poco soñoliento','yawn','Buaaa… qué sueñito.','☾'],laugh:['laugh','Divertido','laugh','Je, je… me acordé de algo.','☺'],stumble:['surprised','Despreocupado','stumble','¡Uy! Casi me caigo yo solito.','✦'],hiccup:['surprised','Con hipo','hiccup','¡Hip! ¿De dónde salió eso?','♡'],sneeze:['surprised','¡Achís!','sneeze','¡Achís! Creo que me picó la nariz.','✿'],wiggle:['neutral','Juguetón','wiggle','¡Pssst! ¿Sigues ahí?','✧']};
    const [mood,,anim,message,ico]=map[kind]||map.look;emotion(mood);animate(anim,950);status(message,ico);
  }
  function perform(action) {
    const actions={pet,tickle,poke,push,toy,softshake:()=>shake(false),shake:()=>shake(true),dance,sleep,wake:()=>wake(true),laugh,sneeze,hiccup,idle,tilt};
    actions[action]?.();
  }
  function setBalanceTilt(degrees) { el.wrap.style.setProperty('--balance-tilt',`${degrees}deg`); }
  function sensorShake(strong=true) { if(Date.now()-state.lastShakeAt<1400)return;state.lastShakeAt=Date.now();shake(strong); }

  return {
    state, elements:el, perform, pet, tickle, poke, push, lift, revive, wake, shake, spontaneous,
    setStatus:status, setEmotion:emotion, animate, ripple, setBalanceTilt, sensorShake,
    isResting:()=>state.sleeping||state.dead||state.lying,
    canBeSpontaneous:()=>!state.sleeping&&!state.dead&&!state.lying,
    getLastInteraction:()=>state.lastInteraction
  };
}
