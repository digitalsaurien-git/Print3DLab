"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import type { HeightField } from "@/lib/types";
import { heightFieldToTriangles } from "@/lib/stlExport";

type Preview3DProps = {
  heightField: HeightField | null;
};

export function Preview3D({ heightField }: Preview3DProps) {
  const [resetKey, setResetKey] = useState(0);
  const cameraDistance = heightField ? Math.max(heightField.widthMm, heightField.heightMm) * 1.35 : 100;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Apercu 3D</h2>
          <p className="mt-1 text-sm text-slate-600">Visualisation indicative du relief genere.</p>
        </div>
        {heightField ? (
          <button
            type="button"
            onClick={() => setResetKey((value) => value + 1)}
            className="rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent hover:text-accent"
          >
            Reinitialiser la vue
          </button>
        ) : null}
        {heightField ? (
          <p className="text-right text-xs text-slate-500">
            {heightField.widthMm.toFixed(0)} x {heightField.heightMm.toFixed(0)} x {heightField.maxZ.toFixed(1)} mm
          </p>
        ) : null}
      </div>

      <div className="h-80 overflow-hidden rounded-md border border-slate-200 bg-slate-50">
        {heightField ? (
          <Canvas camera={{ position: [0, -cameraDistance, cameraDistance * 0.62], fov: 42 }}>
            <color attach="background" args={["#f8fafc"]} />
            <ambientLight intensity={0.95} />
            <directionalLight position={[30, -40, 70]} intensity={1.25} />
            <gridHelper args={[Math.max(heightField.widthMm, heightField.heightMm) * 1.4, 12, "#cbd5e1", "#e2e8f0"]} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]} />
            <HeightFieldMesh heightField={heightField} resetKey={resetKey} />
          </Canvas>
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-500">
            Generez un STL pour afficher l&apos;apercu 3D.
          </div>
        )}
      </div>
    </section>
  );
}

function HeightFieldMesh({ heightField, resetKey }: { heightField: HeightField; resetKey: number }) {
  const geometry = useMemo(() => createPreviewGeometry(heightField), [heightField]);
  const [rotation, setRotation] = useState<[number, number, number]>([-Math.PI / 5, 0, 0]);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    setRotation([-Math.PI / 5, 0, 0]);
    setScale(1);
  }, [resetKey]);

  return (
    <mesh
      geometry={geometry}
      rotation={rotation}
      scale={scale}
      onPointerMove={(event) => {
        if (event.buttons !== 1) return;
        setRotation(([x, y, z]) => [x + event.movementY * 0.006, y + event.movementX * 0.006, z]);
      }}
      onWheel={(event) => {
        event.stopPropagation();
        setScale((current) => Math.min(2.2, Math.max(0.55, current - event.deltaY * 0.001)));
      }}
    >
      <meshStandardMaterial color="#d8eee9" roughness={0.64} metalness={0.05} side={THREE.DoubleSide} />
    </mesh>
  );
}

function createPreviewGeometry(field: HeightField): THREE.BufferGeometry {
  const vertices: number[] = [];
  const triangles = heightFieldToTriangles(field);

  for (const triangle of triangles) {
    for (const vertex of triangle) {
      vertices.push(vertex[0], vertex[1], vertex[2]);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}
