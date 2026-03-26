"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const HOTSPOT_LIGHTS = [
  { position: [-3, 0.5, 5] as const, color: "#00ff88" },
  { position: [3, 1, -2] as const, color: "#ff6b6b" },
  { position: [-2, 1.5, -10] as const, color: "#4ecdc4" },
  { position: [0, 0.5, -22] as const, color: "#ffe66d" },
];

export default function Lights() {
  const spotRef = useRef<THREE.SpotLight>(null);

  useFrame(({ camera }) => {
    if (spotRef.current) {
      spotRef.current.position.copy(camera.position);
      spotRef.current.target.position.copy(
        new THREE.Vector3(0, 0, camera.position.z - 5)
      );
      spotRef.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      {/* Low ambient - dark blue tint */}
      <ambientLight intensity={0.08} color="#1a1a4e" />

      {/* Camera-following spot light */}
      <spotLight
        ref={spotRef}
        intensity={0.6}
        color="#ffeedd"
        angle={0.6}
        penumbra={0.8}
        distance={20}
      />

      {/* Hotspot point lights */}
      {HOTSPOT_LIGHTS.map((light, i) => (
        <pointLight
          key={i}
          position={[light.position[0], light.position[1], light.position[2]]}
          color={light.color}
          intensity={2}
          distance={8}
          decay={2}
        />
      ))}

      {/* Entrance light */}
      <pointLight position={[0, 2, 20]} color="#ffffff" intensity={1} distance={15} />

      {/* Deep cave glow */}
      <pointLight position={[0, 0, -35]} color="#4ecdc4" intensity={1.5} distance={12} />
    </>
  );
}
