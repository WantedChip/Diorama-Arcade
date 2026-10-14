import { ArenaLayout } from '../types/game';
import { ARENA_BOUNDS } from '../config/tuning';

// ----------------------------------------------------
// 1. Zephyr Shallows (Original Sun Sanctum Archipelago)
// ----------------------------------------------------
export const ZEPHYR_SHALLOWS: ArenaLayout = {
  id: 'zephyr-shallows',
  name: 'Zephyr Shallows & The Shattered Sanctum',
  tagline: 'Ancient Floating Ruins & Temperate Cloud Archipelago',
  description:
    'Sunlit limestone atolls floating above a tranquil azure sea of clouds. A ruined sun sanctum anchors the center with open gunnery straits and natural canyon cover to the west.',
  difficulty: 'Standard',
  weather: 'Temperate Sun · Light Drift',
  tacticalNote:
    'Broadside duels favor the wide eastern trench, while agile gunboats can lure heavy dreadnoughts into the narrow western canyon.',
  theme: {
    skyColor: '#0f172a',
    fogColor: '#1e293b',
    fogNear: 120,
    fogFar: 520,
    sunColor: '#fef3c7',
    sunIntensity: 1.9,
    ambientColor: '#cbd5e1',
    floorColor: '#0f172a',
    accentGlow: '#fbbf24',
  },
  bounds: ARENA_BOUNDS,
  islands: [
    // Central Ruin Plateau
    {
      id: 'island-central',
      name: 'The Sunken Temple of Aether',
      position: { x: 0, y: 35, z: 0 },
      scale: { x: 42, y: 26, z: 42 },
      radius: 44,
      height: 48,
      colorScheme: 'warmStone',
      features: ['ruinPillars', 'brokenArch', 'crumbledTower'],
      colliders: [
        { type: 'cylinder', center: { x: 0, y: 35, z: 0 }, radius: 42, height: 48 },
        { type: 'cylinder', center: { x: -8, y: 62, z: 8 }, radius: 12, height: 26 },
      ],
    },
    // North Fortress Island
    {
      id: 'island-north',
      name: 'North Bastion Spire',
      position: { x: 30, y: 55, z: -160 },
      scale: { x: 55, y: 35, z: 48 },
      radius: 54,
      height: 55,
      colorScheme: 'verdantRock',
      features: ['ruinPillars', 'crystalBeacon'],
      colliders: [
        { type: 'cylinder', center: { x: 30, y: 55, z: -160 }, radius: 52, height: 55 },
      ],
    },
    // South-West Ridge (Canyon Route)
    {
      id: 'island-sw-ridge',
      name: 'Canyon Wall West',
      position: { x: -140, y: 40, z: 60 },
      scale: { x: 65, y: 38, z: 45 },
      radius: 60,
      height: 52,
      colorScheme: 'canyonCliff',
      features: ['canyonCliff', 'brokenArch'],
      colliders: [
        { type: 'cylinder', center: { x: -140, y: 40, z: 60 }, radius: 58, height: 52 },
      ],
    },
    // South-East Haven
    {
      id: 'island-se-haven',
      name: 'Shattered Watchtower',
      position: { x: 150, y: 48, z: 120 },
      scale: { x: 50, y: 32, z: 52 },
      radius: 50,
      height: 48,
      colorScheme: 'warmStone',
      features: ['crumbledTower', 'ruinPillars'],
      colliders: [
        { type: 'cylinder', center: { x: 150, y: 48, z: 120 }, radius: 48, height: 48 },
      ],
    },
    // West Ambush Pinnacle
    {
      id: 'island-west-pinnacle',
      name: 'Razor Pinnacle',
      position: { x: -170, y: 65, z: -110 },
      scale: { x: 22, y: 45, z: 22 },
      radius: 24,
      height: 65,
      colorScheme: 'verdantRock',
      features: ['ruinPillars'],
      colliders: [
        { type: 'cylinder', center: { x: -170, y: 65, z: -110 }, radius: 24, height: 65 },
      ],
    },
    // East Gate Pillars
    {
      id: 'island-east-gate',
      name: 'The Dual Monoliths',
      position: { x: 180, y: 42, z: -40 },
      scale: { x: 26, y: 36, z: 26 },
      radius: 26,
      height: 48,
      colorScheme: 'warmStone',
      features: ['brokenArch'],
      colliders: [
        { type: 'cylinder', center: { x: 180, y: 42, z: -40 }, radius: 25, height: 48 },
      ],
    },
    // Low Shallows Rock
    {
      id: 'island-low-trench',
      name: 'Reef Shallows',
      position: { x: -50, y: 16, z: 140 },
      scale: { x: 34, y: 16, z: 32 },
      radius: 32,
      height: 22,
      colorScheme: 'canyonCliff',
      features: ['canyonCliff'],
      colliders: [
        { type: 'cylinder', center: { x: -50, y: 16, z: 140 }, radius: 30, height: 22 },
      ],
    },
  ],
  clouds: [
    { id: 'cloud-high-north', position: { x: -40, y: 88, z: -80 }, radius: 65, density: 0.8 },
    { id: 'cloud-central-canopy', position: { x: 60, y: 95, z: 50 }, radius: 75, density: 0.75 },
    { id: 'cloud-canyon-fog', position: { x: -110, y: 38, z: -20 }, radius: 55, density: 0.9 },
    { id: 'cloud-east-ambush', position: { x: 130, y: 82, z: -120 }, radius: 60, density: 0.7 },
  ],
};

