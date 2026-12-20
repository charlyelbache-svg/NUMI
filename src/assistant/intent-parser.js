const pad=n=>String(n).padStart(2,'0');
export function resolveDate(text, now=new Date()) {
  const s=text.toLowerCase();
  if (/\bpasado mañana\b/.test(s)) { const d=new Date(now); d.setDate(d.getDate()+2); return d.toISOString().slice(0,10); }
  if (/\bmañana\b/.test(s)) { const d=new Date(now); d.setDate(d.getDate()+1); return d.toISOString().slice(0,10); }
  if (/\bhoy\b/.test(s)) return now.toISOString().slice(0,10);
  const names=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  const idx=names.findIndex(n=>s.includes(n));
  if(idx>=0){const d=new Date(now);let delta=(idx-d.getDay()+7)%7;if(delta===0)delta=7;d.setDate(d.getDate()+delta);return d.toISOString().slice(0,10);}
  const iso=s.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/); if(iso)return `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`;
  const short=s.match(/\b(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?\b/);
  if(short){let y=short[3]?Number(short[3]):now.getFullYear();if(y<100)y+=2000;return `${y}-${pad(short[2])}-${pad(short[1])}`;}
  return now.toISOString().slice(0,10);
}
function getTime(s){const m=s.match(/\b(?:a las?\s*)?(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?\b/i);if(!m)return '';let h=Number(m[1]),min=Number(m[2]||0);if(m[3]&&/p/i.test(m[3])&&h<12)h+=12;if(m[3]&&/a/i.test(m[3])&&h===12)h=0;if(h>23||min>59)return '';return `${pad(h)}:${pad(min)}`;}
export function parseIntent(input, now=new Date()) {
  const raw=String(input||'').trim(), s=raw.toLowerCase(); if(!s)return {type:'empty'};
  if(/\b(qué tengo|que tengo|agenda|eventos|citas)\b/.test(s))return {type:'list',collection:'events',date:resolveDate(s,now)};
  if(/\b(pon|programa|crea|establece).{0,25}\balarma\b|\bdespiértame\b|\bdespertame\b/.test(s))return {type:'alarm',label:(raw.replace(/.*?\b(?:alarma|despiértame|despertame)\b/i,'').replace(/\b(?:mañana|pasado mañana|hoy|el lunes|el martes|el miércoles|el jueves|el viernes|el sábado|el domingo)\b/ig,'').replace(/\ba las?\s*\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?/ig,'').trim()||'Alarma'),date:resolveDate(s,now),time:getTime(s)};
  if(/\b(recuérdame|recuerdame|recordatorio|no olvides)\b/.test(s))return {type:'task',title:raw.replace(/^(recuérdame|recuerdame|recordatorio|no olvides)\s*/i,'').replace(/\b(?:mañana|pasado mañana|hoy|el lunes|el martes|el miércoles|el jueves|el viernes|el sábado|el domingo)\b/ig,'').trim(),dueDate:resolveDate(s,now)};
  if(/(?:^|\s)(gasté|gaste|pagué|pague|compré|compre|gasto)(?=\s|$)/.test(s)) {const m=s.match(/(?:\$\s*|\b)(\d+(?:[.,]\d{1,2})?)\s*(?:dólares|dolares|usd|eur|euros)?/);return {type:'expense',amount:m?Number(m[1].replace(',','.')):null,currency:/eur|euro/.test(s)?'EUR':'USD',description:raw};}
  if(/\b(anota|apunta|guarda|nota)\b/.test(s))return {type:'note',text:raw.replace(/^(anota|apunta|guarda|nota)\s*/i,'').trim()||raw};
  if(/\b(tengo|hay|pon|agrega|añade|anota).{0,50}\b(cita|reunión|cumpleaños|evento)\b/.test(s))return {type:'event',title:raw,date:resolveDate(s,now),time:getTime(s)};
  return {type:'unknown',text:raw};
}
