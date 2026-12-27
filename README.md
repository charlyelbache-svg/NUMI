# NUMI 0.4 — asistente personal híbrido

NUMI combina la mascota virtual existente con un núcleo de asistencia personal. Esta versión amplía las herramientas locales y prepara la integración de IA online sin incluir claves privadas en el APK.

## Qué incorpora esta versión

### Funciones locales
- Agenda de eventos con fecha, hora, ubicación, detalles y selección de repetición.
- Tareas y recordatorios con prioridad, fecha y hora; permite marcarlos como completados.
- Alarmas y avisos locales mediante notificaciones de Android cuando se instala como aplicación Capacitor y se conceden los permisos.
- Notas categorizadas.
- Control de gastos e ingresos separado por moneda.
- Lista de compras con productos marcados como comprados.
- Seguimiento sencillo de hábitos.
- Metas con progreso manual.
- Memoria personal explícita: NUMI guarda lo que se le pide recordar, no todo lo que se habla.
- Diario personal.
- Historial local de conversaciones.
- Copia de seguridad e importación/exportación JSON.
- Reconocimiento de órdenes en español, fechas relativas, horas y algunas órdenes encadenadas.

### Voz
- Dictado de órdenes cuando el WebView del dispositivo ofrece Speech Recognition.
- Lectura de respuestas mediante Speech Synthesis cuando Android/navegador ofrece una voz española.
- La voz de respuesta se puede desactivar en Ajustes.

### IA online
- Adaptador configurable para un endpoint HTTPS.
- El backend debe responder JSON con una propiedad `reply` de texto (también acepta `message` o `text`).
- La clave del proveedor de IA debe guardarse en el backend, jamás en el código de NUMI ni en la APK.
- El envío de agenda, tareas, recuerdos y conversación previa está desactivado por defecto. Solo se comparte contexto personal adicional si el usuario activa expresamente la opción de Ajustes.

## Comandos de ejemplo

- `Recuérdame llamar a Ana mañana a las 10`.
- `Recuérdame comprar pan` (sin asignar una fecha inventada).
- `Pon una alarma a las 7` (si esa hora ya pasó hoy, propone la próxima ocurrencia).
- `Pon una alarma mañana a las 7:30`.
- `Tengo una cita el viernes a las 8:30`.
- `Anota una idea para el proyecto`.
- `Recuerda que mi cumpleaños es el 12 de junio`.
- `Añade leche a la lista de compras`.
- `Crea el hábito de caminar 30 minutos`.
- `Mi objetivo es ahorrar para un viaje`.
- `Gasté 12 USD en comida`.
- `Recibí 200 CUP por un trabajo`.
- `Escribe en mi diario: hoy fue un buen día`.
- `Recuérdame llamar a mi hermano mañana a las 10. También anota que debo hablar del viaje`.

También entiende consultas como `¿Qué tengo mañana?`, `mis tareas`, `lista de compras`, `¿qué recuerdas de mí?` y `resumen de mis gastos`.

## Compilar para Android

Requisitos: Node.js 22, Java 21 y Android SDK. En la carpeta del proyecto:

```bash
npm install
npm test
npm run prepare:web
npx cap add android   # solo la primera vez
node scripts/patch-android.mjs
npx cap sync android
```

Después se puede compilar desde Android Studio o con Gradle:

```bash
cd android
./gradlew assembleDebug
```

El flujo de GitHub Actions hace estos pasos y publica el APK debug como artefacto. Cada vez que se añada o cambie un plugin de Capacitor, hay que ejecutar `npx cap sync android`.

## Notificaciones: límites importantes

NUMI usa notificaciones locales de Android. No crea ni modifica alarmas dentro de la aplicación Reloj del teléfono. Android 13 o posterior requiere permiso de notificaciones. Para horarios exactos en Android 12 o posterior también interviene el acceso especial de alarmas exactas; el usuario puede no concederlo y el sistema puede entregar un aviso inexacto. Los recordatorios con fecha pero sin hora solo se guardan como tareas, no se programan automáticamente.

La repetición de eventos se guarda en la agenda, pero esta versión aún no crea automáticamente una serie de notificaciones repetidas.

## Qué todavía no está terminado

- La IA avanzada no viene conectada a un proveedor por defecto: necesita un backend HTTPS propio.
- El reconocimiento de voz depende del WebView/servicio de voz instalado; no es una escucha permanente en segundo plano.
- La voz hablada depende de Speech Synthesis y de las voces instaladas en Android.
- La búsqueda de contactos y las llamadas por nombre todavía no están integradas. Si se proporciona un número telefónico, NUMI puede abrir el marcador para que el usuario confirme la llamada.
- No hay lectura de notificaciones de otras aplicaciones ni automatización general del teléfono.
- La memoria es local y explícita; todavía no es una memoria semántica capaz de inferir y organizar automáticamente todo lo aprendido.
- Los datos se guardan en el almacenamiento web local de la aplicación. Exporta una copia periódicamente; desinstalar o borrar los datos de Android puede eliminarlos.

## Pruebas realizadas en desarrollo

`npm test` valida catorce casos entre el analizador de intenciones y el enrutador de comandos, incluyendo fechas locales, horas, recordatorios, citas, moneda, comandos múltiples, memoria, hábitos, metas, diario y compras.

La sintaxis de los módulos JavaScript se revisa con Node. La compilación Vite, el APK final y las notificaciones deben validarse en GitHub Actions y en un teléfono Android real; este paquete no debe considerarse probado en el dispositivo hasta hacer esa instalación.
