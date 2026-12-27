import { createNumi } from './core/numi.js';
import { attachTouchInteractions } from './interactions/touch.js';
import { attachPhoneSensors } from './interactions/sensors.js';
import { startIdleBehaviors } from './behaviors/idle.js';
import { dataStore, subscribe, getPreferences, updatePreferences, getLocalDate, getPersistenceWarning } from './data/store.js';
import { createCommandRouter } from './assistant/command-router.js';
import { scheduleLocalAlert, cancelLocalAlert, cancelAllLocalAlerts, checkNotificationAvailability } from './platform/notifications.js';

let numiInstance = null;
let lastAssistantText = '';
let taskFilter = 'pending';
let recognitionInstance = null;

async function loadCharacter() {
  const mount = document.querySelector('#characterWrap');
  const image = document.createElement('img');
  image.id = 'numi';
  image.className = 'character';
  image.alt = 'Numi, una pequeña criatura verde menta con ojos grandes y brillantes';
  image.draggable = false;
  image.decoding = 'async';
  image.src = new URL('./assets/numi-character.png', document.baseURI).href;
  await image.decode();
  mount.replaceChildren(image);
}

function today() { return getLocalDate(); }
function formatDate(value) {
  if (!value) return 'Sin fecha';
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(year, month - 1, day));
}
function formatDateTime(date, time) { return `${formatDate(date)}${time ? ` · ${time}` : ''}`; }
function makeButton(label, className, handler, title = label) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = className; button.textContent = label;
  button.title = title; button.setAttribute('aria-label', title); button.addEventListener('click', handler);
  return button;
}
function makeEmpty(text = 'Todavía no hay registros.') {
  const empty = document.createElement('div'); empty.className = 'record-empty'; empty.textContent = text; return empty;
}
function clearAndFill(containerId, items, renderItem, emptyText) {
  const container = document.querySelector(`#${containerId}`);
  if (!container) return;
  container.replaceChildren();
  if (!items.length) { container.append(makeEmpty(emptyText)); return; }
  for (const item of items) container.append(renderItem(item));
}
function recordRow({ title, meta = '', id, onDelete, actions = [], className = '' }) {
  const row = document.createElement('article'); row.className = `record-item ${className}`.trim();
  const body = document.createElement('div'); body.className = 'record-body';
  const heading = document.createElement('strong'); heading.textContent = title || 'Sin título'; body.append(heading);
  if (meta) { const info = document.createElement('small'); info.textContent = meta; body.append(info); }
  row.append(body);
  const tools = document.createElement('div'); tools.className = 'record-tools';
  for (const action of actions) tools.append(makeButton(action.label, action.className || 'record-action', action.onClick, action.title || action.label));
  if (onDelete) tools.append(makeButton('×', 'record-delete', onDelete, 'Eliminar registro'));
  if (tools.childElementCount) row.append(tools);
  return row;
}

