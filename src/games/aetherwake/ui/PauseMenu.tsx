import React from 'react';
import { useAppStore } from '../state/appStore';
import { Play, RotateCcw, Home, Volume2, LogOut } from 'lucide-react';
import { audioSystem } from '../game/simulation/AudioSystem';

export const PauseMenu: React.FC = () => {
  const togglePause = useAppStore((s) => s.togglePause);
  const restartBattle = useAppStore((s) => s.restartBattle);
  const setPhase = useAppStore((s) => s.setPhase);
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const onExit = useAppStore((s) => s.onExit);

  const handleResume = () => {
    audioSystem.playUIClick();
    togglePause();
  };

  const handleRestart = () => {
    audioSystem.playUIClick();
    restartBattle();
  };

  const handleMenu = () => {
    audioSystem.playUIClick();
    audioSystem.stopEngine();
    setPhase('menu');
  };

  const handleQuitToHub = () => {
    audioSystem.playUIClick();
    audioSystem.stopEngine();
    if (onExit) {
      onExit();
    } else {
      setPhase('menu');
    }
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md select-none">
      <div className="max-w-sm w-full bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-2xl text-center">
        <h2 className="font-serif text-2xl font-bold tracking-widest text-slate-100 uppercase mb-1">
          Tactical Pause
        </h2>
        <p className="font-mono text-xs text-amber-400/80 mb-6 uppercase">
          Skirmish Halted
        </p>

        {/* Audio Volume Slider */}
        <div className="mb-6 bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-left">
          <div className="flex items-center justify-between text-xs font-mono text-slate-300 mb-2">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-amber-400" /> MASTER VOLUME
            </span>
            <span className="text-amber-300">{Math.round(settings.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.masterVolume}
            onChange={(e) => setSettings({ masterVolume: parseFloat(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <button
            onClick={handleResume}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-serif font-bold text-xs tracking-wider transition-colors flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
          >
            <Play className="w-3.5 h-3.5 fill-slate-950" />
            <span>RESUME SKIRMISH [ESC]</span>
          </button>

          <button
            onClick={handleRestart}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/60 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
            <span>RESTART BATTLE</span>
          </button>

          <button
            onClick={handleMenu}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/60 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <Home className="w-3.5 h-3.5 text-slate-400" />
            <span>RETURN TO MAIN MENU</span>
          </button>

          <button
            onClick={handleQuitToHub}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-300 hover:text-rose-200 border border-rose-800/60 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-400" />
            <span>QUIT TO HUB</span>
          </button>
        </div>

        {/* Controls Quick Reference */}
        <div className="mt-5 pt-4 border-t border-slate-800 text-left font-mono text-[10px] text-slate-400 grid grid-cols-2 gap-1.5">
          <div><span className="text-amber-300 font-bold">W / S</span> Throttle</div>
          <div><span className="text-amber-300 font-bold">A / D</span> Steer Ship</div>
          <div><span className="text-purple-300 font-bold">▲ ▼ ◀ ▶</span> Pan Camera</div>
          <div><span className="text-sky-300 font-bold">R / F</span> Altitude</div>
          <div><span className="text-rose-300 font-bold">J / K</span> Broadsides</div>
          <div><span className="text-sky-400 font-bold">L</span> Harpoon</div>
        </div>
      </div>
    </div>
  );
};
