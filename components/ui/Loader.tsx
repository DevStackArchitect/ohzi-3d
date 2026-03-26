"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface LoaderProps {
  ready: boolean;
}

export default function Loader({ ready }: LoaderProps) {
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Simulate loading progress
    const interval = setInterval(() => {
      setProgress((p) => {
        if (ready && p >= 100) return 100;
        const target = ready ? 100 : 90;
        const step = ready ? 8 : 2;
        return Math.min(p + step, target);
      });
    }, 50);

    return () => clearInterval(interval);
  }, [ready]);

  useEffect(() => {
    if (progress >= 100) {
      const timer = setTimeout(() => setVisible(false), 800);
      return () => clearTimeout(timer);
    }
  }, [progress]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="loader-overlay"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#0a0a0f",
          }}
        >
          {/* Animated geometric shape */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            style={{
              width: 60,
              height: 60,
              border: "2px solid rgba(0,255,136,0.3)",
              borderTop: "2px solid #00ff88",
              borderRadius: "50%",
              marginBottom: 32,
            }}
          />

          {/* Progress bar */}
          <div
            style={{
              width: 200,
              height: 2,
              background: "rgba(255,255,255,0.1)",
              borderRadius: 1,
              overflow: "hidden",
              marginBottom: 16,
            }}
          >
            <motion.div
              style={{
                height: "100%",
                background: "#00ff88",
                borderRadius: 1,
              }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>

          {/* Percentage */}
          <motion.p
            style={{
              fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
              fontSize: 14,
              color: "#888899",
              letterSpacing: "0.15em",
            }}
          >
            {Math.round(progress)}%
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
