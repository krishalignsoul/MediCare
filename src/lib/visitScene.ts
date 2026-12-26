import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  SplineCurve,
  Vector2,
  Vector3,
} from "three";
import { heartbeat } from "@/lib/organModel";
import { addView, lightScene, pointer } from "@/lib/sceneViews";
import { bentPath, COLORS, gloss, metal, picture, plate, porcelain, sheet } from "@/lib/sceneShapes";

export interface VisitLabels {
  day: string;
  doctor: string;
  times: readonly string[];
  picked: string;
  book: string;
  scan: string;
  number: string;
}

export interface VisitScene {
  setProgress: (value: number) => void;
  dispose: () => void;
}

/** Distance between two moments of the visit. */
const GAP = 7.5;
const FLOOR = -1.75;

/** Light for each moment: late evening, early morning, then day. */
const SKY = [
  { key: "#8fa4ff", strength: 0.75, room: 0.16 },
  { key: "#ffc795", strength: 3, room: 0.36 },
  { key: "#fff0dd", strength: 3.1, room: 0.42 },
  { key: "#fff0dd", strength: 3.1, room: 0.44 },
  { key: "#fff5ea", strength: 3.2, room: 0.46 },
];

interface Moment {
  group: Group;
  /** local: 0 when this moment is in front, -1 one moment earlier. */
  move: (local: number, time: number) => void;
}

function makePhone(labels: VisitLabels): Moment {
  const group = new Group();
  const body = new Mesh(plate(1.72, 3.4, 0.2, 0.26, 0.05), gloss("#2c0a16"));
  const frame = new Mesh(plate(1.76, 3.44, 0.12, 0.28, 0.04), metal());
  const map = picture(660, 1380, (c, font) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 660, 1380);
    c.fillStyle = COLORS.garnet;
    c.fillRect(0, 0, 660, 470);
    c.fillStyle = "#ffffff";
    c.font = `500 40px ${font}`;
    c.fillText(labels.day, 56, 190);
    c.font = `600 66px ${font}`;
    c.fillText(labels.doctor, 56, 280);
    c.font = `500 112px ${font}`;
    c.fillText(labels.picked, 50, 412);
    labels.times.forEach((label, i) => {
      const x = 56 + (i % 2) * 284;
      const y = 540 + Math.floor(i / 2) * 150;
      const picked = label === labels.picked;
      c.beginPath();
      c.roundRect(x, y, 264, 122, 30);
      c.fillStyle = picked ? COLORS.garnet : "#f3ecee";
      c.fill();
      c.fillStyle = picked ? "#ffffff" : COLORS.ink;
      c.font = `600 46px ${font}`;
      c.textAlign = "center";
      c.fillText(label, x + 132, y + 78);
      c.textAlign = "left";
    });
    c.beginPath();
    c.roundRect(56, 1130, 548, 138, 69);
    c.fillStyle = COLORS.gold;
    c.fill();
    c.fillStyle = COLORS.ink;
    c.font = `600 50px ${font}`;
    c.textAlign = "center";
    c.fillText(labels.book, 330, 1217);
  });
  const screen = new Mesh(sheet(1.58, 3.26, 0.2), new MeshBasicMaterial({ map, toneMapped: false }));
  screen.position.z = 0.102;
  const glass = new Mesh(
    sheet(1.6, 3.28, 0.2),
    new MeshPhysicalMaterial({ transparent: true, opacity: 0.1, roughness: 0.04, clearcoat: 1 }),
  );
  glass.position.z = 0.108;
  const glow = new PointLight("#ffb7c6", 9, 7);
  glow.position.set(0.3, 0, 1.8);
  group.add(body, frame, screen, glass, glow);
  return {
    group,
    move(local, time) {
      group.position.y = 0.1 + Math.sin(time * 1.1) * 0.07;
      group.rotation.set(-0.06, -0.42 + local * 2.4 + Math.sin(time * 0.6) * 0.12, 0.06);
    },
  };
}

