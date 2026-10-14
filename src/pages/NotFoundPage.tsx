import React from 'react';
import { Link } from 'react-router-dom';
import { HubLogoIcon } from '../icons';
import { soundFx } from '../hub/soundFx';

export const NotFoundPage: React.FC = () => {
  React.useEffect(() => {
    document.title = '404 // Desynchronization — Diorama Arcade';
    soundFx.playRelayThump();
  }, []);

  return (
    <div className="hub-container py-20 flex justify-center items-center min-h-[70vh]">
      <div className="chassis-panel-elevated max-w-lg w-full p-8 space-y-6 relative border-t-2 border-t-rose-500">
        {/* Masthead Telemetry */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] text-[10px] font-mono tracking-widest text-[var(--text-dim)] uppercase">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_#f43f5e]" />
            <span className="text-rose-400 font-bold">FAULT LOG 0x404</span>
          </div>
          <span>CABIN: VOID / UNMAPPED</span>
        </div>

        {/* Fault Icon & Message */}
        <div className="space-y-4">
          <div className="w-14 h-14 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center justify-center shadow-[0_4px_12px_rgba(244,63,94,0.15)]">
            <HubLogoIcon size={28} />
          </div>

          <div className="space-y-2">
            <h1 className="font-heading font-black text-2xl text-[var(--text-bone)] tracking-wide">
              CHASSIS DESYNCHRONIZED
            </h1>
            <p className="text-xs font-mono text-[var(--text-muted)] leading-relaxed">
              The requested spatial coordinates do not match any installed specimen bay in this museum vault. The diorama may have been decommissioned or relocated to deep storage.
            </p>
          </div>
        </div>

        {/* Technical Diagnostics Deck */}
        <div className="telemetry-deck font-mono text-[11px] space-y-1.5 text-[var(--text-dim)]">
          <div className="flex justify-between">
            <span>RESOLVED PATH:</span>
            <span className="text-rose-400 font-bold">{window.location.hash || window.location.pathname}</span>
          </div>
          <div className="flex justify-between">
            <span>VAULT STATUS:</span>
            <span className="text-[var(--text-muted)]">ACTIVE (4 PRESERVED)</span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <Link
            to="/"
            onClick={() => soundFx.playClick(1100)}
            className="tactile-btn tactile-btn-primary w-full py-3"
          >
            <span>&larr; RE-ENGAGE MAIN CONCOURSE</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
