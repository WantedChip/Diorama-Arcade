import React from 'react';
import { X, Volume2, Sparkles, Cpu, Users } from 'lucide-react';
import { Difficulty, GameSettings } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (settings: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 z-40 select-none animate-in fade-in duration-150">
      <div className="max-w-md w-full bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-6 flex flex-col relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
          <h3 className="text-xl font-black text-slate-100 font-display tracking-wider">
            GAME SETTINGS
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-col gap-4 text-left">
          {/* Master Volume */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                MASTER AUDIO
              </span>
              <span className="font-mono text-cyan-300">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.masterVolume}
              onChange={(e) =>
                onUpdateSettings({ ...settings, masterVolume: parseFloat(e.target.value) })
              }
              className="w-full accent-cyan-400 bg-slate-800 rounded-lg h-1.5 cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                SFX VOLUME
              </span>
              <span className="font-mono text-amber-300">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.sfxVolume}
              onChange={(e) =>
                onUpdateSettings({ ...settings, sfxVolume: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-400 bg-slate-800 rounded-lg h-1.5 cursor-pointer"
            />
          </div>

          {/* Screen Shake */}
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-rose-400" />
                CAMERA SHAKE
              </span>
              <span className="font-mono text-rose-300">
                {Math.round(settings.cameraShake * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1.5"
              step="0.1"
              value={settings.cameraShake}
              onChange={(e) =>
                onUpdateSettings({ ...settings, cameraShake: parseFloat(e.target.value) })
              }
              className="w-full accent-rose-400 bg-slate-800 rounded-lg h-1.5 cursor-pointer"
            />
          </div>

          {/* Bot Count */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                RIVALS (1-3)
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
                  {count} {count === 1 ? 'Bot' : 'Bots'}
                </button>
              ))}
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-400" />
                DIFFICULTY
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

        {/* Footer */}
        <button
          onClick={onClose}
          className="mt-6 w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-200 font-semibold text-xs transition-all cursor-pointer"
        >
          APPLY & CLOSE
        </button>
      </div>
    </div>
  );
};
