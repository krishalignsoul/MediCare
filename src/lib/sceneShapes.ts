import {
  CanvasTexture,
  CurvePath,
  ExtrudeGeometry,
  LineCurve3,
  MeshPhysicalMaterial,
  QuadraticBezierCurve3,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";

export const COLORS = { porcelain: "#f4e9dc", gold: "#d9a048", garnet: "#7d1836", ice: "#9db8dc", ink: "#24131a" } as const;

export const porcelain = (color: string = COLORS.porcelain) =>
  new MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22 });

export const metal = (color: string = COLORS.gold) => new MeshPhysicalMaterial({ color, roughness: 0.22, metalness: 1 });

export const gloss = (color: string = COLORS.garnet) =>
  new MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });

function roundedRect(width: number, height: number, radius: number) {
  const x = width / 2;
  const y = height / 2;
  const r = Math.min(radius, x, y);
  const shape = new Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  shape.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2);
  shape.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  shape.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return shape;
}

/** A plate with round corners and soft edges, facing the viewer. */
export function plate(width: number, height: number, depth: number, radius: number, edge = 0.03) {
  const geometry = new ExtrudeGeometry(roundedRect(width - edge * 2, height - edge * 2, radius), {
    depth: depth - edge * 2,
    bevelSize: edge,
    bevelThickness: edge,
    bevelSegments: 4,
    curveSegments: 14,
  });
  geometry.translate(0, 0, -(depth - edge * 2) / 2);
  return geometry;
}

/** A flat sheet with round corners that a picture can be put on. */
export function sheet(width: number, height: number, radius: number) {
  const geometry = new ShapeGeometry(roundedRect(width, height, radius), 14);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  return geometry;
}

/** Straight lines between points, with each corner rounded. */
export function bentPath(points: readonly Vector3[], radius: number) {
  const path = new CurvePath<Vector3>();
  let from = points[0];
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i];
    const before = corner.clone().sub(points[i - 1]);
    const after = points[i + 1].clone().sub(corner);
    const r = Math.min(radius, before.length() * 0.45, after.length() * 0.45);
    const start = corner.clone().sub(before.setLength(r));
    const end = corner.clone().add(after.setLength(r));
    path.add(new LineCurve3(from, start));
    path.add(new QuadraticBezierCurve3(start, corner, end));
    from = end;
  }
  path.add(new LineCurve3(from, points[points.length - 1]));
  return path;
}

/** Paints a picture for a screen or a sign. Sizes are in canvas pixels. */
export function picture(width: number, height: number, paint: (context: CanvasRenderingContext2D, font: string) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  paint(context, getComputedStyle(document.body).fontFamily);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
