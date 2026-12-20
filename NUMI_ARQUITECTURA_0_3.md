# NUMI 0.3 — Núcleo híbrido (primera base modular)

## Incluye en esta entrega
- `src/data/store.js`: persistencia local de eventos, tareas, notas, gastos y registros de alarma en localStorage.
- `src/assistant/intent-parser.js`: reconocimiento básico de órdenes frecuentes en español (fechas relativas, horas, notas, tareas, eventos, gastos y alarmas).
- `src/assistant/command-router.js`: conecta intenciones con el almacén local.
- `src/assistant/online-provider.js`: interfaz preparada para un backend IA; no contiene claves ni endpoint inventado.
- Panel de NUMI con pestañas Agenda, Tareas, Notas y Gastos, más entrada de órdenes.
- Dictado opcional con Web Speech API cuando el WebView/navegador lo soporte.

## Límites honestos de 0.3
- Los datos se guardan localmente en el dispositivo; no se sincronizan entre dispositivos.
- Los registros llamados “alarma” todavía NO programan una alarma del sistema Android ni garantizan avisos si la app está cerrada.
- El dictado depende del soporte del navegador/WebView y puede requerir conexión. No equivale aún a conversación de voz completa.
- La IA online no está conectada: se necesita diseñar un backend seguro. Nunca incrustar una API key privada en el APK.
- No se realizan llamadas telefónicas ni se leen notificaciones. Esas funciones requieren permisos e integración nativa Android y confirmaciones del usuario.

## Pruebas
Ejecutar `npm run prepare:web` y el workflow Android existente. Probar en el teléfono: crear un evento, tarea, nota y gasto; cerrar y abrir la app para verificar persistencia.
