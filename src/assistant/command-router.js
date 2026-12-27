import { parseIntents } from './intent-parser.js';
import { dataStore, getPreferences } from '../data/store.js';
import { createOnlineProvider } from './online-provider.js';
import { scheduleLocalAlert } from '../platform/notifications.js';

const metaEndpoint = document.querySelector('meta[name="numi-ai-endpoint"]')?.content || '';
let savedEndpoint = '';
try { savedEndpoint = localStorage.getItem('numi.ai.endpoint') || ''; } catch {}
const onlineProvider = createOnlineProvider({ endpoint: savedEndpoint || metaEndpoint });
const localDateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dateLabel = (value) => {
  if (!value) return 'sin fecha';
  const [y, m, d] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m - 1, d));
};
const findByQuery = (items, query) => {
  const normalized = String(query || '').toLowerCase().trim();
  if (!normalized) return items.find((item) => !item.done);
  return items.find((item) => String(item.title || item.name || '').toLowerCase().includes(normalized));
};

function offlineFallback(text) {
  const s = text.toLowerCase();
  if (/\b(cómo estás|como estas|qué tal|que tal)\b/.test(s)) return '¡Estoy muy bien! Me gusta que vengas a conversar conmigo. Todavía estoy aprendiendo a hacer más cosas, pero ya puedo ayudarte con tu organización.';
  if (/\b(gracias|muchas gracias)\b/.test(s)) return '¡De nada! Para eso estoy. ♡';
  if (/\b(adiós|adios|hasta luego|nos vemos)\b/.test(s)) return '¡Hasta luego! Aquí estaré cuando me necesites. ♡';
  return 'Todavía no tengo conectada la inteligencia avanzada para responder a cualquier tema. Pero sí puedo gestionar tu agenda, recordatorios, notas, memoria, compras, hábitos, metas y finanzas. Escribe «ayuda» para ver ejemplos.';
}

async function createAlert(record, kind) {
  let scheduled;
  try {
    scheduled = await scheduleLocalAlert({
      id: record.id,
      title: kind === 'alarm' ? 'Alarma de NUMI' : 'Recordatorio de NUMI',
      body: record.label || record.title || 'Tienes algo pendiente.',
      date: record.date || record.dueDate,
      time: record.time || record.dueTime
    });
  } catch (error) {
    scheduled = { scheduled: false, reason: 'schedule-failed', error: error.message };
  }
  if (kind === 'alarm') dataStore.updateAlarm(record.id, { scheduled: scheduled.scheduled, notificationId: scheduled.notificationId || null, scheduleReason: scheduled.reason || null });
  if (kind === 'task') dataStore.updateTask(record.id, { notificationScheduled: scheduled.scheduled, notificationId: scheduled.notificationId || null });
  if (kind === 'event') {
    const all = dataStore.getAll();
    const latest = all.events.find((item) => item.id === record.id);
    if (latest) dataStore.updateEvent(record.id, { notificationScheduled: scheduled.scheduled, notificationId: scheduled.notificationId || null });
  }
  return scheduled;
}

function summarizeFinance() {
  const { expenses, incomes } = dataStore.getAll();
  const total = (items) => items.reduce((map, item) => {
    map[item.currency] = (map[item.currency] || 0) + Number(item.amount || 0);
    return map;
  }, {});
  const spent = total(expenses);
  const earned = total(incomes);
  const currencies = [...new Set([...Object.keys(spent), ...Object.keys(earned)])];
  if (!currencies.length) return 'Todavía no tienes ingresos ni gastos registrados. Puedes decirme «Gasté 15 USD en comida» o «Recibí 200 CUP».';
  return currencies.map((currency) => `${currency}: ingresos ${Number(earned[currency] || 0).toFixed(2)}, gastos ${Number(spent[currency] || 0).toFixed(2)}, diferencia ${(Number(earned[currency] || 0) - Number(spent[currency] || 0)).toFixed(2)}`).join(' · ');
}

