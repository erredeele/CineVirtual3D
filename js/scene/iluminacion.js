import * as THREE from 'three';

export function configurarSombraPuntual(luz) {
  luz.castShadow = true;
  luz.shadow.mapSize.set(256, 256);
  luz.shadow.camera.near = 0.1;
  luz.shadow.camera.far = luz.distance;
  luz.shadow.bias = -0.0001;
  luz.shadow.normalBias = 0.02;
  luz.shadow.camera.updateProjectionMatrix();
}

/**
 * Sistema de iluminación mejorado:
 * - En modo Cine reduce la iluminación ambiental y de sala para conservar el
 *   ambiente oscuro sin apagar por completo los pasillos y apliques.
 */
export function crearIluminacion(materiales) {
  const lucesGroup = new THREE.Group();
  lucesGroup.name = 'lucesGroup';

  // Luz ambiental general
  const ambientLight = new THREE.AmbientLight(0xe2ebfa, 0.8);
  lucesGroup.add(ambientLight);

  // Luz hemisférica suave para dar volumen a las texturas incluso en modo cine
  const hemiLight = new THREE.HemisphereLight(0xcbd5f5, 0x3b2824, 0.65);
  hemiLight.position.set(0, 6.5, 0);
  lucesGroup.add(hemiLight);

  // Apliques laterales (3 por pared)
  const apliquesPointLights = [];
  const bombillasMat = new THREE.MeshStandardMaterial({
    color: 0xffe8c2,
    emissive: 0xffb74d,
    emissiveIntensity: 1.5,
    roughness: 0.3
  });

  const zApliques = [-4.2, 0.8, 5.6];
  [-7.22, 7.22].forEach((xPared) => {
    zApliques.forEach((zPos) => {
      const apliqueGroup = new THREE.Group();

      const cuerpo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.12, 0.42, 16),
        materiales.metalOscuro
      );
      cuerpo.castShadow = true;
      cuerpo.receiveShadow = true;
      apliqueGroup.add(cuerpo);

      const difusor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.24, 16),
        bombillasMat
      );
      difusor.position.y = 0.02;
      difusor.castShadow = true;
      difusor.receiveShadow = true;
      apliqueGroup.add(difusor);

      const point = new THREE.PointLight(0xffdca8, 4.2, 14, 1.5);
      configurarSombraPuntual(point);
      point.position.set(xPared < 0 ? 0.4 : -0.4, 0.05, 0);
      apliqueGroup.add(point);
      apliquesPointLights.push(point);

      apliqueGroup.position.set(xPared, 5.5, zPos);
      lucesGroup.add(apliqueGroup);
    });
  });

  // Luz tenue de apoyo en el pasillo central (siempre visible en modo cine)
  const luzPasillo = new THREE.PointLight(0xffcc80, 1.8, 15, 1.4);
  configurarSombraPuntual(luzPasillo);
  luzPasillo.position.set(0, 2.4, 2.2);
  lucesGroup.add(luzPasillo);

  // SpotLight del proyector trasero con sombras
  const spotProyector = new THREE.SpotLight(0xe0f2fe, 6.5, 30, Math.PI / 4.0, 0.55, 1.1);
  spotProyector.position.set(0, 5.35, 8.8);
  spotProyector.target.position.set(0, 2.8, -9.6);
  spotProyector.castShadow = true;
  spotProyector.shadow.mapSize.width = 512;
  spotProyector.shadow.mapSize.height = 512;
  spotProyector.shadow.bias = -0.0001;
  spotProyector.shadow.normalBias = 0.02;
  spotProyector.shadow.camera.near = 0.1;
  spotProyector.shadow.camera.far = spotProyector.distance;
  spotProyector.shadow.camera.updateProjectionMatrix();

  lucesGroup.add(spotProyector);
  lucesGroup.add(spotProyector.target);

  let modoProyeccion = false;

  function setModoProyeccion(activo) {
    modoProyeccion = activo;
  }

  function alternarLuces() {
    modoProyeccion = !modoProyeccion;
    return modoProyeccion;
  }

  function actualizarIluminacion(dt, hazMat, reproduciendo) {
    const factor = Math.min(1, dt * 4.0);

    // Iluminación reducida en modo cine, con luz de pasillo tenue.
    const objAmbient = modoProyeccion ? 0.12 : 0.88;
    const objHemi = modoProyeccion ? 0.1 : 0.72;
    const objAplique = modoProyeccion ? 0.65 : 5.0;
    const objPasillo = modoProyeccion ? 0.35 : 2.7;
    const objEmissive = modoProyeccion ? 0.35 : 1.5;
    const objHaz = reproduciendo ? 0.065 : 0.02;

    ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, objAmbient, factor);
    hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, objHemi, factor);
    spotProyector.intensity = THREE.MathUtils.lerp(
      spotProyector.intensity,
      modoProyeccion ? 0.8 : 6.5,
      factor
    );
    luzPasillo.intensity = THREE.MathUtils.lerp(luzPasillo.intensity, objPasillo, factor);
    bombillasMat.emissiveIntensity = THREE.MathUtils.lerp(bombillasMat.emissiveIntensity, objEmissive, factor);

    apliquesPointLights.forEach((p) => {
      p.intensity = THREE.MathUtils.lerp(p.intensity, objAplique, factor);
    });
    if (hazMat) {
      hazMat.opacity = THREE.MathUtils.lerp(hazMat.opacity, objHaz, factor);
    }
  }

  return {
    lucesGroup,
    setModoProyeccion,
    alternarLuces,
    actualizarIluminacion
  };
}
