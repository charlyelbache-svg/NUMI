const STORAGE_KEY = 'numi.personal-data.v2';
const LEGACY_KEYS = ['numi.personal-data.v1'];
const COLLECTIONS = [
  'events', 'tasks', 'notes', 'expenses', 'incomes', 'alarms',
  'shopping', 'habits', 'goals', 'memories', 'journal', 'conversations'
];
const EMPTY = Object.fromEntries(COLLECTIONS.map((name) => [name, []]));
const DEFAULT_PREFERENCES = { voiceResponses: true, onlinePersonalContext: false };
const clone = (value) => globalThis.structuredClone ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const clean = (value, max = 500) => String(value ?? '').trim().slice(0, max);
const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

function readState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      for (const key of LEGACY_KEYS) {
        raw = localStorage.getItem(key);
        if (raw) break;
      }
    }
    const parsed = raw ? JSON.parse(raw) : {};
    return Object.fromEntries(COLLECTIONS.map((name) => [name, Array.isArray(parsed?.[name]) ? parsed[name] : []]));
  } catch (error) {
    console.warn('[NUMI] No se pudieron leer los datos locales:', error);
    return clone(EMPTY);
  }
}

let state = readState();
let preferences = (() => {
  try { return { ...DEFAULT_PREFERENCES, ...JSON.parse(localStorage.getItem(`${STORAGE_KEY}.preferences`) || '{}') }; }
  catch { return { ...DEFAULT_PREFERENCES }; }
})();
const listeners = new Set();
let persistenceWarning = false;

function notify() { for (const listener of listeners) { try { listener(getAll()); } catch (error) { console.error('[NUMI] Error de un suscriptor:', error); } } }
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    persistenceWarning = false;
  } catch (error) {
    persistenceWarning = true;
    console.error('[NUMI] No se pudieron guardar los datos. Puede faltar espacio:', error);
  }
  notify();
}
function makeId(prefix = 'n') {
  return globalThis.crypto?.randomUUID?.() || `${prefix}${Date.now()}${Math.random().toString(16).slice(2)}`;
}
function add(collection, data) {
  const item = { id: makeId(collection[0]), createdAt: new Date().toISOString(), ...data };
  state[collection].unshift(item);
  persist();
  return clone(item);
}
function update(collection, id, patch) {
  const item = state[collection].find((entry) => entry.id === id);
  if (!item) return null;
  Object.assign(item, patch, { updatedAt: new Date().toISOString() });
  persist();
  return clone(item);
}
function remove(collection, id) {
  const before = state[collection].length;
  state[collection] = state[collection].filter((entry) => entry.id !== id);
  if (state[collection].length !== before) persist();
}
export function getLocalDate(date = new Date()) { return localDate(date); }
export function getAll() { return clone(state); }
export function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
export function getPreferences() { return clone(preferences); }
export function updatePreferences(patch) {
  preferences = { ...preferences, ...patch };
  try { localStorage.setItem(`${STORAGE_KEY}.preferences`, JSON.stringify(preferences)); }
  catch (error) { console.warn('[NUMI] No se pudieron guardar las preferencias:', error); }
  notify();
  return getPreferences();
}
export function getPersistenceWarning() { return persistenceWarning; }

