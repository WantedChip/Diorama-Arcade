import React, { useState, useEffect, useCallback } from 'react';
import { GameDefinition, GameMountProps } from './types';
import { useHubStore } from './store';

export interface UseGameModuleResult {
  GameComponent: React.ComponentType<GameMountProps> | null;
  loading: boolean;
  error: Error | null;
  reload: () => Promise<void>;
}

/**
 * Hook to dynamically import and track a game module's loading lifecycle.
 */
export function useGameModule(
  game: GameDefinition | undefined,
  autoLoad = true
): UseGameModuleResult {
  const [loading, setLoading] = useState<boolean>(autoLoad && !!game);
  const [error, setError] = useState<Error | null>(null);
  const [GameComponent, setGameComponent] = useState<React.ComponentType<GameMountProps> | null>(null);
  const markLastPlayed = useHubStore((state) => state.markLastPlayed);

  const load = useCallback(async () => {
    if (!game) {
      setGameComponent(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const mod = await game.load();
      const Component =
        (mod as any).GameComponent ||
        (mod as any).default?.GameComponent ||
        (mod as any).default;

      if (!Component) {
        throw new Error(
          `Module for '${game.id}' was loaded, but did not export a valid 'GameComponent'.`
        );
      }

      setGameComponent(() => Component);
      markLastPlayed(game.id);
      setLoading(false);
    } catch (err) {
      console.error(`[Diorama Hub] Failed to load game '${game.id}':`, err);
      setError(err instanceof Error ? err : new Error(String(err)));
      setLoading(false);
    }
  }, [game, markLastPlayed]);

  useEffect(() => {
    if (autoLoad && game) {
      load();
    }
  }, [game, autoLoad, load]);

  return {
    GameComponent,
    loading,
    error,
    reload: load,
  };
}
export default useGameModule;
