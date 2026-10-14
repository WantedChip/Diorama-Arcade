import React from 'react';
import { GameSettings, AIDifficulty } from '../types/game';
import { X, Volume2, Camera, Shield } from 'lucide-react';
import { soundManager } from '../audio/SoundManager';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-6 bg-neutral-950/85 backdrop-blur-md select-none font-['Chakra_Petch',sans-serif]">
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-2xl flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-xl font-bold uppercase tracking-wider text-neutral-100 font-mono">
              Derby Settings
            </h2>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1 rounded hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Sliders & Controls */}
        <div className="flex flex-col gap-4 text-xs text-neutral-300">
          {/* Master Volume */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-neutral-300">Master Volume</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.masterVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onUpdateSettings({ masterVolume: val });
                soundManager.setVolumes(val, settings.sfxVolume);
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-neutral-300">SFX Volume</span>
              <span className="font-mono text-cyan-400">{Math.round(settings.sfxVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.sfxVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                onUpdateSettings({ sfxVolume: val });
                soundManager.setVolumes(settings.masterVolume, val);
              }}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Camera Shake */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-neutral-300">
                <Camera className="w-3.5 h-3.5 text-neutral-400" />
                <span>Impact Camera Shake</span>
              </span>
              <span className="font-mono text-cyan-400">{Math.round(settings.cameraShake * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={settings.cameraShake}
              onChange={(e) => onUpdateSettings({ cameraShake: parseFloat(e.target.value) })}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* AI Difficulty */}
          <div className="flex flex-col gap-2 pt-2 border-t border-neutral-800">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-neutral-300">
              <Shield className="w-3.5 h-3.5 text-neutral-400" />
              <span>AI Opponent Level</span>
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['easy', 'normal', 'veteran'] as AIDifficulty[]).map((diff) => (
                <button
                  key={diff}
                  onClick={() => {
                    soundManager.playClick();
                    onUpdateSettings({ difficulty: diff });
                  }}
                  className={`py-2 px-3 rounded text-xs font-bold uppercase tracking-wider transition-all border ${
                    settings.difficulty === diff
                      ? 'bg-cyan-500 text-neutral-950 border-cyan-400'
                      : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                  }`}
                >
                  {diff === 'veteran' ? 'Veteran' : diff === 'normal' ? 'Standard' : 'Rookie'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Done Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="w-full py-2.5 px-4 rounded-md bg-cyan-500 hover:bg-cyan-400 text-neutral-950 font-bold uppercase tracking-wider text-sm transition-all cursor-pointer mt-2"
        >
          Save & Close
        </button>
      </div>
    </div>
  );
};
