import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useAppStore } from '../state/appStore';
import { BattleSimulation } from './simulation/BattleSimulation';
import { inputManager } from './input/InputManager';
import { SceneLights } from '../three/lighting/SceneLights';
import { FlightCamera } from '../three/camera/FlightCamera';
import { Ship3D } from '../three/models/Ship3D';
import { Island3D } from '../three/models/Island3D';
import { CloudVolume3D } from '../three/models/CloudVolume3D';
import { Projectile3D } from '../three/models/Projectile3D';
import { Effects3D } from '../three/models/Effects3D';

interface GameSceneProps {
  sim: BattleSimulation;
}

const GameScene: React.FC<GameSceneProps> = ({ sim }) => {
  const phase = useAppStore((s) => s.phase);
  const setPhase = useAppStore((s) => s.setPhase);
  const setBattleResult = useAppStore((s) => s.setBattleResult);
  const updateHUD = useAppStore((s) => s.updateHUD);
  const cameraMode = useAppStore((s) => s.cameraMode);
  const setCameraMode = useAppStore((s) => s.setCameraMode);
  const togglePause = useAppStore((s) => s.togglePause);
  const graphicsQuality = useAppStore((s) => s.settings.graphicsQuality);

  useFrame((_, delta) => {
    // Clamp delta to prevent spiral of death on lag spikes
    const dt = Math.min(delta, 0.1);

    // Sample keyboard inputs
    const controls = inputManager.sample();

    // Toggle camera shortcut [C]
    if (controls.toggleCamera) {
      setCameraMode((prev) => (prev === 'chase' ? 'tactical' : 'chase'));
    }

    // Toggle pause shortcut [ESC / P]
    if (controls.pause && (phase === 'battle' || phase === 'paused')) {
      togglePause();
      return;
    }

    // If battle is running, advance simulation
    if (phase === 'battle') {
      const hudSnapshot = sim.step(dt, controls);
      updateHUD(hudSnapshot);

      // Check win/loss transition
      if (sim.matchEnded && sim.result) {
        setBattleResult(sim.result);
        setPhase(sim.result);
      }
    }
  });

  return (
    <>
      <SceneLights graphicsQuality={graphicsQuality} theme={sim.arena.theme} />
      <FlightCamera playerShip={sim.playerShip} cameraMode={cameraMode} controls={inputManager.getLatestSample()} sim={sim} />

      {/* Floating Islands & Ruins */}
      {sim.arena.islands.map((island) => (
        <Island3D key={island.id} island={island} />
      ))}

      {/* Tactical Cloud Volumes */}
      {sim.arena.clouds.map((cloud) => (
        <CloudVolume3D key={cloud.id} cloud={cloud} />
      ))}

      {/* Ships */}
      <Ship3D ship={sim.playerShip} isPlayer />
      <Ship3D ship={sim.enemyShip} />

      {/* Projectiles & Tether Line */}
      <Projectile3D sim={sim} />

      {/* Dynamic Visual Effects (Muzzle flashes, sparks, explosions) */}
      <Effects3D sim={sim} />
    </>
  );
};

export const GameCanvas: React.FC = () => {
  const selectedShipId = useAppStore((s) => s.selectedPlayerPresetId);
  const selectedCaptainId = useAppStore((s) => s.selectedEnemyCaptainId);
  const selectedArenaId = useAppStore((s) => s.selectedArenaId);
  const battleNonce = useAppStore((s) => s.battleNonce);

  const [sim, setSim] = useState<BattleSimulation>(() => {
    return new BattleSimulation(selectedShipId, selectedCaptainId, selectedArenaId);
  });
  const isInitialMount = useRef(true);

  // Re-instantiate simulation whenever battleNonce or selections change (skips redundant initial mount)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    const newSim = new BattleSimulation(selectedShipId, selectedCaptainId, selectedArenaId);
    setSim(newSim);
  }, [battleNonce, selectedShipId, selectedCaptainId, selectedArenaId]);

  // Attach keyboard listeners
  useEffect(() => {
    inputManager.attach();
    return () => {
      inputManager.detach();
    };
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full bg-slate-950">
      <Canvas
        shadows="percentage"
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        camera={{ position: [0, 45, 195], fov: 55, near: 0.5, far: 800 }}
      >
        <GameScene sim={sim} />
      </Canvas>
    </div>
  );
};
