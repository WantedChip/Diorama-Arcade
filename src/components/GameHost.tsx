import React, { Component, ErrorInfo, ReactNode, useCallback } from 'react';
import { GameDefinition, GameId, GameMountProps, HubGameEvent, HubSettings } from '../hub/types';
import { useHubStore } from '../hub/store';
import { handleHubGameEvent } from '../hub/events';
import { useGameModule } from '../hub/useGameModule';
import { getGameById } from '../hub/registry';
import Loader from './Loader';
import ErrorScreen from './ErrorScreen';

export interface GameHostProps {
  game?: GameDefinition;
  gameId?: GameId;
  onExit: () => void;
  onGameEvent?: (event: HubGameEvent) => void;
  settings?: HubSettings;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback: (error: Error, reset: () => void) => ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class GameErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Diorama GameHost] Game runtime crash caught by boundary:', error, errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      return this.props.fallback(this.state.error, this.reset);
    }
    return this.props.children;
  }
}

export const GameHost: React.FC<GameHostProps> = ({
  game: propGame,
  gameId,
  onExit,
  onGameEvent,
  settings: propSettings,
}) => {
  const storeSettings = useHubStore((state) => state.settings);
  const activeSettings = propSettings || storeSettings;

  const resolvedGame = propGame || (gameId ? getGameById(gameId) : undefined);

  if (!resolvedGame) {
    return (
      <ErrorScreen
        message={`Cartridge error: Specimen ID "${gameId || 'unknown'}" could not be mounted.`}
        onRetry={onExit}
        onBackToHub={onExit}
      />
    );
  }

  return (
    <GameHostInner
      game={resolvedGame}
      onExit={onExit}
      onGameEvent={onGameEvent}
      settings={activeSettings}
    />
  );
};

interface GameHostInnerProps {
  game: GameDefinition;
  onExit: () => void;
  onGameEvent?: (event: HubGameEvent) => void;
  settings: HubSettings;
}

const GameHostInner: React.FC<GameHostInnerProps> = ({
  game,
  onExit,
  onGameEvent,
  settings,
}) => {
  const { GameComponent, loading, error, reload } = useGameModule(game);

  const handleGameEvent = useCallback(
    (event: HubGameEvent) => {
      if (onGameEvent) {
        onGameEvent(event);
      }
      handleHubGameEvent(game.id, event);
    },
    [game.id, onGameEvent]
  );

  return (
    <div
      className="game-host"
      data-game-id={game.id}
      style={
        {
          '--game-accent': game.accentColor,
          '--game-secondary': game.secondaryColor,
        } as React.CSSProperties
      }
    >
      <div className="game-host-viewport">
        {loading && <Loader game={game} onCancel={onExit} />}

        {!loading && error && (
          <ErrorScreen
            message={`Failed to start "${game.title}". Check console for diagnostics or try reloading.`}
            error={error}
            onRetry={reload}
            onBackToHub={onExit}
          />
        )}

        {!loading && !error && GameComponent && (
          <GameErrorBoundary
            fallback={(crashErr, reset) => (
              <ErrorScreen
                message={`The game "${game.title}" experienced an unexpected runtime crash.`}
                error={crashErr}
                onRetry={() => {
                  reset();
                  reload();
                }}
                onBackToHub={onExit}
              />
            )}
          >
            <GameComponent
              gameId={game.id}
              onExit={onExit}
              onGameEvent={handleGameEvent}
              settings={settings}
            />
          </GameErrorBoundary>
        )}
      </div>
    </div>
  );
};

export default GameHost;
