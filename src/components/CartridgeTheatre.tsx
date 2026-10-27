import React, { useEffect, useState, useRef } from 'react';
import { Volume2, VolumeX, Sliders, LogOut, X, Play, RotateCcw, Sun, Moon } from 'lucide-react';
import { GameDefinition, GameId, HubGameEvent, HubSettings } from '../hub/types';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';
import { GameHost } from './GameHost';

interface CartridgeTheatreProps {
  game: GameDefinition;
  onEject: () => void;
  onGameEvent?: (event: HubGameEvent) => void;
}

export const CartridgeTheatre: React.FC<CartridgeTheatreProps> = ({
  game,
  onEject,
  onGameEvent,
}) => {
  const settings = useHubStore((state) => state.settings);
  const setSettings = useHubStore((state) => state.setSettings);
  const resetSettings = useHubStore((state) => state.resetSettings);

  const [calibrating, setCalibrating] = useState(false);
  const [bezelVisible, setBezelVisible] = useState(true);
  const hideTimeoutRef = useRef<number | null>(null);
  const lastVolumeRef = useRef<number>(settings.masterVolume > 0 ? settings.masterVolume : 80);

  // Suppress body scroll on mount, restore on unmount
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Global Esc key listener for clean ejection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (calibrating) {
          setCalibrating(false);
          soundFx.playClick(600);
        } else {
          handleEject();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [calibrating, onEject]);

  // Auto-dim bezel after 3.5s of no pointer movement unless calibration drawer is open
  const showBezelTemporarily = () => {
    setBezelVisible(true);
    if (hideTimeoutRef.current) {
      window.clearTimeout(hideTimeoutRef.current);
    }
    if (!calibrating) {
      hideTimeoutRef.current = window.setTimeout(() => {
        setBezelVisible(false);
      }, 3500);
    }
  };

  useEffect(() => {
    showBezelTemporarily();
    return () => {
      if (hideTimeoutRef.current) window.clearTimeout(hideTimeoutRef.current);
    };
  }, [calibrating]);

  const handleEject = () => {
    soundFx.playRelayThump();
    onEject();
  };

  const isMuted = settings.masterVolume === 0;
  const isLight = settings.theme === 'light';

  const handleToggleTheme = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextTheme = isLight ? 'dark' : 'light';
    setSettings({ theme: nextTheme });
    soundFx.playToggle(!isLight);
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isMuted) {
      const restore = lastVolumeRef.current || 80;
      setSettings({ masterVolume: restore });
      soundFx.playToggle(true);
    } else {
      setSettings({ masterVolume: 0 });
      soundFx.playToggle(false);
    }
  };

  const handleToggleCalibrate = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundFx.playClick();
    setCalibrating((prev) => !prev);
  };

  return (
    <div
      className="theatre-viewport-overlay"
      onPointerMove={showBezelTemporarily}
      role="dialog"
      aria-modal="true"
      aria-label={`${game.title} Cartridge Simulation`}
    >
      {/* Sleek Minimal Auto-dimming Top Bezel */}
      <div
        className={`theatre-top-bezel transition-opacity duration-300 ${
          bezelVisible || calibrating ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Left: Active Specimen Telemetry */}
        <div className="flex items-center gap-3">
          <span className="status-led" />
          <div className="font-mono text-xs text-[var(--amber-bright)] font-bold tracking-wider">
            <span>{game.specimenCode || 'DA-0X'}</span>
            <span className="text-[var(--text-stencil)] mx-1.5">//</span>
            <span className="text-[var(--text-primary)]">{game.title.toUpperCase()}</span>
            <span className="text-[var(--emerald-nominal)] ml-2 text-[10px] hidden sm:inline">
              [SIMULATION ACTIVE // 60 FPS]
            </span>
          </div>
        </div>

        {/* Right: Quick Theme, Mute, Calibration Toggle, EJECT Button */}
        <div className="flex items-center gap-2">
          {/* Quick Theme Toggle */}
          <button
            type="button"
            onClick={handleToggleTheme}
            className={`btn-hardware text-xs py-1.5 px-2.5 ${isLight ? 'active' : ''}`}
            title={isLight ? 'Switch to Dark Carbon Finish' : 'Switch to Light Aluminum Finish'}
          >
            {isLight ? (
              <Sun className="w-3.5 h-3.5 text-[var(--amber-core)]" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-[var(--cyan-sonar)]" />
            )}
            <span className="text-[11px] hidden lg:inline">
              {isLight ? 'LIGHT' : 'DARK'}
            </span>
          </button>

          {/* Quick Mute Toggle */}
          <button
            type="button"
            onClick={handleToggleMute}
            className={`btn-hardware text-xs py-1.5 px-2.5 ${isMuted ? 'danger' : ''}`}
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="text-[11px] hidden md:inline">
              {isMuted ? 'MUTED' : `${settings.masterVolume}%`}
            </span>
          </button>

          {/* Quick Settings Calibration */}
          <button
            type="button"
            onClick={handleToggleCalibrate}
            className={`btn-hardware text-xs py-1.5 px-3 ${calibrating ? 'active' : ''}`}
            title="Adjust Hardware Calibration"
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--amber-core)]" />
            <span className="text-[11px] hidden sm:inline">
              {calibrating ? 'HIDE DIALS' : 'CALIBRATE'}
            </span>
          </button>

          {/* Eject Specimen Button */}
          <button
            type="button"
            onClick={handleEject}
            className="btn-hardware danger text-xs py-1.5 px-3 font-bold"
            title="Eject Specimen (Esc)"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ESC // EJECT SPECIMEN</span>
          </button>
        </div>
      </div>

      {/* Floating Calibration Drawer (if toggled during gameplay) */}
      {calibrating && (
        <div className="absolute top-12 left-0 right-0 z-50 bg-[var(--bg-chassis)]/95 backdrop-blur-md border-b-2 border-[var(--amber-core)] p-4 shadow-2xl">
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex justify-between items-center text-xs font-mono text-[var(--amber-bright)] pb-2 border-b border-[var(--border-hairline)]">
              <span>LIVE CARTRIDGE TELEMETRY TUNING</span>
              <button
                type="button"
                onClick={() => setCalibrating(false)}
                className="text-[var(--text-stencil)] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[var(--text-secondary)]">Master Volume</span>
                  <span className="text-[var(--amber-core)]">{settings.masterVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={settings.masterVolume}
                  onChange={(e) => setSettings({ masterVolume: Number(e.target.value) })}
                  className="hardware-slider-track"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[var(--text-secondary)]">SFX Volume</span>
                  <span className="text-[var(--amber-core)]">{settings.sfxVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={settings.sfxVolume}
                  onChange={(e) => setSettings({ sfxVolume: Number(e.target.value) })}
                  className="hardware-slider-track"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => soundFx.playTestTone()}
                className="btn-hardware text-[11px] py-1 px-3"
              >
                <Play className="w-3 h-3 text-[var(--emerald-nominal)]" />
                <span>TEST AUDIO</span>
              </button>

              <button
                type="button"
                onClick={() => setCalibrating(false)}
                className="btn-hardware text-[11px] py-1 px-3 active"
              >
                <span>RESUME SIMULATION</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Primary Game Viewport Host */}
      <div className="flex-1 w-full h-full relative overflow-hidden">
        <GameHost
          game={game}
          onExit={handleEject}
          onGameEvent={onGameEvent}
          settings={settings}
        />
      </div>
    </div>
  );
};

export default CartridgeTheatre;
