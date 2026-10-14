import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Terminal, Cpu, Shield, Zap, Sparkles, Compass, Radio, Shuffle, ArrowDown } from 'lucide-react';
import { GameId } from '../hub/types';
import { useHubStore } from '../hub/store';
import { getAllGames, getGameById } from '../hub/registry';
import { GameGrid } from '../components/GameGrid';
import { LastPlayedCard } from '../components/LastPlayedCard';
import { soundFx } from '../hub/soundFx';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const allGames = getAllGames();
  const lastPlayed = useHubStore((s) => s.lastPlayed);
  const markLastPlayed = useHubStore((s) => s.markLastPlayed);

  // Active specimen inspected on the hero console
  const [activeSpecimenId, setActiveSpecimenId] = useState<GameId>(
    (lastPlayed?.gameId as GameId) || 'aetherwake'
  );
  const activeGame = getGameById(activeSpecimenId) || allGames[0];

  // Procedural Canvas Hologram Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    document.title = 'Diorama Arcade — Curated Specimen Collection';
  }, []);

  // Canvas interactive wireframe animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;

    const render = () => {
      angle += 0.015;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);

      // Draw faint background radar polar circles
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 60, 0, Math.PI * 2);
      ctx.arc(cx, cy, 110, 0, Math.PI * 2);
      ctx.stroke();

      // Crosshairs
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(cx - 120, cy);
      ctx.lineTo(cx + 120, cy);
      ctx.moveTo(cx, cy - 120);
      ctx.lineTo(cx, cy + 120);
      ctx.stroke();

      // Thematic wireframe geometry based on active diorama
      if (activeSpecimenId === 'aetherwake') {
        // Rotating Airship Silhouette
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 12;

        // Airship Ellipse Hull
        ctx.beginPath();
        ctx.ellipse(0, 0, 70, 26, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Keel & Wings
        ctx.strokeStyle = '#eab308';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-50, -35);
        ctx.lineTo(50, -35);
        ctx.moveTo(-50, 35);
        ctx.lineTo(50, 35);
        ctx.stroke();

        // Cannons
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(-25, -28, 6, 4);
        ctx.fillRect(15, -28, 6, 4);
        ctx.fillRect(-25, 24, 6, 4);
        ctx.fillRect(15, 24, 6, 4);
        ctx.restore();
      } else if (activeSpecimenId === 'hexfall') {
        // Rotating Isometric Hexagon Arena
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle * 0.8);
        ctx.strokeStyle = '#ff462b';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#ff462b';
        ctx.shadowBlur = 14;

        // Outer Hexagon
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * 65;
          const py = Math.sin(a) * 65;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // Inner Hexagon
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * 35;
          const py = Math.sin(a) * 35;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // Sumo Core
        ctx.fillStyle = '#ff462b';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (activeSpecimenId === 'phantom-protocol') {
        // Rotating Infiltration Vault Radar
        ctx.save();
        ctx.translate(cx, cy);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 12;

        // Vault Chamber Boundary
        ctx.strokeRect(-55, -55, 110, 110);

        // Sweeping Guard Light Cones
        ctx.rotate(angle * 1.2);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.15)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 80, -Math.PI / 6, Math.PI / 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Infiltrator Ghost
        ctx.fillStyle = '#10b981';
        ctx.shadowColor = '#10b981';
        ctx.beginPath();
        ctx.arc(Math.cos(-angle) * 35, Math.sin(-angle) * 35, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Scrapline Magnetic Tether Core
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 12;

        // Crusher Bay
        ctx.strokeRect(-45, -45, 90, 90);

        // Magnetic Tether Spiral
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + angle;
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
        }
        ctx.stroke();

        // Central Magnet Node
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [activeSpecimenId]);

  const handleLaunchSpecimen = (id: GameId) => {
    soundFx.playEngageChime();
    markLastPlayed(id);
    navigate(`/play/${id}`);
  };

  const handleRandomLaunch = () => {
    const randomGame = allGames[Math.floor(Math.random() * allGames.length)];
    soundFx.playEngageChime();
    markLastPlayed(randomGame.id);
    navigate(`/play/${randomGame.id}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      {/* 1. Tactical Specimen Console Hero */}
      <section className="mb-14" aria-label="Specimen Calibration Console">
        <div className="chassis-panel relative overflow-hidden p-6 sm:p-8 lg:p-10 border border-[#232b38] bg-[#0b0e14]">
          {/* Subtle Ambient Industrial Grid Watermark */}
          <div className="absolute right-0 top-0 pointer-events-none opacity-5 font-mono text-[90px] font-black leading-none select-none">
            DA-2026
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Live Interactive Hologram Inspection Deck */}
            <div className="lg:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-[360px] aspect-square rounded-[8px] border border-[#232b38] bg-[#07090d] shadow-[inset_0_0_24px_rgba(0,0,0,0.8)] flex items-center justify-center overflow-hidden">
                {/* Live Canvas */}
                <canvas
                  ref={canvasRef}
                  width={340}
                  height={340}
                  className="w-full h-full object-contain cursor-crosshair"
                />

                {/* Stamped Corner Coordinates */}
                <div className="absolute top-2.5 left-3 font-mono text-[9px] font-bold tracking-widest text-[#64748b]">
                  GIMBAL: 45.2° // ORBIT
                </div>
                <div
                  className="absolute top-2.5 right-3 font-mono text-[9px] font-bold tracking-widest"
                  style={{ color: activeGame.accentColor }}
                >
                  LIVE TELEMETRY
                </div>
                <div className="absolute bottom-2.5 left-3 font-mono text-[9px] font-bold text-[#64748b]">
                  REF: {activeGame.id.toUpperCase()}
                </div>
                <div className="absolute bottom-2.5 right-3 font-mono text-[9px] text-[#22c55e] flex items-center gap-1">
                  <span className="status-led" />
                  <span>SYNCHRONIZED</span>
                </div>
              </div>

              {/* Physical Specimen Selector Tabs */}
              <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full max-w-[360px]">
                {allGames.map((g, idx) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick(700 + idx * 120);
                      setActiveSpecimenId(g.id);
                    }}
                    className={`rounded-[4px] border py-1.5 px-2 font-mono text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      activeSpecimenId === g.id
                        ? 'border-[#ff9f1c] bg-[#ff9f1c]/15 text-[#ff9f1c] shadow-[0_2px_0_#b36b00]'
                        : 'border-[#232b38] bg-[#12161f] text-[#64748b] hover:border-[#3a475c] hover:text-[#94a3b8]'
                    }`}
                  >
                    DA-0{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column: Curator's Dossier & Technical Briefing */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="rounded-[4px] border border-[#ff9f1c]/40 bg-[#ff9f1c]/10 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c]">
                    SECTION 01 // EXHIBITION CATALOG
                  </span>
                  <span className="font-mono text-[10px] text-[#64748b]">|</span>
                  <span className="font-mono text-[10px] text-[#94a3b8]">
                    DESKTOP MICRO-KINETIC SUITE
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#f1f5f9] leading-[1.08] mb-4">
                  Four tiny worlds. <br />
                  <span className="text-[#ff9f1c]">Four dangerous games.</span>
                </h1>

                <p className="font-sans text-sm sm:text-base text-[#94a3b8] leading-relaxed max-w-xl mb-6">
                  Diorama Arcade is an offline, zero-telemetry museum of miniature browser worlds. 
                  Every specimen runs on dedicated WebGL simulation physics: heavy airship broadsides, 
                  collapsing hex arenas, micro-stealth vaults, and magnetic salvage tugs.
                </p>

                {/* Stamped Architecture Chips */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-8 max-w-lg">
                  <div className="telemetry-deck">
                    <div className="font-mono text-[9px] text-[#64748b] uppercase tracking-wider">Storage</div>
                    <div className="font-mono text-[11px] font-bold text-[#f1f5f9]">100% Local Only</div>
                  </div>
                  <div className="telemetry-deck">
                    <div className="font-mono text-[9px] text-[#64748b] uppercase tracking-wider">Tick Rate</div>
                    <div className="font-mono text-[11px] font-bold text-[#f1f5f9]">60 FPS Physics</div>
                  </div>
                  <div className="telemetry-deck">
                    <div className="font-mono text-[9px] text-[#64748b] uppercase tracking-wider">Audio Core</div>
                    <div className="font-mono text-[11px] font-bold text-[#f1f5f9]">Web Audio API</div>
                  </div>
                </div>
              </div>

              {/* Authoritative Action Deck */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleLaunchSpecimen(activeGame.id)}
                  className="tactile-btn tactile-btn-primary py-3.5 px-6 font-mono text-xs tracking-wider font-bold"
                  style={{
                    backgroundColor: activeGame.accentColor,
                    borderColor: activeGame.accentColor,
                    color: '#08090c',
                  }}
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>ENGAGE {activeGame.title.toUpperCase()}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRandomLaunch}
                  className="tactile-btn py-3.5 px-4 font-mono text-xs tracking-wider"
                  title="Launch a random diorama"
                >
                  <Shuffle className="h-4 w-4 text-[#ff9f1c]" />
                  <span>RANDOM ARENA</span>
                </button>

                <a
                  href="#specimen-gallery"
                  onClick={() => soundFx.playClick(600)}
                  className="tactile-btn py-3.5 px-4 font-mono text-xs tracking-wider text-[#94a3b8]"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>SPECIMENS</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Hot-Resume Specimen Cassette (Rendered conditionally) */}
      {lastPlayed && <LastPlayedCard lastPlayed={lastPlayed} />}

      {/* 3. The 4 Arcade Cartridge Bays */}
      <section id="specimen-gallery" className="mb-16" aria-label="Game Collection Bays">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#232b38] pb-4">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-1">
              SPECIMEN RACK // INDEX 01-04
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f1f5f9]">
              The Miniature Cabinets
            </h2>
          </div>
          <div className="font-mono text-xs text-[#94a3b8] flex items-center gap-2">
            <span className="status-led" />
            <span>ALL FOUR CABINETS CALIBRATED</span>
          </div>
        </div>

        {/* 2x2 Industrial Grid */}
        <GameGrid games={allGames} onPrefetchGame={(id) => getGameById(id)?.load()} />
      </section>

      {/* 4. Physical Engineering Doctrine */}
      <section className="mb-12" aria-label="Engineering Doctrine">
        <div className="chassis-panel p-6 sm:p-8 border border-[#232b38] bg-[#0c1016]">
          <div className="mb-6">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c]">
              CURATORIAL NOTES // SYSTEM ARCHITECTURE
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f1f5f9] mt-1">
              Physical Kinetic Engineering
            </h3>
            <p className="font-sans text-xs sm:text-sm text-[#94a3b8] max-w-2xl mt-1">
              Every diorama is an isolated specimen with bespoke physics simulation, tactile controls, and uncompromised local execution.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="telemetry-deck border border-[#232b38] bg-[#080a0f] p-4">
              <div className="font-mono text-[10px] font-bold text-[#22d3ee] mb-1">
                01 // AIRSHIP TURNING
              </div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Committed momentum and broadside projectile arcs over fragmented sky islands.
              </p>
            </div>

            <div className="telemetry-deck border border-[#232b38] bg-[#080a0f] p-4">
              <div className="font-mono text-[10px] font-bold text-[#ff462b] mb-1">
                02 // HEX COLLAPSE
              </div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                331 procedural hexagonal tiles with cracking fault-lines, kinetic shield parrying, and EMP tremors.
              </p>
            </div>

            <div className="telemetry-deck border border-[#232b38] bg-[#080a0f] p-4">
              <div className="font-mono text-[10px] font-bold text-[#a855f7] mb-1">
                03 // MICRO-STEALTH
              </div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Isometric vision cones, tile acoustic footprints, coin distraction physics, and power cuts.
              </p>
            </div>

            <div className="telemetry-deck border border-[#232b38] bg-[#080a0f] p-4">
              <div className="font-mono text-[10px] font-bold text-[#f59e0b] mb-1">
                04 // MAGNET TETHER
              </div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Physical spring tension cables, competitive cargo extraction, and scrapyard crusher hazards.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