function listItems(intent) {
  const data = dataStore.getAll();
  const items = data[intent.collection] || [];
  if (intent.collection === 'day') {
    const events = data.events.filter((item) => item.date === intent.date).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const tasks = data.tasks.filter((item) => !item.done && item.dueDate === intent.date).sort((a, b) => (a.dueTime || '').localeCompare(b.dueTime || ''));
    const alarms = data.alarms.filter((item) => item.date === intent.date);
    const lines = [
      ...events.map((item) => `Evento: ${item.title}${item.time ? ` a las ${item.time}` : ''}`),
      ...tasks.map((item) => `Pendiente: ${item.title}${item.dueTime ? ` a las ${item.dueTime}` : ''}`),
      ...alarms.map((item) => `Alarma: ${item.label} a las ${item.time}`)
    ];
    return lines.length ? `Para el ${dateLabel(intent.date)} tienes: ${lines.join('; ')}.` : `No tienes eventos, tareas ni alarmas para el ${dateLabel(intent.date)}.`;
  }
  if (intent.collection === 'events') {
    const matches = items.filter((item) => item.date === intent.date).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    return matches.length ? `Para el ${dateLabel(intent.date)} tienes: ${matches.map((x) => `${x.title}${x.time ? ` a las ${x.time}` : ''}`).join('; ')}.` : `No tienes eventos guardados para el ${dateLabel(intent.date)}.`;
  }
  if (intent.collection === 'tasks') {
    const pending = items.filter((item) => !item.done);
    return pending.length ? `Tienes ${pending.length} tareas pendientes: ${pending.slice(0, 8).map((x) => `${x.title}${x.dueDate ? ` (${dateLabel(x.dueDate)})` : ''}`).join('; ')}.` : '¡No tienes tareas pendientes!';
  }
  if (intent.collection === 'shopping') {
    const pending = items.filter((item) => !item.done);
    return pending.length ? `En tu lista de compras tienes: ${pending.map((x) => `${x.name}${x.quantity ? ` (${x.quantity})` : ''}`).join(', ')}.` : 'Tu lista de compras está vacía. ¡Qué bien!';
  }
  if (intent.collection === 'memories') return items.length ? `Recuerdo lo siguiente: ${items.slice(0, 12).map((x) => x.text).join('; ')}.` : 'Todavía no me has pedido guardar recuerdos permanentes. Puedes decir «Recuerda que prefiero…».';
  if (intent.collection === 'habits') return items.length ? `Tus hábitos son: ${items.map((x) => x.title).join(', ')}.` : 'Todavía no has creado hábitos.';
  if (intent.collection === 'goals') return items.length ? `Tus objetivos son: ${items.map((x) => `${x.title} (${x.progress || 0}%)`).join('; ')}.` : 'Todavía no tienes objetivos registrados.';
  return items.length ? `Tienes ${items.length} registros.` : 'Todavía no hay registros.';
}

async function runOne(intent) {
  if (intent.type === 'greeting') return { message: '¡Hola! ♡ Me alegra que estés aquí. ¿Qué hacemos hoy?' };
  if (intent.type === 'help') return { message: 'Puedes decirme, por ejemplo:\n• «Recuérdame llamar a Ana mañana a las 10».\n• «Tengo una cita el viernes a las 8:30».\n• «Pon una alarma mañana a las 7».\n• «Anota que debo revisar el documento».\n• «Recuerda que mi color favorito es el verde».\n• «Añade leche a la lista de compras».\n• «Crea el hábito de caminar».\n• «Mi objetivo es ahorrar para un viaje».\n• «Gasté 12 USD en comida».\n• «Recibí 200 CUP».\n• «Escribe en mi diario: hoy fue un buen día».\nTambién puedes consultar «qué tengo mañana», «resumen del día», «mis tareas», «qué recuerdas de mí» o «resumen de mis gastos».' };
  if (intent.type === 'list') return { message: listItems(intent) };
  if (intent.type === 'finance-summary') return { message: summarizeFinance() };
  if (intent.type === 'task' && intent.title) {
    const task = dataStore.addTask(intent);
    let alertText = '';
    if (task.dueDate && task.dueTime) {
      const scheduled = await createAlert(task, 'task');
      alertText = scheduled.scheduled ? ' También programé una notificación en este teléfono.' : ' El recordatorio quedó guardado; para avisarte con la app cerrada hay que permitir notificaciones en Android.';
    }
    return { message: `He guardado el recordatorio: ${task.title}.${task.dueDate ? ` Para el ${dateLabel(task.dueDate)}${task.dueTime ? ` a las ${task.dueTime}` : ''}.` : ''}${alertText}`, item: task };
  }
  if (intent.type === 'complete-task') {
    const task = findByQuery(dataStore.getAll().tasks, intent.query);
    if (!task) return { message: `No encontré una tarea pendiente que coincida con «${intent.query}».` };
    dataStore.updateTask(task.id, { done: true, completedAt: new Date().toISOString() });
    return { message: `¡Muy bien! He marcado «${task.title}» como completada. ♡` };
  }
  if (intent.type === 'note') { const item = dataStore.addNote({ text: intent.text }); return { message: 'He guardado tu nota. Puedes verla en la sección Notas.', item }; }
  if (intent.type === 'memory') { const item = dataStore.addMemory({ text: intent.text }); return { message: `Lo guardaré en mi memoria: «${item.text}». Puedes consultarlo o eliminarlo cuando quieras.`, item }; }
  if (intent.type === 'expense' || intent.type === 'income') {
    if (!(intent.amount > 0)) return { message: `No pude identificar la cantidad. Prueba: «${intent.type === 'income' ? 'Recibí' : 'Gasté'} 12 ${intent.currency || 'USD'} en comida».` };
    const payload = { amount: intent.amount, currency: intent.currency, description: intent.description };
    const item = intent.type === 'income' ? dataStore.addIncome(payload) : dataStore.addExpense(payload);
    return { message: `He registrado ${intent.type === 'income' ? 'un ingreso' : 'un gasto'} de ${item.amount} ${item.currency}. ${summarizeFinance()}`, item };
  }
  if (intent.type === 'event') {
    const item = dataStore.addEvent(intent);
    let notice = '';
    if (item.time) {
      const scheduled = await createAlert(item, 'event');
      notice = scheduled.scheduled ? ' También programé una notificación.' : ' El evento está guardado; las notificaciones deben estar permitidas para avisarte cuando NUMI esté cerrada.';
    }
    return { message: `He guardado «${item.title}» para el ${dateLabel(item.date)}${item.time ? ` a las ${item.time}` : ''}.${notice}`, item };
  }
  if (intent.type === 'alarm') {
    if (!intent.time) return { message: '¿A qué hora? Por ejemplo: «Pon una alarma mañana a las 7:30».' };
    const item = dataStore.addAlarm({ label: intent.label, date: intent.date, time: intent.time });
    const scheduled = await createAlert(item, 'alarm');
    if (scheduled.scheduled) return { message: `¡Listo! Programé una notificación de NUMI para el ${dateLabel(item.date)} a las ${item.time}.${scheduled.exact === false ? ' Android no autorizó la hora exacta, así que podría llegar con retraso.' : ''}` , item };
    const reason = scheduled.reason === 'permission-denied' ? 'No concediste permiso para mostrar notificaciones.' : 'La alerta está guardada, pero esta versión no ha podido programar notificaciones nativas en este entorno.';
    return { message: `He guardado la alarma para el ${dateLabel(item.date)} a las ${item.time}, pero todavía no puedo garantizar que suene: ${reason}`, item };
  }
  if (intent.type === 'shopping') { const item = dataStore.addShoppingItem({ name: intent.name }); return { message: `Añadí «${item.name}» a tu lista de compras.`, item }; }
  if (intent.type === 'habit') { const item = dataStore.addHabit({ title: intent.title }); return { message: `He creado el hábito «${item.title}». Puedes marcarlo cada día en Hábitos.`, item }; }
  if (intent.type === 'goal') { const item = dataStore.addGoal({ title: intent.title, targetDate: intent.targetDate }); return { message: `He guardado tu objetivo: «${item.title}». ¡Vamos paso a paso!`, item }; }
  if (intent.type === 'journal') { const item = dataStore.addJournalEntry({ text: intent.text }); return { message: 'He guardado esta entrada en tu diario personal.', item }; }
  if (intent.type === 'call') return { message: `Puedo abrir el marcador para el número ${intent.number}. Confirma tocando el botón de llamada.`, action: { type: 'call', number: intent.number } };
  if (intent.type === 'call-contact') return { message: `Todavía no tengo acceso a tu agenda de contactos. Para preparar la llamada a ${intent.contact}, dime su número o usa el marcador del teléfono.` };
  return null;
}

