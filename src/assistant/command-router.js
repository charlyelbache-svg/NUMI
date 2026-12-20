import { parseIntent } from './intent-parser.js';
import { dataStore } from '../data/store.js';
export function createCommandRouter() {
  return { async run(text) {
    const intent=parseIntent(text);
    if(intent.type==='task' && intent.title) {const x=dataStore.addTask(intent);return {message:`He guardado el recordatorio: ${x.title}.`,item:x};}
    if(intent.type==='note') {const x=dataStore.addNote({text:intent.text});return {message:'He guardado tu nota.',item:x};}
    if(intent.type==='expense' && intent.amount>0) {const x=dataStore.addExpense({amount:intent.amount,currency:intent.currency,description:intent.description});return {message:`He registrado un gasto de ${x.amount} ${x.currency}.`,item:x};}
    if(intent.type==='event' && intent.title) {const x=dataStore.addEvent({title:intent.title,date:intent.date,time:intent.time});return {message:`He guardado el evento para el ${intent.date}${intent.time?` a las ${intent.time}`:''}.`,item:x};}
    if(intent.type==='alarm' && intent.time) {const x=dataStore.addAlarm({label:intent.label,date:intent.date,time:intent.time});return {message:`He guardado la alarma de referencia para el ${intent.date} a las ${intent.time}. Todavía no es una alarma del sistema Android.`,item:x};}
    if(intent.type==='alarm')return {message:'Dime también la hora. Por ejemplo: «Pon una alarma mañana a las 7:30».',item:null};
    if(intent.type==='expense')return {message:'No pude identificar la cantidad. Prueba: «Gasté 12 dólares en comida».',item:null};
    if(intent.type==='list') {const items=dataStore.getAll().events.filter(x=>x.date===intent.date);return {message:items.length?`Para el ${intent.date} tienes: ${items.map(x=>x.title).join('; ')}.`:`No tienes eventos guardados para el ${intent.date}.`,items};}
    return {message:'Puedo guardar notas, recordatorios, eventos, gastos y registrar una hora de alarma. Prueba: «Recuérdame llamar a Ana mañana».',item:null};
  }};
}
