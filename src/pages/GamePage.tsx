import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Play, ArrowLeft, Terminal, Shield, Cpu, RotateCcw, Crosshair } from 'lucide-react';
import { getGameById } from '../hub/registry';
import { useHubStore } from '../hub/store';
import { useAppShell } from '../components/AppShell';
import GameHost from '../components/GameHost';
import { soundFx } from '../hub/soundFx';

export const GamePage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { setGameActive } = useAppShell();

  const game = gameId ? getGameById(gameId) : undefined;
  const [isRunning, setIsRunning] = useState(false);

  const gameResults = useHubStore((state) => state.gameResults);
  const markLastPlayed = useHubStore((state) => state.markLastPlayed);
  const lastResult = game ? gameResults[game.id] : undefined;

  // Set dynamic document title
  useEffect(() => {
    if (game) {
      document.title = `${game.title} — Diorama Arcade Specimen`;
    } else {
      document.title = 'Specimen Not Found — Diorama Arcade';
    }
  }, [game]);

  // Cleanup active game mode when unmounting page
  useEffect(() => {
    return () => {
      setGameActive(false);
    };
  }, [setGameActive]);

  if (!game) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="chassis-panel p-8 border border-[#232b38] bg-[#0e1218]">
          <div className="font-mono text-xs text-[#ef4444] mb-2">[ERR 404 // CHASSIS NOT FOUND]</div>
          <h1 className="font-display text-2xl font-bold text-[#f1f5f9] mb-3">Specimen Missing</h1>
          <p className="font-sans text-sm text-[#94a3b8] mb-6">
            The requested exhibition ID <code className="text-[#ff9f1c]">"{gameId}"</code> is not mounted in the arcade registry.
          </p>
          <Link
            to="/library"
            onClick={() => soundFx.playClick()}
            className="tactile-btn tactile-btn-primary font-mono text-xs"
          >
            RETURN TO ARCHIVE
          </Link>
        </div>
      </div>
    );
  }

  const handleLaunch = () => {
    soundFx.playEngageChime();
    markLastPlayed(game.id);
    setIsRunning(true);
    setGameActive(true);
  };

  const handleExit = () => {
    soundFx.playRelayThump();
    setIsRunning(false);
    setGameActive(false);
  };

  if (isRunning) {
    return <GameHost game={game} onExit={handleExit} />;
  }

  return (
    <div
      className="mx-auto max-w-7xl px-4 py-8 sm:px-6"
      style={{ '--game-accent': game.accentColor } as React.CSSProperties}
    >
      {/* Top Navigation Latch */}
      <div className="mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            soundFx.playClick(600);
            navigate(-1);
          }}
          className="tactile-btn font-mono text-xs py-1.5 px-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>BACK TO GALLERY</span>
        </button>

        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="status-led" />
          <span className="text-[#94a3b8]">EXHIBIT:</span>
          <span className="font-bold text-[#f1f5f9] uppercase">{game.status}</span>
        </div>
      </div>

      {/* Main Specimen Dossier Frame */}
      <div className="chassis-panel overflow-hidden border border-[#232b38] bg-[#0e1218]">
        {/* Top Header Strip with Color Accent Line */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: game.accentColor }}
        />

        {/* Hero Dossier Banner */}
        <div className="border-b border-[#232b38] bg-[#0a0d12] p-6 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2 font-mono text-xs">
                <span className="font-bold text-[#ff9f1c]">SPECIMEN // {game.id.toUpperCase()}</span>
                <span className="text-[#475569]">•</span>
                <span className="text-[#94a3b8] uppercase tracking-wider">{game.subtitle}</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#f1f5f9] mb-2">
                {game.title}
              </h1>

              <p className="font-sans text-sm sm:text-base text-[#94a3b8] max-w-2xl">
                {game.tagline}
              </p>
            </div>

            {/* Launch Trigger Block */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0">
              <button
                type="button"
                onClick={handleLaunch}
                className="tactile-btn tactile-btn-primary py-3.5 px-8 font-mono text-sm tracking-wider font-bold shadow-xl"
                style={{
                  backgroundColor: game.accentColor,
                  borderColor: game.accentColor,
                  color: '#08090c',
                }}
              >
                <Play className="h-4 w-4 fill-current" />
                <span>ENGAGE SIMULATION</span>
              </button>

              {lastResult && (
                <div className="font-mono text-xs text-[#94a3b8] flex items-center gap-2">
                  <span>LAST SESSION:</span>
                  <span
                    className={`font-bold uppercase ${
                      lastResult.result === 'victory' ? 'text-[#22c55e]' : 'text-[#ef4444]'
                    }`}
                  >
                    {lastResult.result}
                  </span>
                  {lastResult.score !== undefined && (
                    <span className="text-[#f1f5f9]">({lastResult.score} PTS)</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Technical Briefing & Controls Matrix */}
        <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Mission Description & Telemetry Table */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-2">
                MISSION BRIEFING & DOCTRINE
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f1f5f9] mb-3">
                Operational Overview
              </h2>
              <p className="font-sans text-sm text-[#94a3b8] leading-relaxed mb-8">
                {game.description}
              </p>
            </div>

            {/* Technical Specifications Grid */}
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#64748b] mb-3">
                CHASSIS TELEMETRY MATRIX
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="telemetry-deck">
                  <div className="font-mono text-[9px] text-[#64748b]">SCALE</div>
                  <div className="font-mono text-xs font-bold text-[#f1f5f9] mt-0.5">1:48 Micro</div>
                </div>
                <div className="telemetry-deck">
                  <div className="font-mono text-[9px] text-[#64748b]">TICK ENGINE</div>
                  <div className="font-mono text-xs font-bold text-[#f1f5f9] mt-0.5">Custom Physics</div>
                </div>
                <div className="telemetry-deck">
                  <div className="font-mono text-[9px] text-[#64748b]">RENDER PIPELINE</div>
                  <div className="font-mono text-xs font-bold text-[#f1f5f9] mt-0.5">WebGL / Three.js</div>
                </div>
                <div className="telemetry-deck">
                  <div className="font-mono text-[9px] text-[#64748b]">INPUT BUFFER</div>
                  <div className="font-mono text-xs font-bold text-[#f1f5f9] mt-0.5">Low-Latency Polling</div>
                </div>
                <div className="telemetry-deck">
                  <div className="font-mono text-[9px] text-[#64748b]">AUDIO CORE</div>
                  <div className="font-mono text-xs font-bold text-[#f1f5f9] mt-0.5">Procedural Synthesis</div>
                </div>
                <div className="telemetry-deck">
                  <div className="font-mono text-[9px] text-[#64748b]">PERSISTENCE</div>
                  <div className="font-mono text-xs font-bold text-[#f1f5f9] mt-0.5">Client-Side V1</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Controls Matrix with Physical Keycaps */}
          <div className="lg:col-span-5">
            <div className="chassis-panel-elevated p-6 border border-[#232b38] bg-[#12161f]">
              <div className="flex items-center justify-between border-b border-[#232b38] pb-3 mb-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c]">
                  HARDWARE CONTROLS
                </span>
                <span className="font-mono text-[9px] text-[#64748b]">DESKTOP KEYBOARD</span>
              </div>

              <div className="space-y-3">
                {game.controls.map((ctrl, index) => {
                  const parts = ctrl.split('—');
                  const keys = parts[0]?.trim();
                  const desc = parts[1]?.trim();

                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-3 border-b border-[#1c232f] pb-2.5 last:border-none"
                    >
                      <span className="font-mono text-xs text-[#cbd5e1]">{desc || ctrl}</span>
                      <span className="keycap text-xs font-bold text-[#ff9f1c] bg-[#090b0f] px-2.5 py-1">
                        {keys}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Pause & Exit Shortcut Advisory */}
              <div className="mt-6 rounded-[4px] border border-[#ff9f1c]/20 bg-[#ff9f1c]/5 p-3 text-[11px] font-mono text-[#cbd5e1] leading-relaxed">
                <span className="font-bold text-[#ff9f1c]">TIP:</span> Press <span className="keycap text-[10px]">ESC</span> during any skirmish to open the tactical pause menu and adjust hardware audio or quit back to the museum gallery.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GamePage;
