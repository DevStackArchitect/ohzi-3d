"use client";

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface FloatingObject {
  position: [number, number, number];
  geometry: "octahedron" | "icosahedron" | "tetrahedron" | "box";
  scale: number;
  color: string;
  emissive: boolean;
  rotationSpeed: [number, number, number];
  floatSpeed: number;
  floatAmp: number;
  phase: number;
}

function generateObjects(): FloatingObject[] {
  const geometries: FloatingObject["geometry"][] = [
    "octahedron",
    "icosahedron",
    "tetrahedron",
    "box",
  ];
  const colors = ["#00ff88", "#ff6b6b", "#4ecdc4", "#ffe66d", "#888899"];
  const objects: FloatingObject[] = [];

  for (let i = 0; i < 20; i++) {
    const z = 20 - i * 3 + (Math.random() - 0.5) * 4;
    objects.push({
      position: [
        (Math.random() - 0.5) * 7,
        (Math.random() - 0.5) * 5,
        z,
      ],
      geometry: geometries[Math.floor(Math.random() * geometries.length)],
      scale: 0.08 + Math.random() * 0.18,
      color: colors[Math.floor(Math.random() * colors.length)],
      emissive: Math.random() > 0.5,
      rotationSpeed: [
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.4,
      ],
      floatSpeed: 0.3 + Math.random() * 0.5,
      floatAmp: 0.1 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return objects;
}

function FloatingShape({ obj }: { obj: FloatingObject }) {
  const ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.rotation.x += obj.rotationSpeed[0] * 0.01;
    ref.current.rotation.y += obj.rotationSpeed[1] * 0.01;
    ref.current.rotation.z += obj.rotationSpeed[2] * 0.01;
    ref.current.position.y =
      obj.position[1] + Math.sin(t * obj.floatSpeed + obj.phase) * obj.floatAmp;
  });

  const geo = useMemo(() => {
    switch (obj.geometry) {
      case "octahedron":
        return <octahedronGeometry args={[1, 0]} />;
      case "icosahedron":
        return <icosahedronGeometry args={[1, 0]} />;
      case "tetrahedron":
        return <tetrahedronGeometry args={[1, 0]} />;
      case "box":
        return <boxGeometry args={[1, 1, 1]} />;
    }
  }, [obj.geometry]);

  return (
    <mesh ref={ref} position={obj.position} scale={obj.scale}>
      {geo}
      <meshStandardMaterial
        color={obj.color}
        emissive={obj.emissive ? obj.color : "#000000"}
        emissiveIntensity={obj.emissive ? 0.4 : 0}
        wireframe={!obj.emissive}
        transparent
        opacity={0.6}
        roughness={0.3}
        metalness={0.6}
      />
    </mesh>
  );
}

export default function FloatingObjects() {
  const objects = useMemo(generateObjects, []);

  return (
    <group>
      {objects.map((obj, i) => (
        <FloatingShape key={i} obj={obj} />
      ))}
    </group>
  );
}
