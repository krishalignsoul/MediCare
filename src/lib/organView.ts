import { Group, MathUtils, Mesh, PerspectiveCamera, Scene } from "three";
import { organTheme } from "@/config/landingpanel/theme.config";
import { ASSETS } from "@/constants/assets";
import type { OrganName } from "@/lib/landing.types";
import { bringToLife, createPorcelain, loadOrgan } from "@/lib/organModel";
import { addView, lightScene, pointer } from "@/lib/sceneViews";

const POSE: Record<OrganName, [number, number]> = {
  heart: [-0.32, 0.06],
  lungs: [0, 0.04],
  eye: [-0.42, 0.1],
  brain: [0.5, 0.14],
  tooth: [-0.35, 0.12],
  knee: [-0.4, 0.05],
};

export interface OrganView {
  setActive: (active: boolean) => void;
  dispose: () => void;
}

/** One living organ on its own canvas. */
export async function createOrganView(canvas: HTMLCanvasElement, name: OrganName, onReady: () => void): Promise<OrganView> {
  const geometry = await loadOrgan(name, ASSETS.models[name]);
  const phone = window.matchMedia("(max-width: 767px)").matches;
  const scene = new Scene();
  lightScene(scene);
  const porcelain = createPorcelain(name, organTheme[name]);
  const mesh = new Mesh(geometry, porcelain.material);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox!;
  mesh.position.set(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, name === "eye" ? 0 : -(box.min.z + box.max.z) / 2);
  const pivot = new Group();
  pivot.add(mesh);
  scene.add(pivot);
  const camera = new PerspectiveCamera(22, 1, 0.1, 60);
  const tall = (box.max.y - box.min.y) / 2;
  const wide = (box.max.x - box.min.x) / 2;
  const [turn, tilt] = POSE[name];

  let active = false;
  let spin = 0;
  let drawn = false;

  const remove = addView({
    canvas,
    scene,
    camera,
    update(time, step, width, height) {
      /* Phones only animate the organ that is chosen. */
      const resting = phone && !active && spin <= 0;
      if (resting && drawn) return false;
      spin = Math.max(0, spin - step / 1.3);
      const whirl = MathUtils.smootherstep(1 - spin, 0, 1) * Math.PI * 2;
      const sway = resting ? 0 : Math.sin(time * 0.7) * (name === "eye" ? 0.12 : 0.42);
      pivot.rotation.set(tilt + pointer.y * 0.16, turn + sway + whirl + pointer.x * 0.3, 0);
      porcelain.setTime(time);
      bringToLife(name, mesh, time, 1, pointer.x, pointer.y);
      camera.aspect = width / height;
      const half = Math.max(tall, wide / camera.aspect) * 1.1;
      camera.position.z = half / Math.tan(MathUtils.degToRad(camera.fov / 2)) + 0.6;
      camera.updateProjectionMatrix();
      if (!drawn) {
        drawn = true;
        onReady();
      }
    },
  });

  return {
    setActive(value) {
      if (value && !active) spin = 1;
      active = value;
    },
    dispose() {
      remove();
      porcelain.material.dispose();
    },
  };
}
