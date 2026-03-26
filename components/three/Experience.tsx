"use client";

import CaveEnvironment from "./CaveEnvironment";
import CameraRig from "./CameraRig";
import Hotspots from "./Hotspots";
import type { HotspotData } from "./Hotspots";
import FloatingObjects from "./FloatingObjects";
import Particles from "./Particles";
import Effects from "./Effects";
import Lights from "./Lights";

interface ExperienceProps {
  onSelectHotspot: (data: HotspotData | null) => void;
}

export default function Experience({ onSelectHotspot }: ExperienceProps) {
  return (
    <>
      <CameraRig />
      <Lights />
      <CaveEnvironment />
      <FloatingObjects />
      <Particles />
      <Hotspots onSelectHotspot={onSelectHotspot} />
      <Effects />
    </>
  );
}
