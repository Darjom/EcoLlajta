import * as THREE from "https://unpkg.com/three@0.161.0/build/three.module.js?module";

const mount = document.getElementById("pot3d");

if (!mount) {
  console.warn("[EcoLlajta] No existe #pot3d");
} else {
  /* =========================
     Renderer
  ========================= */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(mount.clientWidth, mount.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.appendChild(renderer.domElement);

  /* =========================
     Scene & Camera
  ========================= */
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    40,
    mount.clientWidth / mount.clientHeight,
    0.1,
    100
  );

  /* =========================
     Lights
  ========================= */
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.1));

  const dir = new THREE.DirectionalLight(0xffffff, 1.2);
  dir.position.set(6, 8, 5);
  scene.add(dir);

  /* =========================
     Helpers
  ========================= */
  function hexPoints(radius = 1) {
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      pts.push(new THREE.Vector2(Math.cos(a) * radius, Math.sin(a) * radius));
    }
    return pts;
  }

  /* =========================
     Dimensions (escala visual)
  ========================= */
  const height = 2.2;
  const outerR = 1.55;
  const innerR = 0.98;
  const bottomThickness = 0.28;
  const drainRadius = 0.18;

  /* =========================
     Material (tipo cáscara)
  ========================= */
  const material = new THREE.MeshStandardMaterial({
    color: 0xe8dfcf,
    roughness: 0.92,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  /* =========================
     Walls (paredes)
  ========================= */
  const wallShape = new THREE.Shape(hexPoints(outerR));
  const wallHole = new THREE.Path(hexPoints(innerR));
  wallShape.holes.push(wallHole);

  const wallGeo = new THREE.ExtrudeGeometry(wallShape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
  });

  // Extrusión por defecto es +Z → rotamos para que Z sea Y
  wallGeo.rotateX(-Math.PI / 2);

  const walls = new THREE.Mesh(wallGeo, material);

  /* =========================
     Bottom (base con drenaje)
  ========================= */
  const bottomShape = new THREE.Shape(hexPoints(outerR));

  const drainHole = new THREE.Path();
  drainHole.absellipse(0, 0, drainRadius, drainRadius, 0, Math.PI * 2);
  bottomShape.holes.push(drainHole);

  const bottomGeo = new THREE.ExtrudeGeometry(bottomShape, {
    depth: bottomThickness,
    bevelEnabled: false,
  });

  bottomGeo.rotateX(-Math.PI / 2);

  const bottom = new THREE.Mesh(bottomGeo, material);
  bottom.position.y = 0;

  /* =========================
     Inner shadow (profundidad)
  ========================= */
  const innerShadow = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR * 0.95, innerR, 0.9, 48, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x1a1f26,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  innerShadow.position.y = bottomThickness + 0.7;

  /* =========================
     Group
  ========================= */
  const potGroup = new THREE.Group();
  potGroup.add(bottom, walls, innerShadow);
  scene.add(potGroup);

  /* =========================
     Auto-center & camera frame
  ========================= */
  const box = new THREE.Box3().setFromObject(potGroup);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  potGroup.position.sub(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  const fov = (camera.fov * Math.PI) / 180;
  let camZ = (maxDim / 2) / Math.tan(fov / 2);
  camZ *= 1.4;

  camera.position.set(camZ * 0.9, camZ * 0.6, camZ);
  camera.lookAt(0, 0, 0);

  /* =========================
     Interaction
  ========================= */
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let targetRY = 0;
  let targetRX = 0.15;

  const canvas = renderer.domElement;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    targetRY += dx * 0.01;
    targetRX += dy * 0.01;
    targetRX = Math.max(-0.4, Math.min(0.6, targetRX));
  });

  canvas.addEventListener("pointerup", () => (dragging = false));

  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      camera.position.multiplyScalar(e.deltaY > 0 ? 1.05 : 0.95);
      camera.position.clampLength(3, 10);
      camera.lookAt(0, 0, 0);
    },
    { passive: false }
  );

  /* =========================
     Animate
  ========================= */
  let t = 0;
  function animate() {
    t += 0.006;
    potGroup.rotation.y += (targetRY - potGroup.rotation.y) * 0.08;
    potGroup.rotation.x += (targetRX - potGroup.rotation.x) * 0.08;
    potGroup.position.y = Math.sin(t * 1.4) * 0.03;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  /* =========================
     Resize
  ========================= */
  window.addEventListener("resize", () => {
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    camera.aspect = mount.clientWidth / mount.clientHeight;
    camera.updateProjectionMatrix();
  });
}