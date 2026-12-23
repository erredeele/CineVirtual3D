# CineVirtual 3D

Proyecto de una sala de cine virtual e interactiva en 3D, construido con Three.js, HTML, CSS y JavaScript. Permite recorrer la sala, controlar la cámara y reproducir videos en una pantalla de cine.

## Demo en línea

[Abrir CineVirtual 3D](https://erredeele.github.io/CineVirtual3D/)

## Funciones

- Modo Cine con iluminación reducida y luz tenue en el pasillo y los apliques.
- Sombras suaves de las luces puntuales y del foco del proyector; las luces ambiental y hemisférica aportan luz general, pero no proyectan sombras.
- Movimiento libre con flechas o WASD, giro con el ratón, movimiento vertical con Re Pág/Av Pág y zoom con la rueda.
- Reproducción de videos locales, enlaces directos compatibles y YouTube.
- Soporte para streams HLS (`.m3u8`); el servidor del stream debe permitir CORS.
- Pantalla junto a la pared, cortinas y reflejo de color en la sala.
- El reflejo de videos locales se calcula a partir de sus fotogramas. En YouTube se aproxima usando la miniatura y no cambia con cada escena.

## Estructura

```text
index.html
css/style.css
js/main.js
js/scene/texturas.js
js/scene/crearSala.js
js/scene/crearButacas.js
js/scene/crearPantalla.js
js/scene/iluminacion.js
js/interaction/camara.js
js/interaction/interaccion.js
assets/textures/
```

## Ejecución

El proyecto publicado en GitHub Pages no necesita Python ni un backend: GitHub sirve los archivos estáticos.

Para probarlo localmente, el navegador necesita un servidor HTTP porque bloquea los módulos JavaScript al abrir `index.html` con doble clic (`file://`). Puedes elegir una de estas opciones:

- En VS Code, usa la extensión Live Server desde `index.html`; no requiere Python.
- También puedes presionar F5 y seleccionar **CineVirtual 3D (Chrome)**. Esta configuración inicia `python -m http.server 8000`, por lo que sí requiere Python instalado.
- O inicia manualmente `python -m http.server 8000` y abre `http://localhost:8000`.

Se necesita conexión a Internet para cargar Three.js desde un CDN.

Al iniciar, no se carga un video predeterminado. Usa **YouTube / URL** o **Video PC** para elegir uno.

## Controles

- Flechas o WASD: moverse por la sala.
- Arrastrar el ratón: girar la cámara.
- Re Pág/Av Pág: subir o bajar.
- Shift: moverse más rápido.
- Rueda del ratón: zoom.
- Clic en una butaca: ir a esa posición.
- **Luces: Cine**: reducir la iluminación de la sala.
- **☰**: mostrar u ocultar los controles.
- En YouTube, activa **Control YT** para usar la barra de progreso, subtítulos y ajustes del reproductor; desactívalo para volver a controlar la cámara.

## Rendimiento

Los videos cargados desde la PC usan una URL temporal del archivo, sin copiar el video completo a memoria. No hay un límite de tamaño impuesto por la página, aunque la reproducción depende del espacio disponible y de los formatos y códecs compatibles con el navegador. Los archivos grandes pueden tardar más en iniciar.
