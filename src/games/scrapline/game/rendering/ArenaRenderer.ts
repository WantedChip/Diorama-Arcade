import * as THREE from 'three';
import { ARENA_TUNING, CARGO_TUNING } from '../../config/tuning';
import { CargoRuntime, ParticleEffect, TugRuntime } from '../../types/game';
import { GameSimulation } from '../simulation/GameSimulation';

// --- GLSL Shaders for Volumetric Electric Arc Tether Ribbon ---
const ELECTRIC_TETHER_VERT = `
uniform float uTime;
uniform float uStrain;      // 0.0 (slack) to 1.0 (rupture limit)
uniform float uSagAmount;   // Catenary sag depth
uniform vec3 uTugPos;
uniform vec3 uCargoPos;

varying vec2 vUv;
varying float vNoise;

// Fast procedural pseudo-noise
float hash(float n) { return fract(sin(n) * 43758.5453123); }
float noise(float x) {
    float i = floor(x);
    float f = fract(x);
    return mix(hash(i), hash(i + 1.0), smoothstep(0.0, 1.0, f));
}

void main() {
    vUv = uv;

    // Interpolate world position from emitter to cargo
    vec3 basePos = mix(uTugPos, uCargoPos, uv.x);

    // Catenary parabolic sag (stronger when strain is low, vanishes when taut)
    float sagCurve = 4.0 * uv.x * (1.0 - uv.x);
    float sag = -sagCurve * uSagAmount * (1.0 - uStrain * 0.85);
    basePos.y += sag;

    // High-frequency electric jitter (amplified by strain)
    float jitterSpeed = uTime * 24.0;
    float jitterMag = mix(0.04, 0.28, uStrain);
    float nX = (noise(uv.x * 12.0 + jitterSpeed) - 0.5) * jitterMag;
    float nY = (noise(uv.x * 16.0 + jitterSpeed + 50.0) - 0.5) * jitterMag;
    float nZ = (noise(uv.x * 14.0 + jitterSpeed + 100.0) - 0.5) * jitterMag;

    basePos += vec3(nX, nY, nZ) * sin(uv.x * 3.14159);
    vNoise = abs(nY) / (jitterMag + 0.001);

    // Camera billboarding ribbon expansion
    vec3 camDir = normalize(cameraPosition - basePos);
    vec3 beamDir = normalize(uCargoPos - uTugPos + vec3(0.0001));
    vec3 ribbonNormal = normalize(cross(beamDir, camDir));

    // Ribbon thickness scales with strain
    float halfWidth = mix(0.24, 0.09, uStrain) * (1.0 + vNoise * 0.45);
    vec3 displacedPos = basePos + ribbonNormal * (uv.y - 0.5) * 2.0 * halfWidth;

    gl_Position = projectionMatrix * viewMatrix * vec4(displacedPos, 1.0);
}
`;

const ELECTRIC_TETHER_FRAG = `
uniform float uTime;
uniform float uStrain;
uniform vec3 uBaseColor;      // Team color: #06b6d4 (cyan) or #f97316 (orange)
uniform vec3 uCoreColor;      // Core plasma: #ffffff
uniform vec3 uWarningColor;   // High-strain heat: #ff2a2a
uniform float uIsContested;   // 1.0 if tug-of-war active

varying vec2 vUv;
varying float vNoise;

void main() {
    float distFromCenter = abs(vUv.y - 0.5) * 2.0;

    // Core white-hot filament
    float core = smoothstep(0.35, 0.0, distFromCenter);

    // Outer volumetric aura glow
    float glow = pow(max(0.0, 1.0 - distFromCenter), 2.5);

    // Moving energy pulse waves traveling along the tether
    float pulse = sin(vUv.x * 30.0 - uTime * 18.0) * 0.5 + 0.5;

    // Color blending: Base team color -> Warning thermal red under strain
    vec3 activeColor = mix(uBaseColor, uWarningColor, pow(uStrain, 2.2));
    if (uIsContested > 0.5) {
        float strobe = step(0.5, sin(uTime * 45.0));
        activeColor = mix(vec3(1.0, 0.85, 0.2), vec3(1.0, 1.0, 1.0), strobe);
    }

    vec3 finalRgb = mix(activeColor, uCoreColor, core * 0.95) * (1.0 + pulse * 0.4);
    float alpha = glow * mix(0.85, 1.0, core);

    gl_FragColor = vec4(finalRgb * (1.2 + uStrain * 1.5), alpha);
}
`;

export class ArenaRenderer {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  private container: HTMLElement;

  // Scene object caches
  private playerMesh: THREE.Group;
  private aiMesh: THREE.Group;
  private cargoMeshes: Map<string, THREE.Group> = new Map();
  private aimReticle: THREE.Group;
  private centralDriftFan!: THREE.Group;
  private bayLightPlayer!: THREE.PointLight;
  private bayLightAI!: THREE.PointLight;
  private crusherPistonPlayer!: THREE.Group;
  private crusherPistonAI!: THREE.Group;
  private shredderRollers: { mesh: THREE.Mesh; speed: number }[] = [];

  // Instanced Particle System (Zero per-frame allocations)
  private particleInstancedMesh: THREE.InstancedMesh;
  private maxParticles = 120;
  private particleDummy = new THREE.Object3D();
  private particleColor = new THREE.Color();

