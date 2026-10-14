import React, { useEffect } from 'react';
import { useAppStore } from '../state/appStore';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Home, Crosshair, Shield, Clock, Target, LogOut } from 'lucide-react';
import { audioSystem } from '../game/simulation/AudioSystem';

export const VictoryScreen: React.FC = () => {
  const stats = useAppStore((s) => s.hud.stats);
  const restartBattle = useAppStore((s) => s.restartBattle);
  const setPhase = useAppStore((s) => s.setPhase);
  const onExit = useAppStore((s) => s.onExit);

  useEffect(() => {
    audioSystem.playVictorySting();
    // Confetti cannon
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#38bdf8', '#10b981', '#fef08a'],
      });
    } catch {
      // Ignore
    }
  }, []);

  const accuracy =
    stats.shotsFired > 0
      ? Math.round((stats.shotsHit / stats.shotsFired) * 100)
      : 0;

  const minutes = Math.floor(stats.battleTime / 60);
  const seconds = Math.floor(stats.battleTime % 60);
  const timeFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const handleRestart = () => {
    audioSystem.playUIClick();
    restartBattle();
  };

  const handleSelect = () => {
    audioSystem.playUIClick();
    setPhase('shipSelect');
  };

  const handleMenu = () => {
    audioSystem.playUIClick();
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
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-slate-950/85 backdrop-blur-md select-none">
      <div className="max-w-md w-full bg-slate-900 border border-amber-500/50 rounded-2xl p-6 shadow-2xl text-center relative overflow-hidden">
        {/* Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/20 rounded-full blur-2xl pointer-events-none" />

        {/* Victory Icon */}
        <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center mx-auto mb-3 shadow-[0_0_24px_rgba(245,158,11,0.3)]">
          <Trophy className="w-8 h-8 text-amber-400" />
        </div>

        <h2 className="font-serif text-3xl font-black tracking-widest text-amber-300 uppercase">
          Skirmish Victory!
        </h2>
        <p className="font-mono text-xs text-slate-400 mt-1 uppercase tracking-wider">
          Enemy Flagship Neutralized
        </p>

        {/* Debrief Stats Grid */}
        <div className="my-6 grid grid-cols-2 gap-2.5 text-xs font-mono text-left">
          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] flex items-center gap-1 mb-0.5">
              <Clock className="w-3 h-3 text-sky-400" /> ENGAGEMENT TIME
            </span>
            <span className="font-bold text-slate-200 text-sm">{timeFormatted}</span>
          </div>

          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] flex items-center gap-1 mb-0.5">
              <Target className="w-3 h-3 text-amber-400" /> GUNNERY ACCURACY
            </span>
            <span className="font-bold text-amber-300 text-sm">
              {accuracy}% ({stats.shotsHit}/{stats.shotsFired})
            </span>
          </div>

          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] flex items-center gap-1 mb-0.5">
              <Crosshair className="w-3 h-3 text-rose-400" /> DAMAGE INFLICTED
            </span>
            <span className="font-bold text-rose-400 text-sm">{stats.damageDealt} HP</span>
          </div>

          <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 text-[10px] flex items-center gap-1 mb-0.5">
              <Shield className="w-3 h-3 text-emerald-400" /> DAMAGE SUSTAINED
            </span>
            <span className="font-bold text-emerald-400 text-sm">{stats.damageTaken} HP</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            onClick={handleRestart}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-serif font-bold text-xs tracking-wider transition-colors flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
          >
            <RotateCcw className="w-3.5 h-3.5 fill-slate-950" />
            <span>COMMENCE REMATCH</span>
          </button>

          <button
            onClick={handleSelect}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <Crosshair className="w-3.5 h-3.5 text-amber-400" />
            <span>CHANGE SHIP / CAPTAIN</span>
          </button>

          <button
            onClick={handleMenu}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <Home className="w-3.5 h-3.5 text-slate-400" />
            <span>RETURN TO TITLE</span>
          </button>

          <button
            onClick={handleQuitToHub}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 hover:text-amber-200 border border-amber-500/40 font-mono text-xs tracking-wider transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5 text-amber-400" />
            <span>QUIT TO HUB</span>
          </button>
        </div>
      </div>
    </div>
  );
};
