import React from 'react';
import { GameDefinition } from '../hub/types';
import { GameCard } from './GameCard';

interface GameGridProps {
  games: GameDefinition[];
  onPrefetchGame?: (gameId: string) => void;
}

export const GameGrid: React.FC<GameGridProps> = ({ games, onPrefetchGame }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
      {games.map((game, index) => (
        <GameCard
          key={game.id}
          game={game}
          index={index}
          onPrefetch={() => onPrefetchGame?.(game.id)}
        />
      ))}
    </div>
  );
};

export default GameGrid;
