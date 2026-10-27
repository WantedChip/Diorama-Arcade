import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { GAME_REGISTRY, getGameById } from '../hub/registry';
import { useHubStore } from '../hub/store';
import { soundFx } from '../hub/soundFx';
import { HardwareTopBezel } from '../components/HardwareTopBezel';
import { HeroConsole } from '../components/HeroConsole';
import { SpecimenBay } from '../components/SpecimenBay';
import { CartridgeTheatre } from '../components/CartridgeTheatre';
import { Footer } from '../components/Footer';
import type { GameId, HubGameEvent } from '../hub/types';

export const ArcadeConsolePage: React.FC = () => {
  const { gameId: routeGameId } = useParams<{ gameId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeGameId, setActiveGameId] = useState<GameId | null>(() => {
    if (routeGameId && getGameById(routeGameId)) {
      return routeGameId as GameId;
    }
    return null;
  });

  const markLastPlayed = useHubStore((state) => state.markLastPlayed);
  const savedScrollY = useRef<number>(0);
  const topBezelRef = useRef<HTMLDivElement | null>(null);

  // Synchronize when route param changes (e.g., via browser Back/Forward)
  useEffect(() => {
    if (routeGameId && getGameById(routeGameId)) {
      setActiveGameId(routeGameId as GameId);
    } else {
      setActiveGameId(null);
    }
  }, [routeGameId]);

  // Update document title dynamically
  useEffect(() => {
    if (activeGameId) {
      const g = getGameById(activeGameId);
      document.title = g ? `${g.title} (${g.specimenCode}) — Diorama Arcade` : 'Diorama Arcade';
    } else {
      document.title = 'Diorama Arcade — Tactile Museum of Dangerous Miniatures';
    }
  }, [activeGameId]);

  const handleLaunchGame = useCallback((gameId: GameId) => {
    // Record current scroll position before locking into theatre mode
    savedScrollY.current = window.scrollY;
    markLastPlayed(gameId);
    setActiveGameId(gameId);

    // Sync URL hash cleanly so browser back button works
    navigate(`/play/${gameId}`);
  }, [markLastPlayed, navigate]);

  const handleEjectGame = useCallback(() => {
    const exitedGameId = activeGameId;
    setActiveGameId(null);

    // Navigate back to root route
    navigate('/', { replace: true });

    // Restore scroll position cleanly
    requestAnimationFrame(() => {
      if (exitedGameId) {
        const bayElement = document.getElementById(`bay-${exitedGameId}`);
        if (bayElement) {
          bayElement.scrollIntoView({ behavior: 'auto' });
          return;
        }
      }
      window.scrollTo({ top: savedScrollY.current, behavior: 'auto' });
    });
  }, [activeGameId, navigate]);

  const handleScrollToFirstBay = () => {
    const firstBay = document.getElementById('bay-aetherwake');
    if (firstBay) {
      firstBay.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleJumpToSpecimen = (gameId: GameId) => {
    const targetBay = document.getElementById(`bay-${gameId}`);
    if (targetBay) {
      targetBay.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeGame = activeGameId ? getGameById(activeGameId) : null;

  return (
    <div className="min-h-screen bg-[var(--bg-void)] text-[var(--text-primary)] flex flex-col relative">
      {/* Sticky Top Hardware Bezel */}
      <div ref={topBezelRef}>
        <HardwareTopBezel
          onJumpToSpecimen={handleJumpToSpecimen}
          activeGameTitle={activeGame ? `${activeGame.specimenCode} // ${activeGame.title.toUpperCase()}` : undefined}
          isCartridgeActive={!!activeGame}
        />
      </div>

      {/* Main Single-Flow Architectural Body */}
      <main className="flex-1 w-full">
        {/* Part B: Hero Section ("The Tactile Museum") */}
        <HeroConsole
          onExploreBays={handleScrollToFirstBay}
          onLaunchGame={handleLaunchGame}
        />

        {/* Part C: The 4 Specimen Bays Section */}
        <section
          aria-label="Specimen Bays Exhibition"
          className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12"
        >
          {/* Section Section Title Bezel */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-machined)] pb-3 text-xs font-mono">
            <div className="flex items-center gap-2">
              <span className="stencil-badge">EXHIBITION ARRAY</span>
              <span className="text-[var(--text-secondary)] font-bold tracking-wider">
                ACTIVE HARDWARE MODULES [4/4]
              </span>
            </div>
            <div className="text-[var(--text-stencil)] text-[11px] hidden sm:block">
              SELECT CARTRIDGE MODULE // ENGAGE TO ENTER 100% LOCAL SIMULATION
            </div>
          </div>

          {/* Render all 4 Specimen Bays */}
          <div className="space-y-10">
            {GAME_REGISTRY.map((game) => (
              <SpecimenBay
                key={game.id}
                game={game}
                onLaunch={handleLaunchGame}
              />
            ))}
          </div>
        </section>
      </main>

      {/* Hardware Specifications Footer */}
      <Footer />

      {/* Part D: Cartridge Theatre Mode (Full-Viewport Seamless Host) */}
      {activeGame && (
        <CartridgeTheatre
          game={activeGame}
          onEject={handleEjectGame}
        />
      )}
    </div>
  );
};

export default ArcadeConsolePage;
