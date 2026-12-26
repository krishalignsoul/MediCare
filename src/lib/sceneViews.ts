import {
  ACESFilmicToneMapping,
  type Camera,
  DirectionalLight,
  PCFShadowMap,
  PMREMGenerator,
  type Scene,
  type Texture,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Draws many small 3D scenes with one WebGL renderer, then copies each picture
 * to its own canvas. Browsers only allow a few WebGL canvases on a page.
 */
export interface SceneView {
  canvas: HTMLCanvasElement;
  scene: Scene;
  camera: Camera;
  /** Moves the scene on. Return false when nothing changed since the last picture. */
  update: (time: number, step: number, width: number, height: number) => boolean | void;
}

interface ActiveView extends SceneView {
  visible: boolean;
  context: CanvasRenderingContext2D;
}

/** Mouse position from -1 to 1, softened. */
export const pointer = { x: 0, y: 0 };

const mouse = { x: 0, y: 0 };
const views = new Set<ActiveView>();
let renderer: WebGLRenderer | null = null;
let room: Texture | null = null;
let ratio = 1;
let frame = 0;
let last = 0;
let time = 0;
let slowFrames = 0;

function getRenderer() {
  if (renderer) return renderer;
  renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(1);
  renderer.setSize(2, 2, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setScissorTest(true);
  const pmrem = new PMREMGenerator(renderer);
  room = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  pmrem.dispose();
  ratio = Math.min(window.devicePixelRatio, 1.75);
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (event.clientY / window.innerHeight) * 2 - 1;
  });
  return renderer;
}

/** Adds the same studio light to every scene. */
export function lightScene(scene: Scene) {
  getRenderer();
  scene.environment = room;
  scene.environmentIntensity = 0.42;
  const key = new DirectionalLight("#fff0dd", 3.1);
  key.position.set(-3.2, 4.2, 4.4);
  const rim = new DirectionalLight("#c4d8ff", 2.6);
  rim.position.set(4.2, 1.6, -3.4);
  scene.add(key, rim);
  return { key, rim };
}

function draw(now: number) {
  frame = 0;
  if (!renderer) return;
  const passed = now - last;
  const step = Math.min(passed / 1000, 0.05);
  last = now;
  time += step;
  pointer.x += (mouse.x - pointer.x) * Math.min(1, step * 5);
  pointer.y += (mouse.y - pointer.y) * Math.min(1, step * 5);

  if (document.hasFocus() && passed < 500) {
    slowFrames = passed > 26 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
    if (slowFrames > 40) {
      slowFrames = 0;
      ratio = Math.max(0.9, ratio * 0.8);
    }
  }

  let any = false;
  for (const view of views) {
    if (!view.visible) continue;
    any = true;
    const { canvas, context } = view;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) continue;
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    const resized = canvas.width !== w || canvas.height !== h;
    if (view.update(time, step, width, height) === false && !resized) continue;
    if (resized) {
      canvas.width = w;
      canvas.height = h;
    }
    const surface = renderer.domElement;
    if (surface.width < w || surface.height < h) {
      renderer.setSize(Math.max(surface.width, w), Math.max(surface.height, h), false);
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.render(view.scene, view.camera);
    context.clearRect(0, 0, w, h);
    context.drawImage(surface, 0, surface.height - h, w, h, 0, 0, w, h);
  }
  if (any) frame = requestAnimationFrame(draw);
}

function wake() {
  if (frame) return;
  last = performance.now();
  frame = requestAnimationFrame(draw);
}

/** Starts drawing a scene whenever its canvas is on screen. Returns a function that stops it. */
export function addView(view: SceneView) {
  getRenderer();
  const context = view.canvas.getContext("2d");
  if (!context) throw new Error("This browser can't draw on a canvas");
  const active: ActiveView = Object.assign(view, { visible: false, context });
  views.add(active);
  const watcher = new IntersectionObserver(
    ([entry]) => {
      active.visible = entry.isIntersecting;
      if (active.visible) wake();
    },
    { rootMargin: "80px" },
  );
  watcher.observe(view.canvas);
  return () => {
    watcher.disconnect();
    views.delete(active);
  };
}
