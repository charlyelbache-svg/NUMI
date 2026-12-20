const KEY = 'numi.personal-data.v1';
const EMPTY = { events: [], tasks: [], notes: [], expenses: [], alarms: [] };
function safeRead() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!value || typeof value !== 'object') return structuredClone(EMPTY);
    return Object.fromEntries(Object.keys(EMPTY).map(k => [k, Array.isArray(value[k]) ? value[k] : []]));
  } catch { return structuredClone(EMPTY); }
}
let state = safeRead();
const listeners = new Set();
function persist() {
  localStorage.setItem(KEY, JSON.stringify(state));
  for (const fn of listeners) fn(getAll());
}
function clean(value, max=500) { return String(value ?? '').trim().slice(0,max); }
function makeId() { return globalThis.crypto?.randomUUID?.() || `n${Date.now()}${Math.random().toString(16).slice(2)}`; }
function add(collection, data) {
  const item = { id: makeId(), createdAt: new Date().toISOString(), ...data };
  state[collection].unshift(item); persist(); return item;
}
function update(collection,id,patch) {
  const item=state[collection].find(x=>x.id===id); if(!item) return null;
  Object.assign(item,patch,{updatedAt:new Date().toISOString()}); persist(); return item;
}
function remove(collection,id) { state[collection]=state[collection].filter(x=>x.id!==id); persist(); }
export function getAll() { return structuredClone(state); }
export function subscribe(fn) { listeners.add(fn); return ()=>listeners.delete(fn); }
export const dataStore = {
  getAll, subscribe,
  addEvent: ({title, date, time='', details=''}) => add('events',{title:clean(title,120),date,time:clean(time,10),details:clean(details,1000)}),
  addTask: ({title,dueDate='',done=false}) => add('tasks',{title:clean(title,180),dueDate,done:Boolean(done)}),
  addNote: ({text,title='Nota'}) => add('notes',{title:clean(title,100),text:clean(text,4000)}),
  addExpense: ({amount,currency='USD',description='Gasto',date=new Date().toISOString().slice(0,10)}) => add('expenses',{amount:Number(amount),currency:clean(currency,8),description:clean(description,160),date}),
  addAlarm: ({label='Alarma',date,time}) => add('alarms',{label:clean(label,120),date,time,scheduled:false,kind:'record'}),
  updateTask: (id,patch) => update('tasks',id,patch),
  removeEvent:id=>remove('events',id), removeTask:id=>remove('tasks',id), removeNote:id=>remove('notes',id), removeExpense:id=>remove('expenses',id), removeAlarm:id=>remove('alarms',id)
};
