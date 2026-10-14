import {
  FloorZone,
  RoomZone,
  WallSegment,
  VentLink,
  Breaker,
  AlarmPanel,
  NavNode,
  GuardConfig,
  Vec3,
  LevelConfig,
} from '../types/game';

/* ==============================================================================
 * LEVEL 1: PENTHOUSE SERVER VAULT
 * Theme: Cyber-noir executive penthouse, marble floor foyer, server corridor, data vault, skyline helipad.
 * Difficulty: Moderate (3 guards, 1 breaker, 3 vents).
 * ============================================================================== */

export const LEVEL_1: LevelConfig = {
  id: 'level_1',
  name: 'Penthouse Server Vault',
  codename: 'Operation: Skyline Core',
  briefing: 'Infiltrate the executive skyscraper penthouse, disable grid sub-panel 4B to shroud the server hallway in darkness, and retrieve the classified quantum core before exfiltrating via the skyline helipad.',
  objectiveName: 'Quantum Data Core',
  playerSpawn: { x: -9.5, y: 0, z: 8.5 },
  objectiveSpawn: { x: 7.5, y: 0.7, z: -7.5 },
  helipadCenter: { x: 10.5, y: 0, z: 8.5 },
  helipadRadius: 2.4,

  rooms: [
    {
      id: 'insertion_balcony',
      name: 'Balcony Insertion',
      lightsOn: true,
      baseLightIntensity: 0.8,
      darkLightIntensity: 0.8,
      detectionMultiplier: 1.0,
      color: '#0f172a',
    },
    {
      id: 'marble_lobby',
      name: 'Executive Marble Lobby',
      lightsOn: true,
      baseLightIntensity: 1.1,
      darkLightIntensity: 1.1,
      detectionMultiplier: 1.0,
      color: '#1e293b',
    },
    {
      id: 'breaker_annex',
      name: 'Electrical Breaker Room',
      lightsOn: true,
      baseLightIntensity: 0.7,
      darkLightIntensity: 0.7,
      detectionMultiplier: 1.0,
      color: '#1e1b4b',
    },
    {
      id: 'server_corridor',
      name: 'Secure Server Corridor',
      lightsOn: true,
      baseLightIntensity: 1.0,
      darkLightIntensity: 0.35,
      detectionMultiplier: 1.0,
      breakerId: 'breaker_main',
      color: '#064e3b',
    },
    {
      id: 'server_vault',
      name: 'Classified Data Vault',
      lightsOn: true,
      baseLightIntensity: 0.9,
      darkLightIntensity: 0.45,
      detectionMultiplier: 1.0,
      breakerId: 'breaker_main',
      color: '#451a03',
    },
    {
      id: 'helipad_terrace',
      name: 'Skyline Helipad',
      lightsOn: true,
      baseLightIntensity: 0.85,
      darkLightIntensity: 0.85,
      detectionMultiplier: 1.0,
      color: '#0f172a',
    },
  ],

  floorZones: [
    { id: 'f_balcony', x: -10, z: 8.5, width: 6, depth: 5, surface: 'metal', roomId: 'insertion_balcony' },
    { id: 'f_lobby_marble_1', x: -2, z: 5, width: 10, depth: 8, surface: 'marble', roomId: 'marble_lobby' },
    { id: 'f_lobby_carpet', x: -6, z: 3, width: 4, depth: 6, surface: 'carpet', roomId: 'marble_lobby' },
    { id: 'f_breaker', x: -9.5, z: -3.5, width: 5, depth: 6, surface: 'carpet', roomId: 'breaker_annex' },
    { id: 'f_corridor_1', x: 0, z: -3.5, width: 12, depth: 5, surface: 'marble', roomId: 'server_corridor' },
    { id: 'f_vault', x: 8, z: -6.5, width: 8, depth: 9, surface: 'carpet', roomId: 'server_vault' },
    { id: 'f_heli_approach', x: 5, z: 5, width: 4, depth: 8, surface: 'carpet', roomId: 'helipad_terrace' },
    { id: 'f_helipad', x: 10.5, z: 8.5, width: 6.5, depth: 6.5, surface: 'helipad', roomId: 'helipad_terrace' },
  ],

  walls: [
    { id: 'w_balcony_w', x1: -13, z1: 6, x2: -13, z2: 11, height: 2.0, thickness: 0.3 },
    { id: 'w_balcony_s', x1: -13, z1: 11, x2: -7, z2: 11, height: 0.9, thickness: 0.25, isGlass: true },
    { id: 'w_balcony_n', x1: -13, z1: 6, x2: -7, z2: 6, height: 2.0, thickness: 0.3 },

    { id: 'w_breaker_w', x1: -12, z1: -6.5, x2: -12, z2: -0.5, height: 2.4, thickness: 0.3 },
    { id: 'w_breaker_n', x1: -12, z1: -6.5, x2: -7, z2: -6.5, height: 2.4, thickness: 0.3 },
    { id: 'w_breaker_s', x1: -12, z1: -0.5, x2: -7, z2: -0.5, height: 2.4, thickness: 0.3 },
    { id: 'w_breaker_e1', x1: -7, z1: -6.5, x2: -7, z2: -4.5, height: 2.4, thickness: 0.3 },
    { id: 'w_breaker_e2', x1: -7, z1: -2.5, x2: -7, z2: -0.5, height: 2.4, thickness: 0.3 },

    { id: 'w_balc_lobby1', x1: -7, z1: 6, x2: -7, z2: 7.5, height: 2.4, thickness: 0.3 },
    { id: 'w_balc_lobby2', x1: -7, z1: 9.5, x2: -7, z2: 11, height: 2.4, thickness: 0.3 },

    { id: 'w_lobby_s', x1: -7, z1: 11, x2: 4, z2: 11, height: 1.2, thickness: 0.3, isGlass: true },
    { id: 'w_lobby_n1', x1: -7, z1: 1, x2: -1.5, z2: 1, height: 2.4, thickness: 0.3 },
    { id: 'w_lobby_n2', x1: 1.5, z1: 1, x2: 4, z2: 1, height: 2.4, thickness: 0.3 },

    { id: 'w_lobby_w1', x1: -7, z1: 1, x2: -7, z2: 3.5, height: 2.4, thickness: 0.3 },
    { id: 'w_lobby_w2', x1: -7, z1: 5.5, x2: -7, z2: 6, height: 2.4, thickness: 0.3 },

    { id: 'w_corridor_n', x1: -7, z1: -6.5, x2: 4, z2: -6.5, height: 2.4, thickness: 0.3 },

    { id: 'w_vault_w1', x1: 4, z1: -11, x2: 4, z2: -8.5, height: 2.4, thickness: 0.4 },
    { id: 'w_vault_w2', x1: 4, z1: -6.5, x2: 4, z2: -2, height: 2.4, thickness: 0.4 },
    { id: 'w_vault_n', x1: 4, z1: -11, x2: 12, z2: -11, height: 2.4, thickness: 0.4 },
    { id: 'w_vault_e', x1: 12, z1: -11, x2: 12, z2: -2, height: 2.4, thickness: 0.4 },
    { id: 'w_vault_s', x1: 4, z1: -2, x2: 12, z2: -2, height: 2.4, thickness: 0.4 },

    { id: 'w_corridor_east', x1: 4, z1: -2, x2: 4, z2: 3.5, height: 2.4, thickness: 0.3 },
    { id: 'w_corridor_east2', x1: 4, z1: 5.5, x2: 4, z2: 11, height: 2.4, thickness: 0.3 },

    { id: 'w_helipad_n', x1: 7, z1: 5.5, x2: 14, z2: 5.5, height: 1.2, thickness: 0.25, isGlass: true },
    { id: 'w_helipad_e', x1: 14, z1: 5.5, x2: 14, z2: 11.5, height: 1.2, thickness: 0.25, isGlass: true },
    { id: 'w_helipad_s', x1: 7, z1: 11.5, x2: 14, z2: 11.5, height: 1.2, thickness: 0.25, isGlass: true },
  ],

  vents: [
    {
      id: 'vent_lobby_to_corridor',
      name: 'Maintenance Vent A',
      enterPosition: { x: -6.2, y: 0.1, z: 2.2 },
      exitPosition: { x: -5.8, y: 0.1, z: -2.5 },
    },
    {
      id: 'vent_corridor_to_vault',
      name: 'HVAC Air Shaft B',
      enterPosition: { x: 3.2, y: 0.1, z: -5.2 },
      exitPosition: { x: 5.5, y: 0.1, z: -9.5 },
    },
    {
      id: 'vent_vault_to_helipad',
      name: 'HVAC Extraction Line C',
      enterPosition: { x: 9.8, y: 0.1, z: -3.0 },
      exitPosition: { x: 5.5, y: 0.1, z: 6.5 },
    },
  ],

  breakers: [
    {
      id: 'breaker_main',
      name: 'Grid Sub-Panel 4B',
      roomId: 'server_corridor',
      position: { x: -11.6, y: 1.2, z: -3.5 },
      normal: { x: 1, y: 0, z: 0 },
      used: false,
    },
  ],

  alarmPanels: [
    {
      id: 'alarm_lobby',
      name: 'Lobby Security Station',
      position: { x: -2.0, y: 1.2, z: 1.2 },
      normal: { x: 0, y: 0, z: 1 },
      navNodeId: 'node_lobby_center',
      activated: false,
      activationProgress: 0,
    },
    {
      id: 'alarm_corridor',
      name: 'Corridor Security Terminal',
      position: { x: 3.6, y: 1.2, z: -3.5 },
      normal: { x: -1, y: 0, z: 0 },
      navNodeId: 'node_corr_east',
      activated: false,
      activationProgress: 0,
    },
  ],

  navNodes: {
    node_lobby_west: { id: 'node_lobby_west', position: { x: -5.0, z: 5.0 }, neighbors: ['node_lobby_center', 'node_balcony_exit'] },
    node_lobby_center: { id: 'node_lobby_center', position: { x: -1.5, z: 5.5 }, neighbors: ['node_lobby_west', 'node_lobby_east', 'node_lobby_north', 'node_lobby_south'] },
    node_lobby_east: { id: 'node_lobby_east', position: { x: 2.0, z: 5.5 }, neighbors: ['node_lobby_center', 'node_heli_hall'] },
    node_lobby_north: { id: 'node_lobby_north', position: { x: 0.0, z: 2.5 }, neighbors: ['node_lobby_center', 'node_corr_entry'] },
    node_lobby_south: { id: 'node_lobby_south', position: { x: -1.5, z: 8.5 }, neighbors: ['node_lobby_center'] },
    node_balcony_exit: { id: 'node_balcony_exit', position: { x: -7.2, z: 8.5 }, neighbors: ['node_lobby_west'] },
    node_hall_breaker: { id: 'node_hall_breaker', position: { x: -6.0, z: -3.5 }, neighbors: ['node_breaker_interior', 'node_corr_west'] },
    node_breaker_interior: { id: 'node_breaker_interior', position: { x: -9.5, z: -3.5 }, neighbors: ['node_hall_breaker'] },
    node_corr_entry: { id: 'node_corr_entry', position: { x: 0.0, z: -0.5 }, neighbors: ['node_lobby_north', 'node_corr_center'] },
    node_corr_west: { id: 'node_corr_west', position: { x: -4.0, z: -3.5 }, neighbors: ['node_hall_breaker', 'node_corr_center'] },
    node_corr_center: { id: 'node_corr_center', position: { x: 0.0, z: -3.5 }, neighbors: ['node_corr_west', 'node_corr_east', 'node_corr_entry'] },
    node_corr_east: { id: 'node_corr_east', position: { x: 3.0, z: -3.5 }, neighbors: ['node_corr_center', 'node_vault_airlock', 'node_heli_hall'] },
    node_vault_airlock: { id: 'node_vault_airlock', position: { x: 4.2, z: -7.5 }, neighbors: ['node_corr_east', 'node_vault_core'] },
    node_vault_core: { id: 'node_vault_core', position: { x: 7.5, z: -7.5 }, neighbors: ['node_vault_airlock', 'node_vault_north', 'node_vault_south'] },
    node_vault_north: { id: 'node_vault_north', position: { x: 9.5, z: -9.0 }, neighbors: ['node_vault_core'] },
    node_vault_south: { id: 'node_vault_south', position: { x: 9.5, z: -5.0 }, neighbors: ['node_vault_core'] },
    node_heli_hall: { id: 'node_heli_hall', position: { x: 5.5, z: 4.5 }, neighbors: ['node_lobby_east', 'node_corr_east', 'node_helipad_entry'] },
    node_helipad_entry: { id: 'node_helipad_entry', position: { x: 8.0, z: 8.5 }, neighbors: ['node_heli_hall', 'node_helipad_center'] },
    node_helipad_center: { id: 'node_helipad_center', position: { x: 10.5, z: 8.5 }, neighbors: ['node_helipad_entry'] },
  },

  guardsConfig: [
    {
      id: 'guard_alpha',
      name: 'Sector 1: Lobby Patroller',
      patrolRoute: ['node_lobby_west', 'node_lobby_south', 'node_lobby_east', 'node_lobby_center'],
      coneAngleDeg: 55,
      coneRange: 8.0,
      hearingRadius: 8.5,
      reactionTimeMs: 280,
    },
    {
      id: 'guard_bravo',
      name: 'Sector 2: Corridor Sentinel',
      patrolRoute: ['node_corr_west', 'node_corr_center', 'node_corr_east', 'node_corr_center'],
      coneAngleDeg: 52,
      coneRange: 8.5,
      hearingRadius: 8.0,
      reactionTimeMs: 260,
    },
    {
      id: 'guard_charlie',
      name: 'Sector 3: Vault Overseer',
      patrolRoute: ['node_vault_airlock', 'node_vault_core', 'node_vault_north', 'node_vault_south', 'node_vault_core'],
      coneAngleDeg: 58,
      coneRange: 7.5,
      hearingRadius: 8.0,
      reactionTimeMs: 300,
    },
  ],
  decorProps: [
    // Server corridor racks
    { type: 'serverRack', x: -3.2, z: -6.1, rotationY: 0 },
    { type: 'serverRack', x: -1.8, z: -6.1, rotationY: 0 },
    { type: 'serverRack', x: 1.2, z: -6.1, rotationY: 0 },
    { type: 'serverRack', x: 2.6, z: -6.1, rotationY: 0 },
    // Vault server racks
    { type: 'serverRack', x: 6.0, z: -10.5, rotationY: Math.PI / 2 },
    { type: 'serverRack', x: 8.0, z: -10.5, rotationY: Math.PI / 2 },
    { type: 'serverRack', x: 10.0, z: -10.5, rotationY: Math.PI / 2 },
    // Planters in lobby & balcony
    { type: 'planter', x: -5.5, z: 6.2 },
    { type: 'planter', x: -2.0, z: 10.2 },
    { type: 'planter', x: 3.0, z: 10.2 },
  ],
};

