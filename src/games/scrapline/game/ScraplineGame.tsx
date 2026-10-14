import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameSimulation } from './simulation/GameSimulation';
import { GameCanvas } from './GameCanvas';
import { HUD } from '../ui/HUD';
import { MainMenu } from '../ui/MainMenu';
import { PauseMenu } from '../ui/PauseMenu';
import { GameOverModal } from '../ui/GameOverModal';
import { SettingsModal } from '../ui/SettingsModal';
import { AIDifficulty, GameSettings, HUDState, MatchPhase } from '../types/game';
import { soundManager } from '../audio/SoundManager';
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

export interface ScraplineGameProps {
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
  initialDifficulty?: AIDifficulty;
  audioEnabled?: boolean;
}

const STORAGE_KEY_SETTINGS = 'diorama:scrapline:settings';
const STORAGE_KEY_BEST = 'diorama:scrapline:best';

export const ScraplineGame: React.FC<ScraplineGameProps> = ({
  gameId: _gameId = 'scrapline',
  onExit,
  onGameEvent,
  settings: hubSettings,
  initialDifficulty = 'normal',
  audioEnabled = true,
}) => {
  // Load saved settings or hubSettings
  const [settings, setSettings] = useState<GameSettings>(() => {
    let initialMaster = 0.7;
    let initialSfx = 0.85;
    let initialShake = 1.0;

    if (hubSettings) {
      initialMaster = hubSettings.masterVolume > 1 ? hubSettings.masterVolume / 100 : hubSettings.masterVolume;
      initialSfx = hubSettings.sfxVolume > 1 ? hubSettings.sfxVolume / 100 : hubSettings.sfxVolume;
      initialShake = hubSettings.screenShake ? 1.0 : 0.0;
    } else {
      try {
        const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
        if (saved) {
          const parsed = JSON.parse(saved);
          initialMaster = typeof parsed.masterVolume === 'number' ? parsed.masterVolume : initialMaster;
          initialSfx = typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : initialSfx;
          initialShake = typeof parsed.cameraShake === 'number' ? parsed.cameraShake : initialShake;
        }
      } catch {
        // ignore
      }
    }

    return {
      masterVolume: initialMaster,
      sfxVolume: initialSfx,
      cameraShake: initialShake,
      difficulty: initialDifficulty,
      showControlsHint: true,
    };
  });

  const [isMuted, setIsMuted] = useState(!audioEnabled);
  const [showSettings, setShowSettings] = useState(false);
  const [matchPhase, setMatchPhase] = useState<MatchPhase>('menu');
  const pausedFromPhaseRef = useRef<MatchPhase>('match');

  // Active simulation instance
  const simulationRef = useRef<GameSimulation>(new GameSimulation(settings.difficulty));

  // Current HUD snapshot
  const [hudState, setHudState] = useState<HUDState>(() => simulationRef.current.getHUDState());

  // Save settings on update
  const handleUpdateSettings = useCallback((newPartial: Partial<GameSettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newPartial };
      try {
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, []);

  // Sync settings with simulation
  useEffect(() => {
    simulationRef.current.difficulty = settings.difficulty;
    simulationRef.current.cameraShakeMultiplier = settings.cameraShake;
  }, [settings.difficulty, settings.cameraShake]);

  // Wire incoming hub settings changes
  useEffect(() => {
    if (hubSettings) {
      const master = hubSettings.masterVolume > 1 ? hubSettings.masterVolume / 100 : hubSettings.masterVolume;
      const sfx = hubSettings.sfxVolume > 1 ? hubSettings.sfxVolume / 100 : hubSettings.sfxVolume;
      const shake = hubSettings.screenShake ? 1.0 : 0.0;
      setSettings((prev) => ({
        ...prev,
        masterVolume: master,
        sfxVolume: sfx,
        cameraShake: shake,
      }));
    }
  }, [hubSettings?.masterVolume, hubSettings?.sfxVolume, hubSettings?.screenShake]);

  // Audio setup
  useEffect(() => {
    soundManager.setMuted(isMuted);
    soundManager.setVolumes(settings.masterVolume, settings.sfxVolume);
  }, [isMuted, settings.masterVolume, settings.sfxVolume]);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      soundManager.cleanup();
    };
  }, []);

  const handleStartMatch = (difficulty: AIDifficulty) => {
    soundManager.init();
    simulationRef.current.difficulty = difficulty;
    simulationRef.current.resetMatch();
    setMatchPhase('countdown');
    onGameEvent?.({ type: 'started' });
  };

  const handlePauseToggle = useCallback(() => {
    if (simulationRef.current.phase === 'match' || simulationRef.current.phase === 'countdown' || simulationRef.current.phase === 'suddenDeath') {
      pausedFromPhaseRef.current = simulationRef.current.phase;
      simulationRef.current.phase = 'paused';
      setMatchPhase('paused');
    } else if (simulationRef.current.phase === 'paused') {
      simulationRef.current.phase = pausedFromPhaseRef.current;
      setMatchPhase(simulationRef.current.phase);
    }
  }, []);

  const handleResume = () => {
    if (simulationRef.current.phase === 'paused') {
      simulationRef.current.phase = pausedFromPhaseRef.current;
      setMatchPhase(simulationRef.current.phase);
    }
  };

  const handleRestart = () => {
    simulationRef.current.resetMatch();
    setMatchPhase('countdown');
    onGameEvent?.({ type: 'started' });
  };

  const handleQuitToMenu = () => {
    simulationRef.current.phase = 'menu';
    setMatchPhase('menu');
  };

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundManager.setMuted(next);
      return next;
    });
  }, []);

  const handlePhaseChange = useCallback((phase: MatchPhase) => {
    setMatchPhase(phase);
    if (phase === 'victory' || phase === 'defeat') {
      const won = phase === 'victory';
      const score = simulationRef.current.player.score;
      onGameEvent?.({
        type: 'result',
        result: won ? 'victory' : 'defeat',
        score,
        durationMs: Math.round(simulationRef.current.elapsedMatchSeconds * 1000),
      });

      if (won) {
        try {
          const currentBest = parseInt(localStorage.getItem(STORAGE_KEY_BEST) || '0', 10);
          if (simulationRef.current.player.score > currentBest) {
            localStorage.setItem(STORAGE_KEY_BEST, simulationRef.current.player.score.toString());
          }
        } catch {
          // ignore
        }
      }
    }
  }, [onGameEvent]);

  return (
    <div className="scrapline-root relative w-full h-full min-h-full overflow-hidden bg-neutral-950 font-['Chakra_Petch',sans-serif]">
      {/* 3D WebGL Canvas Layer */}
      <GameCanvas
        simulation={simulationRef.current}
        onHUDUpdate={setHudState}
        onPhaseChange={handlePhaseChange}
        onPauseToggle={handlePauseToggle}
      />

      {/* In-Game Active HUD */}
      {(matchPhase === 'match' || matchPhase === 'countdown' || matchPhase === 'suddenDeath') && (
        <HUD
          hud={hudState}
          onPause={handlePauseToggle}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Main Menu Overlay */}
      {matchPhase === 'menu' && (
        <MainMenu
          onStartMatch={handleStartMatch}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          currentDifficulty={settings.difficulty}
          onSelectDifficulty={(diff) => handleUpdateSettings({ difficulty: diff })}
          onExit={onExit}
        />
      )}

      {/* Pause Menu Overlay */}
      {matchPhase === 'paused' && (
        <PauseMenu
          onResume={handleResume}
          onRestart={handleRestart}
          onOpenSettings={() => setShowSettings(true)}
          onQuit={handleQuitToMenu}
          onExit={onExit}
        />
      )}

      {/* Game Over (Victory / Defeat) Overlay */}
      {(matchPhase === 'victory' || matchPhase === 'defeat') && (
        <GameOverModal
          isVictory={matchPhase === 'victory'}
          hud={hudState}
          onRematch={handleRestart}
          onQuit={handleQuitToMenu}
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
    </div>
  );
};

export default ScraplineGame;
