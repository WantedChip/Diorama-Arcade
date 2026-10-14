/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { useAppStore } from './state/appStore';
import { GameCanvas } from './game/GameCanvas';
import { HUDOverlay } from './ui/HUDOverlay';
import { MainMenu } from './ui/MainMenu';
import { ShipSelect } from './ui/ShipSelect';
import { PauseMenu } from './ui/PauseMenu';
import { VictoryScreen } from './ui/VictoryScreen';
import { DefeatScreen } from './ui/DefeatScreen';
import { audioSystem } from './game/simulation/AudioSystem';
import { inputManager } from './game/input/InputManager';
import { GameMountProps } from './types/game';

export const AetherwakeGame: React.FC<GameMountProps> = ({
  gameId,
  onExit,
  onGameEvent,
  settings,
}) => {
  const phase = useAppStore((s) => s.phase);

  // Wire onExit callback into store so any menu screen can trigger exit to hub
  useEffect(() => {
    useAppStore.getState().setOnExit(onExit);
  }, [onExit]);

  // Wire incoming hub settings into the game Zustand store
  useEffect(() => {
    if (settings) {
      useAppStore.getState().setSettings({
        masterVolume: (settings.masterVolume ?? 80) / 100,
        sfxVolume: (settings.sfxVolume ?? 80) / 100,
        musicVolume: (settings.musicVolume ?? 60) / 100,
        graphicsQuality: settings.graphicsQuality ?? 'high',
        screenShake: settings.screenShake ?? true,
        reducedMotion: settings.reducedMotion ?? false,
        colorblindAssist: settings.colorblindAssist ?? false,
      });
    }
  }, [settings]);

  // Report game events to the hub (started, victory, defeat)
  useEffect(() => {
    if (phase === 'victory' || phase === 'defeat') {
      onGameEvent?.({
        type: 'result',
        result: phase === 'victory' ? 'victory' : 'defeat',
      });
    } else if (phase === 'battle') {
      onGameEvent?.({
        type: 'started',
      });
    }
  }, [phase, onGameEvent]);

  // Ensure full cleanup on unmount
  useEffect(() => {
    return () => {
      audioSystem.stopEngine();
      audioSystem.dispose();
      inputManager.detach();
      useAppStore.getState().resetGame();
    };
  }, []);

  return (
    <main
      id="aetherwake-app"
      className="relative w-full h-full overflow-hidden bg-slate-950 font-sans select-none"
    >
      {/* 3D World Canvas */}
      <GameCanvas />

      {/* Interface Overlays according to game phase */}
      {phase === 'menu' && <MainMenu />}
      {phase === 'shipSelect' && <ShipSelect />}

      {(phase === 'battle' || phase === 'paused' || phase === 'victory' || phase === 'defeat') && (
        <HUDOverlay />
      )}

      {phase === 'paused' && <PauseMenu />}
      {phase === 'victory' && <VictoryScreen />}
      {phase === 'defeat' && <DefeatScreen />}
    </main>
  );
};

export default AetherwakeGame;