/* ==============================================================================
 * LEVEL 2: BLACK SITE RESEARCH LAB
 * Theme: Subterranean high-security biotech & neural research facility.
 * Key features: Two distinct circuit grids, perimeter security lasers, 4 active guards, tighter quarters.
 * Difficulty: Advanced.
 * ============================================================================== */

export const LEVEL_2: LevelConfig = {
  id: 'level_2',
  name: 'Black Site Bio-Lab',
  codename: 'Operation: Chimera Protocol',
  briefing: 'Infiltrate Deep Sector 7. The neural matrix prototype is sealed inside the cleanroom bio-vault. Navigate around overlapping dual-guard patrols and sabotage the primary capacitor grid to darken the testing corridor.',
  objectiveName: 'Neural Matrix Prototype',
  playerSpawn: { x: -10.0, y: 0, z: 7.5 },
  objectiveSpawn: { x: 8.5, y: 0.7, z: -8.0 },
  helipadCenter: { x: 10.0, y: 0, z: 7.5 },
  helipadRadius: 2.2,

  rooms: [
    {
      id: 'decon_airlock',
      name: 'Decontamination Staging',
      lightsOn: true,
      baseLightIntensity: 0.85,
      darkLightIntensity: 0.85,
      detectionMultiplier: 1.0,
      color: '#0e1726',
    },
    {
      id: 'specimen_hall',
      name: 'Cryo-Specimen Concourse',
      lightsOn: true,
      baseLightIntensity: 1.2,
      darkLightIntensity: 1.2,
      detectionMultiplier: 1.0,
      color: '#0369a1',
    },
    {
      id: 'grid_substation',
      name: 'Auxiliary Substation',
      lightsOn: true,
      baseLightIntensity: 0.75,
      darkLightIntensity: 0.75,
      detectionMultiplier: 1.0,
      color: '#312e81',
    },
    {
      id: 'testing_corridor',
      name: 'Neural Testing Corridor',
      lightsOn: true,
      baseLightIntensity: 1.1,
      darkLightIntensity: 0.3,
      detectionMultiplier: 1.0,
      breakerId: 'breaker_biolab',
      color: '#064e3b',
    },
    {
      id: 'cleanroom_vault',
      name: 'Sterile Bio-Vault',
      lightsOn: true,
      baseLightIntensity: 0.95,
      darkLightIntensity: 0.4,
      detectionMultiplier: 1.0,
      breakerId: 'breaker_biolab',
      color: '#701a75',
    },
    {
      id: 'evac_elevator',
      name: 'Evac Freight Pad',
      lightsOn: true,
      baseLightIntensity: 0.9,
      darkLightIntensity: 0.9,
      detectionMultiplier: 1.0,
      color: '#0f172a',
    },
  ],

  floorZones: [
    // Decon staging
    { id: 'f2_decon', x: -9.5, z: 7.5, width: 6, depth: 6, surface: 'metal', roomId: 'decon_airlock' },
    // Specimen Concourse (Loud marble!)
    { id: 'f2_concourse', x: -1.5, z: 4.5, width: 11, depth: 7.5, surface: 'marble', roomId: 'specimen_hall' },
    // Carpet runner through concourse
    { id: 'f2_carpet_strip', x: -1.5, z: 6.5, width: 9, depth: 2.5, surface: 'carpet', roomId: 'specimen_hall' },
    // Auxiliary substation
    { id: 'f2_substation', x: -9.5, z: -3.5, width: 5.5, depth: 6, surface: 'metal', roomId: 'grid_substation' },
    // Testing corridor (loud polished tile)
    { id: 'f2_corridor', x: 0.5, z: -3.5, width: 12, depth: 5, surface: 'marble', roomId: 'testing_corridor' },
    // Cleanroom bio-vault (muffling cleanroom vinyl)
    { id: 'f2_vault', x: 8.5, z: -7.0, width: 7.5, depth: 8.5, surface: 'carpet', roomId: 'cleanroom_vault' },
    // Evac freight lift
    { id: 'f2_evac_hall', x: 5.5, z: 4.5, width: 4.5, depth: 7.5, surface: 'carpet', roomId: 'evac_elevator' },
    { id: 'f2_evac_pad', x: 10.0, z: 7.5, width: 6, depth: 6, surface: 'helipad', roomId: 'evac_elevator' },
  ],

  walls: [
    // Decon boundaries
    { id: 'w2_decon_w', x1: -12.5, z1: 4.5, x2: -12.5, z2: 10.5, height: 2.2, thickness: 0.3 },
    { id: 'w2_decon_s', x1: -12.5, z1: 10.5, x2: -6.5, z2: 10.5, height: 1.0, thickness: 0.25, isGlass: true },
    { id: 'w2_decon_n', x1: -12.5, z1: 4.5, x2: -6.5, z2: 4.5, height: 2.2, thickness: 0.3 },

    // Decon to Concourse wall with sliding door
    { id: 'w2_decon_e1', x1: -6.5, z1: 4.5, x2: -6.5, z2: 6.5, height: 2.4, thickness: 0.3 },
    { id: 'w2_decon_e2', x1: -6.5, z1: 8.5, x2: -6.5, z2: 10.5, height: 2.4, thickness: 0.3 },

    // Concourse south panoramic observation window
    { id: 'w2_concourse_s', x1: -6.5, z1: 10.5, x2: 4.5, z2: 10.5, height: 1.1, thickness: 0.3, isGlass: true },

    // Concourse North wall dividing testing corridor
    { id: 'w2_concourse_n1', x1: -6.5, z1: 1.0, x2: -2.0, z2: 1.0, height: 2.4, thickness: 0.3 },
    { id: 'w2_concourse_n2', x1: 1.5, z1: 1.0, x2: 4.5, z2: 1.0, height: 2.4, thickness: 0.3 },

    // Substation walls
    { id: 'w2_sub_w', x1: -12.5, z1: -6.5, x2: -12.5, z2: -0.5, height: 2.4, thickness: 0.3 },
    { id: 'w2_sub_n', x1: -12.5, z1: -6.5, x2: -6.5, z2: -6.5, height: 2.4, thickness: 0.3 },
    { id: 'w2_sub_s', x1: -12.5, z1: -0.5, x2: -6.5, z2: -0.5, height: 2.4, thickness: 0.3 },
    { id: 'w2_sub_e1', x1: -6.5, z1: -6.5, x2: -6.5, z2: -4.5, height: 2.4, thickness: 0.3 },
    { id: 'w2_sub_e2', x1: -6.5, z1: -2.5, x2: -6.5, z2: -0.5, height: 2.4, thickness: 0.3 },

    // Testing corridor North wall
    { id: 'w2_test_n', x1: -6.5, z1: -6.5, x2: 4.5, z2: -6.5, height: 2.4, thickness: 0.3 },

    // Bio-Vault walls
    { id: 'w2_vault_w1', x1: 4.5, z1: -11.0, x2: 4.5, z2: -8.5, height: 2.4, thickness: 0.4 },
    { id: 'w2_vault_w2', x1: 4.5, z1: -6.5, x2: 4.5, z2: -1.5, height: 2.4, thickness: 0.4 },
    { id: 'w2_vault_n', x1: 4.5, z1: -11.0, x2: 12.5, z2: -11.0, height: 2.4, thickness: 0.4 },
    { id: 'w2_vault_e', x1: 12.5, z1: -11.0, x2: 12.5, z2: -1.5, height: 2.4, thickness: 0.4 },
    { id: 'w2_vault_s', x1: 4.5, z1: -1.5, x2: 12.5, z2: -1.5, height: 2.4, thickness: 0.4 },

    // Corridor to Evac partition
    { id: 'w2_evac_part1', x1: 4.5, z1: -1.5, x2: 4.5, z2: 3.5, height: 2.4, thickness: 0.3 },
    { id: 'w2_evac_part2', x1: 4.5, z1: 5.5, x2: 4.5, z2: 10.5, height: 2.4, thickness: 0.3 },

    // Evac platform safety railings
    { id: 'w2_evac_n', x1: 7.0, z1: 4.5, x2: 13.0, z2: 4.5, height: 1.1, thickness: 0.25, isGlass: true },
    { id: 'w2_evac_e', x1: 13.0, z1: 4.5, x2: 13.0, z2: 10.5, height: 1.1, thickness: 0.25, isGlass: true },
    { id: 'w2_evac_s', x1: 7.0, z1: 10.5, x2: 13.0, z2: 10.5, height: 1.1, thickness: 0.25, isGlass: true },
  ],

  vents: [
    {
      id: 'vent2_decon_sub',
      name: 'Sub-Floor Service Vent',
      enterPosition: { x: -6.0, y: 0.1, z: 5.2 },
      exitPosition: { x: -6.0, y: 0.1, z: -2.0 },
    },
    {
      id: 'vent2_corridor_vault',
      name: 'Cleanroom Duct Gamma',
      enterPosition: { x: 3.8, y: 0.1, z: -5.0 },
      exitPosition: { x: 6.0, y: 0.1, z: -9.5 },
    },
    {
      id: 'vent2_vault_evac',
      name: 'Direct Exhaust Line 2',
      enterPosition: { x: 10.5, y: 0.1, z: -3.0 },
      exitPosition: { x: 6.0, y: 0.1, z: 6.0 },
    },
  ],

  breakers: [
    {
      id: 'breaker_biolab',
      name: 'Capacitor Array B',
      roomId: 'testing_corridor',
      position: { x: -12.0, y: 1.2, z: -3.5 },
      normal: { x: 1, y: 0, z: 0 },
      used: false,
    },
  ],

  alarmPanels: [
    {
      id: 'alarm_concourse',
      name: 'Concourse Guard Console',
      position: { x: -1.5, y: 1.2, z: 1.2 },
      normal: { x: 0, y: 0, z: 1 },
      navNodeId: 'n2_concourse_mid',
      activated: false,
      activationProgress: 0,
    },
    {
      id: 'alarm_test',
      name: 'Testing Sector Alarm',
      position: { x: 3.8, y: 1.2, z: -3.5 },
      normal: { x: -1, y: 0, z: 0 },
      navNodeId: 'n2_corr_east',
      activated: false,
      activationProgress: 0,
    },
  ],

  navNodes: {
    n2_decon_exit: { id: 'n2_decon_exit', position: { x: -6.8, z: 7.5 }, neighbors: ['n2_concourse_west'] },
    n2_concourse_west: { id: 'n2_concourse_west', position: { x: -4.5, z: 6.0 }, neighbors: ['n2_decon_exit', 'n2_concourse_mid'] },
    n2_concourse_mid: { id: 'n2_concourse_mid', position: { x: -1.0, z: 5.5 }, neighbors: ['n2_concourse_west', 'n2_concourse_east', 'n2_concourse_north'] },
    n2_concourse_east: { id: 'n2_concourse_east', position: { x: 2.5, z: 5.5 }, neighbors: ['n2_concourse_mid', 'n2_evac_hall'] },
    n2_concourse_north: { id: 'n2_concourse_north', position: { x: -0.2, z: 2.5 }, neighbors: ['n2_concourse_mid', 'n2_corr_entry'] },
    n2_substation_int: { id: 'n2_substation_int', position: { x: -9.5, z: -3.5 }, neighbors: ['n2_substation_exit'] },
    n2_substation_exit: { id: 'n2_substation_exit', position: { x: -5.5, z: -3.5 }, neighbors: ['n2_substation_int', 'n2_corr_west'] },
    n2_corr_entry: { id: 'n2_corr_entry', position: { x: -0.2, z: -0.5 }, neighbors: ['n2_concourse_north', 'n2_corr_mid'] },
    n2_corr_west: { id: 'n2_corr_west', position: { x: -3.5, z: -3.5 }, neighbors: ['n2_substation_exit', 'n2_corr_mid'] },
    n2_corr_mid: { id: 'n2_corr_mid', position: { x: 0.5, z: -3.5 }, neighbors: ['n2_corr_west', 'n2_corr_east', 'n2_corr_entry'] },
    n2_corr_east: { id: 'n2_corr_east', position: { x: 3.5, z: -3.5 }, neighbors: ['n2_corr_mid', 'n2_vault_door', 'n2_evac_hall'] },
    n2_vault_door: { id: 'n2_vault_door', position: { x: 4.8, z: -7.5 }, neighbors: ['n2_corr_east', 'n2_vault_core'] },
    n2_vault_core: { id: 'n2_vault_core', position: { x: 8.5, z: -8.0 }, neighbors: ['n2_vault_door', 'n2_vault_n', 'n2_vault_s'] },
    n2_vault_n: { id: 'n2_vault_n', position: { x: 10.5, z: -9.5 }, neighbors: ['n2_vault_core'] },
    n2_vault_s: { id: 'n2_vault_s', position: { x: 10.5, z: -4.5 }, neighbors: ['n2_vault_core'] },
    n2_evac_hall: { id: 'n2_evac_hall', position: { x: 5.5, z: 4.5 }, neighbors: ['n2_concourse_east', 'n2_corr_east', 'n2_evac_entry'] },
    n2_evac_entry: { id: 'n2_evac_entry', position: { x: 7.5, z: 7.5 }, neighbors: ['n2_evac_hall', 'n2_evac_pad'] },
    n2_evac_pad: { id: 'n2_evac_pad', position: { x: 10.0, z: 7.5 }, neighbors: ['n2_evac_entry'] },
  },

  guardsConfig: [
    {
      id: 'guard_lab_patrol_1',
      name: 'Cryo-Concourse Patroller A',
      patrolRoute: ['n2_concourse_west', 'n2_concourse_mid', 'n2_concourse_east', 'n2_concourse_mid'],
      coneAngleDeg: 56,
      coneRange: 8.2,
      hearingRadius: 8.8,
      reactionTimeMs: 270,
    },
    {
      id: 'guard_lab_patrol_2',
      name: 'Concourse Interceptor B',
      patrolRoute: ['n2_concourse_north', 'n2_concourse_mid', 'n2_concourse_west', 'n2_concourse_mid'],
      coneAngleDeg: 54,
      coneRange: 7.8,
      hearingRadius: 8.5,
      reactionTimeMs: 250,
    },
    {
      id: 'guard_lab_corridor',
      name: 'Testing Corridor Sentinel',
      patrolRoute: ['n2_corr_west', 'n2_corr_mid', 'n2_corr_east', 'n2_corr_mid'],
      coneAngleDeg: 55,
      coneRange: 9.0,
      hearingRadius: 8.0,
      reactionTimeMs: 240,
    },
    {
      id: 'guard_lab_vault',
      name: 'Bio-Vault Biohazard Warden',
      patrolRoute: ['n2_vault_door', 'n2_vault_core', 'n2_vault_n', 'n2_vault_s', 'n2_vault_core'],
      coneAngleDeg: 60,
      coneRange: 7.5,
      hearingRadius: 8.2,
      reactionTimeMs: 290,
    },
  ],
  decorProps: [
    // Testing corridor server racks
    { type: 'serverRack', x: -3.0, z: -6.0, rotationY: 0 },
    { type: 'serverRack', x: 0.0, z: -6.0, rotationY: 0 },
    { type: 'serverRack', x: 3.0, z: -6.0, rotationY: 0 },
    // Cleanroom bio-vault servers
    { type: 'serverRack', x: 7.0, z: -10.5, rotationY: Math.PI / 2 },
    { type: 'serverRack', x: 10.0, z: -10.5, rotationY: Math.PI / 2 },
    // Specimen Concourse planters
    { type: 'planter', x: -5.0, z: 8.5 },
    { type: 'planter', x: 1.5, z: 8.5 },
    // Bio-Vault entrance security laser tripwire
    { type: 'laserTripwire', x: 4.5, z: -8.5, x2: 4.5, z2: -6.5, color: '#10b981' },
  ],
};

