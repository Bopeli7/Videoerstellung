// Untertitel Wort für Wort (feste Regel seit 2026-12-02): immer nur das gerade gesprochene Wort, weiss, fett, dunkle Kontur,
// mittig im unteren Drittel (über der UI-Zone der Shorts-Plattformen). Zeiten aus der Stimme (untertitel.json, aus
// stimme/szenen.json + words.json erzeugt). Kurzer "Pop" beim Erscheinen.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import woerter from "./untertitel.json";

type Wort = { w: string; a: number; e: number };
const W = woerter as Wort[];

export const Untertitel: React.FC = () => {
  const f = useCurrentFrame();
  let i = -1;
  for (let k = 0; k < W.length; k++) if (W[k].a <= f) i = k; else break;
  if (i < 0) return null;
  const wort = W[i], naechst = W[i + 1];
  const ende = naechst && naechst.a - wort.e < 12 ? naechst.a : wort.e + 10;
  if (f >= ende) return null;
  const n = f - wort.a, pop = n < 3 ? 1.14 - 0.045 * n : 1;
  const size = Math.min(104, 960 / (wort.w.length * 0.64));
  const kontur = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => `${x * 5}px ${y * 5}px 0 #14101a`)).join(", ");
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", pointerEvents: "none" }}>
      <div style={{ marginTop: 1920 * 0.77, transform: `scale(${pop})`, fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900,
        fontSize: size, color: "#ffffff", textShadow: `${kontur}, 0 8px 14px rgba(0,0,0,0.45)`, letterSpacing: 1, whiteSpace: "nowrap" }}>
        {wort.w}
      </div>
    </AbsoluteFill>
  );
};
