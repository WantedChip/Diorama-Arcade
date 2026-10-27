// ============================================================================
// src/components/SpecimenSchematic.tsx
// Live procedural 2D hardware schematics for DA-01 through DA-04
// ============================================================================

import React, { useEffect, useRef } from 'react';
import type { GameId } from '../hub/types';

interface SpecimenSchematicProps {
  gameId: GameId;
  specimenCode: string; // e.g., "DA-01"
  isHovered?: boolean;
  reducedMotion?: boolean;
}

export const SpecimenSchematic: React.FC<SpecimenSchematicProps> = ({
  gameId,
  specimenCode,
  isHovered = false,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.5,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId = 0;
    let startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const renderFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const t = reducedMotion ? 1.4 : (now - startTime) * 0.001;
      const speedMult = isHovered ? 1.65 : 1.0;

      // Clear recessed oscilloscope backdrop
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#060709';
      ctx.fillRect(0, 0, w, h);

      // Subtle engineering grid
      ctx.strokeStyle = 'rgba(42, 52, 70, 0.28)';
      ctx.lineWidth = 1;
      const gridStep = 24;
      ctx.beginPath();
      for (let x = gridStep; x < w; x += gridStep) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = gridStep; y < h; y += gridStep) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Route to game-specific vector simulation
      switch (gameId) {
        case 'aetherwake':
          drawAetherwake(ctx, w, h, t * speedMult, pointerRef.current, isHovered);
          break;
        case 'hexfall':
          drawHexfall(ctx, w, h, t * speedMult, pointerRef.current, isHovered);
          break;
        case 'phantom-protocol':
          drawPhantomProtocol(ctx, w, h, t * speedMult, pointerRef.current, isHovered);
          break;
        case 'scrapline':
          drawScrapline(ctx, w, h, t * speedMult, pointerRef.current, isHovered);
          break;
      }

      // Hardware HUD Overlay Text
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillStyle = isHovered ? '#ff9f1c' : '#64748b';
      ctx.fillText(`SPECIMEN // ${specimenCode}`, 12, 18);

      const statusText = reducedMotion
        ? 'SIM: STATIC SNAPSHOT'
        : isHovered
          ? 'TELEMETRY: ENGAGED [60HZ]'
          : 'TELEMETRY: STANDBY';
      const textWidth = ctx.measureText(statusText).width;
      ctx.fillText(statusText, w - textWidth - 12, 18);

      if (!reducedMotion) {
        animationFrameId = window.requestAnimationFrame(renderFrame);
      }
    };

    animationFrameId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [gameId, specimenCode, isHovered, reducedMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: (e.clientX - rect.left) / Math.max(1, rect.width),
      y: (e.clientY - rect.top) / Math.max(1, rect.height),
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  return (
    <div className="recessed-viewport" style={{ height: '190px', width: '100%' }}>
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ width: '100%', height: '100%', display: 'block', cursor: 'crosshair' }}
        aria-label={`Interactive tactical schematic for ${specimenCode}`}
      />
    </div>
  );
};

