const pad = (n) => String(n).padStart(2, '0');
const localISODate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const NUMBER_WORDS = { una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12 };

export function resolveDate(text, now = new Date()) {
  const source = String(text || '').toLowerCase();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (/\bpasado mañana\b/.test(source)) { base.setDate(base.getDate() + 2); return localISODate(base); }
  if (/\bmañana\b/.test(source)) { base.setDate(base.getDate() + 1); return localISODate(base); }
  const relativeDays = source.match(/\b(?:en|dentro de)\s+(\d{1,2})\s+días?\b/);
  if (relativeDays) { base.setDate(base.getDate() + Math.min(365, Number(relativeDays[1]))); return localISODate(base); }
  if (/\b(la semana que viene|la próxima semana|la proxima semana)\b/.test(source)) { base.setDate(base.getDate() + 7); return localISODate(base); }
  if (/\b(hoy|esta tarde|esta noche)\b/.test(source)) return localISODate(base);
  const weekday = WEEKDAYS.findIndex((name) => new RegExp(`\\b${name}\\b`).test(source));
  if (weekday >= 0) {
    let delta = (weekday - base.getDay() + 7) % 7;
    if (delta === 0 || /\b(próximo|proximo|que viene)\b/.test(source)) delta += 7;
    base.setDate(base.getDate() + delta);
    return localISODate(base);
  }
  const iso = source.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) {
    const candidate = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return candidate.getFullYear() === Number(iso[1]) && candidate.getMonth() === Number(iso[2]) - 1 && candidate.getDate() === Number(iso[3]) ? localISODate(candidate) : localISODate(base);
  }
  const short = source.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/);
  if (short) {
    let year = short[3] ? Number(short[3]) : now.getFullYear();
    if (year < 100) year += 2000;
    const candidate = new Date(year, Number(short[2]) - 1, Number(short[1]));
    if (candidate.getFullYear() === year && candidate.getMonth() === Number(short[2]) - 1 && candidate.getDate() === Number(short[1])) return localISODate(candidate);
  }
  return localISODate(base);
}