function speak(text) {
  if (!getPreferences().voiceResponses || !('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.slice(0, 1800));
  utterance.lang = 'es-ES'; utterance.rate = 1.02; utterance.pitch = 1.08;
  const voices = window.speechSynthesis.getVoices();
  const spanish = voices.find((voice) => voice.lang?.toLowerCase().startsWith('es'));
  if (spanish) utterance.voice = spanish;
  window.speechSynthesis.speak(utterance);
}

function activateTab(name) {
  const panel = document.querySelector('#assistantPanel');
  panel.querySelectorAll('[data-tab]').forEach((button) => button.classList.toggle('active', button.dataset.tab === name));
  panel.querySelectorAll('[data-view]').forEach((view) => { view.hidden = view.dataset.view !== name; });
  if (name === 'chat') document.querySelector('#commandInput')?.focus({ preventScroll: true });
  renderRecords();
}

function renderChat() {
  const container = document.querySelector('#chatHistory');
  if (!container) return;
  container.replaceChildren();
  const messages = dataStore.getAll().conversations.slice(-50);
  if (!messages.length) {
    const welcome = document.createElement('div'); welcome.className = 'chat-empty';
    welcome.textContent = '¡Hola! Puedes hablarme con naturalidad. Prueba «Recuérdame llamar mañana a las 10» o escribe «ayuda».';
    container.append(welcome); return;
  }
  for (const message of messages) {
    const bubble = document.createElement('div'); bubble.className = `chat-bubble ${message.role === 'user' ? 'user' : 'assistant'}`;
    bubble.textContent = message.text; container.append(bubble);
  }
  container.scrollTop = container.scrollHeight;
}

function renderRecords() {
  const data = dataStore.getAll();
  const todayDate = today();
  const upcoming = data.events.filter((item) => item.date >= todayDate).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  document.querySelector('#dashEvents').textContent = String(upcoming.length);
  document.querySelector('#dashTasks').textContent = String(data.tasks.filter((item) => !item.done).length);
  document.querySelector('#dashShopping').textContent = String(data.shopping.filter((item) => !item.done).length);
  document.querySelector('#dashGoals').textContent = String(data.goals.filter((item) => !item.completed).length);

  const todayItems = [
    ...data.events.filter((item) => item.date === todayDate).map((item) => ({ title: item.title, meta: `Evento${item.time ? ` · ${item.time}` : ''}` })),
    ...data.tasks.filter((item) => !item.done && item.dueDate === todayDate).map((item) => ({ title: item.title, meta: `Pendiente${item.dueTime ? ` · ${item.dueTime}` : ''}` }))
  ];
  clearAndFill('todaySummary', todayItems, (item) => recordRow(item), 'No tienes eventos o tareas para hoy. ¡Disfruta el día!');

  clearAndFill('eventList', data.events.slice().sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)), (item) => recordRow({ title: item.title, meta: `${formatDateTime(item.date, item.time)}${item.location ? ` · ${item.location}` : ''}${item.repeat && item.repeat !== 'none' ? ` · Repite: ${item.repeat}` : ''}`, onDelete: async () => { if (item.notificationId) await cancelLocalAlert(item.notificationId).catch(() => {}); dataStore.removeEvent(item.id); } }), 'Tu agenda está vacía.');

  const visibleTasks = data.tasks.filter((item) => taskFilter === 'all' || (taskFilter === 'done' ? item.done : !item.done));
  clearAndFill('taskList', visibleTasks, (item) => recordRow({ title: item.title, meta: `${item.dueDate ? formatDateTime(item.dueDate, item.dueTime) : 'Sin fecha'} · Prioridad ${item.priority || 'normal'}`, className: item.done ? 'is-done' : '', actions: [{ label: item.done ? '↶' : '✓', title: item.done ? 'Marcar como pendiente' : 'Marcar como completada', className: 'record-action complete-action', onClick: async () => {
    const nextDone = !item.done;
    if (item.notificationId) await cancelLocalAlert(item.notificationId).catch(() => {});
    let notificationScheduled = false; let notificationId = null;
    if (!nextDone && item.dueDate && item.dueTime) {
      const scheduled = await scheduleLocalAlert({ id: item.id, title: 'Recordatorio de NUMI', body: item.title, date: item.dueDate, time: item.dueTime }).catch(() => ({ scheduled: false }));
      notificationScheduled = scheduled.scheduled; notificationId = scheduled.notificationId || null;
    }
    dataStore.updateTask(item.id, { done: nextDone, notificationScheduled, notificationId });
  } }], onDelete: async () => { if (item.notificationId) await cancelLocalAlert(item.notificationId).catch(() => {}); dataStore.removeTask(item.id); } }), 'No hay tareas en esta vista.');

  clearAndFill('alarmList', data.alarms, (item) => recordRow({ title: item.label || 'Alarma', meta: `${formatDateTime(item.date, item.time)}${item.scheduled ? ' · Notificación programada' : ' · Solo guardada'}`, onDelete: async () => { if (item.notificationId) await cancelLocalAlert(item.notificationId).catch(() => {}); dataStore.removeAlarm(item.id); } }), 'No tienes alarmas. Puedes crear una diciéndome «Pon una alarma mañana a las 7».');

  clearAndFill('noteList', data.notes, (item) => recordRow({ title: item.title || 'Nota', meta: item.text, onDelete: () => dataStore.removeNote(item.id) }), 'Todavía no has guardado notas.');

  const moneyRows = [...data.expenses.map((item) => ({ ...item, kind: 'Gasto', sign: '−' })), ...data.incomes.map((item) => ({ ...item, kind: 'Ingreso', sign: '+' }))].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 30);
  clearAndFill('expenseList', moneyRows.filter((item) => item.kind === 'Gasto'), (item) => recordRow({ title: `${item.description} · ${item.amount} ${item.currency}`, meta: `${item.kind} · ${formatDate(item.date)}${item.category ? ` · ${item.category}` : ''}`, onDelete: () => dataStore.removeExpense(item.id) }), 'No hay gastos registrados.');
  clearAndFill('incomeList', moneyRows.filter((item) => item.kind === 'Ingreso'), (item) => recordRow({ title: `${item.description} · ${item.amount} ${item.currency}`, meta: `${item.kind} · ${formatDate(item.date)}${item.category ? ` · ${item.category}` : ''}`, onDelete: () => dataStore.removeIncome(item.id) }), 'No hay ingresos registrados.');
  renderMoneySummary(data);

  clearAndFill('shoppingList', data.shopping, (item) => recordRow({ title: `${item.name}${item.quantity ? ` · ${item.quantity}` : ''}`, meta: item.category || 'General', className: item.done ? 'is-done' : '', actions: [{ label: item.done ? '↶' : '✓', title: item.done ? 'Volver a pendiente' : 'Marcar comprado', onClick: () => dataStore.updateShoppingItem(item.id, { done: !item.done }) }], onDelete: () => dataStore.removeShoppingItem(item.id) }), 'Tu lista de compras está vacía.');

  clearAndFill('habitList', data.habits, (item) => {
    const doneToday = item.completedDates?.includes(todayDate);
    const count = item.completedDates?.length || 0;
    return recordRow({ title: item.title, meta: `${item.frequency === 'weekly' ? 'Semanal' : 'Diario'} · ${count} cumplimiento(s)`, actions: [{ label: doneToday ? 'Hecho hoy ✓' : 'Completar hoy', className: 'record-action complete-action', onClick: () => dataStore.completeHabitToday(item.id) }], onDelete: () => dataStore.removeHabit(item.id) });
  }, 'Todavía no has creado hábitos.');

  clearAndFill('goalList', data.goals, (item) => {
    const row = recordRow({ title: item.title, meta: `${item.progress || 0}%${item.targetDate ? ` · Fecha objetivo: ${formatDate(item.targetDate)}` : ''}${item.details ? ` · ${item.details}` : ''}`, actions: [{ label: '+10%', title: 'Aumentar progreso diez por ciento', onClick: () => dataStore.updateGoal(item.id, { progress: Math.min(100, Number(item.progress || 0) + 10) }) }], onDelete: () => dataStore.removeGoal(item.id) });
    const progress = document.createElement('progress'); progress.max = 100; progress.value = Number(item.progress || 0); progress.className = 'goal-progress'; row.querySelector('.record-body').append(progress); return row;
  }, 'Todavía no has creado objetivos.');

  clearAndFill('memoryList', data.memories, (item) => recordRow({ title: item.text, meta: item.category || 'Personal', onDelete: () => dataStore.removeMemory(item.id) }), 'No hay recuerdos guardados.');
  clearAndFill('journalList', data.journal, (item) => recordRow({ title: formatDate(item.date), meta: `${item.mood || 'normal'} · ${item.text}`, onDelete: () => dataStore.removeJournalEntry(item.id) }), 'Tu diario todavía está vacío.');
  renderChat();
  if (getPersistenceWarning()) showStatus('No pude guardar los cambios. Comprueba el espacio disponible en el teléfono.', '⚠');
}