// ----------------------------------------------------------------------------
// DA-01: AETHERWAKE — Gerstner Wave Contours & Broadside Harpoon Telemetry
// ----------------------------------------------------------------------------
function drawAetherwake(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  pointer: { x: number; y: number; active: boolean },
  isHovered: boolean
) {
  // 1. Volumetric Gerstner wave contour lines
  for (let layer = 0; layer < 4; layer++) {
    ctx.beginPath();
    ctx.strokeStyle =
      layer === 0
        ? 'rgba(255, 159, 28, 0.35)'
        : `rgba(148, 163, 184, ${0.12 + layer * 0.05})`;
    ctx.lineWidth = layer === 0 ? 1.5 : 1;
    const baseY = h * 0.35 + layer * 26;
    for (let x = 0; x <= w; x += 8) {
      const y =
        baseY +
        Math.sin(x * 0.025 + t * 1.4 + layer) * 8 +
        Math.cos(x * 0.012 - t * 0.9) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 2. Two orbiting cladcraft airship vectors
  const cx = w * 0.5;
  const cy = h * 0.54;
  const ship1X = cx + Math.cos(t * 0.8) * (w * 0.24);
  const ship1Y = cy + Math.sin(t * 1.6) * (h * 0.16);
  const ship2X = pointer.active ? pointer.x * w : cx - Math.cos(t * 0.8) * (w * 0.24);
  const ship2Y = pointer.active ? pointer.y * h : cy - Math.sin(t * 1.6) * (h * 0.16);

  // Broadside firing fan arc from Ship 1
  const angleToTarget = Math.atan2(ship2Y - ship1Y, ship2X - ship1X);
  ctx.fillStyle = isHovered ? 'rgba(255, 159, 28, 0.16)' : 'rgba(255, 159, 28, 0.08)';
  ctx.beginPath();
  ctx.moveTo(ship1X, ship1Y);
  ctx.arc(ship1X, ship1Y, 78, angleToTarget - 0.35, angleToTarget + 0.35);
  ctx.closePath();
  ctx.fill();

  // Harpoon tether line
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = '#ff9f1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship1X, ship1Y);
  ctx.lineTo(ship2X, ship2Y);
  ctx.stroke();
  ctx.restore();

  // Draw Airship Chevrons
  drawAirshipNode(ctx, ship1X, ship1Y, angleToTarget + Math.PI * 0.5, '#ff9f1c');
  drawAirshipNode(ctx, ship2X, ship2Y, angleToTarget - Math.PI * 0.5, '#f3f4f6');
}

function drawAirshipNode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  heading: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.strokeStyle = color;
  ctx.fillStyle = '#060709';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-9, -6);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ----------------------------------------------------------------------------
// DA-02: HEXFALL — Fracturing Thermal Hex Grid & Kinetic Shockwave
// ----------------------------------------------------------------------------
function drawHexfall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  pointer: { x: number; y: number; active: boolean },
  isHovered: boolean
) {
  const cx = w * 0.5;
  const cy = h * 0.55;
  const hexRadius = 15;
  const sqrt3 = Math.sqrt(3);

  const focusX = pointer.active ? pointer.x * w : cx + Math.cos(t * 1.5) * 35;
  const focusY = pointer.active ? pointer.y * h : cy + Math.sin(t * 1.2) * 22;

  // Axial coordinates q, r for a 3-ring miniature arena
  const radius = 3;
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) {
      const hx = cx + hexRadius * sqrt3 * (q + r / 2);
      const hy = cy + hexRadius * 1.5 * r;

      const dist = Math.hypot(hx - focusX, hy - focusY);
      const wave = Math.sin(dist * 0.08 - t * 3.2);

      // Simulate thermal breakdown & falling tiles
      let scale = 0.88;
      let stroke = '#2a3446';
      let fill = 'rgba(20, 25, 35, 0.85)';

      if (dist < 38 || wave > 0.72) {
        stroke = '#ef4444';
        fill = 'rgba(239, 68, 68, 0.28)';
        scale = 0.62 + 0.15 * Math.sin(t * 8 + q * r);
      } else if (dist < 68 || wave > 0.35) {
        stroke = '#ff9f1c';
        fill = 'rgba(255, 159, 28, 0.16)';
      }

      drawHexTile(ctx, hx, hy, hexRadius * scale, fill, stroke);
    }
  }

  // Kinetic EMP Shockwave Ring
  const shockRadius = ((t * 48) % 95) + 8;
  ctx.strokeStyle = `rgba(255, 159, 28, ${Math.max(0, 1 - shockRadius / 100)})`;
  ctx.lineWidth = isHovered ? 2 : 1.2;
  ctx.beginPath();
  ctx.arc(focusX, focusY, shockRadius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawHexTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke: string
) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    const px = x + r * Math.cos(angle);
    const py = y + r * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

