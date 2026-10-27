import React from 'react';
import { ArrowUp, Sliders, ShieldCheck, Cpu } from 'lucide-react';
import { HubLogoIcon } from '../icons';
import { soundFx } from '../hub/soundFx';
import { GAME_REGISTRY } from '../hub/registry';
import type { GameId } from '../hub/types';

interface FooterProps {
  onOpenCalibration?: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenCalibration }) => {
  const scrollToTop = () => {
    soundFx.playClick(1400);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToBay = (id: GameId) => {
    soundFx.playClick(900);
    const el = document.getElementById(`bay-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="w-full border-t border-[var(--border-machined)] bg-[var(--bg-chassis)] text-[var(--text-secondary)] font-mono text-xs py-10 mt-16 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Hardware Specification Masthead Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)] text-[10px] tracking-widest text-[var(--text-stencil)] uppercase">
          <div className="flex items-center gap-2">
            <span className="status-led" />
            <span className="text-[var(--text-primary)] font-bold">CHASSIS SPEC: DA-9904-C // FIELD SYSTEM</span>
            <span>//</span>
            <span>BUS STATE: LOCAL SANDBOX</span>
          </div>
          <div className="flex items-center gap-4">
            <span>MEM: PERSISTENT (diorama-arcade:v1)</span>
            <span>//</span>
            <span>BUILD: 2026.PROD.V1</span>
          </div>
        </div>

        {/* Equipment Plate Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Identity & Curatorial Tenet */}
          <div className="md:col-span-5 space-y-3 font-sans">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[var(--bg-surface)] border border-[var(--border-machined)] flex items-center justify-center text-[var(--amber-core)] shadow-[0_2px_0_#040507]">
                <HubLogoIcon size={18} />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-sm tracking-wider text-[var(--text-primary)]">
                  DIORAMA ARCADE
                </h3>
                <p className="text-[10px] font-mono tracking-widest uppercase text-[var(--text-stencil)]">
                  Tactile Museum of Dangerous Miniatures
                </p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-sm">
              Single-flow archival console presenting four sealed tactile simulations.
              Zero tracking telemetry, zero remote servers, 100% offline client execution.
              Tactile precision diorama architecture with isolated physics execution.
            </p>
          </div>

          {/* Subsystem Telemetry */}
          <div className="md:col-span-4 space-y-2 font-mono text-[11px]">
            <span className="text-[9px] uppercase tracking-widest text-[var(--text-stencil)] block mb-1">
              SUBSYSTEM TELEMETRY
            </span>
            <div className="flex justify-between items-center py-1 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">SPECIMEN VAULT</span>
              <span className="text-[var(--emerald-nominal)] font-bold">4/4 MOUNTED</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">AUDIO ENGINE</span>
              <span className="text-[var(--amber-core)] font-bold">REAL-TIME WEB AUDIO</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[var(--border-hairline)]">
              <span className="text-[var(--text-secondary)]">DATA INTEGRITY</span>
              <span className="text-[var(--text-primary)] font-bold">100% ISOLATED STORAGE</span>
            </div>
          </div>

          {/* Specimen Index & Controls */}
          <div className="md:col-span-3 space-y-2">
            <span className="text-[9px] uppercase tracking-widest text-[var(--text-stencil)] block mb-1">
              SPECIMEN JUMP MATRIX
            </span>
            <div className="flex flex-col gap-1.5 font-mono text-[11px]">
              {GAME_REGISTRY.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => scrollToBay(game.id)}
                  className="text-[var(--text-primary)] hover:text-[var(--amber-core)] transition-colors flex items-center justify-between p-1.5 rounded hover:bg-[var(--bg-elevated)] text-left"
                >
                  <span>{game.specimenCode} // {game.title.toUpperCase()}</span>
                  <span className="text-[var(--text-stencil)]">&darr;</span>
                </button>
              ))}

              {onOpenCalibration && (
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playRelayThump();
                    onOpenCalibration();
                  }}
                  className="mt-2 btn-hardware text-[11px] py-1.5 w-full justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3 h-3 text-[var(--amber-core)]" />
                    <span>OPEN CALIBRATION BENCH</span>
                  </span>
                  <span>&uarr;</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Return To Top Latch */}
        <div className="pt-6 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 text-[10px] text-[var(--text-stencil)]">
          <div>
            <span>DIORAMA ARCADE ARCHIVAL SYSTEM // RELEASE REV. 01</span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="btn-hardware text-[10px] py-1 px-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            title="Return to top of chassis"
          >
            <ArrowUp className="w-3 h-3 text-[var(--amber-core)]" />
            <span>RETURN TO DECK TOP</span>
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
