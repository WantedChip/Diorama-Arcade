import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Sliders, X, RotateCcw, Play, Sun, Moon } from 'lucide-react';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';
import type { GameId } from '../hub/types';

interface HardwareTopBezelProps {
  onJumpToSpecimen?: (gameId: GameId) => void;
  activeGameTitle?: string;
  isCartridgeActive?: boolean;
}

export const HardwareTopBezel: React.FC<HardwareTopBezelProps> = ({
  activeGameTitle,
  isCartridgeActive = false,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const settings = useHubStore((state) => state.settings);
  const setSettings = useHubStore((state) => state.setSettings);
  const resetSettings = useHubStore((state) => state.resetSettings);
  const lastVolumeRef = useRef<number>(settings.masterVolume > 0 ? settings.masterVolume : 80);

  // Close drawer on Esc key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        soundFx.playClick(600);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  // Keep track of non-zero masterVolume for un-muting
  useEffect(() => {
    if (settings.masterVolume > 0) {
      lastVolumeRef.current = settings.masterVolume;
    }
  }, [settings.masterVolume]);

  const isMuted = settings.masterVolume === 0;
  const isLight = settings.theme === 'light';

  const handleToggleTheme = () => {
    const nextTheme = isLight ? 'dark' : 'light';
    setSettings({ theme: nextTheme });
    soundFx.playToggle(!isLight);
  };

  const handleToggleMute = () => {
    if (isMuted) {
      const restore = lastVolumeRef.current || 80;
      setSettings({ masterVolume: restore });
      soundFx.playToggle(true);
    } else {
      setSettings({ masterVolume: 0 });
      soundFx.playToggle(false);
    }
  };

  const handleToggleDrawer = () => {
    soundFx.playRelayThump();
    setDrawerOpen((prev) => !prev);
  };

  return (
    <header className="machined-top-bezel">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Left: Brandmark */}
        <div className="flex items-center gap-2 select-none">
          <span className="status-led" />
          <a
            href="#/"
            onClick={() => soundFx.playClick()}
            className="font-display font-extrabold text-sm sm:text-base tracking-wider text-[var(--text-primary)] hover:text-[var(--amber-core)] transition-colors flex items-center gap-1.5"
          >
            <span>DIORAMA ARCADE</span>
            <span className="text-[var(--text-stencil)] font-mono text-[11px] font-normal hidden sm:inline">
              // SYS.REV.01
            </span>
          </a>
        </div>

        {/* Right: Active Game Title (if running) & Action Toggles */}
        <div className="flex items-center gap-2">
          {isCartridgeActive && activeGameTitle && (
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--amber-bright)] mr-2 hidden sm:flex">
              <span className="status-led" />
              <span className="font-bold tracking-wider">{activeGameTitle}</span>
            </div>
          )}

          {/* Quick Chassis Finish / Theme Toggle */}
          <button
            type="button"
            onClick={handleToggleTheme}
            onMouseEnter={() => soundFx.playHoverTick()}
            className={`btn-hardware text-xs py-1.5 px-2.5 ${isLight ? 'active' : ''}`}
            title={isLight ? 'Switch to Dark Carbon Finish' : 'Switch to Light Aluminum Finish'}
            aria-label={isLight ? 'Switch to Dark Carbon Finish' : 'Switch to Light Aluminum Finish'}
          >
            {isLight ? (
              <Sun className="w-3.5 h-3.5 text-[var(--amber-core)]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--cyan-sonar)]" />
            )}
            <span className="font-mono text-[11px]">
              {isLight ? 'LIGHT' : 'DARK'}
            </span>
          </button>

          {/* Quick Mute Toggle */}
          <button
            type="button"
            onClick={handleToggleMute}
            onMouseEnter={() => soundFx.playHoverTick()}
            className={`btn-hardware text-xs py-1.5 px-2.5 ${isMuted ? 'danger' : ''}`}
            title={isMuted ? 'Unmute Sound' : 'Mute Master Audio'}
            aria-label={isMuted ? 'Unmute Sound' : 'Mute Master Audio'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="font-mono text-[11px] hidden sm:inline">
              {isMuted ? 'MUTED' : `${settings.masterVolume}%`}
            </span>
          </button>

          {/* Calibrate / Settings Drawer Button */}
          <button
            type="button"
            onClick={handleToggleDrawer}
            onMouseEnter={() => soundFx.playHoverTick()}
            className={`btn-hardware text-xs py-1.5 px-3 ${drawerOpen ? 'active' : ''}`}
            aria-expanded={drawerOpen}
            aria-label="Hardware Calibration Drawer"
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--amber-core)]" />
            <span className="font-mono text-[11px] font-bold">
              {drawerOpen ? 'CLOSE' : 'CALIBRATE'}
            </span>
          </button>
        </div>
      </div>

      {/* Slide-down Hardware Calibration Drawer */}
      {drawerOpen && (
        <div className="calibration-drawer">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-2">
                <span className="stencil-badge">SYS.CALIBRATION</span>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Hardware Potentiometers & Sensory Dampeners
                </h2>
              </div>
              <button
                type="button"
                onClick={handleToggleDrawer}
                className="text-[var(--text-stencil)] hover:text-[var(--text-primary)] transition-colors p-1"
                aria-label="Close Calibration Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Calibration Controls Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Audio Potentiometers */}
              <div className="space-y-4 bg-[var(--bg-recessed)] p-4 rounded border border-[var(--border-hairline)]">
                <div className="text-[11px] font-mono font-bold text-[var(--amber-core)] uppercase tracking-wider flex items-center justify-between">
                  <span>Acoustic Gain Levels</span>
                  <span className="text-[10px] text-[var(--text-stencil)]">[ANALOG POT]</span>
                </div>

                {/* Master Volume Slider */}
                <div>
                  <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)]">Master Hardware Volume</span>
                    <span className="text-[var(--amber-bright)] font-bold">{settings.masterVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={settings.masterVolume}
                    onChange={(e) => setSettings({ masterVolume: Number(e.target.value) })}
                    className="hardware-slider-track"
                    aria-label="Master Volume"
                  />
                </div>

                {/* SFX Volume Slider */}
                <div>
                  <div className="flex justify-between items-center text-xs font-mono mb-1.5">
                    <span className="text-[var(--text-secondary)]">Procedural SFX Channel</span>
                    <span className="text-[var(--amber-bright)] font-bold">{settings.sfxVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={settings.sfxVolume}
                    onChange={(e) => setSettings({ sfxVolume: Number(e.target.value) })}
                    className="hardware-slider-track"
                    aria-label="SFX Volume"
                  />
                </div>

                {/* Test Relay Audio Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => soundFx.playTestTone()}
                    className="btn-hardware w-full text-xs py-2 justify-center"
                  >
                    <Play className="w-3 h-3 text-[var(--emerald-nominal)]" />
                    <span>TEST RELAY AUDIO FEEDBACK</span>
                  </button>
                </div>
              </div>

              {/* Kinetic & Motion Dampeners */}
              <div className="space-y-4 bg-[var(--bg-recessed)] p-4 rounded border border-[var(--border-hairline)]">
                <div className="text-[11px] font-mono font-bold text-[var(--amber-core)] uppercase tracking-wider flex items-center justify-between">
                  <span>Inertia & Optics</span>
                  <span className="text-[10px] text-[var(--text-stencil)]">[SAFETY INTERLOCKS]</span>
                </div>

                {/* Chassis Finish / Theme Toggle */}
                <div className="flex items-center justify-between pt-1 border-b border-[var(--border-hairline)] pb-3">
                  <div>
                    <div className="font-mono text-xs text-[var(--text-primary)] font-medium">
                      Chassis Hardware Finish
                    </div>
                    <div className="font-sans text-[11px] text-[var(--text-stencil)]">
                      {isLight
                        ? 'Anodized Silver Aluminum Finish'
                        : 'Deep Space Dark Carbon Void Finish'}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isLight}
                    onClick={handleToggleTheme}
                    className={`hardware-toggle-switch ${isLight ? 'active' : ''}`}
                    aria-label="Toggle Light Finish"
                  >
                    <span className="hardware-toggle-switch-pin" />
                  </button>
                </div>

                {/* Screen Shake Toggle */}
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <div className="font-mono text-xs text-[var(--text-primary)] font-medium">
                      Pneumatic Screen Shake
                    </div>
                    <div className="font-sans text-[11px] text-[var(--text-stencil)]">
                      Simulates physical chassis vibration during heavy impacts
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.screenShake}
                    onClick={() => {
                      const next = !settings.screenShake;
                      setSettings({ screenShake: next });
                      soundFx.playToggle(next);
                    }}
                    className={`hardware-toggle-switch ${settings.screenShake ? 'active' : ''}`}
                    aria-label="Toggle Screen Shake"
                  >
                    <span className="hardware-toggle-switch-pin" />
                  </button>
                </div>

                {/* Reduced Motion Toggle */}
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <div className="font-mono text-xs text-[var(--text-primary)] font-medium">
                      Reduced Motion Vectoring
                    </div>
                    <div className="font-sans text-[11px] text-[var(--text-stencil)]">
                      Locks oscilloscopes to static snapshots and halts rapid camera drifts
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.reducedMotion}
                    onClick={() => {
                      const next = !settings.reducedMotion;
                      setSettings({ reducedMotion: next });
                      soundFx.playToggle(next);
                    }}
                    className={`hardware-toggle-switch ${settings.reducedMotion ? 'active' : ''}`}
                    aria-label="Toggle Reduced Motion"
                  >
                    <span className="hardware-toggle-switch-pin" />
                  </button>
                </div>

                {/* Factory Reset */}
                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <span className="text-[10px] font-mono text-[var(--text-stencil)]">
                    SCHEMA: diorama-arcade:v1
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundFx.playRelayThump();
                      resetSettings();
                    }}
                    className="btn-hardware text-[10px] py-1 px-2 text-[var(--text-secondary)]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>RESTORE FACTORY CALIBRATION</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default HardwareTopBezel;
