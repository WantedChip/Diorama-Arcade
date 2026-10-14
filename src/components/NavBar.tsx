import React, { useState, useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Volume2, VolumeX, Terminal, Cpu } from 'lucide-react';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';

export const NavBar: React.FC = () => {
  const settings = useHubStore((s) => s.settings);
  const setSettings = useHubStore((s) => s.setSettings);
  const isMuted = (settings.masterVolume || 0) === 0;

  // Live Exhibition Clock (UTC)
  const [clock, setClock] = useState('');
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setClock(now.toISOString().slice(11, 19) + ' UTC');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleMute = () => {
    soundFx.playClick(isMuted ? 880 : 330);
    if (isMuted) {
      setSettings({ masterVolume: 80 });
    } else {
      setSettings({ masterVolume: 0 });
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#232b38] bg-[#08090c]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Left: Brand Identity with Stamped Chassis Tag */}
        <div className="flex items-center gap-4">
          <Link
            to="/"
            onClick={() => soundFx.playClick(1100)}
            className="group flex items-center gap-2.5 text-decoration-none"
            aria-label="Diorama Arcade Console Home"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#ff9f1c]/40 bg-[#ff9f1c]/10 text-[#ff9f1c] shadow-[0_0_12px_rgba(255,159,28,0.2)] transition-transform group-hover:scale-105">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <div className="font-display text-sm font-extrabold uppercase tracking-tight text-[#f1f5f9] group-hover:text-[#ff9f1c] transition-colors">
                Diorama Arcade
              </div>
              <div className="font-mono text-[9px] font-semibold tracking-wider text-[#64748b]">
                DA-ARCHIVE // KINETIC VAULT
              </div>
            </div>
          </Link>

          {/* Exhibition Status Indicator */}
          <div className="hidden md:flex items-center gap-1.5 rounded-[4px] border border-[#232b38] bg-[#0e1218] px-2 py-0.5">
            <span className="status-led" />
            <span className="font-mono text-[10px] font-bold tracking-wider text-[#94a3b8]">
              4/4 SPECIMENS ONLINE
            </span>
          </div>
        </div>

        {/* Center: Monospace Industrial Navigation */}
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main Navigation">
          <NavLink
            to="/"
            end
            onClick={() => soundFx.playClick(900)}
            className={({ isActive }) =>
              `rounded-[4px] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all ${
                isActive
                  ? 'border border-[#ff9f1c]/60 bg-[#ff9f1c]/15 text-[#ff9f1c] shadow-[0_2px_0_#b36b00]'
                  : 'text-[#94a3b8] hover:border hover:border-[#3a475c] hover:bg-[#151b23] hover:text-[#f1f5f9]'
              }`
            }
          >
            01 // GALLERY
          </NavLink>

          <NavLink
            to="/library"
            onClick={() => soundFx.playClick(900)}
            className={({ isActive }) =>
              `rounded-[4px] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all ${
                isActive
                  ? 'border border-[#ff9f1c]/60 bg-[#ff9f1c]/15 text-[#ff9f1c] shadow-[0_2px_0_#b36b00]'
                  : 'text-[#94a3b8] hover:border hover:border-[#3a475c] hover:bg-[#151b23] hover:text-[#f1f5f9]'
              }`
            }
          >
            02 // ARCHIVE
          </NavLink>

          <NavLink
            to="/settings"
            onClick={() => soundFx.playClick(900)}
            className={({ isActive }) =>
              `rounded-[4px] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all ${
                isActive
                  ? 'border border-[#ff9f1c]/60 bg-[#ff9f1c]/15 text-[#ff9f1c] shadow-[0_2px_0_#b36b00]'
                  : 'text-[#94a3b8] hover:border hover:border-[#3a475c] hover:bg-[#151b23] hover:text-[#f1f5f9]'
              }`
            }
          >
            03 // BENCH
          </NavLink>

          <NavLink
            to="/about"
            onClick={() => soundFx.playClick(900)}
            className={({ isActive }) =>
              `rounded-[4px] px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-all ${
                isActive
                  ? 'border border-[#ff9f1c]/60 bg-[#ff9f1c]/15 text-[#ff9f1c] shadow-[0_2px_0_#b36b00]'
                  : 'text-[#94a3b8] hover:border hover:border-[#3a475c] hover:bg-[#151b23] hover:text-[#f1f5f9]'
              }`
            }
          >
            04 // DOSSIER
          </NavLink>
        </nav>

        {/* Right: Master Audio Switch & UTC Clock */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-1.5 rounded-[4px] border border-[#232b38] bg-[#0e1218] px-2 py-1 text-[#64748b]">
            <Terminal className="h-3 w-3 text-[#ff9f1c]" />
            <span className="font-mono text-[10px] tracking-widest">{clock}</span>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            className={`flex h-8 items-center gap-1.5 rounded-[4px] border px-2.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
              isMuted
                ? 'border-[#ef4444]/40 bg-[#ef4444]/10 text-[#fca5a5] hover:bg-[#ef4444]/20'
                : 'border-[#232b38] bg-[#151b23] text-[#94a3b8] hover:border-[#3a475c] hover:text-[#f1f5f9]'
            }`}
            title={isMuted ? 'Unmute Hub Audio' : 'Mute Hub Audio'}
            aria-label="Toggle master audio"
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5 text-[#ef4444]" /> : <Volume2 className="h-3.5 w-3.5 text-[#ff9f1c]" />}
            <span className="hidden sm:inline">{isMuted ? 'MUTED' : 'AUDIO'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default NavBar;
