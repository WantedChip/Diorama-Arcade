import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BattlePhase, Difficulty, GameSettings, MatchSnapshot } from '../types/game';
import { GameSimulation } from '../simulation/GameSimulation';
import { ThreeScene } from '../rendering/ThreeScene';
import { HUD } from '../ui/HUD';
import { MainMenu } from '../ui/MainMenu';
import { PauseMenu } from '../ui/PauseMenu';
import { GameOverModal } from '../ui/GameOverModal';
import { SettingsModal } from '../ui/SettingsModal';
import { HelpModal } from '../ui/HelpModal';

export interface HexFallGameProps {
  onExit?: () => void;
  difficulty?: Difficulty;
  audioEnabled?: boolean;
}

const STORAGE_SETTINGS_KEY = 'hexfall:settings';

export const HexFallGame: React.FC<HexFallGameProps> = ({
  onExit,
  difficulty: initialDifficulty = 'normal',
  audioEnabled = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const sceneRef = useRef<ThreeScene | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());

  // Load stored settings or default
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          masterVolume: typeof parsed.masterVolume === 'number' ? parsed.masterVolume : (audioEnabled ? 0.8 : 0),
          sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : 0.8,
          cameraShake: typeof parsed.cameraShake === 'number' ? parsed.cameraShake : 1.0,
          aiCount: typeof parsed.aiCount === 'number' ? parsed.aiCount : 2,
          difficulty: parsed.difficulty || initialDifficulty,
        };
      }
    } catch {
      // Storage unavailable or disabled
    }
    return {
      masterVolume: audioEnabled ? 0.8 : 0,
      sfxVolume: 0.8,
      cameraShake: 1.0,
      aiCount: 2,
      difficulty: initialDifficulty,
    };
  });

  // Modal visibility states
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Reactive snapshot for UI
  const [snapshot, setSnapshot] = useState<MatchSnapshot>({
    phase: 'menu',
    countdown: 3,
    aliveCount: 0,
    totalMechs: 0,
    collapseTimer: 8.0,
    collapseWarning: false,
    playerState: null,
  });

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

      // Camera is angled top-down looking south-east along Z axis
      // Normalizing input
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

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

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
      }
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      scene.destroy();
      simRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Actions
  const handleStartMatch = () => {
    if (simRef.current) {
      simRef.current.startMatch();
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
    }
  };

  const handleQuitToMenu = () => {
    if (simRef.current) {
      simRef.current.resetToMenu();
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen bg-slate-950 overflow-hidden font-sans select-none">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full z-0 cursor-crosshair" />

      {/* Main Menu */}
      {snapshot.phase === 'menu' && (
        <MainMenu
          onStart={handleStartMatch}
          onOpenSettings={() => setShowSettings(true)}
          onOpenHelp={() => setShowHelp(true)}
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
        />
      )}

      {/* Game Over Screen (Victory / Defeat) */}
      {(snapshot.phase === 'victory' || snapshot.phase === 'defeat') && simRef.current && (
        <GameOverModal
          isVictory={snapshot.phase === 'victory'}
          stats={simRef.current.stats}
          onRestart={handleRestart}
          onHome={handleQuitToMenu}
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
