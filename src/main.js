import { createNumi } from './core/numi.js';
import { attachTouchInteractions } from './interactions/touch.js';
import { attachPhoneSensors } from './interactions/sensors.js';
import { startIdleBehaviors } from './behaviors/idle.js';
import { dataStore, subscribe } from './data/store.js';
import { createCommandRouter } from './assistant/command-router.js';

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
    setupPersonalAssistant(numi);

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


function setupPersonalAssistant(numi) {
  const panel=document.querySelector('#assistantPanel');
  const open=document.querySelector('#assistantButton');
  const close=document.querySelector('#closeAssistant');
  const router=createCommandRouter();
  const reply=document.querySelector('#assistantReply');
  if(!panel||!open||!close)return;
  open.addEventListener('click',()=>{panel.hidden=false;});
  close.addEventListener('click',()=>{panel.hidden=true;});
  panel.querySelectorAll('[data-tab]').forEach(button=>button.addEventListener('click',()=>{
    panel.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===button));
    panel.querySelectorAll('[data-view]').forEach(v=>v.hidden=v.dataset.view!==button.dataset.tab);
    renderRecords();
  }));
  function say(text){reply.textContent=text;numi.setStatus(text,'♡');}
  document.querySelector('#commandForm')?.addEventListener('submit',async e=>{
    e.preventDefault();const input=document.querySelector('#commandInput');const value=input.value.trim();if(!value)return;
    input.value='';const result=await router.run(value);say(result.message);renderRecords();
  });
  function bindForm(id,handler){document.querySelector(`#${id}`)?.addEventListener('submit',e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget));handler(data);e.currentTarget.reset();renderRecords();});}
  bindForm('eventForm',d=>dataStore.addEvent(d));
  bindForm('taskForm',d=>dataStore.addTask(d));
  bindForm('noteForm',d=>dataStore.addNote(d));
  bindForm('expenseForm',d=>dataStore.addExpense(d));
  function list(id,items,format,remove){const el=document.querySelector(`#${id}`);if(!el)return;el.replaceChildren();if(!items.length){const empty=document.createElement('div');empty.className='record-empty';empty.textContent='Todavía no hay registros.';el.append(empty);return;}for(const item of items){const row=document.createElement('div');row.className='record-item';const body=document.createElement('div');const title=document.createElement('strong');title.textContent=format(item).title;const meta=document.createElement('small');meta.textContent=format(item).meta;body.append(title,meta);const del=document.createElement('button');del.type='button';del.textContent='×';del.setAttribute('aria-label','Eliminar registro');del.addEventListener('click',()=>{remove(item.id);renderRecords();});row.append(body,del);el.append(row);}}
  function renderRecords(){const d=dataStore.getAll();list('eventList',d.events,x=>({title:x.title,meta:`${x.date}${x.time?` · ${x.time}`:''}`}),dataStore.removeEvent);list('taskList',d.tasks,x=>({title:x.title,meta:x.dueDate||'Sin fecha'}),dataStore.removeTask);list('noteList',d.notes,x=>({title:x.title,meta:x.text}),dataStore.removeNote);list('expenseList',d.expenses,x=>({title:x.description,meta:`${x.amount} ${x.currency} · ${x.date}`}),dataStore.removeExpense);}
  subscribe(renderRecords);renderRecords();
  const voice=document.querySelector('#voiceButton');
  const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(voice&&SpeechRecognition){voice.addEventListener('click',()=>{const recognition=new SpeechRecognition();recognition.lang='es-ES';recognition.interimResults=false;recognition.maxAlternatives=1;voice.disabled=true;recognition.onresult=e=>{document.querySelector('#commandInput').value=e.results[0][0].transcript;document.querySelector('#commandForm').requestSubmit();};recognition.onerror=()=>say('No pude reconocer la voz. Puedes escribir la orden.');recognition.onend=()=>{voice.disabled=false;};recognition.start();});}
  else if(voice){voice.disabled=true;voice.title='El reconocimiento de voz no está disponible en este navegador.';voice.textContent='×';}
}
