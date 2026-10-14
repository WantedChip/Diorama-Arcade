import React from 'react';

export interface CompassProps {
  headingDeg: number;
  enemyBearingDeg: number;
  enemyDistance: number;
  enemyRelativeAltitude?: number;
  hasLineOfSight?: boolean;
  inCloud?: boolean;
  enemyInPortArc?: boolean;
  enemyInStarboardArc?: boolean;
  enemyInHarpoonArc?: boolean;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const sweep = (endAngle - startAngle + 360) % 360;
  const largeArcFlag = sweep > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

function getCardinalDirection(deg: number): string {
  const d = ((deg % 360) + 360) % 360;
  if (d >= 337.5 || d < 22.5) return 'N';
  if (d >= 22.5 && d < 67.5) return 'NE';
  if (d >= 67.5 && d < 112.5) return 'E';
  if (d >= 112.5 && d < 157.5) return 'SE';
  if (d >= 157.5 && d < 202.5) return 'S';
  if (d >= 202.5 && d < 247.5) return 'SW';
  if (d >= 247.5 && d < 292.5) return 'W';
  return 'NW';
}

function getRelativeAspect(bearingDeg: number): { label: string; side: 'ahead' | 'starboard' | 'port' | 'astern' } {
  const b = ((bearingDeg % 360) + 360) % 360;
  if (b >= 355 || b <= 5) return { label: 'AHEAD', side: 'ahead' };
  if (b > 5 && b < 175) return { label: `${Math.round(b)}° STBD`, side: 'starboard' };
  if (b >= 175 && b <= 185) return { label: 'ASTERN', side: 'astern' };
  return { label: `${Math.round(360 - b)}° PORT`, side: 'port' };
}

export const Compass: React.FC<CompassProps> = ({
  headingDeg,
  enemyBearingDeg,
  enemyDistance,
  enemyRelativeAltitude = 0,
  hasLineOfSight = true,
  inCloud = false,
  enemyInPortArc = false,
  enemyInStarboardArc = false,
  enemyInHarpoonArc = false,
}) => {
  // Normalize angles to [0, 360)
  const normHeading = ((Math.round(headingDeg) % 360) + 360) % 360;
  const relativeBearing = ((Math.round(enemyBearingDeg) % 360) + 360) % 360;

  const cardinal = getCardinalDirection(normHeading);
  const aspect = getRelativeAspect(relativeBearing);

  // Compact dial geometry
  const size = 64;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 27;
  const arcR = 23;

  // Arc path definitions
  const stbdArcPath = describeArc(cx, cy, arcR, 25, 155);
  const portArcPath = describeArc(cx, cy, arcR, 205, 335);
  const bowArcPath = describeArc(cx, cy, arcR, 342, 18);

  // Positions on dial
  const enemyPos = polarToCartesian(cx, cy, arcR, relativeBearing);
  const northAngle = ((-normHeading % 360) + 360) % 360;
  const northPos = polarToCartesian(cx, cy, outerR - 2.5, northAngle);

  // Target status color & label
  let targetColor = '#ef4444';
  let targetStatusText = 'TRACKING';
  if (inCloud) {
    targetColor = '#38bdf8';
    targetStatusText = 'IN CLOUD';
  } else if (!hasLineOfSight) {
    targetColor = '#f59e0b';
    targetStatusText = 'OBSCURED';
  }

  return (
    <div
      id="tactical-compass"
      className="relative flex flex-col items-center select-none bg-slate-950/85 backdrop-blur-md border border-slate-700/70 rounded-xl shadow-xl px-2 py-1.5 w-40"
    >
      {/* 1. Header: Compact Ship Heading */}
      <div className="w-full flex items-center justify-between font-mono text-[10px] pb-1 border-b border-slate-800/80">
        <span className="text-slate-400 flex items-center gap-1 text-[9px] font-medium tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_4px_#f59e0b]" />
          HDG
        </span>
        <div className="flex items-center gap-1 font-bold">
          <span className="text-amber-300">{normHeading.toString().padStart(3, '0')}°</span>
          <span className="text-[9px] text-slate-200 bg-slate-800 px-1 rounded border border-slate-700">
            {cardinal}
          </span>
        </div>
      </div>

      {/* 2. Sleek Compact 360° Compass Dial */}
      <div className="relative w-16 h-16 my-1 flex items-center justify-center">
        <svg width={size} height={size} className="overflow-visible">
          <defs>
            <radialGradient id="mini-radar-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1e293b" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
            </radialGradient>
          </defs>

          {/* Dial Background */}
          <circle cx={cx} cy={cy} r={outerR} fill="url(#mini-radar-bg)" stroke="#334155" strokeWidth="1" />

          {/* Weapon Firing Arcs on Perimeter */}
          {/* Starboard Broadside */}
          <path
            d={stbdArcPath}
            fill="none"
            stroke={enemyInStarboardArc ? '#f59e0b' : '#475569'}
            strokeWidth={enemyInStarboardArc ? '2.5' : '1.5'}
            strokeLinecap="round"
          />
          {/* Port Broadside */}
          <path
            d={portArcPath}
            fill="none"
            stroke={enemyInPortArc ? '#f59e0b' : '#475569'}
            strokeWidth={enemyInPortArc ? '2.5' : '1.5'}
            strokeLinecap="round"
          />
          {/* Harpoon Arc */}
          <path
            d={bowArcPath}
            fill="none"
            stroke={enemyInHarpoonArc ? '#38bdf8' : '#334155'}
            strokeWidth={enemyInHarpoonArc ? '2' : '1'}
            strokeLinecap="round"
          />

          {/* Cardinal Ticks */}
          {[0, 90, 180, 270].map((deg) => {
            const p1 = polarToCartesian(cx, cy, outerR, deg);
            const p2 = polarToCartesian(cx, cy, outerR - 3, deg);
            return <line key={deg} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#64748b" strokeWidth="1" />;
          })}

          {/* True North Indicator */}
          <g transform={`translate(${northPos.x}, ${northPos.y})`}>
            <circle r="3" fill="#f59e0b" />
            <text textAnchor="middle" dominantBaseline="central" fontSize="4.5" fontWeight="bold" fill="#0f172a" fontFamily="monospace">
              N
            </text>
          </g>

          {/* Center Ship Wedge (Ahead / 0°) */}
          <g transform={`translate(${cx}, ${cy})`}>
            <polygon points="0,-7 3.5,5 0,3 -3.5,5" fill="#f1f5f9" stroke="#0f172a" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="1.5" fill="#38bdf8" />
          </g>

          {/* Bearing Guide Line */}
          <line
            x1={cx}
            y1={cy}
            x2={enemyPos.x}
            y2={enemyPos.y}
            stroke={targetColor}
            strokeWidth="0.8"
            strokeDasharray="2,2"
            strokeOpacity="0.7"
          />

          {/* Relative Enemy Blip */}
          <g transform={`translate(${enemyPos.x}, ${enemyPos.y}) rotate(${relativeBearing})`}>
            <circle r="4.5" fill="none" stroke={targetColor} strokeWidth="0.8" strokeOpacity="0.8" className="animate-ping" />
            <polygon points="0,-4 3.5,3.5 0,1.5 -3.5,3.5" fill={targetColor} stroke="#0f172a" strokeWidth="0.6" />
          </g>
        </svg>
      </div>

      {/* 3. Compact Target Direction Telemetry */}
      <div className="w-full bg-slate-900/80 rounded-lg p-1 border border-slate-800 font-mono text-[9px] space-y-0.5">
        <div className="flex items-center justify-between font-bold">
          <span className="text-slate-400 text-[8px]">ENEMY:</span>
          <span
            className={`flex items-center gap-0.5 ${
              aspect.side === 'ahead'
                ? 'text-emerald-400'
                : aspect.side === 'starboard' || aspect.side === 'port'
                ? 'text-amber-300'
                : 'text-rose-400'
            }`}
          >
            <span>{aspect.label}</span>
            <span
              className="inline-block transition-transform duration-100 text-[7px]"
              style={{ transform: `rotate(${relativeBearing}deg)` }}
            >
              ▲
            </span>
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-300 text-[8px]">
          <span>{Math.round(enemyDistance)}m</span>
          <span
            className="px-1 rounded font-bold"
            style={{
              backgroundColor: `${targetColor}20`,
              color: targetColor,
              border: `1px solid ${targetColor}40`,
            }}
          >
            {targetStatusText}
          </span>
        </div>
      </div>
    </div>
  );
};
