import * as THREE from 'three';
import { cargarTextura } from './texturas.js';

/**
 * Construye la estructura arquitectónica completa de la sala:
 * paredes acústicas, techo, escenario, graderías escalonadas,
 * pasillo central con LEDs, pósters decorativos y proyector trasero.
 */
export function crearSala(materiales) {
  const estructuraGroup = new THREE.Group();
  estructuraGroup.name = 'estructuraGroup';

  const ancho = 15.0;
  const profundidad = 20.0;
  const altura = 6.8;
  const grosor = 0.25;

  // --- Piso base ---
  const pisoBase = new THREE.Mesh(
    new THREE.BoxGeometry(ancho, grosor, profundidad),
    materiales.alfombra
  );
  pisoBase.position.set(0, -grosor / 2, 0);
  pisoBase.receiveShadow = true;
  estructuraGroup.add(pisoBase);

  // --- Techo ---
  const techo = new THREE.Mesh(
    new THREE.BoxGeometry(ancho, grosor, profundidad),
    materiales.techo
  );
  techo.position.set(0, altura + grosor / 2, 0);
  techo.receiveShadow = true;
  estructuraGroup.add(techo);

  // --- Paredes (frontal, trasera, izquierda, derecha) ---
  const paredFrontal = new THREE.Mesh(
    new THREE.BoxGeometry(ancho, altura, grosor),
    materiales.paredAcustica
  );
  paredFrontal.position.set(0, altura / 2, -profundidad / 2);
  paredFrontal.castShadow = true;
  paredFrontal.receiveShadow = true;
  estructuraGroup.add(paredFrontal);

  const paredTrasera = new THREE.Mesh(
    new THREE.BoxGeometry(ancho, altura, grosor),
    materiales.paredAcustica
  );
  paredTrasera.position.set(0, altura / 2, profundidad / 2);
  paredTrasera.castShadow = true;
  paredTrasera.receiveShadow = true;
  estructuraGroup.add(paredTrasera);

  const paredIzq = new THREE.Mesh(
    new THREE.BoxGeometry(grosor, altura, profundidad),
    materiales.paredAcustica
  );
  paredIzq.position.set(-ancho / 2, altura / 2, 0);
  paredIzq.castShadow = true;
  paredIzq.receiveShadow = true;
  estructuraGroup.add(paredIzq);

  const paredDer = new THREE.Mesh(
    new THREE.BoxGeometry(grosor, altura, profundidad),
    materiales.paredAcustica
  );
  paredDer.position.set(ancho / 2, altura / 2, 0);
  paredDer.castShadow = true;
  paredDer.receiveShadow = true;
  estructuraGroup.add(paredDer);

  // --- Escenario frontal de madera ---
  const escenario = new THREE.Mesh(
    new THREE.BoxGeometry(ancho - 0.3, 0.45, 2.8),
    materiales.maderaEscenario
  );
  escenario.position.set(0, 0.225, -8.5);
  escenario.castShadow = true;
  escenario.receiveShadow = true;
  estructuraGroup.add(escenario);

  // --- Graderías escalonadas (5 niveles para Filas A - E) ---
  const filas = 5;
  const altoPeldaño = 0.38;
  const profundidadFila = 2.15;
  const zInicio = -3.4;

  for (let r = 0; r < filas; r++) {
    const yNivel = altoPeldaño * (r + 1);
    const zCentro = zInicio + r * profundidadFila;
    const largoBloque = r === filas - 1 ? 5.8 : profundidadFila;
    const zBloque = r === filas - 1 ? zCentro + (largoBloque - profundidadFila) / 2 : zCentro;

    const escalon = new THREE.Mesh(
      new THREE.BoxGeometry(ancho - 0.3, yNivel, largoBloque),
      materiales.alfombra
    );
    escalon.position.set(0, yNivel / 2, zBloque);
    escalon.receiveShadow = true;
    escalon.castShadow = true;
    estructuraGroup.add(escalon);

    // Tiras LED ámbar en el borde del pasillo central
    const ledGeo = new THREE.BoxGeometry(0.45, 0.03, 0.04);
    const zBorde = zCentro - profundidadFila / 2 + 0.03;

    const ledIzq = new THREE.Mesh(ledGeo, materiales.ledPasillo);
    ledIzq.position.set(-0.85, yNivel + 0.015, zBorde);
    estructuraGroup.add(ledIzq);

    const ledDer = new THREE.Mesh(ledGeo, materiales.ledPasillo);
    ledDer.position.set(0.85, yNivel + 0.015, zBorde);
    estructuraGroup.add(ledDer);
  }

  // --- Pósters decorativos en paredes laterales ---
  const posterTex1 = cargarTextura('./assets/textures/poster_1.jpg', { esColor: true });
  const posterTex2 = cargarTextura('./assets/textures/poster_2.jpg', { esColor: true });

  const crearPoster = (tex, x, y, z, rotY) => {
    const g = new THREE.Group();
    const marco = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.02, 0.06), materiales.metalOscuro);
    const lamina = new THREE.Mesh(
      new THREE.PlaneGeometry(1.26, 1.9),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 })
    );
    lamina.position.z = 0.035;
    marco.castShadow = true;
    marco.receiveShadow = true;
    lamina.castShadow = true;
    lamina.receiveShadow = true;
    g.add(marco, lamina);
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    return g;
  };

  const posicionesApliques = [-4.2, 0.8, 5.6];
  posicionesApliques.forEach((zPos, indice) => {
    estructuraGroup.add(crearPoster(
      indice % 2 === 0 ? posterTex1 : posterTex2,
      -7.33,
      4.15,
      zPos,
      Math.PI / 2
    ));
    estructuraGroup.add(crearPoster(
      indice % 2 === 0 ? posterTex2 : posterTex1,
      7.33,
      4.15,
      zPos,
      -Math.PI / 2
    ));
  });

  // --- Cabina y proyector posterior ---
  const proyectorGroup = new THREE.Group();
  proyectorGroup.name = 'proyectorGroup';

  const carcasa = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.9), materiales.metalOscuro);
  carcasa.castShadow = true;
  carcasa.receiveShadow = true;
  proyectorGroup.add(carcasa);

  const lente = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.17, 0.35, 24),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x1d4ed8, emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.8 })
  );
  lente.castShadow = true;
  lente.receiveShadow = true;
  lente.rotation.x = Math.PI / 2;
  lente.position.set(0, 0, -0.55);
  proyectorGroup.add(lente);

  // Haz de luz volumétrico simulado desde el proyector hacia la pantalla
  const hazMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const hazGeo = new THREE.ConeGeometry(4.4, 18.6, 28, 1, true);
  hazGeo.translate(0, -9.3, 0);
  hazGeo.rotateX(Math.PI / 2);
  const hazLuz = new THREE.Mesh(hazGeo, hazMat);
  hazLuz.position.set(0, 0, -0.6);
  hazLuz.lookAt(0, -2.05, -19.0);
  proyectorGroup.add(hazLuz);

  proyectorGroup.position.set(0, 5.4, 9.35);
  estructuraGroup.add(proyectorGroup);

  return { estructuraGroup, proyectorGroup, hazMat };
}