export function extractTime(text) {
  const source = String(text || '').toLowerCase();
  let match = source.match(/\b(?:a\s+las?\s*)?(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)\b/i);
  if (!match) match = source.match(/\ba\s+las?\s+(\d{1,2})(?::(\d{2}))?(?:\s+de\s+la\s+(mañana|tarde|noche))?/i);
  if (!match) {
    const word = source.match(/\ba\s+las?\s+(una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+de\s+la\s+(mañana|tarde|noche))?/);
    if (word) match = [word[0], String(NUMBER_WORDS[word[1]]), '00', word[2] || ''];
  }
  if (!match) return '';
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const period = match[3] || '';
  if ((/p/i.test(period) || /tarde|noche/.test(period)) && hour < 12) hour += 12;
  if ((/a/i.test(period) || /mañana/.test(period)) && hour === 12) hour = 0;
  if (/noche/.test(period) && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return '';
  return `${pad(hour)}:${pad(minute)}`;
}

function hasDateMention(text) {
  const source = String(text || '').toLowerCase();
  return /\b(pasado mañana|mañana|hoy|esta tarde|esta noche|la semana que viene|la próxima semana|la proxima semana|en \d{1,2} días?|dentro de \d{1,2} días?|próximo|proximo|que viene|domingo|lunes|martes|miércoles|jueves|viernes|sábado|20\d{2}-|\d{1,2}[\/.-]\d{1,2})\b/.test(source);
}

function stripDateAndTime(text) {
  return String(text || '').replace(/\b(pasado mañana|mañana|hoy|el próximo|el proximo|la próxima|la proxima|que viene|este|esta|la semana que viene|la próxima semana|la proxima semana|en \d{1,2} días?|dentro de \d{1,2} días?)\b/ig, '')
    .replace(/\b(el\s+)?(domingo|lunes|martes|miércoles|jueves|viernes|sábado)\b/ig, '')
    .replace(/\b20\d{2}-\d{1,2}-\d{1,2}\b/g, '')
    .replace(/\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b/g, '')
    .replace(/\ba\s+las?\s+\d{1,2}(?::\d{2})?\s*(?:a\.?\s*m\.?|p\.?\s*m\.?)?/ig, '')
    .replace(/\ba\s+las?\s+(?:una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b/ig, '')
    .replace(/\bde la (mañana|tarde|noche)\b/ig, '').replace(/\s+/g, ' ').replace(/^[\s,:;.-]+|[\s,:;.-]+$/g, '').trim();
}

function parseSingle(raw, now) {
  const s = raw.toLowerCase();
  if (!s) return { type: 'empty' };
  if (/^(hola|buenos días|buenas tardes|buenas noches|hey|buenas)\b/.test(s)) return { type: 'greeting' };
  if (/^(?:ayuda|comandos|funciones)$|\b(qué puedes hacer|que puedes hacer|qué funciones tienes|que funciones tienes)\b/.test(s)) return { type: 'help' };
  if (/\b(balance|cuánto he gastado|cuanto he gastado|mis finanzas|mis gastos|resumen de (?:mis )?(?:gastos|ingresos|finanzas|dinero))\b/.test(s)) return { type: 'finance-summary' };
  if (/\b(resumen diario|resumen del día|resumen de hoy|resumen de mañana|plan del día|mi día|mi dia)\b/.test(s)) return { type: 'list', collection: 'day', date: resolveDate(s, now) };
  if (/\b(memoria|qué recuerdas de mí|que recuerdas de mi|qué sabes de mí|que sabes de mi)\b/.test(s)) return { type: 'list', collection: 'memories' };
  if (/\b(qué tengo|que tengo|qué hay|que hay)\b/.test(s) && !/\b(guarda|anota|crea|agrega|añade|tengo una cita)\b/.test(s)) return { type: 'list', collection: 'day', date: resolveDate(s, now) };
  if (/\b(agenda|eventos|citas)\b/.test(s) && !/\b(guarda|anota|crea|agrega|añade|tengo una cita)\b/.test(s)) return { type: 'list', collection: 'events', date: resolveDate(s, now) };
  if (/\b(tareas|recordatorios pendientes|qué debo hacer|que debo hacer)\b/.test(s)) return { type: 'list', collection: 'tasks' };
  if (/^(?:lista de compras|(?:muéstrame|muestrame|enséñame|enseñame|ver)\s+(?:(?:mi|la)\s+)?lista de compras)$|\b(qué falta comprar|que falta comprar|qué tengo que comprar|que tengo que comprar)\b/.test(s)) return { type: 'list', collection: 'shopping' };
  if (/\b(mis hábitos|mis habitos|mis metas|mis objetivos)\b/.test(s)) return { type: 'list', collection: /hábito|habito/.test(s) ? 'habits' : 'goals' };

  const done = s.match(/\b(?:marca|marcar|completa|completar|terminé|termine)\b.{0,25}\b(?:tarea|recordatorio)\b\s*(.*)/);
  if (done) return { type: 'complete-task', query: done[1].trim() };

  if (/\b(?:guarda|guárdalo|guardalo|acuérdate|acuerdate|recuerda)\b.{0,20}\b(?:en memoria|que soy|que me gusta|que prefiero|que mi|que tengo)\b/.test(s) || /^recuerda que\b/.test(s) || /^acuérdate de que\b/.test(s) || /^acuerdate de que\b/.test(s)) {
    return { type: 'memory', text: raw.replace(/^(guarda(?:lo)?\s+en\s+memoria|acuérdate(?:\s+de)?|acuerdate(?:\s+de)?|recuerda)\s*(?:que\s*)?/i, '').trim() || raw };
  }
  if (/\b(?:crea|añade|agrega|quiero crear|empieza)\b.{0,25}\b(?:hábito|habito)\b/.test(s)) {
    return { type: 'habit', title: raw.replace(/^.*?\b(?:hábito|habito)\b\s*(?:de\s*)?/i, '').trim() || raw };
  }
  if (/\b(?:mi objetivo es|quiero lograr|crea una meta|añade una meta|agrega una meta)\b/.test(s)) {
    return { type: 'goal', title: raw.replace(/^.*?\b(?:mi objetivo es|quiero lograr|meta)\b\s*/i, '').trim() || raw, targetDate: /\b(mañana|pasado mañana|hoy|lunes|martes|miércoles|jueves|viernes|sábado|domingo|20\d{2}-|\d{1,2}[\/.-]\d{1,2})\b/.test(s) ? resolveDate(s, now) : '' };
  }
  if (/\b(?:lista de compras|añade.{0,45}a la lista de compras|agrega.{0,45}a la lista de compras|añade a la compra|agrega a la compra|compra|necesito comprar|tengo que comprar)\b/.test(s)) {
    const name = raw.replace(/^.*?\b(?:añade|agrega|necesito comprar|tengo que comprar|compra|lista de compras)\b\s*/i, '').replace(/\s+a la lista de compras.*$/i, '').trim();
    return { type: 'shopping', name: name || raw };
  }
  if (/\b(?:diario|escribe en mi diario|anota en mi diario)\b/.test(s)) {
    return { type: 'journal', text: (raw.replace(/^.*?\b(?:escribe en mi diario|anota en mi diario|diario)\b\s*/i, '').replace(/^[:;,\s]+/, '').trim() || raw) };
  }
  if (/(?:^|\s)(?:cobré|cobre|recibí|recibi|me pagaron|ingreso)(?=\s|$)/.test(s)) {
    const after = s.split(/cobré|cobre|recibí|recibi|me pagaron|ingreso/).slice(1).join(' ');
    const amountMatch = after.match(/(?:\$\s*)?(\d+(?:[.,]\d{1,2})?)/);
    return { type: 'income', amount: amountMatch ? Number(amountMatch[1].replace(',', '.')) : null, currency: /\bcup\b|pesos cubanos/.test(s) ? 'CUP' : /\beur|euro/.test(s) ? 'EUR' : 'USD', description: raw };
  }
  if (/(?:^|\s)(?:gasté|gaste|pagué|pague|compré|compre|gasto)(?=\s|$)/.test(s)) {
    const after = s.split(/gasté|gaste|pagué|pague|compré|compre|gasto/).slice(1).join(' ');
    const amountMatch = after.match(/(?:\$\s*)?(\d+(?:[.,]\d{1,2})?)/);
    return { type: 'expense', amount: amountMatch ? Number(amountMatch[1].replace(',', '.')) : null, currency: /\bcup\b|pesos cubanos/.test(s) ? 'CUP' : /\beur|euro/.test(s) ? 'EUR' : 'USD', description: raw };
  }

  if (/\b(?:pon|programa|crea|establece|activa)\b.{0,25}\balarma\b|\bdespiértame\b|\bdespertame\b|\brecuérdame a las\b/.test(s)) {
    const label = raw.replace(/^.*?\b(?:alarma|despiértame|despertame|recuérdame)\b/i, '').trim();
    const time = extractTime(s);
    let date = hasDateMention(s) ? resolveDate(s, now) : localISODate(now);
    if (!hasDateMention(s) && time) {
      const [hour, minute] = time.split(':').map(Number);
      if (hour < now.getHours() || (hour === now.getHours() && minute <= now.getMinutes())) {
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        date = localISODate(tomorrow);
      }
    }
    return { type: 'alarm', label: stripDateAndTime(label) || 'Alarma', date, time };
  }
  if (/\b(tengo|hay|pon|agrega|añade|anota|crea|programa|guarda).{0,65}\b(cita|reunión|reunion|cumpleaños|evento|consulta)\b/.test(s)) {
    return { type: 'event', title: stripDateAndTime(raw.replace(/^.*?\b(?:anota|agrega|añade|crea|programa|guarda)\b\s*/i, '')) || raw, date: resolveDate(s, now), time: extractTime(s), details: raw };
  }
  if (/\b(anota|apunta|guarda|nota)\b/.test(s)) {
    return { type: 'note', text: raw.replace(/^(anota|apunta|guarda|nota)\s*/i, '').trim() || raw };
  }
  if (/\b(recuérdame|recuerdame|recordatorio|no olvides|tengo que|debo)\b/.test(s)) {
    const title = stripDateAndTime(raw.replace(/^(recuérdame|recuerdame|recordatorio|no olvides|tengo que|debo)\s*/i, ''));
    return { type: 'task', title: title || raw, dueDate: hasDateMention(s) ? resolveDate(s, now) : '', dueTime: extractTime(s) };
  }
  const call = s.match(/\b(?:llama|llamar|llámame|llamame)\b.{0,30}\b(\+?[\d\s().-]{7,})/);
  if (call) return { type: 'call', number: call[1].replace(/[^\d+]/g, '') };
  const callContact = raw.match(/\b(?:llama|llamar|llámame|llamame)\s+(?:a|al)\s+([\p{L}][\p{L} .'-]{1,50})/iu);
  if (callContact) return { type: 'call-contact', contact: stripDateAndTime(callContact[1]) };
  return { type: 'unknown', text: raw };
}

export function parseIntents(input, now = new Date()) {
  const raw = String(input || '').trim();
  if (!raw) return [{ type: 'empty' }];
  const segments = raw.split(/(?:;|\s+(?:y además|y también|además|también)\s+|\.\s+(?=(?:también|además|recuérdame|recuerdame|anota|guarda|pon|programa|crea)\b))/i).map((part) => part.trim()).filter(Boolean);
  if (segments.length > 1) {
    const parsed = segments.map((segment) => parseSingle(segment, now)).filter((intent) => !['unknown', 'empty'].includes(intent.type));
    if (parsed.length > 1) return parsed;
  }
  return [parseSingle(raw, now)];
}

export function parseIntent(input, now = new Date()) { return parseIntents(input, now)[0]; }
