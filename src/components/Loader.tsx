import React from 'react';
import { GameDefinition } from '../hub/types';
import { soundFx } from '../hub/soundFx';

interface LoaderProps {
  game: GameDefinition;
  onCancel?: () => void;
}

const FLAVOR_TEXTS: Record<string, string> = {
  aetherwake: 'Warming dual radial turbines and synchronizing cloud strata sensors…',
  hexfall: 'Pressurizing pneumatic bumpers and stabilizing hexagonal field array…',
  'phantom-protocol': 'Neutralizing infrared security grid and bridging neural terminal…',
  scrapline: 'Charging high-flux electromagnet coils and spooling tether winches…',
};

export const Loader: React.FC<LoaderProps> = ({ game, onCancel }) => {
  const flavor = FLAVOR_TEXTS[game.id] || 'Initializing specimen cabinet…';

  return (
    <div
      className="host-loader"
      style={
        {
          '--game-accent': game.accentColor,
        } as React.CSSProperties
      }
      role="status"
      aria-live="polite"
    >
      <div className="chassis-panel-elevated p-8 max-w-md w-full space-y-6 text-center border-t-2" style={{ borderTopColor: game.accentColor }}>
        {/* Masthead telemetry */}
        <div className="flex items-center justify-between text-[10px] font-mono tracking-widest text-[var(--text-dim)] uppercase border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full animate-ping"
              style={{ backgroundColor: game.accentColor, boxShadow: `0 0 8px ${game.accentColor}` }}
            />
            <span className="text-[var(--text-bone)] font-bold">MOUNTING CARTRIDGE</span>
          </div>
          <span>SLOT: {game.id.toUpperCase()}</span>
        </div>

        {/* Rotary Reticle Loader */}
        <div className="py-4 flex justify-center items-center">
          <div className="relative w-20 h-20 flex items-center justify-center">
            {/* Outer static ring with marks */}
            <div className="absolute inset-0 rounded-full border border-[var(--border-active)] border-dashed animate-[spin_10s_linear_infinite]" />
            {/* Fast inner spinner */}
            <div
              className="w-14 h-14 rounded-full border-2 border-[var(--border-subtle)] border-t-transparent animate-[spin_0.8s_linear_infinite]"
              style={{ borderTopColor: game.accentColor, filter: `drop-shadow(0 0 8px ${game.accentColor})` }}
            />
            {/* Center core pulse */}
            <div
              className="w-4 h-4 rounded-full animate-pulse"
              style={{ backgroundColor: game.accentColor }}
            />
          </div>
        </div>

        {/* Title and technical flavor */}
        <div className="space-y-2">
          <h2 className="font-heading font-black text-xl text-[var(--text-bone)] tracking-wide">
            {game.title}
          </h2>
          <p className="text-xs font-mono text-[var(--text-muted)] leading-relaxed">
            {flavor}
          </p>
        </div>

        {/* Abort Latch */}
        {onCancel && (
          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick(1000);
                onCancel();
              }}
              className="tactile-btn text-xs text-[var(--text-dim)] hover:text-rose-400 hover:border-rose-500 w-full"
            >
              <span>[ ESC ] ABORT MOUNT & RETURN</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Loader;
