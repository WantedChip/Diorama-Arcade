import React, { useState } from 'react';
import { Volume2, Sliders, Shield, Zap, AlertTriangle, RotateCcw, Trash2, Check } from 'lucide-react';
import { useHubStore } from '../hub/store';
import { HubSettings } from '../hub/types';
import { soundFx } from '../hub/soundFx';

export const SettingsForm: React.FC = () => {
  const settings = useHubStore((state) => state.settings);
  const setSettings = useHubStore((state) => state.setSettings);
  const resetSettings = useHubStore((state) => state.resetSettings);
  const clearLocalData = useHubStore((state) => state.clearLocalData);

  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  const handleSliderChange = (
    key: 'masterVolume' | 'sfxVolume' | 'musicVolume',
    value: number
  ) => {
    setSettings({ [key]: value });
  };

  const handleToggle = (key: 'screenShake' | 'reducedMotion' | 'colorblindAssist') => {
    soundFx.playClick(650);
    setSettings({ [key]: !settings[key] });
  };

  const handleQualityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    soundFx.playClick(800);
    setSettings({ graphicsQuality: e.target.value as HubSettings['graphicsQuality'] });
  };

  const handleReset = () => {
    soundFx.playRelayThump();
    resetSettings();
    showNotification('System calibration restored to default baseline.');
  };

  const handleClear = () => {
    if (window.confirm('Erase all local match records, session data, and calibrations? This is irreversible.')) {
      soundFx.playRelayThump();
      clearLocalData();
      showNotification('Local archive wiped. Fresh session initialized.');
    }
  };

  const handleTestAudio = () => {
    soundFx.playEngageChime();
  };

  return (
    <div className="chassis-panel p-6 sm:p-8 max-w-3xl mx-auto border border-[#232b38] bg-[#0e1218]">
      {/* Active notification readout */}
      {notification && (
        <div className="mb-6 p-3 rounded-[4px] border border-[#22c55e]/50 bg-[#22c55e]/10 text-[#86efac] font-mono text-xs flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4" />
            {notification}
          </span>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-[#86efac] hover:text-white uppercase font-bold"
          >
            DISMISS
          </button>
        </div>
      )}

      {/* 1. Acoustic Telemetry (Volume Buses) */}
      <div className="mb-8 border-b border-[#232b38] pb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c]">
              SECTION 01
            </span>
            <span className="text-[#475569]">|</span>
            <h2 className="font-display text-lg font-bold text-[#f1f5f9]">
              Acoustic Gain Levels
            </h2>
          </div>

          <button
            type="button"
            onClick={handleTestAudio}
            className="tactile-btn font-mono text-[10px] py-1 px-2.5"
            title="Play synthetic frequency test"
          >
            <Volume2 className="h-3 w-3 text-[#ff9f1c]" />
            <span>TEST BUS</span>
          </button>
        </div>
        <p className="font-sans text-xs text-[#94a3b8] mb-6">
          Calibrates the Web Audio synthesis bus gain across all four micro-kinetic games.
        </p>

        {/* Master Volume */}
        <div className="mb-5">
          <div className="flex items-center justify-between font-mono text-xs mb-1.5">
            <span className="text-[#f1f5f9] font-semibold">Master Audio Bus</span>
            <span className="text-[#ff9f1c] font-bold">{settings.masterVolume}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={settings.masterVolume}
            onChange={(e) => handleSliderChange('masterVolume', Number(e.target.value))}
            className="chassis-slider"
            aria-label="Master Volume"
          />
        </div>

        {/* SFX Volume */}
        <div className="mb-5">
          <div className="flex items-center justify-between font-mono text-xs mb-1.5">
            <span className="text-[#f1f5f9] font-semibold">Sound Effects (SFX / Physics Impulses)</span>
            <span className="text-[#ff9f1c] font-bold">{settings.sfxVolume}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={settings.sfxVolume}
            onChange={(e) => handleSliderChange('sfxVolume', Number(e.target.value))}
            className="chassis-slider"
            aria-label="SFX Volume"
          />
        </div>

        {/* Music Volume */}
        <div>
          <div className="flex items-center justify-between font-mono text-xs mb-1.5">
            <span className="text-[#f1f5f9] font-semibold">Atmospheric Resonance / Music</span>
            <span className="text-[#ff9f1c] font-bold">{settings.musicVolume}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={settings.musicVolume}
            onChange={(e) => handleSliderChange('musicVolume', Number(e.target.value))}
            className="chassis-slider"
            aria-label="Music Volume"
          />
        </div>
      </div>

      {/* 2. Visual & Simulation Physics Calibrations */}
      <div className="mb-8 border-b border-[#232b38] pb-8">
        <div className="flex items-center gap-2 mb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c]">
            SECTION 02
          </span>
          <span className="text-[#475569]">|</span>
          <h2 className="font-display text-lg font-bold text-[#f1f5f9]">
            Visual & Physical Trauma Engine
          </h2>
        </div>
        <p className="font-sans text-xs text-[#94a3b8] mb-6">
          Toggle hardware acceleration parameters and physical impact camera shake.
        </p>

        {/* Graphics Quality */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 p-3.5 rounded-[6px] border border-[#232b38] bg-[#12161f]">
          <div>
            <div className="font-display text-sm font-bold text-[#f1f5f9]">Renderer Target</div>
            <div className="font-sans text-xs text-[#94a3b8]">Post-processing quality and antialiasing profile</div>
          </div>
          <select
            value={settings.graphicsQuality}
            onChange={handleQualityChange}
            className="bg-[#08090c] border border-[#3a475c] text-[#f1f5f9] font-mono text-xs rounded-[4px] px-3 py-1.5 outline-none cursor-pointer"
          >
            <option value="low">Low (Maximum Framerate)</option>
            <option value="medium">Medium (Standard Balance)</option>
            <option value="high">High (Maximum Precision)</option>
          </select>
        </div>

        {/* Screen Shake Toggle */}
        <div className="flex items-center justify-between gap-4 py-3 border-b border-[#1c232f]">
          <div>
            <div className="font-display text-sm font-bold text-[#f1f5f9]">Kinetic Camera Trauma (Screen Shake)</div>
            <div className="font-sans text-xs text-[#94a3b8]">Violent camera displacement during cannon fire and mech impacts</div>
          </div>
          <button
            type="button"
            onClick={() => handleToggle('screenShake')}
            className={`rocker-toggle ${settings.screenShake ? 'active' : ''}`}
            aria-label="Toggle Screen Shake"
          />
        </div>

        {/* Reduced Motion Toggle */}
        <div className="flex items-center justify-between gap-4 py-3 border-b border-[#1c232f]">
          <div>
            <div className="font-display text-sm font-bold text-[#f1f5f9]">Reduced Motion Profile</div>
            <div className="font-sans text-xs text-[#94a3b8]">Supresses decorative card hover physics and canvas oscillations</div>
          </div>
          <button
            type="button"
            onClick={() => handleToggle('reducedMotion')}
            className={`rocker-toggle ${settings.reducedMotion ? 'active' : ''}`}
            aria-label="Toggle Reduced Motion"
          />
        </div>

        {/* Colorblind Assist Toggle */}
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <div className="font-display text-sm font-bold text-[#f1f5f9]">Colorblind High-Contrast Markers</div>
            <div className="font-sans text-xs text-[#94a3b8]">Enforces alphanumeric indicators alongside state colors</div>
          </div>
          <button
            type="button"
            onClick={() => handleToggle('colorblindAssist')}
            className={`rocker-toggle ${settings.colorblindAssist ? 'active' : ''}`}
            aria-label="Toggle Colorblind Assist"
          />
        </div>
      </div>

      {/* 3. Maintenance & Storage Diagnostics */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ef4444]">
            SECTION 03
          </span>
          <span className="text-[#475569]">|</span>
          <h2 className="font-display text-lg font-bold text-[#f1f5f9]">
            Storage & Baseline Maintenance
          </h2>
        </div>
        <p className="font-sans text-xs text-[#94a3b8] mb-6">
          Client-side persistence is keyed to <code className="text-[#ff9f1c]">diorama-arcade:v1</code> in your browser.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="tactile-btn font-mono text-xs py-2 px-4"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#94a3b8]" />
            <span>RESTORE DEFAULTS</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="tactile-btn tactile-btn-danger font-mono text-xs py-2 px-4"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>ERASE ARCHIVE DATA</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsForm;
