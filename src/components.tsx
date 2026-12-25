import {
  AbsoluteFill,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  interpolate,
} from "remotion";
import type { ReactNode } from "react";
import type { Scene } from "./schema";

const gold = "#ffca79";
const progress = (f: number, d: number) =>
  interpolate(f, [0, d], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
type Layer = { children: ReactNode; duration: number };
export function Fade({ children, duration }: Layer) {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{ opacity: Math.min(progress(f, 8), progress(duration - f, 8)) }}
    >
      {children}
    </AbsoluteFill>
  );
}
export function Camera({ children, duration }: Layer) {
  const t = useCurrentFrame() / duration;
  return (
    <AbsoluteFill style={{ transform: "scale(" + (1 + t * 0.06) + ")" }}>
      {children}
    </AbsoluteFill>
  );
}
export function Footage({ file }: { file: string }) {
  return (
    <OffthreadVideo
      muted
      src={staticFile(file)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        opacity: 0.16,
      }}
    />
  );
}
export function Title({
  text,
  hero = false,
}: {
  text: string;
  hero?: boolean;
}) {
  const p = progress(useCurrentFrame(), 16);
  return (
    <div
      style={{
        fontFamily: "Georgia, serif",
        fontSize: Math.min(hero ? 104 : 60, 1740 / text.length),
        transform: "translateY(" + 24 * (1 - p) ** 3 + "px)",
      }}
    >
      {text}
    </div>
  );
}
export function Caption({ text }: { text: string }) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: 52,
        width: "100%",
        textAlign: "center",
        fontSize: 26,
      }}
    >
      {text}
    </div>
  );
}
type Shot<K> = Extract<Scene, { kind: K }>;
export function Statistic({ value, unit }: Shot<"stat">) {
  const t = progress(useCurrentFrame(), 32);
  return (
    <div style={{ fontSize: 200, color: gold, fontWeight: 700 }}>
      {Math.round(value * (1 - (1 - t) ** 3))}
      {unit}
    </div>
  );
}
export function Chart({ bars }: Shot<"chart">) {
  const t = progress(useCurrentFrame(), 28);
  const max = Math.max(...bars.map((b) => b.value));
  return (
    <div
      style={{
        display: "flex",
        alignItems: "end",
        height: 312,
        gap: 36,
        fontSize: 24,
      }}
    >
      {bars.map((b, i) => (
        <div key={i} style={{ width: bars.length <= 4 ? 200 : 138 }}>
          {b.value.toLocaleString("en-US", { maximumFractionDigits: 8 })}
          <div
            style={{
              height: (205 * t * b.value) / max,
              margin: "10px 0",
              background: i === bars.length - 1 ? gold : "#76bdb6",
            }}
          />
          {b.label}
        </div>
      ))}
    </div>
  );
}
export function RouteMap({ from, to }: Shot<"map">) {
  const t = progress(useCurrentFrame(), 40);
  return (
    <svg width="1000" height="310" viewBox="0 0 1000 310">
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="#64898f" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid)" />
      <path
        d={`M${from.x * 1000} ${from.y * 310} Q500 -40 ${to.x * 1000} ${to.y * 310}`}
        stroke={gold}
        strokeWidth="4"
        pathLength="1"
        strokeDasharray={t + " 1"}
        fill="none"
      />
      {[from, to].map((p, i) => (
        <g key={i} transform={`translate(${p.x * 1000},${p.y * 310})`}>
          <circle r="9" fill={gold} />
          <text y="43" fill="white" fontSize="26" textAnchor="middle">
            {p.name}
          </text>
        </g>
      ))}
      <text
        x="500"
        y="293"
        fill="#90bab9"
        textAnchor="middle"
        letterSpacing="5"
      >
        SCHEMATIC ROUTE
      </text>
    </svg>
  );
}