// ----------------------------------------------------------------------------
// DA-03: PHANTOM PROTOCOL — Occluded Raycast Vision Cone & Acoustic Sonar
// ----------------------------------------------------------------------------
function drawPhantomProtocol(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  pointer: { x: number; y: number; active: boolean },
  isHovered: boolean
) {
  const guardX = w * 0.32;
  const guardY = h * 0.56;
  const sweepAngle = Math.sin(t * 1.1) * 0.75;

  // Concrete occlusion pillar blocks
  const pillars = [
    { x: w * 0.52, y: h * 0.36, size: 22 },
    { x: w * 0.58, y: h * 0.68, size: 24 },
  ];

  // Raycasted vision fan (40 rays tested against pillar bounds)
  const rayCount = 42;
  const spread = 0.7;
  const maxDist = w * 0.48;

  ctx.fillStyle = isHovered
    ? 'rgba(239, 68, 68, 0.22)'
    : 'rgba(255, 159, 28, 0.16)';
  ctx.strokeStyle = isHovered ? '#ef4444' : '#ff9f1c';
  ctx.lineWidth = 1.2;

  ctx.beginPath();
  ctx.moveTo(guardX, guardY);
  for (let i = 0; i <= rayCount; i++) {
    const a = sweepAngle - spread * 0.5 + (spread * i) / rayCount;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    let hitDist = maxDist;

    // Simple ray marching check against pillar squares
    for (let d = 12; d < maxDist; d += 4) {
      const rx = guardX + dx * d;
      const ry = guardY + dy * d;
      const blocked = pillars.some(
        (p) =>
          rx >= p.x - p.size * 0.5 &&
          rx <= p.x + p.size * 0.5 &&
          ry >= p.y - p.size * 0.5 &&
          ry <= p.y + p.size * 0.5
      );
      if (blocked) {
        hitDist = d;
        break;
      }
    }
    ctx.lineTo(guardX + dx * hitDist, guardY + dy * hitDist);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Render occlusion pillars
  for (const p of pillars) {
    ctx.fillStyle = '#141923';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    ctx.strokeRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
  }

  // Guard unit node
  ctx.fillStyle = '#ff9f1c';
  ctx.beginPath();
  ctx.arc(guardX, guardY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Thrown coin / footstep acoustic sonar rings
  const coinX = pointer.active ? pointer.x * w : w * 0.76;
  const coinY = pointer.active ? pointer.y * h : h * 0.48;
  for (let ring = 0; ring < 3; ring++) {
    const r = ((t * 36 + ring * 18) % 54) + 4;
    const alpha = Math.max(0, 1 - r / 58);
    ctx.strokeStyle = `rgba(16, 185, 129, ${alpha * 0.75})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(coinX, coinY, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ----------------------------------------------------------------------------
// DA-04: SCRAPLINE — Rotating Shredder Drum & High-Flux Electric Tether
// ----------------------------------------------------------------------------
function drawScrapline(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  pointer: { x: number; y: number; active: boolean },
  isHovered: boolean
) {
  // 1. Industrial furnace shredder drum on left
  const drumX = 36;
  const drumY = h * 0.55;
  const drumRadius = 26;

  ctx.save();
  ctx.translate(drumX, drumY);
  ctx.rotate(t * 2.2);
  ctx.strokeStyle = '#ef4444';
  ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const teeth = 12;
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? drumRadius : drumRadius - 7;
    const a = (i * Math.PI) / teeth;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 2. Heavy demolition skiff & tethered scrap payload
  const skiffX = pointer.active ? pointer.x * w : w * 0.48 + Math.cos(t * 1.7) * 32;
  const skiffY = pointer.active ? pointer.y * h : h * 0.45 + Math.sin(t * 1.3) * 24;
  const scrapX = w * 0.76 + Math.sin(t * 2.3) * 18;
  const scrapY = h * 0.62 + Math.cos(t * 1.9) * 18;

  // High-flux electric arc ribbon tether (dual jittering strands)
  for (let strand = 0; strand < 2; strand++) {
    ctx.strokeStyle = strand === 0 ? '#ff9f1c' : '#38bdf8';
    ctx.lineWidth = strand === 0 ? 1.8 : 1.1;
    ctx.beginPath();
    ctx.moveTo(skiffX, skiffY);
    const segments = 10;
    for (let s = 1; s < segments; s++) {
      const frac = s / segments;
      const bx = skiffX + (scrapX - skiffX) * frac;
      const by = skiffY + (scrapY - skiffY) * frac;
      const jitter =
        Math.sin(t * 24 + s * 3.7 + strand * 2) * (isHovered ? 9 : 5);
      ctx.lineTo(bx + jitter * 0.4, by + jitter);
    }
    ctx.lineTo(scrapX, scrapY);
    ctx.stroke();
  }

  // Draw Skiff Chassis
  ctx.fillStyle = '#ff9f1c';
  ctx.fillRect(skiffX - 7, skiffY - 5, 14, 10);

  // Draw Scrap Polygon
  ctx.fillStyle = '#1e2534';
  ctx.strokeStyle = '#f3f4f6';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(scrapX, scrapY, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

export default SpecimenSchematic;
