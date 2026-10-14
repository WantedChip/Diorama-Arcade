import React from 'react';
import { useAppStore } from '../state/appStore';
import { ShipStatusPanel } from './components/ShipStatusPanel';
import { WeaponsPanel } from './components/WeaponsPanel';
import { Compass } from './components/Compass';
import { EnemyTargetPanel } from './components/EnemyTargetPanel';
import { Camera, Pause, AlertOctagon, RotateCcw, MapPin } from 'lucide-react';
import { ARENAS } from '../data/arenaLayout';

export const HUDOverlay: React.FC = () => {
  const hud = useAppStore((s) => s.hud);
  const cameraMode = useAppStore((s) => s.cameraMode);
  const setCameraMode = useAppStore((s) => s.setCameraMode);
  const togglePause = useAppStore((s) => s.togglePause);
  const selectedArenaId = useAppStore((s) => s.selectedArenaId);

  const currentArena = ARENAS.find((a) => a.id === selectedArenaId) || ARENAS[0];

  return (
    <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4 overflow-hidden select-none">
      {/* 1. Fullscreen Damage Flash Vignette */}
      {hud.combat.recentHitOnPlayer && (
        <div className="absolute inset-0 border-8 border-rose-600/60 bg-rose-950/20 pointer-events-none animate-pulse transition-opacity duration-75" />
      )}

      {/* 2. Hit Marker on Enemy Crosshair Feedback */}
      {hud.combat.recentHitOnEnemy && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-12 h-12 border-2 border-amber-400 rotate-45 scale-125 transition-transform duration-100 shadow-[0_0_12px_#f59e0b]" />
        </div>
      )}

      {/* 3. Out of Bounds Alert */}
      {hud.combat.outOfBoundsWarning && (
        <div className="absolute top-56 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-950/90 border border-rose-500 text-rose-200 font-mono text-xs animate-bounce shadow-2xl z-30">
          <AlertOctagon className="w-4 h-4 text-rose-400 animate-spin" />
          <span>BOUNDARY WARNING: STRONG GALE DRIFTING AIRSHIP! TURN BACK!</span>
        </div>
      )}

      {/* 4. Top Center: Tactical Naval Compass */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-auto z-20">
        <Compass
          headingDeg={hud.player.heading}
          enemyBearingDeg={hud.enemy.bearing}
          enemyDistance={hud.enemy.distance}
          enemyRelativeAltitude={hud.enemy.relativeAltitude}
          hasLineOfSight={hud.enemy.hasLineOfSight}
          inCloud={hud.enemy.inCloud}
          enemyInPortArc={hud.player.enemyInPortArc}
          enemyInStarboardArc={hud.player.enemyInStarboardArc}
          enemyInHarpoonArc={hud.player.enemyInHarpoonArc}
        />
      </div>

      {/* 5. Top Header Row: Controls (Left) and Target Info (Right) */}
      <div className="flex items-start justify-between w-full pointer-events-none">
        {/* Top Left: Pause, Camera Toggle & Recenter */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={togglePause}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80 text-xs font-mono transition-colors shadow-lg"
          >
            <Pause className="w-3.5 h-3.5 text-amber-400" />
            <span>PAUSE [ESC]</span>
          </button>
          <button
            onClick={() => setCameraMode((prev) => (prev === 'chase' ? 'tactical' : 'chase'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80 text-xs font-mono transition-colors shadow-lg"
          >
            <Camera className="w-3.5 h-3.5 text-sky-400" />
            <span className="uppercase">{cameraMode} CAM [C]</span>
          </button>
          <button
            onClick={() => {
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV', key: 'v' }));
              setTimeout(() => {
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyV', key: 'v' }));
              }, 50);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80 text-xs font-mono transition-colors shadow-lg"
            title="Recenter camera behind ship"
          >
            <RotateCcw className="w-3 h-3 text-purple-400" />
            <span>RECENTER [V]</span>
          </button>
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 text-xs font-mono text-slate-300 shadow-lg">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-amber-300 font-bold truncate max-w-[150px] lg:max-w-none">{currentArena.name}</span>
          </div>
        </div>

        {/* Top Right: Target Info */}
        <div className="pointer-events-auto">
          <EnemyTargetPanel enemy={hud.enemy} />
        </div>
      </div>

      {/* 5. Center Reticle (Subtle Naval Gunner Sights) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none opacity-45 flex items-center justify-center">
        <div className="w-8 h-8 border border-slate-400/50 rounded-full" />
        <div className="absolute w-12 h-0.5 bg-slate-400/30" />
        <div className="absolute h-12 w-0.5 bg-slate-400/30" />
      </div>

      {/* 6. Bottom Row: Ship Status, Controls Helper, Weapons Panel */}
      <div className="flex items-end justify-between w-full">
        {/* Bottom Left: Ship Status */}
        <ShipStatusPanel player={hud.player} />

        {/* Bottom Center: Quick Controls Keymap Helper */}
        <div className="hidden lg:flex items-center gap-3 px-4 py-2 rounded-xl bg-slate-900/80 backdrop-blur-sm border border-slate-700/60 text-[11px] font-mono text-slate-300 shadow-xl">
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-bold">W/S</span>
            <span>Throttle</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-bold">A/D</span>
            <span>Steer</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-purple-300 font-bold">▲▼◀▶</span>
            <span>Pan Cam</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300 font-bold">R/F</span>
            <span>Altitude</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-rose-300 font-bold">J/K</span>
            <span>Cannons</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-400 font-bold">L / Space</span>
            <span>Harpoon</span>
          </div>
        </div>

        {/* Bottom Right: Weapons Battery */}
        <WeaponsPanel player={hud.player} />
      </div>
    </div>
  );
};
