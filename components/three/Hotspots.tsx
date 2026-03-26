"use client";

import { useRef, useState, useMemo, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useScroll } from "@react-three/drei";
import * as THREE from "three";
import { smoothstep } from "@/lib/utils";

interface HotspotData {
  id: string;
  position: [number, number, number];
  title: string;
  description: string;
  color: string;
  visibleScrollRange: [number, number];
}

const HOTSPOTS: HotspotData[] = [
  {
    id: "feature-1",
    position: [-3, 0.5, 5],
    title: "Immersive Design",
    description:
      "We create experiences that pull users into your brand story.",
    color: "#00ff88",
    visibleScrollRange: [0.2, 0.4],
  },
  {
    id: "feature-2",
    position: [3, 1, -2],
    title: "Interactive Elements",
    description:
      "Every element responds to user input for maximum engagement.",
    color: "#ff6b6b",
    visibleScrollRange: [0.35, 0.55],
  },
  {
    id: "feature-3",
    position: [-2, 1.5, -10],
    title: "Performance First",
    description: "60fps smooth animations across all devices.",
    color: "#4ecdc4",
    visibleScrollRange: [0.5, 0.7],
  },
  {
    id: "feature-4",
    position: [0, 0.5, -22],
    title: "Custom Shaders",
    description:
      "Unique visual effects that set your brand apart.",
    color: "#ffe66d",
    visibleScrollRange: [0.7, 0.9],
  },
];

function Hotspot({
  data,
  onSelect,
}: {
  data: HotspotData;
  onSelect: (data: HotspotData) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const scroll = useScroll();
  const smoothOffset = useRef(0);
  const phase = useMemo(() => Math.random() * Math.PI * 2, []);

  const handleClick = useCallback(() => onSelect(data), [data, onSelect]);
  const handlePointerOver = useCallback(() => {
    setHovered(true);
    document.body.style.cursor = "pointer";
  }, []);
  const handlePointerOut = useCallback(() => {
    setHovered(false);
    document.body.style.cursor = "auto";
  }, []);

  useFrame(({ clock }) => {
    if (!meshRef.current || !glowRef.current) return;

    smoothOffset.current +=
      (scroll.offset - smoothOffset.current) * 0.1;

    // Visibility based on scroll range
    const [min, max] = data.visibleScrollRange;
    const fadeIn = smoothstep(min - 0.05, min + 0.02, smoothOffset.current);
    const fadeOut = 1 - smoothstep(max - 0.02, max + 0.05, smoothOffset.current);
    const visibility = fadeIn * fadeOut;

    // Floating animation
    const float = Math.sin(clock.elapsedTime * 0.8 + phase) * 0.15;
    meshRef.current.position.y = data.position[1] + float;
    glowRef.current.position.y = data.position[1] + float;

    // Scale on hover
    const targetScale = hovered ? 1.4 : 1;
    const currentScale = meshRef.current.scale.x;
    const newScale = currentScale + (targetScale - currentScale) * 0.1;
    meshRef.current.scale.setScalar(newScale * visibility);
    glowRef.current.scale.setScalar(newScale * 2.5 * visibility);

    // Glow pulsing
    const mat = glowRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = (0.1 + Math.sin(clock.elapsedTime * 2 + phase) * 0.05) * visibility;

    // Rotate
    meshRef.current.rotation.y += 0.01;
  });

  return (
    <group>
      {/* Core sphere */}
      <mesh
        ref={meshRef}
        position={data.position}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color={data.color}
          emissive={data.color}
          emissiveIntensity={1.2}
          roughness={0.1}
          metalness={0.8}
        />
        {hovered && (
          <Html
            center
            style={{
              pointerEvents: "none",
              whiteSpace: "nowrap",
            }}
          >
            <div
              style={{
                background: "rgba(10,10,15,0.9)",
                border: `1px solid ${data.color}`,
                borderRadius: "8px",
                padding: "8px 16px",
                color: "#fff",
                fontSize: "14px",
                fontWeight: 500,
                transform: "translateY(-40px)",
                backdropFilter: "blur(8px)",
              }}
            >
              {data.title}
            </div>
          </Html>
        )}
      </mesh>

      {/* Glow sphere */}
      <mesh ref={glowRef} position={data.position}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshBasicMaterial
          color={data.color}
          transparent
          opacity={0.1}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

export default function Hotspots({
  onSelectHotspot,
}: {
  onSelectHotspot: (data: HotspotData | null) => void;
}) {
  return (
    <group>
      {HOTSPOTS.map((hotspot) => (
        <Hotspot
          key={hotspot.id}
          data={hotspot}
          onSelect={onSelectHotspot}
        />
      ))}
    </group>
  );
}

export type { HotspotData };
