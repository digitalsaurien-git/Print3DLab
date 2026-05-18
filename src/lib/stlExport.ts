import type { HeightField } from "./types";

export type Vec3 = [number, number, number];

export function heightFieldToStl(heightField: HeightField, solidName = "print3dlab_model"): string {
  const triangles = buildTriangles(heightField);
  const lines = [`solid ${sanitizeSolidName(solidName)}`];

  for (const [a, b, c] of triangles) {
    const normal = calculateNormal(a, b, c);
    lines.push(`  facet normal ${formatNumber(normal[0])} ${formatNumber(normal[1])} ${formatNumber(normal[2])}`);
    lines.push("    outer loop");
    lines.push(`      vertex ${formatNumber(a[0])} ${formatNumber(a[1])} ${formatNumber(a[2])}`);
    lines.push(`      vertex ${formatNumber(b[0])} ${formatNumber(b[1])} ${formatNumber(b[2])}`);
    lines.push(`      vertex ${formatNumber(c[0])} ${formatNumber(c[1])} ${formatNumber(c[2])}`);
    lines.push("    endloop");
    lines.push("  endfacet");
  }

  lines.push(`endsolid ${sanitizeSolidName(solidName)}`);
  return lines.join("\n");
}

export function createStlBlob(stl: string): Blob {
  return new Blob([stl], { type: "model/stl" });
}

export function heightFieldToTriangles(field: HeightField): Vec3[][] {
  return buildTriangles(field);
}

function buildTriangles(field: HeightField): Vec3[][] {
  const triangles: Vec3[][] = [];
  const xStep = field.widthMm / (field.widthSegments - 1);
  const yStep = field.heightMm / (field.heightSegments - 1);
  const left = -field.widthMm / 2;
  const bottom = -field.heightMm / 2;

  const point = (x: number, y: number, z: number): Vec3 => [left + x * xStep, bottom + y * yStep, z];
  const isActive = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= field.widthSegments || y >= field.heightSegments) return false;
    return field.mask?.[y]?.[x] ?? true;
  };
  const cellActive = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= field.widthSegments - 1 || y >= field.heightSegments - 1) return false;
    return isActive(x, y) && isActive(x + 1, y) && isActive(x, y + 1) && isActive(x + 1, y + 1);
  };

  for (let y = 0; y < field.heightSegments - 1; y += 1) {
    for (let x = 0; x < field.widthSegments - 1; x += 1) {
      if (!cellActive(x, y)) continue;

      const p00 = point(x, y, field.values[y][x]);
      const p10 = point(x + 1, y, field.values[y][x + 1]);
      const p01 = point(x, y + 1, field.values[y + 1][x]);
      const p11 = point(x + 1, y + 1, field.values[y + 1][x + 1]);
      triangles.push([p00, p10, p11], [p00, p11, p01]);

      const b00 = point(x, y, 0);
      const b10 = point(x + 1, y, 0);
      const b01 = point(x, y + 1, 0);
      const b11 = point(x + 1, y + 1, 0);
      triangles.push([b00, b11, b10], [b00, b01, b11]);

      if (!cellActive(x, y - 1)) {
        pushSide(triangles, b00, b10, p10, p00);
      }

      if (!cellActive(x, y + 1)) {
        pushSide(triangles, b01, p01, p11, b11);
      }

      if (!cellActive(x - 1, y)) {
        pushSide(triangles, b00, p00, p01, b01);
      }

      if (!cellActive(x + 1, y)) {
        pushSide(triangles, b10, b11, p11, p10);
      }
    }
  }

  return triangles;
}

function pushSide(triangles: Vec3[][], a: Vec3, b: Vec3, c: Vec3, d: Vec3): void {
  triangles.push([a, b, c], [a, c, d]);
}

function calculateNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const length = Math.hypot(nx, ny, nz) || 1;
  return [nx / length, ny / length, nz / length];
}

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toFixed(5) : "0.00000";
}

function sanitizeSolidName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 64) || "print3dlab_model";
}
