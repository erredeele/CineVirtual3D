CINEVIRTUAL 3D — THREE.JS (SOLO HTML, CSS Y JAVASCRIPT) — V2
============================================================

NOVEDADES DE ESTA VERSIÓN:
1. Iluminación nocturna más oscura en modo Cine, conservando una luz tenue en el
   pasillo y los apliques.
2. Cámara en archivo aparte (js/interaction/camara.js): navegación libre con flechas
   del teclado o WASD, rotación con el ratón, movimiento vertical con Re Pág/Av Pág y zoom con rueda.
3. Reproducción desde YouTube e Internet: botón "🌐 YouTube / URL" en el HUD para
   pegar enlaces de YouTube o URLs directas a videos compatibles con el navegador.
   También se admiten streams HLS (.m3u8); el servidor del stream debe permitir CORS.
   Las páginas web normales no son enlaces directos a video.
4. Pantalla casi pegada a la pared, cortinas superpuestas al borde del video y reflejo
   dinámico de la proyección en la pared y el techo.

ESTRUCTURA:
- index.html
- css/style.css
- js/main.js
- js/scene/texturas.js
- js/scene/crearSala.js
- js/scene/crearButacas.js
- js/scene/crearPantalla.js
- js/scene/iluminacion.js
- js/interaction/camara.js       <-- Nuevo archivo dedicado de cámara
- js/interaction/interaccion.js
- assets/textures/               <-- 14 texturas PBR realistas + pósters
- assets/videos/ (videos locales de ejemplo)

CÓMO EJECUTAR:
- En VS Code, abre esta carpeta y presiona F5; selecciona "CineVirtual 3D (Chrome)".
  La configuración inicia el servidor local automáticamente.
- En VS Code con la extensión Live Server: clic derecho en index.html -> "Open with Live Server".
- O por consola: python -m http.server 8000 y abrir http://localhost:8000.
- No abras index.html con doble clic (file://): el navegador bloquea los módulos JavaScript.
- Se necesita conexión a Internet para cargar Three.js desde un CDN.

RENDIMIENTO:
- Se limitó la resolución de renderizado, se desactivaron antialias y sombras en tiempo real,
  y los videos cargados desde enlaces o desde la PC se muestran sin subir cada fotograma a WebGL.
- No hay un límite de tamaño impuesto por la página al cargar videos locales. Se usa una URL
  temporal del archivo, sin copiar el video completo a memoria; por eso también se pueden
  seleccionar archivos de más de 1 GB. La reproducción depende del espacio disponible y de los
  formatos/códecs admitidos por el navegador. Los archivos grandes pueden tardar más en iniciar.

CAMARA:
- Usa las flechas del teclado o WASD para moverte por la sala y arrastra el ratón para girar la vista.
- Usa Re Pág/Av Pág para subir o bajar, Shift para moverte más rápido y la rueda para zoom.
- Haz clic en una butaca para ir a esa posición; luego puedes seguir moviéndote libremente.
- El botón «Luces: Cine» reduce la iluminación de la sala para oscurecer la proyección.
- La barra de controles permanece oculta al iniciar; pulsa ☰ en la esquina superior izquierda para mostrarla.
- El reflejo de color en el techo y la sala se calcula a partir de los fotogramas de videos locales o del mismo origen. Para YouTube se usa la miniatura del video como aproximación; no cambia con cada escena porque el navegador no permite leer los fotogramas del reproductor.

NOTA SOBRE YOUTUBE:
- Los botones Play/Pausa y Silencio del HUD controlan YouTube automáticamente.
- Si deseas hacer clic dentro del reproductor (barra de tiempo, subtítulos o calidad),
  activa el botón "🖱️ Control YT: ON" en la barra inferior y desactívalo cuando quieras
  volver a mover la cámara o cambiar de asiento.
