import React from 'react';
import { Link } from 'react-router-dom';
import { Play, ArrowUpRight, ShieldAlert, Zap, Compass, Crosshair } from 'lucide-react';
import { GameDefinition } from '../hub/types';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';

interface GameCardProps {
  game: GameDefinition;
  onPrefetch?: () => void;
  index: number;
}

export const GameCard: React.FC<GameCardProps> = ({ game, onPrefetch, index }) => {
  const gameResults = useHubStore((s) => s.gameResults);
  const result = gameResults[game.id];

  // Specific thematic schematics for each game
  const renderSchematic = () => {
    switch (game.id) {
      case 'aetherwake':
        return (
          <div className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-[#0a0e14] border-b border-[#232b38]">
            <div className="absolute inset-0 bg-[radial-gradient(#22d3ee_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />
            {/* Airship schematic graphic */}
            <div className="relative z-10 flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
              <div className="flex items-center gap-3">
                <div className="h-0.5 w-8 bg-[#22d3ee]/40" />
                <div className="relative flex h-14 w-28 items-center justify-center rounded-full border-2 border-[#22d3ee] bg-[#0e1722] shadow-[0_0_20px_rgba(34,211,238,0.25)]">
                  <div className="h-2 w-16 rounded-full bg-[#eab308]" />
                  <div className="absolute -top-2 left-6 h-3 w-1.5 bg-[#22d3ee]" />
                  <div className="absolute -top-2 right-6 h-3 w-1.5 bg-[#22d3ee]" />
                  <div className="absolute -bottom-2 left-8 h-2.5 w-12 border border-[#22d3ee]/60 bg-[#0e1722]" />
                </div>
                <div className="h-0.5 w-8 bg-[#22d3ee]/40" />
              </div>
              <div className="mt-2 flex items-center gap-4 text-[10px] font-mono tracking-widest text-[#22d3ee]/80">
                <span>PORT [J]</span>
                <span className="text-[#eab308]">ALT [R/F]</span>
                <span>STBD [K]</span>
              </div>
            </div>
            <div className="absolute top-2 right-2 font-mono text-[9px] text-[#22d3ee]/60">RADAR 360°</div>
          </div>
        );
      case 'hexfall':
        return (
          <div className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-[#0a0e14] border-b border-[#232b38]">
            <div className="absolute inset-0 bg-[radial-gradient(#ff462b_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />
            {/* Collapsing Hex Arena schematic */}
            <div className="relative z-10 flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
              <div className="relative flex items-center justify-center">
                {/* Center Hex Mech */}
                <div className="relative z-20 flex h-10 w-10 items-center justify-center rounded-lg border-2 border-[#ff462b] bg-[#1a0c0a] shadow-[0_0_20px_rgba(255,70,43,0.35)]">
                  <Zap className="h-5 w-5 text-[#facc15]" />
                </div>
                {/* Surrounding crumbling tiles */}
                <div className="absolute h-24 w-24 rounded-full border border-dashed border-[#ff462b]/40 animate-spin [animation-duration:20s]" />
                <div className="absolute h-20 w-20 rounded-full border border-[#facc15]/30" />
              </div>
              <div className="mt-2 flex items-center gap-3 text-[10px] font-mono tracking-widest text-[#ff462b]/80">
                <span>CHARGE [SPACE]</span>
                <span className="text-[#facc15]">EMP [Q]</span>
              </div>
            </div>
            <div className="absolute top-2 right-2 font-mono text-[9px] text-[#ff462b]/60">331 TILES ACTIVE</div>
          </div>
        );
      case 'phantom-protocol':
        return (
          <div className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-[#0a0e14] border-b border-[#232b38]">
            <div className="absolute inset-0 bg-[radial-gradient(#a855f7_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />
            {/* Stealth Cones schematic */}
            <div className="relative z-10 flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
              <div className="relative flex h-16 w-32 items-center justify-center">
                {/* Infiltrator dot */}
                <div className="h-3 w-3 rounded-full bg-[#10b981] shadow-[0_0_12px_#10b981]" />
                {/* Vision cones */}
                <div className="absolute left-2 top-2 h-10 w-12 border-r-2 border-t-2 border-[#a855f7]/60 opacity-60 [transform:rotate(25deg)]" />
                <div className="absolute right-2 bottom-1 h-10 w-12 border-l-2 border-b-2 border-[#a855f7]/60 opacity-60 [transform:rotate(45deg)]" />
              </div>
              <div className="mt-1 flex items-center gap-3 text-[10px] font-mono tracking-widest text-[#a855f7]/80">
                <span className="text-[#10b981]">SHADOW SNEAK</span>
                <span>DISTRACT [Q]</span>
              </div>
            </div>
            <div className="absolute top-2 right-2 font-mono text-[9px] text-[#a855f7]/60">LIGHTS: ONLINE</div>
          </div>
        );
      case 'scrapline':
        return (
          <div className="relative flex h-36 w-full items-center justify-center overflow-hidden bg-[#0a0e14] border-b border-[#232b38]">
            <div className="absolute inset-0 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />
            {/* Magnetic Tether schematic */}
            <div className="relative z-10 flex flex-col items-center group-hover:scale-105 transition-transform duration-300">
              <div className="flex items-center gap-2">
                <div className="h-6 w-8 rounded-sm border-2 border-[#f59e0b] bg-[#1a1306] flex items-center justify-center text-[9px] font-mono font-bold text-[#f59e0b]">
                  TUG
                </div>
                <div className="h-0.5 w-14 border-t-2 border-dashed border-[#38bdf8] animate-pulse" />
                <div className="h-8 w-8 rounded-md border-2 border-[#38bdf8] bg-[#09151f] flex items-center justify-center text-[9px] font-mono font-bold text-[#38bdf8]">
                  CRUSH
                </div>
              </div>
              <div className="mt-2 flex items-center gap-3 text-[10px] font-mono tracking-widest text-[#f59e0b]/80">
                <span>TETHER [SPACE]</span>
                <span className="text-[#38bdf8]">BOOST [SHIFT]</span>
              </div>
            </div>
            <div className="absolute top-2 right-2 font-mono text-[9px] text-[#f59e0b]/60">FLUX: 100%</div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <article
      className="specimen-card group flex flex-col rounded-[8px] border border-[#232b38] bg-[#0e1218] transition-all hover:border-[#3a475c]"
      style={{ '--card-accent': game.accentColor } as React.CSSProperties}
      onMouseEnter={() => {
        soundFx.playClick(800 + index * 100);
        onPrefetch?.();
      }}
    >
      {/* Specimen Header Ribbon */}
      <div className="flex items-center justify-between border-b border-[#232b38] bg-[#090b0f] px-3.5 py-2 font-mono text-[10px]">
        <div className="flex items-center gap-2">
          <span className="font-bold text-[#ff9f1c]">DA-0{index + 1}</span>
          <span className="text-[#475569]">|</span>
          <span className="tracking-wider text-[#94a3b8] uppercase">{game.subtitle}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: game.accentColor, boxShadow: `0 0 8px ${game.accentColor}` }}
          />
          <span className="font-bold uppercase tracking-wider text-[#94a3b8]">READY</span>
        </div>
      </div>

      {/* Interactive Micro Schematic */}
      {renderSchematic()}

      {/* Specimen Dossier Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#f1f5f9] group-hover:text-[#ff9f1c] transition-colors">
              {game.title}
            </h3>
            {result && (
              <span
                className={`rounded-[3px] border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                  result.result === 'victory'
                    ? 'border-[#22c55e]/40 bg-[#22c55e]/15 text-[#86efac]'
                    : 'border-[#ef4444]/40 bg-[#ef4444]/15 text-[#fca5a5]'
                }`}
              >
                {result.result === 'victory' ? 'VICTORY' : 'DEFEAT'}
              </span>
            )}
          </div>

          <p className="font-sans text-xs sm:text-sm text-[#94a3b8] leading-relaxed mb-4">
            {game.description}
          </p>

          {/* Quick Controls Keys Ribbon */}
          <div className="mb-5 flex flex-wrap gap-1.5">
            {game.controls.slice(0, 3).map((ctrl, cIdx) => {
              const [key, desc] = ctrl.split('—');
              return (
                <div
                  key={cIdx}
                  className="flex items-center gap-1.5 rounded-[4px] border border-[#232b38] bg-[#151b23] px-2 py-0.5 font-mono text-[10px] text-[#cbd5e1]"
                >
                  <span className="font-bold text-[#ff9f1c]">{key?.trim()}</span>
                  <span className="text-[#64748b]">{desc?.trim()}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Latches */}
        <div className="flex items-center gap-2 pt-2 border-t border-[#1c2430]">
          <Link
            to={game.path}
            onClick={() => soundFx.playClick(1000)}
            className="flex-1 tactile-btn text-xs font-mono font-bold tracking-wider py-2.5"
          >
            <span>DOSSIER</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#94a3b8]" />
          </Link>

          <Link
            to={game.path}
            onClick={() => soundFx.playEngageChime()}
            className="flex-1 tactile-btn tactile-btn-primary text-xs font-mono font-bold tracking-wider py-2.5"
            style={{
              backgroundColor: game.accentColor,
              borderColor: game.accentColor,
              color: '#08090c',
            }}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>LAUNCH</span>
          </Link>
        </div>
      </div>
    </article>
  );
};

export default GameCard;