  // Electric Arc Volumetric Tether Ribbons (Zero per-frame geometry recreation)
  private playerTetherRibbon: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private aiTetherRibbon: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  // Visual materials & colors
  private playerColor = 0x06b6d4; // Cyan
  private aiColor = 0xf97316; // Orange
  private scrapColor = 0x94a3b8;
  private goldColor = 0xf59e0b;
  private coreColor = 0x22d3ee;

  // Reusable procedural textures
  private floorTexture!: THREE.CanvasTexture;
  private floorBumpMap!: THREE.CanvasTexture;
  private hazardTexture!: THREE.CanvasTexture;

  // Dynamic kinematic state tracking for vehicle banking
  private lastPlayerHeading = 0;
  private lastAIHeading = Math.PI;

  constructor(container: HTMLElement) {
    this.container = container;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07090e);
    this.scene.fog = new THREE.FogExp2(0x07090e, 0.009);

    // 2. Camera setup (Dynamic sports isometric camera with boost FOV kick)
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

    // 6. Demolition Skiff Tugs
    this.playerMesh = this.createDemolitionTugMesh(this.playerColor, true);
    this.aiMesh = this.createDemolitionTugMesh(this.aiColor, false);
    this.scene.add(this.playerMesh);
    this.scene.add(this.aiMesh);

    // 7. Volumetric Electric Arc Tethers
    this.playerTetherRibbon = this.createElectricTetherMesh(0x22d3ee);
    this.aiTetherRibbon = this.createElectricTetherMesh(0xf97316);
    this.scene.add(this.playerTetherRibbon);
    this.scene.add(this.aiTetherRibbon);

    // 8. Aim Reticle
    this.aimReticle = this.createAimReticle();
    this.scene.add(this.aimReticle);

