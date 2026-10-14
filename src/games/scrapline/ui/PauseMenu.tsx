import React from 'react';
import { Play, RotateCcw, Home, Settings as SettingsIcon, ArrowLeft } from 'lucide-react';
import { soundManager } from '../audio/SoundManager';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onQuit: () => void;
  onExit?: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  onResume,
  onRestart,
  onOpenSettings,
  onQuit,
  onExit,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-neutral-950/80 backdrop-blur-md select-none font-['Chakra_Petch',sans-serif]">
      <div className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-2xl flex flex-col gap-5">
        <div className="text-center border-b border-neutral-800 pb-3">
          <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">Match Suspended</span>
          <h2 className="text-2xl font-black uppercase tracking-wider text-neutral-100 font-mono mt-0.5">
            Derby Paused
          </h2>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => {
              soundManager.playClick();
              onResume();
            }}
            className="w-full py-2.5 px-4 rounded-md bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume (ESC)</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onRestart();
            }}
            className="w-full py-2.5 px-4 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Match</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenSettings();
            }}
            className="w-full py-2.5 px-4 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <SettingsIcon className="w-4 h-4" />
            <span>Settings</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onQuit();
            }}
            className="w-full py-2.5 px-4 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Quit to Main Menu</span>
          </button>

          {onExit && (
            <button
              onClick={() => {
                soundManager.playClick();
                onExit();
              }}
              className="w-full py-2.5 px-4 rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer mt-1"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quit to Hub</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
