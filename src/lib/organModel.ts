import {
  BufferAttribute,
  BufferGeometry,
  Color,
  type Mesh,
  MeshPhysicalMaterial,
  Vector3,
} from "three";
import type { OrganTheme } from "@/config/landingpanel/theme.config";
import type { OrganName } from "@/lib/landing.types";

/** Size and height that make each organ fill the stage in the same way. */
const FIT: Record<OrganName, { scale: number; lift: number }> = {
  heart: { scale: 1, lift: -0.3 },
  lungs: { scale: 1.12, lift: -0.2 },
  eye: { scale: 1.22, lift: 0 },
  brain: { scale: 1.2, lift: 0.18 },
  tooth: { scale: 1.1, lift: 0.18 },
  knee: { scale: 0.86, lift: 0 },
};

/** Same rule in both shaders, so a grain leaves exactly when its bit of porcelain breaks away. */
const ORDER_GLSL = /* glsl */ `
  float hash3(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z
    );
  }
  float order(vec3 p) {
    float high = clamp((1.7 - p.y) / 3.4, 0.0, 1.0);
    float n = noise3(p * 3.4) * 0.7 + noise3(p * 11.0) * 0.3;
    return clamp(high * 0.62 + n * 0.38, 0.0, 1.0);
  }
`;

export { ORDER_GLSL };

const loading = new Map<string, Promise<BufferGeometry>>();

/** Loads an organ once and shares it between every scene on the page. */
export function loadOrgan(name: OrganName, url: string): Promise<BufferGeometry> {
  let organ = loading.get(url);
  if (!organ) {
    organ = readOrgan(name, url);
    organ.catch(() => loading.delete(url));
    loading.set(url, organ);
  }
  return organ;
}

/** Strength of a heartbeat at this moment, from 0 to 1. */
export function heartbeat(time: number) {
  const beat = (time * 1.1) % 1;
  return Math.exp(-((beat - 0.1) ** 2) / 0.003) + 0.55 * Math.exp(-((beat - 0.32) ** 2) / 0.005);
}

/** Moves an organ the way a living one moves. Amount 0 leaves it still. */
export function bringToLife(name: OrganName, mesh: Mesh, time: number, amount: number, lookX: number, lookY: number) {
  if (name === "heart") {
    const beat = heartbeat(time) * amount;
    mesh.scale.set(1 + beat * 0.035, 1 - beat * 0.02, 1 + beat * 0.045);
  }
  if (name === "lungs") {
    const breath = (0.5 - Math.cos(time * 1.5) / 2) * amount;
    mesh.scale.set(1 + breath * 0.05, 1 + breath * 0.025, 1 + breath * 0.1);
  }
  if (name === "eye") {
    const glance = Math.sin(time * 0.9) + Math.sin(time * 0.37 + 2);
    mesh.rotation.set((lookY * 0.28 + Math.sin(time * 0.6) * 0.05) * amount, (lookX * 0.45 + glance * 0.09) * amount, 0);
  }
}

/** Reads a packed organ file made by scripts/build-organs.mjs. */
async function readOrgan(name: OrganName, url: string): Promise<BufferGeometry> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`Could not load ${url}`);
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  const data = await new Response(stream).arrayBuffer();
  const [count, indexCount, reach] = new Float32Array(data, 0, 3);
  const { scale, lift } = FIT[name];
  let at = 12;

  const position = new Float32Array(count * 3);
  for (let axis = 0; axis < 3; axis++) {
    const steps = new Int16Array(data, at, count);
    at += count * 2;
    let last = 0;
    for (let i = 0; i < count; i++) {
      last = ((last + steps[i]) << 16) >> 16;
      position[i * 3 + axis] = ((last / 32767) * reach + (axis === 1 ? lift : 0)) * scale;
    }
  }
  at += (4 - ((count * 6) % 4)) % 4;

  const index = new Uint32Array(indexCount);
  const steps = new Int32Array(data, at, indexCount);
  at += indexCount * 4;
  let last = 0;
  for (let i = 0; i < indexCount; i++) {
    last += steps[i];
    index[i] = last;
  }

  const normal = new Float32Array(count * 3);
  for (let axis = 0; axis < 3; axis++) {
    const values = new Int8Array(data, at, count);
    at += count;
    for (let i = 0; i < count; i++) normal[i * 3 + axis] = values[i] / 127;
  }
  const shade = new Uint8Array(data, at, count);
  const mask = new Uint8Array(data, at + count, count);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setAttribute("aShade", new BufferAttribute(shade, 1, true));
  geometry.setAttribute("aMask", new BufferAttribute(mask, 1, true));
  geometry.setIndex(new BufferAttribute(index, 1));
  return geometry;
}

