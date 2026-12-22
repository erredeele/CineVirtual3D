import * as THREE from 'three';

const loader = new THREE.TextureLoader();

/**
 * Carga una textura PBR con repetición configurable y filtrado anisotrópico.
 */
export function cargarTextura(ruta, { repetirX = 1, repetirY = 1, esColor = true, maxAnisotropy = 8 } = {}) {
  const tex = loader.load(ruta);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repetirX, repetirY);
  tex.anisotropy = maxAnisotropy;
  if (esColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/**
 * Crea el conjunto de materiales PBR realistas de la sala de cine.
 */
export function crearMaterialesSala(maxAnisotropy = 8) {
  // 1. Alfombra cinematográfica
  const carpetColor = cargarTextura('./assets/textures/carpet_color.jpg', { repetirX: 7, repetirY: 9, esColor: true, maxAnisotropy });
  const carpetBump = cargarTextura('./assets/textures/carpet_bump.jpg', { repetirX: 7, repetirY: 9, esColor: false, maxAnisotropy });
  const carpetRough = cargarTextura('./assets/textures/carpet_roughness.jpg', { repetirX: 7, repetirY: 9, esColor: false, maxAnisotropy });

  const alfombra = new THREE.MeshStandardMaterial({
    map: carpetColor,
    bumpMap: carpetBump,
    bumpScale: 0.03,
    roughnessMap: carpetRough,
    roughness: 0.92,
    metalness: 0.02
  });

  // 2. Paneles acústicos de paredes
  const wallColor = cargarTextura('./assets/textures/acoustic_wall_color.jpg', { repetirX: 6, repetirY: 3, esColor: true, maxAnisotropy });
  const wallBump = cargarTextura('./assets/textures/acoustic_wall_bump.jpg', { repetirX: 6, repetirY: 3, esColor: false, maxAnisotropy });

  const paredAcustica = new THREE.MeshStandardMaterial({
    map: wallColor,
    bumpMap: wallBump,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.05
  });

  // 3. Techo acústico
  const ceilColor = cargarTextura('./assets/textures/ceiling_color.jpg', { repetirX: 6, repetirY: 8, esColor: true, maxAnisotropy });
  const ceilBump = cargarTextura('./assets/textures/ceiling_bump.jpg', { repetirX: 6, repetirY: 8, esColor: false, maxAnisotropy });

  const techo = new THREE.MeshStandardMaterial({
    map: ceilColor,
    bumpMap: ceilBump,
    bumpScale: 0.02,
    roughness: 0.95,
    metalness: 0.0
  });

  // 4. Madera oscura del escenario
  const woodColor = cargarTextura('./assets/textures/wood_stage_color.jpg', { repetirX: 5, repetirY: 2, esColor: true, maxAnisotropy });
  const woodBump = cargarTextura('./assets/textures/wood_stage_bump.jpg', { repetirX: 5, repetirY: 2, esColor: false, maxAnisotropy });

  const maderaEscenario = new THREE.MeshStandardMaterial({
    map: woodColor,
    bumpMap: woodBump,
    bumpScale: 0.025,
    roughness: 0.55,
    metalness: 0.08
  });

  // 5. Terciopelo rojo para butacas y cortinas
  const velvetColor = cargarTextura('./assets/textures/velvet_color.jpg', { repetirX: 2, repetirY: 2, esColor: true, maxAnisotropy });
  const velvetBump = cargarTextura('./assets/textures/velvet_bump.jpg', { repetirX: 2, repetirY: 2, esColor: false, maxAnisotropy });
  const velvetRough = cargarTextura('./assets/textures/velvet_roughness.jpg', { repetirX: 2, repetirY: 2, esColor: false, maxAnisotropy });

  const terciopeloBase = new THREE.MeshStandardMaterial({
    map: velvetColor,
    bumpMap: velvetBump,
    bumpScale: 0.025,
    roughnessMap: velvetRough,
    roughness: 0.86,
    metalness: 0.04
  });

  // 6. Metal oscuro para estructuras y proyector
  const metalOscuro = new THREE.MeshStandardMaterial({
    color: 0x1c1f26,
    roughness: 0.42,
    metalness: 0.65
  });

  // 7. LED cálido de escalones del pasillo
  const ledPasillo = new THREE.MeshBasicMaterial({
    color: 0xffb74d
  });

  return {
    alfombra,
    paredAcustica,
    techo,
    maderaEscenario,
    terciopeloBase,
    metalOscuro,
    ledPasillo
  };
}
