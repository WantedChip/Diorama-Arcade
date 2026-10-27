import { GameDefinition, GameId, GameModule } from './types';

export const GAME_REGISTRY: GameDefinition[] = [
  {
    id: 'aetherwake',
    specimenCode: 'DA-01',
    classification: 'SKY-SKIRMISH TACTICS',
    title: 'Aetherwake',
    subtitle: 'Sky-Skirmish Tactics',
    tagline: 'Broadside airship duels above floating ruins.',
    description:
      'Command a heavy gunboat in slow, committed aerial turns. Bring your broadside to bear, protect your engine bay, and use floating islands to break enemy line of sight.',
    physicsTraits: 'Gerstner wave dynamics • Dual-rudder inertia banking • Directional armor plating',
    audioProfile: 'Synthesized steam turbines • Broadside cannon detonations • Dynamic harpoon cable tension',
    accentColor: '#ff9f1c',
    secondaryColor: '#5fd4d0',
    icon: 'airship',
    status: 'playable',
    path: '/play/aetherwake',
    controls: [
      'WASD / R F — throttle, steer, altitude',
      'J / K — port / starboard broadside',
      'L — harpoon',
      'Esc — pause',
    ],
    controlMatrix: [
      { key: 'WASD', label: 'Steer/Throttle' },
      { key: 'R/F', label: 'Climb/Dive' },
      { key: 'J/K', label: 'Broadsides' },
      { key: 'L', label: 'Harpoon' },
    ],
    load: () => import('../games/aetherwake') as unknown as Promise<GameModule>,
  },
  {
    id: 'hexfall',
    specimenCode: 'DA-02',
    classification: 'KINETIC SUMO',
    title: 'Hexfall',
    subtitle: 'Kinetic Sumo',
    tagline: 'Ram rivals off a collapsing hex platform.',
    description:
      'A heavy arcade sumo brawler. Charge, shield, and EMP-stomp your way to victory while the hexagonal arena cracks, reddens, and falls into the abyss.',
    physicsTraits: 'Decoupled impulse knockback • Thermal hexagonal fracture • Directional influence (DI)',
    audioProfile: 'Pneumatic shockwave discharge • Metallic plate parry ring • Core resonance drone',
    accentColor: '#ff6b4a',
    secondaryColor: '#ffd166',
    icon: 'hexagon',
    status: 'playable',
    path: '/play/hexfall',
    controls: [
      'WASD — move',
      'Space — directional charge',
      'Shift — kinetic shield',
      'Q — EMP stomp',
      'Esc — pause',
    ],
    controlMatrix: [
      { key: 'WASD', label: 'Move' },
      { key: 'SPACE', label: 'Dash Charge' },
      { key: 'SHIFT/E', label: 'Shield Parry' },
      { key: 'Q/F', label: 'EMP Stomp' },
    ],
    load: () => import('../games/hexfall') as unknown as Promise<GameModule>,
  },
  {
    id: 'phantom-protocol',
    specimenCode: 'DA-03',
    classification: 'MICRO-STEALTH',
    title: 'Phantom Protocol',
    subtitle: 'Micro-Stealth',
    tagline: 'Infiltrate a miniature vault under guard lights.',
    description:
      'A tiny isometric stealth infiltration. Avoid glowing flashlight cones, silence your footsteps on marble, distract guards with coins, cut the lights, and escape through vents.',
    physicsTraits: 'Raycast shadow occlusion • Acoustic surface propagation • Multi-stage coin bounce',
    audioProfile: 'Acoustic sonar pulses • Marble footstep dampening • Security alert klaxons',
    accentColor: '#06b6d4',
    secondaryColor: '#10b981',
    icon: 'eye',
    status: 'playable',
    path: '/play/phantom-protocol',
    controls: [
      'WASD — move',
      'Shift — run',
      'E — interact',
      'Left Mouse / Q — throw coin',
      'Esc — pause',
    ],
    controlMatrix: [
      { key: 'WASD', label: 'Sneak' },
      { key: 'SHIFT', label: 'Sprint' },
      { key: 'E', label: 'Hack/Interact' },
      { key: 'CLICK/Q', label: 'Throw Coin' },
    ],
    load: () => import('../games/phantom-protocol') as unknown as Promise<GameModule>,
  },
  {
    id: 'scrapline',
    specimenCode: 'DA-04',
    classification: 'MAGNET RODEO',
    title: 'Scrapline',
    subtitle: 'Magnet Rodeo',
    tagline: 'Harpoon scrap and win the magnetic tug-of-war.',
    description:
      'Drive a magnetic tug, latch onto drifting cargo, and haul it into your crusher. Boost, ram, and contest tethers against a rival AI in a physical scrapyard derby.',
    physicsTraits: 'High-flux electromagnetic spline • Rotational shredder teeth • Spring-damper cable dynamics',
    audioProfile: 'Electric arc sizzle • Industrial shredder rumble • Overdrive nitrous boost',
    accentColor: '#ffb02e',
    secondaryColor: '#4cc9f0',
    icon: 'magnet',
    status: 'playable',
    path: '/play/scrapline',
    controls: [
      'WASD — drive',
      'Space — fire / release tether',
      'Shift — boost',
      'Esc — pause',
    ],
    controlMatrix: [
      { key: 'WASD', label: 'Drive' },
      { key: 'SPACE', label: 'Mag-Tether' },
      { key: 'SHIFT', label: 'Nitrous' },
      { key: 'ESC', label: 'Pause' },
    ],
    load: () => import('../games/scrapline') as unknown as Promise<GameModule>,
  },
];

export function getGameById(id: string): GameDefinition | undefined {
  return GAME_REGISTRY.find((game) => game.id === id);
}

export function getAllGames(): GameDefinition[] {
  return GAME_REGISTRY;
}

export function isValidGameId(id: string): id is GameId {
  return GAME_REGISTRY.some((game) => game.id === id);
}
