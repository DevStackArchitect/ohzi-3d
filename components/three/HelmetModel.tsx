"use client";

import { useRef, useMemo, useCallback, useState } from "react";
import { useFrame, ThreeEvent } from "@react-three/fiber";
import { useGLTF, useScroll } from "@react-three/drei";
import * as THREE from "three";
import { scrollStore } from "@/lib/scrollStore";
import { smoothstep } from "@/lib/utils";

const MODEL_PATH = "/models/DamagedHelmet.glb";

export interface HelmetPartData {
  id: string;
  title: string;
  description: string;
  color: string;
}

interface PartDefinition {
  id: string;
  title: string;
  description: string;
  color: string;
  explodeDir: [number, number, number];
}

const PART_DEFS: PartDefinition[] = [
  {
    id: "top-shell",
    title: "Cranial Shell",
    description:
      "Reinforced cranial plating with multi-layered impact-resistant composite. Rated for high-velocity debris and shrapnel protection in active combat zones. Features integrated mounting rail for tactical accessories.",
    color: "#4ecdc4",
    explodeDir: [0, 1.6, 0.3],
  },
  {
    id: "visor",
    title: "Tactical Visor",
    description:
      "Integrated heads-up display with night vision, thermal imaging, and augmented reality tactical overlay. Ballistic-rated polycarbonate with anti-fog and anti-scratch coating. Supports real-time battlefield data streaming.",
    color: "#00ff88",
    explodeDir: [0, 0.2, 1.8],
  },
  {
    id: "left-guard",
    title: "Comm Module",
    description:
      "Left-side communication module with encrypted multi-frequency antenna. Supports real-time data link, squad-level tactical comms, and satellite uplink for remote operations.",
    color: "#ff6b6b",
    explodeDir: [-1.6, 0.2, 0],
  },
  {
    id: "right-guard",
    title: "Sensor Array",
    description:
      "Environmental sensor array providing atmospheric composition analysis, radiation detection, proximity warning, and friend-or-foe identification via integrated IFF transponder.",
    color: "#ffe66d",
    explodeDir: [1.6, 0.2, 0],
  },
  {
    id: "back-chin",
    title: "Life Support",
    description:
      "Integrated life support system with closed-loop oxygen recycling, temperature regulation, and emergency medical injection ports. Supports 8 hours of autonomous operation in hostile environments.",
    color: "#888899",
    explodeDir: [0, -1.0, -1.2],
  },
];

function classifyFace(cx: number, cy: number, cz: number): number {
  if (cy > 0.3) return 0;
  if (cz < -0.15 && cy > -0.45 && Math.abs(cx) < 0.7) return 1;
  if (cx < -0.4) return 2;
  if (cx > 0.4) return 3;
  return 4;
}

function splitMeshGeometry(geometry: THREE.BufferGeometry) {
  const index = geometry.index;
  if (!index) return null;

  const pos = geometry.attributes.position;
  const faceCount = index.count / 3;
  const partFaces: number[][] = Array.from({ length: 5 }, () => []);

  for (let f = 0; f < faceCount; f++) {
    const base = f * 3;
    const i0 = index.getX(base);
    const i1 = index.getX(base + 1);
    const i2 = index.getX(base + 2);
    const cx = (pos.getX(i0) + pos.getX(i1) + pos.getX(i2)) / 3;
    const cy = (pos.getY(i0) + pos.getY(i1) + pos.getY(i2)) / 3;
    const cz = (pos.getZ(i0) + pos.getZ(i1) + pos.getZ(i2)) / 3;
    partFaces[classifyFace(cx, cy, cz)].push(f);
  }

  return partFaces.map((faces) => {
    if (faces.length === 0)
      return { geometry: new THREE.BufferGeometry(), centroid: new THREE.Vector3() };

    const vertCount = faces.length * 3;
    const newGeo = new THREE.BufferGeometry();
    const centroid = new THREE.Vector3();

    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const src = attr as THREE.BufferAttribute;
      const arr = new Float32Array(vertCount * src.itemSize);
      let vi = 0;

      for (const fi of faces) {
        for (let j = 0; j < 3; j++) {
          const oi = index.getX(fi * 3 + j);
          for (let k = 0; k < src.itemSize; k++) {
            arr[vi * src.itemSize + k] = (src.array as Float32Array)[oi * src.itemSize + k];
          }
          if (name === "position") {
            centroid.x += pos.getX(oi);
            centroid.y += pos.getY(oi);
            centroid.z += pos.getZ(oi);
          }
          vi++;
        }
      }

      newGeo.setAttribute(name, new THREE.BufferAttribute(arr, src.itemSize));
    }

    centroid.divideScalar(vertCount);
    newGeo.computeBoundingSphere();
    return { geometry: newGeo, centroid };
  });
}

