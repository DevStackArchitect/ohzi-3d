"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useScroll } from "@react-three/drei";
import * as THREE from "three";
import { smoothstep } from "@/lib/utils";
import { scrollStore } from "@/lib/scrollStore";

interface Waypoint {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  scrollRange: [number, number];
}

const CAMERA_PATH: Waypoint[] = [
  {
    position: new THREE.Vector3(0, 0, 18),
    lookAt: new THREE.Vector3(0, 0, 0),
    scrollRange: [0, 0.15],
  },
  {
    position: new THREE.Vector3(0, 0, 10),
    lookAt: new THREE.Vector3(0, 0, -5),
    scrollRange: [0.15, 0.3],
  },
  {
    position: new THREE.Vector3(2, 1, 2),
    lookAt: new THREE.Vector3(-2, 0, -3),
    scrollRange: [0.3, 0.45],
  },
  {
    position: new THREE.Vector3(-2, 0.5, -5),
    lookAt: new THREE.Vector3(2, 0, -10),
    scrollRange: [0.45, 0.6],
  },
  {
    position: new THREE.Vector3(0, 2, -12),
    lookAt: new THREE.Vector3(0, 0, -20),
    scrollRange: [0.6, 0.75],
  },
  {
    position: new THREE.Vector3(0, 0, -25),
    lookAt: new THREE.Vector3(0, 0, -35),
    scrollRange: [0.75, 0.9],
  },
  {
    position: new THREE.Vector3(0, 0, -35),
    lookAt: new THREE.Vector3(0, 0, -40),
    scrollRange: [0.9, 1],
  },
];

function getInterpolatedWaypoint(scrollOffset: number) {
  const targetPos = new THREE.Vector3();
  const targetLookAt = new THREE.Vector3();

  // Find which segment we're in
  for (let i = 0; i < CAMERA_PATH.length - 1; i++) {
    const current = CAMERA_PATH[i];
    const next = CAMERA_PATH[i + 1];
    const segStart = current.scrollRange[0];
    const segEnd = next.scrollRange[0];

    if (scrollOffset >= segStart && scrollOffset <= segEnd) {
      const t = smoothstep(segStart, segEnd, scrollOffset);
      targetPos.lerpVectors(current.position, next.position, t);
      targetLookAt.lerpVectors(current.lookAt, next.lookAt, t);
      return { position: targetPos, lookAt: targetLookAt };
    }
  }

  // If past the end, use last waypoint
  const last = CAMERA_PATH[CAMERA_PATH.length - 1];
  return { position: last.position.clone(), lookAt: last.lookAt.clone() };
}

export default function CameraRig() {
  const scroll = useScroll();
  const currentPos = useRef(new THREE.Vector3(0, 0, 18));
  const currentLookAt = useRef(new THREE.Vector3(0, 0, 0));
  const smoothOffset = useRef(0);

  useFrame(({ camera, clock }) => {
    // Smooth the scroll offset
    smoothOffset.current +=
      (scroll.offset - smoothOffset.current) * 0.08;

    // Publish to shared store so HTML overlays can read it
    scrollStore.progress = smoothOffset.current;

    const { position, lookAt } = getInterpolatedWaypoint(smoothOffset.current);

    // Smooth camera position
    currentPos.current.lerp(position, 0.06);
    currentLookAt.current.lerp(lookAt, 0.06);

    // Subtle camera sway
    const time = clock.elapsedTime;
    const swayX = Math.sin(time * 0.3) * 0.03;
    const swayY = Math.cos(time * 0.2) * 0.02;

    camera.position.copy(currentPos.current);
    camera.position.x += swayX;
    camera.position.y += swayY;
    camera.lookAt(currentLookAt.current);
  });

  return null;
}
