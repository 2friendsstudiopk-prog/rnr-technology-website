import { cx } from "@/lib/format";

export type DeviceKind =
  | "laptop"
  | "desktop"
  | "server"
  | "network"
  | "storage"
  | "monitor"
  | "accessory"
  | "component";

interface DeviceArtProps {
  kind?: string;
  accent?: string;
  label: string;
  className?: string;
  tone?: "light" | "dark";
}

/**
 * Deterministic vector artwork for each hardware family. Generated rather than
 * sourced so the catalogue carries no third-party imagery rights, and so an
 * un-photographed product still renders a credible visual.
 */
export function DeviceArt({
  kind = "component",
  accent = "#2F6BFF",
  label,
  className,
  tone = "light",
}: DeviceArtProps) {
  const dark = tone === "dark";
  const background = dark ? "#0F1D33" : "#F4F7FC";
  const panel = dark ? "#16294A" : "#FFFFFF";

  return (
    <svg
      viewBox="0 0 400 300"
      className={cx("h-full w-full", className)}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <rect width="400" height="300" fill={background} />
      <circle cx="320" cy="52" r="120" fill={accent} opacity={dark ? 0.16 : 0.09} />
      <circle cx="70" cy="270" r="90" fill={accent} opacity={dark ? 0.1 : 0.06} />
      <g
        stroke={accent}
        strokeOpacity={dark ? 0.22 : 0.14}
        strokeWidth="1"
        fill="none"
      >
        <path d="M24 24 h18 M24 24 v18" />
        <path d="M376 24 h-18 M376 24 v18" />
      </g>
      {renderShape(kind, accent, panel, dark)}
    </svg>
  );
}

