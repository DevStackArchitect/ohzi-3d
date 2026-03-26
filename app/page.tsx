"use client";

import dynamic from "next/dynamic";
import { useState, useCallback } from "react";
import Navigation from "@/components/ui/Navigation";
import Loader from "@/components/ui/Loader";
import ContentOverlay from "@/components/ui/ContentOverlay";
import ScrollIndicator from "@/components/ui/ScrollIndicator";
import Modal from "@/components/ui/Modal";
import Cursor from "@/components/ui/Cursor";
import type { HotspotData } from "@/components/three/Hotspots";

// Dynamic import for the 3D scene (no SSR — WebGL needs the browser)
const Scene = dynamic(() => import("@/components/three/Scene"), {
  ssr: false,
});

export default function Home() {
  const [sceneReady, setSceneReady] = useState(false);
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotData | null>(
    null
  );

  const handleSceneCreated = useCallback(() => {
    // Small delay to allow first frames to render
    setTimeout(() => setSceneReady(true), 500);
  }, []);

  const handleSelectHotspot = useCallback((data: HotspotData | null) => {
    setSelectedHotspot(data);
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedHotspot(null);
  }, []);

  return (
    <main style={{ position: "relative", width: "100%", minHeight: "100vh" }}>
      {/* Loading screen */}
      <Loader ready={sceneReady} />

      {/* Custom cursor */}
      <Cursor />

      {/* Navigation */}
      <Navigation />

      {/* 3D Canvas (fixed, full-screen — drei ScrollControls owns the scroll) */}
      <Scene
        onSelectHotspot={handleSelectHotspot}
        onCreated={handleSceneCreated}
      />

      {/* HTML content that reads scroll progress from the shared store */}
      <ContentOverlay />

      {/* Scroll indicator */}
      <ScrollIndicator />

      {/* Hotspot detail modal */}
      <Modal data={selectedHotspot} onClose={handleCloseModal} />
    </main>
  );
}
