import React, { useEffect, useRef } from 'react';

interface HeroRadarCanvasProps {
  reducedMotion?: boolean;
}

export const HeroRadarCanvas: React.FC<HeroRadarCanvasProps> = ({ reducedMotion = false }) => {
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

    let animId = 0;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const render = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(cx, cy) - 16;
      const t = reducedMotion ? 1.0 : (now - startTime) * 0.001;

      ctx.clearRect(0, 0, w, h);

      // Deep cathode ray background
      ctx.fillStyle = '#060709';
      ctx.fillRect(0, 0, w, h);

      // Fine crosshair grid
      ctx.strokeStyle = 'rgba(42, 52, 70, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, 8);
      ctx.lineTo(cx, h - 8);
      ctx.moveTo(8, cy);
      ctx.lineTo(w - 8, cy);
      ctx.stroke();

      // Range rings
      const rings = [0.25, 0.5, 0.75, 1.0];
      rings.forEach((pct, idx) => {
        const r = maxR * pct;
        ctx.strokeStyle = idx === 3 ? 'rgba(255, 159, 28, 0.35)' : 'rgba(42, 52, 70, 0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();

        // Ring distance text
        ctx.font = '500 9px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(100, 116, 139, 0.6)';
        ctx.fillText(`${(pct * 400).toFixed(0)}M`, cx + r + 3, cy - 3);
      });

      // Cardinal ticks
      ctx.strokeStyle = 'rgba(255, 159, 28, 0.4)';
      for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 6) {
        const x1 = cx + Math.cos(angle) * (maxR - 5);
        const y1 = cy + Math.sin(angle) * (maxR - 5);
        const x2 = cx + Math.cos(angle) * maxR;
        const y2 = cy + Math.sin(angle) * maxR;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Sweeping radar scan line & phosphor sector
      const sweep = (t * 1.2) % (Math.PI * 2);
      if (!reducedMotion) {
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
        grad.addColorStop(0, 'rgba(255, 159, 28, 0.08)');
        grad.addColorStop(1, 'rgba(255, 159, 28, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, sweep - 0.45, sweep);
        ctx.closePath();
        ctx.fill();

        // Sweep vector line
        ctx.strokeStyle = '#ff9f1c';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(sweep) * maxR, cy + Math.sin(sweep) * maxR);
        ctx.stroke();
      }

      // Mouse interactive target reticle
      const targetX = pointerRef.current.active ? pointerRef.current.x * w : cx + Math.cos(t * 0.7) * (maxR * 0.45);
      const targetY = pointerRef.current.active ? pointerRef.current.y * h : cy + Math.sin(t * 0.7) * (maxR * 0.45);

      ctx.strokeStyle = pointerRef.current.active ? '#10b981' : '#ff9f1c';
      ctx.lineWidth = 1;
      const bSize = 10;
      ctx.strokeRect(targetX - bSize, targetY - bSize, bSize * 2, bSize * 2);
      ctx.beginPath();
      ctx.arc(targetX, targetY, 2, 0, Math.PI * 2);
      ctx.fillStyle = pointerRef.current.active ? '#10b981' : '#ff9f1c';
      ctx.fill();

      // Specimen target telemetry tag
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = pointerRef.current.active ? '#10b981' : '#ff9f1c';
      ctx.fillText(
        pointerRef.current.active ? 'LOCKED // CURSOR TELEMETRY' : 'SYS // RADAR SWEEP ACTIVE',
        targetX + 14,
        targetY + 3
      );

      // Specimen blips: DA-01 (Airship), DA-02 (Hex), DA-03 (Stealth), DA-04 (Tug)
      const blips = [
        { label: 'DA-01', x: cx + Math.cos(t * 0.4) * (maxR * 0.65), y: cy + Math.sin(t * 0.4) * (maxR * 0.65), color: '#ff9f1c' },
        { label: 'DA-02', x: cx + Math.cos(t * -0.5 + 1.6) * (maxR * 0.45), y: cy + Math.sin(t * -0.5 + 1.6) * (maxR * 0.45), color: '#ef4444' },
        { label: 'DA-03', x: cx + Math.cos(t * 0.3 + 3.2) * (maxR * 0.8), y: cy + Math.sin(t * 0.3 + 3.2) * (maxR * 0.8), color: '#06b6d4' },
        { label: 'DA-04', x: cx + Math.cos(t * -0.6 + 4.8) * (maxR * 0.3), y: cy + Math.sin(t * -0.6 + 4.8) * (maxR * 0.3), color: '#10b981' },
      ];

      blips.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.fillStyle = b.color;
        ctx.fillText(b.label, b.x + 6, b.y - 4);
      });

      // Stencil status HUD
      ctx.font = '600 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#64748b';
      ctx.fillText('DIORAMA VIRTUAL RADAR // ARRAY [DA-01..04]', 14, 18);
      ctx.fillText('RANGE: 400M // 360° AZIMUTH', 14, 30);

      const statusTag = reducedMotion ? 'SNAPSHOT' : '60 HZ SYNCHRONIZED';
      const sWidth = ctx.measureText(statusTag).width;
      ctx.fillText(statusTag, w - sWidth - 14, 18);

      if (!reducedMotion) {
        animId = window.requestAnimationFrame(render);
      }
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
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
    <div className="recessed-viewport relative w-full h-full min-h-[260px] md:min-h-[300px]">
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointer}
        onPointerLeave={handlePointerLeave}
        className="w-full h-full block cursor-crosshair"
        aria-label="Interactive tactical radar display"
      />
    </div>
  );
};

export default HeroRadarCanvas;
