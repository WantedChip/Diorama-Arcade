import React from 'react';
import { useAppStore } from '../state/appStore';
import { Compass, Play, Crosshair, Settings, BookOpen, LogOut } from 'lucide-react';
import { audioSystem } from '../game/simulation/AudioSystem';

export const MainMenu: React.FC = () => {
  const setPhase = useAppStore((s) => s.setPhase);
  const startBattle = useAppStore((s) => s.startBattle);
  const onExit = useAppStore((s) => s.onExit);

  const handleStart = () => {
    audioSystem.playUIClick();
    startBattle();
  };

  const handleSelect = () => {
    audioSystem.playUIClick();
    setPhase('shipSelect');
  };

  const handleExit = () => {
    audioSystem.playUIClick();
    onExit?.();
  };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-slate-950/85 backdrop-blur-md select-none">
      {/* Decorative Background Glows */}
      <div className="absolute -top-32 left-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 right-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-xl w-full flex flex-col items-center text-center">
        {/* Crest Icon */}
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.2)] mb-4">
          <Compass className="w-9 h-9 text-amber-400" />
        </div>

        {/* Title */}
        <h1 className="font-serif text-5xl font-black tracking-widest text-slate-100 uppercase drop-shadow-md">
          Aetherwake
        </h1>
        <p className="font-mono text-sm tracking-wider text-amber-300/80 mt-1 uppercase">
          3D Miniature Airship Tactics
        </p>

        <p className="text-slate-400 text-sm mt-4 max-w-md leading-relaxed font-sans">
          Command retro-futuristic gunboats across floating island ruins. Manage momentum, broadside firing arcs, altitude, and tactical cloud cover in single-player naval aerial dogfights.
        </p>

        {/* Menu Buttons */}
        <div className="w-full max-w-xs space-y-3 mt-8">
          <button
            onClick={handleStart}
            className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-serif font-bold tracking-wider text-sm transition-all duration-150 shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>COMMENCE SKIRMISH</span>
          </button>

          <button
            onClick={handleSelect}
            className="w-full py-3 px-6 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <Crosshair className="w-4 h-4 text-amber-400" />
            <span>CUSTOMIZE SHIP & CAPTAIN</span>
          </button>

          {onExit && (
            <button
              onClick={handleExit}
              className="w-full py-3 px-6 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/80 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4 text-amber-400/80" />
              <span>QUIT TO HUB</span>
            </button>
          )}
        </div>

        {/* Footer Quick Controls Guide */}
        <div className="mt-12 pt-6 border-t border-slate-800/80 w-full flex items-center justify-around text-slate-500 text-[11px] font-mono">
          <span>[W/S] Throttle</span>
          <span>[A/D] Rudder</span>
          <span>[R/F] Altitude</span>
          <span>[J/K] Broadsides</span>
          <span>[L] Harpoon</span>
        </div>
      </div>
    </div>
  );
};
