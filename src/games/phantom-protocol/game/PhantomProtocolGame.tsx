import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GameSimulation, SimulationSnapshot } from '../simulation/GameSimulation';
import { ThreeView } from '../rendering/ThreeView';
import { HUD } from '../ui/HUD';
import { MainMenu } from '../ui/MainMenu';
import { PauseMenu } from '../ui/PauseMenu';
import { SuccessScreen } from '../ui/SuccessScreen';
import { FailureScreen } from '../ui/FailureScreen';
import { soundEngine } from '../audio/SoundEngine';
import { GameMountProps } from '../types/game';
import type { HubGameEvent } from '../../../hub/types';

export interface PhantomProtocolGameProps extends Partial<GameMountProps> {
  onExit?: () => void;
  audioEnabled?: boolean;
  difficulty?: 'easy' | 'normal' | 'hard';
  settings?: GameMountProps['settings'];
  onGameEvent?: (event: HubGameEvent) => void;
  gameId?: string;
}

export const PhantomProtocolGame: React.FC<PhantomProtocolGameProps> = ({
  gameId = 'phantom-protocol',
  onExit,
  onGameEvent,
  settings,
  audioEnabled = true,
}) => {
  // Game screens
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'paused' | 'success' | 'failed'>('menu');
  const [isMuted, setIsMuted] = useState(!audioEnabled);

  // Simulation instance
  const simulationRef = useRef<GameSimulation | null>(null);
  if (!simulationRef.current) {
    simulationRef.current = new GameSimulation();
  }
  const simulation = simulationRef.current;

  // Snapshot for React UI renders
  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(() => simulation.getSnapshot());

  // Input states
  const keysDown = useRef<Record<string, boolean>>({});
  const mouseWorldRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
  const hasMovedPointer = useRef(false);
  const interactTriggered = useRef(false);
  const coinThrowTriggered = useRef(false);

  // Wire incoming hub settings into the sound engine
  useEffect(() => {
    if (settings) {
      const master = (settings.masterVolume ?? 70) / 100;
      const sfx = (settings.sfxVolume ?? 70) / 100;
      soundEngine.setVolumes(master, sfx);
    }
  }, [settings]);

  // Audio setup
  useEffect(() => {
    soundEngine.setMuted(!audioEnabled);
    setIsMuted(!audioEnabled);
  }, [audioEnabled]);

  // Report game events to the hub (started, victory, defeat)
  useEffect(() => {
    if (gameState === 'success') {
      const stats = simulation.stats;
      const score = stats.stealthRating === 'S' ? 1000 : stats.stealthRating === 'A' ? 850 : stats.stealthRating === 'B' ? 700 : 500;
      onGameEvent?.({
        type: 'result',
        result: 'victory',
        score,
        durationMs: Math.round(stats.missionTime * 1000),
        reason: 'Mission extracted successfully with primary objective secured',
      });
    } else if (gameState === 'failed') {
      const stats = simulation.stats;
      onGameEvent?.({
        type: 'result',
        result: 'defeat',
        score: 0,
        durationMs: Math.round(stats.missionTime * 1000),
        reason: simulation.failureReason || 'Operative detected or captured',
      });
    } else if (gameState === 'playing') {
      onGameEvent?.({
        type: 'started',
      });
    }
  }, [gameState, onGameEvent, simulation]);

  // Comprehensive unmount cleanup
  useEffect(() => {
    return () => {
      soundEngine.stopAll();
      soundEngine.destroy();
      simulation.reset();
      keysDown.current = {};
    };
  }, [simulation]);

  const toggleMute = useCallback(() => {
    const next = !soundEngine.getMuted();
    soundEngine.setMuted(next);
    setIsMuted(next);
  }, []);

  // Keyboard and Mouse Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysDown.current[e.code] = true;

      if (e.code === 'KeyE') {
        interactTriggered.current = true;
      }
      if (e.code === 'KeyQ') {
        coinThrowTriggered.current = true;
      }
      if (e.code === 'Escape') {
        if (gameState === 'playing') {
          setGameState('paused');
        } else if (gameState === 'paused') {
          setGameState('playing');
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.current[e.code] = false;
    };

    const handlePointerMove = () => {
      hasMovedPointer.current = true;
    };

    const handlePointerDown = (e: MouseEvent) => {
      // Ignore clicks on UI elements (buttons, modals, menus, HUD panels)
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, [data-interactive="true"], a, input, select, textarea, .pointer-events-auto, [role="dialog"]')) {
        return;
      }
      // Throw coin on left click during play
      if (e.button === 0 && gameState === 'playing') {
        coinThrowTriggered.current = true;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [gameState]);

  // Main Fixed Simulation & Render Update Loop
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();
    let uiThrottleTimer = 0;

    const loop = (currentTime: number) => {
      animId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (currentTime - lastTime) / 1000);
      lastTime = currentTime;

      if (gameState === 'playing') {
        // Compute camera-relative movement
        // Camera looks at 45 deg yaw:
        // W = screen UP (-X, -Z)
        // S = screen DOWN (+X, +Z)
        // A = screen LEFT (-X, +Z)
        // D = screen RIGHT (+X, -Z)
        let screenX = 0;
        let screenY = 0;

        if (keysDown.current['KeyW'] || keysDown.current['ArrowUp']) screenY += 1;
        if (keysDown.current['KeyS'] || keysDown.current['ArrowDown']) screenY -= 1;
        if (keysDown.current['KeyA'] || keysDown.current['ArrowLeft']) screenX -= 1;
        if (keysDown.current['KeyD'] || keysDown.current['ArrowRight']) screenX += 1;

        // Normalize 2D screen direction
        const sLen = Math.hypot(screenX, screenY);
        let moveX = 0;
        let moveZ = 0;

        if (sLen > 0) {
          const nx = screenX / sLen;
          const ny = screenY / sLen;

          // Convert screen (nx, ny) to 45 degree isometric world (x, z):
          // screen UP (ny > 0) moves (-x, -z)
          // screen RIGHT (nx > 0) moves (+x, -z)
          const isoAngle = Math.PI / 4; // 45 deg
          moveX = (nx * Math.cos(isoAngle) - ny * Math.sin(isoAngle));
          moveZ = (-nx * Math.sin(isoAngle) - ny * Math.cos(isoAngle));
        }

        const isRunning = Boolean(keysDown.current['ShiftLeft'] || keysDown.current['ShiftRight']);
        const interact = interactTriggered.current;
        const throwCoin = coinThrowTriggered.current;
        interactTriggered.current = false;
        coinThrowTriggered.current = false;

        const targetVec = mouseWorldRef.current;
        const mouseTarget = hasMovedPointer.current && targetVec
          ? { x: targetVec.x, y: targetVec.y, z: targetVec.z }
          : null;

        // Run simulation update
        simulation.update(dt, {
          moveX,
          moveZ,
          isRunning,
          interactRequested: interact,
          throwCoinRequested: throwCoin,
          mouseWorldTarget: mouseTarget,
        });

        // Check if mission reached end state
        if (simulation.missionStatus === 'success') {
          setGameState('success');
        } else if (simulation.missionStatus === 'failed') {
          setGameState('failed');
        }

        // Throttle UI snapshot updates to ~24Hz for great performance
        uiThrottleTimer += dt;
        if (uiThrottleTimer >= 0.04) {
          uiThrottleTimer = 0;
          setSnapshot(simulation.getSnapshot());
        }
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gameState, simulation]);

  const handleStartMission = (selectedLevelIndex = 0) => {
    simulation.loadLevel(selectedLevelIndex);
    setSnapshot(simulation.getSnapshot());
    setGameState('playing');
  };

  const handleResume = () => {
    setGameState('playing');
  };

  const handleRestart = () => {
    simulation.reset();
    setSnapshot(simulation.getSnapshot());
    setGameState('playing');
  };

  const handleNextLevel = () => {
    simulation.nextLevel();
    setSnapshot(simulation.getSnapshot());
    setGameState('playing');
  };

  const handleReturnToMenu = () => {
    simulation.reset();
    setSnapshot(simulation.getSnapshot());
    setGameState('menu');
  };

  return (
    <div className="phantom-protocol-root relative w-full h-full overflow-hidden bg-slate-950 font-sans select-none">
      {/* 3D Diorama Canvas */}
      <ThreeView
        simulation={simulation}
        snapshot={snapshot}
        mouseWorldRef={mouseWorldRef}
      />

      {/* High-Tension Alarm Strobe / Vignette Overlay */}
      {snapshot.globalAlarmMeter >= 70 && (
        <div
          className="alarm-active-overlay absolute inset-0 z-10 pointer-events-none transition-opacity duration-300"
          style={{ opacity: snapshot.globalAlarmMeter >= 100 ? 1 : 0.6 }}
        />
      )}

      {/* In-Game HUD (active during play or pause) */}
      {(gameState === 'playing' || gameState === 'paused') && (
        <HUD
          snapshot={snapshot}
          onPause={() => setGameState('paused')}
          isMuted={isMuted}
          onToggleMute={toggleMute}
        />
      )}

      {/* Screen Overlays */}
      {gameState === 'menu' && (
        <MainMenu
          onStart={handleStartMission}
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onExit={onExit}
        />
      )}

      {gameState === 'paused' && (
        <PauseMenu
          onResume={handleResume}
          onRestart={handleRestart}
          isMuted={isMuted}
          onToggleMute={toggleMute}
          onExit={onExit}
        />
      )}

      {gameState === 'success' && (
        <SuccessScreen
          stats={snapshot.stats}
          currentLevelIndex={snapshot.currentLevelIndex}
          totalLevels={snapshot.totalLevels}
          levelConfig={snapshot.levelConfig}
          onRestart={handleRestart}
          onNextLevel={handleNextLevel}
          onMenu={handleReturnToMenu}
          onExit={onExit}
        />
      )}

      {gameState === 'failed' && (
        <FailureScreen
          reason={snapshot.failureReason}
          onRestart={handleRestart}
          onMenu={handleReturnToMenu}
          onExit={onExit}
        />
      )}
    </div>
  );
};

export default PhantomProtocolGame;
