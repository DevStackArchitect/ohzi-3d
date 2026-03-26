"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF, Float } from "@react-three/drei";
import * as THREE from "three";

const MODEL_PATH = "/models/DamagedHelmet.glb";

export default function GLTFModel() {
  const gltf = useGLTF(MODEL_PATH);
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const phase = 1.7;

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.elapsedTime;
    groupRef.current.rotation.y = t * 0.15;
    groupRef.current.rotation.x = Math.sin(t * 0.3 + phase) * 0.05;

    if (lightRef.current) {
      lightRef.current.intensity = 2.5 + Math.sin(t * 1.5) * 0.5;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
      <group ref={groupRef} position={[1.5, 0.5, -8]} scale={1.2}>
        <primitive object={gltf.scene} />

        {/* Accent light that follows the model */}
        <pointLight
          ref={lightRef}
          color="#ff6b6b"
          intensity={2.5}
          distance={8}
          decay={2}
        />
        <pointLight
          color="#4ecdc4"
          intensity={1.5}
          distance={6}
          decay={2}
          position={[0, 1, -1]}
        />
      </group>
    </Float>
  );
}

useGLTF.preload(MODEL_PATH);