export interface OrganGrains {
  position: BufferAttribute;
  normal: BufferAttribute;
  mask: BufferAttribute;
}

/** Scatters grains evenly over the surface. */
export function sampleGrains(geometry: BufferGeometry, amount: number): OrganGrains {
  const p = geometry.getAttribute("position").array;
  const n = geometry.getAttribute("normal").array;
  const m = geometry.getAttribute("aMask").array;
  const index = geometry.getIndex()!.array;
  const faces = index.length / 3;
  const area = new Float32Array(faces);
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  let total = 0;
  for (let f = 0; f < faces; f++) {
    a.fromArray(p, index[f * 3] * 3);
    b.fromArray(p, index[f * 3 + 1] * 3).sub(a);
    c.fromArray(p, index[f * 3 + 2] * 3).sub(a);
    total += b.cross(c).length();
    area[f] = total;
  }
  const position = new Float32Array(amount * 3);
  const normal = new Float32Array(amount * 3);
  const mask = new Float32Array(amount);
  for (let i = 0; i < amount; i++) {
    const goal = Math.random() * total;
    let low = 0;
    let high = faces - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (area[middle] < goal) low = middle + 1;
      else high = middle;
    }
    let u = Math.random();
    let v = Math.random();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    const corners = [index[low * 3], index[low * 3 + 1], index[low * 3 + 2]];
    const weights = [1 - u - v, u, v];
    for (let k = 0; k < 3; k++) {
      for (let axis = 0; axis < 3; axis++) {
        position[i * 3 + axis] += p[corners[k] * 3 + axis] * weights[k];
        normal[i * 3 + axis] += n[corners[k] * 3 + axis] * weights[k];
      }
      mask[i] += (m[corners[k]] / 255) * weights[k];
    }
  }
  return {
    position: new BufferAttribute(position, 3),
    normal: new BufferAttribute(normal, 3),
    mask: new BufferAttribute(mask, 1),
  };
}

export interface Porcelain {
  material: MeshPhysicalMaterial;
  /** Below 0 or above 1 shows the whole organ. */
  setCut: (cut: number, mode: "leave" | "arrive") => void;
  setTime: (time: number) => void;
}

