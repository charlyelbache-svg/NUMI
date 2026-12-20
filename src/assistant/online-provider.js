// Adaptador deliberadamente sin claves incrustadas. La IA online se conectará
// después a un backend seguro; nunca guardar una API key privada dentro de la APK.
export function createOnlineProvider({ endpoint = '' } = {}) {
  return {
    get available() { return Boolean(endpoint); },
    async ask(message, context = {}) {
      if (!endpoint) throw new Error('La IA online todavía no está configurada.');
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,context})});
      if(!response.ok)throw new Error(`Servicio IA respondió ${response.status}`);
      return response.json();
    }
  };
}
