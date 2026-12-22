import * as THREE from 'three';
import { extraerYouTubeID } from '../scene/crearPantalla.js';

/**
 * Gestiona el Raycaster para selección de butacas, controles del HUD,
 * carga de enlaces de YouTube / internet y atajos de teclado.
 * (La lógica de cámara vive en el archivo independiente camara.js)
 */
export function configurarInteraccion({
  camera,
  renderer,
  controladorCamara,
  listaButacas,
  pantallaCentro,
  iluminacion,
  pantalla
}) {
  let asientoActual = null;
  let butacaHover = null;
  let controlYTActivo = false;

  // Elementos UI
  const canvasContainer = document.getElementById('canvas-container');
  const tooltip = document.getElementById('seat-tooltip');
  const seatStatus = document.getElementById('seat-status');
  const btnPlay = document.getElementById('btn-play');
  const btnMute = document.getElementById('btn-mute');
  const btnLights = document.getElementById('btn-lights');
  const btnCurtains = document.getElementById('btn-curtains');
  const btnOverview = document.getElementById('btn-overview');
  const btnOpenUrl = document.getElementById('btn-open-url');
  const btnYtInteract = document.getElementById('btn-yt-interact');
  const videoUpload = document.getElementById('video-upload');
  const hudBar = document.getElementById('hud-bar');
  const btnToggleHud = document.getElementById('btn-toggle-hud');

  // Modal URL / YouTube
  const urlModal = document.getElementById('url-modal');
  const btnCloseModal = document.getElementById('btn-close-modal');
  const urlInput = document.getElementById('url-input');
  const btnLoadUrl = document.getElementById('btn-load-url');
  const urlFeedback = document.getElementById('url-feedback');
  const presetBtns = document.querySelectorAll('.preset-btn');
  pantalla.alCambiarEstadoReproduccion((reproduciendo) => {
    btnPlay.textContent = reproduciendo ? '⏸ Pausar' : '▶ Reproducir';
  });

  btnToggleHud.addEventListener('click', () => {
    const mostrar = hudBar.classList.contains('hidden');
    hudBar.classList.toggle('hidden', !mostrar);
    btnToggleHud.textContent = mostrar ? '×' : '☰';
    btnToggleHud.setAttribute('aria-label', mostrar ? 'Ocultar controles' : 'Mostrar controles');
    btnToggleHud.setAttribute('aria-expanded', String(mostrar));
    btnToggleHud.title = mostrar ? 'Ocultar controles' : 'Mostrar controles';
  });

  // Raycaster
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };
  let solicitudEnlace = 0;
  let solicitudReproduccion = 0;
  let videoArchivoActual = null;

  function liberarVideoSubido() {
    if (!videoArchivoActual) return;
    URL.revokeObjectURL(videoArchivoActual);
    videoArchivoActual = null;
  }

  function obtenerButacaBajoCursor(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(listaButacas, true);
    if (hits.length > 0) {
      return hits[0].object.userData.butacaParent || null;
    }
    return null;
  }

  function actualizarAparienciaButacas() {
    listaButacas.forEach((b) => {
      const mat = b.userData.tapizMat;
      if (b === asientoActual) {
        mat.emissive.setHex(0x92400e);
        mat.emissiveIntensity = 0.55;
      } else if (b === butacaHover) {
        mat.emissive.setHex(0xd97706);
        mat.emissiveIntensity = 0.4;
      } else {
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0.0;
      }
    });
  }

  function setControlYouTubeDirecto(activo) {
    controlYTActivo = activo;
    canvasContainer.classList.toggle('passthrough', activo);
    document.getElementById('css3d-container').classList.toggle('passthrough', activo);
    btnYtInteract.classList.toggle('active-toggle', activo);
    btnYtInteract.textContent = activo ? '🖱️ Control YT: ON' : '🖱️ Control YT: OFF';
  }

  function mostrarErrorReproduccion(error) {
    const detalle = error instanceof Error ? ` ${error.message}` : '';
    seatStatus.textContent = `No se pudo reproducir el video.${detalle}`;
    btnPlay.textContent = '▶ Reproducir';
  }

  function reproducirPantalla() {
    const solicitudActual = ++solicitudReproduccion;
    pantalla.reproducir().catch((error) => {
      if (solicitudActual !== solicitudReproduccion || error?.name === 'AbortError') return;
      mostrarErrorReproduccion(error);
    });
  }

  function sentarseEnButaca(butaca) {
    asientoActual = butaca;
    controladorCamara.irAAsiento(butaca.userData.camPos, pantallaCentro);

    iluminacion.setModoProyeccion(true);
    btnLights.textContent = '💡 Luces: Cine';
    seatStatus.textContent = `Sentado en: ${butaca.userData.etiqueta}`;

    if (pantalla.tieneVideoCargado() && !pantalla.estaReproduciendo()) {
      reproducirPantalla();
    }

    actualizarAparienciaButacas();
  }

  function volverVistaGeneral() {
    if (controlYTActivo) setControlYouTubeDirecto(false);
    asientoActual = null;
    controladorCamara.irAVistaGeneral();

    iluminacion.setModoProyeccion(false);
    btnLights.textContent = '💡 Luces: Sala';
    seatStatus.textContent = 'Vista General — Haz clic en una butaca';
    actualizarAparienciaButacas();
  }

  function alternarReproduccion() {
    if (!pantalla.estaReproduciendo()) {
      reproducirPantalla();
    } else {
      solicitudReproduccion += 1;
      pantalla.pausar();
    }
  }

  function alternarAudio() {
    const silenciado = pantalla.alternarSilencio();
    btnMute.textContent = silenciado ? '🔇 Silenciado' : '🔊 Sonido ON';
  }

  function cargarEnlaceExterno(rawUrl) {
    const solicitudActual = ++solicitudEnlace;
    solicitudReproduccion += 1;
    const url = rawUrl.trim();
    if (!url) {
      urlFeedback.textContent = 'Ingresa un enlace directo a un video o un enlace de YouTube.';
      return;
    }

    urlFeedback.textContent = '';
    const ytId = extraerYouTubeID(url);

    if (ytId) {
      pantalla.cargarYouTube(ytId);
      liberarVideoSubido();
      btnMute.textContent = '🔇 Silenciado';
      btnYtInteract.classList.remove('hidden');
      urlModal.classList.add('hidden');
      return;
    }

    urlFeedback.textContent = 'Cargando video...';
    // Los enlaces directos se muestran como video HTML para evitar restricciones CORS de WebGL.
    setControlYouTubeDirecto(false);
    btnYtInteract.classList.add('hidden');
    const carga = pantalla.cargarVideoDirecto(url, false, true);
    liberarVideoSubido();
    carga
      .then(() => {
        if (solicitudActual !== solicitudEnlace) return;
        btnMute.textContent = '🔇 Silenciado';
        urlModal.classList.add('hidden');
      })
      .catch((error) => {
        if (solicitudActual !== solicitudEnlace) return;
        const detalle = error instanceof Error ? ` ${error.message}` : '';
        urlFeedback.textContent = `No se pudo reproducir el enlace. Comprueba que sea un archivo o stream directo, que el navegador admita su códec y que el servidor permita acceso.${detalle}`;
      });
  }

  // Eventos de puntero sobre el canvas WebGL
  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointermove', (e) => {
    const butaca = obtenerButacaBajoCursor(e);
    if (butaca !== butacaHover) {
      butacaHover = butaca;
      actualizarAparienciaButacas();
    }

    if (butacaHover) {
      renderer.domElement.style.cursor = 'pointer';
      tooltip.textContent = butacaHover.userData.etiqueta;
      tooltip.style.left = `${e.clientX}px`;
      tooltip.style.top = `${e.clientY}px`;
      tooltip.classList.remove('hidden');
    } else {
      renderer.domElement.style.cursor = 'grab';
      tooltip.classList.add('hidden');
    }
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6) return;

    const butaca = obtenerButacaBajoCursor(e);
    if (butaca) {
      sentarseEnButaca(butaca);
    }
  });

  // Botones del HUD
  btnPlay.addEventListener('click', alternarReproduccion);
  btnMute.addEventListener('click', alternarAudio);
  btnOverview.addEventListener('click', volverVistaGeneral);

  btnLights.addEventListener('click', () => {
    const oscuro = iluminacion.alternarLuces();
    btnLights.textContent = oscuro ? '💡 Luces: Cine' : '💡 Luces: Sala';
  });

  btnCurtains.addEventListener('click', () => {
    const abiertas = pantalla.alternarCortinas();
    btnCurtains.textContent = abiertas ? '🎭 Cortinas: Abiertas' : '🎭 Cortinas: Cerradas';
  });

  btnYtInteract.addEventListener('click', () => {
    setControlYouTubeDirecto(!controlYTActivo);
  });

  // Modal YouTube / URL
  btnOpenUrl.addEventListener('click', () => {
    urlFeedback.textContent = '';
    urlModal.classList.remove('hidden');
    urlInput.focus();
  });

  btnCloseModal.addEventListener('click', () => {
    urlModal.classList.add('hidden');
  });

  urlModal.addEventListener('click', (e) => {
    if (e.target === urlModal) urlModal.classList.add('hidden');
  });

  btnLoadUrl.addEventListener('click', () => cargarEnlaceExterno(urlInput.value));

  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') cargarEnlaceExterno(urlInput.value);
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      urlInput.value = btn.dataset.url;
      cargarEnlaceExterno(btn.dataset.url);
    });
  });

  // Cargar archivo local desde PC
  videoUpload.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    videoUpload.value = '';
    const solicitudActual = ++solicitudEnlace;
    solicitudReproduccion += 1;
    setControlYouTubeDirecto(false);
    btnYtInteract.classList.add('hidden');
    const url = URL.createObjectURL(file);
    const videoAnterior = videoArchivoActual;
    const carga = pantalla.cargarVideoDirecto(url, true, true);
    videoArchivoActual = url;
    const tamanoMB = file.size / (1024 * 1024);
    const tamano = tamanoMB >= 1024
      ? `${(tamanoMB / 1024).toFixed(2)} GB`
      : `${tamanoMB.toFixed(0)} MB`;
    seatStatus.textContent = `Cargando: ${file.name} (${tamano})...`;
    carga
      .then(() => {
        if (solicitudActual !== solicitudEnlace) return;
        if (videoAnterior) URL.revokeObjectURL(videoAnterior);
        btnMute.textContent = '🔊 Sonido ON';
        const estado = pantalla.estaReproduciendo() ? 'Reproduciendo' : 'Cargado';
        seatStatus.textContent = `${estado}: ${file.name} (${tamano})`;
      })
      .catch((error) => {
        URL.revokeObjectURL(url);
        if (videoArchivoActual === url) videoArchivoActual = videoAnterior;
        if (solicitudActual !== solicitudEnlace) return;
        mostrarErrorReproduccion(error);
      });
  });

  window.addEventListener('beforeunload', liberarVideoSubido);

  // Atajos de teclado (ignorados cuando se escribe dentro del input del modal)
  window.addEventListener('keydown', (e) => {
    if (document.activeElement === urlInput) {
      if (e.code === 'Escape') urlModal.classList.add('hidden');
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      alternarReproduccion();
    } else if (e.key === 'm' || e.key === 'M') {
      alternarAudio();
    } else if (e.code === 'Escape') {
      if (!urlModal.classList.contains('hidden')) {
        urlModal.classList.add('hidden');
      } else {
        volverVistaGeneral();
      }
    }
  });
}
