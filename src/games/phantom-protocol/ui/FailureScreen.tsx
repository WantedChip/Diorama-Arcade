import React from 'react';
import { AlertTriangle, RotateCcw, Home, HelpCircle, LogOut } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';

interface FailureScreenProps {
  reason: string;
  onRestart: () => void;
  onMenu: () => void;
  onExit?: () => void;
}

export const FailureScreen: React.FC<FailureScreenProps> = ({
  reason,
  onRestart,
  onMenu,
  onExit,
}) => {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4">
      <div className="w-full max-w-lg bg-slate-900/95 border border-rose-500/50 rounded-2xl shadow-[0_0_35px_rgba(244,63,94,0.25)] p-6 sm:p-8 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center gap-4 border-b border-slate-800 pb-5">
          <div className="w-12 h-12 rounded-xl bg-rose-950/60 border border-rose-500/50 flex items-center justify-center text-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.3)]">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-rose-400 font-display">
              Protocol Compromised
            </div>
            <h2 className="text-2xl font-bold text-white font-display">
              Infiltration Failed
            </h2>
          </div>
        </div>

        {/* Reason Banner */}
        <div className="bg-rose-950/30 border border-rose-500/30 p-4 rounded-xl flex flex-col gap-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400 font-display">
            Failure Diagnosis
          </span>
          <span className="text-sm font-semibold text-rose-200">
            {reason || 'Operative detected and neutralized by facility security.'}
          </span>
        </div>

        {/* Tactical Intel & Tips */}
        <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl flex flex-col gap-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <HelpCircle className="w-4 h-4" />
            <span>Tactical Intelligence</span>
          </div>
          <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
            <li>
              Alert guards sprint to the nearest Alarm Panel. If they trigger it, the facility locks down.
            </li>
            <li>
              Running on marble produces visible sound ripples. Walk or stick to carpet.
            </li>
            <li>
              Throwing coins (<kbd className="px-1 py-0.5 bg-slate-800 border border-slate-700 rounded text-[10px] font-mono">Q</kbd> or Left-Click) redirects guard patrol focus.
            </li>
            <li>
              Cut the electrical breaker in the west wing to plunge corridors into darkness.
            </li>
            <li>
              Ventilation grates provide 100% concealment and bypass checkpoints.
            </li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={() => {
              soundEngine.playUIClick();
              onMenu();
            }}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg transition-colors cursor-pointer text-sm"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>

          {onExit && (
            <button
              onClick={() => {
                soundEngine.playUIClick();
                onExit();
              }}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-900/90 hover:bg-slate-800 border border-rose-800/60 text-rose-300 hover:text-rose-200 font-medium rounded-lg transition-colors cursor-pointer text-sm"
            >
              <LogOut className="w-4 h-4 text-rose-400" />
              <span>Quit to Hub</span>
            </button>
          )}

          <button
            onClick={() => {
              soundEngine.playUIClick();
              onRestart();
            }}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold rounded-lg transition-colors cursor-pointer text-sm shadow-[0_0_15px_rgba(244,63,94,0.3)]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Quick Retry</span>
          </button>
        </div>
      </div>
    </div>
  );
};
