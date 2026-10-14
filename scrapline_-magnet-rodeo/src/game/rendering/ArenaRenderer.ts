import * as THREE from 'three';
import { ARENA_TUNING, CARGO_TUNING } from '../../config/tuning';
import { CargoRuntime, ParticleEffect, TugRuntime } from '../../types/game';
import { GameSimulation } from '../simulation/GameSimulation';

export class ArenaRenderer {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private container: HTMLElement;

  // Scene object caches
  private playerMesh: THREE.Group;
  private aiMesh: THREE.Group;
  private cargoMeshes: Map<string, THREE.Group> = new Map();
  private particleMeshGroup: THREE.Group;
  private playerTetherLine: THREE.Line;
  private aiTetherLine: THREE.Line;
  private aimReticle: THREE.Group;
  private centralDriftFan!: THREE.Group;
  private bayLightPlayer!: THREE.PointLight;
  private bayLightAI!: THREE.PointLight;
  private crusherPistonPlayer!: THREE.Group;
  private crusherPistonAI!: THREE.Group;

  // Visual materials
  private playerColor = 0x06b6d4; // Cyan
  private aiColor = 0xf97316; // Orange
  private scrapColor = 0x94a3b8;
  private goldColor = 0xf59e0b;
  private coreColor = 0x22d3ee;

  // Reusable procedural textures
  private floorTexture!: THREE.CanvasTexture;
  private floorBumpMap!: THREE.CanvasTexture;

  constructor(container: HTMLElement) {
    this.container = container;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07090e);
    this.scene.fog = new THREE.FogExp2(0x07090e, 0.009);

