import {
  ACESFilmicToneMapping,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { organTheme } from "@/config/landingpanel/theme.config";
import type { OrganName } from "@/lib/landing.types";
import { bringToLife, createPorcelain, loadOrgan, ORDER_GLSL, sampleGrains, type OrganGrains, type Porcelain } from "@/lib/organModel";

export interface StageOrgan {
  name: OrganName;
  url: string;
  /** Side of the headline. The organ stands on the other side. */
  side: "left" | "right";
}

interface LoadedOrgan {
  mesh: Mesh;
  porcelain: Porcelain;
  grains: OrganGrains;
}

export interface OrganScene {
  setProgress: (value: number) => void;
  setPointer: (x: number, y: number) => void;
  setRunning: (running: boolean) => void;
  dispose: () => void;
}

interface OrganSceneOptions {
  canvas: HTMLCanvasElement;
  organs: readonly StageOrgan[];
  calm: boolean;
  /** Return true to show the first organ whole instead of pouring it in. */
  onReady: () => boolean;
  onError: () => void;
}

/** How each organ faces the visitor: turn, then tilt. */
const POSE: Partial<Record<OrganName, [number, number]>> = {
  heart: [-0.32, 0.06],
  lungs: [0.2, 0.04],
  eye: [-0.42, 0.1],
  brain: [0.34, 0.12],
};

const INTRO_SECONDS = 2.6;

const grainVertex = /* glsl */ `
  attribute vec3 aTo;
  attribute vec3 aToNormal;
  attribute float aFromMask;
  attribute float aToMask;
  attribute vec4 aSeed;
  uniform float uMove;
  uniform float uTime;
  uniform float uSize;
  uniform vec3 uFromGlaze;
  uniform vec3 uFromAccent;
  uniform vec3 uToGlaze;
  uniform vec3 uToAccent;
  varying vec3 vColor;
  varying float vAlpha;
  ${ORDER_GLSL}
  void main() {
    float leave = order(position) * 0.45;
    float land = 0.5 + order(aTo) * 0.45;
    float k = clamp((uMove - leave) / (land - leave), 0.0, 1.0);
    float s = k * k * (3.0 - 2.0 * k);
    float air = sin(k * 3.14159);
    vec3 p = mix(position, aTo, s);
    p += normal * air * (0.12 + 0.5 * aSeed.x * aSeed.x);
    vec3 drift = vec3(
      sin(p.y * 2.6 + uTime * 0.5 + aSeed.y * 5.0),
      cos(p.x * 2.2 - uTime * 0.4 + aSeed.z * 5.0) * 0.8 + 0.4,
      sin(p.x * 2.4 + p.y * 1.7 + aSeed.w * 5.0)
    );
    p += drift * air * (0.14 + 0.42 * aSeed.w);
    float flying = step(leave, uMove) * step(uMove, land);
    float dust = step(0.9945, aSeed.z) * step(1.0, uMove);
    p += dust * (1.0 - flying) * (aToNormal * (0.25 + 0.4 * aSeed.x) + 0.08 * drift);
    vec3 n = normalize(normalMatrix * mix(normal, aToNormal, s) + vec3(0.0, 0.0, 0.001));
    float light = 0.72 + 0.85 * max(0.0, dot(n, normalize(vec3(-0.5, 0.6, 0.65))));
    vColor = mix(mix(uFromGlaze, uFromAccent, aFromMask), mix(uToGlaze, uToAccent, aToMask), s) * light;
    vAlpha = max(flying, dust * 0.7);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = vAlpha > 0.0 ? projectionMatrix * view : vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = uSize * (0.55 + 0.9 * aSeed.y) / -view.z;
  }
`;

const grainFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, vAlpha * smoothstep(0.5, 0.32, d));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createOrganScene({ canvas, organs, calm, onReady, onError }: OrganSceneOptions): OrganScene {
  const phone = window.matchMedia("(max-width: 767px)").matches;
  const amount = phone ? 18000 : 48000;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();

  const key = new DirectionalLight("#fff0dd", 3.1);
  key.position.set(-3.2, 4.2, 4.4);
  key.castShadow = !phone;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -2.4;
  key.shadow.camera.right = key.shadow.camera.top = 2.4;
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  const rim = new DirectionalLight("#c4d8ff", 2.6);
  rim.position.set(4.2, 1.6, -3.4);
  scene.add(key, rim);

  const camera = new PerspectiveCamera(26, 1, 0.1, 40);
  const stage = new Group();
  scene.add(stage);

  const seeds = new Float32Array(amount * 4).map(() => Math.random());
  const seedAttribute = new BufferAttribute(seeds, 4);
  const grainUniforms = {
    uMove: { value: 1 },
    uTime: { value: 0 },
    uSize: { value: 10 },
    uFromGlaze: { value: new Color() },
    uFromAccent: { value: new Color() },
    uToGlaze: { value: new Color() },
    uToAccent: { value: new Color() },
  };
  const grainMaterial = new ShaderMaterial({
    vertexShader: grainVertex,
    fragmentShader: grainFragment,
    uniforms: grainUniforms,
    transparent: true,
    depthWrite: false,
  });
  const grains = new Points(new BufferGeometry(), grainMaterial);
  grains.frustumCulled = false;
  grains.visible = !calm;
  stage.add(grains);

  /* Paths of the grains. Path 0 pours the first organ in from above. */
  const paths: BufferGeometry[] = [];
  const loaded: LoadedOrgan[] = [];
  let shownPath = -1;

  const addPath = (from: OrganGrains, to: OrganGrains) => {
    const path = new BufferGeometry();
    path.setAttribute("position", from.position);
    path.setAttribute("normal", from.normal);
    path.setAttribute("aFromMask", from.mask);
    path.setAttribute("aTo", to.position);
    path.setAttribute("aToNormal", to.normal);
    path.setAttribute("aToMask", to.mask);
    path.setAttribute("aSeed", seedAttribute);
    paths.push(path);
  };

  const pourFrom = (to: OrganGrains): OrganGrains => {
    const position = new Float32Array(amount * 3);
    for (let i = 0; i < amount; i++) {
      const turn = Math.random() * Math.PI * 2;
      const wide = Math.sqrt(Math.random()) * 0.55;
      position[i * 3] = Math.cos(turn) * wide;
      position[i * 3 + 1] = 2.1 + Math.random() * 1.6;
      position[i * 3 + 2] = Math.sin(turn) * wide;
    }
    return { position: new BufferAttribute(position, 3), normal: to.normal, mask: to.mask };
  };

  let disposed = false;
  let running = true;
  let frame = 0;
  let target = 0;
  let current = 0;
  let intro = calm ? 1 : 0;
  let last = 0;
  let time = 0;
  let pointerX = 0;
  let pointerY = 0;
  let leanX = 0;
  let leanY = 0;
  let width = 0;
  let height = 0;

  const resize = () => {
    const box = canvas.parentElement!.getBoundingClientRect();
    if (!box.width || !box.height || (box.width === width && box.height === height)) return;
    width = box.width;
    height = box.height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    grainUniforms.uSize.value = height * renderer.getPixelRatio() * (phone ? 0.042 : 0.034);
  };

  /** Draws with less detail when the device can't keep up. */
  let slowFrames = 0;
  const easeLoad = (milliseconds: number) => {
    if (!document.hasFocus()) return;
    slowFrames = milliseconds > 26 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames < 30) return;
    slowFrames = 0;
    if (key.castShadow) {
      key.castShadow = false;
      return;
    }
    renderer.setPixelRatio(Math.max(0.9, renderer.getPixelRatio() * 0.8));
    width = 0;
  };

  /** Shares the scroll between holding still and flying to the next organ. */
  const moveAmount = (part: number) => MathUtils.clamp((part - 0.26) / 0.52, 0, 1);

  const draw = (now: number) => {
    if (disposed || !running) return;
    frame = requestAnimationFrame(draw);
    const step = Math.min((now - last) / 1000 || 0, 0.05);
    const before = last || now;
    last = now;
    if (!loaded.length) return;
    easeLoad(now - before);
    resize();
    time += step;
    if (intro < 1) intro = Math.min(1, intro + Math.min((now - before) / 1000 || 0, 0.2) / INTRO_SECONDS);
    const goal = Math.min(target, loaded.length - 1);
    current += (goal - current) * (calm ? 1 : 1 - Math.exp(-step * 9));

    const index = Math.min(Math.floor(current), organs.length - 1);
    const next = Math.min(index + 1, loaded.length - 1);
    const starting = intro < 1 && index === 0 && current < 0.05;
    const move = starting ? intro : moveAmount(current - index);
    const path = starting || next === index || move <= 0 ? index : index + 1;

    loaded.forEach(({ mesh, porcelain }, i) => {
      if (starting) {
        mesh.visible = i === 0;
        porcelain.setCut((move - 0.5) / 0.45, "arrive");
      } else if (calm) {
        mesh.visible = i === (move < 0.5 ? index : next);
        porcelain.setCut(-1, "leave");
      } else if (i === index) {
        mesh.visible = move < 0.46;
        porcelain.setCut(move <= 0 ? -1 : move / 0.45, "leave");
      } else {
        mesh.visible = i === next && move > 0.5;
        porcelain.setCut(move >= 1 ? 2 : (move - 0.5) / 0.45, "arrive");
      }
      mesh.castShadow = !phone && (move <= 0 || move >= 1);
    });

    if (path !== shownPath && paths[path]) {
      grains.geometry = paths[path];
      const from = organTheme[organs[Math.max(0, path - 1)].name];
      const to = organTheme[organs[path].name];
      grainUniforms.uFromGlaze.value.set(from.glaze);
      grainUniforms.uFromAccent.value.set(from.accent);
      grainUniforms.uToGlaze.value.set(to.glaze);
      grainUniforms.uToAccent.value.set(to.accent);
      shownPath = path;
    }
    grainUniforms.uMove.value = starting || path !== index ? move : 1;
    grainUniforms.uTime.value = time;

    /* Stand beside the headline on wide screens and above it on narrow ones. */
    const tall = camera.aspect < 0.95;
    const eased = MathUtils.smoothstep(move, 0.15, 0.85);
    const sideOf = (i: number) => (organs[i].side === "left" ? 1 : -1);
    const shift = starting ? sideOf(0) : MathUtils.lerp(sideOf(index), sideOf(next), eased);
    const distance = tall ? Math.max(8.6, 5.4 / camera.aspect) : 7.4;
    const halfHeight = Math.tan(MathUtils.degToRad(camera.fov / 2)) * distance;
    /* Pull back while the grains fly, then move in on the finished organ. */
    const flight = calm ? 0 : Math.sin(move * Math.PI);
    camera.position.set(0, 0, distance + flight * 1.3);
    const [turnA, tiltA] = POSE[organs[index].name] ?? [0, 0];
    const [turnB, tiltB] = POSE[organs[next].name] ?? [0, 0];
    const mixed = starting ? 0 : eased;
    /* One full turn on the way to the next organ. */
    const spin = starting ? (eased - 1) * 2.4 : next === index ? 0 : eased * Math.PI * 2;
    leanX += (pointerX - leanX) * Math.min(1, step * 4);
    leanY += (pointerY - leanY) * Math.min(1, step * 4);
    stage.position.x = tall ? 0 : shift * halfHeight * camera.aspect * 0.3;
    stage.position.y = tall ? halfHeight * 0.36 : 0;
    stage.scale.setScalar(tall ? 0.86 : 1);
    stage.rotation.y = MathUtils.lerp(turnA, turnB, mixed) + (calm ? 0 : spin + Math.sin(time * 0.5) * 0.24 + leanX * 0.3);
    stage.rotation.x = MathUtils.lerp(tiltA, tiltB, mixed) + (calm ? 0 : leanY * 0.12);

    if (!calm) {
      const whole = starting ? 0 : 1 - MathUtils.smoothstep(move, 0, 0.12);
      const formed = MathUtils.smoothstep(move, 0.92, 1);
      loaded.forEach(({ mesh, porcelain }, i) => {
        porcelain.setTime(time);
        const amount = i === index ? (next === index && !starting ? 1 : whole) : i === next ? formed : 0;
        bringToLife(organs[i].name, mesh, time, amount, leanX, leanY);
      });
    }

    renderer.render(scene, camera);
  };

  const add = async (organ: StageOrgan) => {
    const geometry = await loadOrgan(organ.name, organ.url);
    if (disposed) {
      geometry.dispose();
      return;
    }
    const porcelain = createPorcelain(organ.name, organTheme[organ.name]);
    const mesh = new Mesh(geometry, porcelain.material);
    mesh.receiveShadow = !phone;
    mesh.visible = false;
    stage.add(mesh);
    const own = sampleGrains(geometry, amount);
    const before = loaded.at(-1);
    addPath(before ? before.grains : pourFrom(own), own);
    loaded.push({ mesh, porcelain, grains: own });
  };

  const load = async () => {
    try {
      await add(organs[0]);
      if (disposed) return;
      if (onReady()) intro = 1;
      for (const organ of organs.slice(1)) await add(organ);
    } catch {
      if (!disposed && !loaded.length) onError();
    }
  };

  void load();
  frame = requestAnimationFrame(draw);

  return {
    setProgress(value) {
      target = value;
    },
    setPointer(x, y) {
      pointerX = x;
      pointerY = y;
    },
    setRunning(value) {
      if (value === running) return;
      running = value;
      cancelAnimationFrame(frame);
      if (running) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      loaded.forEach(({ mesh, porcelain }) => {
        mesh.geometry.dispose();
        porcelain.material.dispose();
      });
      paths.forEach((path) => path.dispose());
      grainMaterial.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
