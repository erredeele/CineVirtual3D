import * as THREE from 'three';
import { CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { crearMaterialesSala } from './scene/texturas.js';
import { crearSala } from './scene/crearSala.js';
import { crearGraderiaButacas } from './scene/crearButacas.js';
import { crearPantalla } from './scene/crearPantalla.js';
import { crearIluminacion } from './scene/iluminacion.js';
import { crearControladorCamara } from './interaction/camara.js';
import { configurarInteraccion } from './interaction/interaccion.js';

// 1. Escenas (WebGL + CSS3D para YouTube en 3D)
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x090b12, 0.007);

const cssScene = new THREE.Scene();

// 2. Cámara en perspectiva
const camera = new THREE.PerspectiveCamera(
  58,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);

// 3. Renderizador CSS3D (capa superior para video y cortinas superpuestas)
const cssRenderer = new CSS3DRenderer();
cssRenderer.setSize(window.innerWidth, window.innerHeight);
document.getElementById('css3d-container').appendChild(cssRenderer.domElement);

// 4. Renderizador WebGL con transparencia activa
const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
renderer.setClearColor(0x000000, 0);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;

document.getElementById('canvas-container').appendChild(renderer.domElement);

// 5. Grupo raíz de la sala
const salaGroup = new THREE.Group();
salaGroup.name = 'salaGroup';
scene.add(salaGroup);

// 6. Materiales PBR realistas
const maxAniso = renderer.capabilities.getMaxAnisotropy();
const materiales = crearMaterialesSala(maxAniso);

// 7. Subsistemas de la escena
const videoElement = document.getElementById('movieVideo');
const { estructuraGroup, hazMat } = crearSala(materiales);
const { graderiaGroup, listaButacas } = crearGraderiaButacas(materiales);
const pantalla = crearPantalla(videoElement, materiales, cssScene);
const iluminacion = crearIluminacion(materiales);

salaGroup.add(estructuraGroup);
salaGroup.add(graderiaGroup);
salaGroup.add(pantalla.pantallaGroup);
salaGroup.add(iluminacion.lucesGroup);

// 8. Controlador de cámara en archivo separado (js/interaction/camara.js)
const controladorCamara = crearControladorCamara(camera, renderer.domElement);

// 9. Interacción (Raycaster, HUD, YouTube/URL y teclado)
configurarInteraccion({
  camera,
  renderer,
  controladorCamara,
  listaButacas,
  pantallaCentro: pantalla.pantallaCentro,
  iluminacion,
  pantalla
});

// Carga inicial para GitHub Pages y para ejecuciones locales.
pantalla.cargarYouTube('GXltg6NJoso');
document.getElementById('btn-yt-interact').classList.remove('hidden');

// 10. Adaptación al redimensionar la ventana
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  cssRenderer.setSize(window.innerWidth, window.innerHeight);
});

// 11. Bucle principal de animación
const clock = new THREE.Clock();

function animar() {
  requestAnimationFrame(animar);
  const dt = Math.min(clock.getDelta(), 0.05);
  const reproduciendo = pantalla.estaReproduciendo();

  controladorCamara.actualizar(dt);
  iluminacion.actualizarIluminacion(dt, hazMat, reproduciendo);
  pantalla.actualizarCortinas(dt);

  renderer.render(scene, camera);
  cssRenderer.render(cssScene, camera);
}

animar();
