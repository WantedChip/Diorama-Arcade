# Diorama Arcade

A curated, offline-first museum of dangerous miniature browser games. Built with Vite, React 19, TypeScript, and Three.js.

![Diorama Arcade](public/favicon.svg)

---

## Overview

**Diorama Arcade** is an archival exhibition console housing four sealed tactile simulations. Every specimen runs on committed client-side WebGL physics and procedural Web Audio synthesis — with zero tracking, zero remote backend dependencies, and 100% local persistence.

### The Four Specimens

1. **Aetherwake: Sky-Skirmish Tactics**
   - *Theme:* Steampunk naval aerial dogfights above floating archipelago ruins.
   - *Mechanics:* Heavy airship turning inertia, committed broadsides, elevation management, and line-of-sight concealment behind floating landmasses.
   - *Controls:* `WASD` / `R` `F` (Throttle, Steer, Altitude), `J` / `K` (Port / Starboard Broadsides), `L` (Harpoon), `Esc` (Tactical Pause).

2. **Hexfall: Kinetic Sumo**
   - *Theme:* High-impact mechanical sumo brawler on a crumbling hexagonal arena.
   - *Mechanics:* Directional charge dashes, kinetic shield parrying, and EMP stomps on an arena of 331 fracturing hexagonal tiles.
   - *Controls:* `WASD` (Move), `Space` (Directional Charge), `Shift` / `E` (Kinetic Shield), `Q` / `F` (EMP Stomp), `Esc` (Tactical Pause).

3. **Phantom Protocol: Micro-Stealth**
   - *Theme:* Isometric bank vault infiltration and high-stakes corporate espionage.
   - *Mechanics:* Sweeping dynamic guard flashlights, acoustic footstep noise propagation across marble surfaces, thrown coin distractions, and power cutouts.
   - *Controls:* `WASD` (Move), `Shift` (Run), `E` (Interact / Terminal), Left Click / `Q` (Throw Coin Distraction), `Esc` (Tactical Pause).

4. **Scrapline: Magnet Rodeo**
   - *Theme:* Scrapyard demolition tug-of-war.
   - *Mechanics:* High-flux electromagnetic grapple tethers, competitive debris towing against rival AI, and furnace crusher hazards.
   - *Controls:* `WASD` (Drive / Steer), `Space` (Fire / Release Magnet Tether), `Shift` (Nitrous Boost), `Esc` (Tactical Pause).

---

## Architectural Principles

- **Zero Remote Dependencies:** Zero tracking beacons, zero cookies, and zero external databases. All state (session history, volume levels, graphics settings, favorites) is managed locally via `localStorage` under the versioned key `diorama-arcade:v1`.
- **Procedural Sound Synthesis:** Zero heavy `.wav`/`.mp3` audio blobs. Hub navigation, mechanical switch clicks, and relay thumps are generated dynamically in real time via the Web Audio API.
- **Dynamic Module Code-Splitting:** Each game is loaded dynamically via `useGameModule` when its exhibition bay is engaged, preserving lightweight initial page load and memory isolation.
- **Graceful Lifecycle Teardown:** Every game unmounts cleanly — terminating animation loops, detaching input listeners, and disposing Three.js and Web Audio contexts.

---

## Tech Stack

- **Runtime & Build:** [Vite 6](https://vitejs.dev/) + [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (Strict Mode)
- **3D Graphics:** [Three.js](https://threejs.org/) + [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber)
- **State Management:** [Zustand](https://github.com/pmndrs/zustand) with custom local storage synchronization
- **Routing:** [React Router](https://reactrouter.com/) (HashRouter for serverless/static portability)
- **Typography:** `Syne` (Display), `Space Grotesk` (Interface), `JetBrains Mono` (Telemetry & Keycaps)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+) or [Bun](https://bun.sh/) (v1.0+)

### Installation

```bash
# Clone the repository
git clone https://github.com/user/diorama-arcade.git
cd diorama-arcade

# Install dependencies
bun install
# or
npm install
```

### Development Server

```bash
bun run dev
# or
npm run dev
```

Visit `http://localhost:5173` in your browser.

### Production Build

```bash
bun run build
# or
npm run build
```

The output will be bundled in the `dist/` directory, ready for static hosting on any CDN, GitHub Pages, or local web server.

---

## License

MIT License. See [LICENSE](LICENSE) for details.
