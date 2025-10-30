import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import GUI from "lil-gui"; // Importamos la GUI
import { FlyControls } from "three/examples/jsm/controls/FlyControls"; // Importamos FlyControls
import {
  CSS2DRenderer,
  CSS2DObject,
} from "three/examples/jsm/renderers/CSS2DRenderer";

let scene, renderer;
let camera;
let info;
let grid;
let estrella,
  Planetas = [],
  Lunas = [];
//let t0 = 0;
let accglobal = 0.001;
let timestamp;

let plano;
let raycaster;
let MAX_POINTS, npuntos, perfil;

let planetNames = ["Makuto", "Tikka", "Masala"]; // Nombres aleatorios para la creación de planetas
let planetTextures = []; // Texturas aleatorias para dichos planetas

let options = {
  modoCreacion: false,
  modoBorrado: false,
  modoNave: false,
  actSprite: true,
  colPlaneta: 0xffffff,
  tamPlaneta: 1.0,
  velPlaneta: 0.3,
  textureAct: false,
  velNave: 2.0,
}; // Opciones para la GUI

let gui = new GUI({ title: "Herramientas de operaciones espaciales" }); // Añadimos una GUI

let camcontrols; // Declaramos global en lugar de solo en init()
let flyControls; // Control de cámara libre
let t0 = new Date(); // Declaramos t0 con valor new Date() para usar flycontrols

let sprite; // Creamos el sprite para la nave

let labelRenderer; // Renderer de Etiquetas
let labels = []; // Creamos lista para almacenar las etiquetas de cada planeta

init();

animationLoop();

