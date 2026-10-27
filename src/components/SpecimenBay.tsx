import React, { useState } from 'react';
import { Star, Play, Activity, Clock, Trophy, ShieldAlert, Cpu } from 'lucide-react';
import { SpecimenSchematic } from './SpecimenSchematic';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';
import type { GameDefinition, GameId } from '../hub/types';

interface SpecimenBayProps {
  game: GameDefinition;
  onLaunch: (gameId: GameId) => void;
}

export const SpecimenBay: React.FC<SpecimenBayProps> = ({ game, onLaunch }) => {
  const [isHovered, setIsHovered] = useState(false);

  const favorites = useHubStore((state) => state.favorites);
  const toggleFavorite = useHubStore((state) => state.toggleFavorite);
  const lastPlayedRecord = useHubStore((state) => state.lastPlayed);
  const gameResults = useHubStore((state) => state.gameResults);
  const settings = useHubStore((state) => state.settings);

  const isFavorite = favorites.includes(game.id);
  const isLastPlayedGame = lastPlayedRecord?.gameId === game.id;
  const result = gameResults[game.id];

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !isFavorite;
    soundFx.playToggle(next);
    toggleFavorite(game.id);
  };

  const handleLaunchClick = () => {
    soundFx.playEngageChime();
    onLaunch(game.id);
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return '--';
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  };

  const formatPlayedAt = (isoString?: string) => {
    if (!isoString) return 'NO TELEMETRY RECORDED';
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).toUpperCase();
    } catch {
      return isoString;
    }
  };

  return (
    <article
      id={`bay-${game.id}`}
      className="hardware-bay p-5 sm:p-7 space-y-6 scroll-mt-20 transition-all duration-200"
      onMouseEnter={() => {
        setIsHovered(true);
        soundFx.playHoverTick(2200);
      }}
      onMouseLeave={() => setIsHovered(false)}
      aria-labelledby={`title-${game.id}`}
    >
      {/* 1. Bay Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center gap-3">
          {/* Specimen Code */}
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--amber-core)] bg-[var(--bg-recessed)] px-2.5 py-1 rounded border border-[var(--border-machined)]">
            <span className="status-led" />
            <span>{game.specimenCode || 'DA-0X'}</span>
          </div>

          <div>
            <h2
              id={`title-${game.id}`}
              className="font-display font-extrabold text-xl sm:text-2xl text-[var(--text-primary)] tracking-tight uppercase"
            >
              {game.title}
            </h2>
          </div>
        </div>

        {/* Right Header: Classification Tag & Physical Favorite Switch */}
        <div className="flex items-center gap-2.5">
          <span className="stencil-badge">{game.classification || game.subtitle}</span>

          {/* Physical Favorite Toggle */}
          <button
            type="button"
            onClick={handleFavoriteClick}
            className={`btn-hardware text-xs py-1 px-2.5 ${isFavorite ? 'active' : ''}`}
            title={isFavorite ? 'Unpin from favorites' : 'Pin to favorites'}
            aria-label={`Favorite ${game.title}`}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                isFavorite
                  ? 'fill-[var(--amber-core)] text-[var(--amber-core)]'
                  : 'text-[var(--text-stencil)]'
              }`}
            />
            <span className="text-[10px] hidden sm:inline">
              {isFavorite ? 'FAV PINNED' : 'PIN'}
            </span>
          </button>
        </div>
      </div>

      {/* 2. Main Grid: Schematic Viewport + Briefing Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Vector Schematic Viewport */}
        <div className="lg:col-span-5 space-y-3">
          <SpecimenSchematic
            gameId={game.id}
            specimenCode={game.specimenCode || 'DA-0X'}
            isHovered={isHovered}
            reducedMotion={settings.reducedMotion}
          />
          <div className="flex justify-between items-center text-[10px] font-mono text-[var(--text-stencil)] px-1">
            <span>DIORAMA CORE ARCHITECTURE</span>
            <span className="text-[var(--emerald-nominal)] font-semibold">STATUS: NOMINAL</span>
          </div>
        </div>

        {/* Right Column: Briefing Lore, Physics Traits, Audio Profile, Keycap Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* Briefing Lore */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono tracking-widest text-[var(--text-stencil)] uppercase font-semibold">
              SIMULATION BRIEFING // LORE
            </div>
            <p className="font-sans text-sm text-[var(--text-primary)] leading-relaxed">
              {game.description}
            </p>
          </div>

          {/* Technical Specs: Physics & Audio Profile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
            <div className="bg-[var(--bg-recessed)] p-3 rounded border border-[var(--border-hairline)] space-y-1">
              <div className="text-[10px] font-bold text-[var(--amber-core)] flex items-center gap-1.5">
                <Cpu className="w-3 h-3" />
                <span>PHYSICS ENGINE TRAITS</span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-sans">
                {game.physicsTraits || 'Custom discrete step integration'}
              </div>
            </div>

            <div className="bg-[var(--bg-recessed)] p-3 rounded border border-[var(--border-hairline)] space-y-1">
              <div className="text-[10px] font-bold text-[var(--cyan-sonar)] flex items-center gap-1.5">
                <Activity className="w-3 h-3" />
                <span>PROCEDURAL AUDIO PROFILE</span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] font-sans">
                {game.audioProfile || 'Real-time Web Audio additive synthesis'}
              </div>
            </div>
          </div>

          {/* Physical Keycap Control Matrix */}
          <div className="space-y-2">
            <div className="text-[10px] font-mono tracking-widest text-[var(--text-stencil)] uppercase font-semibold">
              PHYSICAL KEYCAP CONTROL MATRIX
            </div>
            <div className="keycap-matrix">
              {game.controlMatrix && game.controlMatrix.length > 0 ? (
                game.controlMatrix.map((ctrl, idx) => (
                  <span
                    key={idx}
                    className="keycap-group"
                    onMouseEnter={() => soundFx.playHoverTick(2400)}
                  >
                    <span className="keycap">{ctrl.key}</span>
                    <span className="keycap-label">{ctrl.label}</span>
                  </span>
                ))
              ) : (
                game.controls.map((c, idx) => (
                  <span key={idx} className="keycap-group">
                    <span className="keycap-label">{c}</span>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Hardware Row: Live Local Telemetry LCD Readout & Launch Trigger */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-2 border-t border-[var(--border-hairline)]">
        {/* LCD Telemetry Display */}
        <div className="md:col-span-7">
          <div className="lcd-readout flex flex-wrap items-center justify-between gap-4 text-xs">
            {/* Last Outcome */}
            <div>
              <span className="text-[10px] text-[var(--text-stencil)] block font-semibold">
                LAST MISSION OUTCOME
              </span>
              <span className="font-bold tracking-wider">
                {result ? (
                  <span
                    className={
                      result.result === 'victory'
                        ? 'text-[var(--emerald-nominal)]'
                        : result.result === 'defeat'
                        ? 'text-[var(--crimson-hazard)]'
                        : 'text-[var(--amber-bright)]'
                    }
                  >
                    {result.result.toUpperCase()}
                  </span>
                ) : (
                  <span className="text-[var(--text-stencil)]">STANDBY // NO LOGS</span>
                )}
              </span>
            </div>

            {/* Score / Duration */}
            <div>
              <span className="text-[10px] text-[var(--text-stencil)] block font-semibold">
                SESSION RECORD
              </span>
              <span className="text-[var(--text-primary)] font-bold">
                {result?.score !== undefined ? `SCORE: ${result.score}` : 'SCORE: --'}
                <span className="text-[var(--text-stencil)] mx-1.5">•</span>
                <span>{formatDuration(result?.durationMs)}</span>
              </span>
            </div>

            {/* Timestamp */}
            <div className="text-right hidden sm:block">
              <span className="text-[10px] text-[var(--text-stencil)] block font-semibold">
                LAST ENGAGED
              </span>
              <span className="text-[var(--text-secondary)] font-mono text-[11px]">
                {result ? formatPlayedAt(result.endedAt) : (isLastPlayedGame && lastPlayedRecord?.playedAt ? formatPlayedAt(lastPlayedRecord.playedAt) : 'STANDBY')}
              </span>
            </div>
          </div>
        </div>

        {/* Launch Trigger Button ("ENGAGE SPECIMEN") */}
        <div className="md:col-span-5">
          <button
            type="button"
            onClick={handleLaunchClick}
            className="btn-engage"
            aria-label={`Engage ${game.title} simulation`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>ENGAGE {game.specimenCode || 'SPECIMEN'} // LAUNCH</span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default SpecimenBay;
