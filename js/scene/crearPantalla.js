import * as THREE from 'three';
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { configurarSombraPuntual } from './iluminacion.js';

/**
 * Extrae el ID de un enlace de YouTube (watch?v=, youtu.be/, embed/, shorts/).
 */
export function extraerYouTubeID(url) {
  if (!url) return null;
  const regex = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;
  const match = url.trim().match(regex);
  return match ? match[1] : null;
}

/**
 * Crea la pantalla de proyección híbrida:
 * - Videos locales: usan THREE.VideoTexture.
 * - Videos remotos: usan un elemento HTML en CSS3D para evitar restricciones de CORS en WebGL.
 * - Modo YouTube: usa un iframe 3D (CSS3DObject) con recorte WebGL (NoBlending)
 *   para mantener oclusión real detrás de las butacas y cortinas.
 */
export function crearPantalla(videoElement, materiales, cssScene) {
  const pantallaGroup = new THREE.Group();
  pantallaGroup.name = 'pantallaGroup';

  const ancho = 8.8;
  const alto = 4.95; // 16:9
  const posPantalla = new THREE.Vector3(0, 3.35, -9.78);

  // VideoTexture para archivos locales
  const videoTexture = new THREE.VideoTexture(videoElement);
  videoTexture.colorSpace = THREE.SRGBColorSpace;
  videoTexture.minFilter = THREE.LinearFilter;
  videoTexture.magFilter = THREE.LinearFilter;

  const videoMat = new THREE.MeshBasicMaterial({
    map: videoTexture,
    toneMapped: false
  });

  const standbyMat = new THREE.MeshBasicMaterial({
    color: 0x40516a,
    toneMapped: false
  });

  // Material 2: Recorte transparente para dejar ver el iframe de YouTube en CSS3DRenderer
  const youtubeCutoutMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    opacity: 0,
    transparent: true,
    blending: THREE.NoBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const pantallaMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho, alto),
    standbyMat
  );
  pantallaMesh.name = 'pantallaProyeccion';
  pantallaMesh.renderOrder = 10;
  pantallaGroup.add(pantallaMesh);

  // Marco negro mate
  const marcoMat = new THREE.MeshStandardMaterial({
    color: 0x07080c,
    roughness: 0.9,
    metalness: 0.1
  });
  const grosorMarco = 0.24;
  const profMarco = 0.16;

  const bordeSup = new THREE.Mesh(new THREE.BoxGeometry(ancho + grosorMarco * 2, grosorMarco, profMarco), marcoMat);
  bordeSup.position.set(0, alto / 2 + grosorMarco / 2, -0.02);

  const bordeInf = new THREE.Mesh(new THREE.BoxGeometry(ancho + grosorMarco * 2, grosorMarco, profMarco), marcoMat);
  bordeInf.position.set(0, -alto / 2 - grosorMarco / 2, -0.02);

  const bordeIzq = new THREE.Mesh(new THREE.BoxGeometry(grosorMarco, alto, profMarco), marcoMat);
  bordeIzq.position.set(-ancho / 2 - grosorMarco / 2, 0, -0.02);

  const bordeDer = new THREE.Mesh(new THREE.BoxGeometry(grosorMarco, alto, profMarco), marcoMat);
  bordeDer.position.set(ancho / 2 + grosorMarco / 2, 0, -0.02);

  [bordeSup, bordeInf, bordeIzq, bordeDer].forEach((borde) => {
    borde.castShadow = true;
    borde.receiveShadow = true;
  });
  pantallaGroup.add(bordeSup, bordeInf, bordeIzq, bordeDer);

  // Cortinas laterales
  const crearCortina = (lado) => {
    const cortinaGroup = new THREE.Group();
    const numPliegues = 7;
    const anchoCortina = 2.6;
    const altoCortina = alto;

    for (let i = 0; i < numPliegues; i++) {
      const cilindro = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, altoCortina, 14),
        materiales.terciopeloBase
      );
      cilindro.position.set((i / (numPliegues - 1) - 0.5) * anchoCortina, 0, (i % 2) * 0.08);
      cilindro.castShadow = true;
      cilindro.receiveShadow = true;
      cortinaGroup.add(cilindro);
    }

    cortinaGroup.position.set(lado * 5.8, 0, 0.32);
    return cortinaGroup;
  };

  const cortinaIzq = crearCortina(-1);
  const cortinaDer = crearCortina(1);
  pantallaGroup.add(cortinaIzq, cortinaDer);

  // Luz de rebote de pantalla hacia las primeras filas
  const luzPantalla = new THREE.PointLight(0xffffff, 0, 26, 1.4);
  configurarSombraPuntual(luzPantalla);
  luzPantalla.position.set(0, 0, 1.4);
  pantallaGroup.add(luzPantalla);

  const luzReflejo = new THREE.PointLight(0xffffff, 0, 30, 1.0);
  configurarSombraPuntual(luzReflejo);
  luzReflejo.position.set(0, 1.2, 1.8);
  pantallaGroup.add(luzReflejo);

  const canvasReflejo = document.createElement('canvas');
  canvasReflejo.width = 256;
  canvasReflejo.height = 256;
  const contextoReflejo = canvasReflejo.getContext('2d');
  if (!contextoReflejo) {
    throw new Error('No se pudo crear la textura de reflejo de la pantalla.');
  }
  const gradienteReflejo = contextoReflejo.createRadialGradient(128, 128, 8, 128, 128, 128);
  gradienteReflejo.addColorStop(0, 'rgba(255,255,255,0.75)');
  gradienteReflejo.addColorStop(0.42, 'rgba(255,255,255,0.28)');
  gradienteReflejo.addColorStop(1, 'rgba(255,255,255,0)');
  contextoReflejo.fillStyle = gradienteReflejo;
  contextoReflejo.fillRect(0, 0, 256, 256);

  const texturaReflejo = new THREE.CanvasTexture(canvasReflejo);
  const materialReflejo = new THREE.MeshBasicMaterial({
    map: texturaReflejo,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const reflejoTecho = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), materialReflejo);
  reflejoTecho.rotation.x = -Math.PI / 2;
  reflejoTecho.position.set(0, 3.29, 2.8);
  reflejoTecho.renderOrder = 8;
  pantallaGroup.add(reflejoTecho);

  const reflejoPared = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.1), materialReflejo);
  reflejoPared.position.set(0, 2.8, 0.2);
  reflejoPared.renderOrder = 8;
  pantallaGroup.add(reflejoPared);

  const canvasMuestra = document.createElement('canvas');
  canvasMuestra.width = 16;
  canvasMuestra.height = 9;
  const contextoMuestra = canvasMuestra.getContext('2d', { willReadFrequently: true });
  const colorObjetivo = new THREE.Color(0xffffff);
  let ultimaMuestra = 0;
  let muestreoBloqueado = false;
  let fuenteMuestreada = '';
  let colorVideoDisponible = false;
  let brilloVideoMuestreado = 0;

  function actualizarColorDesdePixeles(pixeles) {
    let rojo = 0;
    let verde = 0;
    let azul = 0;
    let luminosidad = 0;
    const cantidad = pixeles.length / 4;
    for (let i = 0; i < pixeles.length; i += 4) {
      const r = pixeles[i] / 255;
      const g = pixeles[i + 1] / 255;
      const b = pixeles[i + 2] / 255;
      const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
      const peso = Math.max(luma, 0.02);
      rojo += r * peso;
      verde += g * peso;
      azul += b * peso;
      luminosidad += luma;
    }

    const maxCanal = Math.max(rojo, verde, azul);
    colorObjetivo.setRGB(
      maxCanal ? rojo / maxCanal : 1,
      maxCanal ? verde / maxCanal : 1,
      maxCanal ? azul / maxCanal : 1,
      THREE.SRGBColorSpace
    );
    brilloVideoMuestreado = Math.sqrt(luminosidad / cantidad);
    colorVideoDisponible = true;
  }

  function cargarMiniaturaYouTube(videoId, solicitudActual) {
    const miniatura = new Image();
    miniatura.crossOrigin = 'anonymous';
    miniatura.onload = () => {
      if (solicitudActual !== solicitudVideo || modoActual !== 'youtube') return;
      try {
        contextoMuestra.drawImage(miniatura, 0, 0, canvasMuestra.width, canvasMuestra.height);
        actualizarColorDesdePixeles(
          contextoMuestra.getImageData(0, 0, canvasMuestra.width, canvasMuestra.height).data
        );
      } catch (error) {
        if (error?.name !== 'SecurityError') throw error;
        console.warn('El navegador no permitió leer la miniatura de YouTube para el reflejo.', error);
      }
    };
    miniatura.onerror = () => {
      if (solicitudActual === solicitudVideo) {
        console.warn(`No se pudo cargar la miniatura de YouTube para el reflejo: ${videoId}`);
      }
    };
    miniatura.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  }

  pantallaGroup.position.copy(posPantalla);

  // --- Objeto CSS3D para YouTube (oculto hasta que se cargue un enlace de YouTube) ---
  const ytWrapper = document.createElement('div');
  ytWrapper.className = 'screen-video-wrapper';
  ytWrapper.style.width = '1280px';
  ytWrapper.style.height = '720px';
  ytWrapper.style.backgroundColor = '#000';
  ytWrapper.style.display = 'none';

  const ytIframe = document.createElement('iframe');
  ytIframe.style.width = '1280px';
  ytIframe.style.height = '720px';
  ytIframe.style.border = '0';
  ytIframe.title = 'Reproductor de YouTube';
  ytIframe.allow = 'autoplay; encrypted-media; picture-in-picture';
  ytIframe.allowFullscreen = true;
  ytIframe.referrerPolicy = 'no-referrer-when-downgrade';
  ytWrapper.appendChild(ytIframe);

  function crearCortinasSuperpuestas(wrapper) {
    const izquierda = document.createElement('div');
    izquierda.className = 'screen-curtain screen-curtain-left';
    const derecha = document.createElement('div');
    derecha.className = 'screen-curtain screen-curtain-right';
    wrapper.append(izquierda, derecha);
    return { izquierda, derecha };
  }

  const cortinasYouTube = crearCortinasSuperpuestas(ytWrapper);

  const cssScreenObj = new CSS3DObject(ytWrapper);
  cssScreenObj.position.copy(posPantalla);
  cssScreenObj.scale.set(ancho / 1280, alto / 720, 1);
  cssScreenObj.visible = false;
  cssScene.add(cssScreenObj);

  const directVideoWrapper = document.createElement('div');
  directVideoWrapper.className = 'screen-video-wrapper';
  directVideoWrapper.style.width = '1280px';
  directVideoWrapper.style.height = '720px';
  directVideoWrapper.style.backgroundColor = '#000';
  directVideoWrapper.style.display = 'none';
  videoElement.style.width = '1280px';
  videoElement.style.height = '720px';
  videoElement.style.objectFit = 'contain';
  videoElement.style.display = 'none';
  directVideoWrapper.appendChild(videoElement);
  const cortinasVideoDirecto = crearCortinasSuperpuestas(directVideoWrapper);

  const directVideoObj = new CSS3DObject(directVideoWrapper);
  directVideoObj.position.copy(posPantalla);
  directVideoObj.scale.set(ancho / 1280, alto / 720, 1);
  directVideoObj.visible = false;
  cssScene.add(directVideoObj);

  videoElement.addEventListener('playing', () => {
    if (modoActual === 'directo') pantallaMesh.material = youtubeCutoutMat;
  });

  let modoActual = 'video'; // 'video' | 'directo' | 'youtube'
  let ytReproduciendo = false;
  let ytSilenciado = true;
  let cortinasAbiertas = true;
  let hlsPlayer = null;
  let solicitudVideo = 0;
  const listenersEstadoReproduccion = new Set();

  function notificarEstadoReproduccion() {
    const reproduciendo = estaReproduciendo();
    listenersEstadoReproduccion.forEach((listener) => listener(reproduciendo));
  }

  ['play', 'playing', 'pause', 'ended', 'error'].forEach((evento) => {
    videoElement.addEventListener(evento, notificarEstadoReproduccion);
  });

  window.addEventListener('message', (event) => {
    if (event.source !== ytIframe.contentWindow || event.origin !== 'https://www.youtube.com') return;

    let data = event.data;
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data);
      } catch {
        return;
      }
    }

    if (data?.event === 'onStateChange') {
      ytReproduciendo = Number(data.info) === 1;
      notificarEstadoReproduccion();
    } else if (data?.event === 'onError') {
      ytReproduciendo = false;
      cssScreenObj.visible = false;
      pantallaMesh.material = standbyMat;
      notificarEstadoReproduccion();
    }
  });

  ytIframe.addEventListener('load', () => {
    if (!ytIframe.src.startsWith('https://www.youtube.com/')) return;
    const playerWindow = ytIframe.contentWindow;
    if (!playerWindow) return;
    playerWindow.postMessage(
      JSON.stringify({ event: 'listening', id: 'cinevirtual-player' }),
      'https://www.youtube.com'
    );
    playerWindow.postMessage(
      JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'] }),
      'https://www.youtube.com'
    );
  });

  function detenerHls() {
    if (hlsPlayer) {
      hlsPlayer.destroy();
      hlsPlayer = null;
    }
  }

  function enviarComandoYouTube(func) {
    if (modoActual !== 'youtube' || !ytIframe.contentWindow) return;
    ytIframe.contentWindow.postMessage(
      JSON.stringify({ event: 'command', func, args: '' }),
      '*'
    );
  }

  function cargarYouTube(videoId) {
    const solicitudActual = ++solicitudVideo;
    detenerHls();
    fuenteMuestreada = '';
    muestreoBloqueado = false;
    ultimaMuestra = 0;
    colorVideoDisponible = false;
    brilloVideoMuestreado = 0;
    colorObjetivo.set(0xffffff);
    videoElement.pause();
    videoElement.removeAttribute('src');
    videoElement.load();

    modoActual = 'youtube';
    pantallaMesh.material = youtubeCutoutMat;
    directVideoObj.visible = false;
    cssScreenObj.visible = true;
    ytIframe.style.display = 'block';
    const originActual = window.location.origin !== 'null' ? window.location.origin : '';
    const parametros = new URLSearchParams({
      autoplay: '1',
      mute: '1',
      enablejsapi: '1',
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
      vq: 'medium',
      widget_referrer: window.location.href
    });
    if (originActual) parametros.set('origin', originActual);
    ytIframe.src = `https://www.youtube.com/embed/${videoId}?${parametros.toString()}`;
    cargarMiniaturaYouTube(videoId, solicitudActual);
    ytReproduciendo = false;
    ytSilenciado = true;
    notificarEstadoReproduccion();
  }

  async function cargarVideoDirecto(url, activarSonido = false, usarCssVideo = false) {
    const solicitudActual = ++solicitudVideo;
    detenerHls();
    fuenteMuestreada = '';
    muestreoBloqueado = false;
    ultimaMuestra = 0;
    colorVideoDisponible = false;
    brilloVideoMuestreado = 0;
    colorObjetivo.set(0xffffff);
    videoElement.pause();
    ytIframe.src = '';
    ytWrapper.style.display = 'none';

    modoActual = usarCssVideo ? 'directo' : 'video';
    pantallaMesh.material = usarCssVideo ? standbyMat : videoMat;
    cssScreenObj.visible = false;
    directVideoObj.visible = usarCssVideo;
    videoElement.style.display = usarCssVideo ? 'block' : 'none';
    if (usarCssVideo) {
      videoElement.removeAttribute('crossorigin');
    } else {
      videoElement.crossOrigin = 'anonymous';
    }
    videoElement.preload = 'metadata';
    videoElement.muted = !activarSonido;

    const esHls = /\.m3u8(?:[?#]|$)/i.test(url);
    const requiereHlsJs = usarCssVideo && esHls && !videoElement.canPlayType('application/vnd.apple.mpegurl');
    if (requiereHlsJs) {
      videoElement.removeAttribute('src');
      videoElement.load();
      const { default: Hls } = await import('https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.mjs');
      if (!Hls.isSupported()) {
        throw new Error('Este navegador no admite reproducción HLS.');
      }

      const player = new Hls();
      hlsPlayer = player;
      await new Promise((resolve, reject) => {
        const limpiarEventos = () => {
          player.off(Hls.Events.MANIFEST_PARSED, alLeerManifiesto);
          player.off(Hls.Events.ERROR, alError);
        };
        const alLeerManifiesto = () => {
          limpiarEventos();
          resolve();
        };
        const alError = (_evento, datos) => {
          if (datos.fatal) {
            limpiarEventos();
            const mensaje = datos.details === 'manifestIncompatibleCodecsError'
              ? 'El stream HLS usa códecs que este navegador no admite.'
              : `No se pudo cargar el stream HLS: ${datos.details}`;
            reject(new Error(mensaje));
          }
        };

        player.on(Hls.Events.MANIFEST_PARSED, alLeerManifiesto);
        player.on(Hls.Events.ERROR, alError);
        player.attachMedia(videoElement);
        player.loadSource(url);
      });
    } else {
      videoElement.src = url;
      videoElement.load();
    }

    try {
      return await videoElement.play();
    } catch (error) {
      if (solicitudActual !== solicitudVideo) throw error;
      if (error?.name === 'AbortError' && videoElement.paused && !videoElement.error) {
        return;
      }

      const mediaError = videoElement.error;
      if (mediaError) {
        const mensajes = {
          1: 'La carga del video fue interrumpida.',
          2: 'No se pudo leer el archivo o conectar con el servidor.',
          3: 'El video está dañado o usa un códec no compatible.',
          4: 'Este navegador no admite el formato o códec del video.'
        };
        throw new Error(mensajes[mediaError.code] || 'No se pudo reproducir el video.');
      }
      throw error;
    }
  }

  function reproducir() {
    if (modoActual === 'youtube') {
      enviarComandoYouTube('playVideo');
      ytReproduciendo = true;
      notificarEstadoReproduccion();
      return Promise.resolve();
    }
    if (!videoElement.currentSrc && !videoElement.src) {
      return Promise.reject(new Error('Primero carga un video desde «Video PC» o «YouTube / URL».'));
    }
    if (modoActual === 'video') pantallaMesh.material = videoMat;
    return videoElement.play();
  }

  function pausar() {
    if (modoActual === 'youtube') {
      enviarComandoYouTube('pauseVideo');
      ytReproduciendo = false;
      notificarEstadoReproduccion();
      return;
    }
    videoElement.pause();
    notificarEstadoReproduccion();
  }

  function estaReproduciendo() {
    if (modoActual === 'youtube') return ytReproduciendo;
    return Boolean(videoElement.currentSrc || videoElement.src)
      && !videoElement.paused
      && !videoElement.ended;
  }

  function tieneVideoCargado() {
    return modoActual === 'youtube' || Boolean(videoElement.currentSrc || videoElement.src);
  }

  function alCambiarEstadoReproduccion(listener) {
    listenersEstadoReproduccion.add(listener);
    listener(estaReproduciendo());
    return () => listenersEstadoReproduccion.delete(listener);
  }

  function alternarSilencio() {
    if (modoActual === 'youtube') {
      ytSilenciado = !ytSilenciado;
      enviarComandoYouTube(ytSilenciado ? 'mute' : 'unMute');
      return ytSilenciado;
    }
    videoElement.muted = !videoElement.muted;
    return videoElement.muted;
  }

  function alternarCortinas() {
    cortinasAbiertas = !cortinasAbiertas;
    return cortinasAbiertas;
  }

  function actualizarCortinas(dt) {
    const objetivoX = cortinasAbiertas ? 5.8 : 2.12;
    const objetivoScaleX = cortinasAbiertas ? 0.95 : 1.52;
    const factor = Math.min(1, dt * 4.0);
    const izqXAnterior = cortinaIzq.position.x;
    const derXAnterior = cortinaDer.position.x;
    const izqScaleAnterior = cortinaIzq.scale.x;
    const derScaleAnterior = cortinaDer.scale.x;

    cortinaIzq.position.x = THREE.MathUtils.lerp(cortinaIzq.position.x, -objetivoX, factor);
    cortinaDer.position.x = THREE.MathUtils.lerp(cortinaDer.position.x, objetivoX, factor);
    cortinaIzq.scale.x = THREE.MathUtils.lerp(cortinaIzq.scale.x, objetivoScaleX, factor);
    cortinaDer.scale.x = THREE.MathUtils.lerp(cortinaDer.scale.x, objetivoScaleX, factor);
    const sombrasCambiaron = Math.abs(cortinaIzq.position.x - izqXAnterior) > 0.0001
      || Math.abs(cortinaDer.position.x - derXAnterior) > 0.0001
      || Math.abs(cortinaIzq.scale.x - izqScaleAnterior) > 0.0001
      || Math.abs(cortinaDer.scale.x - derScaleAnterior) > 0.0001;

    const fraccionCubierta = (grupo) => THREE.MathUtils.clamp(
      (ancho / 2 - (Math.abs(grupo.position.x) - (2.8 * grupo.scale.x) / 2)) / ancho + 0.012,
      0,
      0.52
    ) * 100;
    const coberturaIzq = `${fraccionCubierta(cortinaIzq)}%`;
    const coberturaDer = `${fraccionCubierta(cortinaDer)}%`;
    cortinasYouTube.izquierda.style.width = coberturaIzq;
    cortinasVideoDirecto.izquierda.style.width = coberturaIzq;
    cortinasYouTube.derecha.style.width = coberturaDer;
    cortinasVideoDirecto.derecha.style.width = coberturaDer;

    const ahora = performance.now();
    const fuente = modoActual === 'youtube' ? '' : videoElement.currentSrc;

    if (fuente !== fuenteMuestreada) {
      fuenteMuestreada = fuente;
      muestreoBloqueado = false;
      ultimaMuestra = 0;
      colorVideoDisponible = false;
      brilloVideoMuestreado = 0;
      colorObjetivo.set(0xffffff);
    }

    if (modoActual !== 'youtube' && !muestreoBloqueado && contextoMuestra
      && videoElement.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (fuente && new URL(fuente).origin === window.location.origin) {
        if (ahora - ultimaMuestra >= 250) {
          ultimaMuestra = ahora;
          try {
            contextoMuestra.drawImage(videoElement, 0, 0, canvasMuestra.width, canvasMuestra.height);
            actualizarColorDesdePixeles(
              contextoMuestra.getImageData(0, 0, canvasMuestra.width, canvasMuestra.height).data
            );
          } catch (error) {
            if (error?.name !== 'SecurityError') throw error;
            muestreoBloqueado = true;
            colorVideoDisponible = false;
            brilloVideoMuestreado = 0;
          }
        }
      }
    }

    const factorColor = Math.min(1, dt * 2.5);
    luzPantalla.color.lerp(colorObjetivo, factorColor);
    luzReflejo.color.lerp(colorObjetivo, factorColor);
    materialReflejo.color.lerp(colorObjetivo, factorColor);

    const colorDisponible = colorVideoDisponible && brilloVideoMuestreado > 0.015;
    const fuerzaReflejo = THREE.MathUtils.clamp(brilloVideoMuestreado * 1.5, 0, 1);
    const targetGlow = colorDisponible ? 2 + fuerzaReflejo * 5 : 0;
    luzPantalla.intensity = THREE.MathUtils.lerp(luzPantalla.intensity, targetGlow, factor);
    luzReflejo.intensity = THREE.MathUtils.lerp(
      luzReflejo.intensity,
      colorDisponible ? 4 + fuerzaReflejo * 8 : 0,
      factor
    );
    materialReflejo.opacity = THREE.MathUtils.lerp(
      materialReflejo.opacity,
      colorDisponible ? 0.16 + fuerzaReflejo * 0.28 : 0,
      factor
    );

    return sombrasCambiaron;
  }

  return {
    pantallaGroup,
    pantallaCentro: posPantalla.clone(),
    getModo: () => modoActual,
    tieneVideoCargado,
    cargarYouTube,
    cargarVideoDirecto,
    reproducir,
    pausar,
    estaReproduciendo,
    alCambiarEstadoReproduccion,
    alternarSilencio,
    alternarCortinas,
    actualizarCortinas
  };
}
