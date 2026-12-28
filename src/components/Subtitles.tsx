import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import subtitles from "../data/subtitles.json";

interface SubChunk {
  start: number;
  end: number;
  text: string;
}

export const Subtitles: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const active = (subtitles as SubChunk[]).find((s) => t >= s.start && t <= s.end);
  if (!active) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 44,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        padding: "0 120px",
      }}
    >
      <div
        style={{
          fontFamily: "'Segoe UI', 'Montserrat', system-ui, -apple-system, sans-serif",
          fontSize: 44,
          fontWeight: 900,
          lineHeight: 1.18,
          textAlign: "center",
          color: "#ffffff",
          letterSpacing: "0.01em",
          WebkitTextStroke: "8px #1e1445",
          paintOrder: "stroke fill",
          textShadow: "0 4px 16px rgba(16, 10, 42, 0.55)",
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