    // 2. Camera setup (Dynamic sports isometric camera)
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 250);
    this.camera.position.set(0, 38, 28);
    this.camera.lookAt(0, 0, 0);

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Fix warning: PCFSoftShadowMap was deprecated/removed in Three.js r160+
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    container.appendChild(this.renderer.domElement);

    // 4. Generate textures & Lighting
    this.generateProceduralTextures();
    this.setupLighting();

    // 5. Arena environment geometry
    this.setupArenaGeometry();

    // 6. Tugs
    this.playerMesh = this.createTugMesh(this.playerColor, true);
    this.aiMesh = this.createTugMesh(this.aiColor, false);
    this.scene.add(this.playerMesh);
    this.scene.add(this.aiMesh);

    // 7. Tethers
    this.playerTetherLine = this.createTetherMesh(0x22d3ee);
    this.aiTetherLine = this.createTetherMesh(0xf97316);
    this.scene.add(this.playerTetherLine);
    this.scene.add(this.aiTetherLine);

    // 8. Aim Reticle
    this.aimReticle = this.createAimReticle();
    this.scene.add(this.aimReticle);

    // 9. Particle group
    this.particleMeshGroup = new THREE.Group();
    this.scene.add(this.particleMeshGroup);

    // 10. Handle window resize
    window.addEventListener('resize', this.onResize);
  }

  private generateProceduralTextures() {
    // Generate industrial steel diamond tread plate texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Base dark slate gradient
    ctx.fillStyle = '#141a22';
    ctx.fillRect(0, 0, 512, 512);

    // Grid panels
    const panelSize = 64;
    for (let x = 0; x < 512; x += panelSize) {
      for (let y = 0; y < 512; y += panelSize) {
        // Panel border bevel
        ctx.strokeStyle = '#1d2633';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, panelSize - 2, panelSize - 2);

        // Corner rivets
        ctx.fillStyle = '#2c3748';
        ctx.fillRect(x + 4, y + 4, 3, 3);
        ctx.fillRect(x + panelSize - 7, y + 4, 3, 3);
        ctx.fillRect(x + 4, y + panelSize - 7, 3, 3);
        ctx.fillRect(x + panelSize - 7, y + panelSize - 7, 3, 3);

        // Diamond tread marks
        ctx.fillStyle = '#1e2837';
        ctx.beginPath();
        ctx.ellipse(x + panelSize / 2, y + panelSize / 2, 8, 3, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x + panelSize / 2 + 10, y + panelSize / 2 - 10, 8, 3, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.floorTexture = new THREE.CanvasTexture(canvas);
    this.floorTexture.wrapS = THREE.RepeatWrapping;
    this.floorTexture.wrapT = THREE.RepeatWrapping;
    this.floorTexture.repeat.set(12, 8);

    // Normal/Bump canvas for tactile depth
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bCtx = bumpCanvas.getContext('2d')!;
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    bCtx.strokeStyle = '#303030';
    bCtx.lineWidth = 3;
    for (let x = 0; x < 256; x += 32) {
      bCtx.strokeRect(x, 0, 32, 256);
      bCtx.strokeRect(0, x, 256, 32);
    }
    this.floorBumpMap = new THREE.CanvasTexture(bumpCanvas);
    this.floorBumpMap.wrapS = THREE.RepeatWrapping;
    this.floorBumpMap.wrapT = THREE.RepeatWrapping;
    this.floorBumpMap.repeat.set(12, 8);
  }

  private setupLighting() {
    // 1. Ambient hemisphere light (Cool sky, warm bounce)
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1c1917, 0.9);
    this.scene.add(hemiLight);

    // 2. Main key sunlight with strong cinematic shadow casting
    const keyLight = new THREE.DirectionalLight(0xffedd5, 2.8);
    keyLight.position.set(18, 42, 22);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 110;
    keyLight.shadow.camera.left = -30;
    keyLight.shadow.camera.right = 30;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0003;
    this.scene.add(keyLight);

    // 3. Rim / Specular back light for high-contrast low-poly silhouettes
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-25, 28, -25);
    this.scene.add(rimLight);

    // 4. Center Arena Spotlight (Dramatic sports lighting on neutral cargo pit)
    const centerSpot = new THREE.SpotLight(0xffffff, 4.0, 45, Math.PI / 4, 0.45, 1.2);
    centerSpot.position.set(0, 26, 0);
    centerSpot.target.position.set(0, 0, 0);
    this.scene.add(centerSpot);
    this.scene.add(centerSpot.target);

    // 5. Team Bay Glow Pointlights
    this.bayLightPlayer = new THREE.PointLight(this.playerColor, 5.0, 22, 1.4);
    this.bayLightPlayer.position.set(-22, 3.2, 0);
    this.scene.add(this.bayLightPlayer);

    this.bayLightAI = new THREE.PointLight(this.aiColor, 5.0, 22, 1.4);
    this.bayLightAI.position.set(22, 3.2, 0);
    this.scene.add(this.bayLightAI);
  }

  private setupArenaGeometry() {
    const arenaW = ARENA_TUNING.width;
    const arenaL = ARENA_TUNING.length;

    // 1. Floating Scrapyard Base Chassis (under the floor, giving floating platform depth)
    const chassisGeo = new THREE.BoxGeometry(arenaW + 3, 4.5, arenaL + 3);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x0f131a,
      roughness: 0.9,
      metalness: 0.6,
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.y = -2.3;
    this.scene.add(chassis);

    // 2. Main Textured Steel Plate Floor
    const floorGeo = new THREE.PlaneGeometry(arenaW, arenaL);
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTexture,
      bumpMap: this.floorBumpMap,
      bumpScale: 0.04,
      roughness: 0.42,
      metalness: 0.75,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // 3. Central Arena Court Decals
    this.buildCourtMarkings(arenaW, arenaL);

    // 4. Heavy Perimeter Walls with Hazard Decals & Corner Pylons
    this.buildWalls(arenaW, arenaL);

    // 5. Scoring Bays with Hydraulic Crushers
    this.buildScoringBays();

    // 6. Central Hazard Fan & Intake Grate
    this.buildCentralZone();

    // 7. Background Distant Industrial Scrapyard Silhouettes
    this.buildDistantScenery();
  }

  private buildCourtMarkings(w: number, l: number) {
    // Center divider strip
    const dividerGeo = new THREE.PlaneGeometry(0.35, l - 2);
    const dividerMat = new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.6 });
    const divider = new THREE.Mesh(dividerGeo, dividerMat);
    divider.rotation.x = -Math.PI / 2;
    divider.position.y = 0.025;
    this.scene.add(divider);

    // Neutral zone inner box outline
    const neutralBoxGeo = new THREE.PlaneGeometry(16, 14);
    const neutralBoxMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.35 });
    const neutralBox = new THREE.Mesh(neutralBoxGeo, neutralBoxMat);
    neutralBox.rotation.x = -Math.PI / 2;
    neutralBox.position.y = 0.02;
    this.scene.add(neutralBox);

    // Player territory chevron arrows (West)
    const arrowMatP = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.4 });
    const arrowP = new THREE.Mesh(new THREE.RingGeometry(4, 4.4, 3, 1, 0, Math.PI), arrowMatP);
    arrowP.rotation.x = -Math.PI / 2;
    arrowP.rotation.z = Math.PI / 2;
    arrowP.position.set(-10, 0.025, 0);
    this.scene.add(arrowP);

    // AI territory chevron arrows (East)
    const arrowMatAI = new THREE.MeshBasicMaterial({ color: 0xea580c, transparent: true, opacity: 0.4 });
    const arrowAI = new THREE.Mesh(new THREE.RingGeometry(4, 4.4, 3, 1, 0, Math.PI), arrowMatAI);
    arrowAI.rotation.x = -Math.PI / 2;
    arrowAI.rotation.z = -Math.PI / 2;
    arrowAI.position.set(10, 0.025, 0);
    this.scene.add(arrowAI);
  }

  private buildWalls(w: number, l: number) {
    const wallHeight = ARENA_TUNING.wallHeight;
    const wallThickness = 1.2;
    const halfW = w / 2;
    const halfL = l / 2;
    const bayHalfZ = ARENA_TUNING.bayWidth / 2;

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e2632,
      roughness: 0.5,
      metalness: 0.7,
    });

    const bumperMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Hazard yellow warning strip
      roughness: 0.3,
      metalness: 0.3,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
    });

    // Top wall & Hazard Bumper
    const topWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallThickness * 2, wallHeight, wallThickness), wallMat);
    topWall.position.set(0, wallHeight / 2, halfL + wallThickness / 2);
    topWall.castShadow = true;
    topWall.receiveShadow = true;
    this.scene.add(topWall);

    const topBumper = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 0.45, 0.3), bumperMat);
    topBumper.position.set(0, 0.45, halfL - 0.05);
    this.scene.add(topBumper);

    // Bottom wall & Hazard Bumper
    const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallThickness * 2, wallHeight, wallThickness), wallMat);
    bottomWall.position.set(0, wallHeight / 2, -halfL - wallThickness / 2);
    bottomWall.castShadow = true;
    bottomWall.receiveShadow = true;
    this.scene.add(bottomWall);

    const bottomBumper = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 0.45, 0.3), bumperMat);
    bottomBumper.position.set(0, 0.45, -halfL + 0.05);
    this.scene.add(bottomBumper);

    // West walls
    const sideWallLen = (l - ARENA_TUNING.bayWidth) / 2;

    const westUpper = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    westUpper.position.set(-halfW - wallThickness / 2, wallHeight / 2, bayHalfZ + sideWallLen / 2);
    westUpper.castShadow = true;
    this.scene.add(westUpper);

    const westLower = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    westLower.position.set(-halfW - wallThickness / 2, wallHeight / 2, -bayHalfZ - sideWallLen / 2);
    westLower.castShadow = true;
    this.scene.add(westLower);

    // East walls
    const eastUpper = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    eastUpper.position.set(halfW + wallThickness / 2, wallHeight / 2, bayHalfZ + sideWallLen / 2);
    eastUpper.castShadow = true;
    this.scene.add(eastUpper);

    const eastLower = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    eastLower.position.set(halfW + wallThickness / 2, wallHeight / 2, -bayHalfZ - sideWallLen / 2);
    eastLower.castShadow = true;
    this.scene.add(eastLower);

    // High-Tech Industrial Floodlight Towers at corners
    const cornerPositions = [
      [-halfW - 0.5, halfL + 0.5],
      [halfW + 0.5, halfL + 0.5],
      [-halfW - 0.5, -halfL - 0.5],
      [halfW + 0.5, -halfL - 0.5],
    ];

    cornerPositions.forEach(([cx, cz]) => {
      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(cx, 0, cz);

      // Pylon truss
      const pylonGeo = new THREE.CylinderGeometry(0.5, 0.8, 6.5, 6);
      const pylon = new THREE.Mesh(pylonGeo, wallMat);
      pylon.position.y = 3.25;
      pylon.castShadow = true;
      pylonGroup.add(pylon);

      // Floodlight head bank
      const headGeo = new THREE.BoxGeometry(1.4, 0.6, 0.8);
      const headMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(0, 6.2, 0);
      head.lookAt(0, 0, 0);
      pylonGroup.add(head);

      // Glowing lens
      const lensGeo = new THREE.PlaneGeometry(1.2, 0.45);
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xffedd5 });
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(0, 6.2, 0.41);
      pylonGroup.add(lens);

      this.scene.add(pylonGroup);
    });
  }

  private buildScoringBays() {
    const bayW = ARENA_TUNING.bayDepth;
    const bayH = ARENA_TUNING.bayWidth;
    const halfW = ARENA_TUNING.width / 2;

    // --- PLAYER CRUSHER BAY (WEST - CYAN) ---
    const playerBay = new THREE.Group();
    playerBay.position.set(-halfW - bayW / 2 + 0.8, 0, 0);

    // Glowing energy grid bed
    const pBedMat = new THREE.MeshStandardMaterial({
      color: 0x083344,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.8,
    });
    const pBed = new THREE.Mesh(new THREE.PlaneGeometry(bayW + 1, bayH), pBedMat);
    pBed.rotation.x = -Math.PI / 2;
    pBed.position.y = 0.05;
    playerBay.add(pBed);

    // Caution striped gate borders
    const gateLineMatP = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pGateLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, bayH), gateLineMatP);
    pGateLine.position.set(bayW / 2, 0.06, 0);
    playerBay.add(pGateLine);

    // Heavy Industrial Stanchions
    const stanchionMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.85,
    });
    const pStan1 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.2, 0.8), stanchionMat);
    pStan1.position.set(0, 1.6, bayH / 2 + 0.4);
    pStan1.castShadow = true;
    playerBay.add(pStan1);

    const pStan2 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.2, 0.8), stanchionMat);
    pStan2.position.set(0, 1.6, -bayH / 2 - 0.4);
    pStan2.castShadow = true;
    playerBay.add(pStan2);

    // Cyan Neon Hologram Arch
    const archMatP = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const archP = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, bayH + 1.6), archMatP);
    archP.position.set(bayW / 2 - 0.2, 3.2, 0);
    playerBay.add(archP);

    // Hydraulic Crusher Hammer Teeth (Animated in render loop)
    this.crusherPistonPlayer = new THREE.Group();
    const toothGeo = new THREE.ConeGeometry(0.4, 1.2, 4);
    const toothMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.2 });
    for (let tz = -bayH / 2 + 1; tz <= bayH / 2 - 1; tz += 1.5) {
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(0, 2.5, tz);
      this.crusherPistonPlayer.add(tooth);
    }
    playerBay.add(this.crusherPistonPlayer);
    this.scene.add(playerBay);

    // --- RIVAL AI CRUSHER BAY (EAST - ORANGE) ---
    const aiBay = new THREE.Group();
    aiBay.position.set(halfW + bayW / 2 - 0.8, 0, 0);

    const aiBedMat = new THREE.MeshStandardMaterial({
      color: 0x431407,
      emissive: 0xf97316,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.8,
    });
    const aiBed = new THREE.Mesh(new THREE.PlaneGeometry(bayW + 1, bayH), aiBedMat);
    aiBed.rotation.x = -Math.PI / 2;
    aiBed.position.y = 0.05;
    aiBay.add(aiBed);

    const gateLineMatAI = new THREE.MeshBasicMaterial({ color: 0xfb923c });
    const aiGateLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, bayH), gateLineMatAI);
    aiGateLine.position.set(-bayW / 2, 0.06, 0);
    aiBay.add(aiGateLine);

    const aiStan1 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.2, 0.8), stanchionMat);
    aiStan1.position.set(0, 1.6, bayH / 2 + 0.4);
    aiStan1.castShadow = true;
    aiBay.add(aiStan1);

    const aiStan2 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.2, 0.8), stanchionMat);
    aiStan2.position.set(0, 1.6, -bayH / 2 - 0.4);
    aiStan2.castShadow = true;
    aiBay.add(aiStan2);

    const archMatAI = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const archAI = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, bayH + 1.6), archMatAI);
    archAI.position.set(-bayW / 2 + 0.2, 3.2, 0);
    aiBay.add(archAI);

    this.crusherPistonAI = new THREE.Group();
    for (let tz = -bayH / 2 + 1; tz <= bayH / 2 - 1; tz += 1.5) {
      const tooth = new THREE.Mesh(toothGeo, toothMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(0, 2.5, tz);
      this.crusherPistonAI.add(tooth);
    }
    aiBay.add(this.crusherPistonAI);
    this.scene.add(aiBay);
  }

  private buildCentralZone() {
    const centerRadius = ARENA_TUNING.centralSpawnRadius;

    // Outer neon ring perimeter
    const ringGeo = new THREE.RingGeometry(centerRadius - 0.2, centerRadius, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    this.scene.add(ring);

    // Recessed dark ventilation pit
    const pitGeo = new THREE.CircleGeometry(centerRadius - 0.25, 32);
    const pitMat = new THREE.MeshStandardMaterial({ color: 0x090d13, roughness: 0.9, metalness: 0.4 });
    const pit = new THREE.Mesh(pitGeo, pitMat);
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = 0.025;
    this.scene.add(pit);

    // Spinning industrial turbofan hazard blades
    this.centralDriftFan = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(centerRadius * 1.75, 0.08, 0.85);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.35,
    });
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.y = (Math.PI / 4) * i;
      this.centralDriftFan.add(blade);
    }
    this.centralDriftFan.position.y = 0.028;
    this.scene.add(this.centralDriftFan);

    // Protective grating spokes over fan
    const grateGeo = new THREE.RingGeometry(0.3, centerRadius - 0.25, 16);
    const grateMat = new THREE.MeshBasicMaterial({
      color: 0x475569,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const grate = new THREE.Mesh(grateGeo, grateMat);
    grate.rotation.x = -Math.PI / 2;
    grate.position.y = 0.032;
    this.scene.add(grate);
  }

  private buildDistantScenery() {
    // Distant dark industrial cranes, scrap heaps, and horizon smoke
    const sceneryGroup = new THREE.Group();

    const silhouetteMat = new THREE.MeshBasicMaterial({ color: 0x090d14 });

    // Distant gantry crane 1
    const crane1 = new THREE.Mesh(new THREE.BoxGeometry(6, 28, 2), silhouetteMat);
    crane1.position.set(-38, 12, -35);
    sceneryGroup.add(crane1);

    const boom1 = new THREE.Mesh(new THREE.BoxGeometry(32, 2, 2), silhouetteMat);
    boom1.position.set(-28, 25, -35);
    sceneryGroup.add(boom1);

    // Distant scrap heaps
    for (let i = 0; i < 10; i++) {
      const heapGeo = new THREE.ConeGeometry(5 + Math.random() * 4, 6 + Math.random() * 5, 5);
      const heap = new THREE.Mesh(heapGeo, silhouetteMat);
      const hAngle = (i / 10) * Math.PI * 2;
      const hDist = 48 + Math.random() * 12;
      heap.position.set(Math.cos(hAngle) * hDist, 1, Math.sin(hAngle) * hDist);
      sceneryGroup.add(heap);
    }

    this.scene.add(sceneryGroup);
  }

  // --- Tug Model Factory (Upgraded with bevels, roll-cage, and glow accents) ---
  private createTugMesh(teamColor: number, isPlayer: boolean): THREE.Group {
    const tugGroup = new THREE.Group();

    // 1. Lower Chassis (Heavy armor skirt)
    const skirtGeo = new THREE.BoxGeometry(2.1, 0.4, 1.55);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.85,
      roughness: 0.35,
    });
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(0, 0.28, 0);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    tugGroup.add(skirt);

    // 2. Main Wedge Body Plate (Team Color)
    const bodyGeo = new THREE.BoxGeometry(1.85, 0.55, 1.35);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: teamColor,
      metalness: 0.7,
      roughness: 0.25,
      emissive: teamColor,
      emissiveIntensity: 0.15,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.set(0, 0.58, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    tugGroup.add(body);

    // Racing stripe on top
    const stripeGeo = new THREE.BoxGeometry(1.86, 0.56, 0.35);
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(0, 0.59, 0);
    tugGroup.add(stripe);

    // 3. Cockpit & Canopy
    const cabinGeo = new THREE.BoxGeometry(0.9, 0.52, 0.85);
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x030712,
      metalness: 0.9,
      roughness: 0.15,
    });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(-0.15, 0.95, 0);
    cabin.castShadow = true;
    tugGroup.add(cabin);

    // Glowing front visor/windshield
    const visorGeo = new THREE.BoxGeometry(0.12, 0.3, 0.7);
    const visorMat = new THREE.MeshBasicMaterial({ color: isPlayer ? 0x67e8f9 : 0xfdba74 });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0.32, 0.96, 0);
    tugGroup.add(visor);

    // 4. Front Twin Magnetic Grapple Prongs
    const prongGeo = new THREE.BoxGeometry(0.85, 0.22, 0.25);
    const prongMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.95,
      roughness: 0.15,
    });

    const prongLeft = new THREE.Mesh(prongGeo, prongMat);
    prongLeft.position.set(1.25, 0.48, 0.44);
    prongLeft.castShadow = true;
    tugGroup.add(prongLeft);

    const prongRight = new THREE.Mesh(prongGeo, prongMat);
    prongRight.position.set(1.25, 0.48, -0.44);
    prongRight.castShadow = true;
    tugGroup.add(prongRight);

    // Glowing Magnet Emitter Core (Pulsing neon orb between prongs)
    const coreGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const coreMat = new THREE.MeshBasicMaterial({ color: teamColor });
    const emitterCore = new THREE.Mesh(coreGeo, coreMat);
    emitterCore.position.set(1.15, 0.48, 0);
    tugGroup.add(emitterCore);

    // 5. Rear Dual Boost Jet Exhausts
    const thrusterGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.5, 16);
    const thrusterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25 });

    const thruster1 = new THREE.Mesh(thrusterGeo, thrusterMat);
    thruster1.rotation.z = Math.PI / 2;
    thruster1.position.set(-1.12, 0.48, 0.38);
    tugGroup.add(thruster1);

    const thruster2 = new THREE.Mesh(thrusterGeo, thrusterMat);
    thruster2.rotation.z = Math.PI / 2;
    thruster2.position.set(-1.12, 0.48, -0.38);
    tugGroup.add(thruster2);

    // High-energy jet flame cones
    const flameGeo = new THREE.ConeGeometry(0.25, 1.1, 16);
    const flameMat = new THREE.MeshBasicMaterial({ color: isPlayer ? 0x38bdf8 : 0xf97316 });
    const flameMesh = new THREE.Mesh(flameGeo, flameMat);
    flameMesh.rotation.z = -Math.PI / 2;
    flameMesh.position.set(-1.8, 0.48, 0);
    flameMesh.name = 'exhaustFlame';
    flameMesh.visible = false;
    tugGroup.add(flameMesh);

    // 6. Stagger Lightning Arc Ring
    const staggerRingGeo = new THREE.TorusGeometry(1.0, 0.06, 8, 24);
    const staggerRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const staggerRing = new THREE.Mesh(staggerRingGeo, staggerRingMat);
    staggerRing.rotation.x = Math.PI / 2;
    staggerRing.position.y = 1.35;
    staggerRing.name = 'staggerRing';
    staggerRing.visible = false;
    tugGroup.add(staggerRing);

    // 7. Ground Contact Shadow Disc
    const shadowGeo = new THREE.CircleGeometry(1.25, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x040609,
      transparent: true,
      opacity: 0.55,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    tugGroup.add(shadow);

    return tugGroup;
  }

  // --- Cargo Model Factory (Upgraded with distinct industrial silhouettes & glow cores) ---
  private createCargoMesh(cargo: CargoRuntime): THREE.Group {
    const group = new THREE.Group();
    const stats = CARGO_TUNING[cargo.type];

    if (cargo.type === 'lightScrap') {
      // Reinforced scrap crate with steel corner brackets
      const crateGeo = new THREE.BoxGeometry(stats.radius * 1.5, 0.75, stats.radius * 1.5);
      const crateMat = new THREE.MeshStandardMaterial({
        color: this.scrapColor,
        roughness: 0.65,
        metalness: 0.6,
      });
      const crate = new THREE.Mesh(crateGeo, crateMat);
      crate.position.y = 0.38;
      crate.castShadow = true;
      group.add(crate);

      // Warning banding
      const bandGeo = new THREE.BoxGeometry(stats.radius * 1.54, 0.2, stats.radius * 1.54);
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.y = 0.38;
      group.add(band);
    } else if (cargo.type === 'goldCell') {
      // Golden High-Capacity Battery Capsule
      const bodyGeo = new THREE.CylinderGeometry(stats.radius * 0.95, stats.radius * 0.95, 0.95, 18);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: this.goldColor,
        roughness: 0.18,
        metalness: 0.92,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
      });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.48;
      body.castShadow = true;
      group.add(body);

      // Glowing amber energy ribs
      const ringGeo = new THREE.TorusGeometry(stats.radius * 0.98, 0.06, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.rotation.x = Math.PI / 2;
      ring1.position.y = 0.32;
      group.add(ring1);

      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = 0.64;
      group.add(ring2);
    } else {
      // Heavy Core: High-Tech Reactor Core with rotating containment cage
      const reactorGeo = new THREE.CylinderGeometry(stats.radius * 0.85, stats.radius * 1.05, 1.15, 8);
      const reactorMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.3,
        metalness: 0.85,
      });
      const reactor = new THREE.Mesh(reactorGeo, reactorMat);
      reactor.position.y = 0.58;
      reactor.castShadow = true;
      group.add(reactor);

      // Super-glowing Cyan Plasma Core inside
      const plasmaGeo = new THREE.SphereGeometry(stats.radius * 0.65, 16, 16);
      const plasmaMat = new THREE.MeshBasicMaterial({ color: this.coreColor });
      const plasma = new THREE.Mesh(plasmaGeo, plasmaMat);
      plasma.position.y = 0.58;
      group.add(plasma);

      // Outer cage struts
      const strutGeo = new THREE.TorusGeometry(stats.radius * 0.95, 0.08, 6, 8);
      const strutMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9 });
      const strut = new THREE.Mesh(strutGeo, strutMat);
      strut.rotation.x = Math.PI / 2;
      strut.position.y = 0.58;
      group.add(strut);
    }

    // Floating 3D Value Beacon Pip
    const pipGeo = new THREE.OctahedronGeometry(0.2, 0);
    const pipMat = new THREE.MeshBasicMaterial({ color: stats.glowColor });
    const pip = new THREE.Mesh(pipGeo, pipMat);
    pip.position.set(0, 1.55, 0);
    pip.name = 'pip';
    group.add(pip);

    // Ground Shadow
    const shadowGeo = new THREE.CircleGeometry(stats.radius * 1.35, 18);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x040609, transparent: true, opacity: 0.5 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    return group;
  }

  // --- Tether Visuals ---
  private createTetherMesh(color: number): THREE.Line {
    const points = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)];
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color, linewidth: 3 });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    return line;
  }

  private createAimReticle(): THREE.Group {
    const group = new THREE.Group();
    // Holographic targeting brackets
    const ringGeo = new THREE.RingGeometry(1.0, 1.18, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    group.add(ring);
    group.visible = false;
    return group;
  }

  // --- Main Animation Frame Render Loop ---
  public render(sim: GameSimulation) {
    const now = Date.now();

    // 1. Dynamic sports camera tracking with trauma shake
    const traumaShake = sim.cameraShakeVec;
    const focusX = sim.player.position.x * 0.5 + sim.ai.position.x * 0.25;
    const focusZ = sim.player.position.z * 0.5 + sim.ai.position.z * 0.25;

    this.camera.position.x = focusX + traumaShake.x;
    this.camera.position.y = 38 + traumaShake.y;
    this.camera.position.z = focusZ + 28 + traumaShake.z;
    this.camera.lookAt(focusX * 0.65, 0, focusZ * 0.65);

    // 2. Rotate central hazard turbofan
    if (this.centralDriftFan) {
      this.centralDriftFan.rotation.y += 0.025;
    }

    // 3. Animate hydraulic crusher pistons in bays
    if (this.crusherPistonPlayer) {
      const pistonP = Math.sin(now * 0.006) * 0.6;
      this.crusherPistonPlayer.position.y = pistonP;
    }
    if (this.crusherPistonAI) {
      const pistonAI = Math.sin(now * 0.006 + Math.PI) * 0.6;
      this.crusherPistonAI.position.y = pistonAI;
    }

    // 4. Update Tug Meshes
    this.updateTugMesh(this.playerMesh, sim.player);
    this.updateTugMesh(this.aiMesh, sim.ai);

    // 5. Update Cargo Meshes
    this.updateCargoMeshes(sim.cargos);

    // 6. Update Tethers
    this.updateTetherVisual(this.playerTetherLine, sim.player, sim);
    this.updateTetherVisual(this.aiTetherLine, sim.ai, sim);

    // 7. Update Aim Reticle for Player
    const candidate = sim.findTetherCandidate(sim.player);
    if (candidate && !sim.player.tetherTargetId) {
      this.aimReticle.position.set(candidate.position.x, 0.06, candidate.position.z);
      this.aimReticle.visible = true;
      this.aimReticle.rotation.y += 0.05;
    } else {
      this.aimReticle.visible = false;
    }

    // 8. Update Particles
    this.renderParticles(sim.particles);

    // WebGL Render
    this.renderer.render(this.scene, this.camera);
  }

  private updateTugMesh(mesh: THREE.Group, tug: TugRuntime) {
    mesh.position.set(tug.position.x, 0, tug.position.z);
    mesh.rotation.y = tug.heading;

    // Exhaust flame scale & animation
    const flame = mesh.getObjectByName('exhaustFlame');
    if (flame) {
      if (tug.boostActiveTime > 0) {
        flame.visible = true;
        flame.scale.set(1.6, 2.0 + Math.random() * 0.6, 1.6);
      } else {
        const speed = Math.hypot(tug.velocity.x, tug.velocity.z);
        if (speed > 1.2) {
          flame.visible = true;
          flame.scale.set(0.9, 0.9 + Math.random() * 0.4, 0.9);
        } else {
          flame.visible = false;
        }
      }
    }

    // Stagger indicator
    const staggerRing = mesh.getObjectByName('staggerRing');
    if (staggerRing) {
      if (tug.staggerTime > 0) {
        staggerRing.visible = true;
        staggerRing.rotation.z += 0.25;
      } else {
        staggerRing.visible = false;
      }
    }
  }

  private updateCargoMeshes(cargos: CargoRuntime[]) {
    const activeIds = new Set<string>();

    for (const cargo of cargos) {
      activeIds.add(cargo.id);
      let mesh = this.cargoMeshes.get(cargo.id);
      if (!mesh) {
        mesh = this.createCargoMesh(cargo);
        this.scene.add(mesh);
        this.cargoMeshes.set(cargo.id, mesh);
      }

      mesh.position.set(cargo.position.x, 0, cargo.position.z);
      mesh.rotation.y = cargo.rotation;

      // Score suction animation
      if (cargo.scoringState) {
        const scale = Math.max(0.1, 1 - (cargo.scoreAnimTime || 0) * 1.9);
        mesh.scale.set(scale, scale, scale);
      } else {
        mesh.scale.set(1, 1, 1);
      }

      // Animate floating value pip (hover + spin)
      const pip = mesh.getObjectByName('pip');
      if (pip) {
        pip.position.y = 1.55 + Math.sin(Date.now() * 0.005 + cargo.position.x) * 0.14;
        pip.rotation.y += 0.04;
      }
    }

    // Remove despawned cargos
    for (const [id, mesh] of this.cargoMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.cargoMeshes.delete(id);
      }
    }
  }

  private updateTetherVisual(line: THREE.Line, tug: TugRuntime, sim: GameSimulation) {
    if (!tug.tetherTargetId) {
      line.visible = false;
      return;
    }

    const cargo = sim.cargos.find((c) => c.id === tug.tetherTargetId);
    if (!cargo || !cargo.active) {
      line.visible = false;
      return;
    }

    line.visible = true;

    // Tug front emitter point
    const emitterX = tug.position.x + Math.cos(tug.heading) * 1.15;
    const emitterZ = tug.position.z - Math.sin(tug.heading) * 1.15;
    const emitterY = 0.48;

    const cargoX = cargo.position.x;
    const cargoZ = cargo.position.z;
    const cargoY = 0.48;

    // Multi-segment dynamic beam with electric vibration
    const segments = 14;
    const points: THREE.Vector3[] = [];
    const strain = sim.getPlayerTetherStrain();
    const isContested = cargo.tetheredByPlayer && cargo.tetheredByAI;

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const px = emitterX + (cargoX - emitterX) * t;
      const pz = emitterZ + (cargoZ - emitterZ) * t;
      let py = emitterY + (cargoY - emitterY) * t;

      if (i > 0 && i < segments) {
        const vibration =
          Math.sin(t * Math.PI) *
          (isContested ? 0.45 : strain * 0.3) *
          Math.sin(Date.now() * 0.035 + i * 1.2);
        py += vibration;
      }
      points.push(new THREE.Vector3(px, py, pz));
    }

    line.geometry.dispose();
    line.geometry = new THREE.BufferGeometry().setFromPoints(points);

    // Strobe on contested tug-of-war
    const mat = line.material as THREE.LineBasicMaterial;
    if (isContested) {
      mat.color.setHex(Math.random() > 0.5 ? 0xffffff : 0xfacc15);
    } else {
      mat.color.setHex(tug.isPlayer ? 0x22d3ee : 0xf97316);
    }
  }

  private renderParticles(particles: ParticleEffect[]) {
    while (this.particleMeshGroup.children.length > 0) {
      const child = this.particleMeshGroup.children[0];
      this.particleMeshGroup.remove(child);
    }

    const sparkGeo = new THREE.SphereGeometry(0.14, 6, 6);
    for (const p of particles) {
      const mat = new THREE.MeshBasicMaterial({ color: p.color });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.position.set(p.position.x, p.position.y, p.position.z);
      const scale = p.size * (p.life / p.maxLife);
      mesh.scale.set(scale, scale, scale);
      this.particleMeshGroup.add(mesh);
    }
  }

  public onResize = () => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    window.removeEventListener('resize', this.onResize);
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
    this.floorTexture.dispose();
    this.floorBumpMap.dispose();
    this.renderer.dispose();
  }
}
