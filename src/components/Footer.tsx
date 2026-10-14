import React from 'react';
import { Link } from 'react-router-dom';
import { HubLogoIcon } from '../icons';
import { soundFx } from '../hub/soundFx';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    soundFx.playClick(1400);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--surface-carbon)] text-[var(--text-muted)] font-mono text-xs py-8 mt-16 relative">
      <div className="hub-container space-y-6">
        {/* Hardware Specification Masthead Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]/60 text-[10px] tracking-widest text-[var(--text-dim)] uppercase">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
            <span className="text-[var(--text-bone)] font-bold">CHASSIS SPEC: DA-9904-C</span>
            <span>//</span>
            <span>BUS STATE: LOCAL SANDBOX</span>
          </div>
          <div className="flex items-center gap-4">
            <span>MEM: LOCAL-STORAGE PERSISTENT</span>
            <span>//</span>
            <span>BUILD: 2026.PROD.V1</span>
          </div>
        </div>

        {/* Equipment Plate Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Identity & Curatorial Tenet */}
          <div className="md:col-span-5 space-y-3 font-sans">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-[var(--surface-bay)] border border-[var(--border-active)] flex items-center justify-center text-[var(--accent-amber)] shadow-[0_2px_0_#040507]">
                <HubLogoIcon size={18} />
              </div>
              <div>
                <h3 className="font-heading font-black text-sm tracking-wider text-[var(--text-bone)]">
                  DIORAMA ARCADE
                </h3>
                <p className="text-[10px] font-mono tracking-widest uppercase text-[var(--text-dim)]">
                  Museum of Dangerous Miniatures
                </p>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-sm">
              Archival exhibition console presenting four sealed tactile simulations. Zero tracking telemetry, zero remote servers, 100% offline client execution.
            </p>
          </div>

          {/* Telemetry Matrix */}
          <div className="md:col-span-4 space-y-2 font-mono text-[11px]">
            <span className="text-[9px] uppercase tracking-widest text-[var(--text-dim)] block mb-1">
              SUBSYSTEM TELEMETRY
            </span>
            <div className="flex justify-between items-center py-1 border-b border-[var(--border-subtle)]/40">
              <span className="text-[var(--text-muted)]">SPECIMEN VAULT</span>
              <span className="text-emerald-400 font-bold">4/4 MOUNTED</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[var(--border-subtle)]/40">
              <span className="text-[var(--text-muted)]">AUDIO BUS</span>
              <span className="text-[var(--accent-amber)] font-bold">WEB AUDIO SYNTH</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-[var(--border-subtle)]/40">
              <span className="text-[var(--text-muted)]">DATA PERSISTENCE</span>
              <span className="text-[var(--text-bone)] font-bold">LOCAL-ONLY (V1)</span>
            </div>
          </div>

          {/* Quick-Access Latches */}
          <div className="md:col-span-3 space-y-2">
            <span className="text-[9px] uppercase tracking-widest text-[var(--text-dim)] block mb-1">
              CONCOURSE DIRECTORY
            </span>
            <div className="flex flex-col gap-1.5 font-mono text-[11px]">
              <Link
                to="/library"
                onClick={() => soundFx.playClick(1200)}
                className="text-[var(--text-bone)] hover:text-[var(--accent-amber)] transition-colors flex items-center justify-between p-1.5 rounded hover:bg-[var(--surface-elevated)]"
              >
                <span>01 // SPECIMEN ARCHIVE</span>
                <span>&rarr;</span>
              </Link>
              <Link
                to="/settings"
                onClick={() => soundFx.playClick(1200)}
                className="text-[var(--text-bone)] hover:text-[var(--accent-amber)] transition-colors flex items-center justify-between p-1.5 rounded hover:bg-[var(--surface-elevated)]"
              >
                <span>02 // CALIBRATION BENCH</span>
                <span>&rarr;</span>
              </Link>
              <Link
                to="/about"
                onClick={() => soundFx.playClick(1200)}
                className="text-[var(--text-bone)] hover:text-[var(--accent-amber)] transition-colors flex items-center justify-between p-1.5 rounded hover:bg-[var(--surface-elevated)]"
              >
                <span>03 // CURATOR DOCTRINE</span>
                <span>&rarr;</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Stamped Serial & Elevation Control */}
        <div className="pt-4 border-t border-[var(--border-subtle)]/60 flex flex-wrap items-center justify-between gap-4 text-[10px] text-[var(--text-dim)]">
          <div className="flex items-center gap-3">
            <span>&copy; {new Date().getFullYear()} DIORAMA ARCADE EXHIBITION CORP.</span>
            <span>&middot;</span>
            <span>ALL SIMULATION PROTOCOLS ACTIVE</span>
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--surface-bay)] border border-[var(--border-active)] text-[var(--text-bone)] hover:text-[var(--accent-amber)] hover:border-[var(--accent-amber)] transition-all cursor-pointer"
            title="Elevate to Console Masthead"
          >
            <span>MASTHEAD TOP</span>
            <span>&uarr;</span>
          </button>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
