import React from 'react';
import { ArrowDown, Play, Terminal, Shield, Cpu, Activity } from 'lucide-react';
import { HeroRadarCanvas } from './HeroRadarCanvas';
import { useHubStore } from '../hub/store';
import { getGameById } from '../hub/registry';
import { soundFx } from '../hub/soundFx';
import type { GameId } from '../hub/types';

interface HeroConsoleProps {
  onExploreBays: () => void;
  onLaunchGame: (gameId: GameId) => void;
}

export const HeroConsole: React.FC<HeroConsoleProps> = ({
  onExploreBays,
  onLaunchGame,
}) => {
  const lastPlayed = useHubStore((state) => state.lastPlayed);
  const settings = useHubStore((state) => state.settings);

  const lastGame = lastPlayed ? getGameById(lastPlayed.gameId) : null;

  const handleQuickLaunch = () => {
    if (lastGame) {
      soundFx.playEngageChime();
      onLaunchGame(lastGame.id);
    }
  };

  return (
    <section className="relative pt-8 pb-14 border-b border-[var(--border-hairline)] bg-[var(--bg-chassis)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top Machinery Label */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6 text-[10px] sm:text-xs font-mono text-[var(--text-stencil)]">
          <div className="flex items-center gap-2">
            <span className="stencil-badge">ARCHIVAL VAULT</span>
            <span>CHASSIS REF // DIORAMA-MK-1</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="status-led" />
              <span>SYS.STATUS // SIMULATION CORES NOMINAL</span>
            </span>
          </div>
        </div>

        {/* Hero Grid: Left Editorial Authority & Right Live Radar Oscilloscope */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Column: Industrial Typography & Action Matrix */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="text-[11px] font-mono tracking-widest text-[var(--amber-core)] uppercase font-semibold">
                TACTILE MUSEUM OF DANGEROUS MINIATURE SIMULATIONS
              </div>
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-5xl text-[var(--text-primary)] tracking-tight leading-[1.08] uppercase">
                Precision Hardware.
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--amber-bright)] via-[var(--amber-core)] to-[#ff7b00]">
                  Dangerous Dioramas.
                </span>
              </h1>
            </div>

            <p className="font-sans text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              An archival collection of four isolated kinetic simulations engineered with pure
              WebGL physics, real-time procedural audio synthesis, and zero server dependencies.
              Inspect the technical schematics below, calibrate your telemetry, and engage the
              specimen cartridge.
            </p>

            {/* Hardware Specs Badge Strip */}
            <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[var(--text-stencil)] pt-1">
              <span className="keycap-group">
                <span className="keycap">4</span>
                <span className="keycap-label">ISOLATED 3D SPECIMENS</span>
              </span>
              <span className="keycap-group">
                <span className="keycap">0%</span>
                <span className="keycap-label">BACKEND // 100% LOCAL</span>
              </span>
              <span className="keycap-group">
                <span className="keycap">AUDIO</span>
                <span className="keycap-label">REAL-TIME WEB AUDIO</span>
              </span>
              <span className="keycap-group">
                <span className="keycap">WEBGL</span>
                <span className="keycap-label">THREE.JS ENGINE</span>
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick(800);
                  onExploreBays();
                }}
                className="btn-engage sm:w-auto px-6 py-3"
              >
                <span>EXPLORE SPECIMEN BAYS</span>
                <ArrowDown className="w-4 h-4" />
              </button>

              {lastGame && (
                <button
                  type="button"
                  onClick={handleQuickLaunch}
                  onMouseEnter={() => soundFx.playHoverTick()}
                  className="btn-hardware text-xs py-3 px-5 sm:w-auto"
                >
                  <Play className="w-3.5 h-3.5 text-[var(--emerald-nominal)]" />
                  <span className="font-mono">
                    QUICK LAUNCH: <strong className="text-[var(--text-primary)]">{lastGame.specimenCode} {lastGame.title.toUpperCase()}</strong>
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Live Interactive Radar Display */}
          <div className="lg:col-span-5">
            <div className="hardware-bay p-3">
              <HeroRadarCanvas reducedMotion={settings.reducedMotion} />
              <div className="mt-2.5 flex items-center justify-between text-[10px] font-mono text-[var(--text-stencil)] px-1">
                <span>SWEEP: CONTINUOUS VECTOR RAYCAST</span>
                <span className="text-[var(--amber-core)] font-semibold">FOUR CORES ONLINE</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroConsole;
