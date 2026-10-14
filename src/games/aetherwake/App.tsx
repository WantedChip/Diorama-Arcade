/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AetherwakeGame } from './AetherwakeGame';
import { GameMountSettings } from './types/game';

const DEFAULT_SETTINGS: GameMountSettings = {
  masterVolume: 80,
  sfxVolume: 80,
  musicVolume: 60,
  graphicsQuality: 'high',
  screenShake: true,
  reducedMotion: false,
  colorblindAssist: false,
};

export default function App() {
  return (
    <AetherwakeGame
      gameId="aetherwake"
      onExit={() => console.log('Exit requested from standalone Aetherwake')}
      settings={DEFAULT_SETTINGS}
    />
  );
}
