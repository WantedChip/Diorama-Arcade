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

export interface ScraplineGameProps {
  onExit?: () => void;
  initialDifficulty?: AIDifficulty;
  audioEnabled?: boolean;
}

const STORAGE_KEY_SETTINGS = 'scrapline:settings';
const STORAGE_KEY_BEST = 'scrapline:best';

export const ScraplineGame: React.FC<ScraplineGameProps> = ({
  onExit,
  initialDifficulty = 'normal',
  audioEnabled = true,
}) => {
  // Load saved settings
  const [settings, setSettings] = useState<GameSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      masterVolume: 0.7,
      sfxVolume: 0.85,
      cameraShake: 1.0,
      difficulty: initialDifficulty,
      showControlsHint: true,
    };
  });

  const [isMuted, setIsMuted] = useState(!audioEnabled);
  const [showSettings, setShowSettings] = useState(false);
  const [matchPhase, setMatchPhase] = useState<MatchPhase>('menu');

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

  // Sync difficulty with simulation
  useEffect(() => {
    simulationRef.current.difficulty = settings.difficulty;
  }, [settings.difficulty]);

  // Audio setup
  useEffect(() => {
    soundManager.setMuted(isMuted);
    soundManager.setVolumes(settings.masterVolume, settings.sfxVolume);
  }, [isMuted, settings.masterVolume, settings.sfxVolume]);

  const handleStartMatch = (difficulty: AIDifficulty) => {
    soundManager.init();
    simulationRef.current.difficulty = difficulty;
    simulationRef.current.resetMatch();
    setMatchPhase('countdown');
  };

  const handlePauseToggle = useCallback(() => {
    if (simulationRef.current.phase === 'match' || simulationRef.current.phase === 'countdown' || simulationRef.current.phase === 'suddenDeath') {
      simulationRef.current.phase = 'paused';
      setMatchPhase('paused');
    } else if (simulationRef.current.phase === 'paused') {
      simulationRef.current.phase = simulationRef.current.isSuddenDeath ? 'suddenDeath' : 'match';
      setMatchPhase(simulationRef.current.phase);
    }
  }, []);

  const handleResume = () => {
    if (simulationRef.current.phase === 'paused') {
      simulationRef.current.phase = simulationRef.current.isSuddenDeath ? 'suddenDeath' : 'match';
      setMatchPhase(simulationRef.current.phase);
    }
  };

  const handleRestart = () => {
    simulationRef.current.resetMatch();
    setMatchPhase('countdown');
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
    if (phase === 'victory') {
      try {
        const currentBest = parseInt(localStorage.getItem(STORAGE_KEY_BEST) || '0', 10);
        if (simulationRef.current.player.score > currentBest) {
          localStorage.setItem(STORAGE_KEY_BEST, simulationRef.current.player.score.toString());
        }
      } catch {
        // ignore
      }
    }
  }, []);

  return (
    <div className="scrapline-root relative w-full h-screen overflow-hidden bg-neutral-950 font-['Chakra_Petch',sans-serif]">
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
        />
      )}

      {/* Pause Menu Overlay */}
      {matchPhase === 'paused' && (
        <PauseMenu
          onResume={handleResume}
          onRestart={handleRestart}
          onOpenSettings={() => setShowSettings(true)}
          onQuit={handleQuitToMenu}
        />
      )}

      {/* Game Over (Victory / Defeat) Overlay */}
      {(matchPhase === 'victory' || matchPhase === 'defeat') && (
        <GameOverModal
          isVictory={matchPhase === 'victory'}
          hud={hudState}
          onRematch={handleRestart}
          onQuit={handleQuitToMenu}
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
