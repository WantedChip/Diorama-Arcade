import React from 'react';
import { soundFx } from '../hub/soundFx';

interface ErrorScreenProps {
  message?: string;
  error?: Error | null;
  onRetry?: () => void;
  onBackToHub?: () => void;
}

export const ErrorScreen: React.FC<ErrorScreenProps> = ({
  message = 'The specimen simulation experienced an unhandled desynchronization and was automatically isolated by the safety bus.',
  error,
  onRetry,
  onBackToHub,
}) => {
  React.useEffect(() => {
    soundFx.playRelayThump();
  }, []);

  return (
    <div className="host-error p-6 flex items-center justify-center min-h-[70vh]" role="alert">
      <div className="chassis-panel-elevated max-w-lg w-full p-8 space-y-6 text-left border-t-2 border-t-rose-500">
        {/* Masthead telemetry */}
        <div className="flex items-center justify-between text-[10px] font-mono tracking-widest text-[var(--text-dim)] uppercase border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shadow-[0_0_8px_#f43f5e]" />
            <span className="text-rose-400 font-bold">FAULT CODE: 0xERR_MODULE</span>
          </div>
          <span>SAFETY BUS ENGAGED</span>
        </div>

        {/* Fault description */}
        <div className="space-y-3">
          <h2 className="font-heading font-black text-xl text-[var(--text-bone)] tracking-wide">
            SIMULATION COLLAPSE
          </h2>
          <p className="text-xs text-[var(--text-muted)] font-sans leading-relaxed">
            {message}
          </p>
        </div>

        {/* Raw stack or error message box */}
        {error?.message && (
          <div className="telemetry-deck space-y-1">
            <span className="text-[9px] font-mono tracking-widest text-[var(--text-dim)] block">
              DIAGNOSTIC TRACE:
            </span>
            <pre className="text-[11px] font-mono text-rose-300/90 whitespace-pre-wrap break-all max-h-36 overflow-y-auto">
              {error.message}
            </pre>
          </div>
        )}

        {/* Tactile recovery buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {onRetry && (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick(1300);
                onRetry();
              }}
              className="tactile-btn tactile-btn-primary flex-1"
            >
              <span>&olarr; RE-INITIALIZE MODULE</span>
            </button>
          )}
          {onBackToHub && (
            <button
              type="button"
              onClick={() => {
                soundFx.playClick(900);
                onBackToHub();
              }}
              className="tactile-btn flex-1"
            >
              <span>&larr; EJECT TO CONCOURSE</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ErrorScreen;