export function createPorcelain(name: OrganName, theme: OrganTheme): Porcelain {
  const uniforms = {
    uGlaze: { value: new Color(theme.glaze) },
    uAccent: { value: new Color(theme.accent) },
    uMetal: { value: theme.metal },
    uCut: { value: -1 },
    uArrive: { value: 0 },
    uTime: { value: 0 },
    uSignal: { value: name === "brain" ? 1 : 0 },
    uEye: { value: name === "eye" ? FIT.eye.scale : 0 },
  };
  const material = new MeshPhysicalMaterial({
    roughness: 0.36,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    sheen: 0.25,
    sheenRoughness: 0.6,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float aShade;
        attribute float aMask;
        varying vec3 vObject;
        varying vec3 vEyeRay;
        varying float vShade;
        varying float vMask;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vObject = position;
        vShade = aShade;
        vMask = aMask;
        vEyeRay = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uGlaze;
        uniform vec3 uAccent;
        uniform float uMetal;
        uniform float uCut;
        uniform float uArrive;
        uniform float uEye;
        uniform float uTime;
        uniform float uSignal;
        varying vec3 vObject;
        varying vec3 vEyeRay;
        varying float vShade;
        varying float vMask;
        ${ORDER_GLSL}

        /* Iris painted on a flat disc behind the clear front of the eye. */
        vec4 iris(vec3 p, vec3 ray) {
          vec3 q = p / uEye;
          vec3 d = normalize(ray);
          vec2 hit = q.xy + d.xy * ((0.76 - q.z) / min(d.z, -0.15));
          float r = length(hit) / 0.5;
          float a = atan(hit.y, hit.x);
          vec2 turn = vec2(cos(a), sin(a));
          float threads = noise3(vec3(turn * 26.0, r * 2.2)) * 0.6 + noise3(vec3(turn * 62.0, r * 3.4)) * 0.4;
          float bundles = noise3(vec3(turn * 7.0, r * 3.0 + 4.0));
          float frill = 0.52 + (noise3(vec3(turn * 9.0, 2.0)) - 0.5) * 0.16;
          vec3 deep = vec3(0.004, 0.06, 0.1);
          vec3 blue = vec3(0.012, 0.17, 0.25);
          vec3 pale = vec3(0.16, 0.5, 0.52);
          vec3 amber = vec3(0.62, 0.24, 0.03);
          vec3 c = mix(blue, pale, smoothstep(0.45, 0.85, threads));
          c = mix(deep, c, smoothstep(0.12, 0.6, threads * 0.7 + bundles * 0.5));
          c = mix(c, mix(amber, vec3(0.95, 0.56, 0.16), threads), smoothstep(0.12, -0.1, r - frill) * (0.45 + 0.55 * threads));
          c *= smoothstep(1.02, 0.8, r) * 0.95 + 0.05;
          c *= smoothstep(0.3, 0.44, r);
          return vec4(c, 1.0 - smoothstep(0.97, 1.07, r));
        }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float place = order(vObject);
        float rim = 1.0;
        if (uArrive > 0.5) {
          if (place > uCut) discard;
          rim = uCut - place;
        } else {
          if (place < uCut) discard;
          rim = uCut < 0.0 ? 1.0 : place - uCut;
        }
        diffuseColor.rgb = mix(uGlaze, uAccent, vMask);
        vec3 fold = mix(vec3(0.34, 0.16, 0.14), vec3(1.0), smoothstep(0.0, 1.0, vShade));
        diffuseColor.rgb *= mix(fold, vec3(1.0), 0.12);
        float glass = 0.0;
        vec3 irisColor = vec3(0.0);
        if (uEye > 0.0 && vObject.z > 0.72 * uEye) {
          vec4 painted = iris(vObject, vEyeRay);
          glass = painted.a;
          irisColor = painted.rgb;
          diffuseColor.rgb = mix(diffuseColor.rgb, irisColor * 0.55, glass);
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.24, vMask * uMetal);
        roughnessFactor = mix(roughnessFactor, 0.08, glass);`,
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 1.0, smoothstep(0.35, 0.8, vMask) * uMetal);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += irisColor * glass * 0.6;
        if (uSignal > 0.0) {
          /* Thoughts: warm light running along the folds. */
          float path = noise3(vObject * 2.1) * 9.0 + vObject.x * 2.4;
          float wave = pow(0.5 + 0.5 * sin(path - uTime * 2.6), 14.0);
          totalEmissiveRadiance += vec3(1.0, 0.5, 0.14) * wave * smoothstep(0.15, 0.8, vMask) * 1.5 * uSignal;
        }
        totalEmissiveRadiance += mix(uGlaze, uAccent, 0.5) * smoothstep(0.035, 0.0, rim) * 0.9;`,
      );
  };

  return {
    material,
    setTime(time) {
      uniforms.uTime.value = time;
    },
    setCut(cut, mode) {
      uniforms.uCut.value = cut;
      uniforms.uArrive.value = mode === "arrive" ? 1 : 0;
    },
  };
}