// ----------------------------------------------------
// 2. Maelstrom Chasm & The Obsidian Spire (Volcanic)
// ----------------------------------------------------
export const MAELSTROM_CHASM: ArenaLayout = {
  id: 'maelstrom-chasm',
  name: 'Maelstrom Chasm & The Obsidian Spire',
  tagline: 'Volcanic Basalt Pillars & Perilous Chasm Corridors',
  description:
    'A tempestuous volcanic caldera filled with towering obsidian spires, glowing magma vents, and turbulent ash clouds. Vertical maneuvering and tight turns are vital to avoid terrain impact.',
  difficulty: 'Hazardous',
  weather: 'Ash Gale · Dense Thunderheads',
  tacticalNote:
    'The massive central monolith blocks long-range gunnery. Harpoon grappling around the twin basalt needles enables devastating ambush broadsides.',
  theme: {
    skyColor: '#18181b',
    fogColor: '#27272a',
    fogNear: 80,
    fogFar: 460,
    sunColor: '#fdba74',
    sunIntensity: 2.1,
    ambientColor: '#71717a',
    floorColor: '#450a0a',
    accentGlow: '#f97316',
  },
  bounds: ARENA_BOUNDS,
  islands: [
    // Massive Central Obsidian Spire
    {
      id: 'island-obsidian-spire',
      name: 'The Great Obsidian Monolith',
      position: { x: 0, y: 48, z: 0 },
      scale: { x: 36, y: 65, z: 36 },
      radius: 38,
      height: 75,
      colorScheme: 'volcanicBasalt',
      features: ['magmaVents', 'ruinPillars'],
      colliders: [
        { type: 'cylinder', center: { x: 0, y: 48, z: 0 }, radius: 36, height: 75 },
      ],
    },
    // West Needle Spire
    {
      id: 'island-west-needle',
      name: 'Brimstone Needle',
      position: { x: -110, y: 55, z: -35 },
      scale: { x: 20, y: 58, z: 20 },
      radius: 22,
      height: 68,
      colorScheme: 'volcanicBasalt',
      features: ['magmaVents'],
      colliders: [
        { type: 'cylinder', center: { x: -110, y: 55, z: -35 }, radius: 21, height: 68 },
      ],
    },
    // East Needle Spire
    {
      id: 'island-east-needle',
      name: 'Molten Pillar',
      position: { x: 115, y: 55, z: 30 },
      scale: { x: 22, y: 58, z: 22 },
      radius: 24,
      height: 68,
      colorScheme: 'volcanicBasalt',
      features: ['magmaVents'],
      colliders: [
        { type: 'cylinder', center: { x: 115, y: 55, z: 30 }, radius: 23, height: 68 },
      ],
    },
    // North Magma Shelf
    {
      id: 'island-north-shelf',
      name: 'Ashen Ridge',
      position: { x: 45, y: 38, z: -150 },
      scale: { x: 62, y: 30, z: 44 },
      radius: 56,
      height: 42,
      colorScheme: 'volcanicBasalt',
      features: ['magmaVents', 'canyonCliff'],
      colliders: [
        { type: 'cylinder', center: { x: 45, y: 38, z: -150 }, radius: 54, height: 42 },
      ],
    },
    // South Caldera Rim
    {
      id: 'island-south-rim',
      name: 'Caldera Bastion',
      position: { x: -65, y: 42, z: 145 },
      scale: { x: 58, y: 34, z: 48 },
      radius: 52,
      height: 48,
      colorScheme: 'volcanicBasalt',
      features: ['canyonCliff', 'magmaVents'],
      colliders: [
        { type: 'cylinder', center: { x: -65, y: 42, z: 145 }, radius: 50, height: 48 },
      ],
    },
    // North-West High Chimney
    {
      id: 'island-nw-chimney',
      name: 'Black Smoke Vent',
      position: { x: -160, y: 62, z: -120 },
      scale: { x: 24, y: 45, z: 24 },
      radius: 25,
      height: 58,
      colorScheme: 'volcanicBasalt',
      features: ['magmaVents'],
      colliders: [
        { type: 'cylinder', center: { x: -160, y: 62, z: -120 }, radius: 24, height: 58 },
      ],
    },
  ],
  clouds: [
    { id: 'cloud-ash-storm-center', position: { x: 0, y: 105, z: 0 }, radius: 90, density: 0.95 },
    { id: 'cloud-magma-smoke-west', position: { x: -80, y: 45, z: -70 }, radius: 60, density: 0.85 },
    { id: 'cloud-magma-smoke-east', position: { x: 90, y: 45, z: 80 }, radius: 60, density: 0.85 },
    { id: 'cloud-low-caldera', position: { x: 10, y: 25, z: -60 }, radius: 70, density: 0.9 },
  ],
};

