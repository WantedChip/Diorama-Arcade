import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Terminal, Shield, Cpu, BookOpen, ArrowRight } from 'lucide-react';
import { soundFx } from '../hub/soundFx';

export const AboutPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Curatorial Dossier — Diorama Arcade';
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Masthead */}
      <div className="mb-10 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-2">
          <BookOpen className="h-3.5 w-3.5" />
          <span>CURATORIAL MANIFESTO // SECTION 04</span>
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#f1f5f9] leading-tight">
          A Tiny Museum of Dangerous Dioramas
        </h1>
        <p className="font-sans text-xs sm:text-base text-[#94a3b8] mt-2 leading-relaxed">
          Diorama Arcade is an interactive gallery of four miniature mechanical worlds, 
          built from the ground up to explore committed physical interactions in desktop browsers.
        </p>
      </div>

      {/* Main Archival Dossier */}
      <div className="chassis-panel p-6 sm:p-10 border border-[#232b38] bg-[#0e1218] space-y-10">
        {/* 1. The Core Philosophy */}
        <section>
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-2">
            01 // DESIGN PHILOSOPHY
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f1f5f9] mb-3">
            Tactile Compression
          </h2>
          <div className="space-y-3 font-sans text-xs sm:text-sm text-[#94a3b8] leading-relaxed">
            <p>
              Rather than sprawling open worlds or endless progression loops, Diorama Arcade focuses on tactile compression. 
              Each exhibition is encapsulated inside a diorama frame — a focused, high-intensity mechanical playground with zero filler.
            </p>
            <p>
              Whether you are calculating airship drift vectors across floating archipelagoes, calculating charge vectors on falling hexagons, 
              timing guard vision sweeps on cold marble floors, or wrestling magnetic salvage away from a competitor's grapple tether, 
              every game honors committed inputs and physics-driven outcomes.
            </p>
          </div>
        </section>

        {/* 2. The Four Exhibits */}
        <section className="pt-8 border-t border-[#232b38]">
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-3">
            02 // THE SPECIMENS
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f1f5f9] mb-5">
            Four Isolated Mechanical Realities
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="telemetry-deck border border-[#232b38] bg-[#0a0d12] p-4">
              <div className="font-mono text-xs font-bold text-[#22d3ee] mb-1">
                DA-01 // AETHERWAKE
              </div>
              <div className="font-sans text-xs text-[#cbd5e1] font-semibold mb-1">Sky-Skirmish Tactics</div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Naval aerial dogfights with heavy turning inertia, committed broadsides, elevation management, and floating island line-of-sight concealment.
              </p>
            </div>

            <div className="telemetry-deck border border-[#232b38] bg-[#0a0d12] p-4">
              <div className="font-mono text-xs font-bold text-[#ff462b] mb-1">
                DA-02 // HEXFALL
              </div>
              <div className="font-sans text-xs text-[#cbd5e1] font-semibold mb-1">Kinetic Sumo</div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Heavy arcade sumo brawler. Charge dash, kinetic shield parrying, and EMP tremors on an arena of 331 crumbling hexagonal tiles.
              </p>
            </div>

            <div className="telemetry-deck border border-[#232b38] bg-[#0a0d12] p-4">
              <div className="font-mono text-xs font-bold text-[#a855f7] mb-1">
                DA-03 // PHANTOM PROTOCOL
              </div>
              <div className="font-sans text-xs text-[#cbd5e1] font-semibold mb-1">Micro-Stealth</div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Miniature isometric bank vault infiltration. Avoid dynamic guard flashlight cones, silence footsteps on marble, throw coins for acoustic distraction, and disable main lights.
              </p>
            </div>

            <div className="telemetry-deck border border-[#232b38] bg-[#0a0d12] p-4">
              <div className="font-mono text-xs font-bold text-[#f59e0b] mb-1">
                DA-04 // SCRAPLINE
              </div>
              <div className="font-sans text-xs text-[#cbd5e1] font-semibold mb-1">Magnet Rodeo</div>
              <p className="font-sans text-xs text-[#94a3b8] leading-relaxed">
                Magnetic tug-of-war derby. Grapple drifting debris, engage thrusters, and haul competitive scrap into your team's industrial crusher while contending against AI tethers.
              </p>
            </div>
          </div>
        </section>

        {/* 3. Architectural Tenets */}
        <section className="pt-8 border-t border-[#232b38]">
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#ff9f1c] mb-3">
            03 // TECHNICAL DOCTRINE
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f1f5f9] mb-4">
            Zero Server Dependencies
          </h2>

          <div className="space-y-4 font-sans text-xs sm:text-sm text-[#94a3b8]">
            <div className="flex items-start gap-3">
              <Cpu className="h-5 w-5 text-[#ff9f1c] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#f1f5f9] block mb-0.5">Static Offline Architecture</strong>
                Vite + React 19 + TypeScript. Every game module is dynamically imported on demand as an isolated chunk and mounted without global CSS pollution.
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-[#22c55e] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#f1f5f9] block mb-0.5">Absolute Local Privacy</strong>
                Zero cookies, zero analytics beacons, zero user accounts, zero remote databases. All settings, victory states, and session timestamps are stored exclusively in your browser's local sandbox storage.
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Terminal className="h-5 w-5 text-[#22d3ee] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#f1f5f9] block mb-0.5">Procedural WebGL & Web Audio</strong>
                Each diorama harnesses custom Three.js render pipelines and procedural Web Audio synthesis for instantaneous, lightweight execution without gigabytes of asset bloat.
              </div>
            </div>
          </div>
        </section>

        {/* Quick Launch CTA */}
        <div className="pt-6 border-t border-[#232b38] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-mono text-xs text-[#64748b]">
            DIORAMA ARCADE // STATIC COLLECTION v0.1.0
          </div>

          <Link
            to="/library"
            onClick={() => soundFx.playClick(900)}
            className="tactile-btn tactile-btn-primary font-mono text-xs font-bold py-2.5 px-6"
          >
            <span>BROWSE SPECIMENS</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
