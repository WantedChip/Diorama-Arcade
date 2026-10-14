import React from 'react';
import { Link } from 'react-router-dom';
import { Play, RotateCcw, Clock, Trophy, Flame } from 'lucide-react';
import { LastPlayedRecord } from '../hub/types';
import { getGameById } from '../hub/registry';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';

interface LastPlayedCardProps {
  lastPlayed: LastPlayedRecord;
}

export const LastPlayedCard: React.FC<LastPlayedCardProps> = ({ lastPlayed }) => {
  const game = getGameById(lastPlayed.gameId);
  const gameResults = useHubStore((s) => s.gameResults);
  const result = gameResults[lastPlayed.gameId];

  if (!game) return null;

  const formattedDate = new Date(lastPlayed.playedAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <section className="mb-10 w-full" aria-label="Hot-Resume Specimen Cassette">
      <div
        className="chassis-panel relative flex flex-col md:flex-row items-center justify-between gap-4 overflow-hidden p-4 sm:p-6 border border-[#3a475c] bg-gradient-to-r from-[#121720] via-[#0e1218] to-[#121720]"
        style={{ '--card-accent': game.accentColor } as React.CSSProperties}
      >
        {/* Accent left indicator rail */}
        <div
          className="absolute left-0 top-0 bottom-0 w-1.5"
          style={{ backgroundColor: game.accentColor }}
        />

        {/* Left: Specimen Resume Meta */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pl-2">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[6px] border bg-[#08090c] shadow-lg"
            style={{ borderColor: game.accentColor }}
          >
            <RotateCcw className="h-6 w-6" style={{ color: game.accentColor }} />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#ff9f1c]">
                HOT-RESUME // ACTIVE CASSETTE
              </span>
              <span className="text-[#475569]">•</span>
              <span className="flex items-center gap-1 font-mono text-[10px] text-[#94a3b8]">
                <Clock className="h-3 w-3" />
                {formattedDate}
              </span>
              {result && (
                <span
                  className={`ml-1 rounded-[3px] border px-1.5 py-0.2 font-mono text-[9px] font-bold uppercase tracking-wider ${
                    result.result === 'victory'
                      ? 'border-[#22c55e]/50 bg-[#22c55e]/15 text-[#86efac]'
                      : 'border-[#ef4444]/50 bg-[#ef4444]/15 text-[#fca5a5]'
                  }`}
                >
                  LAST: {result.result} {result.score ? `(${result.score} PTS)` : ''}
                </span>
              )}
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight text-[#f1f5f9]">
              {game.title}: <span className="font-sans font-medium text-base text-[#94a3b8]">{game.subtitle}</span>
            </h2>
            <p className="font-sans text-xs text-[#64748b] mt-0.5 max-w-xl">
              {game.tagline}
            </p>
          </div>
        </div>

        {/* Right: Authoritative Quick Launch Button */}
        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <Link
            to={game.path}
            onClick={() => soundFx.playClick(900)}
            className="tactile-btn text-xs font-mono font-bold tracking-wider py-2.5 px-4"
          >
            DOSSIER
          </Link>

          <Link
            to={game.path}
            onClick={() => soundFx.playEngageChime()}
            className="tactile-btn tactile-btn-primary flex items-center gap-2 py-2.5 px-6 font-mono text-xs font-bold tracking-wider"
            style={{
              backgroundColor: game.accentColor,
              borderColor: game.accentColor,
              color: '#08090c',
            }}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>RESUME SIMULATION</span>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default LastPlayedCard;