function renderMoneySummary(data = dataStore.getAll()) {
  const box = document.querySelector('#moneySummary');
  box.replaceChildren();
  const currencies = [...new Set([...data.expenses, ...data.incomes].map((item) => item.currency))];
  if (!currencies.length) { box.append(makeEmpty('Registra tus ingresos y gastos para ver el balance.')); return; }
  for (const currency of currencies) {
    const spent = data.expenses.filter((item) => item.currency === currency).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const earned = data.incomes.filter((item) => item.currency === currency).reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const card = document.createElement('article'); card.className = 'money-card';
    const title = document.createElement('strong'); title.textContent = `${currency} · Balance ${(earned - spent).toFixed(2)}`;
    const detail = document.createElement('small'); detail.textContent = `Ingresos ${earned.toFixed(2)} · Gastos ${spent.toFixed(2)}`;
    card.append(title, detail); box.append(card);
  }
}

function showStatus(message, icon = '♡') { if (numiInstance) numiInstance.setStatus(message, icon); }
function addReplyAction(action) {
  if (!action || action.type !== 'call') return;
  const container = document.querySelector('#chatHistory');
  const link = document.createElement('a'); link.className = 'call-confirm'; link.href = `tel:${action.number}`; link.textContent = `Abrir marcador para ${action.number}`;
  link.addEventListener('click', () => { /* Android mostrará su confirmación habitual para realizar la llamada. */ });
  container.append(link); container.scrollTop = container.scrollHeight;
}

