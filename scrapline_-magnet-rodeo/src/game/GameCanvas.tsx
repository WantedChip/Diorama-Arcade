import React, { useEffect, useRef } from 'react';
import { GameSimulation, PlayerInput } from './simulation/GameSimulation';
import { ArenaRenderer } from './rendering/ArenaRenderer';
import { HUDState, MatchPhase } from '../types/game';

interface GameCanvasProps {
  simulation: GameSimulation;
  onHUDUpdate: (hud: HUDState) => void;
  onPhaseChange?: (phase: MatchPhase) => void;
  onPauseToggle: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  simulation,
  onHUDUpdate,
  onPhaseChange,
  onPauseToggle,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<ArenaRenderer | null>(null);

  // Player input state
  const inputRef = useRef<PlayerInput>({
    forward: false,
    reverse: false,
    turnLeft: false,
    turnRight: false,
    boostPressed: false,
    tetherPressed: false,
  });

  const lastPhaseRef = useRef<MatchPhase>(simulation.phase);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize 3D renderer
    const renderer = new ArenaRenderer(containerRef.current);
    rendererRef.current = renderer;

    // Setup input listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') {
        inputRef.current.forward = true;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        inputRef.current.reverse = true;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        inputRef.current.turnLeft = true;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        inputRef.current.turnRight = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        inputRef.current.boostPressed = true;
      } else if (code === 'Space') {
        inputRef.current.tetherPressed = true;
        e.preventDefault();
      } else if (code === 'Escape') {
        onPauseToggle();
        e.preventDefault();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') {
        inputRef.current.forward = false;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        inputRef.current.reverse = false;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        inputRef.current.turnLeft = false;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        inputRef.current.turnRight = false;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        inputRef.current.boostPressed = false;
      } else if (code === 'Space') {
        inputRef.current.tetherPressed = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Fixed timestep loop
    const fixedDt = 1 / 60;
    let lastTime = performance.now();
    let accumulator = 0;
    let animFrameId: number;
    let lastHudTime = 0;

    const gameLoop = (time: number) => {
      const frameDelta = Math.min((time - lastTime) / 1000, 0.1); // clamp at 100ms
      lastTime = time;
      accumulator += frameDelta;

      // Run fixed physics steps
      while (accumulator >= fixedDt) {
        simulation.update(fixedDt, inputRef.current);
        accumulator -= fixedDt;
      }

      // Check phase change
      if (simulation.phase !== lastPhaseRef.current) {
        lastPhaseRef.current = simulation.phase;
        if (onPhaseChange) {
          onPhaseChange(simulation.phase);
        }
      }

      // Render 3D frame
      if (rendererRef.current) {
        rendererRef.current.render(simulation);
      }

      // Throttled HUD update (~25Hz)
      if (time - lastHudTime > 40) {
        lastHudTime = time;
        onHUDUpdate(simulation.getHUDState());
      }

      animFrameId = requestAnimationFrame(gameLoop);
    };

    animFrameId = requestAnimationFrame(gameLoop);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      renderer.destroy();
      rendererRef.current = null;
    };
  }, [simulation, onHUDUpdate, onPhaseChange, onPauseToggle]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full overflow-hidden bg-neutral-950 select-none cursor-crosshair"
    />
  );
};
