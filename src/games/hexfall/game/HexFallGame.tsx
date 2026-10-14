import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BattlePhase, Difficulty, GameSettings, MatchSnapshot } from '../types/game';
import { ARENA_TUNING } from '../config/tuning';
import { GameSimulation } from '../simulation/GameSimulation';
import { ThreeScene } from '../rendering/ThreeScene';
import { SoundManager } from '../audio/SoundManager';
import { HUD } from '../ui/HUD';
import { MainMenu } from '../ui/MainMenu';
import { PauseMenu } from '../ui/PauseMenu';
import { GameOverModal } from '../ui/GameOverModal';
import { SettingsModal } from '../ui/SettingsModal';
import { HelpModal } from '../ui/HelpModal';
import '../index.css';

export interface GameMountProps {
  gameId?: string;
  onExit: () => void;
  onGameEvent?: (event: any) => void;
  settings: {
    masterVolume: number;
    sfxVolume: number;
    musicVolume: number;
    graphicsQuality: 'low' | 'medium' | 'high';
    screenShake: boolean;
    reducedMotion: boolean;
    colorblindAssist: boolean;
  };
}

export interface HexFallGameProps {
  gameId?: string;
  onExit?: () => void;
  onGameEvent?: (event: any) => void;
  settings?: {
    masterVolume: number;
    sfxVolume: number;
    musicVolume: number;
    graphicsQuality: 'low' | 'medium' | 'high';
    screenShake: boolean;
    reducedMotion: boolean;
    colorblindAssist: boolean;
  };
  difficulty?: Difficulty;
  audioEnabled?: boolean;
}

const STORAGE_SETTINGS_KEY = 'hexfall:settings';