interface HelmetPartProps {
  def: PartDefinition;
  geometry: THREE.BufferGeometry;
  baseMaterial: THREE.Material;
  scrollRef: React.RefObject<{ value: number }>;
  onSelect: (data: HelmetPartData) => void;
}

function HelmetPart({ def, geometry, baseMaterial, scrollRef, onSelect }: HelmetPartProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const { material, hoverColor, defaultColor } = useMemo(() => {
    const m = (baseMaterial as THREE.MeshStandardMaterial).clone();
    return {
      material: m,
      hoverColor: new THREE.Color(def.color),
      defaultColor: new THREE.Color("#000000"),
    };
  }, [baseMaterial, def.color]);

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelect({
        id: def.id,
        title: def.title,
        description: def.description,
        color: def.color,
      });
    },
    [def, onSelect]
  );

  const handlePointerOver = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  }, []);

  const handlePointerOut = useCallback(() => {
    setHovered(false);
    document.body.style.cursor = "auto";
  }, []);

  useFrame(() => {
    if (!meshRef.current) return;
    const scroll = scrollRef.current!.value;

    const explodeRaw = Math.max(0, (scroll - 0.7) / 0.3);
    const explode = smoothstep(0, 1, explodeRaw);

    meshRef.current.position.set(
      def.explodeDir[0] * explode,
      def.explodeDir[1] * explode,
      def.explodeDir[2] * explode
    );

    const targetEmissive = hovered ? 2.0 : 0.6;
    material.emissiveIntensity += (targetEmissive - material.emissiveIntensity) * 0.1;

    if (hovered) {
      material.emissive.lerp(hoverColor, 0.05);
    } else {
      material.emissive.lerp(defaultColor, 0.05);
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    />
  );
}

interface HelmetModelProps {
  onSelectPart: (data: HelmetPartData) => void;
}

export default function HelmetModel({ onSelectPart }: HelmetModelProps) {
  const gltf = useGLTF(MODEL_PATH);
  const scroll = useScroll();
  const groupRef = useRef<THREE.Group>(null);
  const smoothOffset = useRef({ value: 0 });

  const { parts, baseMaterial } = useMemo(() => {
    let foundMesh: THREE.Mesh | null = null;
    gltf.scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !foundMesh) {
        foundMesh = child as THREE.Mesh;
      }
    });

    if (!foundMesh) return { parts: [], baseMaterial: new THREE.MeshStandardMaterial() };

    const mesh = foundMesh as THREE.Mesh;
    const splitParts = splitMeshGeometry(mesh.geometry);

    return {
      parts: splitParts ?? [],
      baseMaterial: mesh.material as THREE.MeshStandardMaterial,
    };
  }, [gltf]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;

    smoothOffset.current.value +=
      (scroll.offset - smoothOffset.current.value) * 0.06;
    scrollStore.progress = smoothOffset.current.value;

    const s = smoothOffset.current.value;

    const rotationT = Math.min(s / 0.7, 1);
    groupRef.current.rotation.y = rotationT * Math.PI * 2.5;

    groupRef.current.rotation.x =
      Math.sin(s * Math.PI * 2) * 0.08 + Math.sin(clock.elapsedTime * 0.3) * 0.02;
    groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.2) * 0.01;
  });

  if (parts.length === 0) return null;

  return (
    <group ref={groupRef} scale={1.3}>
      {parts.map((part, i) => (
        <HelmetPart
          key={PART_DEFS[i].id}
          def={PART_DEFS[i]}
          geometry={part.geometry}
          baseMaterial={baseMaterial}
          scrollRef={smoothOffset}
          onSelect={onSelectPart}
        />
      ))}
    </group>
  );
}

useGLTF.preload(MODEL_PATH);
