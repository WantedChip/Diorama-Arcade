import React, { useState } from 'react';
import { Play, Volume2, VolumeX, Radio, Sparkles, Zap, Wind, Eye, Layers, ShieldCheck, ChevronRight, LogOut } from 'lucide-react';
import { soundEngine } from '../audio/SoundEngine';
import { ALL_LEVELS } from '../level/levelData';
import { LevelConfig } from '../types/game';

interface MainMenuProps {
  onStart: (selectedLevelIndex?: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onExit?: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStart,
  isMuted,
  onToggleMute,
  onExit,
}) => {
  const [selectedLevelIdx, setSelectedLevelIdx] = useState(0);
  const selectedLevel = ALL_LEVELS[selectedLevelIdx];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-neutral-950/85 backdrop-blur-2xl p-4 sm:p-6 overflow-y-auto font-sans">
      <div className="relative w-full max-w-3xl bg-neutral-950/95 border border-neutral-800 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 sm:p-9 flex flex-col gap-6">
        {/* Futuristic Classified Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-cyan-950/70 border border-cyan-400/50 flex items-center justify-center text-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)]">
              <Radio className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-400 font-display">
                <span>Classified Operations</span>
                <span>·</span>
                <span>3 Tactical Sectors</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">
                Phantom Protocol: Micro-Stealth
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playUIClick();
              onToggleMute();
            }}
            className="flex items-center gap-2 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/80 text-neutral-300 hover:text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-md"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
            <span>{isMuted ? 'Muted' : 'Audio On'}</span>
          </button>
        </div>

        {/* Level Select Selector Grid */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-display flex items-center gap-2">
              <Layers className="w-4 h-4 text-cyan-400" />
              <span>Select Operation Sector</span>
            </h2>
            <span className="text-xs text-neutral-500 font-mono-numbers">
              Sector {selectedLevelIdx + 1} of {ALL_LEVELS.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {ALL_LEVELS.map((lvl, idx) => {
              const isSelected = idx === selectedLevelIdx;
              return (
                <button
                  key={lvl.id}
                  onClick={() => {
                    soundEngine.playUIClick();
                    setSelectedLevelIdx(idx);
                  }}
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-400/80 shadow-[0_0_20px_rgba(6,182,212,0.25)]'
                      : 'bg-neutral-900/60 border-neutral-800/80 hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] font-bold tracking-widest text-cyan-400 uppercase font-display">
                      Level 0{idx + 1}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                        idx === 0
                          ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                          : idx === 1
                          ? 'bg-amber-950/80 text-amber-400 border border-amber-500/30'
                          : 'bg-rose-950/80 text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {idx === 0 ? 'Standard' : idx === 1 ? 'Advanced' : 'Expert'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-neutral-100 font-display leading-tight">{lvl.name}</h3>
                    <p className="text-[11px] text-neutral-400 mt-1 line-clamp-1">{lvl.codename}</p>
                  </div>

                  <div className="text-[10px] text-neutral-500 border-t border-neutral-800/60 pt-1.5 flex items-center justify-between">
                    <span>{lvl.guardsConfig.length} Sentries</span>
                    <span>{lvl.vents.length} Vents</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Mission Dossier */}
        <div className="bg-neutral-900/50 border border-neutral-800/80 rounded-2xl p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-cyan-400 uppercase font-display">
              {selectedLevel.codename}
            </span>
            <span className="text-neutral-400">Target Asset: <strong className="text-amber-400">{selectedLevel.objectiveName}</strong></span>
          </div>
          <p className="text-sm text-neutral-300 leading-relaxed">
            {selectedLevel.briefing}
          </p>
        </div>

        {/* Tactical Features Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex flex-col gap-1.5 hover:border-cyan-500/40 transition-colors">
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold font-display">
              <Eye className="w-4 h-4" />
              <span>Vision Cones</span>
            </div>
            <p className="text-xs text-neutral-400 leading-normal">
              Cyan is standard patrol. Amber indicates investigation. Red triggers an alert pursuit!
            </p>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex flex-col gap-1.5 hover:border-amber-500/40 transition-colors">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold font-display">
              <Sparkles className="w-4 h-4" />
              <span>Marble Acoustics</span>
            </div>
            <p className="text-xs text-neutral-400 leading-normal">
              Running on polished marble radiates noise ripples that guards investigate.
            </p>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex flex-col gap-1.5 hover:border-yellow-500/40 transition-colors">
            <div className="flex items-center gap-2 text-yellow-400 text-xs font-bold font-display">
              <Zap className="w-4 h-4" />
              <span>Grid Sabotage</span>
            </div>
            <p className="text-xs text-neutral-400 leading-normal">
              Cut circuit sub-panels to plunge corridors into dark shadow, reducing guard view range.
            </p>
          </div>

          <div className="bg-neutral-900/60 border border-neutral-800/80 p-3.5 rounded-2xl flex flex-col gap-1.5 hover:border-emerald-500/40 transition-colors">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold font-display">
              <Wind className="w-4 h-4" />
              <span>Air Vent Traversal</span>
            </div>
            <p className="text-xs text-neutral-400 leading-normal">
              Slip into ventilation grates to bypass fortified checkpoints and disappear cleanly.
            </p>
          </div>
        </div>

        {/* Action Controls & Start Button */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-800/80 flex-wrap">
          <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-400">
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-neutral-200 font-mono">WASD</kbd>
            <span>Move</span>
            <span>·</span>
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-neutral-200 font-mono">Shift</kbd>
            <span>Sprint</span>
            <span>·</span>
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-neutral-200 font-mono">E</kbd>
            <span>Interact</span>
            <span>·</span>
            <kbd className="px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-neutral-200 font-mono">Q / Click</kbd>
            <span>Decoy</span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {onExit && (
              <button
                onClick={() => {
                  soundEngine.playUIClick();
                  onExit();
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-neutral-700 hover:border-neutral-500 bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 hover:text-white text-sm font-semibold transition-all cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-cyan-400" />
                <span>Quit to Hub</span>
              </button>
            )}

            <button
              onClick={() => {
                soundEngine.playUIClick();
                onStart(selectedLevelIdx);
              }}
              className="flex items-center gap-2 px-7 py-3 bg-cyan-400 hover:bg-cyan-300 text-neutral-950 font-extrabold rounded-xl shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all cursor-pointer text-sm font-display tracking-wide"
            >
              <Play className="w-4 h-4 fill-neutral-950" />
              <span>Deploy to Sector {selectedLevelIdx + 1}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
