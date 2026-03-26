"use client";

import { useScroll } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";

/**
 * Returns a smoothly interpolated scroll progress value (0-1)
 * Must be used inside a ScrollControls context.
 */
export function useScrollProgress(smoothing = 0.1) {
  const scroll = useScroll();
  const progressRef = useRef(0);

  useFrame(() => {
    progressRef.current +=
      (scroll.offset - progressRef.current) * smoothing;
  });

  return { progress: progressRef, scroll };
}