export const HexFallGame: React.FC<HexFallGameProps> = ({
  gameId: _gameId = 'hexfall',
  onExit,
  onGameEvent,
  settings: hubSettings,
  difficulty: initialDifficulty = 'normal',
  audioEnabled = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const sceneRef = useRef<ThreeScene | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const hasReportedResultRef = useRef<boolean>(false);

  // Load stored settings or default / hubSettings
  const [settings, setSettings] = useState<GameSettings>(() => {
    let initialMaster = audioEnabled ? 0.8 : 0;
    let initialSfx = 0.8;
    let initialShake = 1.0;
    let initialAiCount = 2;
    let selectedDifficulty = initialDifficulty;

    if (hubSettings) {
      initialMaster = hubSettings.masterVolume > 1 ? hubSettings.masterVolume / 100 : hubSettings.masterVolume;
      initialSfx = hubSettings.sfxVolume > 1 ? hubSettings.sfxVolume / 100 : hubSettings.sfxVolume;
      initialShake = hubSettings.screenShake ? 1.0 : 0.0;
    } else {
      try {
        const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            initialMaster = typeof parsed.masterVolume === 'number' ? parsed.masterVolume : initialMaster;
            initialSfx = typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : initialSfx;
            initialShake = typeof parsed.cameraShake === 'number' ? parsed.cameraShake : initialShake;
            if (typeof parsed.aiCount === 'number') initialAiCount = parsed.aiCount;
            if (parsed.difficulty === 'easy' || parsed.difficulty === 'normal' || parsed.difficulty === 'hard') {
              selectedDifficulty = parsed.difficulty;
            }
          }
        }
      } catch {
        // Storage unavailable or disabled
      }
    }

    return {
      masterVolume: initialMaster,
      sfxVolume: initialSfx,
      cameraShake: initialShake,
      aiCount: initialAiCount,
      difficulty: selectedDifficulty,
    };
  });

  // Wire incoming hub settings changes
  useEffect(() => {
    if (hubSettings) {
      const master = hubSettings.masterVolume > 1 ? hubSettings.masterVolume / 100 : hubSettings.masterVolume;
      const sfx = hubSettings.sfxVolume > 1 ? hubSettings.sfxVolume / 100 : hubSettings.sfxVolume;
      const shake = hubSettings.screenShake ? 1.0 : 0.0;
      setSettings((prev) => {
        const next = { ...prev, masterVolume: master, sfxVolume: sfx, cameraShake: shake };
        if (simRef.current) {
          simRef.current.applySettings(next);
        }
        return next;
      });
    }
  }, [hubSettings?.masterVolume, hubSettings?.sfxVolume, hubSettings?.screenShake]);

  // Modal visibility states
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Reactive snapshot for UI
  const [snapshot, setSnapshot] = useState<MatchSnapshot>({
    phase: 'menu',
    countdown: 3,
    aliveCount: 0,
    totalMechs: 0,
    collapseTimer: ARENA_TUNING.collapseWaveInterval,
    collapseWarning: false,
    playerState: null,
  });

  // Track match completion to notify hub
  useEffect(() => {
    if (snapshot.phase === 'victory' || snapshot.phase === 'defeat') {
      if (!hasReportedResultRef.current && simRef.current) {
        hasReportedResultRef.current = true;
        const won = snapshot.phase === 'victory';
        const stats = simRef.current.stats;
        const score = stats.eliminations * 500 + stats.parriesLanded * 100 + (won ? 1000 : 0);
        onGameEvent?.({
          type: 'result',
          result: won ? 'victory' : 'defeat',
          score,
          durationMs: Math.round(stats.duration * 1000),
        });
      }
    } else {
      hasReportedResultRef.current = false;
    }
  }, [snapshot.phase, onGameEvent]);

  // Save settings to localStorage
  const handleUpdateSettings = useCallback((newSettings: GameSettings) => {
    setSettings(newSettings);
    if (simRef.current) {
      simRef.current.applySettings(newSettings);
    }
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(newSettings));
    } catch {
      // Storage blocked
    }
  }, []);

  // Initialize simulation and Three.js scene
  useEffect(() => {
    if (!containerRef.current) return;

    const sim = new GameSimulation();
    sim.applySettings(settings);
    simRef.current = sim;

    const scene = new ThreeScene(containerRef.current);
    sceneRef.current = scene;
    sim.bindThreeScene(scene);

    sim.setSnapshotCallback((snap) => {
      setSnapshot(snap);
    });

    // Keys tracking
    const keysDown = new Set<string>();

    const updateSimControls = () => {
      let mx = 0;
      let mz = 0;

      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) mz -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) mz += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) mx -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) mx += 1;

      const len = Math.hypot(mx, mz);
      if (len > 0) {
        sim.controlState.moveX = mx / len;
        sim.controlState.moveZ = mz / len;
      } else {
        sim.controlState.moveX = 0;
        sim.controlState.moveZ = 0;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      keysDown.add(e.code);

      if (e.code === 'Space') {
        e.preventDefault();
        sim.controlState.chargePressed = true;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        e.preventDefault();
        sim.controlState.shieldPressed = true;
      } else if (e.code === 'KeyQ' || e.code === 'KeyF') {
        e.preventDefault();
        sim.controlState.stompPressed = true;
      } else if (e.code === 'Escape') {
        e.preventDefault();
        if (sim.phase === 'battle') {
          sim.setPaused(true);
        } else if (sim.phase === 'paused') {
          sim.setPaused(false);
        }
      }

      updateSimControls();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
      updateSimControls();
    };

    // MED-01: Clear stuck key states on window blur
    const handleBlur = () => {
      keysDown.clear();
      updateSimControls();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    // Animation & Fixed Timestep Loop
    let accumulator = 0;
    const fixedDt = 1 / 60;
    lastTimeRef.current = performance.now();

    const loop = (now: number) => {
      const frameTime = Math.min((now - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = now;

      accumulator += frameTime;
      while (accumulator >= fixedDt) {
        sim.update(fixedDt);
        accumulator -= fixedDt;
      }

      if (sceneRef.current) {
        sceneRef.current.render(frameTime);
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      scene.destroy();
      SoundManager.getInstance().cleanup();
      simRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Actions
  const handleStartMatch = () => {
    if (simRef.current) {
      simRef.current.startMatch();
      onGameEvent?.({ type: 'started' });
    }
  };

  const handleResume = () => {
    if (simRef.current) {
      simRef.current.setPaused(false);
    }
  };

  const handleRestart = () => {
    if (simRef.current) {
      simRef.current.startMatch();
      onGameEvent?.({ type: 'started' });
    }
  };

  const handleQuitToMenu = () => {
    if (simRef.current) {
      simRef.current.resetToMenu();
    }
  };

  return (
    <div className="hexfall-container relative w-full h-full min-h-full bg-slate-950 overflow-hidden font-sans select-none">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full z-0 cursor-crosshair" />

      {/* Main Menu */}
      {snapshot.phase === 'menu' && (
        <MainMenu
          onStart={handleStartMatch}
          onOpenSettings={() => setShowSettings(true)}
          onOpenHelp={() => setShowHelp(true)}
          onExit={onExit}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {/* Active Battle HUD */}
      {(snapshot.phase === 'battle' || snapshot.phase === 'countdown') && (
        <HUD
          snapshot={snapshot}
          onPause={() => {
            if (simRef.current) simRef.current.setPaused(true);
          }}
        />
      )}

      {/* Pause Menu */}
      {snapshot.phase === 'paused' && (
        <PauseMenu
          onResume={handleResume}
          onRestart={handleRestart}
          onOpenSettings={() => setShowSettings(true)}
          onQuitToMenu={handleQuitToMenu}
          onExit={onExit}
        />
      )}

      {/* Game Over Screen (Victory / Defeat) */}
      {(snapshot.phase === 'victory' || snapshot.phase === 'defeat') && simRef.current && (
        <GameOverModal
          isVictory={snapshot.phase === 'victory'}
          stats={simRef.current.stats}
          onRestart={handleRestart}
          onHome={handleQuitToMenu}
          onExit={onExit}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Help Modal */}
      {showHelp && (
        <HelpModal onClose={() => setShowHelp(false)} />
      )}
    </div>
  );
};

export default HexFallGame;