function init() {
  info = document.createElement("div");
  info.style.position = "absolute";
  info.style.top = "25px";
  info.style.width = "100%";
  info.style.textAlign = "center";
  info.style.color = "#fff";
  info.style.fontWeight = "bold";
  info.style.backgroundColor = "transparent";
  info.style.zIndex = "1";
  info.style.fontFamily = "Orbitron";
  info.innerHTML = `<h3 style="margin-bottom: 2px;">Sistema Solar</h3>
  <p style="margin-top: 0px;">by: Néstor Déniz González</p>`;
  document.body.appendChild(info);

  // ==== CREAMOS EL RENDERER DE LAS ETIQUETAS (2D) ====

  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.position = "absolute";
  labelRenderer.domElement.style.top = "0px";
  labelRenderer.domElement.style.pointerEvents = "none";
  document.body.appendChild(labelRenderer.domElement);

  // ==== CREACIÓN DE UN MENÚ PARA LAS FAQ ====

  // Contenedor FAQ
  const faqContainer = document.createElement("div");
  faqContainer.id = "faq";
  faqContainer.innerHTML = `
  <h3>FAQ - Sistema Solar</h3>
  <ul>
    <h4 style="color: red;">¡Advertencia!</h4>
    <p style="color: red;">No activar simultáneamente los modos Creación y Borrado, se bloquean ambos modos</p>
    <h4>Modos de uso</h4>
    <li>Modo creación: haga click en el espacio para añadir un planeta. (La textura y nombre del mismo se seleccionan aleatoriamente)</li>
    <br></br>
    <li>Modo borrado: haga clic en un planeta del espacio para eliminarlo.</li>
    <br></br>
    <li>Modo navegación: ¡navega libremente por el espacio!</li>
     <ul>
      <h4>Controles</h4>
      <li>Teclas WASD para el movimiento por el espacio.</li>
      <br></br>
      <li>Mantenga el click izquierdo del ratón y arrastre para mover la vista de la nave</li>
     </ul>
  </ul>
`;
  document.body.appendChild(faqContainer);

  // Botón FAQ
  const faqButton = document.createElement("button");
  faqButton.id = "faqButton";
  faqButton.innerText = "?";
  document.body.appendChild(faqButton);

  // Detecar el click del ratón
  faqButton.addEventListener("click", () => {
    faqContainer.classList.toggle("show");
  });

  // ==== REPRODUCTOR DE AUDIO ====

  const audioPlayer = document.createElement("audio");
  audioPlayer.id = "audioPlayer";
  audioPlayer.src = "audio/Alegend - In Flight.mp3";
  audioPlayer.controls = true; // Controles clásicos para el reproductor
  audioPlayer.autoplay = true; // Automáticamente se inicia
  audioPlayer.muted = true; // La música comienza muteada
  audioPlayer.loop = true; // Se repetirá automáticamente al acabar
  audioPlayer.volume = 0.1; // Volumen inicial del reproductor
  document.body.appendChild(audioPlayer);

  // ==== DEFINIMOS CÁMARA(S) ====

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 0, 25);

  renderer = new THREE.WebGLRenderer();
  renderer.setSize(window.innerWidth, window.innerHeight);
  document.body.appendChild(renderer.domElement);

  camcontrols = new OrbitControls(camera, renderer.domElement); // Control orbital por defecto

  //Rejilla de referencia indicando tamaño y divisiones
  grid = new THREE.GridHelper(20, 40);
  //Mostrarla en vertical
  grid.geometry.rotateX(Math.PI / 2);
  grid.position.set(0, 0, 0.05);
  //scene.add(grid); // Comentamos la rejilla para ocultarla

  // ==== AÑADIDO DE TEXTURAS (https://www.solarsystemscope.com/textures/) ====

  // ==== CARGADO DE TEXTURAS ====

  // Estrellas vía láctea
  const starsTx = new THREE.TextureLoader().load("textures/2k_stars.jpg");

  // Sol
  const solTx = new THREE.TextureLoader().load("textures/2k_sun.jpg");

  // Mercurio
  const mercurioTx = new THREE.TextureLoader().load("textures/2k_mercury.jpg");

  // Venus
  const venusTx = new THREE.TextureLoader().load(
    "textures/2k_venus_surface.jpg"
  );
  const venusAtmosphere = new THREE.TextureLoader().load(
    "textures/2k_venus_atmosphere.jpg"
  );

  // Tierra
  const tx1 = new THREE.TextureLoader().load("textures/earthmap1k.jpg");
  const txb1 = new THREE.TextureLoader().load("textures/earthbump1k.jpg");
  const txspec1 = new THREE.TextureLoader().load("textures/earthspec1k.jpg");

  //Capa de nubes
  const txalpha2 = new THREE.TextureLoader().load(
    "textures/earthcloudmaptrans_invert.jpg"
  );

  // Luna
  const lunaTx = new THREE.TextureLoader().load("textures/2k_moon.jpg");

  // Marte
  const marteTx = new THREE.TextureLoader().load("textures/2k_mars.jpg");

  // Júpiter
  const jupiterTx = new THREE.TextureLoader().load("textures/2k_jupiter.jpg");

  // Saturno
  const saturnoTx = new THREE.TextureLoader().load("textures/2k_saturn.jpg");
  const saturnoAnilloTx = new THREE.TextureLoader().load(
    "textures/2k_saturn_ring_alpha.png"
  );

  // Urano
  const uranoTx = new THREE.TextureLoader().load("textures/2k_uranus.jpg");

  // Neptuno
  const neptunoTx = new THREE.TextureLoader().load("textures/2k_neptune.jpg");

  // Texturas planetas ficticios
  const ceresTx = new THREE.TextureLoader().load(
    "textures/2k_ceres_fictional.jpg"
  );
  const erisTx = new THREE.TextureLoader().load(
    "textures/2k_eris_fictional.jpg"
  );
  const haumeaTx = new THREE.TextureLoader().load(
    "textures/2k_haumea_fictional.jpg"
  );
  const makemakeTx = new THREE.TextureLoader().load(
    "textures/2k_makemake_fictional.jpg"
  );

  // Añadimos a planetTextures
  planetTextures = [ceresTx, erisTx, haumeaTx, makemakeTx];

  // Cambiamos la textura de la escena
  scene.background = starsTx;

  // ==== CREACIÓN DEL SOL ====

  Estrella(1.8, 0xffffff, "Sol", solTx);
  //Planeta(0.5, 4.0, 1.0, 0x00ff00, 1.0, 1.5);
  //Planeta(0.8, 5.8, -1.2, 0xffff0f, 1.0, 1.0);

  // Luz direccional (el sol)
  const sunLight = new THREE.PointLight(0xffffff, 2, 0);
  sunLight.position.set(0, 0, 0);
  sunLight.castShadow = true;
  scene.add(sunLight);

  // Luz ambiental
  const ambientLight = new THREE.AmbientLight(0x444444);
  scene.add(ambientLight);

  // ==== CREACIÓN DE LOS PLANETAS

  Planeta(0.3, 5.8, -2.7, 0xffffff, 0.4, 0.4, "Mercurio", mercurioTx); // Mercurio
  Planeta(0.45, 5.8, -1.61, 0xffffff, 0.7, 0.7, "Venus", venusTx); // Venus

  Planeta(0.5, 5.8, -1.2, 0xffffff, 1.1, 1.1, "Tierra", tx1, txb1, txspec1); // Tierra
  Planeta(
    0.55,
    5.8,
    -1.2,
    0xffffff,
    1.1,
    1.1,
    undefined, // Nombre
    undefined, // Textura
    undefined, // Rugosidad
    undefined, // Especular
    txalpha2 // Textura Alpha
  ); // Nubes tierra

  Planeta(0.45, 5.8, -0.73, 0xffffff, 1.5, 1.5, "Marte", marteTx); // Marte
  Planeta(1.4, 5.8, -0.5, 0xffffff, 2.0, 2.0, "Júpiter", jupiterTx); // Júpiter

  Planeta(1.1, 5.8, -0.42, 0xffffff, 2.6, 2.6, "Saturno", saturnoTx); // Saturno

  // Añadir el anilo de saturno
  {
    const geometry = new THREE.RingGeometry(1.5, 2.5, 64);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      map: saturnoAnilloTx,
      transparent: true,
    });

    let anillo = new THREE.Mesh(geometry, material);

    anillo.rotation.x = Math.PI / 2;

    Planetas[6].add(anillo);
  }

  Planeta(1.0, 5.8, -0.38, 0xffffff, 3.1, 3.1, "Urano", uranoTx); // Urano
  Planeta(0.8, 5.8, -0.25, 0xffffff, 3.6, 3.6, "Neptuno", neptunoTx); // Neptuno

  Luna(Planetas[2], 0.15, 0.75, -3.5, 0xffffff, 0.0, lunaTx);

  // ==== IMPLEMENTACIÓN PARA CREAR PLANETAS CUANDO SE PULSE EN LA PANTALLA ====

  // Variable necesaria para la línea
  MAX_POINTS = 1000;

  //Creo un plano en z=0 que no muestro para la intersección
  const geometryp = new THREE.PlaneGeometry(60, 60);
  const materialp = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
  });
  plano = new THREE.Mesh(geometryp, materialp);
  plano.visible = false;
  plano.position.set(0, 0, 0);
  scene.add(plano);

  //Rayo para intersección
  raycaster = new THREE.Raycaster();

  //Polilínea dinámica prealojada ver https://threejs.org/docs/#manual/en/introduction/How-to-update-things
  let geometry = new THREE.BufferGeometry();
  // Tres valores por vértice
  let positions = new Float32Array(MAX_POINTS * 3);
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  //Rango a dibujar
  npuntos = 0;
  geometry.setDrawRange(0, npuntos);
  let material = new THREE.LineBasicMaterial({ color: 0xff0000 });
  perfil = new THREE.Line(geometry, material);
  //Añade al grafo de escena
  scene.add(perfil);

  // ==== AÑADIDO DE LA NAVE (Cámara Libre) ====

  // Cargamos un PNG como sprite para la nave en la escena
  const loader = new THREE.TextureLoader();
  const texture = loader.load("textures/necronomicom-P5.png");

  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
  });

  sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(2, 2, 0); // tamaño del PNG
  sprite.position.set(-20, -6, 5); // posición en el espacio
  scene.add(sprite); // Añadimos la nave a la escena

  // ==== AÑADIDO DE LAS OPCIONES A LA GUI ====

  // Modo creación
  const creationFolder = gui.addFolder("Modo Creación");
  creationFolder
    .add(options, "modoCreacion")
    .name("Creación de planetas")
    .onChange((value) => {
      if (value) {
        document.addEventListener("mousedown", onDocumentMouseDown);
      } else {
        document.removeEventListener("mousedown", onDocumentMouseDown);
      }
    });
  creationFolder.addColor(options, "colPlaneta").name("Color planeta");
  creationFolder.add(options, "tamPlaneta", 0.3, 5, 0.1).name("Tamaño planeta");
  creationFolder
    .add(options, "velPlaneta", 0.3, 5, 0.1)
    .name("Velocidad planeta");
  creationFolder.add(options, "textureAct").name("¿Activar textura al crear?");
  creationFolder.open();

  // Modo borrado
  const deletionFolder = gui.addFolder("Modo Borrado");
  deletionFolder
    .add(options, "modoBorrado")
    .name("Borrado de planetas")
    .onChange((value) => {
      if (value) {
        document.addEventListener("mousedown", onDocumentMouseDown);
      } else {
        document.removeEventListener("mousedown", onDocumentMouseDown);
      }
    });

  // Modo navegación
  const navegationFolder = gui.addFolder("Modo navegación");
  navegationFolder
    .add(options, "modoNave")
    .name("Modo Nave (Cámara Libre)")
    .onChange((value) => {
      if (value) {
        camcontrols.enabled = false; // Desactivamos la cámara orbital

        //camera.position.set(0, -30, 10);

        // Posicionamos cámara justo detrás del sprite
        const offset = new THREE.Vector3(0, 1.5, 6); // altura y distancia detrás
        camera.position.copy(sprite.position).add(offset);
        camera.lookAt(sprite.position);

        // Controles de vuelo
        flyControls = new FlyControls(camera, renderer.domElement);
        flyControls.dragToLook = true;
        flyControls.movementSpeed = 0.001;
        flyControls.rollSpeed = 0.001;
      } else {
        camcontrols.enabled = true; // Activamos la cámara orbital
        flyControls = null; // Desactivamos la cámara libre

        sprite.position.set(-20, -6, 5); // posición en el espacio (la restablecemos a la original al salir del modo)
      }
    });
  navegationFolder.add(options, "velNave", 1, 30, 0.1).name("Velocidad Nave");
  navegationFolder
    .add(options, "actSprite")
    .name("¿Mostrar nave?")
    .onChange((value) => {
      if (value) {
        sprite.visible = true;
      } else {
        sprite.visible = false;
      }
    });
}

