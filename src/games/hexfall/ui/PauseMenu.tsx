import React from 'react';
import { Play, RotateCcw, Settings, Home, ArrowLeft } from 'lucide-react';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onQuitToMenu: () => void;
  onExit?: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  onResume,
  onRestart,
  onOpenSettings,
  onQuitToMenu,
  onExit,
}) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 z-30 select-none animate-in fade-in duration-150">
      <div className="max-w-xs w-full bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 flex flex-col items-center text-center">
        <h3 className="text-2xl font-black text-slate-100 font-display tracking-wider mb-6">
          MATCH PAUSED
        </h3>

        <div className="flex flex-col gap-2.5 w-full">
          <button
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-2.5 px-4 rounded-xl transition-all font-display text-xs tracking-wider cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>RESUME (ESC)</span>
          </button>

          <button
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold py-2.5 px-4 rounded-xl transition-all text-xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>RESTART MATCH</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold py-2.5 px-4 rounded-xl transition-all text-xs cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>SETTINGS</span>
          </button>

          <button
            onClick={onQuitToMenu}
            className="w-full flex items-center justify-center gap-2 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold py-2.5 px-4 rounded-xl transition-all text-xs cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>QUIT TO MENU</span>
          </button>

          {onExit && (
            <button
              onClick={onExit}
              className="w-full flex items-center justify-center gap-2 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-bold py-2.5 px-4 rounded-xl transition-all text-xs tracking-wider cursor-pointer mt-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>QUIT TO HUB</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
