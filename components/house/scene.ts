import {
  ACESFilmicToneMapping,
  BoxGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";

/**
 * Casa ilustrativa del sistema modular. No representa un modelo del catálogo:
 * agregar, cambiar o quitar modelos no afecta esta escena.
 */
export const houseLayers = ["base", "estructura", "paneles", "techo", "terraza"] as const;
export type HouseLayer = (typeof houseLayers)[number];
export type HouseFinish = "madera" | "claro" | "concreto";

const finishes: Record<HouseFinish, { wall: number; slat: number; frame: number; soffit: number }> = {
  madera: { wall: 0x8a5a36, slat: 0xa26c42, frame: 0x1d2022, soffit: 0x9a6840 },
  claro: { wall: 0xe4ddd0, slat: 0xb98a5c, frame: 0x34383a, soffit: 0xb98a5c },
  concreto: { wall: 0x85888a, slat: 0x5d6265, frame: 0x17191a, soffit: 0x8d6a4a },
};

/** Cuánto se separa cada parte y en qué tramo del recorrido lo hace. */
const travel: Record<HouseLayer, { to: [number, number, number]; from: number; until: number }> = {
  techo: { to: [0, 3.1, 0], from: 0, until: 0.6 },
  paneles: { to: [0, 1.35, 0], from: 0.2, until: 0.8 },
  terraza: { to: [0, 0, 2.3], from: 0.3, until: 0.85 },
  estructura: { to: [0, 0.35, 0], from: 0.4, until: 1 },
  base: { to: [0, -0.35, 0], from: 0.4, until: 1 },
};

const W = 7.32;
const D = 3.66;
const H = 2.65;
const FLOOR = 0.62;
const ease = (t: number) => t * t * (3 - 2 * t);

export type HouseScene = ReturnType<typeof createHouseScene>;

export function createHouseScene(canvas: HTMLCanvasElement, small: boolean) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));

  const scene = new Scene();
  scene.fog = new Fog(0x1a2024, 19, 36);
  const camera = new PerspectiveCamera(30, 1, 0.5, 60);

  const layers = {} as Record<HouseLayer, Group>;
  const layerMaterials = {} as Record<HouseLayer, MeshStandardMaterial[]>;
  for (const name of houseLayers) {
    layers[name] = new Group();
    layerMaterials[name] = [];
    scene.add(layers[name]);
  }

  const paint = (layer: HouseLayer, color: number, roughness = 0.8, metalness = 0, opacity = 1) => {
    const material = new MeshStandardMaterial({
      color,
      roughness,
      metalness,
      opacity,
      transparent: opacity < 1,
    });
    material.userData.opacity = opacity;
    layerMaterials[layer].push(material);
    return material;
  };

  const unit = new BoxGeometry(1, 1, 1);
  const box = (
    layer: HouseLayer,
    material: Material,
    size: [number, number, number],
    at: [number, number, number],
    shadow = true,
  ) => {
    const mesh = new Mesh(unit, material);
    mesh.scale.set(...size);
    mesh.position.set(...at);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    layers[layer].add(mesh);
    return mesh;
  };

  const helper = new Object3D();
  const row = (
    layer: HouseLayer,
    material: Material,
    count: number,
    size: [number, number, number],
    at: (index: number) => [number, number, number],
  ) => {
    const mesh = new InstancedMesh(unit, material, count);
    for (let index = 0; index < count; index += 1) {
      helper.position.set(...at(index));
      helper.rotation.set(0, 0, 0);
      helper.scale.set(...size);
      helper.updateMatrix();
      mesh.setMatrixAt(index, helper.matrix);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    layers[layer].add(mesh);
  };

  // Base: apoyos, vigas y losa.
  const footing = paint("base", 0x9a9890, 0.95);
  const slab = paint("base", 0x6d6a63, 0.9);
  const floor = paint("base", 0xb48a60, 0.65);
  for (const x of [-3.2, 0, 3.2])
    for (const z of [-1.4, 1.4]) box("base", footing, [0.42, 0.4, 0.42], [x, 0.2, z]);
  box("base", slab, [W, 0.18, D], [0, FLOOR - 0.13, 0]);
  box("base", floor, [W - 0.1, 0.04, D - 0.1], [0, FLOOR - 0.02, 0]);

  // Estructura: marco, columnas y vigas.
  const steel = paint("estructura", finishes.madera.frame, 0.45, 0.55);
  const T = 0.13;
  for (const y of [FLOOR + T / 2, FLOOR + H - T / 2]) {
    for (const z of [-D / 2, D / 2]) box("estructura", steel, [W + T, T, T], [0, y, z]);
    for (const x of [-W / 2, 0, W / 2]) box("estructura", steel, [T, T, D], [x, y, 0]);
  }
  for (const x of [-W / 2, 0, W / 2])
    for (const z of [-D / 2, D / 2]) box("estructura", steel, [T, H, T], [x, FLOOR + H / 2, z]);

  // Paneles: cerramientos, listones, vidrio y un interior sencillo.
  const wall = paint("paneles", finishes.madera.wall, 0.82);
  const slat = paint("paneles", finishes.madera.slat, 0.75);
  const inner = paint("paneles", 0xe9dfcf, 0.9);
  const trim = paint("paneles", 0x1d2022, 0.5, 0.4);
  const glass = paint("paneles", 0xa9c3c9, 0.08, 0.1, 0.2);
  const fabric = paint("paneles", 0xd9d2c4, 0.95);
  const timber = paint("paneles", 0x7c5230, 0.7);
  const leaf = paint("paneles", 0x4f6b3c, 0.9);
  const mid = FLOOR + H / 2;
  const inside = H - 2 * T;
  box("paneles", wall, [W - T, inside, 0.09], [0, mid, -D / 2]);
  box("paneles", inner, [W - T, inside, 0.02], [0, mid, -D / 2 + 0.06], false);
  for (const side of [-1, 1]) {
    box("paneles", wall, [0.09, inside, D - T], [(side * W) / 2, mid, 0]);
    box("paneles", inner, [0.02, inside, D - T], [side * (W / 2 - 0.06), mid, 0], false);
  }
  box("paneles", inner, [0.08, inside, D - 1.3], [1.28, mid, -0.55]);
  const slatStart = 1.36;
  const slatEnd = W / 2 - T;
  box("paneles", wall, [slatEnd - slatStart + 0.06, inside, 0.06], [(slatStart + slatEnd) / 2, mid, D / 2 - 0.03]);
  row("paneles", slat, 21, [0.055, inside, 0.07], (index) => [
    slatStart + 0.03 + (index * (slatEnd - slatStart - 0.06)) / 20,
    mid,
    D / 2 + 0.05,
  ]);
  const glassStart = -W / 2 + T / 2;
  const glassWidth = slatStart - glassStart;
  box("paneles", glass, [glassWidth, inside, 0.03], [glassStart + glassWidth / 2, mid, D / 2], false);
  for (let index = 0; index <= 4; index += 1)
    box("paneles", trim, [0.045, inside, 0.07], [glassStart + (index * glassWidth) / 4, mid, D / 2]);

  box("paneles", fabric, [1.75, 0.34, 0.78], [-2.35, FLOOR + 0.24, -0.95]);
  box("paneles", fabric, [1.75, 0.42, 0.2], [-2.35, FLOOR + 0.58, -1.25]);
  box("paneles", timber, [0.85, 0.07, 0.5], [-2.35, FLOOR + 0.34, 0.1]);
  box("paneles", timber, [1.5, 0.06, 0.7], [0.1, FLOOR + 0.92, -0.35]);
  box("paneles", inner, [1.3, 0.88, 0.5], [0.1, FLOOR + 0.46, -0.35]);
  box("paneles", timber, [1.9, 0.55, 0.3], [0.1, FLOOR + 1.9, -1.6]);
  const stem = new Mesh(new CylinderGeometry(0.14, 0.11, 0.3, 14), timber);
  stem.position.set(-3.25, FLOOR + 0.15, 0.95);
  layers.paneles.add(stem);
  const foliage = new ConeGeometry(0.06, 0.75, 5);
  for (let index = 0; index < 9; index += 1) {
    const blade = new Mesh(foliage, leaf);
    const angle = (index / 9) * Math.PI * 2;
    blade.position.set(-3.25 + Math.cos(angle) * 0.14, FLOOR + 0.62, 0.95 + Math.sin(angle) * 0.14);
    blade.rotation.set(Math.sin(angle) * 0.5, 0, -Math.cos(angle) * 0.5);
    layers.paneles.add(blade);
  }

  // Techo: cubierta con alero y cielo de madera.
  const roof = paint("techo", finishes.madera.frame, 0.6, 0.35);
  const soffit = paint("techo", finishes.madera.soffit, 0.7);
  const bulb = paint("techo", 0xffe2b0, 0.4);
  const top = FLOOR + H;
  box("techo", roof, [W + 0.9, 0.24, D + 2.1], [0, top + 0.17, 0.65]);
  box("techo", soffit, [W + 0.76, 0.05, D + 1.96], [0, top + 0.03, 0.65]);
  box("techo", roof, [W + 0.2, 0.08, D + 1.2], [0, top + 0.32, 0.5]);
  const spots: [number, number][] = [[-2.7, 2.35], [-0.9, 2.35], [0.9, 2.35], [2.7, 2.35]];
  for (const [x, z] of spots) box("techo", bulb, [0.13, 0.03, 0.13], [x, top - 0.005, z], false);

  // Terraza: tablones, gradas y dos sillones.
  const deck = paint("terraza", 0x9a6b45, 0.75);
  const deckEdge = paint("terraza", 0x3a2f27, 0.85);
  const cushion = paint("terraza", 0xd8d0c0, 0.95);
  const deckDepth = 1.72;
  const deckZ = D / 2 + 0.1 + deckDepth / 2;
  box("terraza", deckEdge, [W + 0.1, 0.16, deckDepth], [0, FLOOR - 0.16, deckZ]);
  row("terraza", deck, 11, [W + 0.14, 0.05, 0.14], (index) => [0, FLOOR - 0.05, D / 2 + 0.18 + index * 0.157]);
  for (const x of [-3.2, 0, 3.2]) box("terraza", deckEdge, [0.16, 0.42, 0.16], [x, 0.21, deckZ + 0.6]);
  box("terraza", deck, [1.7, 0.09, 0.36], [-0.6, FLOOR - 0.24, deckZ + deckDepth / 2 + 0.2]);
  box("terraza", deck, [1.7, 0.09, 0.36], [-0.6, FLOOR - 0.43, deckZ + deckDepth / 2 + 0.52]);
  for (const x of [1.75, 2.85]) {
    box("terraza", deckEdge, [0.68, 0.08, 0.66], [x, FLOOR + 0.2, deckZ - 0.05]);
    box("terraza", cushion, [0.6, 0.15, 0.58], [x, FLOOR + 0.31, deckZ - 0.05]);
    box("terraza", cushion, [0.6, 0.42, 0.14], [x, FLOOR + 0.52, deckZ - 0.33]);
  }

  // Terreno: césped, losas y plantas bajas.
  const ground = new Mesh(
    new CircleGeometry(9.2, 64),
    new MeshStandardMaterial({ color: 0x3b4a30, roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const stone = new MeshStandardMaterial({ color: 0x8b8a82, roughness: 0.95 });
  for (let index = 0; index < 4; index += 1) {
    const step = new Mesh(unit, stone);
    step.scale.set(1.25, 0.05, 0.55);
    step.position.set(-0.6 - index * 0.14, 0.03, 4.75 + index * 0.85);
    step.receiveShadow = true;
    scene.add(step);
  }
  const plants: [number, number, number][] = [
    [-5.1, 1.9, 1.15], [-4.7, -1.6, 1.4], [5, -1.1, 1.3], [5.2, 2.7, 1.1],
    [-2.9, 4.6, 0.7], [2.3, 4.7, 0.75], [3.6, 4.4, 0.95], [-4.4, 4, 0.95], [1.6, -3.4, 1.2], [-1.8, -3.5, 1.1],
  ];
  const blades = 13;
  const planting = new InstancedMesh(
    new ConeGeometry(0.075, 1, 4),
    new MeshStandardMaterial({ color: 0x5c7a43, roughness: 0.95 }),
    plants.length * blades,
  );
  plants.forEach(([x, z, size], plant) => {
    for (let index = 0; index < blades; index += 1) {
      const angle = index * 2.4 + plant;
      const lean = 0.25 + (index / blades) * 0.95;
      helper.position.set(
        x + Math.cos(angle) * lean * 0.36 * size,
        0.36 * size * Math.cos(lean * 0.6),
        z + Math.sin(angle) * lean * 0.36 * size,
      );
      helper.rotation.set(Math.sin(angle) * lean, 0, -Math.cos(angle) * lean);
      helper.scale.set(size, size * (0.75 + ((index * 7) % 5) * 0.07), size);
      helper.updateMatrix();
      planting.setMatrixAt(plant * blades + index, helper.matrix);
      planting.setColorAt(
        plant * blades + index,
        new Color().setHSL(0.27 + ((index + plant) % 4) * 0.012, 0.3, 0.27 + (index % 3) * 0.04),
      );
    }
  });
  planting.castShadow = true;
  scene.add(planting);

  // Luz de atardecer y luces de la casa.
  scene.add(new HemisphereLight(0xb9cbe0, 0x3a3a2c, 1.35));
  const sun = new DirectionalLight(0xffd9ad, 2.7);
  sun.position.set(-7, 9.5, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  scene.add(sun);
  const rim = new DirectionalLight(0x8fb0d6, 0.9);
  rim.position.set(8, 5, -7);
  scene.add(rim);
  const lamps = [
    new PointLight(0xffb765, 0, 7, 1.7),
    new PointLight(0xffb765, 0, 6, 1.7),
    new PointLight(0xffc27a, 0, 6, 1.8),
  ];
  lamps[0].position.set(-2, FLOOR + 2, 0.2);
  lamps[1].position.set(0.2, FLOOR + 2, 0.4);
  lamps[2].position.set(0.6, FLOOR + 2.3, 2.6);
  lamps.forEach((lamp) => scene.add(lamp));
  const halo = new Mesh(
    new CircleGeometry(5.6, 48),
    new MeshBasicMaterial({ color: 0xffb765, transparent: true, opacity: 0, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.012;
  scene.add(halo);

  const state = {
    open: 1,
    light: 0,
    yaw: -0.52,
    pitch: 0.27,
    focus: null as HouseLayer | null,
    frame: 0,
    disposed: false,
  };
  const target = new Vector3();

  const draw = () => {
    state.frame = 0;
    if (state.disposed) return;
    for (const name of houseLayers) {
      const { to, from, until } = travel[name];
      const amount = ease(MathUtils.clamp((state.open - from) / (until - from), 0, 1));
      layers[name].position.set(to[0] * amount, Math.max(to[1] * amount, 0), to[2] * amount);
    }
    lamps[0].intensity = 13 * state.light;
    lamps[1].intensity = 9 * state.light;
    lamps[2].intensity = 8 * state.light;
    glass.emissive.set(0xffa64d).multiplyScalar(0.35 * state.light);
    bulb.emissive.set(0xffd08a).multiplyScalar(2.2 * state.light);
    (halo.material as MeshBasicMaterial).opacity = 0.05 * state.light;
    sun.intensity = 2.7 - 1.15 * state.light;

    const wide = 11.4 + state.open * 0.8;
    const tall = 6.2 + state.open * 3;
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(wide / (2 * half * camera.aspect), tall / (2 * half)) + 2.2;
    target.set(0, 1.55 + state.open * 1.35, 0.7);
    camera.position.set(
      target.x + Math.sin(state.yaw) * Math.cos(state.pitch) * distance,
      target.y + Math.sin(state.pitch) * distance,
      target.z + Math.cos(state.yaw) * Math.cos(state.pitch) * distance,
    );
    (scene.fog as Fog).near = distance + 3;
    (scene.fog as Fog).far = distance + 15;
    camera.lookAt(target);
    renderer.render(scene, camera);
  };
  /** Solo se dibuja cuando algo cambia: en reposo no gasta batería. */
  const invalidate = () => {
    if (!state.frame && !state.disposed) state.frame = requestAnimationFrame(draw);
  };

  return {
    setOpen(open: number, light: number) {
      state.open = open;
      state.light = light;
      invalidate();
    },
    setFocus(focus: HouseLayer | null) {
      if (state.focus === focus) return;
      state.focus = focus;
      for (const name of houseLayers)
        for (const material of layerMaterials[name]) {
          const base = material.userData.opacity as number;
          const opacity = focus && focus !== name ? base * 0.16 : base;
          material.opacity = opacity;
          material.transparent = opacity < 1;
          material.depthWrite = opacity >= 1;
          material.needsUpdate = true;
        }
      invalidate();
    },
    setFinish(finish: HouseFinish) {
      const colors = finishes[finish];
      wall.color.set(colors.wall);
      slat.color.set(colors.slat);
      steel.color.set(colors.frame);
      trim.color.set(colors.frame);
      roof.color.set(colors.frame);
      soffit.color.set(colors.soffit);
      invalidate();
    },
    rotate(yaw: number, pitch: number) {
      state.yaw += yaw;
      state.pitch = MathUtils.clamp(state.pitch + pitch, 0.08, 1.05);
      invalidate();
    },
    resize(width: number, height: number) {
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (state.frame) cancelAnimationFrame(state.frame);
      draw();
    },
    dispose() {
      state.disposed = true;
      if (state.frame) cancelAnimationFrame(state.frame);
      scene.traverse((item) => {
        if (!(item instanceof Mesh)) return;
        item.geometry.dispose();
        (Array.isArray(item.material) ? item.material : [item.material]).forEach((m: Material) => m.dispose());
        if (item instanceof InstancedMesh) item.dispose();
      });
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
