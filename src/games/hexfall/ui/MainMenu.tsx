import React from 'react';
import { Play, Settings, HelpCircle, Shield, Zap, Flame, Cpu, Users, Keyboard, Move, ArrowLeft } from 'lucide-react';
import { Difficulty, GameSettings } from '../types/game';

interface MainMenuProps {
  onStart: () => void;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onExit?: () => void;
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStart,
  onOpenSettings,
  onOpenHelp,
  onExit,
  settings,
  onUpdateSettings,
}) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-6 z-20 select-none overflow-y-auto">
      <div className="max-w-2xl w-full bg-slate-900/90 border border-slate-700/80 rounded-2xl shadow-2xl p-5 sm:p-7 flex flex-col items-center text-center relative overflow-hidden my-auto">
        {/* Ambient background glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Title & Tagline */}
        <div className="relative mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>PHYSICS SUMO BRAWLER</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-slate-100 via-cyan-200 to-sky-400 font-display tracking-wider">
            HEXFALL
          </h1>
          <h2 className="text-base sm:text-lg font-bold text-amber-400 font-display tracking-widest mt-0.5">
            KINETIC SUMO
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-400 max-w-lg mx-auto leading-relaxed">
            Drive a heavy kinetic mech on an expansive 331-tile hex arena over the abyss. No health bars: knock rivals off the stage and survive the continuous collapse!
          </p>
        </div>

        {/* Home Page Controls Banner */}
        <div className="w-full bg-slate-950/75 border border-slate-800/90 rounded-xl p-3.5 mb-5 text-left shadow-inner">
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-800/70">
            <span className="text-xs font-bold text-slate-200 tracking-wider flex items-center gap-1.5 font-display uppercase">
              <Keyboard className="w-4 h-4 text-cyan-400" />
              GAME CONTROLS
            </span>
            <span className="text-[10px] text-cyan-400 font-mono tracking-wider font-semibold">
              DESKTOP KEYBOARD
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {/* Move */}
            <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-lg flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-slate-300">Move / Steer</span>
                <Move className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-slate-100 border border-slate-700 rounded shadow">W</kbd>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-slate-100 border border-slate-700 rounded shadow">A</kbd>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-slate-100 border border-slate-700 rounded shadow">S</kbd>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-slate-100 border border-slate-700 rounded shadow">D</kbd>
              </div>
            </div>

            {/* Charge */}
            <div className="bg-slate-900/90 border border-cyan-500/30 p-2.5 rounded-lg flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-cyan-300">Charge Dash</span>
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="flex items-center gap-1">
                <kbd className="px-2.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-cyan-200 border border-cyan-500/40 rounded shadow">
                  SPACE
                </kbd>
              </div>
            </div>

            {/* Shield */}
            <div className="bg-slate-900/90 border border-amber-500/30 p-2.5 rounded-lg flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-amber-300">Shield Parry</span>
                <Shield className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-amber-200 border border-amber-500/40 rounded shadow">
                  SHIFT
                </kbd>
                <span className="text-[10px] text-slate-500">/</span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-amber-200 border border-amber-500/40 rounded shadow">
                  E
                </kbd>
              </div>
            </div>

            {/* EMP Stomp */}
            <div className="bg-slate-900/90 border border-rose-500/30 p-2.5 rounded-lg flex flex-col justify-between">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-rose-300">EMP Stomp</span>
                <Flame className="w-3.5 h-3.5 text-rose-400" />
              </div>
              <div className="flex items-center gap-1">
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-rose-200 border border-rose-500/40 rounded shadow">
                  Q
                </kbd>
                <span className="text-[10px] text-slate-500">/</span>
                <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-rose-200 border border-rose-500/40 rounded shadow">
                  F
                </kbd>
              </div>
            </div>
          </div>
        </div>

        {/* Tactical Quick Cards */}
        <div className="grid grid-cols-3 gap-2 w-full mb-5 text-left">
          <div className="p-2.5 bg-slate-950/60 border border-cyan-500/30 rounded-xl">
            <div className="flex items-center gap-1.5 text-cyan-400 text-xs font-bold font-display mb-0.5">
              <Zap className="w-3.5 h-3.5" />
              <span>CHARGE</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Rocket forward to slam enemies off the platform.
            </p>
          </div>
          <div className="p-2.5 bg-slate-950/60 border border-amber-500/30 rounded-xl">
            <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold font-display mb-0.5">
              <Shield className="w-3.5 h-3.5" />
              <span>PARRY</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Time shield to deflect charges backward in stagger.
            </p>
          </div>
          <div className="p-2.5 bg-slate-950/60 border border-rose-500/30 rounded-xl">
            <div className="flex items-center gap-1.5 text-rose-400 text-xs font-bold font-display mb-0.5">
              <Flame className="w-3.5 h-3.5" />
              <span>STOMP</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Crack surrounding hex tiles to destroy footing.
            </p>
          </div>
        </div>

        {/* Match Setup Controls */}
        <div className="w-full bg-slate-950/40 border border-slate-800/80 rounded-xl p-3.5 mb-5 flex flex-col gap-3.5 text-left">
          {/* AI Bot Count */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                OPPONENT COUNT
              </span>
              <span className="text-xs font-mono text-cyan-300 font-bold">{settings.aiCount} Bots</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3].map((count) => (
                <button
                  key={count}
                  onClick={() => onUpdateSettings({ ...settings, aiCount: count })}
                  className={`py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                    settings.aiCount === count
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {count} {count === 1 ? 'Rival (1v1)' : 'Rivals'}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                AI DIFFICULTY
              </span>
              <span className="text-xs font-mono text-amber-300 font-bold uppercase">{settings.difficulty}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'normal', 'hard'] as Difficulty[]).map((diff) => (
                <button
                  key={diff}
                  onClick={() => onUpdateSettings({ ...settings, difficulty: diff })}
                  className={`py-1.5 text-xs font-bold uppercase rounded-lg border transition-all cursor-pointer ${
                    settings.difficulty === diff
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="w-full flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={onStart}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-500/25 transition-all active:scale-[0.98] font-display tracking-wider cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>ENTER ARENA</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onOpenSettings}
              className="flex-1 sm:flex-initial p-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition-all shadow-md cursor-pointer"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={onOpenHelp}
              className="flex-1 sm:flex-initial p-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition-all shadow-md cursor-pointer"
              title="How to Play"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            {onExit && (
              <button
                onClick={onExit}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 py-3 px-4 bg-slate-800/80 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/40 rounded-xl text-slate-300 hover:text-rose-200 transition-all shadow-md cursor-pointer font-display text-xs font-bold"
                title="Return to Hub"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>QUIT TO HUB</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