export const dataStore = {
  getAll, subscribe,
  addEvent: ({ title, date = localDate(), time = '', details = '', repeat = 'none', location = '' }) => add('events', { title: clean(title, 140), date, time: clean(time, 5), details: clean(details, 1200), repeat, location: clean(location, 160) }),
  addTask: ({ title, dueDate = '', dueTime = '', done = false, priority = 'normal' }) => add('tasks', { title: clean(title, 220), dueDate, dueTime: clean(dueTime, 5), done: Boolean(done), priority }),
  updateEvent: (id, patch) => update('events', id, patch),
  updateTask: (id, patch) => update('tasks', id, patch),
  addNote: ({ text, title = 'Nota', category = 'general' }) => add('notes', { title: clean(title, 120), text: clean(text, 5000), category: clean(category, 40) }),
  addExpense: ({ amount, currency = 'USD', description = 'Gasto', date = localDate(), category = 'General' }) => add('expenses', { amount: Number(amount), currency: clean(currency, 8), description: clean(description, 180), date, category: clean(category, 60) }),
  addIncome: ({ amount, currency = 'USD', description = 'Ingreso', date = localDate(), category = 'General' }) => add('incomes', { amount: Number(amount), currency: clean(currency, 8), description: clean(description, 180), date, category: clean(category, 60) }),
  addAlarm: ({ label = 'Recordatorio', date, time, notificationId = null }) => add('alarms', { label: clean(label, 140), date, time: clean(time, 5), notificationId, scheduled: false, kind: 'local-notification' }),
  updateAlarm: (id, patch) => update('alarms', id, patch),
  addShoppingItem: ({ name, quantity = '', category = 'General' }) => add('shopping', { name: clean(name, 160), quantity: clean(quantity, 60), category: clean(category, 60), done: false }),
  updateShoppingItem: (id, patch) => update('shopping', id, patch),
  addHabit: ({ title, frequency = 'daily', target = 1 }) => add('habits', { title: clean(title, 140), frequency, target: Math.max(1, Number(target) || 1), completedDates: [] }),
  completeHabitToday(id, date = localDate()) {
    const habit = state.habits.find((entry) => entry.id === id);
    if (!habit) return null;
    if (!habit.completedDates.includes(date)) habit.completedDates.push(date);
    return update('habits', id, { completedDates: habit.completedDates });
  },
  addGoal: ({ title, targetDate = '', details = '', progress = 0 }) => add('goals', { title: clean(title, 160), targetDate, details: clean(details, 1000), progress: Math.max(0, Math.min(100, Number(progress) || 0)), completed: Number(progress) >= 100 }),
  updateGoal: (id, patch) => update('goals', id, { ...patch, ...(patch.progress != null ? { completed: Number(patch.progress) >= 100 } : {}) }),
  addMemory: ({ text, category = 'Personal' }) => add('memories', { text: clean(text, 600), category: clean(category, 60) }),
  addJournalEntry: ({ text, mood = 'neutral', date = localDate() }) => add('journal', { text: clean(text, 5000), mood: clean(mood, 30), date }),
  addConversation: ({ role, text }) => {
    const item = add('conversations', { role: role === 'assistant' ? 'assistant' : 'user', text: clean(text, 4000) });
    if (state.conversations.length > 120) state.conversations.length = 120;
    persist();
    return item;
  },
  removeConversationHistory() { state.conversations = []; persist(); },
  removeEvent: (id) => remove('events', id), removeTask: (id) => remove('tasks', id),
  removeNote: (id) => remove('notes', id), removeExpense: (id) => remove('expenses', id),
  removeIncome: (id) => remove('incomes', id), removeAlarm: (id) => remove('alarms', id),
  removeShoppingItem: (id) => remove('shopping', id), removeHabit: (id) => remove('habits', id),
  removeGoal: (id) => remove('goals', id), removeMemory: (id) => remove('memories', id),
  removeJournalEntry: (id) => remove('journal', id),
  exportBackup() { return { app: 'NUMI', schemaVersion: 2, exportedAt: new Date().toISOString(), data: getAll(), preferences: getPreferences() }; },
  importBackup(payload) {
    const source = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
    if (!source || typeof source !== 'object') throw new Error('El archivo no contiene una copia válida de NUMI.');
    const next = Object.fromEntries(COLLECTIONS.map((name) => [name, Array.isArray(source[name]) ? source[name] : []]));
    state = next;
    if (payload?.preferences && typeof payload.preferences === 'object') updatePreferences(payload.preferences);
    persist();
    return getAll();
  },
  clearPersonalData() { state = clone(EMPTY); persist(); }
};
