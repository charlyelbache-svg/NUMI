# NUMI 0.4 — Arquitectura funcional

## 1. Enfoque

Sistema híbrido: funciones personales esenciales en el dispositivo y un adaptador para IA avanzada online. Los módulos de agenda, tareas, notas, finanzas, compras, hábitos, metas, memoria y diario no dependen del servidor de IA.

## 2. Módulos

- `src/core/numi.js`: comportamiento de la mascota y estados emocionales. Se conserva sin reescribir su lógica de interacciones.
- `src/interactions/`: interacción táctil y sensores del teléfono.
- `src/data/store.js`: almacenamiento local versionado, validación básica de colecciones, preferencias, exportación e importación.
- `src/assistant/intent-parser.js`: reconocimiento de órdenes en español, fechas/horas y órdenes compuestas.
- `src/assistant/command-router.js`: resolución de órdenes y coordinación de módulos locales/online.
- `src/assistant/online-provider.js`: cliente HTTPS con tiempo límite; la credencial del proveedor permanece en el backend.
- `src/platform/notifications.js`: adaptador de notificaciones locales Capacitor.
- `src/main.js`: interfaz, voz, formularios, listas y renderizado.

## 3. Datos locales

Colecciones: `events`, `tasks`, `notes`, `expenses`, `incomes`, `alarms`, `shopping`, `habits`, `goals`, `memories`, `journal`, `conversations`.

La clave de almacenamiento pasa a `numi.personal-data.v2`. Al iniciar, se intenta migrar automáticamente el contenido antiguo de `numi.personal-data.v1`. La memoria permanente requiere una orden explícita del usuario. Las respuestas y preguntas del chat se registran localmente para mostrar el historial.

## 4. Privacidad online

El endpoint puede configurarse en Ajustes y se guarda localmente. Solo se aceptan direcciones HTTPS, excepto `localhost`/`127.0.0.1` para pruebas. Por defecto, el backend recibe el mensaje actual sin registros personales ni conversación anterior. Si el usuario activa `Permitir contexto personal a la IA online`, se pueden enviar los últimos mensajes, eventos próximos, tareas pendientes y recuerdos guardados.

Contrato HTTP:

```json
{
  "message": "texto del usuario",
  "context": {
    "personalDataSharingEnabled": false
  }
}
```

Respuesta esperada:

```json
{ "reply": "respuesta de la IA" }
```

## 5. Notificaciones y alarmas

`@capacitor/local-notifications` programa avisos dentro de NUMI. El plugin necesita permisos de notificaciones; Android 12+ puede exigir permiso especial para alarmas exactas. El manifiesto se modifica después de crear `android/`, mediante `scripts/patch-android.mjs`. La notificación no es una alarma creada en la aplicación Reloj. Si Android no permite precisión exacta, la entrega puede ser inexacta.

## 6. Reconocimiento y voz

`SpeechRecognition` se utiliza únicamente si el navegador/WebView lo expone. `SpeechSynthesis` lee las respuestas si está disponible y el ajuste de voz está activado. No existe escucha permanente en segundo plano.

## 7. Límites conocidos de 0.4

- El backend de IA no está incluido ni configurado por defecto.
- Sin búsqueda de contactos nativa. Para iniciar una llamada se requiere un número y se abre el marcador con `tel:`.
- Sin lector de notificaciones de terceros.
- Los eventos pueden guardar repetición, pero no se han programado instancias recurrentes.
- El parser es heurístico, no un modelo de lenguaje. Órdenes ambiguas o complejas pueden requerir reformulación.
- Los datos locales requieren exportación periódica para evitar pérdida al borrar el almacenamiento de la aplicación.

## 8. Verificación

Catorce pruebas automáticas cubren el analizador de intenciones y el enrutador de comandos. Hay que compilar el bundle y APK y comprobar el funcionamiento de notificaciones, permisos, reconocimiento de voz y voz hablada en un Samsung/Android físico antes de afirmar que están confirmados.
