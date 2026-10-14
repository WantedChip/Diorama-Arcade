import React, { useState } from 'react';
import { AIDifficulty } from '../types/game';
import { Play, Volume2, VolumeX, Shield, Award, HelpCircle, Flame, Magnet, ArrowLeft } from 'lucide-react';
import { soundManager } from '../audio/SoundManager';

interface MainMenuProps {
  onStartMatch: (difficulty: AIDifficulty) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  currentDifficulty: AIDifficulty;
  onSelectDifficulty: (diff: AIDifficulty) => void;
  onExit?: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartMatch,
  isMuted,
  onToggleMute,
  currentDifficulty,
  onSelectDifficulty,
  onExit,
}) => {
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  const handleStart = () => {
    soundManager.init();
    soundManager.playClick();
    onStartMatch(currentDifficulty);
  };

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-6 bg-neutral-950/85 backdrop-blur-md select-none font-['Chakra_Petch',sans-serif]">
      <div className="w-full max-w-xl bg-neutral-900/95 border border-neutral-800 rounded-xl p-8 shadow-2xl relative overflow-hidden">
        {/* Background mechanical accents */}
        <div className="absolute -top-16 -right-16 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header / Title */}
        <div className="text-center mb-8 relative">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-400 mb-2">
            <Magnet className="w-4 h-4" />
            <span>Industrial Hover Tug Derby</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-neutral-100 font-mono">
            Scrapline
          </h1>
          <div className="text-lg md:text-xl font-bold tracking-widest text-amber-400 uppercase mt-0.5">
            Magnet Rodeo
          </div>
          <p className="text-xs text-neutral-400 mt-2 max-w-md mx-auto">
            Latch drifting scrap pods, grapple rivals in high-impact tug-of-war, and haul cargo into your scoring crusher.
          </p>
        </div>

        {/* Content Tabs: Play vs How to Play */}
        {!showHowToPlay ? (
          <div className="flex flex-col gap-6">
            {/* AI Difficulty Selector */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold tracking-wider text-neutral-400 uppercase">
                Opponent AI Skill
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['easy', 'normal', 'veteran'] as AIDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => {
                      soundManager.playClick();
                      onSelectDifficulty(diff);
                    }}
                    className={`py-2 px-3 rounded-md text-xs font-bold uppercase tracking-wider transition-all border ${
                      currentDifficulty === diff
                        ? 'bg-cyan-500 text-neutral-950 border-cyan-400 shadow-md shadow-cyan-900/40'
                        : 'bg-neutral-800/80 text-neutral-300 border-neutral-700 hover:border-neutral-600 hover:bg-neutral-800'
                    }`}
                  >
                    {diff === 'veteran' ? 'Veteran' : diff === 'normal' ? 'Standard' : 'Rookie'}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Rules / Cargo Preview */}
            <div className="grid grid-cols-3 gap-2 p-3 bg-neutral-950/60 rounded-lg border border-neutral-800/80 text-center">
              <div className="flex flex-col items-center">
                <span className="w-2.5 h-2.5 rounded bg-slate-400 mb-1" />
                <span className="text-[11px] font-bold text-neutral-200">Light Scrap</span>
                <span className="text-[10px] text-cyan-400 font-mono font-bold">+1 PT · Fast</span>
              </div>
              <div className="flex flex-col items-center border-x border-neutral-800">
                <span className="w-2.5 h-2.5 rounded bg-amber-400 mb-1" />
                <span className="text-[11px] font-bold text-neutral-200">Gold Cell</span>
                <span className="text-[10px] text-amber-400 font-mono font-bold">+2 PTS · Drift</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="w-2.5 h-2.5 rounded bg-cyan-400 mb-1" />
                <span className="text-[11px] font-bold text-neutral-200">Heavy Core</span>
                <span className="text-[10px] text-cyan-300 font-mono font-bold">+3 PTS · Heavy</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleStart}
                className="w-full py-3.5 px-6 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-neutral-950 font-black uppercase tracking-wider text-base flex items-center justify-center gap-2 shadow-xl shadow-cyan-950/50 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Launch Derby Match</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setShowHowToPlay(true);
                  }}
                  className="flex-1 py-2 px-3 rounded-md bg-neutral-800 border border-neutral-700 hover:border-neutral-500 text-xs font-bold text-neutral-300 hover:text-white uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>How To Play</span>
                </button>

                <button
                  onClick={onToggleMute}
                  className="py-2 px-3 rounded-md bg-neutral-800 border border-neutral-700 hover:border-neutral-500 text-xs font-bold text-neutral-300 hover:text-white uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5 text-neutral-300" />}
                  <span>{isMuted ? 'Muted' : 'Audio On'}</span>
                </button>

                {onExit && (
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onExit();
                    }}
                    className="py-2 px-3 rounded-md bg-neutral-800 hover:bg-rose-500/20 border border-neutral-700 hover:border-rose-500/40 text-xs font-bold text-neutral-300 hover:text-rose-200 uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    title="Quit to Hub"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Quit to Hub</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* How to Play View */
          <div className="flex flex-col gap-4 text-xs text-neutral-300">
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 p-2.5 rounded bg-neutral-950/60 border border-neutral-800">
                <div className="p-1 rounded bg-cyan-950 text-cyan-400 font-mono font-bold">01</div>
                <div>
                  <strong className="text-neutral-100 uppercase tracking-wide block">Drive & Steer</strong>
                  <span>Use <kbd className="px-1 py-0.5 rounded bg-neutral-800 text-[10px] font-mono">WASD</kbd> or Arrow Keys. Build momentum and steer your heavy hover tug.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded bg-neutral-950/60 border border-neutral-800">
                <div className="p-1 rounded bg-cyan-950 text-cyan-400 font-mono font-bold">02</div>
                <div>
                  <strong className="text-neutral-100 uppercase tracking-wide block">Fire & Latch Magnet</strong>
                  <span>Press <kbd className="px-1 py-0.5 rounded bg-neutral-800 text-[10px] font-mono">SPACE</kbd> when facing cargo to fire the tether. Drag it into your <strong className="text-cyan-400">Blue Bay (West)</strong>.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-2.5 rounded bg-neutral-950/60 border border-neutral-800">
                <div className="p-1 rounded bg-amber-950 text-amber-400 font-mono font-bold">03</div>
                <div>
                  <strong className="text-neutral-100 uppercase tracking-wide block">Tug-Of-War & Ramming</strong>
                  <span>If both tugs tether the same cargo, a tug-of-war starts! Ram rival cargo hard to snap their cable, or press <kbd className="px-1 py-0.5 rounded bg-neutral-800 text-[10px] font-mono">SHIFT</kbd> to Boost and win the pull.</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                soundManager.playClick();
                setShowHowToPlay(false);
              }}
              className="mt-2 py-2 px-4 rounded bg-neutral-800 border border-neutral-700 hover:border-neutral-500 font-bold uppercase tracking-wider text-neutral-200 transition-colors cursor-pointer"
            >
              Back to Menu
            </button>
          </div>
        )}

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-500 font-mono">
          <span>First to 7 Points · 90s Clock · Sudden Death</span>
          <span>v0.1.0</span>
        </div>
      </div>
    </div>
  );
};