// ----------------------------------------------------
// 3. Ironcrest Bastion & The Industrial Trenches
// ----------------------------------------------------
export const IRONCREST_CITADEL: ArenaLayout = {
  id: 'ironcrest-citadel',
  name: 'Ironcrest Fortress & The Trench Citadel',
  tagline: 'Heavily Armored Naval Fortresses & Narrow Trench Runs',
  description:
    'Massive floating ironclad citadels and fortified naval bastions linked by reinforced archways. Features low-lying heavy smog and industrial defense emplacements.',
  difficulty: 'Challenging',
  weather: 'Industrial Smog · Overcast Ceiling',
  tacticalNote:
    'Fly beneath the armored sky-bastions to escape long-range artillery fire, or use broadside volleys from behind defensive sea-walls.',
  theme: {
    skyColor: '#0b1320',
    fogColor: '#1e293b',
    fogNear: 110,
    fogFar: 490,
    sunColor: '#f1f5f9',
    sunIntensity: 1.7,
    ambientColor: '#94a3b8',
    floorColor: '#090d16',
    accentGlow: '#38bdf8',
  },
  bounds: ARENA_BOUNDS,
  islands: [
    // Central Fortress Hub
    {
      id: 'island-iron-citadel',
      name: 'Sky Citadel Prime',
      position: { x: 0, y: 36, z: 0 },
      scale: { x: 50, y: 32, z: 50 },
      radius: 52,
      height: 46,
      colorScheme: 'ironCitadel',
      features: ['ironCitadel', 'ruinPillars'],
      colliders: [
        { type: 'cylinder', center: { x: 0, y: 36, z: 0 }, radius: 50, height: 46 },
      ],
    },
    // West Armored Wall
    {
      id: 'island-west-rampart',
      name: 'Aegis Rampart West',
      position: { x: -140, y: 44, z: 20 },
      scale: { x: 38, y: 42, z: 68 },
      radius: 48,
      height: 52,
      colorScheme: 'ironCitadel',
      features: ['ironCitadel', 'canyonCliff'],
      colliders: [
        { type: 'cylinder', center: { x: -140, y: 44, z: 20 }, radius: 46, height: 52 },
      ],
    },
    // East Armored Wall
    {
      id: 'island-east-rampart',
      name: 'Aegis Rampart East',
      position: { x: 140, y: 44, z: -20 },
      scale: { x: 38, y: 42, z: 68 },
      radius: 48,
      height: 52,
      colorScheme: 'ironCitadel',
      features: ['ironCitadel', 'canyonCliff'],
      colliders: [
        { type: 'cylinder', center: { x: 140, y: 44, z: -20 }, radius: 46, height: 52 },
      ],
    },
    // North Sky-Gate Arch
    {
      id: 'island-north-skygate',
      name: 'Titan Gate Arch',
      position: { x: 0, y: 52, z: -160 },
      scale: { x: 48, y: 40, z: 32 },
      radius: 45,
      height: 52,
      colorScheme: 'ironCitadel',
      features: ['brokenArch', 'ironCitadel'],
      colliders: [
        { type: 'cylinder', center: { x: 0, y: 52, z: -160 }, radius: 44, height: 52 },
      ],
    },
    // South Brawler Battery
    {
      id: 'island-south-battery',
      name: 'Southern Redoubt',
      position: { x: 30, y: 38, z: 150 },
      scale: { x: 45, y: 28, z: 45 },
      radius: 46,
      height: 40,
      colorScheme: 'ironCitadel',
      features: ['ironCitadel'],
      colliders: [
        { type: 'cylinder', center: { x: 30, y: 38, z: 150 }, radius: 44, height: 40 },
      ],
    },
  ],
  clouds: [
    { id: 'cloud-smog-trench-1', position: { x: -60, y: 32, z: 60 }, radius: 65, density: 0.85 },
    { id: 'cloud-smog-trench-2', position: { x: 60, y: 32, z: -60 }, radius: 65, density: 0.85 },
    { id: 'cloud-high-overcast', position: { x: 0, y: 98, z: 0 }, radius: 85, density: 0.7 },
  ],
};