function Estrella(rad, col, nombre = undefined, texture = undefined) {
  let geometry = new THREE.SphereBufferGeometry(rad, 27, 27);
  let material = new THREE.MeshBasicMaterial({ color: col });

  // Añadido de la textura
  if (texture != undefined) {
    material.map = texture;
  }

  estrella = new THREE.Mesh(geometry, material);

  estrella.rotation.x = Math.PI / 2;

  // Añadido del nombre
  if (nombre != undefined) {
    // Creamos las etiquetas para los nombres
    const div = document.createElement("div");
    div.className = "label";
    div.textContent = nombre;
    div.style.color = "white";
    div.style.fontSize = "20px";
    const label = new CSS2DObject(div);
    label.position.set(0, rad + 0.5, 0); // Etiqueta encima del planeta
    estrella.add(label);
    labels.push(label);
  }

  scene.add(estrella);
}

function Planeta(
  radio,
  dist,
  vel,
  col,
  f1,
  f2,
  nombre = undefined,
  texture = undefined,
  texbump = undefined,
  texspec = undefined,
  texalpha = undefined,
  sombra = false
) {
  let geometry = new THREE.SphereBufferGeometry(radio, 20, 20);
  let material = new THREE.MeshPhongMaterial({ color: col });

  //Textura
  if (texture != undefined) {
    material.map = texture;
  }
  //Rugosidad
  if (texbump != undefined) {
    material.bumpMap = texbump;
    material.bumpScale = 0.1;
  }

  //Especular
  if (texspec != undefined) {
    material.specularMap = texspec;
    material.specular = new THREE.Color("orange");
  }

  //Transparencia
  if (texalpha != undefined) {
    //Con mapa de transparencia
    material.alphaMap = texalpha;
    material.transparent = true;
    material.side = THREE.DoubleSide;
    material.opacity = 1.0;

    //Sin mapa de transparencia
    /*material.transparent = true;
    material.side = THREE.DoubleSide;
    material.opacity = 0.8;
    material.transparent = true;
    material.depthWrite = false;*/
  }

  let planeta = new THREE.Mesh(geometry, material);

  planeta.userData.dist = dist;
  planeta.userData.speed = vel;
  planeta.userData.f1 = f1;
  planeta.userData.f2 = f2;

  planeta.rotation.x = Math.PI / 2; // inversión de polos para que los planetas estén bien alineados

  // Añadimos el nombre a los planetas

  // Añadido del nombre
  if (nombre != undefined) {
    // Creamos las etiquetas para los nombres
    const div = document.createElement("div");
    div.className = "label";
    div.textContent = nombre;
    div.style.color = "white";
    div.style.fontSize = "12px";
    const label = new CSS2DObject(div); // Para poder colocar en el espacio 3D
    label.position.set(0, radio + 0.5, 0); // Etiqueta encima del planeta
    planeta.add(label); // La etiqueta se añade al planeta -> planeta se añade a la escena

    labels.push(label);
    planeta.userData.label = label; // Asociamos la etiqueta al planeta
  }

  // Por último, añadimos los planetas a la lista Planetas y a la escena

  Planetas.push(planeta);
  scene.add(planeta);

  //Dibuja trayectoria, con
  let curve = new THREE.EllipseCurve(
    0,
    0, // centro
    dist * f1,
    dist * f2 // radios elipse
  );
  //Crea geometría
  let points = curve.getPoints(50);
  let geome = new THREE.BufferGeometry().setFromPoints(points);
  let mate = new THREE.LineBasicMaterial({ color: 0xffffff });
  // Objeto
  let orbita = new THREE.Line(geome, mate);
  scene.add(orbita);
  planeta.userData.orbita = orbita; // Asociamos la órbita al planeta
}

