import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, Skull, RotateCcw, Home, Clock, Zap, Shield, Flame, ArrowLeft } from 'lucide-react';
import { BattleStats } from '../types/game';

interface GameOverModalProps {
  isVictory: boolean;
  stats: BattleStats;
  onRestart: () => void;
  onHome: () => void;
  onExit?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isVictory,
  stats,
  onRestart,
  onHome,
  onExit,
}) => {
  useEffect(() => {
    if (isVictory) {
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#38bdf8', '#fbbf24', '#f43f5e', '#a855f7'],
        });
      } catch {
        // Confetti fallback
      }
    }
  }, [isVictory]);

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 z-30 select-none animate-in fade-in duration-200">
      <div className="max-w-md w-full bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col items-center text-center relative overflow-hidden">
        {/* Glow backdrop */}
        <div
          className={`absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full blur-3xl pointer-events-none ${
            isVictory ? 'bg-cyan-500/20' : 'bg-rose-500/20'
          }`}
        />

        {/* Icon banner */}
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border shadow-xl ${
            isVictory
              ? 'bg-amber-500/10 border-amber-400/40 text-amber-400'
              : 'bg-rose-500/10 border-rose-400/40 text-rose-400'
          }`}
        >
          {isVictory ? <Trophy className="w-8 h-8" /> : <Skull className="w-8 h-8" />}
        </div>

        {/* Heading */}
        <h2
          className={`text-3xl sm:text-4xl font-black font-display tracking-wider ${
            isVictory
              ? 'text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-500'
              : 'text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-red-300 to-rose-600'
          }`}
        >
          {isVictory ? 'ARENA CHAMPION' : 'FALLEN TO ABYSS'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 mb-6">
          {isVictory
            ? 'All rival mechs eliminated. You control the remaining hex platform.'
            : 'Your mech was knocked off the platform into the endless void.'}
        </p>

        {/* Battle Stats Grid */}
        <div className="w-full bg-slate-950/60 border border-slate-800 rounded-xl p-4 mb-6 grid grid-cols-2 gap-3 text-left">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Duration</span>
              <span className="text-sm font-bold text-slate-200 font-mono tabular-nums">
                {stats.duration.toFixed(1)}s
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Zap className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Rivals KO'd</span>
              <span className="text-sm font-bold text-slate-200 font-mono tabular-nums">
                {stats.eliminations}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-blue-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Parries Landed</span>
              <span className="text-sm font-bold text-slate-200 font-mono tabular-nums">
                {stats.parriesLanded}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-rose-400 shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">Tiles Collapsed</span>
              <span className="text-sm font-bold text-slate-200 font-mono tabular-nums">
                {stats.tilesDestroyed}
              </span>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="w-full flex items-center gap-3">
          <button
            onClick={onRestart}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-all active:scale-[0.98] font-display text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>PLAY AGAIN</span>
          </button>
          <button
            onClick={onHome}
            className="p-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition-all shadow-md cursor-pointer"
            title="Return to Menu"
          >
            <Home className="w-5 h-5" />
          </button>
          {onExit && (
            <button
              onClick={onExit}
              className="py-3 px-4 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 rounded-xl text-rose-200 hover:text-white font-bold text-xs tracking-wider transition-all shadow-md cursor-pointer flex items-center gap-1.5"
              title="Return to Hub"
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