function makeBell(): Moment {
  const group = new Group();
  const swing = new Group();
  const profile = [
    [0, 1.12], [0.2, 1.1], [0.42, 0.98], [0.58, 0.74], [0.65, 0.4], [0.7, 0], [0.8, -0.42], [0.98, -0.78], [1.16, -0.98],
    [1.2, -1.08],
  ].map(([x, y]) => new Vector2(x, y));
  const brass = metal();
  brass.side = DoubleSide;
  const shell = new Mesh(new LatheGeometry(new SplineCurve(profile).getPoints(140), 96), brass);
  const lip = new Mesh(new TorusGeometry(1.19, 0.05, 18, 96), brass);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = -1.08;
  const band = new Mesh(new TorusGeometry(0.9, 0.035, 14, 72), gloss());
  band.rotation.x = Math.PI / 2;
  band.position.y = -0.62;
  const loop = new Mesh(new TorusGeometry(0.2, 0.065, 16, 40), metal());
  loop.position.y = 1.27;
  const clapper = new Mesh(new SphereGeometry(0.24, 32, 24), porcelain());
  clapper.position.y = -1.18;
  swing.add(shell, lip, band, loop, clapper);
  swing.position.y = -1.3;
  group.add(swing);
  return {
    group,
    move(local, time) {
      /* Rings twice, then rests. */
      const part = time % 2.8;
      const ring = Math.sin(part * 13) * Math.exp(-part * 1.7) * 0.5;
      group.position.y = 1.35;
      group.rotation.set(0.12, local * 2, ring);
      clapper.position.x = -Math.sin(part * 13 - 0.7) * Math.exp(-part * 1.7) * 0.42;
    },
  };
}

function makeScan(labels: VisitLabels): Moment {
  const group = new Group();
  const card = new Group();
  const board = new Mesh(plate(2.3, 2.9, 0.16, 0.22, 0.05), porcelain());
  const map = picture(840, 1080, (c, font) => {
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 840, 1080);
    c.fillStyle = COLORS.garnet;
    /* A sample pattern only. It doesn't open anything. */
    const cells = 25;
    const size = 26;
    const left = (840 - cells * size) / 2;
    const top = 90;
    const corner = (x: number, y: number) => [[0, 0], [cells - 7, 0], [0, cells - 7]].some(([a, b]) => x >= a - 1 && x <= a + 7 && y >= b - 1 && y <= b + 7);
    for (let y = 0; y < cells; y++) {
      for (let x = 0; x < cells; x++) {
        if (!corner(x, y) && (Math.imul(x * 73 + 11, y * 151 + 7) >>> 3) % 7 < 3) c.fillRect(left + x * size, top + y * size, size, size);
      }
    }
    for (const [x, y] of [[0, 0], [cells - 7, 0], [0, cells - 7]]) {
      c.lineWidth = size;
      c.strokeStyle = COLORS.garnet;
      c.strokeRect(left + (x + 0.5) * size, top + (y + 0.5) * size, size * 6, size * 6);
      c.fillRect(left + (x + 2) * size, top + (y + 2) * size, size * 3, size * 3);
    }
    c.font = `600 62px ${font}`;
    c.textAlign = "center";
    c.fillText(labels.scan, 420, 900);
  });
  const face = new Mesh(sheet(2.1, 2.7, 0.14), new MeshStandardMaterial({ map, roughness: 0.5 }));
  face.position.z = 0.084;
  const beam = new Mesh(new BoxGeometry(2.24, 0.035, 0.05), new MeshBasicMaterial({ color: "#ff5478", toneMapped: false }));
  beam.position.z = 0.17;
  const shine = new PointLight("#ff4468", 5, 2.4);
  shine.position.z = 0.6;
  card.add(board, face, beam, shine);
  card.rotation.x = -0.16;
  const foot = new Mesh(plate(2.7, 1.3, 0.2, 0.3, 0.06), gloss());
  foot.rotation.x = -Math.PI / 2;
  foot.position.y = -1.62;
  group.add(card, foot);
  return {
    group,
    move(local, time) {
      const pass = Math.sin(time * 1.7);
      beam.position.y = 0.2 + pass * 1.0;
      shine.position.y = beam.position.y;
      group.position.y = 0;
      group.rotation.y = -0.34 + local * 2 + Math.sin(time * 0.5) * 0.12;
    },
  };
}