// ----------------------------------------------------
// 4. Aurora Arch & The Crystal Needles (High Altitude)
// ----------------------------------------------------
export const AURORA_NEEDLES: ArenaLayout = {
  id: 'aurora-needles',
  name: 'Aurora Arch & The Crystal Needles',
  tagline: 'High-Altitude Glacial Peaks & The Great Celestial Bridge',
  description:
    'Glacial spires capped in frost and luminescent azure crystals soaring above a celestial sea of clouds, bridged by a massive natural sky bridge arch spanning the northern expanse.',
  difficulty: 'Challenging',
  weather: 'Polar Aurora · Crisp Thin Air',
  tacticalNote:
    'Long sightlines reward patient long-range gunnery. Dive beneath the great Aurora Arch to dodge incoming volleys or grapple opposing ships over the abyss.',
  theme: {
    skyColor: '#022c22',
    fogColor: '#064e3b',
    fogNear: 130,
    fogFar: 560,
    sunColor: '#cffafe',
    sunIntensity: 2.0,
    ambientColor: '#a7f3d0',
    floorColor: '#042f2e',
    accentGlow: '#06b6d4',
  },
  bounds: ARENA_BOUNDS,
  islands: [
    // North Great Sky Bridge Arch Island
    {
      id: 'island-aurora-bridge',
      name: 'The Celestial Sky Bridge',
      position: { x: 0, y: 56, z: -130 },
      scale: { x: 75, y: 44, z: 36 },
      radius: 65,
      height: 60,
      colorScheme: 'auroraCrystal',
      features: ['skyBridge', 'crystalBeacon'],
      colliders: [
        { type: 'cylinder', center: { x: 0, y: 56, z: -130 }, radius: 60, height: 60 },
      ],
    },
    // West Crystal Spire
    {
      id: 'island-crystal-west',
      name: 'Azure Needle West',
      position: { x: -140, y: 62, z: -30 },
      scale: { x: 26, y: 60, z: 26 },
      radius: 28,
      height: 70,
      colorScheme: 'auroraCrystal',
      features: ['crystalBeacon'],
      colliders: [
        { type: 'cylinder', center: { x: -140, y: 62, z: -30 }, radius: 26, height: 70 },
      ],
    },
    // East Crystal Spire
    {
      id: 'island-crystal-east',
      name: 'Azure Needle East',
      position: { x: 140, y: 62, z: 30 },
      scale: { x: 26, y: 60, z: 26 },
      radius: 28,
      height: 70,
      colorScheme: 'auroraCrystal',
      features: ['crystalBeacon'],
      colliders: [
        { type: 'cylinder', center: { x: 140, y: 62, z: 30 }, radius: 26, height: 70 },
      ],
    },
    // Central Low Shallows
    {
      id: 'island-aurora-pedestal',
      name: 'Glacial Sanctum',
      position: { x: 0, y: 28, z: 40 },
      scale: { x: 44, y: 22, z: 44 },
      radius: 45,
      height: 32,
      colorScheme: 'auroraCrystal',
      features: ['ruinPillars', 'crystalBeacon'],
      colliders: [
        { type: 'cylinder', center: { x: 0, y: 28, z: 40 }, radius: 42, height: 32 },
      ],
    },
    // South Glacial Bluff
    {
      id: 'island-south-bluff',
      name: 'Frostbite Bluff',
      position: { x: -50, y: 44, z: 150 },
      scale: { x: 50, y: 36, z: 42 },
      radius: 48,
      height: 50,
      colorScheme: 'auroraCrystal',
      features: ['canyonCliff', 'brokenArch'],
      colliders: [
        { type: 'cylinder', center: { x: -50, y: 44, z: 150 }, radius: 46, height: 50 },
      ],
    },
    // South-East Perch
    {
      id: 'island-se-perch',
      name: 'Polar Watch',
      position: { x: 130, y: 48, z: 130 },
      scale: { x: 36, y: 38, z: 36 },
      radius: 36,
      height: 52,
      colorScheme: 'auroraCrystal',
      features: ['crystalBeacon'],
      colliders: [
        { type: 'cylinder', center: { x: 130, y: 48, z: 130 }, radius: 34, height: 52 },
      ],
    },
  ],
  clouds: [
    { id: 'cloud-aurora-veil-1', position: { x: -70, y: 92, z: -80 }, radius: 70, density: 0.65 },
    { id: 'cloud-aurora-veil-2', position: { x: 80, y: 95, z: 70 }, radius: 70, density: 0.65 },
    { id: 'cloud-polar-floor', position: { x: 0, y: 15, z: 0 }, radius: 85, density: 0.8 },
  ],
};

// All available maps
export const ARENAS: ArenaLayout[] = [
  ZEPHYR_SHALLOWS,
  MAELSTROM_CHASM,
  IRONCREST_CITADEL,
  AURORA_NEEDLES,
];

// Backwards compatibility alias
export const MAIN_ARENA: ArenaLayout = ZEPHYR_SHALLOWS;
