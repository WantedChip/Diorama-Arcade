import { GameId, HubGameEvent, LastGameResult } from './types';
import { useHubStore } from './store';

/**
 * Dispatches and records events emitted from running games.
 */
export function handleHubGameEvent(gameId: GameId, event: HubGameEvent): void {
  const store = useHubStore.getState();

  switch (event.type) {
    case 'started':
      store.markLastPlayed(gameId);
      break;

    case 'result': {
      const resultRecord: LastGameResult = {
        gameId,
        result: event.result,
        score: event.score,
        durationMs: event.durationMs,
        reason: event.reason,
        endedAt: new Date().toISOString(),
      };
      store.setGameResult(gameId, resultRecord);
      break;
    }

    case 'progress':
      // Progress telemetry hook for extensions or diagnostics
      break;
  }
}
