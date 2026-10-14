/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useAppStore } from './state/appStore';
import { GameCanvas } from './game/GameCanvas';
import { HUDOverlay } from './ui/HUDOverlay';
import { MainMenu } from './ui/MainMenu';
import { ShipSelect } from './ui/ShipSelect';
import { PauseMenu } from './ui/PauseMenu';
import { VictoryScreen } from './ui/VictoryScreen';
import { DefeatScreen } from './ui/DefeatScreen';

export default function App() {
  const phase = useAppStore((s) => s.phase);

  return (
    <main id="aetherwake-app" className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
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
}
