import type { CSSProperties, ReactNode } from "react";

/** MADVERT gradient palettes for 3D icon tiles. */
export const ICON_TONES = {
  blue: ["#5cd2ff", "#0a8fff", "#2b5bff"],
  violet: ["#b6a2ff", "#6d4dff", "#4b2ed8"],
  cyan: ["#7ff3ff", "#00c6e0", "#0a8fff"],
  brand: ["#38d6ff", "#0a8fff", "#6d4dff"],
  emerald: ["#7cf0c4", "#10b47f", "#0a8f7a"],
  amber: ["#ffd98a", "#f5a524", "#e86a1c"],
  pink: ["#ffb3e0", "#ec4899", "#8b5cf6"],
  red: ["#ffb0b8", "#f0506a", "#c2185b"],
} as const;
export type IconTone = keyof typeof ICON_TONES;

export function Icon3D({ children, tone = "brand", size = 40, className = "" }: { children: ReactNode; tone?: IconTone; size?: number; className?: string }) {
  const [a, b, c] = ICON_TONES[tone];
  return (
    <span aria-hidden className={`icon3d ${className}`} style={{ width: size, height: size, "--i1": a, "--i2": b, "--i3": c } as CSSProperties}>
      {children}
    </span>
  );
}
