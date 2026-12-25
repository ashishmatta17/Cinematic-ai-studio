import {
  AbsoluteFill,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
} from "remotion";
import type { Scene } from "./schema";
type Spec = NonNullable<Scene["background"]>;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const noise = (i: number) => Math.abs(Math.sin(i * 73.21 + 1.8) * 179.38) % 1;

function Landscape({ coast, t }: { coast: boolean; t: number }) {
  return (
    <svg width="100%" height="100%" viewBox="0 0 1280 720">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#0b3047" />
          <stop offset=".49" stopColor="#649693" />
          <stop offset=".7" stopColor="#edaa64" />
          <stop offset="1" stopColor="#1a5060" />
        </linearGradient>
        <linearGradient id="sea" x2="0" y2="1">
          <stop stopColor="#488186" />
          <stop offset="1" stopColor="#041721" />
        </linearGradient>
        <pattern
          id="windows"
          width="18"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M3 5h5m3 0h3"
            stroke="#ffca79"
            strokeWidth="2"
            opacity=".46"
          />
        </pattern>
      </defs>
      <rect width="1280" height="720" fill="url(#sky)" />
      <circle cx={coast ? 310 : 966} cy={287 + 12 * t} r="90" fill="#ffdb96" />
      {range(19).map((i) => (
        <ellipse
          key={i}
          cx={noise(i) * 1360 - 35 * t}
          cy={135 + noise(i + 45) * 235}
          rx={40 + noise(i + 7) * 170}
          ry={2 + (i % 6)}
          fill="#def5e1"
          opacity=".12"
        />
      ))}
      {["#476d72", "#28505b", "#133540"].map((color, k) => (
        <g key={color} transform={`translate(${-t * (k + 1) * 16} 0)`}>
          {coast ? (
            <path
              d={
                "M0 550 " +
                range(48)
                  .map(
                    (i) =>
                      `L${i * 32} ${320 + k * 58 + 80 * Math.sin(i * 0.17 + k * 2) + noise(i + k) * 33}`,
                  )
                  .join(" ") +
                " V560 H0Z"
              }
              fill={color}
            />
          ) : (
            range(39).map((i) => {
              const h = 26 + noise(i + 50 * k) * 145 + (i % 9 === 3 ? 100 : 0);
              return (
                <g
                  key={i}
                  transform={`translate(${i * 38} ${510 - h + k * 14})`}
                >
                  <rect width="41" height={h} fill={color} />
                  <rect width="29" height={h} fill="url(#windows)" />
                  {i % 4 === 0 && (
                    <path d="M4 0v-10h12v-20h2v20h9V0" fill={color} />
                  )}
                </g>
              );
            })
          )}
        </g>
      ))}
      <rect y="505" width="1280" height="215" fill="url(#sea)" />
      {range(100).map((i) => (
        <rect
          key={i}
          x={noise(i) * 1280 + Math.sin(t * 8 + i) * 10}
          y={508 + noise(i + 108) * 185}
          width={6 + noise(i + 21) * 90}
          height="2"
          fill={i % 3 ? "#eab772" : "#94cccc"}
          opacity=".35"
        />
      ))}
      {coast ? (
        <path
          d={`M-100 540 Q400 ${595 + t * 10} 615 586T1400 450V740H-100Z`}
          fill="#082836"
        />
      ) : (
        <g
          stroke="#071e29"
          fill="none"
          transform={`translate(${60 - t * 90} 0)`}
        >
          <path d="M-100 565 L1400 452" strokeWidth="19" />
          <path d="M160 680V250M1070 680V181" strokeWidth="21" />
          <path
            d="M-120 475Q140 325 160 250Q615 716 1070 181Q1160 320 1430 393"
            strokeWidth="6"
          />
          {range(45).map((i) => {
            const u = i / 45;
            return (
              <line
                key={i}
                x1={160 + 910 * u}
                x2={160 + 910 * u}
                y1={250 + 932 * u - 1001 * u * u}
                y2={545 - 69 * u}
                strokeWidth="2"
              />
            );
          })}
        </g>
      )}
    </svg>
  );
}

function Paper({ art, t }: { art: Spec["art"]; t: number }) {
  return (
    <svg viewBox="0 0 1280 720" width="100%" height="100%">
      <defs>
        <pattern id="grid" width="44" height="44" patternUnits="userSpaceOnUse">
          <path d="M0 44V0H44" fill="none" stroke="#77adae" opacity=".42" />
        </pattern>
      </defs>
      <rect width="1280" height="720" fill="url(#grid)" />
      {art === "ledger" && (
        <g transform={`translate(150 ${-80 - t * 140}) rotate(-9 520 400)`}>
          <rect width="1040" height="1140" fill="#cbb88a" />
          {range(23).map((i) => (
            <g key={i} transform={`translate(40 ${i * 48 + 40})`}>
              <path d="M0 0H960" stroke="#554e43" />
              {range(8).map((j) => (
                <rect
                  key={j}
                  x={j * 120}
                  y={12}
                  width={20 + noise(i + j * 23) * 85}
                  height="12"
                  fill="#495751"
                  opacity=".7"
                />
              ))}
            </g>
          ))}
          <rect
            x="30"
            y={424 + t * 48}
            width="980"
            height="48"
            fill="#ef9c37"
            opacity=".8"
          />
        </g>
      )}
      {art === "atlas" && (
        <g
          transform={`translate(819 395) rotate(${-22 + t * 12})`}
          stroke="#9cd7cb"
          fill="none"
          strokeWidth="2"
        >
          {range(9).map((i) => (
            <ellipse key={i} rx={395 * Math.cos(i * 0.17)} ry="395" />
          ))}
          {range(17).map((i) => {
            const y = (i - 8) * 44,
              x = Math.sqrt(395 ** 2 - y ** 2);
            return <line key={i} x1={-x} x2={x} y1={y} y2={y} />;
          })}
          <ellipse
            rx="530"
            ry="173"
            transform="rotate(34)"
            stroke="#ffca79"
            strokeWidth="5"
            strokeDasharray="200 14"
            strokeDashoffset={-350 * t}
          />
        </g>
      )}
    </svg>
  );
}

export function Backdrop({ spec, duration }: { spec: Spec; duration: number }) {
  const t = useCurrentFrame() / duration;
  const scale =
    spec.motion === "push"
      ? 1 + t * 0.12
      : spec.motion === "pull"
        ? 1.12 - t * 0.12
        : 1.1;
  const x =
    (spec.motion === "left" ? 1 : spec.motion === "right" ? -1 : 0) *
    (t - 0.5) *
    100;
  return (
    <>
      <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${scale})` }}>
        {spec.clip ? (
          <OffthreadVideo
            muted
            src={staticFile(spec.clip + ".mp4")}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : spec.art === "city" || spec.art === "coast" ? (
          <Landscape t={t} coast={spec.art === "coast"} />
        ) : (
          <Paper art={spec.art} t={t} />
        )}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(#03131ce6, #02161d33 26%, #03131c99 51%, #04202a55 72%, #03131cf5)",
        }}
      />
    </>
  );
}