export function createCommandRouter() {
  return {
    get onlineAvailable() { return onlineProvider.available; },
    configureEndpoint(value) {
      const accepted = onlineProvider.setEndpoint(value);
      if (accepted) { try { localStorage.setItem('numi.ai.endpoint', String(value).trim()); } catch {} }
      else { try { localStorage.removeItem('numi.ai.endpoint'); } catch {} }
      return accepted;
    },
    async run(text) {
      const raw = String(text || '').trim();
      if (!raw) return { message: 'Te escucho. ¿Qué necesitas?' };
      dataStore.addConversation({ role: 'user', text: raw });
      const intents = parseIntents(raw);
      const results = [];
      for (const intent of intents) {
        const result = await runOne(intent);
        if (result) results.push(result);
      }
      if (results.length) {
        const message = results.map((result) => result.message).join('\n\n');
        dataStore.addConversation({ role: 'assistant', text: message });
        return { ...results[results.length - 1], message, results };
      }
      let message = offlineFallback(raw);
      if (onlineProvider.available) {
        try {
          const all = dataStore.getAll();
          const preferences = getPreferences();
          const context = { personalDataSharingEnabled: Boolean(preferences.onlinePersonalContext) };
          if (preferences.onlinePersonalContext) {
            context.recentConversation = all.conversations.slice(-10).map(({ role, text }) => ({ role, text }));
            const today = localDateKey();
            context.personalSummary = {
              upcomingEvents: all.events.filter((item) => item.date >= today).sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`)).slice(0, 8),
              pendingTasks: all.tasks.filter((item) => !item.done).sort((a, b) => `${a.dueDate || '9999-12-31'} ${a.dueTime || ''}`.localeCompare(`${b.dueDate || '9999-12-31'} ${b.dueTime || ''}`)).slice(0, 12),
              memories: all.memories.slice(0, 12)
            };
          }
          const answer = await onlineProvider.ask(raw, context);
          message = answer.reply;
        } catch (error) {
          message = `${offlineFallback(raw)}\n\nNo pude conectar con la IA online: ${error.message || 'error de conexión'}`;
        }
      }
      dataStore.addConversation({ role: 'assistant', text: message });
      return { message };
    }
  };
}
