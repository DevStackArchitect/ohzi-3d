"use client";

import { motion, AnimatePresence } from "framer-motion";

interface ModalProps {
  data: {
    id: string;
    title: string;
    description: string;
    color: string;
  } | null;
  onClose: () => void;
}

export default function Modal({ data, onClose }: ModalProps) {
  return (
    <AnimatePresence>
      {data && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 60,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(4px)",
            }}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            style={{
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              zIndex: 70,
              background: "#12121a",
              border: `1px solid ${data.color}33`,
              borderRadius: 16,
              padding: "40px",
              maxWidth: 480,
              width: "calc(100% - 48px)",
              boxShadow: `0 0 60px ${data.color}15`,
            }}
          >
            {/* Accent line */}
            <div
              style={{
                width: 40,
                height: 3,
                background: data.color,
                borderRadius: 2,
                marginBottom: 20,
              }}
            />

            <h2
              style={{
                fontSize: 28,
                fontWeight: 600,
                marginBottom: 12,
                color: "#fff",
              }}
            >
              {data.title}
            </h2>

            <p
              style={{
                fontSize: 16,
                lineHeight: 1.7,
                color: "#888899",
                marginBottom: 32,
              }}
            >
              {data.description}
            </p>

            <button
              onClick={onClose}
              style={{
                background: "none",
                border: `1px solid ${data.color}55`,
                borderRadius: 8,
                padding: "10px 24px",
                color: data.color,
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
                letterSpacing: "0.05em",
                transition: "all 0.3s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = `${data.color}15`;
                e.currentTarget.style.borderColor = data.color;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "none";
                e.currentTarget.style.borderColor = `${data.color}55`;
              }}
            >
              Close
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