async function submitCommand(value) {
  const input = document.querySelector('#commandInput');
  const command = String(value || input.value).trim();
  if (!command) return;
  input.value = '';
  const send = document.querySelector('#commandForm button[type="submit"]'); send.disabled = true;
  try {
    const result = await router.run(command);
    lastAssistantText = result.message;
    showStatus(result.message.split('\n')[0].slice(0, 100), '♡');
    renderRecords(); addReplyAction(result.action); speak(result.message);
  } catch (error) {
    const message = `Ha ocurrido un error: ${error.message || 'no pude completar la orden'}`;
    lastAssistantText = message; showStatus(message, '⚠');
  } finally { send.disabled = false; }
}

const router = createCommandRouter();

function bindForm(id, handler) {
  document.querySelector(`#${id}`)?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    try {
      await handler(values);
      form.reset();
      const dateField = form.querySelector('input[type="date"]');
      if (dateField && ['eventForm', 'expenseForm', 'incomeForm'].includes(id)) dateField.value = today();
      renderRecords();
    } catch (error) { showStatus(error.message || 'No pude guardar ese registro.', '⚠'); }
  });
}

async function setupPersonalAssistant(numi) {
  numiInstance = numi;
  const panel = document.querySelector('#assistantPanel');
  document.querySelector('#assistantButton').addEventListener('click', () => { panel.hidden = false; activateTab('home'); });
  document.querySelector('#closeAssistant').addEventListener('click', () => { panel.hidden = true; });
  panel.querySelectorAll('[data-tab]').forEach((button) => button.addEventListener('click', () => activateTab(button.dataset.tab)));
  document.querySelector('#openChatFromHome').addEventListener('click', () => activateTab('chat'));
  document.querySelector('#commandForm').addEventListener('submit', (event) => { event.preventDefault(); submitCommand(); });
  document.querySelectorAll('[data-quick]').forEach((button) => button.addEventListener('click', () => submitCommand(button.dataset.quick)));
  document.querySelector('#speakLastButton').addEventListener('click', () => speak(lastAssistantText));
  document.querySelector('#clearChatButton').addEventListener('click', () => { if (confirm('¿Borrar el historial de conversación? Esto no elimina agenda, notas ni memoria.')) dataStore.removeConversationHistory(); });

  bindForm('eventForm', async (values) => {
    const item = dataStore.addEvent(values);
    if (item.time) {
      const scheduled = await scheduleLocalAlert({ id: item.id, title: 'Evento de NUMI', body: item.title, date: item.date, time: item.time });
      dataStore.updateEvent(item.id, { notificationScheduled: scheduled.scheduled, notificationId: scheduled.notificationId || null });
      showStatus(scheduled.scheduled ? 'Evento guardado y notificación programada.' : 'Evento guardado. Activa las notificaciones para recibir avisos.', '♡');
    }
  });
  bindForm('taskForm', async (values) => {
    const item = dataStore.addTask(values);
    if (item.dueDate && item.dueTime) {
      const scheduled = await scheduleLocalAlert({ id: item.id, title: 'Recordatorio de NUMI', body: item.title, date: item.dueDate, time: item.dueTime });
      dataStore.updateTask(item.id, { notificationScheduled: scheduled.scheduled, notificationId: scheduled.notificationId || null });
    }
  });
  bindForm('noteForm', (values) => dataStore.addNote({ ...values, title: values.title || 'Nota' }));
  bindForm('expenseForm', (values) => dataStore.addExpense({ ...values, date: values.date || today() }));
  bindForm('incomeForm', (values) => dataStore.addIncome({ ...values, date: values.date || today() }));
  bindForm('shoppingForm', (values) => dataStore.addShoppingItem(values));
  bindForm('habitForm', (values) => dataStore.addHabit(values));
  bindForm('goalForm', (values) => dataStore.addGoal(values));
  bindForm('memoryForm', (values) => dataStore.addMemory(values));
  bindForm('journalForm', (values) => dataStore.addJournalEntry(values));

  document.querySelectorAll('[data-task-filter]').forEach((button) => button.addEventListener('click', () => {
    taskFilter = button.dataset.taskFilter;
    document.querySelectorAll('[data-task-filter]').forEach((entry) => entry.classList.toggle('active', entry === button));
    renderRecords();
  }));

  const preferences = getPreferences();
  for (const formId of ['eventForm', 'expenseForm', 'incomeForm']) { const dateInput = document.querySelector(`#${formId} input[type="date"]`); if (dateInput) dateInput.value = today(); }
  document.querySelector('#voiceResponsesSetting').checked = preferences.voiceResponses;
  document.querySelector('#onlineContextSetting').checked = preferences.onlinePersonalContext;
  document.querySelector('#voiceResponsesSetting').addEventListener('change', (event) => updatePreferences({ voiceResponses: event.target.checked }));
  document.querySelector('#onlineContextSetting').addEventListener('change', (event) => updatePreferences({ onlinePersonalContext: event.target.checked }));
  const aiConfigured = router.onlineAvailable;
  document.querySelector('#aiStatusText').textContent = aiConfigured ? 'Hay un endpoint configurado. Las consultas generales se enviarán a tu backend de IA.' : 'La IA online no está configurada. Todas las funciones locales continúan disponibles.';
  try { document.querySelector('#aiEndpointInput').value = localStorage.getItem('numi.ai.endpoint') || ''; } catch {}
  document.querySelector('#aiEndpointForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const value = document.querySelector('#aiEndpointInput').value.trim();
    const accepted = router.configureEndpoint(value);
    document.querySelector('#aiStatusText').textContent = accepted ? 'Endpoint HTTPS guardado. Las preguntas generales pueden usar la IA online.' : 'Endpoint borrado o inválido. Usa una dirección HTTPS (o localhost durante pruebas).';
    document.querySelector('#connectionIndicator').textContent = accepted ? '● Híbrido' : '● Local';
    document.querySelector('#connectionIndicator').classList.toggle('is-online', accepted);
  });
  document.querySelector('#connectionIndicator').textContent = aiConfigured ? '● Híbrido' : '● Local';
  document.querySelector('#connectionIndicator').classList.toggle('is-online', aiConfigured);

  document.querySelector('#exportBackupButton').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(dataStore.exportBackup(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `NUMI-copia-${today()}.json`; anchor.click(); URL.revokeObjectURL(url);
    showStatus('Copia de seguridad preparada.', '♡');
  });
  document.querySelector('#importBackupButton').addEventListener('click', () => document.querySelector('#importBackupInput').click());
  document.querySelector('#importBackupInput').addEventListener('change', async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      if (!confirm('Importar esta copia reemplazará los registros personales que tienes actualmente en NUMI. ¿Deseas continuar?')) return;
      dataStore.importBackup(JSON.parse(await file.text())); showStatus('Copia de seguridad importada.', '♡');
    }
    catch (error) { showStatus(`No pude importar la copia: ${error.message}`, '⚠'); }
    finally { event.target.value = ''; renderRecords(); }
  });
  document.querySelector('#clearConversationButton').addEventListener('click', () => {
    if (confirm('¿Borrar todas las conversaciones guardadas?')) { dataStore.removeConversationHistory(); lastAssistantText = ''; }
  });
  document.querySelector('#clearPersonalDataButton').addEventListener('click', async () => {
    if (confirm('Esto borrará agenda, tareas, notas, gastos, ingresos, listas, hábitos, metas, recuerdos, diario y conversaciones. ¿Continuar?')) {
      await cancelAllLocalAlerts().catch(() => {}); dataStore.clearPersonalData(); updatePreferences({ onlinePersonalContext: false }); document.querySelector('#onlineContextSetting').checked = false; showStatus('Tus datos personales locales se han borrado y el envío de contexto personal quedó desactivado.', '♡');
    }
  });

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const voice = document.querySelector('#voiceButton');
  if (voice && SpeechRecognition) {
    voice.addEventListener('click', () => {
      if (recognitionInstance) { recognitionInstance.stop(); return; }
      try {
        const recognition = new SpeechRecognition(); recognitionInstance = recognition;
        recognition.lang = 'es-ES'; recognition.interimResults = false; recognition.maxAlternatives = 1; recognition.continuous = false;
        voice.disabled = true; voice.textContent = '…';
        recognition.onresult = (event) => { const transcript = event.results?.[0]?.[0]?.transcript; if (transcript) submitCommand(transcript); };
        recognition.onerror = (event) => showStatus(event.error === 'not-allowed' ? 'Permite el micrófono para dictar.' : 'No pude reconocer la voz. Puedes escribir tu mensaje.', 'ℹ');
        recognition.onend = () => { recognitionInstance = null; voice.disabled = false; voice.textContent = '🎙'; };
        recognition.start();
      } catch (error) { recognitionInstance = null; voice.disabled = false; voice.textContent = '🎙'; showStatus('El reconocimiento de voz no está disponible en este momento.', 'ℹ'); }
    });
  } else if (voice) { voice.disabled = true; voice.title = 'El reconocimiento de voz no está disponible en este WebView.'; voice.textContent = '×'; }

  const notificationStatus = await checkNotificationAvailability().catch(() => ({ native: false }));
  if (notificationStatus.native && !notificationStatus.available) {
    document.querySelector('#notificationStatusText').textContent = 'Las notificaciones no están permitidas todavía. Actívalas en los permisos de Android para recibir avisos con NUMI cerrada.';
  }
  renderRecords();
  subscribe(renderRecords);
}

async function boot() {
  try {
    await loadCharacter();
    const numi = createNumi();
    attachTouchInteractions(numi);
    attachPhoneSensors(numi);
    startIdleBehaviors(numi);
    await setupPersonalAssistant(numi);
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('[NUMI] No se pudo registrar el modo sin conexión:', error)));
    }
    document.documentElement.dataset.numiReady = 'true';
  } catch (error) {
    console.error('[NUMI] Error al iniciar:', error);
    const status = document.querySelector('#statusText');
    if (status) status.textContent = 'No pude iniciar correctamente. Comprueba que estén presentes los archivos de NUMI.';
  }
}

boot();
