import * as THREE from 'three';

/**
 * Construye una butaca compuesta (Group) con cojín, respaldo ergonómico,
 * apoyabrazos y base metálica.
 */
export function crearButaca(filaLetra, numero, materiales) {
  const butacaGroup = new THREE.Group();
  butacaGroup.name = `butaca_${filaLetra}_${numero}`;

  // Clonamos el material de terciopelo para permitir resaltado individual (hover / seleccionado)
  const tapizMat = materiales.terciopeloBase.clone();

  // Base metálica
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.19, 0.28, 16),
    materiales.metalOscuro
  );
  base.position.set(0, 0.14, 0);
  base.receiveShadow = true;
  butacaGroup.add(base);

  // Cojín del asiento
  const cojin = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.18, 0.68),
    tapizMat
  );
  cojin.position.set(0, 0.36, 0.02);
  cojin.receiveShadow = true;
  butacaGroup.add(cojin);

  // Respaldo ligeramente reclinado
  const respaldo = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.82, 0.16),
    tapizMat
  );
  respaldo.position.set(0, 0.78, 0.32);
  respaldo.rotation.x = 0.14;
  respaldo.receiveShadow = true;
  butacaGroup.add(respaldo);

  // Cabecera acolchada superior
  const cabecera = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.18, 0.18),
    tapizMat
  );
  cabecera.position.set(0, 1.15, 0.36);
  cabecera.castShadow = true;
  butacaGroup.add(cabecera);

  // Apoyabrazos izquierdo y derecho
  const brazoGeo = new THREE.BoxGeometry(0.1, 0.12, 0.62);
  const soporteBrazoGeo = new THREE.BoxGeometry(0.08, 0.34, 0.12);

  [-0.43, 0.43].forEach((xPos) => {
    const brazo = new THREE.Mesh(brazoGeo, materiales.metalOscuro);
    brazo.position.set(xPos, 0.58, 0.04);
    butacaGroup.add(brazo);

    const soporte = new THREE.Mesh(soporteBrazoGeo, materiales.metalOscuro);
    soporte.position.set(xPos, 0.36, -0.15);
    butacaGroup.add(soporte);
  });

  butacaGroup.userData = {
    esButaca: true,
    fila: filaLetra,
    numero,
    etiqueta: `Fila ${filaLetra} - Asiento ${numero}`,
    tapizMat
  };

  // Asociamos cada malla hija a su butaca padre para facilitar el Raycaster
  butacaGroup.traverse((child) => {
    if (child.isMesh) {
      child.userData.butacaParent = butacaGroup;
    }
  });

  return butacaGroup;
}

/**
 * Genera la gradería completa de butacas organizadas en jerarquía:
 * graderiaGroup -> fila_A..E -> butaca_i_j
 */
export function crearGraderiaButacas(materiales) {
  const graderiaGroup = new THREE.Group();
  graderiaGroup.name = 'graderiaGroup';

  const letrasFilas = ['A', 'B', 'C', 'D', 'E'];
  const altoPeldaño = 0.38;
  const profundidadFila = 2.15;
  const zInicio = -3.4;

  // 4 asientos a la izquierda y 4 a la derecha del pasillo central
  const posicionesX = [-5.4, -4.2, -3.0, -1.8, 1.8, 3.0, 4.2, 5.4];
  const listaButacas = [];

  letrasFilas.forEach((letra, rIdx) => {
    const filaGroup = new THREE.Group();
    filaGroup.name = `fila_${letra}`;

    const yNivel = altoPeldaño * (rIdx + 1);
    const zFila = zInicio + rIdx * profundidadFila;
    filaGroup.position.set(0, yNivel, zFila);

    posicionesX.forEach((xPos, cIdx) => {
      const numero = cIdx + 1;
      const butaca = crearButaca(letra, numero, materiales);
      butaca.position.set(xPos, 0, 0);

      // Posición exacta de la cámara en primera persona (altura de los ojos)
      butaca.userData.camPos = new THREE.Vector3(xPos, yNivel + 1.2, zFila - 0.08);
      filaGroup.add(butaca);
      listaButacas.push(butaca);
    });

    graderiaGroup.add(filaGroup);
  });

  return { graderiaGroup, listaButacas };
}
