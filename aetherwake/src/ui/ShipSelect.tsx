import React, { useState } from 'react';
import { useAppStore } from '../state/appStore';
import { PLAYER_SHIP_PRESETS } from '../data/shipPresets';
import { ENEMY_CAPTAINS } from '../data/enemyCaptains';
import { ARENAS } from '../data/arenaLayout';
import { audioSystem } from '../game/simulation/AudioSystem';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Shield,
  Crosshair,
  MapPin,
  Flame,
  Wind,
  Mountain,
  Compass,
  Check,
} from 'lucide-react';

type SetupTab = 'ship' | 'arena' | 'captain';

export const ShipSelect: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SetupTab>('ship');

  const selectedShipId = useAppStore((s) => s.selectedPlayerPresetId);
  const selectedCaptainId = useAppStore((s) => s.selectedEnemyCaptainId);
  const selectedArenaId = useAppStore((s) => s.selectedArenaId);

  const setSelectedPlayerPreset = useAppStore((s) => s.setSelectedPlayerPreset);
  const setSelectedEnemyCaptain = useAppStore((s) => s.setSelectedEnemyCaptain);
  const setSelectedArena = useAppStore((s) => s.setSelectedArena);

  const setPhase = useAppStore((s) => s.setPhase);
  const startBattle = useAppStore((s) => s.startBattle);

  const handleTabChange = (tab: SetupTab) => {
    audioSystem.playUIClick();
    setActiveTab(tab);
  };

  const handleShipPick = (id: string) => {
    audioSystem.playUIClick();
    setSelectedPlayerPreset(id);
  };

  const handleArenaPick = (id: string) => {
    audioSystem.playUIClick();
    setSelectedArena(id);
  };

  const handleCaptainPick = (id: string) => {
    audioSystem.playUIClick();
    setSelectedEnemyCaptain(id);
  };

  const handleLaunch = () => {
    audioSystem.playUIClick();
    startBattle();
  };

  const handleBack = () => {
    audioSystem.playUIClick();
    setPhase('menu');
  };

  const currentShip = PLAYER_SHIP_PRESETS.find((s) => s.id === selectedShipId) || PLAYER_SHIP_PRESETS[0];
  const currentArena = ARENAS.find((a) => a.id === selectedArenaId) || ARENAS[0];
  const currentCaptain = ENEMY_CAPTAINS.find((c) => c.id === selectedCaptainId) || ENEMY_CAPTAINS[0];

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto p-4 md:p-6 bg-slate-950/95 backdrop-blur-md select-none flex flex-col justify-between">
      {/* 1. Top Header Bar */}
      <div className="max-w-6xl mx-auto w-full mb-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-mono transition-colors self-start md:self-auto"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
          <span>MAIN MENU</span>
        </button>

        {/* Segmented Step Selector Buttons */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
          <button
            onClick={() => handleTabChange('ship')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              activeTab === 'ship'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>1. FLAGSHIP</span>
          </button>

          <button
            onClick={() => handleTabChange('arena')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              activeTab === 'arena'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>2. COMBAT ARENA</span>
          </button>

          <button
            onClick={() => handleTabChange('captain')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              activeTab === 'captain'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>3. OPPONENT CAPTAIN</span>
          </button>
        </div>

        <button
          onClick={handleLaunch}
          className="flex items-center gap-2 px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-serif font-bold text-xs tracking-wider transition-all shadow-lg shadow-amber-500/20 self-end md:self-auto"
        >
          <Play className="w-3.5 h-3.5 fill-slate-950" />
          <span>LAUNCH BATTLE</span>
        </button>
      </div>

      {/* 2. Main Content Tab Views */}
      <div className="max-w-6xl mx-auto w-full my-auto py-2">
        {/* TAB 1: FLAGSHIP SELECTION */}
        {activeTab === 'ship' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-100 tracking-wide">
                  Commission Your Flagship
                </h2>
                <p className="text-xs text-slate-400 font-sans mt-0.5">
                  Select your combat airship and master its broadside batteries and flight handling.
                </p>
              </div>
              <button
                onClick={() => handleTabChange('arena')}
                className="hidden md:flex items-center gap-1 text-xs font-mono text-amber-400 hover:text-amber-300 font-bold"
              >
                <span>CHOOSE ARENA</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PLAYER_SHIP_PRESETS.map((preset) => {
                const isSelected = preset.id === selectedShipId;
                return (
                  <div
                    key={preset.id}
                    onClick={() => handleShipPick(preset.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all duration-150 flex flex-col justify-between ${
                      isSelected
                        ? 'bg-amber-950/30 border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.25)]'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-serif font-bold text-base text-slate-100">
                          {preset.name}
                        </h3>
                        <span className="font-mono text-xs text-amber-300 font-semibold">
                          {preset.role}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-sans mb-3">{preset.tagline}</p>

                      {/* Stat Meters */}
                      <div className="grid grid-cols-3 gap-2 text-[11px] font-mono mb-3">
                        <div className="bg-slate-950/70 p-1.5 rounded border border-slate-800/80">
                          <span className="text-slate-500 block text-[9px] uppercase">Hull</span>
                          <span className="font-bold text-amber-300">{preset.hull} HP</span>
                        </div>
                        <div className="bg-slate-950/70 p-1.5 rounded border border-slate-800/80">
                          <span className="text-slate-500 block text-[9px] uppercase">Speed</span>
                          <span className="font-bold text-sky-300">{preset.maxSpeed} kn</span>
                        </div>
                        <div className="bg-slate-950/70 p-1.5 rounded border border-slate-800/80">
                          <span className="text-slate-500 block text-[9px] uppercase">Rudder</span>
                          <span className="font-bold text-emerald-300">{preset.yawTorque.toFixed(1)}</span>
                        </div>
                      </div>

                      {/* Weapons summary */}
                      <div className="space-y-1 text-[11px] font-mono text-slate-300 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/60">
                        {preset.weapons.map((w) => (
                          <div key={w.id} className="flex items-center justify-between text-slate-400">
                            <span>{w.name}</span>
                            <span className="text-slate-200 font-bold">{w.damage} dmg</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-500">
                        {isSelected ? 'CURRENT FLAGSHIP' : 'CLICK TO SELECT'}
                      </span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-amber-400 font-bold">
                          <Check className="w-3.5 h-3.5" /> SELECTED
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: COMBAT ARENA SELECTION (4 MAPS) */}
        {activeTab === 'arena' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-100 tracking-wide">
                  Select Combat Theater
                </h2>
                <p className="text-xs text-slate-400 font-sans mt-0.5">
                  Choose your floating island battlefield, altitude ceilings, and atmospheric weather conditions.
                </p>
              </div>
              <button
                onClick={() => handleTabChange('captain')}
                className="hidden md:flex items-center gap-1 text-xs font-mono text-amber-400 hover:text-amber-300 font-bold"
              >
                <span>CHOOSE OPPONENT</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ARENAS.map((arena) => {
                const isSelected = arena.id === selectedArenaId;
                const islandCount = arena.islands.length;
                const cloudCount = arena.clouds.length;

                return (
                  <div
                    key={arena.id}
                    onClick={() => handleArenaPick(arena.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all duration-150 relative overflow-hidden flex flex-col justify-between ${
                      isSelected
                        ? 'bg-amber-950/30 border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.25)]'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div>
                      {/* Arena Header */}
                      <div className="flex items-start justify-between mb-1 gap-2">
                        <div>
                          <h3 className="font-serif font-bold text-base text-slate-100 flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>{arena.name}</span>
                          </h3>
                          <span className="text-xs text-amber-300 font-mono block mt-0.5">
                            {arena.tagline}
                          </span>
                        </div>

                        {/* Unboxed metadata: Difficulty and Weather */}
                        <div className="text-right shrink-0">
                          <span
                            className={`text-[10px] font-mono font-bold uppercase tracking-wider block ${
                              arena.difficulty === 'Hazardous'
                                ? 'text-rose-400'
                                : arena.difficulty === 'Challenging'
                                ? 'text-amber-400'
                                : 'text-emerald-400'
                            }`}
                          >
                            {arena.difficulty}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400 font-sans my-2.5 leading-relaxed">
                        {arena.description}
                      </p>

                      {/* Terrain & Tactical Briefing Box */}
                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 text-xs font-mono space-y-1.5 mb-2">
                        <div className="flex items-center justify-between text-slate-300">
                          <span className="text-slate-500">ATMOSPHERE:</span>
                          <span className="text-slate-200">{arena.weather}</span>
                        </div>
                        <div className="flex items-center justify-between text-slate-300">
                          <span className="text-slate-500">TOPOGRAPHY:</span>
                          <span className="text-amber-300">
                            {islandCount} Floating Islands · {cloudCount} Cloud Volumes
                          </span>
                        </div>
                        {arena.tacticalNote && (
                          <div className="pt-1 border-t border-slate-800 text-[11px] text-slate-400 leading-normal">
                            <span className="text-amber-400 font-bold mr-1">BRIEFING:</span>
                            {arena.tacticalNote}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-500">
                        {isSelected ? 'ACTIVE COMBAT ZONE' : 'CLICK TO SELECT'}
                      </span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-amber-400 font-bold">
                          <Check className="w-3.5 h-3.5" /> SELECTED
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: OPPONENT CAPTAIN SELECTION */}
        {activeTab === 'captain' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-100 tracking-wide">
                  Select Opponent Captain
                </h2>
                <p className="text-xs text-slate-400 font-sans mt-0.5">
                  Each rival captain brings distinct combat doctrines, preferred ranges, and tactical styles.
                </p>
              </div>
              <button
                onClick={handleLaunch}
                className="hidden md:flex items-center gap-1 text-xs font-mono text-amber-400 hover:text-amber-300 font-bold"
              >
                <span>ENGAGE BATTLE</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ENEMY_CAPTAINS.map((captain) => {
                const isSelected = captain.id === selectedCaptainId;
                return (
                  <div
                    key={captain.id}
                    onClick={() => handleCaptainPick(captain.id)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all duration-150 flex flex-col justify-between ${
                      isSelected
                        ? 'bg-rose-950/30 border-rose-400 shadow-[0_0_18px_rgba(244,63,94,0.25)]'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <div>
                          <h3 className="font-serif font-bold text-base text-slate-100">
                            {captain.name}
                          </h3>
                          <span className="text-xs text-slate-400 font-mono italic">
                            "{captain.title}" • {captain.shipConfig.name}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-mono uppercase font-bold tracking-wider ${
                            captain.doctrine === 'duelist' ? 'text-amber-300' : 'text-rose-400'
                          }`}
                        >
                          {captain.doctrine === 'duelist' ? 'Sniper / Duelist' : 'Ram / Boarder'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-400 font-sans my-2.5 leading-relaxed">
                        {captain.description}
                      </p>

                      {/* Tactics Briefing Box */}
                      <div className="bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80 text-xs font-mono space-y-1">
                        <div className="text-slate-300 flex items-center justify-between">
                          <span className="text-slate-500">ENGAGEMENT RANGE:</span>
                          <span className="text-amber-300 font-bold">{captain.preferredRange}m</span>
                        </div>
                        <div className="text-slate-300 flex items-center justify-between">
                          <span className="text-slate-500">SIGNATURE TACTIC:</span>
                          <span className="text-slate-200">
                            {captain.doctrine === 'duelist'
                              ? 'Long-range broadside kiting & high altitude cover'
                              : 'Canyon ambush, harpoon tethering, & prow ramming'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-500">
                        {isSelected ? 'CURRENT OPPONENT' : 'CLICK TO SELECT'}
                      </span>
                      {isSelected && (
                        <span className="flex items-center gap-1 text-rose-400 font-bold">
                          <Check className="w-3.5 h-3.5" /> SELECTED
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. Bottom Summary Status Bar */}
      <div className="max-w-6xl mx-auto w-full pt-3 border-t border-slate-800/80 flex flex-col md:flex-row items-center justify-between gap-3 text-slate-400 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div>
            <span className="text-slate-500">FLAGSHIP: </span>
            <span className="text-slate-200 font-bold">{currentShip.name}</span>
          </div>
          <div>
            <span className="text-slate-500">ARENA: </span>
            <span className="text-amber-400 font-bold">{currentArena.name}</span>
          </div>
          <div>
            <span className="text-slate-500">OPPONENT: </span>
            <span className="text-rose-400 font-bold">{currentCaptain.name}</span>
          </div>
        </div>

        <button
          onClick={handleLaunch}
          className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 transition-transform hover:translate-x-1"
        >
          <span>PROCEED TO BATTLE</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