    // 9. Pre-allocated Instanced Particle Mesh (Pool of 120, ZERO per-frame allocations)
    const sparkGeo = new THREE.SphereGeometry(0.14, 6, 6);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleInstancedMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, this.maxParticles);
    this.particleInstancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInstancedMesh.count = 0;
    this.scene.add(this.particleInstancedMesh);

    // 10. Handle window resize
    window.addEventListener('resize', this.onResize);
  }

  private generateProceduralTextures() {
    // Generate industrial steel diamond tread plate texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#141a22';
    ctx.fillRect(0, 0, 512, 512);

    const panelSize = 64;
    for (let x = 0; x < 512; x += panelSize) {
      for (let y = 0; y < 512; y += panelSize) {
        ctx.strokeStyle = '#1d2633';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, panelSize - 2, panelSize - 2);

        ctx.fillStyle = '#2c3748';
        ctx.fillRect(x + 4, y + 4, 3, 3);
        ctx.fillRect(x + panelSize - 7, y + 4, 3, 3);
        ctx.fillRect(x + 4, y + panelSize - 7, 3, 3);
        ctx.fillRect(x + panelSize - 7, y + panelSize - 7, 3, 3);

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

    // Bump canvas for tactile surface depth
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

    // Procedural hazard chevron stripe texture for vehicle skirts and wall bumpers
    const hCanvas = document.createElement('canvas');
    hCanvas.width = 128;
    hCanvas.height = 32;
    const hCtx = hCanvas.getContext('2d')!;
    hCtx.fillStyle = '#0f172a';
    hCtx.fillRect(0, 0, 128, 32);
    hCtx.fillStyle = '#f59e0b';
    for (let i = -32; i < 128; i += 24) {
      hCtx.beginPath();
      hCtx.moveTo(i, 32);
      hCtx.lineTo(i + 16, 32);
      hCtx.lineTo(i + 32, 0);
      hCtx.lineTo(i + 16, 0);
      hCtx.fill();
    }
    this.hazardTexture = new THREE.CanvasTexture(hCanvas);
    this.hazardTexture.wrapS = THREE.RepeatWrapping;
    this.hazardTexture.wrapT = THREE.RepeatWrapping;
  }

  private setupLighting() {
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x1c1917, 0.9);
    this.scene.add(hemiLight);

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

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-25, 28, -25);
    this.scene.add(rimLight);

    const centerSpot = new THREE.SpotLight(0xffffff, 4.0, 45, Math.PI / 4, 0.45, 1.2);
    centerSpot.position.set(0, 26, 0);
    centerSpot.target.position.set(0, 0, 0);
    this.scene.add(centerSpot);
    this.scene.add(centerSpot.target);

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

    // Floating Scrapyard Base Chassis
    const chassisGeo = new THREE.BoxGeometry(arenaW + 3, 4.5, arenaL + 3);
    const chassisMat = new THREE.MeshStandardMaterial({
      color: 0x0f131a,
      roughness: 0.9,
      metalness: 0.6,
    });
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.y = -2.3;
    this.scene.add(chassis);

    // Textured Steel Plate Floor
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

    this.buildCourtMarkings(arenaW, arenaL);
    this.buildWalls(arenaW, arenaL);
    this.buildScoringBays();
    this.buildCentralZone();
    this.buildOilSlicks();
    this.buildDistantScenery();
  }

  private buildCourtMarkings(w: number, l: number) {
    const dividerGeo = new THREE.PlaneGeometry(0.35, l - 2);
    const dividerMat = new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.6 });
    const divider = new THREE.Mesh(dividerGeo, dividerMat);
    divider.rotation.x = -Math.PI / 2;
    divider.position.y = 0.025;
    this.scene.add(divider);

    const neutralBoxGeo = new THREE.PlaneGeometry(16, 14);
    const neutralBoxMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.35 });
    const neutralBox = new THREE.Mesh(neutralBoxGeo, neutralBoxMat);
    neutralBox.rotation.x = -Math.PI / 2;
    neutralBox.position.y = 0.02;
    this.scene.add(neutralBox);

    const arrowMatP = new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.4 });
    const arrowP = new THREE.Mesh(new THREE.RingGeometry(4, 4.4, 3, 1, 0, Math.PI), arrowMatP);
    arrowP.rotation.x = -Math.PI / 2;
    arrowP.rotation.z = Math.PI / 2;
    arrowP.position.set(-10, 0.025, 0);
    this.scene.add(arrowP);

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
      color: 0xf59e0b,
      roughness: 0.3,
      metalness: 0.3,
      emissive: 0x92400e,
      emissiveIntensity: 0.45,
    });

    const topWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallThickness * 2, wallHeight, wallThickness), wallMat);
    topWall.position.set(0, wallHeight / 2, halfL + wallThickness / 2);
    topWall.castShadow = true;
    topWall.receiveShadow = true;
    this.scene.add(topWall);

    const topBumper = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 0.45, 0.3), bumperMat);
    topBumper.position.set(0, 0.45, halfL - 0.05);
    this.scene.add(topBumper);

    const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(w + wallThickness * 2, wallHeight, wallThickness), wallMat);
    bottomWall.position.set(0, wallHeight / 2, -halfL - wallThickness / 2);
    bottomWall.castShadow = true;
    bottomWall.receiveShadow = true;
    this.scene.add(bottomWall);

    const bottomBumper = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 0.45, 0.3), bumperMat);
    bottomBumper.position.set(0, 0.45, -halfL + 0.05);
    this.scene.add(bottomBumper);

    const sideWallLen = (l - ARENA_TUNING.bayWidth) / 2;

    const westUpper = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    westUpper.position.set(-halfW - wallThickness / 2, wallHeight / 2, bayHalfZ + sideWallLen / 2);
    westUpper.castShadow = true;
    this.scene.add(westUpper);

    const westLower = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    westLower.position.set(-halfW - wallThickness / 2, wallHeight / 2, -bayHalfZ - sideWallLen / 2);
    westLower.castShadow = true;
    this.scene.add(westLower);

    const eastUpper = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    eastUpper.position.set(halfW + wallThickness / 2, wallHeight / 2, bayHalfZ + sideWallLen / 2);
    eastUpper.castShadow = true;
    this.scene.add(eastUpper);

    const eastLower = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, sideWallLen), wallMat);
    eastLower.position.set(halfW + wallThickness / 2, wallHeight / 2, -bayHalfZ - sideWallLen / 2);
    eastLower.castShadow = true;
    this.scene.add(eastLower);

    const cornerPositions = [
      [-halfW - 0.5, halfL + 0.5],
      [halfW + 0.5, halfL + 0.5],
      [-halfW - 0.5, -halfL - 0.5],
      [halfW + 0.5, -halfL - 0.5],
    ];

    cornerPositions.forEach(([cx, cz]) => {
      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(cx, 0, cz);

      const pylonGeo = new THREE.CylinderGeometry(0.5, 0.8, 6.5, 6);
      const pylon = new THREE.Mesh(pylonGeo, wallMat);
      pylon.position.y = 3.25;
      pylon.castShadow = true;
      pylonGroup.add(pylon);

      const headGeo = new THREE.BoxGeometry(1.4, 0.6, 0.8);
      const headMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
      const head = new THREE.Mesh(headGeo, headMat);
      head.position.set(0, 6.2, 0);
      head.lookAt(0, 0, 0);
      pylonGroup.add(head);

      const lensGeo = new THREE.PlaneGeometry(1.2, 0.45);
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xffedd5 });
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(0, 6.2, 0.41);
      pylonGroup.add(lens);

      this.scene.add(pylonGroup);
    });
  }

  // --- Dual-Roller Industrial Shredder Scoring Bays (Blueprint Section 5.3) ---
  private buildScoringBays() {
    const bayW = ARENA_TUNING.bayDepth;
    const bayH = ARENA_TUNING.bayWidth;
    const halfW = ARENA_TUNING.width / 2;

    const stanchionMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.85,
    });

    // Helper to build dual counter-rotating spiked shredder drums
    const buildShredderDrums = (parent: THREE.Group, isWest: boolean) => {
      const drumGeo = new THREE.CylinderGeometry(0.48, 0.48, bayH - 0.6, 16);
      const drumMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.9,
        roughness: 0.3,
      });

      // Front roller
      const drumFront = new THREE.Mesh(drumGeo, drumMat);
      drumFront.rotation.x = Math.PI / 2;
      drumFront.position.set(isWest ? 1.2 : -1.2, 0.55, 0);
      parent.add(drumFront);
      this.shredderRollers.push({ mesh: drumFront, speed: isWest ? 12 : -12 });

      // Rear roller
      const drumRear = new THREE.Mesh(drumGeo, drumMat);
      drumRear.rotation.x = Math.PI / 2;
      drumRear.position.set(isWest ? -0.8 : 0.8, 0.55, 0);
      parent.add(drumRear);
      this.shredderRollers.push({ mesh: drumRear, speed: isWest ? -12 : 12 });

      // Add interlocking spiked teeth onto drums
      const spikeGeo = new THREE.ConeGeometry(0.12, 0.28, 4);
      const spikeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.95 });
      for (let i = -bayH / 2 + 1; i <= bayH / 2 - 1; i += 0.8) {
        const spike1 = new THREE.Mesh(spikeGeo, spikeMat);
        spike1.position.set(0, i, 0.48);
        spike1.rotation.x = Math.PI / 2;
        drumFront.add(spike1);

        const spike2 = new THREE.Mesh(spikeGeo, spikeMat);
        spike2.position.set(0, i, 0.48);
        spike2.rotation.x = Math.PI / 2;
        drumRear.add(spike2);
      }
    };

    // --- PLAYER CRUSHER BAY (WEST - CYAN) ---
    const playerBay = new THREE.Group();
    playerBay.position.set(-halfW - bayW / 2 + 0.8, 0, 0);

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

    const pGateLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, bayH), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    pGateLine.position.set(bayW / 2, 0.06, 0);
    playerBay.add(pGateLine);

    const pStan1 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.4, 0.8), stanchionMat);
    pStan1.position.set(0, 1.7, bayH / 2 + 0.4);
    pStan1.castShadow = true;
    playerBay.add(pStan1);

    const pStan2 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.4, 0.8), stanchionMat);
    pStan2.position.set(0, 1.7, -bayH / 2 - 0.4);
    pStan2.castShadow = true;
    playerBay.add(pStan2);

    const archP = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, bayH + 1.6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    archP.position.set(bayW / 2 - 0.2, 3.4, 0);
    playerBay.add(archP);

    // Twin steam pressure relief pipes
    const steamPipeMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.85 });
    const pPipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 12), steamPipeMat);
    pPipe1.position.set(-1.2, 3.8, bayH / 2 - 0.8);
    playerBay.add(pPipe1);

    const pPipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 12), steamPipeMat);
    pPipe2.position.set(-1.2, 3.8, -bayH / 2 + 0.8);
    playerBay.add(pPipe2);

    // Spiked shredder drums
    buildShredderDrums(playerBay, true);

    // Hydraulic compression ram plate overhead
    this.crusherPistonPlayer = new THREE.Group();
    const ramPlate = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.4, bayH - 1.2),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.25 })
    );
    ramPlate.position.set(0, 2.6, 0);
    this.crusherPistonPlayer.add(ramPlate);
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

    const aiGateLine = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, bayH), new THREE.MeshBasicMaterial({ color: 0xfb923c }));
    aiGateLine.position.set(-bayW / 2, 0.06, 0);
    aiBay.add(aiGateLine);

    const aiStan1 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.4, 0.8), stanchionMat);
    aiStan1.position.set(0, 1.7, bayH / 2 + 0.4);
    aiStan1.castShadow = true;
    aiBay.add(aiStan1);

    const aiStan2 = new THREE.Mesh(new THREE.BoxGeometry(bayW, 3.4, 0.8), stanchionMat);
    aiStan2.position.set(0, 1.7, -bayH / 2 - 0.4);
    aiStan2.castShadow = true;
    aiBay.add(aiStan2);

    const archAI = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, bayH + 1.6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    archAI.position.set(-bayW / 2 + 0.2, 3.4, 0);
    aiBay.add(archAI);

    const aiPipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 12), steamPipeMat);
    aiPipe1.position.set(1.2, 3.8, bayH / 2 - 0.8);
    aiBay.add(aiPipe1);

    const aiPipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 12), steamPipeMat);
    aiPipe2.position.set(1.2, 3.8, -bayH / 2 + 0.8);
    aiBay.add(aiPipe2);

    buildShredderDrums(aiBay, false);

    this.crusherPistonAI = new THREE.Group();
    const aiRamPlate = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.4, bayH - 1.2),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.9, roughness: 0.25 })
    );
    aiRamPlate.position.set(0, 2.6, 0);
    this.crusherPistonAI.add(aiRamPlate);
    aiBay.add(this.crusherPistonAI);
    this.scene.add(aiBay);
  }

  private buildCentralZone() {
    const centerRadius = ARENA_TUNING.centralSpawnRadius;

    const ringGeo = new THREE.RingGeometry(centerRadius - 0.2, centerRadius, 64);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.035;
    this.scene.add(ring);

    const pitGeo = new THREE.CircleGeometry(centerRadius - 0.25, 32);
    const pitMat = new THREE.MeshStandardMaterial({ color: 0x090d13, roughness: 0.9, metalness: 0.4 });
    const pit = new THREE.Mesh(pitGeo, pitMat);
    pit.rotation.x = -Math.PI / 2;
    pit.position.y = 0.025;
    this.scene.add(pit);

    this.centralDriftFan = new THREE.Group();
    const bladeGeo = new THREE.BoxGeometry(centerRadius * 1.75, 0.08, 0.85);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.8,
    });
    const blade1 = new THREE.Mesh(bladeGeo, bladeMat);
    blade1.position.y = 0.03;
    this.centralDriftFan.add(blade1);

    const blade2 = new THREE.Mesh(bladeGeo, bladeMat);
    blade2.position.y = 0.03;
    blade2.rotation.y = Math.PI / 2;
    this.centralDriftFan.add(blade2);

    this.scene.add(this.centralDriftFan);
  }

  // Thin-film iridescent oil slick hazard zones in neutral flanks
  private buildOilSlicks() {
    const slickGeo = new THREE.CircleGeometry(3.2, 32);
    const slickCanvas = document.createElement('canvas');
    slickCanvas.width = 128;
    slickCanvas.height = 128;
    const sCtx = slickCanvas.getContext('2d')!;

    const grad = sCtx.createRadialGradient(64, 64, 5, 64, 64, 60);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    grad.addColorStop(0.35, 'rgba(234, 179, 8, 0.45)');
    grad.addColorStop(0.7, 'rgba(236, 72, 153, 0.35)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);

    const slickTex = new THREE.CanvasTexture(slickCanvas);
    const slickMat = new THREE.MeshBasicMaterial({
      map: slickTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });

    const slick1 = new THREE.Mesh(slickGeo, slickMat);
    slick1.rotation.x = -Math.PI / 2;
    slick1.position.set(-6, 0.022, 7.5);
    this.scene.add(slick1);

    const slick2 = new THREE.Mesh(slickGeo, slickMat);
    slick2.rotation.x = -Math.PI / 2;
    slick2.position.set(6, 0.022, -7.5);
    this.scene.add(slick2);
  }

  private buildDistantScenery() {
    const sceneryGroup = new THREE.Group();
    const silhouetteMat = new THREE.MeshBasicMaterial({ color: 0x090d14 });

    const crane1 = new THREE.Mesh(new THREE.BoxGeometry(6, 28, 2), silhouetteMat);
    crane1.position.set(-38, 12, -35);
    sceneryGroup.add(crane1);

    const boom1 = new THREE.Mesh(new THREE.BoxGeometry(32, 2, 2), silhouetteMat);
    boom1.position.set(-28, 25, -35);
    sceneryGroup.add(boom1);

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

  // --- Demolition Skiff Tug Model Factory (Blueprint Section 5.1) ---
  private createDemolitionTugMesh(teamColor: number, isPlayer: boolean): THREE.Group {
    const tugGroup = new THREE.Group();

    // 1. Heavy Armor Skids (Steel Base Pontoons)
    const skidMat = new THREE.MeshStandardMaterial({
      color: 0x181e29,
      metalness: 0.85,
      roughness: 0.35,
    });
    const leftSkid = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.45), skidMat);
    leftSkid.position.set(0, 0.22, 0.65);
    leftSkid.castShadow = true;
    tugGroup.add(leftSkid);

    const rightSkid = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.45), skidMat);
    rightSkid.position.set(0, 0.22, -0.65);
    rightSkid.castShadow = true;
    tugGroup.add(rightSkid);

    // 2. Central Engine Hood & Team Painted Cowling
    const cowlMat = new THREE.MeshStandardMaterial({
      color: teamColor,
      metalness: 0.65,
      roughness: 0.28,
    });
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 1.0), cowlMat);
    cowl.position.set(-0.1, 0.52, 0);
    cowl.castShadow = true;
    tugGroup.add(cowl);

    // Hazard chevrons along flanks
    const flankStripeMat = new THREE.MeshBasicMaterial({ map: this.hazardTexture });
    const flankStripeL = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.18), flankStripeMat);
    flankStripeL.position.set(-0.1, 0.52, 0.51);
    tugGroup.add(flankStripeL);

    const flankStripeR = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.18), flankStripeMat);
    flankStripeR.rotation.y = Math.PI;
    flankStripeR.position.set(-0.1, 0.52, -0.51);
    tugGroup.add(flankStripeR);

    // 3. Welded Tubular Roll Cage (CatmullRomCurve3 + TubeGeometry)
    const cageMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.2 });
    const cageCurve1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.8, 0.45, 0.5),
      new THREE.Vector3(-0.6, 1.25, 0.45),
      new THREE.Vector3(0.3, 1.25, 0.45),
      new THREE.Vector3(0.7, 0.45, 0.5),
    ]);
    const cageBar1 = new THREE.Mesh(new THREE.TubeGeometry(cageCurve1, 16, 0.045, 8, false), cageMat);
    cageBar1.castShadow = true;
    tugGroup.add(cageBar1);

    const cageCurve2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.8, 0.45, -0.5),
      new THREE.Vector3(-0.6, 1.25, -0.45),
      new THREE.Vector3(0.3, 1.25, -0.45),
      new THREE.Vector3(0.7, 0.45, -0.5),
    ]);
    const cageBar2 = new THREE.Mesh(new THREE.TubeGeometry(cageCurve2, 16, 0.045, 8, false), cageMat);
    cageBar2.castShadow = true;
    tugGroup.add(cageBar2);

    const crossStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9), cageMat);
    crossStrut.rotation.x = Math.PI / 2;
    crossStrut.position.set(-0.15, 1.25, 0);
    tugGroup.add(crossStrut);

    // 4. Cockpit Cabin
    const cabinGeo = new THREE.BoxGeometry(0.85, 0.45, 0.75);
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x030712, metalness: 0.9, roughness: 0.15 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(-0.15, 0.82, 0);
    tugGroup.add(cabin);

    const visorGeo = new THREE.BoxGeometry(0.12, 0.25, 0.65);
    const visorMat = new THREE.MeshBasicMaterial({ color: isPlayer ? 0x67e8f9 : 0xfdba74 });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0.28, 0.85, 0);
    tugGroup.add(visor);

    // 5. Front Revolving Magnetic Stator Armature
    const rotorGroup = new THREE.Group();
    rotorGroup.name = 'magneticRotor';
    rotorGroup.position.set(1.15, 0.52, 0);

    const statorCoil = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.08, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.95, roughness: 0.2 })
    );
    statorCoil.rotation.y = Math.PI / 2;
    rotorGroup.add(statorCoil);

    const coreEmitter = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), new THREE.MeshBasicMaterial({ color: teamColor }));
    coreEmitter.name = 'emitterCore';
    rotorGroup.add(coreEmitter);
    tugGroup.add(rotorGroup);

    // Twin hydraulic grapple claws
    const clawMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9 });
    const clawL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.2, 0.15), clawMat);
    clawL.position.set(1.25, 0.52, 0.42);
    clawL.rotation.y = -0.25;
    tugGroup.add(clawL);

    const clawR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.2, 0.15), clawMat);
    clawR.position.set(1.25, 0.52, -0.42);
    clawR.rotation.y = 0.25;
    tugGroup.add(clawR);

    // 6. Twin Angled Diesel Exhaust Stacks
    const stackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.4 });
    const stackL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 12), stackMat);
    stackL.rotation.z = -0.3;
    stackL.position.set(-0.95, 1.0, 0.4);
    tugGroup.add(stackL);

    const stackR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 12), stackMat);
    stackR.rotation.z = -0.3;
    stackR.position.set(-0.95, 1.0, -0.4);
    tugGroup.add(stackR);

    // 7. Rear Dual Boost Jet Exhaust Nozzles & Shock Diamond Flame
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

    const flameGeo = new THREE.ConeGeometry(0.25, 1.2, 16);
    const flameMat = new THREE.MeshBasicMaterial({ color: isPlayer ? 0x38bdf8 : 0xf97316 });
    const flameMesh = new THREE.Mesh(flameGeo, flameMat);
    flameMesh.rotation.z = -Math.PI / 2;
    flameMesh.position.set(-1.8, 0.48, 0);
    flameMesh.name = 'exhaustFlame';
    flameMesh.visible = false;
    tugGroup.add(flameMesh);

    // 8. Stagger Arc Ring
    const staggerRingGeo = new THREE.TorusGeometry(1.0, 0.06, 8, 24);
    const staggerRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const staggerRing = new THREE.Mesh(staggerRingGeo, staggerRingMat);
    staggerRing.rotation.x = Math.PI / 2;
    staggerRing.position.y = 1.35;
    staggerRing.name = 'staggerRing';
    staggerRing.visible = false;
    tugGroup.add(staggerRing);

    // 9. Ground Shadow Disc
    const shadowGeo = new THREE.CircleGeometry(1.35, 24);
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

  // --- 4 Distinct Scrap Archetypes (Blueprint Section 5.2) ---
  private createCargoMesh(cargo: CargoRuntime): THREE.Group {
    const group = new THREE.Group();
    const stats = CARGO_TUNING[cargo.type];

    if (cargo.type === 'lightScrap') {
      // Compacted Demolition Chassis: squashed asymmetric car body with bent roof & dangling axles
      const chassisMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.75,
        metalness: 0.55,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.65), chassisMat);
      body.position.y = 0.22;
      body.castShadow = true;
      group.add(body);

      // Crumpled roof plate
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.55), chassisMat);
      roof.position.set(-0.08, 0.42, 0.04);
      roof.rotation.z = 0.12;
      roof.rotation.x = -0.08;
      group.add(roof);

      // Dangling axle hubs
      const axleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9 });
      const axleFront = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), axleMat);
      axleFront.rotation.x = Math.PI / 2;
      axleFront.position.set(0.38, 0.18, 0);
      group.add(axleFront);

      const axleRear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), axleMat);
      axleRear.rotation.x = Math.PI / 2;
      axleRear.position.set(-0.38, 0.18, 0);
      group.add(axleRear);
    } else if (cargo.type === 'goldCell') {
      // Golden High-Capacity Battery Capsule: ribbed gold casing, amber LED ribs, hazard stencil
      const bodyMat = new THREE.MeshStandardMaterial({
        color: this.goldColor,
        roughness: 0.18,
        metalness: 0.92,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(stats.radius * 0.92, stats.radius * 0.92, 1.0, 20), bodyMat);
      body.position.y = 0.5;
      body.castShadow = true;
      group.add(body);

      // Glowing amber cathode ribs
      const ringGeo = new THREE.TorusGeometry(stats.radius * 0.95, 0.05, 8, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const ring1 = new THREE.Mesh(ringGeo, ringMat);
      ring1.rotation.x = Math.PI / 2;
      ring1.position.y = 0.32;
      group.add(ring1);

      const ring2 = new THREE.Mesh(ringGeo, ringMat);
      ring2.rotation.x = Math.PI / 2;
      ring2.position.y = 0.68;
      group.add(ring2);
    } else {
      // Heavy Core: Hexagonal Fission Containment Flask with counter-rotating titanium containment rings
      const hexMat = new THREE.MeshStandardMaterial({
        color: 0x090d14,
        roughness: 0.35,
        metalness: 0.85,
      });
      const hexBody = new THREE.Mesh(new THREE.CylinderGeometry(stats.radius * 0.85, stats.radius * 1.05, 1.15, 8), hexMat);
      hexBody.position.y = 0.58;
      hexBody.castShadow = true;
      group.add(hexBody);

      // Blistering High-Luminance Cyan Core
      const core = new THREE.Mesh(new THREE.SphereGeometry(stats.radius * 0.65, 16, 16), new THREE.MeshBasicMaterial({ color: this.coreColor }));
      core.position.y = 0.58;
      group.add(core);

      // External Titanium Containment Ring 1 (Rotates clockwise)
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.95 });
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(stats.radius * 1.05, 0.07, 8, 24), ringMat);
      ring1.name = 'ring1';
      ring1.rotation.x = Math.PI / 3;
      ring1.position.y = 0.58;
      group.add(ring1);

      // External Titanium Containment Ring 2 (Rotates counter-clockwise)
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(stats.radius * 1.15, 0.07, 8, 24), ringMat);
      ring2.name = 'ring2';
      ring2.rotation.x = -Math.PI / 3;
      ring2.position.y = 0.58;
      group.add(ring2);
    }

    // Floating 3D Value Beacon Pip
    const pipGeo = new THREE.OctahedronGeometry(0.2, 0);
    const pipMat = new THREE.MeshBasicMaterial({ color: stats.glowColor });
    const pip = new THREE.Mesh(pipGeo, pipMat);
    pip.position.set(0, 1.55, 0);
    pip.name = 'pip';
    group.add(pip);

    // Ground Shadow Disc
    const shadowGeo = new THREE.CircleGeometry(stats.radius * 1.35, 18);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x040609, transparent: true, opacity: 0.5 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    group.add(shadow);

    return group;
  }

  // --- Volumetric Electric Arc Tether Mesh Factory (Blueprint Section 4.1) ---
  private createElectricTetherMesh(teamColor: number): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
    const segments = 24;
    const vertices: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      // Top vertex (v = 1.0)
      vertices.push(0, 0, 0);
      uvs.push(u, 1.0);
      // Bottom vertex (v = 0.0)
      vertices.push(0, 0, 0);
      uvs.push(u, 0.0);

      if (i < segments) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      vertexShader: ELECTRIC_TETHER_VERT,
      fragmentShader: ELECTRIC_TETHER_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uStrain: { value: 0 },
        uSagAmount: { value: 0.75 },
        uTugPos: { value: new THREE.Vector3() },
        uCargoPos: { value: new THREE.Vector3() },
        uBaseColor: { value: new THREE.Color(teamColor) },
        uCoreColor: { value: new THREE.Color(0xffffff) },
        uWarningColor: { value: new THREE.Color(0xff2a2a) },
        uIsContested: { value: 0 },
      },
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    mesh.frustumCulled = false;
    return mesh;
  }

  private createAimReticle(): THREE.Group {
    const group = new THREE.Group();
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
    const timeSec = performance.now() * 0.001;

    // 1. Dynamic sports camera tracking with trauma shake & boost FOV expansion
    const traumaShake = sim.cameraShakeVec;
    const focusX = sim.player.position.x * 0.5 + sim.ai.position.x * 0.25;
    const focusZ = sim.player.position.z * 0.5 + sim.ai.position.z * 0.25;

    this.camera.position.x = focusX + traumaShake.x;
    this.camera.position.y = 38 + traumaShake.y;
    this.camera.position.z = focusZ + 28 + traumaShake.z;
    this.camera.lookAt(focusX * 0.65, 0, focusZ * 0.65);

    // Boost FOV kick: expand from 48° to 55°
    const targetFov = sim.player.boostActiveTime > 0 ? 55 : 48;
    this.camera.fov += (targetFov - this.camera.fov) * 0.12;
    this.camera.updateProjectionMatrix();

    // 2. Rotate central hazard turbofan
    if (this.centralDriftFan) {
      this.centralDriftFan.rotation.y += 0.025;
    }

    // 3. Animate dual counter-rotating industrial shredder drums (12 rad/s) & compression pistons
    for (const roller of this.shredderRollers) {
      roller.mesh.rotation.y += roller.speed * 0.016;
    }

    if (this.crusherPistonPlayer) {
      this.crusherPistonPlayer.position.y = Math.sin(now * 0.006) * 0.5;
    }
    if (this.crusherPistonAI) {
      this.crusherPistonAI.position.y = Math.sin(now * 0.006 + Math.PI) * 0.5;
    }

    // 4. Update Tug Meshes with kinematic banking
    this.updateTugMesh(this.playerMesh, sim.player, this.lastPlayerHeading, timeSec);
    this.updateTugMesh(this.aiMesh, sim.ai, this.lastAIHeading, timeSec);
    this.lastPlayerHeading = sim.player.heading;
    this.lastAIHeading = sim.ai.heading;

    // 5. Update Cargo Meshes & rotating rings
    this.updateCargoMeshes(sim.cargos);

    // 6. Update Volumetric Electric Arc Tethers
    this.updateTetherVisual(this.playerTetherRibbon, sim.player, sim, timeSec);
    this.updateTetherVisual(this.aiTetherRibbon, sim.ai, sim, timeSec);

    // 7. Update Aim Reticle for Player
    const candidate = sim.findTetherCandidate(sim.player);
    if (candidate && !sim.player.tetherTargetId) {
      this.aimReticle.position.set(candidate.position.x, 0.06, candidate.position.z);
      this.aimReticle.visible = true;
      this.aimReticle.rotation.y += 0.05;
    } else {
      this.aimReticle.visible = false;
    }

    // 8. Update Particles via pre-allocated InstancedMesh (Zero WebGL allocations)
    this.renderParticles(sim.particles);

    // WebGL Render Pass
    this.renderer.render(this.scene, this.camera);
  }

  // Kinematic Banking & Procedural Vehicle Motion
  private updateTugMesh(mesh: THREE.Group, tug: TugRuntime, lastHeading: number, timeSec: number) {
    mesh.position.set(tug.position.x, 0, tug.position.z);
    mesh.rotation.y = tug.heading;

    // 1. Hull banking roll into turns
    let turnRate = tug.heading - lastHeading;
    while (turnRate < -Math.PI) turnRate += Math.PI * 2;
    while (turnRate > Math.PI) turnRate -= Math.PI * 2;
    const targetRoll = -Math.max(-0.25, Math.min(0.25, turnRate * 6.5));
    mesh.rotation.z += (targetRoll - mesh.rotation.z) * 0.2;

    // 2. Pitch dipping on forward/reverse acceleration
    const speed = Math.hypot(tug.velocity.x, tug.velocity.z);
    const targetPitch = tug.boostActiveTime > 0 ? -0.08 : (speed > 2.0 ? -0.03 : 0);
    mesh.rotation.x += (targetPitch - mesh.rotation.x) * 0.15;

    // 3. Gentle hovercraft suspension bobbing
    const bob = Math.sin(timeSec * 4.2 + (tug.isPlayer ? 0 : 2.5)) * 0.035;
    mesh.position.y = bob;

    // 4. Spin magnetic rotor armature
    const rotor = mesh.getObjectByName('magneticRotor');
    if (rotor) {
      const rotorSpeed = tug.tetherTargetId ? 0.35 : 0.08;
      rotor.rotation.z += rotorSpeed;
    }

    // 5. Exhaust flame scale & animation
    const flame = mesh.getObjectByName('exhaustFlame');
    if (flame) {
      if (tug.boostActiveTime > 0) {
        flame.visible = true;
        flame.scale.set(1.6, 2.0 + Math.random() * 0.6, 1.6);
      } else if (speed > 1.2) {
        flame.visible = true;
        flame.scale.set(0.9, 0.9 + Math.random() * 0.4, 0.9);
      } else {
        flame.visible = false;
      }
    }

    // 6. Stagger indicator ring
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

      // Animate rotating containment rings for Heavy Core
      const ring1 = mesh.getObjectByName('ring1');
      if (ring1) ring1.rotation.y += 0.05;

      const ring2 = mesh.getObjectByName('ring2');
      if (ring2) ring2.rotation.y -= 0.05;

      // Floating value pip
      const pip = mesh.getObjectByName('pip');
      if (pip) {
        pip.position.y = 1.55 + Math.sin(Date.now() * 0.005 + cargo.position.x) * 0.14;
        pip.rotation.y += 0.04;
      }
    }

    // Despawned cargo GPU resource disposal (Fixes BUG-SCRAP-05)
    for (const [id, mesh] of this.cargoMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.disposeGroup(mesh);
        this.cargoMeshes.delete(id);
      }
    }
  }

  // Update Volumetric Electric Arc Tether Ribbon (Zero per-frame geometry recreation)
  private updateTetherVisual(
    ribbon: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>,
    tug: TugRuntime,
    sim: GameSimulation,
    timeSec: number
  ) {
    if (!tug.tetherTargetId) {
      ribbon.visible = false;
      return;
    }

    const cargo = sim.cargos.find((c) => c.id === tug.tetherTargetId);
    if (!cargo || !cargo.active) {
      ribbon.visible = false;
      return;
    }

    ribbon.visible = true;

    // Tug front emitter point
    const emitterX = tug.position.x + Math.cos(tug.heading) * 1.25;
    const emitterZ = tug.position.z - Math.sin(tug.heading) * 1.25;
    const emitterY = 0.52;

    const cargoX = cargo.position.x;
    const cargoZ = cargo.position.z;
    const cargoY = 0.5;

    const strain = sim.getPlayerTetherStrain();
    const isContested = cargo.tetheredByPlayer && cargo.tetheredByAI;

    const mat = ribbon.material;
    mat.uniforms.uTime.value = timeSec;
    mat.uniforms.uStrain.value = strain;
    mat.uniforms.uTugPos.value.set(emitterX, emitterY, emitterZ);
    mat.uniforms.uCargoPos.value.set(cargoX, cargoY, cargoZ);
    mat.uniforms.uIsContested.value = isContested ? 1.0 : 0.0;
  }

  // Pooled Instanced Particle Rendering (Fixes BUG-SCRAP-01 WebGL allocation churn)
  private renderParticles(particles: ParticleEffect[]) {
    const count = Math.min(particles.length, this.maxParticles);
    this.particleInstancedMesh.count = count;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const scale = Math.max(0.001, p.size * (p.life / p.maxLife));
      this.particleDummy.position.set(p.position.x, Math.max(0.05, p.position.y), p.position.z);
      this.particleDummy.scale.set(scale, scale, scale);
      this.particleDummy.updateMatrix();
      this.particleInstancedMesh.setMatrixAt(i, this.particleDummy.matrix);

      this.particleColor.set(p.color);
      this.particleInstancedMesh.setColorAt(i, this.particleColor);
    }

    this.particleInstancedMesh.instanceMatrix.needsUpdate = true;
    if (this.particleInstancedMesh.instanceColor) {
      this.particleInstancedMesh.instanceColor.needsUpdate = true;
    }
  }

  // Recursive GPU memory disposal helper
  private disposeGroup(obj: THREE.Object3D) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mat) => mat.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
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

    // Clean up all meshes, geometries, and materials in scene
    this.disposeGroup(this.scene);

    this.floorTexture.dispose();
    this.floorBumpMap.dispose();
    this.hazardTexture.dispose();
    this.renderer.dispose();
  }
}