function Luna(planeta, radio, dist, vel, col, angle, texture = undefined) {
  var pivote = new THREE.Object3D();
  pivote.rotation.x = angle;
  planeta.add(pivote);
  var geom = new THREE.SphereGeometry(radio, 10, 10);
  var mat = new THREE.MeshBasicMaterial({ color: col });
  var luna = new THREE.Mesh(geom, mat);
  luna.userData.dist = dist;
  luna.userData.speed = vel;

  //Textura
  if (texture != undefined) {
    mat.map = texture;
  }

  luna.rotation.x = Math.PI / 2; // Corregimos la orientación de la Luna

  Lunas.push(luna);
  pivote.add(luna);
}

//Bucle de animación
function animationLoop() {
  timestamp = (Date.now() - t0) * accglobal;

  requestAnimationFrame(animationLoop);

  //Modifica rotación de todos los objetos
  for (let object of Planetas) {
    object.position.x =
      Math.cos(timestamp * object.userData.speed) *
      object.userData.f1 *
      object.userData.dist;
    object.position.y =
      Math.sin(timestamp * object.userData.speed) *
      object.userData.f2 *
      object.userData.dist;

    object.rotation.y += 0.01;
  }

  for (let object of Lunas) {
    object.position.x =
      Math.cos(timestamp * object.userData.speed) * object.userData.dist;
    object.position.y =
      Math.sin(timestamp * object.userData.speed) * object.userData.dist;
  }

  // ==== MODO NAVE ====

  if (options.modoNave && flyControls) {
    /*// La rapidez varía según cuanto pase el tiempo
    let t1 = new Date();
    let secs = (t1 - t0) / 1000;
    flyControls.update(1 * secs);*/

    flyControls.update(options.velNave); // La velocidad se actualiza según la GUI

    // Dirección actual de la cámara
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.normalize();

    // Colocamos el sprite justo delante de la cámara
    const offsetFront = forward.clone().multiplyScalar(4);
    const offsetUp = new THREE.Vector3(0, -1.5, 0);
    sprite.position.copy(camera.position).add(offsetFront).add(offsetUp);

    // La nave mira en la misma dirección que la cámara
    sprite.lookAt(camera.position.clone().add(forward));

    // Forzamos el sprite a que esté de frente a la cámara
    // para evitar que se recorte parte del mismo en ciertos ángulos
    sprite.quaternion.copy(camera.quaternion);
  }

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

function onDocumentMouseDown(event) {
  // Planetas máximos que pueden existir en total
  const MAX_PLANETS = 100; // Ponemos un número relativamente alto

  if (Planetas.length >= MAX_PLANETS) {
    return;
  }

  //Conversión coordenadas del puntero
  const mouse = {
    x: (event.clientX / renderer.domElement.clientWidth) * 2 - 1,
    y: -(event.clientY / renderer.domElement.clientHeight) * 2 + 1,
  };

  //Intersección, define rayo
  raycaster.setFromCamera(mouse, camera);

  // ==== ACTIVAMOS EL MODO CREACIÓN ====
  if (options.modoCreacion == true && options.modoBorrado == false) {
    // Intersecta
    const intersects = raycaster.intersectObject(plano);

    // ¿Hay alguna intersección?
    if (intersects.length > 0) {
      const point = intersects[0].point;
      const dist = Math.sqrt(point.x * point.x + point.y * point.y);
      if (options.textureAct == true) {
        Planeta(
          options.tamPlaneta, // tamaño del planeta (slider)
          dist,
          options.velPlaneta, // Velocidad (slider)
          options.colPlaneta, // Color del planeta (slider)
          1.0,
          1.0,
          planetNames[Math.floor(Math.random() * planetNames.length)], // nombre aleatorio
          planetTextures[Math.floor(Math.random() * planetTextures.length)]
        );
      } else {
        Planeta(
          options.tamPlaneta, // tamaño del planeta (slider)
          dist,
          options.velPlaneta, // Velocidad (slider)
          options.colPlaneta, // Color del planeta (slider)
          1.0,
          1.0,
          planetNames[Math.floor(Math.random() * planetNames.length)], // nombre aleatorio
          undefined // Textura undefined si no se activa la opción
        );
      }
    }
  }

  // ==== ACTIVAMOS EL MODO BORRADO ====
  if (options.modoCreacion == false && options.modoBorrado == true) {
    // Intersecta a un planeta
    const intersects = raycaster.intersectObjects(Planetas);
    const intersectOrbit = raycaster.intersectObject(scene);

    // ¿Hay alguna intersección?
    if (intersects.length > 0) {
      const victim = intersects[0].object;

      // Eliminamos la órbita del planeta víctima
      scene.remove(victim.userData.orbita);

      // Eliminamos la etiqueta del planeta víctima
      victim.remove(victim.userData.label);
      labels = labels.filter((l) => l !== victim.userData.label);

      // Eliminamos el planeta víctima
      scene.remove(victim);
      Planetas = Planetas.filter((p) => p !== victim);
    }
  }
}
