# NUMI — Prototipo 0.1 (fuentes para GitHub)

Esta versión está organizada como un pequeño proyecto web modular, listo para subir a un repositorio de GitHub y publicar con GitHub Pages. **No es un único HTML monolítico**: la lógica, las interacciones, los comportamientos, los estilos y el personaje vectorial están separados en archivos propios.

## Qué prueba esta versión

- Personaje provisional en SVG, cargado desde `assets/numi.svg`.
- Caricias en la cabeza; golpecito y doble toque/cosquillas en el cuerpo.
- Arrastrar a Numi, hacerlo caer y ayudarlo a levantarse.
- Juguete virtual: se asusta, se hace el muerto y abre un ojo.
- Reacciones de sacudida e inclinación mediante botones y sensores del teléfono cuando el navegador los permite.
- Baile, sueño, despertar, risa, estornudo, hipo y acciones de prueba.
- Emociones temporales y pequeñas acciones espontáneas.
- Caché PWA básica para uso sin conexión después de la primera visita.

## Fuera del alcance de 0.1

No incluye voz, conversación por texto, calendario, alarmas, tienda, pagos ni ilustraciones finales. Tampoco implementa las 65 interacciones completas: esta base sirve para validar primero la sensación de vida y la respuesta física de la mascota.

## Estructura del proyecto

```text
NUMI_GitHub_Prototipo_0_1/
├── index.html
├── manifest.webmanifest
├── sw.js
├── README.md
├── .nojekyll
├── .gitignore
├── assets/
│   ├── numi.svg
│   └── icon.svg
├── css/
│   └── styles.css
├── src/
│   ├── main.js
│   ├── core/
│   │   └── numi.js
│   ├── interactions/
│   │   ├── touch.js
│   │   └── sensors.js
│   └── behaviors/
│       └── idle.js
└── .github/workflows/pages.yml
```

## Subirlo a GitHub desde el teléfono

1. Descarga y descomprime el ZIP.
2. Abre tu repositorio de GitHub. Si este repositorio es exclusivamente para el prototipo, sube **todo el contenido interior** de esta carpeta conservando las carpetas `assets`, `css`, `src` y `.github`. No subas solamente `index.html`.
3. Comprueba que `index.html` quede en la raíz del repositorio (o en la raíz de la carpeta que vayas a publicar).
4. En GitHub abre **Settings → Pages**. Selecciona **GitHub Actions** como fuente si deseas usar el flujo incluido en `.github/workflows/pages.yml`.
5. La publicación se ejecutará al subir cambios a la rama `main`. También puedes iniciarla manualmente desde **Actions**.

Si ya tienes un repositorio NUMI con una aplicación en marcha, no reemplaces su `index.html` a ciegas: incorpora primero las carpetas `src`, `assets` y `css`, y revisa las rutas desde el punto de entrada de tu aplicación. Como todavía no se ha compartido la estructura del repositorio existente, este paquete se entrega como módulo autónomo y no afirma ser una integración probada con archivos que no hemos visto.

## Probar en Android

Puedes probarlo desde la URL HTTPS que publique GitHub Pages. Para los sensores, pulsa **Activar sensores** y concede los permisos si el navegador los solicita. Los sensores pueden estar bloqueados por el navegador o por el contexto de ejecución; los botones de simulación siguen disponibles.

## Sin herramientas de compilación

El proyecto usa JavaScript nativo por módulos. No necesita Node.js, npm, librerías externas ni descargar paquetes para funcionar. `index.html` debe servirse mediante HTTPS o un servidor local; abrirlo directamente como `file://` puede impedir que el navegador cargue los módulos y el SVG externo.
