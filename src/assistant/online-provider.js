// La clave privada de la IA debe permanecer en un backend, nunca dentro de la APK.
function normalizeEndpoint(value) {
  const endpoint = String(value || '').trim();
  if (!endpoint) return '';
  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) return '';
    return url.toString();
  } catch { return ''; }
}

export function createOnlineProvider({ endpoint = '', timeoutMs = 25000 } = {}) {
  let safeEndpoint = normalizeEndpoint(endpoint);
  return {
    get available() { return Boolean(safeEndpoint); },
    setEndpoint(value) { safeEndpoint = normalizeEndpoint(value); return Boolean(safeEndpoint); },
    async ask(message, context = {}) {
      if (!safeEndpoint) throw new Error('Configura un endpoint HTTPS seguro de IA.');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(safeEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, context }),
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`El servicio de IA respondió ${response.status}.`);
        const payload = await response.json();
        const reply = typeof payload === 'string' ? payload : payload?.reply || payload?.message || payload?.text;
        if (!reply || typeof reply !== 'string') throw new Error('El servicio de IA devolvió una respuesta no reconocida.');
        return { reply: reply.slice(0, 12000), raw: payload };
      } finally { clearTimeout(timeout); }
    }
  };
}
