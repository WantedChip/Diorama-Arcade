import React, { useState, useEffect } from 'react';
import { getAllGames } from '../hub/registry';
import GameGrid from '../components/GameGrid';
import { Terminal, Database, Filter } from 'lucide-react';
import { soundFx } from '../hub/soundFx';

export const LibraryPage: React.FC = () => {
  const allGames = getAllGames();
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    document.title = 'Specimen Catalog Archive — Diorama Arcade';
  }, []);

  const filteredGames = allGames.filter((game) => {
    if (filter === 'all') return true;
    return game.id === filter;
  });

  const handleSelectFilter = (f: string) => {
    soundFx.playClick(800);
    setFilter(f);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header Banner */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#232b38] pb-6">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-1.5">
            <Database className="h-3.5 w-3.5" />
            <span>ARCHIVAL REPOSITORY // INDEX 02</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#f1f5f9]">
            Specimen Catalog
          </h1>
          <p className="font-sans text-xs sm:text-sm text-[#94a3b8] mt-1 max-w-xl">
            Index of all mounted miniature kinetic environments. Select a cartridge to inspect operational parameters.
          </p>
        </div>

        {/* Filter Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectFilter('all')}
            className={`tactile-btn font-mono text-[11px] py-1.5 px-3 ${
              filter === 'all'
                ? 'border-[#ff9f1c] bg-[#ff9f1c]/15 text-[#ff9f1c] font-bold shadow-[0_2px_0_#b36b00]'
                : 'text-[#94a3b8]'
            }`}
          >
            ALL SPECIMENS ({allGames.length})
          </button>
          {allGames.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSelectFilter(g.id)}
              className={`tactile-btn font-mono text-[11px] py-1.5 px-3 ${
                filter === g.id
                  ? 'border-[#ff9f1c] bg-[#ff9f1c]/15 text-[#ff9f1c] font-bold shadow-[0_2px_0_#b36b00]'
                  : 'text-[#94a3b8]'
              }`}
            >
              {g.title}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Specimen Bays */}
      <GameGrid games={filteredGames} />
    </div>
  );
};

export default LibraryPage;
