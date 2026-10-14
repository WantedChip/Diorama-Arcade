import React from 'react';
import { Play, RotateCcw, Volume2, VolumeX, Home, LogOut } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onExit?: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  onResume,
  onRestart,
  isMuted,
  onToggleMute,
  onExit,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400 font-display">
              Protocol Suspended
            </div>
            <h2 className="text-xl font-bold text-white font-display">
              Mission Paused
            </h2>
          </div>

          <button
            onClick={() => {
              soundEngine.playUIClick();
              onToggleMute();
            }}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors cursor-pointer"
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => {
              soundEngine.playUIClick();
              onResume();
            }}
            className="flex items-center justify-center gap-2 w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer text-sm shadow-[0_0_15px_rgba(6,182,212,0.3)]"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Resume Protocol</span>
          </button>

          <button
            onClick={() => {
              soundEngine.playUIClick();
              onRestart();
            }}
            className="flex items-center justify-center gap-2 w-full py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-lg transition-colors cursor-pointer text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Mission</span>
          </button>

          {onExit && (
            <button
              onClick={() => {
                soundEngine.playUIClick();
                onExit();
              }}
              className="flex items-center justify-center gap-2 w-full py-3 bg-slate-900/90 hover:bg-slate-800 border border-rose-900/60 hover:border-rose-700/80 text-rose-300 hover:text-rose-200 font-medium rounded-lg transition-colors cursor-pointer text-sm"
            >
              <LogOut className="w-4 h-4 text-rose-400" />
              <span>Quit to Hub</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