function renderShape(kind: string, accent: string, panel: string, dark: boolean) {
  const body = {
    fill: accent,
    fillOpacity: dark ? 0.22 : 0.12,
    stroke: accent,
    strokeOpacity: 0.65,
    strokeWidth: 2,
  };
  const glass = {
    fill: accent,
    fillOpacity: dark ? 0.34 : 0.2,
  };
  const light = { fill: panel, fillOpacity: dark ? 0.55 : 0.9 };

  switch (kind as DeviceKind) {
    case "laptop":
      return (
        <g>
          <rect x="86" y="62" width="228" height="152" rx="10" {...body} />
          <rect x="97" y="73" width="206" height="126" rx="5" {...glass} />
          <rect x="110" y="88" width="86" height="6" rx="3" {...light} opacity="0.8" />
          <rect x="110" y="102" width="140" height="4" rx="2" {...light} opacity="0.5" />
          <rect x="110" y="112" width="118" height="4" rx="2" {...light} opacity="0.4" />
          <rect x="110" y="134" width="58" height="42" rx="4" {...light} opacity="0.35" />
          <rect x="176" y="134" width="58" height="42" rx="4" {...light} opacity="0.28" />
          <path
            d="M60 224 H340 L356 246 H44 Z"
            fill={accent}
            fillOpacity={dark ? 0.28 : 0.16}
            stroke={accent}
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <path d="M172 224 h56 l6 10 h-68 Z" fill={accent} fillOpacity="0.3" />
          <path d="M150 236 h100" stroke={accent} strokeOpacity="0.35" strokeWidth="2" />
        </g>
      );
    case "desktop":
      return (
        <g>
          <rect x="138" y="52" width="124" height="188" rx="9" {...body} />
          <rect x="152" y="68" width="96" height="9" rx="3" fill={accent} fillOpacity="0.3" />
          <circle cx="163" cy="96" r="5" fill={accent} fillOpacity="0.55" />
          <rect x="152" y="114" width="88" height="5" rx="2.5" {...light} opacity="0.6" />
          <rect x="152" y="126" width="62" height="5" rx="2.5" {...light} opacity="0.45" />
          <g stroke={accent} strokeOpacity="0.35" strokeWidth="2">
            <path d="M154 176 h92" />
            <path d="M154 186 h92" />
            <path d="M154 196 h92" />
            <path d="M154 206 h92" />
          </g>
          <rect x="152" y="220" width="30" height="6" rx="3" fill={accent} fillOpacity="0.4" />
          <rect x="112" y="246" width="176" height="8" rx="4" fill={accent} fillOpacity="0.18" />
          <path d="M180 240 h40" stroke={accent} strokeOpacity="0.4" strokeWidth="2" />
        </g>
      );
    case "server":
      return (
        <g>
          <path d="M62 66 v176 M338 66 v176" stroke={accent} strokeOpacity="0.3" strokeWidth="2" />
          {[62, 148, 234].map((y) => (
            <g key={y}>
              <rect x="78" y={y} width="244" height="60" rx="6" {...body} />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <rect
                  key={i}
                  x={94 + i * 22}
                  y={y + 16}
                  width="16"
                  height="28"
                  rx="2"
                  fill={accent}
                  fillOpacity="0.22"
                />
              ))}
              <circle cx="298" cy={y + 22} r="4" fill={accent} fillOpacity="0.7" />
              <circle cx="298" cy={y + 40} r="4" fill={accent} fillOpacity="0.3" />
            </g>
          ))}
        </g>
      );
    case "network":
      return (
        <g>
          <rect x="58" y="128" width="284" height="64" rx="9" {...body} />
          {Array.from({ length: 12 }).map((_, i) => (
            <rect
              key={`a${i}`}
              x={76 + i * 16}
              y={146}
              width="10"
              height="10"
              rx="2"
              fill={accent}
              fillOpacity={i < 8 ? 0.45 : 0.2}
            />
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <rect
              key={`b${i}`}
              x={76 + i * 16}
              y={164}
              width="10"
              height="10"
              rx="2"
              fill={accent}
              fillOpacity={i < 8 ? 0.3 : 0.18}
            />
          ))}
          <circle cx="300" cy="151" r="4" fill={accent} fillOpacity="0.7" />
          <g stroke={accent} strokeOpacity="0.5" strokeWidth="2" fill="none">
            <path d="M120 112 v-26 h44" />
            <path d="M280 112 v-26 h-44" />
            <path d="M164 86 l-8 -6 M164 86 l-8 6" />
            <path d="M236 86 l8 -6 M236 86 l8 6" />
          </g>
          <rect x="88" y="220" width="224" height="6" rx="3" fill={accent} fillOpacity="0.18" />
        </g>
      );
    case "storage":
      return (
        <g>
          <rect x="104" y="52" width="192" height="196" rx="9" {...body} />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect
                x="118"
                y={68 + i * 58}
                width="164"
                height="46"
                rx="4"
                fill={accent}
                fillOpacity="0.16"
                stroke={accent}
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <circle
                cx="146"
                cy={91 + i * 58}
                r="10"
                fill="none"
                stroke={accent}
                strokeOpacity="0.6"
                strokeWidth="2"
              />
              <circle cx="146" cy={91 + i * 58} r="2.5" fill={accent} fillOpacity="0.7" />
              <rect
                x="170"
                y={84 + i * 58}
                width="86"
                height="5"
                rx="2.5"
                {...light}
                opacity="0.55"
              />
              <rect
                x="170"
                y={95 + i * 58}
                width="58"
                height="4"
                rx="2"
                {...light}
                opacity="0.35"
              />
            </g>
          ))}
        </g>
      );
    case "monitor":
      return (
        <g>
          <rect x="68" y="48" width="264" height="158" rx="9" {...body} />
          <rect x="79" y="59" width="242" height="136" rx="4" {...glass} />
          <rect x="96" y="76" width="70" height="6" rx="3" {...light} opacity="0.75" />
          <rect x="96" y="90" width="120" height="4" rx="2" {...light} opacity="0.4" />
          <path
            d="M96 168 l34 -26 l26 16 l30 -34 l34 22 l34 -30"
            fill="none"
            stroke={accent}
            strokeOpacity="0.75"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="188" y="206" width="24" height="30" fill={accent} fillOpacity="0.3" />
          <path d="M146 246 h108" stroke={accent} strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "accessory":
      return (
        <g>
          <rect x="52" y="146" width="216" height="88" rx="9" {...body} />
          {Array.from({ length: 4 }).map((_, row) =>
            Array.from({ length: 10 }).map((__, col) => (
              <rect
                key={`${row}-${col}`}
                x={66 + col * 19}
                y={158 + row * 18}
                width="13"
                height="12"
                rx="2"
                fill={accent}
                fillOpacity={row === 3 && col > 3 && col < 8 ? 0.14 : 0.28}
              />
            )),
          )}
          <path
            d="M318 152 c22 0 34 18 34 42 c0 26 -14 48 -34 48 c-20 0 -34 -22 -34 -48 c0 -24 12 -42 34 -42 Z"
            {...body}
          />
          <path d="M318 158 v26" stroke={accent} strokeOpacity="0.7" strokeWidth="3" />
          <circle cx="318" cy="172" r="5" fill={accent} fillOpacity="0.45" />
          <path d="M86 258 h160" stroke={accent} strokeOpacity="0.2" strokeWidth="3" />
        </g>
      );
    case "component":
    default:
      return (
        <g>
          <rect x="88" y="64" width="224" height="172" rx="7" {...body} />
          <g stroke={accent} strokeOpacity="0.4" strokeWidth="1.5" fill="none">
            <path d="M108 96 h44 v20 h28" />
            <path d="M108 140 h30 v26 h26" />
            <path d="M292 96 h-40 v22 h-24" />
            <path d="M292 158 h-34 v30 h-26" />
            <path d="M120 214 v-24 h32" />
          </g>
          <rect
            x="164"
            y="112"
            width="96"
            height="76"
            rx="4"
            fill={accent}
            fillOpacity="0.3"
            stroke={accent}
            strokeOpacity="0.8"
            strokeWidth="2"
          />
          <rect x="176" y="124" width="72" height="8" rx="2" {...light} opacity="0.5" />
          <rect x="176" y="140" width="52" height="8" rx="2" {...light} opacity="0.35" />
          <g stroke={accent} strokeOpacity="0.6" strokeWidth="2">
            {Array.from({ length: 6 }).map((_, i) => (
              <g key={i}>
                <path d={`M${172 + i * 15} 112 v-8`} />
                <path d={`M${172 + i * 15} 188 v8`} />
              </g>
            ))}
          </g>
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={112 + i * 16}
              cy={196}
              r="4"
              fill={accent}
              fillOpacity="0.4"
            />
          ))}
        </g>
      );
  }
}

export const DEVICE_KINDS: DeviceKind[] = [
  "laptop",
  "desktop",
  "server",
  "network",
  "storage",
  "monitor",
  "accessory",
  "component",
];

export function asDeviceKind(value: string | null | undefined): DeviceKind {
  return DEVICE_KINDS.includes(value as DeviceKind) ? (value as DeviceKind) : "component";
}
