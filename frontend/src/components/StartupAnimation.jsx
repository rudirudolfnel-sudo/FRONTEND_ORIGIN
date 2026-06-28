import React, { useEffect } from "react";
import { motion } from "framer-motion";

function StartupAnimation({ theme, onComplete }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete?.();
    }, 3200);
    return () => clearTimeout(timer);
  }, [onComplete]);

  const orbs = [
    theme?.accent || "#38bdf8",
    theme?.accent2 || "#818cf8",
    theme?.success || "#34d399",
  ];

  return (
    <motion.div
      className="h-screen w-screen flex items-center justify-center"
      style={{ background: theme?.appBg || "#080d1a" }}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="text-center">
        {/* Three glowing orbs */}
        <motion.div
          className="flex justify-center gap-5 mb-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {orbs.map((color, i) => (
            <motion.div
              key={i}
              animate={{ y: [0, -10, 0], opacity: [0.6, 1, 0.6] }}
              transition={{
                duration: 1.6 + i * 0.2,
                repeat: Infinity,
                delay: i * 0.2,
                ease: "easeInOut",
              }}
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: color,
                boxShadow: `0 0 20px ${color}, 0 0 45px ${color}60`,
              }}
            />
          ))}
        </motion.div>

        {/* Brand name */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.65, ease: "easeOut" }}
        >
          <h1
            className="font-bold leading-none select-none"
            style={{
              fontSize: 60,
              background: `linear-gradient(135deg, ${theme?.accent || "#38bdf8"} 0%, ${theme?.accent2 || "#818cf8"} 50%, ${theme?.success || "#34d399"} 100%)`,
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: "-2px",
            }}
          >
            Devante
          </h1>
        </motion.div>

        {/* IDE sub-label */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.4 }}
        >
          <p
            className="font-semibold tracking-[0.4em] uppercase select-none"
            style={{
              fontSize: 13,
              color: theme?.textMuted || "#6678a8",
              marginTop: 6,
            }}
          >
            IDE
          </p>
        </motion.div>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3, duration: 0.5 }}
          style={{
            fontSize: 12,
            color: theme?.textFaint || "#3a4a6a",
            marginTop: 10,
            letterSpacing: "0.04em",
          }}
        >
          AI-Powered Development Environment
        </motion.p>

        {/* Loading bar track */}
        <div
          style={{
            width: 280,
            height: 2,
            background: theme?.border || "#1c2d4e",
            borderRadius: 2,
            margin: "36px auto 0",
            overflow: "hidden",
          }}
        >
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "100%" }}
            transition={{ delay: 1.0, duration: 1.9, ease: "easeInOut" }}
            style={{
              height: "100%",
              borderRadius: 2,
              background: `linear-gradient(90deg, ${theme?.accent || "#38bdf8"}, ${theme?.accent2 || "#818cf8"}, ${theme?.success || "#34d399"})`,
              boxShadow: theme?.glow || "0 0 12px rgba(56,189,248,0.6)",
            }}
          />
        </div>

        {/* Loading text */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.7, 0.7, 0] }}
          transition={{ delay: 1.4, duration: 1.6, times: [0, 0.1, 0.8, 1] }}
          style={{
            fontSize: 11,
            color: theme?.textFaint || "#3a4a6a",
            marginTop: 14,
            letterSpacing: "0.08em",
          }}
        >
          Initialising workspace…
        </motion.p>
      </div>
    </motion.div>
  );
}

export default StartupAnimation;
