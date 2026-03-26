"use client";

import { Suspense, useCallback, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ScrollControls, Preload } from "@react-three/drei";
import Experience from "./Experience";
import type { HotspotData } from "./Hotspots";

interface SceneProps {
  onSelectHotspot: (data: HotspotData | null) => void;
  onCreated?: () => void;
}

export default function Scene({ onSelectHotspot, onCreated }: SceneProps) {
  const handleCreated = useCallback(() => {
    onCreated?.();
  }, [onCreated]);

  return (
    <div className="canvas-container">
      <Canvas
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        }}
        camera={{ fov: 60, near: 0.1, far: 100 }}
        onCreated={handleCreated}
        style={{ background: "#0a0a0f" }}
      >
        <color attach="background" args={["#0a0a0f"]} />
        <Suspense fallback={null}>
          <ScrollControls pages={5} damping={0.15}>
            <Experience onSelectHotspot={onSelectHotspot} />
          </ScrollControls>
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
}
