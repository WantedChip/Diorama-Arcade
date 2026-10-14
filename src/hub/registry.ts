import { GameDefinition, GameId, GameModule } from './types';

export const GAME_REGISTRY: GameDefinition[] = [
  {
    id: 'aetherwake',
    title: 'Aetherwake',
    subtitle: 'Sky-Skirmish Tactics',
    tagline: 'Broadside airship duels above floating ruins.',
    description:
      'Command a heavy gunboat in slow, committed aerial turns. Bring your broadside to bear, protect your engine bay, and use floating islands to break enemy line of sight.',
    accentColor: '#5fd4d0',
    secondaryColor: '#c9a25f',
    icon: 'airship',
    status: 'playable',
    path: '/play/aetherwake',
    controls: [
      'WASD / R F — throttle, steer, altitude',
      'J / K — port / starboard broadside',
      'L — harpoon',
      'Esc — pause',
    ],
    load: () => import('../games/aetherwake') as unknown as Promise<GameModule>,
  },
  {
    id: 'hexfall',
    title: 'Hexfall',
    subtitle: 'Kinetic Sumo',
    tagline: 'Ram rivals off a collapsing hex platform.',
    description:
      'A heavy arcade sumo brawler. Charge, shield, and EMP-stomp your way to victory while the hexagonal arena cracks, reddens, and falls into the abyss.',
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
    load: () => import('../games/hexfall') as unknown as Promise<GameModule>,
  },
  {
    id: 'phantom-protocol',
    title: 'Phantom Protocol',
    subtitle: 'Micro-Stealth',
    tagline: 'Infiltrate a miniature vault under guard lights.',
    description:
      'A tiny isometric stealth infiltration. Avoid glowing flashlight cones, silence your footsteps on marble, distract guards with coins, cut the lights, and escape through vents.',
    accentColor: '#9a7bff',
    secondaryColor: '#41f0c8',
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
    load: () => import('../games/phantom-protocol') as unknown as Promise<GameModule>,
  },
  {
    id: 'scrapline',
    title: 'Scrapline',
    subtitle: 'Magnet Rodeo',
    tagline: 'Harpoon scrap and win the magnetic tug-of-war.',
    description:
      'Drive a magnetic tug, latch onto drifting cargo, and haul it into your crusher. Boost, ram, and contest tethers against a rival AI in a physical scrapyard derby.',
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
