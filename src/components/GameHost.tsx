import React, { Component, ErrorInfo, ReactNode, useCallback } from 'react';
import { GameDefinition, GameMountProps, HubGameEvent } from '../hub/types';
import { useHubStore } from '../hub/store';
import { handleHubGameEvent } from '../hub/events';
import { useGameModule } from '../hub/useGameModule';
import Loader from './Loader';
import ErrorScreen from './ErrorScreen';

interface GameHostProps {
  game: GameDefinition;
  onExit: () => void;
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

export const GameHost: React.FC<GameHostProps> = ({ game, onExit }) => {
  const settings = useHubStore((state) => state.settings);
  const { GameComponent, loading, error, reload } = useGameModule(game);

  const handleGameEvent = useCallback(
    (event: HubGameEvent) => {
      handleHubGameEvent(game.id, event);
    },
    [game.id]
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
      {/* Subtle emergency exit / pause hint bar */}
      <div className="game-host-exit-bar">
        <button
          type="button"
          onClick={onExit}
          className="game-host-exit-btn"
          title="Exit to Hub (Esc)"
          aria-label="Exit Game to Hub"
        >
          <span>&larr;</span>
          <span>Quit to Hub</span>
        </button>
      </div>

      <div className="game-host-viewport">
        {loading && (
          <Loader game={game} onCancel={onExit} />
        )}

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