function makeCounter(labels: VisitLabels): Moment {
  const group = new Group();
  const drum = new Group();
  const size = 1.9;
  const half = size / 2;
  const block = new Mesh(new BoxGeometry(2.3, size, size), porcelain());
  drum.add(block);
  ["6", "7", "8", "5"].forEach((digit, i) => {
    const map = picture(512, 424, (c, font) => {
      c.fillStyle = digit === "8" ? COLORS.garnet : "#fffaf4";
      c.fillRect(0, 0, 512, 424);
      c.fillStyle = digit === "8" ? "#ffffff" : COLORS.ink;
      c.font = `600 380px ${font}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(digit, 256, 232);
    });
    const face = new Mesh(sheet(2.14, 1.74, 0.1), new MeshPhysicalMaterial({ map, roughness: 0.4, clearcoat: 0.4 }));
    const angle = (i * Math.PI) / 2;
    face.rotation.x = angle;
    face.position.set(0, -Math.sin(angle) * (half + 0.006), Math.cos(angle) * (half + 0.006));
    drum.add(face);
  });
  const wheel = new CylinderGeometry(1.42, 1.42, 0.16, 72);
  const caps = [-1, 1].map((side) => {
    const cap = new Mesh(wheel, metal());
    cap.rotation.z = Math.PI / 2;
    cap.position.x = side * 1.27;
    return cap;
  });
  const sign = new Mesh(plate(2.9, 0.56, 0.18, 0.16, 0.04), gloss());
  sign.position.set(0, -1.52, 0.8);
  const words = new Mesh(
    sheet(2.7, 0.44, 0.1),
    new MeshBasicMaterial({
      transparent: true,
      map: picture(1080, 176, (c, font) => {
        c.fillStyle = "#ffffff";
        c.font = `600 88px ${font}`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(labels.number, 540, 92);
      }),
    }),
  );
  words.position.set(0, -1.52, 0.9);
  group.add(drum, ...caps, sign, words);
  return {
    group,
    move(local, time) {
      /* Counts 6, 7, 8 as the visitor scrolls here. */
      const count = MathUtils.clamp((local + 0.55) / 0.27, 0, 2);
      const whole = Math.floor(count);
      drum.rotation.x = -((whole + MathUtils.smootherstep(count - whole, 0.35, 1)) * Math.PI) / 2;
      group.position.y = 0.1;
      group.rotation.set(0.1, -0.36 + local * 1.4 + Math.sin(time * 0.6) * 0.1, 0);
    },
  };
}

function makeStethoscope(): Moment {
  const group = new Group();
  const p = (x: number, y: number, z = 0) => new Vector3(x, y, z);
  const ears = [-1, 1].map((side) => {
    const part = new Group();
    const arm = new Mesh(
      new TubeGeometry(bentPath([p(side * 0.32, 1.72), p(side * 0.66, 1.45), p(side * 0.6, 0.7), p(side * 0.1, 0.12)], 0.4), 90, 0.05, 14),
      metal(),
    );
    const tip = new Mesh(new SphereGeometry(0.12, 24, 18), gloss());
    tip.position.copy(p(side * 0.3, 1.74));
    tip.scale.set(1.25, 0.9, 0.9);
    part.add(arm, tip);
    return part;
  });
  const hose = new Mesh(
    new TubeGeometry(
      bentPath([p(0, 0.24), p(0, -0.5), p(-0.25, -1.5, 0.1), p(0.85, -1.5, 0.25), p(1.1, -0.2, 0.3), p(1.1, 0.3, 0.3)], 0.6),
      220,
      0.095,
      18,
    ),
    gloss(),
  );
  const joint = new Mesh(new SphereGeometry(0.16, 24, 18), gloss());
  joint.position.y = 0.16;
  const chest = new Group();
  const rim = new Mesh(new CylinderGeometry(0.5, 0.42, 0.2, 64), metal());
  const face = new Mesh(new CylinderGeometry(0.43, 0.43, 0.05, 64), porcelain("#d9c9b8"));
  face.position.y = 0.11;
  chest.add(rim, face);
  chest.rotation.set(Math.PI / 2 - 0.15, 0, -0.1);
  chest.position.set(1.1, 0.72, 0.38);
  group.add(...ears, hose, joint, chest);
  return {
    group,
    move(local, time) {
      chest.scale.setScalar(1 + heartbeat(time) * 0.1);
      group.position.y = -0.12 + Math.sin(time * 0.9) * 0.05;
      group.position.z = 0.2;
      group.rotation.set(0, -0.3 + local * 2.2 + Math.sin(time * 0.6) * 0.22, 0);
      group.scale.setScalar(1.04);
    },
  };
}

/** The heartbeat line on the back wall. It draws itself as the visit goes on. */
function makeLine(count: number) {
  const points = [new Vector3(-16, 0, 0)];
  for (let i = 0; i < count; i++) {
    const x = i * GAP + 2.1;
    for (const [dx, y] of [[-0.9, 0], [-0.7, 0.22], [-0.45, 0], [-0.25, -0.3], [0, 1.3], [0.3, -0.5], [0.5, 0], [0.85, 0], [1.1, 0.34], [1.4, 0]]) {
      points.push(new Vector3(x + dx, y, 0));
    }
  }
  points.push(new Vector3(count * GAP + 6, 0, 0));
  const path = bentPath(points, 0.12);
  path.arcLengthDivisions = 60;
  const segments = 1400;
  const radial = 12;
  const material = gloss("#a5234b");
  material.emissive = new Color("#ff2d5f");
  const mesh = new Mesh(new TubeGeometry(path, segments, 0.055, radial), material);
  const tip = new Mesh(new SphereGeometry(0.13, 24, 18), new MeshBasicMaterial({ color: "#ff9db4", toneMapped: false }));
  const light = new PointLight("#ff5b80", 6, 4);
  tip.add(light);
  const stops = Array.from({ length: segments + 1 }, (_, i) => path.getPointAt(i / segments));
  const group = new Group();
  group.position.set(0, FLOOR + 2.15, -2.2);
  group.add(mesh, tip);
  return {
    group,
    material,
    draw(x: number) {
      let low = 0;
      let high = segments;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (stops[middle].x < x) low = middle + 1;
        else high = middle;
      }
      mesh.geometry.setDrawRange(0, low * radial * 6);
      tip.position.copy(stops[low]);
    },
  };
}

export async function createVisitScene(canvas: HTMLCanvasElement, labels: VisitLabels, onReady: () => void): Promise<VisitScene> {
  await document.fonts.ready;
  const scene = new Scene();
  const { key, rim } = lightScene(scene);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  key.shadow.radius = 6;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  scene.add(key.target, rim.target);

  const moments = [makePhone(labels), makeBell(), makeScan(labels), makeCounter(labels), makeStethoscope()];
  const holders = moments.map(({ group }, i) => {
    const holder = new Group();
    holder.position.x = i * GAP;
    holder.add(group);
    group.traverse((item) => {
      if (item instanceof Mesh && !(item.material instanceof MeshBasicMaterial)) item.castShadow = item.receiveShadow = true;
    });
    scene.add(holder);
    return holder;
  });
  const line = makeLine(moments.length);
  scene.add(line.group);
  const floor = new Mesh(new PlaneGeometry(60, 14), new ShadowMaterial({ opacity: 0.24 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(14, FLOOR, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new PerspectiveCamera(28, 1, 0.1, 60);
  const from = new Color();
  const to = new Color();
  let target = 0;
  let current = 0;
  let drawn = false;

  const remove = addView({
    canvas,
    scene,
    camera,
    update(time, step, width, height) {
      current += (target - current) * (1 - Math.exp(-step * 7));
      const index = Math.min(Math.floor(current), SKY.length - 2);
      const part = current - index;
      /* Rest at each moment, then travel to the next one. */
      const at = index + MathUtils.smootherstep(part, 0.2, 0.8);
      const x = at * GAP;

      camera.aspect = width / height;
      const upright = camera.aspect < 0.95;
      const distance = upright ? Math.max(14, 9.4 / camera.aspect) : 11.8;
      const half = Math.tan(MathUtils.degToRad(camera.fov / 2)) * distance;
      const travel = Math.sin(MathUtils.clamp(at - Math.floor(at), 0, 1) * Math.PI);
      const shift = upright ? 0 : half * camera.aspect * 0.4;
      camera.position.set(x - shift + pointer.x * 0.5, (upright ? -half * 0.2 : 0.15) - pointer.y * 0.3 + travel * 0.5, distance + travel * 1.6);
      camera.rotation.set(-0.02 - travel * 0.04, pointer.x * 0.04 - travel * 0.1, 0);
      camera.updateProjectionMatrix();

      moments.forEach((moment, i) => {
        const local = at - i;
        holders[i].visible = Math.abs(local) < 0.9;
        if (!holders[i].visible) return;
        moment.move(local, time);
        const size = 1 - MathUtils.smoothstep(Math.abs(local), 0.35, 0.92);
        holders[i].scale.setScalar(size);
        holders[i].position.y = FLOOR * (1 - size);
      });
      line.draw(x + 1 + part * 1.4);

      const before = SKY[Math.floor(at)];
      const after = SKY[Math.min(Math.floor(at) + 1, SKY.length - 1)];
      const mix = at - Math.floor(at);
      key.color.copy(from.set(before.key).lerp(to.set(after.key), mix));
      key.intensity = MathUtils.lerp(before.strength, after.strength, mix);
      scene.environmentIntensity = MathUtils.lerp(before.room, after.room, mix);
      line.material.emissiveIntensity = Math.max(0.12, 0.9 - at);
      key.position.set(x - 3.2, 5.2, 4.8);
      key.target.position.set(x, 0, 0);
      rim.position.set(x + 4.2, 1.6, -3.4);
      rim.target.position.set(x, 0, 0);

      if (!drawn) {
        drawn = true;
        onReady();
      }
    },
  });

  return {
    setProgress(value) {
      target = value;
    },
    dispose() {
      remove();
      disposeScene(scene);
    },
  };
}

/** Frees everything a scene keeps on the graphics card. */
export function disposeScene(scene: Scene) {
  scene.traverse((item) => {
    if (!(item instanceof Mesh)) return;
    item.geometry.dispose();
    for (const material of [item.material].flat()) {
      material.map?.dispose();
      material.dispose();
    }
  });
}
