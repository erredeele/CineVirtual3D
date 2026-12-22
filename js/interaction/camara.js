import * as THREE from 'three';

export function crearControladorCamara(camera, domElement) {
  const lookDirection = new THREE.Vector3();
  const teclasActivas = new Set();
  const teclasMovimiento = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'PageUp', 'PageDown',
    'ShiftLeft', 'ShiftRight'
  ]);
  const limites = { x: 6.95, yMin: 1, yMax: 6.35, zMin: -7.2, zMax: 9.2 };

  const posVistaGeneral = new THREE.Vector3(0, 5.1, 8.4);
  const targetVistaGeneral = new THREE.Vector3(0, 2.6, -4.5);
  camera.position.copy(posVistaGeneral);
  camera.rotation.order = 'YXZ';

  let yaw = 0;
  let pitch = 0;
  let punteroActivo = null;
  let fovObjetivo = camera.fov;

  function sincronizarOrientacion() {
    camera.getWorldDirection(lookDirection);
    yaw = Math.atan2(-lookDirection.x, -lookDirection.z);
    pitch = Math.asin(THREE.MathUtils.clamp(lookDirection.y, -1, 1));
  }

  function actualizarMirada() {
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }

  camera.lookAt(targetVistaGeneral);
  sincronizarOrientacion();

  const anim = {
    activa: false,
    tiempo: 0,
    duracion: 0.55,
    origenPos: new THREE.Vector3(),
    destinoPos: new THREE.Vector3(),
    origenTarget: new THREE.Vector3(),
    destinoTarget: new THREE.Vector3()
  };

  function moverHacia(nuevaPos, nuevoTarget, duracion = 0.55) {
    anim.origenPos.copy(camera.position);
    anim.destinoPos.copy(nuevaPos);
    camera.getWorldDirection(lookDirection);
    anim.origenTarget.copy(camera.position).addScaledVector(lookDirection, 10);
    anim.destinoTarget.copy(nuevoTarget);
    anim.tiempo = 0;
    anim.duracion = duracion;
    anim.activa = true;
  }

  function irAVistaGeneral() {
    moverHacia(posVistaGeneral, targetVistaGeneral);
  }

  function irAAsiento(posOjos, puntoPantalla) {
    moverHacia(posOjos, puntoPantalla, 0.5);
  }

  domElement.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    punteroActivo = event.pointerId;
    domElement.setPointerCapture(event.pointerId);
    domElement.style.cursor = 'grabbing';
  });

  domElement.addEventListener('pointermove', (event) => {
    if (event.pointerId !== punteroActivo || anim.activa) return;
    yaw -= event.movementX * 0.003;
    pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.003, -1.35, 1.35);
    actualizarMirada();
  });

  function soltarPuntero(event) {
    if (event.pointerId !== punteroActivo) return;
    punteroActivo = null;
    domElement.style.cursor = 'grab';
    if (domElement.hasPointerCapture(event.pointerId)) {
      domElement.releasePointerCapture(event.pointerId);
    }
  }

  domElement.addEventListener('pointerup', soltarPuntero);
  domElement.addEventListener('pointercancel', soltarPuntero);

  function objetivoEditable(target) {
    return target instanceof HTMLElement
      && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
  }

  window.addEventListener('keydown', (event) => {
    if (!teclasMovimiento.has(event.code) || objetivoEditable(event.target)) return;
    event.preventDefault();
    teclasActivas.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    teclasActivas.delete(event.code);
  });

  window.addEventListener('blur', () => teclasActivas.clear());

  domElement.addEventListener('wheel', (event) => {
    event.preventDefault();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1);
    fovObjetivo = THREE.MathUtils.clamp(fovObjetivo + THREE.MathUtils.clamp(delta, -120, 120) * 0.045, 28, 75);
  }, { passive: false });

  function actualizar(dt) {
    if (anim.activa) {
      anim.tiempo += dt;
      const progreso = Math.min(1, anim.tiempo / anim.duracion);
      const suavizado = 1 - Math.pow(1 - progreso, 3);
      camera.position.lerpVectors(anim.origenPos, anim.destinoPos, suavizado);
      lookDirection.lerpVectors(anim.origenTarget, anim.destinoTarget, suavizado)
        .sub(camera.position)
        .normalize();
      camera.lookAt(camera.position.clone().add(lookDirection));

      if (progreso >= 1) {
        camera.position.copy(anim.destinoPos);
        camera.lookAt(anim.destinoTarget);
        sincronizarOrientacion();
        anim.activa = false;
      }
      return;
    }

    const adelante = (teclasActivas.has('ArrowUp') || teclasActivas.has('KeyW') ? 1 : 0)
      - (teclasActivas.has('ArrowDown') || teclasActivas.has('KeyS') ? 1 : 0);
    const lateral = (teclasActivas.has('ArrowRight') || teclasActivas.has('KeyD') ? 1 : 0)
      - (teclasActivas.has('ArrowLeft') || teclasActivas.has('KeyA') ? 1 : 0);
    const vertical = (teclasActivas.has('PageUp') ? 1 : 0)
      - (teclasActivas.has('PageDown') ? 1 : 0);

    if (adelante || lateral || vertical) {
      const magnitud = Math.hypot(adelante, lateral) || 1;
      const velocidad = teclasActivas.has('ShiftLeft') || teclasActivas.has('ShiftRight') ? 12 : 6;
      const paso = velocidad * dt;
      camera.position.x += ((-Math.sin(yaw) * adelante) + (Math.cos(yaw) * lateral)) / magnitud * paso;
      camera.position.z += ((-Math.cos(yaw) * adelante) - (Math.sin(yaw) * lateral)) / magnitud * paso;
      camera.position.y += vertical * paso;
      camera.position.x = THREE.MathUtils.clamp(camera.position.x, -limites.x, limites.x);
      camera.position.y = THREE.MathUtils.clamp(camera.position.y, limites.yMin, limites.yMax);
      camera.position.z = THREE.MathUtils.clamp(camera.position.z, limites.zMin, limites.zMax);
    }

    camera.fov = THREE.MathUtils.damp(camera.fov, fovObjetivo, 14, dt);
    camera.updateProjectionMatrix();
  }

  domElement.style.cursor = 'grab';

  return {
    moverHacia,
    irAVistaGeneral,
    irAAsiento,
    actualizar
  };
}