/* ==============================================================================
 * LEVEL 3: ARCTIC DEFENSE CITADEL
 * Theme: Frozen fortress bunker, highest alert security, rapid response sentries.
 * Key features: 5 guards, long sightlines, marble ice concourses, ultimate stealth mastery.
 * Difficulty: Expert.
 * ============================================================================== */

export const LEVEL_3: LevelConfig = {
  id: 'level_3',
  name: 'Arctic Defense Citadel',
  codename: 'Operation: Frostbite Requiem',
  briefing: 'Final Infiltration. The orbital uplink key is secured inside the deep reinforced sub-zero command core. 5 elite sentries patrol with overlapping crossfires. Use air vents and gold distraction decoys with razor precision.',
  objectiveName: 'Orbital Uplink Matrix',
  playerSpawn: { x: -9.5, y: 0, z: 8.0 },
  objectiveSpawn: { x: 8.0, y: 0.7, z: -8.0 },
  helipadCenter: { x: 10.5, y: 0, z: 8.0 },
  helipadRadius: 2.5,

  rooms: [
    {
      id: 'storm_vestibule',
      name: 'Glacial Perimeter Air-Lock',
      lightsOn: true,
      baseLightIntensity: 0.8,
      darkLightIntensity: 0.8,
      detectionMultiplier: 1.0,
      color: '#0c1b2a',
    },
    {
      id: 'citadel_atrium',
      name: 'Permafrost Atrium',
      lightsOn: true,
      baseLightIntensity: 1.25,
      darkLightIntensity: 1.25,
      detectionMultiplier: 1.0,
      color: '#1e3a8a',
    },
    {
      id: 'reactor_switch',
      name: 'Cryo-Reactor Relay',
      lightsOn: true,
      baseLightIntensity: 0.7,
      darkLightIntensity: 0.7,
      detectionMultiplier: 1.0,
      color: '#4c1d95',
    },
    {
      id: 'defense_concourse',
      name: 'Sentry Defense Concourse',
      lightsOn: true,
      baseLightIntensity: 1.15,
      darkLightIntensity: 0.3,
      detectionMultiplier: 1.0,
      breakerId: 'breaker_arctic',
      color: '#065f46',
    },
    {
      id: 'orbital_core',
      name: 'Sub-Zero Command Core',
      lightsOn: true,
      baseLightIntensity: 0.9,
      darkLightIntensity: 0.35,
      detectionMultiplier: 1.0,
      breakerId: 'breaker_arctic',
      color: '#831843',
    },
    {
      id: 'extraction_ridge',
      name: 'Skyhook Extraction Pad',
      lightsOn: true,
      baseLightIntensity: 0.85,
      darkLightIntensity: 0.85,
      detectionMultiplier: 1.0,
      color: '#0f172a',
    },
  ],

  floorZones: [
    { id: 'f3_vestibule', x: -9.5, z: 8.0, width: 6, depth: 5.5, surface: 'metal', roomId: 'storm_vestibule' },
    // Slippery ice marble atrium!
    { id: 'f3_atrium', x: -1.5, z: 5.0, width: 11, depth: 8, surface: 'marble', roomId: 'citadel_atrium' },
    { id: 'f3_carpet_center', x: -1.5, z: 5.0, width: 3.5, depth: 6, surface: 'carpet', roomId: 'citadel_atrium' },
    // Reactor switch
    { id: 'f3_reactor', x: -9.5, z: -3.5, width: 5.5, depth: 6, surface: 'metal', roomId: 'reactor_switch' },
    // Defense concourse
    { id: 'f3_concourse', x: 0.5, z: -3.5, width: 12, depth: 5, surface: 'marble', roomId: 'defense_concourse' },
    // Command core
    { id: 'f3_core', x: 8.0, z: -7.5, width: 8, depth: 9, surface: 'carpet', roomId: 'orbital_core' },
    // Skyhook pad
    { id: 'f3_ext_hall', x: 5.5, z: 5.0, width: 4.5, depth: 8, surface: 'carpet', roomId: 'extraction_ridge' },
    { id: 'f3_skyhook', x: 10.5, z: 8.0, width: 6.5, depth: 6.5, surface: 'helipad', roomId: 'extraction_ridge' },
  ],

  walls: [
    { id: 'w3_vest_w', x1: -12.5, z1: 5.0, x2: -12.5, z2: 11.0, height: 2.2, thickness: 0.3 },
    { id: 'w3_vest_s', x1: -12.5, z1: 11.0, x2: -6.5, z2: 11.0, height: 0.95, thickness: 0.25, isGlass: true },
    { id: 'w3_vest_n', x1: -12.5, z1: 5.0, x2: -6.5, z2: 5.0, height: 2.2, thickness: 0.3 },

    { id: 'w3_vest_e1', x1: -6.5, z1: 5.0, x2: -6.5, z2: 7.0, height: 2.4, thickness: 0.3 },
    { id: 'w3_vest_e2', x1: -6.5, z1: 9.0, x2: -6.5, z2: 11.0, height: 2.4, thickness: 0.3 },

    { id: 'w3_atrium_s', x1: -6.5, z1: 11.0, x2: 4.5, z2: 11.0, height: 1.1, thickness: 0.3, isGlass: true },
    { id: 'w3_atrium_n1', x1: -6.5, z1: 1.0, x2: -2.0, z2: 1.0, height: 2.4, thickness: 0.3 },
    { id: 'w3_atrium_n2', x1: 1.5, z1: 1.0, x2: 4.5, z2: 1.0, height: 2.4, thickness: 0.3 },

    { id: 'w3_reac_w', x1: -12.5, z1: -6.5, x2: -12.5, z2: -0.5, height: 2.4, thickness: 0.3 },
    { id: 'w3_reac_n', x1: -12.5, z1: -6.5, x2: -6.5, z2: -6.5, height: 2.4, thickness: 0.3 },
    { id: 'w3_reac_s', x1: -12.5, z1: -0.5, x2: -6.5, z2: -0.5, height: 2.4, thickness: 0.3 },
    { id: 'w3_reac_e1', x1: -6.5, z1: -6.5, x2: -6.5, z2: -4.5, height: 2.4, thickness: 0.3 },
    { id: 'w3_reac_e2', x1: -6.5, z1: -2.5, x2: -6.5, z2: -0.5, height: 2.4, thickness: 0.3 },

    { id: 'w3_def_n', x1: -6.5, z1: -6.5, x2: 4.5, z2: -6.5, height: 2.4, thickness: 0.3 },

    { id: 'w3_core_w1', x1: 4.5, z1: -11.0, x2: 4.5, z2: -8.5, height: 2.4, thickness: 0.4 },
    { id: 'w3_core_w2', x1: 4.5, z1: -6.5, x2: 4.5, z2: -1.5, height: 2.4, thickness: 0.4 },
    { id: 'w3_core_n', x1: 4.5, z1: -11.0, x2: 12.5, z2: -11.0, height: 2.4, thickness: 0.4 },
    { id: 'w3_core_e', x1: 12.5, z1: -11.0, x2: 12.5, z2: -1.5, height: 2.4, thickness: 0.4 },
    { id: 'w3_core_s', x1: 4.5, z1: -1.5, x2: 12.5, z2: -1.5, height: 2.4, thickness: 0.4 },

    { id: 'w3_part_e1', x1: 4.5, z1: -1.5, x2: 4.5, z2: 3.5, height: 2.4, thickness: 0.3 },
    { id: 'w3_part_e2', x1: 4.5, z1: 5.5, x2: 4.5, z2: 11.0, height: 2.4, thickness: 0.3 },

    { id: 'w3_pad_n', x1: 7.0, z1: 5.0, x2: 14.0, z2: 5.0, height: 1.1, thickness: 0.25, isGlass: true },
    { id: 'w3_pad_e', x1: 14.0, z1: 5.0, x2: 14.0, z2: 11.0, height: 1.1, thickness: 0.25, isGlass: true },
    { id: 'w3_pad_s', x1: 7.0, z1: 11.0, x2: 14.0, z2: 11.0, height: 1.1, thickness: 0.25, isGlass: true },
  ],

  vents: [
    {
      id: 'vent3_vest_atrium',
      name: 'Cryo-Thermal Exhaust 1',
      enterPosition: { x: -6.0, y: 0.1, z: 5.5 },
      exitPosition: { x: -5.8, y: 0.1, z: -2.5 },
    },
    {
      id: 'vent3_atrium_core',
      name: 'Heavy Containment Duct 2',
      enterPosition: { x: 3.8, y: 0.1, z: -5.0 },
      exitPosition: { x: 6.0, y: 0.1, z: -9.5 },
    },
    {
      id: 'vent3_core_pad',
      name: 'Skyhook Ventilation Bypass',
      enterPosition: { x: 10.5, y: 0.1, z: -3.0 },
      exitPosition: { x: 6.0, y: 0.1, z: 6.5 },
    },
  ],

  breakers: [
    {
      id: 'breaker_arctic',
      name: 'Thermal Grid Switchboard',
      roomId: 'defense_concourse',
      position: { x: -12.0, y: 1.2, z: -3.5 },
      normal: { x: 1, y: 0, z: 0 },
      used: false,
    },
  ],

  alarmPanels: [
    {
      id: 'alarm_atrium',
      name: 'Atrium Security Beacon',
      position: { x: -1.5, y: 1.2, z: 1.2 },
      normal: { x: 0, y: 0, z: 1 },
      navNodeId: 'n3_atrium_mid',
      activated: false,
      activationProgress: 0,
    },
    {
      id: 'alarm_arctic_corr',
      name: 'Citadel Gate Terminal',
      position: { x: 3.8, y: 1.2, z: -3.5 },
      normal: { x: -1, y: 0, z: 0 },
      navNodeId: 'n3_corr_east',
      activated: false,
      activationProgress: 0,
    },
  ],

  navNodes: {
    n3_vest_exit: { id: 'n3_vest_exit', position: { x: -6.8, z: 8.0 }, neighbors: ['n3_atrium_west'] },
    n3_atrium_west: { id: 'n3_atrium_west', position: { x: -4.5, z: 6.0 }, neighbors: ['n3_vest_exit', 'n3_atrium_mid'] },
    n3_atrium_mid: { id: 'n3_atrium_mid', position: { x: -1.5, z: 5.5 }, neighbors: ['n3_atrium_west', 'n3_atrium_east', 'n3_atrium_north', 'n3_atrium_south'] },
    n3_atrium_east: { id: 'n3_atrium_east', position: { x: 2.0, z: 5.5 }, neighbors: ['n3_atrium_mid', 'n3_pad_hall'] },
    n3_atrium_north: { id: 'n3_atrium_north', position: { x: -0.2, z: 2.5 }, neighbors: ['n3_atrium_mid', 'n3_corr_entry'] },
    n3_atrium_south: { id: 'n3_atrium_south', position: { x: -1.5, z: 8.5 }, neighbors: ['n3_atrium_mid'] },
    n3_reactor_int: { id: 'n3_reactor_int', position: { x: -9.5, z: -3.5 }, neighbors: ['n3_reactor_exit'] },
    n3_reactor_exit: { id: 'n3_reactor_exit', position: { x: -5.5, z: -3.5 }, neighbors: ['n3_reactor_int', 'n3_corr_west'] },
    n3_corr_entry: { id: 'n3_corr_entry', position: { x: -0.2, z: -0.5 }, neighbors: ['n3_atrium_north', 'n3_corr_mid'] },
    n3_corr_west: { id: 'n3_corr_west', position: { x: -3.5, z: -3.5 }, neighbors: ['n3_reactor_exit', 'n3_corr_mid'] },
    n3_corr_mid: { id: 'n3_corr_mid', position: { x: 0.5, z: -3.5 }, neighbors: ['n3_corr_west', 'n3_corr_east', 'n3_corr_entry'] },
    n3_corr_east: { id: 'n3_corr_east', position: { x: 3.5, z: -3.5 }, neighbors: ['n3_corr_mid', 'n3_core_door', 'n3_pad_hall'] },
    n3_core_door: { id: 'n3_core_door', position: { x: 4.8, z: -7.5 }, neighbors: ['n3_corr_east', 'n3_core_center'] },
    n3_core_center: { id: 'n3_core_center', position: { x: 8.0, z: -8.0 }, neighbors: ['n3_core_door', 'n3_core_n', 'n3_core_s'] },
    n3_core_n: { id: 'n3_core_n', position: { x: 10.0, z: -9.5 }, neighbors: ['n3_core_center'] },
    n3_core_s: { id: 'n3_core_s', position: { x: 10.0, z: -5.0 }, neighbors: ['n3_core_center'] },
    n3_pad_hall: { id: 'n3_pad_hall', position: { x: 5.5, z: 5.0 }, neighbors: ['n3_atrium_east', 'n3_corr_east', 'n3_pad_entry'] },
    n3_pad_entry: { id: 'n3_pad_entry', position: { x: 8.0, z: 8.0 }, neighbors: ['n3_pad_hall', 'n3_pad_center'] },
    n3_pad_center: { id: 'n3_pad_center', position: { x: 10.5, z: 8.0 }, neighbors: ['n3_pad_entry'] },
  },

  guardsConfig: [
    {
      id: 'guard_arctic_atrium_1',
      name: 'Citadel Sentry Unit 1',
      patrolRoute: ['n3_atrium_west', 'n3_atrium_south', 'n3_atrium_east', 'n3_atrium_mid'],
      coneAngleDeg: 55,
      coneRange: 8.5,
      hearingRadius: 9.0,
      reactionTimeMs: 250,
    },
    {
      id: 'guard_arctic_atrium_2',
      name: 'Citadel Sentry Unit 2',
      patrolRoute: ['n3_atrium_east', 'n3_atrium_north', 'n3_atrium_west', 'n3_atrium_mid'],
      coneAngleDeg: 54,
      coneRange: 8.0,
      hearingRadius: 8.8,
      reactionTimeMs: 240,
    },
    {
      id: 'guard_arctic_corr_1',
      name: 'Concourse Guardian West',
      patrolRoute: ['n3_corr_west', 'n3_corr_mid', 'n3_corr_west'],
      coneAngleDeg: 52,
      coneRange: 9.2,
      hearingRadius: 8.5,
      reactionTimeMs: 230,
    },
    {
      id: 'guard_arctic_corr_2',
      name: 'Concourse Guardian East',
      patrolRoute: ['n3_corr_east', 'n3_corr_mid', 'n3_corr_east'],
      coneAngleDeg: 52,
      coneRange: 9.0,
      hearingRadius: 8.5,
      reactionTimeMs: 230,
    },
    {
      id: 'guard_arctic_vault',
      name: 'Orbital Core Commander',
      patrolRoute: ['n3_core_door', 'n3_core_center', 'n3_core_n', 'n3_core_s', 'n3_core_center'],
      coneAngleDeg: 62,
      coneRange: 8.0,
      hearingRadius: 8.5,
      reactionTimeMs: 260,
    },
  ],
  decorProps: [
    // Defense concourse server racks
    { type: 'serverRack', x: -3.0, z: -6.0, rotationY: 0 },
    { type: 'serverRack', x: 0.0, z: -6.0, rotationY: 0 },
    { type: 'serverRack', x: 3.0, z: -6.0, rotationY: 0 },
    // Command core server racks
    { type: 'serverRack', x: 6.5, z: -10.5, rotationY: Math.PI / 2 },
    { type: 'serverRack', x: 9.5, z: -10.5, rotationY: Math.PI / 2 },
    // Atrium planters
    { type: 'planter', x: -5.0, z: 9.0 },
    { type: 'planter', x: 2.0, z: 9.0 },
    // Orbital command core perimeter laser tripwires
    { type: 'laserTripwire', x: 4.5, z: -9.0, x2: 4.5, z2: -6.0, color: '#ef4444' },
    { type: 'laserTripwire', x: 6.0, z: -3.0, x2: 10.0, z2: -3.0, color: '#ef4444' },
  ],
};

// All Campaign Levels
export const ALL_LEVELS: LevelConfig[] = [LEVEL_1, LEVEL_2, LEVEL_3];

// Default backward compatibility aliases
export const PLAYER_SPAWN: Vec3 = LEVEL_1.playerSpawn;
export const OBJECTIVE_SPAWN: Vec3 = LEVEL_1.objectiveSpawn;
export const HELIPAD_CENTER: Vec3 = LEVEL_1.helipadCenter;
export const HELIPAD_RADIUS = LEVEL_1.helipadRadius;
export const ROOMS: RoomZone[] = LEVEL_1.rooms;
export const FLOOR_ZONES: FloorZone[] = LEVEL_1.floorZones;
export const WALLS: WallSegment[] = LEVEL_1.walls;
export const VENTS: VentLink[] = LEVEL_1.vents;
export const BREAKERS: Breaker[] = LEVEL_1.breakers;
export const ALARM_PANELS: AlarmPanel[] = LEVEL_1.alarmPanels;
export const NAV_NODES: Record<string, NavNode> = LEVEL_1.navNodes;
export const GUARDS_CONFIG: GuardConfig[] = LEVEL_1.guardsConfig;
