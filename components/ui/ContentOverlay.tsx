"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { scrollStore } from "@/lib/scrollStore";

interface Section {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  align: "left" | "right" | "center";
  scrollRange: [number, number];
  cta?: boolean;
}

const SECTIONS: Section[] = [
  {
    id: "hero",
    title: "Dive Into\nDigital Magic",
    subtitle: "Immersive 3D Web Experiences",
    align: "center",
    scrollRange: [0, 0.15],
  },
  {
    id: "feature-1",
    title: "Immersive Design",
    description:
      "We create experiences that pull users into your brand story through stunning 3D environments and interactive storytelling.",
    align: "left",
    scrollRange: [0.25, 0.4],
  },
  {
    id: "feature-2",
    title: "Interactive Elements",
    description:
      "Every element responds to user input — hover, click, scroll. Maximum engagement through intuitive interaction.",
    align: "right",
    scrollRange: [0.45, 0.6],
  },
  {
    id: "feature-3",
    title: "Performance First",
    description:
      "60fps smooth animations across all devices. WebGL optimizations that keep the experience buttery smooth.",
    align: "center",
    scrollRange: [0.65, 0.8],
  },
  {
    id: "cta",
    title: "Ready to Create\nSomething Amazing?",
    description: "Let's build an immersive experience for your brand.",
    align: "center",
    scrollRange: [0.85, 1],
    cta: true,
  },
];

/** Reads scrollStore.progress via rAF and returns the current value */
function useStoreProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let raf: number;
    const tick = () => {
      setProgress(scrollStore.progress);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return progress;
}

function ContentSection({ section }: { section: Section }) {
  const progress = useStoreProgress();
  const [min, max] = section.scrollRange;
  const mid = (min + max) / 2;

  // Calculate opacity: fade in then fade out
  let opacity = 0;
  if (progress >= min && progress <= max) {
    if (progress < mid) {
      opacity = (progress - min) / (mid - min);
    } else {
      opacity = 1 - (progress - mid) / (max - mid);
    }
  }
  opacity = Math.max(0, Math.min(1, opacity));

  const translateY = (1 - opacity) * 30;

  if (opacity <= 0.01) return null;

  const positionStyles: React.CSSProperties =
    section.align === "left"
      ? { left: "5%", right: "auto", textAlign: "left", maxWidth: 500 }
      : section.align === "right"
        ? { right: "5%", left: "auto", textAlign: "right", maxWidth: 500 }
        : { left: "50%", textAlign: "center", maxWidth: 600 };

  const transform =
    section.align === "center"
      ? `translateX(-50%) translateY(calc(-50% + ${translateY}px))`
      : `translateY(calc(-50% + ${translateY}px))`;

  return (
    <div
      style={{
        position: "fixed",
        top: "50%",
        zIndex: 15,
        pointerEvents: opacity > 0.5 ? "auto" : "none",
        opacity,
        transform,
        transition: "opacity 0.1s ease-out",
        padding: "0 24px",
        ...positionStyles,
      }}
    >
      <h2
        className="text-glow"
        style={{
          fontSize:
            section.id === "hero"
              ? "clamp(36px, 6vw, 72px)"
              : "clamp(28px, 4vw, 48px)",
          fontWeight: section.id === "hero" ? 700 : 600,
          lineHeight: 1.1,
          marginBottom: section.subtitle || section.description ? 16 : 0,
          color: "#fff",
          whiteSpace: "pre-line",
        }}
      >
        {section.title}
      </h2>

      {section.subtitle && (
        <p
          className="text-glow"
          style={{
            fontSize: "clamp(16px, 2vw, 22px)",
            color: "#00ff88",
            fontWeight: 300,
            letterSpacing: "0.1em",
          }}
        >
          {section.subtitle}
        </p>
      )}

      {section.description && (
        <p
          className="text-glow"
          style={{
            fontSize: "clamp(14px, 1.5vw, 18px)",
            lineHeight: 1.7,
            color: "#888899",
            marginTop: 8,
          }}
        >
          {section.description}
        </p>
      )}

      {section.cta && (
        <button
          style={{
            marginTop: 32,
            padding: "14px 36px",
            background: "transparent",
            border: "1px solid #00ff88",
            borderRadius: 50,
            color: "#00ff88",
            fontSize: 16,
            fontWeight: 500,
            cursor: "pointer",
            letterSpacing: "0.05em",
            transition: "all 0.3s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#00ff88";
            e.currentTarget.style.color = "#0a0a0f";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#00ff88";
          }}
        >
          Get in Touch
        </button>
      )}
    </div>
  );
}

export default function ContentOverlay() {
  return (
    <>
      {SECTIONS.map((section) => (
        <ContentSection key={section.id} section={section} />
      ))}
    </>
  );
}
