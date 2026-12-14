# NUMI — actualización de interfaz 0.2

Este paquete es un **parche incremental** para el repositorio NUMI que compartiste. No reemplaza el proyecto completo ni modifica el workflow de compilación de APK.

## Archivos que se reemplazan

- `index.html`
- `css/styles.css`
- `src/main.js`
- `src/interactions/touch.js`
- `src/interactions/sensors.js`
- `sw.js`
- `manifest.webmanifest`

## Archivo nuevo

- `assets/numi-character.png`

## Integración desde GitHub móvil

1. Descarga y descomprime `NUMI_UI_Update.zip`.
2. En tu repositorio `NUMI`, usa **Add file → Upload files**.
3. Sube los archivos y carpetas manteniendo exactamente las rutas indicadas arriba.
4. Cuando GitHub pregunte si deseas reemplazar archivos existentes, acepta únicamente los siete archivos de la lista anterior. El PNG es nuevo.
5. Guarda el commit directamente en `main`.
6. El workflow actual `Build NUMI Android APK` debe iniciarse automáticamente. Descarga la APK desde **Actions → ejecución más reciente → Artifacts** cuando termine correctamente.

## Qué cambia

- Se elimina la cabecera grande, la tarjeta, las rejillas de botones, las secciones de pruebas, el panel de sensores inferior y el pie de página.
- La mascota ocupa casi toda la pantalla.
- Las interacciones principales se hacen directamente sobre Numi: tocar la cabeza para acariciar, tocar el cuerpo para protestar, doble toque en el cuerpo para cosquillas y arrastrar para empujarlo o levantarlo.
- Queda un único botón flotante para activar y desactivar los sensores del teléfono.
- Se conserva el motor actual de estados, emociones e interacciones espontáneas (`src/core/numi.js` y `src/behaviors/idle.js` no se reemplazan).
- Se renueva el nombre de caché del Service Worker para que el teléfono descargue esta interfaz y la nueva ilustración.

## Límite visual de esta entrega

La imagen que compartiste se integra como PNG con el fondo cuadriculado eliminado. En esta versión la figura se anima como una pieza completa mediante CSS (respiración, balanceo, rebotes y caídas). **Todavía no está separada en cabeza, ojos, brazos, piernas y torso**, por lo que el movimiento individual de esas partes será el siguiente trabajo de arte/rigging. No se presenta como si ya fuera un esqueleto 2D.

## Verificación

El proyecto conserva `package.json`, Capacitor, Gradle y `.github/workflows/pages.yml` tal como vienen en tu ZIP original. Este parche no cambia el sistema de compilación de APK.
