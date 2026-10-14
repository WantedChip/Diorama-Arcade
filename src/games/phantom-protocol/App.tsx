/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PhantomProtocolGame } from './game/PhantomProtocolGame';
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
    <main className="w-screen h-screen overflow-hidden bg-slate-950">
      <PhantomProtocolGame
        gameId="phantom-protocol"
        onExit={() => console.log('Exit requested from standalone Phantom Protocol')}
        settings={DEFAULT_SETTINGS}
      />
    </main>
  );
}
