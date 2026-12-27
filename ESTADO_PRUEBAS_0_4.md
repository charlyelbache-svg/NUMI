# Estado de comprobación — NUMI 0.4

## Comprobado en este entorno

- 14 pruebas automáticas: `node --test tests/*.test.js` (todas aprobadas).
- Sintaxis de todos los módulos JS/MJS de `src/`, `scripts/` y `tests/`, más `vite.config.js`.
- Estructura JSON de la configuración y manifiesto en la revisión previa.
- El código existente de la mascota, interacciones táctiles, sensores y comportamiento idle se mantiene separado y sin reescrituras de su lógica.

## Pendiente de comprobar

- `npm install` no terminó en este entorno por tiempo de espera de acceso al registro de paquetes; por eso no se pudo ejecutar `npm run prepare:web` ni producir aquí un APK verificable.
- Compilación Vite/Capacitor/Gradle en GitHub Actions.
- Instalación y ejecución en un Android físico.
- Permisos y entrega de notificaciones en pantalla apagada, modo ahorro y después de reiniciar el teléfono.
- Disponibilidad real de reconocimiento y síntesis de voz en el WebView del dispositivo.
- Conexión con el backend de IA online.

## Límites funcionales conocidos

- La IA online requiere configurar un backend HTTPS compatible con el contrato JSON documentado; no se incluye ni se incrusta una clave privada.
- Las notificaciones de NUMI no son alarmas creadas en la aplicación Reloj de Android. La precisión depende de los permisos del sistema.
- Todavía no hay acceso nativo a contactos, lectura de notificaciones de otras aplicaciones, escucha continua en segundo plano, ni memoria semántica automática.
- La repetición de eventos se guarda como preferencia, pero no genera aún una serie de avisos recurrentes.
