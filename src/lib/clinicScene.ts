import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { addView, lightScene, pointer } from "@/lib/sceneViews";
import { COLORS, gloss, metal, plate, porcelain } from "@/lib/sceneShapes";
import { disposeScene } from "@/lib/visitScene";

interface Piece {
  item: Object3D;
  /** When it lands, from 0 to 1. */
  at: number;
  y: number;
  drop: number;
}

const settle = (t: number) => {
  const k = MathUtils.clamp(t, 0, 1) - 1;
  return 1 + 2.4 * k * k * k + 1.4 * k * k;
};

/** A small hospital that builds itself, floor by floor, as it scrolls into view. */
export async function createClinicScene(canvas: HTMLCanvasElement, onReady: () => void) {
  const scene = new Scene();
  const { key } = lightScene(scene);
  key.position.set(-5, 9, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, far: 26 });
  key.shadow.radius = 5;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.03;

  const model = new Group();
  scene.add(model);
  const pieces: Piece[] = [];
  const put = (item: Object3D, x: number, y: number, z: number, at: number, drop = 2.4) => {
    item.position.set(x, y, z);
    model.add(item);
    pieces.push({ item, at, y, drop });
    return item;
  };

  const white = porcelain("#f7efe6");
  const soft = porcelain("#e9dccf");
  const garnet = gloss();
  const gold = metal();
  const glass = new MeshPhysicalMaterial({ color: "#7fa3cf", roughness: 0.08, metalness: 0.2, clearcoat: 1 });
  const roof = new MeshPhysicalMaterial({ color: COLORS.garnet, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.4 });

  /* Ground */
  const ground = new Mesh(plate(8.4, 6.4, 0.4, 0.9, 0.08), porcelain("#b9c6a2"));
  ground.rotation.x = -Math.PI / 2;
  put(ground, 0, -0.2, 0, 0, 0.6);
  const road = new Mesh(plate(8.2, 1.15, 0.06, 0.2, 0.02), porcelain("#8b97ab"));
  road.rotation.x = -Math.PI / 2;
  put(road, 0, 0.02, 2.2, 0.06, 0.6);
  const path = new Mesh(plate(1.5, 1.1, 0.06, 0.12, 0.02), soft);
  path.rotation.x = -Math.PI / 2;
  put(path, -0.4, 0.03, 1.2, 0.08, 0.6);

  /* Main building */
  const floorHeight = 0.86;
  const box = new RoundedBoxGeometry(4.3, floorHeight - 0.08, 2.3, 4, 0.08);
  const slab = new RoundedBoxGeometry(4.5, 0.1, 2.5, 3, 0.04);
  const pane = new BoxGeometry(0.42, 0.44, 0.05);
  const place = new Matrix4();
  for (let level = 0; level < 3; level++) {
    const floor = new Group();
    floor.add(new Mesh(box, white));
    const top = new Mesh(slab, level === 2 ? roof : soft);
    top.position.y = floorHeight / 2;
    floor.add(top);
    const spots: [number, number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const x = -1.72 + i * 0.69;
      if (level > 0 || i < 1 || i > 2) spots.push([x, 1.15, 0]);
      spots.push([x, -1.15, 0]);
    }
    for (let i = 0; i < 3; i++) spots.push([-0.7 + i * 0.7, 2.15, 1], [-0.7 + i * 0.7, -2.15, 1]);
    const windows = new InstancedMesh(pane, glass, spots.length);
    spots.forEach(([a, b, side], i) => {
      place.makeRotationY(side ? Math.PI / 2 : 0);
      place.setPosition(side ? b : a, 0, side ? a : b);
      windows.setMatrixAt(i, place);
    });
    floor.add(windows);
    put(floor, -0.4, 0.45 + level * floorHeight, -0.45, 0.14 + level * 0.13);
  }

  /* Entrance */
  const entrance = new Group();
  const doors = new Mesh(new BoxGeometry(1.1, 0.68, 0.06), glass);
  const canopy = new Mesh(new RoundedBoxGeometry(1.7, 0.12, 0.8, 3, 0.05), roof);
  canopy.position.set(0, 0.42, 0.36);
  const bar = new Mesh(new BoxGeometry(0.04, 0.68, 0.08), gold);
  entrance.add(doors, canopy, bar);
  for (const side of [-1, 1]) {
    const post = new Mesh(new CylinderGeometry(0.04, 0.04, 0.78, 20), gold);
    post.position.set(side * 0.74, 0.02, 0.66);
    entrance.add(post);
  }
  put(entrance, -0.67, 0.4, 0.74, 0.5, 1.2);

  /* Tower with the lift and the sign */
  const tower = new Group();
  tower.add(new Mesh(new RoundedBoxGeometry(1.3, 3.7, 1.7, 4, 0.1), soft));
  const strip = new Mesh(new BoxGeometry(0.44, 3.1, 0.05), glass);
  strip.position.z = 0.86;
  tower.add(strip);
  put(tower, 2.35, 1.85, -0.45, 0.44, 3.4);
  const sign = new Group();
  const disc = new Mesh(new CylinderGeometry(0.62, 0.62, 0.16, 64), white);
  disc.rotation.x = Math.PI / 2;
  const ring = new Mesh(new TorusGeometry(0.62, 0.05, 16, 72), gold);
  const post = new Mesh(new CylinderGeometry(0.06, 0.06, 0.5, 20), gold);
  post.position.y = -0.8;
  sign.add(disc, ring, post);
  for (const turn of [0, Math.PI / 2]) {
    const arm = new Mesh(new RoundedBoxGeometry(0.82, 0.27, 0.3, 3, 0.04), garnet);
    arm.rotation.z = turn;
    sign.add(arm);
  }
  put(sign, 2.35, 4.42, -0.45, 0.66, 2.4);

  /* Roof garden and trees */
  const leaf = porcelain("#7f9468");
  const trunk = porcelain("#a9835f");
  const tree = (size: number) => {
    const group = new Group();
    const stem = new Mesh(new CylinderGeometry(0.05, 0.07, 0.5, 14), trunk);
    stem.position.y = 0.25;
    const crown = new Mesh(new SphereGeometry(0.36, 28, 20), leaf);
    crown.position.y = 0.72;
    crown.scale.y = 1.2;
    group.add(stem, crown);
    group.scale.setScalar(size);
    return group;
  };
  [[-3.5, 0, 1.15, 1.1], [-3.55, 0, -0.4, 1.35], [-3.3, 0, -2, 1], [3.6, 0, 0.9, 1.15], [3.65, 0, -1.9, 1.2], [1.4, 0, 1.2, 0.8]].forEach(
    ([x, y, z, size], i) => put(tree(size), x, y, z, 0.56 + i * 0.045, 1.4),
  );
  put(tree(0.6), -1.9, 2.66, -0.6, 0.72, 1.6);
  put(tree(0.7), -1.2, 2.66, -1, 0.76, 1.6);

  /* People */
  const people = [COLORS.garnet, "#2b5288", COLORS.gold].map((color, i) => {
    const person = new Group();
    const body = new Mesh(new CapsuleGeometry(0.1, 0.2, 6, 18), porcelain(color));
    body.position.y = 0.2;
    const head = new Mesh(new SphereGeometry(0.085, 20, 16), porcelain("#e2b48f"));
    head.position.y = 0.48;
    person.add(body, head);
    put(person, -0.9 + i * 0.5, 0.05, 1.3, 0.8 + i * 0.04, 0.8);
    return person;
  });

  /* Ambulance */
  const van = new Group();
  const body = new Mesh(new RoundedBoxGeometry(1.35, 0.62, 0.66, 4, 0.09), white);
  body.position.set(-0.12, 0.5, 0);
  const cab = new Mesh(new RoundedBoxGeometry(0.52, 0.44, 0.62, 4, 0.1), white);
  cab.position.set(0.72, 0.4, 0);
  const windscreen = new Mesh(new BoxGeometry(0.3, 0.2, 0.64), glass);
  windscreen.position.set(0.78, 0.5, 0);
  const stripe = new Mesh(new BoxGeometry(1.37, 0.12, 0.68), garnet);
  stripe.position.set(-0.12, 0.42, 0);
  van.add(body, cab, windscreen, stripe);
  const beacon = new Mesh(new BoxGeometry(0.16, 0.1, 0.4), new MeshStandardMaterial({ color: "#ff3355", emissive: new Color("#ff1f45") }));
  beacon.position.set(0.3, 0.86, 0);
  van.add(beacon);
  const tyre = new CylinderGeometry(0.16, 0.16, 0.12, 28);
  const rubber = porcelain("#33262b");
  const wheels = [[-0.5, 0.3], [0.6, 0.3], [-0.5, -0.3], [0.6, -0.3]].map(([x, z]) => {
    const wheel = new Mesh(tyre, rubber);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(x, 0.18, z);
    van.add(wheel);
    return wheel;
  });
  van.position.set(0, 0.04, 2.2);
  model.add(van);

  model.traverse((item) => {
    if (item instanceof Mesh) item.castShadow = item.receiveShadow = true;
  });

  const camera = new PerspectiveCamera(24, 1, 0.1, 60);
  let built = 0;
  let drawn = false;

  const remove = addView({
    canvas,
    scene,
    camera,
    update(time, step, width, height) {
      const box = canvas.getBoundingClientRect();
      const goal = MathUtils.clamp((window.innerHeight - box.top) / (window.innerHeight * 0.4 + box.height * 0.6), 0, 1);
      built += (goal - built) * (1 - Math.exp(-step * 4));

      for (const piece of pieces) {
        const t = (built - piece.at * 0.82) / 0.18;
        piece.item.visible = t > 0;
        piece.item.position.y = piece.y + (1 - settle(t)) * piece.drop;
        if (!(piece.item instanceof Mesh)) piece.item.scale.y = piece.item.scale.x * MathUtils.clamp(0.75 + t * 0.25, 0.75, 1);
      }
      sign.rotation.y = time * 0.8;
      people.forEach((person, i) => {
        person.position.x = -0.9 + i * 0.5 + Math.sin(time * 0.5 + i * 2) * 0.35;
        person.position.z = 1.35 + Math.cos(time * 0.35 + i * 1.7) * 0.18;
      });

      /* The ambulance drives in, waits at the door, then drives on. */
      const trip = (time % 11) / 11;
      const drive = trip < 0.3 ? MathUtils.lerp(-3.3, -0.4, 1 - (1 - trip / 0.3) ** 3) : trip < 0.65 ? -0.4 : MathUtils.lerp(-0.4, 3.3, ((trip - 0.65) / 0.35) ** 2);
      const edge = Math.min(MathUtils.smoothstep(trip, 0, 0.05), 1 - MathUtils.smoothstep(trip, 0.95, 1));
      van.visible = built > 0.8 && edge > 0.01;
      van.scale.setScalar(Math.max(0.01, edge));
      van.position.x = drive;
      wheels.forEach((wheel) => (wheel.rotation.y = -drive / 0.16));
      beacon.material.emissiveIntensity = Math.sin(time * 9) > 0 ? 3 : 0.2;

      model.rotation.y = -0.62 + (1 - built) * 1.5 + Math.sin(time * 0.25) * 0.14 + pointer.x * 0.25;
      camera.aspect = width / height;
      const distance = Math.max(20, 24.5 / camera.aspect);
      camera.position.set(0, 0.42 * distance, distance * 0.92);
      camera.lookAt(0, 1.55, 0);
      camera.updateProjectionMatrix();
      if (!drawn) {
        drawn = true;
        onReady();
      }
    },
  });

  return {
    dispose() {
      remove();
      disposeScene(scene);
    },
  };
}
