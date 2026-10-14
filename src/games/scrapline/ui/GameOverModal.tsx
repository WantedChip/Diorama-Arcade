import React, { useEffect } from 'react';
import { HUDState } from '../types/game';
import { Trophy, Skull, RotateCcw, Home, Award, Zap, Shield, Sparkles, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { soundManager } from '../audio/SoundManager';

interface GameOverModalProps {
  isVictory: boolean;
  hud: HUDState;
  onRematch: () => void;
  onQuit: () => void;
  onExit?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isVictory,
  hud,
  onRematch,
  onQuit,
  onExit,
}) => {
  useEffect(() => {
    if (isVictory) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#06b6d4', '#22d3ee', '#f59e0b', '#ffffff'],
      });
    }
  }, [isVictory]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-neutral-950/85 backdrop-blur-md select-none font-['Chakra_Petch',sans-serif]">
      <div className="w-full max-w-lg bg-neutral-900/95 border border-neutral-800 rounded-xl p-8 shadow-2xl relative overflow-hidden flex flex-col gap-6">
        {/* Glow ambient background */}
        <div
          className={`absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl pointer-events-none ${
            isVictory ? 'bg-cyan-500/20' : 'bg-red-500/15'
          }`}
        />

        {/* Header Banner */}
        <div className="text-center relative">
          <div className="inline-flex items-center justify-center p-3 rounded-full mb-3 bg-neutral-950 border border-neutral-800">
            {isVictory ? (
              <Trophy className="w-8 h-8 text-amber-400 drop-shadow-[0_0_15px_rgba(245,158,11,0.5)]" />
            ) : (
              <Skull className="w-8 h-8 text-red-400" />
            )}
          </div>

          <h2
            className={`text-3xl md:text-4xl font-black uppercase tracking-tight font-mono ${
              isVictory ? 'text-cyan-400 drop-shadow-[0_0_20px_rgba(6,182,212,0.4)]' : 'text-red-500'
            }`}
          >
            {isVictory ? 'Derby Victory!' : 'Derby Defeat'}
          </h2>

          <div className="text-xs font-bold uppercase tracking-widest text-neutral-400 mt-1">
            {isVictory
              ? hud.isSuddenDeath
                ? 'Sudden Death Winner'
                : 'Scrapyard Haul Master'
              : hud.isSuddenDeath
              ? 'Lost In Overtime'
              : 'Out-Hauled by Rival Tug'}
          </div>
        </div>

        {/* Score Board Comparison */}
        <div className="grid grid-cols-2 gap-3 p-4 bg-neutral-950/80 rounded-lg border border-neutral-800">
          <div className="flex flex-col items-center border-r border-neutral-800 pr-3">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">Player</span>
            <span className="text-4xl font-black font-mono text-cyan-300 mt-1">{hud.playerScore}</span>
            <span className="text-[10px] text-neutral-400 font-mono mt-0.5">PTS</span>
          </div>

          <div className="flex flex-col items-center pl-3">
            <span className="text-xs font-bold uppercase tracking-wider text-orange-400">Rival AI</span>
            <span className="text-4xl font-black font-mono text-orange-400 mt-1">{hud.aiScore}</span>
            <span className="text-[10px] text-neutral-400 font-mono mt-0.5">PTS</span>
          </div>
        </div>

        {/* Match Statistics Breakdown */}
        <div className="flex flex-col gap-2 bg-neutral-950/40 p-3.5 rounded-lg border border-neutral-800/80 text-xs">
          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">Match Record</span>
          
          <div className="flex items-center justify-between text-neutral-300">
            <span className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-cyan-400" />
              <span>Cargo Pods Crushed:</span>
            </span>
            <span className="font-mono font-bold text-neutral-100">{hud.stats.playerCargoScored}</span>
          </div>

          <div className="flex items-center justify-between text-neutral-300">
            <span className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Tether Steals & Intercepts:</span>
            </span>
            <span className="font-mono font-bold text-neutral-100">{hud.stats.steals}</span>
          </div>

          <div className="flex items-center justify-between text-neutral-300">
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-red-400" />
              <span>High-Impact Bumper Rams:</span>
            </span>
            <span className="font-mono font-bold text-neutral-100">{hud.stats.hardHits}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              soundManager.playClick();
              onRematch();
            }}
            className="flex-1 py-3 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/40 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Rematch</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onQuit();
            }}
            className="py-3 px-5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>

          {onExit && (
            <button
              onClick={() => {
                soundManager.playClick();
                onExit();
              }}
              className="py-3 px-5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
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
