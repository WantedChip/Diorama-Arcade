import * as THREE from 'three';
import { ARENA_TUNING } from '../config/tuning';
import { CollisionEvent } from '../simulation/CollisionSystem';
import { Mech } from '../simulation/Mech';
import { TileGrid } from '../simulation/TileGrid';

export interface VisualParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;
  bounce?: boolean;
}

export class ThreeScene {
  public container: HTMLElement;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;

  // Hex tiles instanced mesh
  private tileMesh: THREE.InstancedMesh | null = null;
  private tileCount = 0;
  private tileIndexMap: Map<string, number> = new Map();
  private dummy = new THREE.Object3D();
  private colorDummy = new THREE.Color();
  private tileShaderUniforms: { uTime: { value: number }; uGroutColor: { value: THREE.Color } } | null = null;

  // Mech visual meshes & components (14-part Cyber-Brawler hierarchy)
  private mechGroups: Map<string, THREE.Group> = new Map();
  private shieldMeshes: Map<string, THREE.Mesh> = new Map();
  private mechEyeMeshes: Map<string, THREE.Mesh> = new Map();
  private mechThrusterFlames: Map<string, THREE.Group> = new Map();
  private mechWedges: Map<string, THREE.Mesh> = new Map();
  private detonatedMechIds: Set<string> = new Set();

  // Effects & Juice
  private shockwaveRings: { mesh: THREE.Mesh; life: number; maxRadius: number }[] = [];
  private particles: VisualParticle[] = [];

  // Hit-Stop Micro-Pause
  public hitStopTimer = 0;
  private hitStopImpactNormal = new THREE.Vector3(1, 0, 0);

  // Directional Camera Impulse (Spring-Damper)
  public cameraShakeIntensity = 0;
  public shakeDecay = 7.0;
  private cameraLookTarget = new THREE.Vector3(0, 0, 0);
  private cameraRecoilOffset = new THREE.Vector3(0, 0, 0);
  private cameraRecoilVelocity = new THREE.Vector3(0, 0, 0);

  // Scene lights & environment tracking for full GPU disposal
  private keyLight: THREE.DirectionalLight | null = null;
  private starPoints: THREE.Points | null = null;

  // Time tracking
  private time = 0;

  constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#08090c');
    // Clear depth fog to highlight the floating vitrine platform
    this.scene.fog = new THREE.Fog('#08090c', 45, 140);

    this.camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 24, 20);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    container.appendChild(this.renderer.domElement);

    this.setupLighting();
    this.setupAbyssFloor();
    this.onResize = this.onResize.bind(this);
    window.addEventListener('resize', this.onResize);
  }

  private setupLighting() {
    // Hemispherical skylight with warm industrial underglow
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x1e293b, 1.8);
    this.scene.add(hemiLight);

    // Main directional sunlight with sharp shadows
    this.keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    this.keyLight.position.set(16, 32, 18);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 80;
    const d = 22;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);

    // Overhead center cyan spotlight: ensures the late-game core ring remains brilliant
    const centerSpot = new THREE.PointLight(0x38bdf8, 3.5, 50, 1.2);
    centerSpot.position.set(0, 16, 0);
    this.scene.add(centerSpot);

    // Secondary fill light
    const fillLight = new THREE.DirectionalLight(0x06b6d4, 1.2);
    fillLight.position.set(-20, 18, -22);
    this.scene.add(fillLight);

    // Deep abyss core reactor under-glow
    const abyssLight = new THREE.PointLight(0x6366f1, 2.8, 60);
    abyssLight.position.set(0, -10, 0);
    this.scene.add(abyssLight);
  }

  private setupAbyssFloor() {
    // Deep abyss floating dust and energy motes
    const starGeo = new THREE.BufferGeometry();
    const starCount = 380;
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 85;
      positions[i * 3 + 1] = -12 - Math.random() * 28;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 85;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.32,
      transparent: true,
      opacity: 0.65,
    });
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starPoints);
  }

  // Recursive GPU memory disposal helper (HIGH-01)
  private disposeHierarchy(obj: THREE.Object3D) {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh || (child as THREE.Points).isPoints) {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
  }

  public initTiles(grid: TileGrid) {
    if (this.tileMesh) {
      this.scene.remove(this.tileMesh);
      this.tileMesh.geometry.dispose();
      if (Array.isArray(this.tileMesh.material)) {
        this.tileMesh.material.forEach((m) => m.dispose());
      } else {
        this.tileMesh.material.dispose();
      }
      this.tileMesh = null;
    }

    this.tileCount = grid.tiles.size;
    this.tileIndexMap.clear();

    // Pointy-top hex cylinder geometry
    const hexRadius = ARENA_TUNING.hexSize * 0.95;
    const hexHeight = 0.45;
    const geom = new THREE.CylinderGeometry(hexRadius, hexRadius * 0.93, hexHeight, 6);
    geom.rotateY(Math.PI / 6);

    // Custom shader material with HexGrout neon energy seams
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.35,
      metalness: 0.4,
      flatShading: true,
    });

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.uniforms.uGroutColor = { value: new THREE.Color(0x06b6d4) };
      this.tileShaderUniforms = shader.uniforms as { uTime: { value: number }; uGroutColor: { value: THREE.Color } };

      shader.vertexShader = `
        varying vec3 vWorldPosition;
        varying vec3 vLocalPosition;
        ${shader.vertexShader}
      `;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vLocalPosition = position;
        vec4 worldPos = modelMatrix * (instanceMatrix * vec4(position, 1.0));
        vWorldPosition = worldPos.xyz;
        `
      );

      shader.fragmentShader = `
        uniform float uTime;
        uniform vec3 uGroutColor;
        varying vec3 vWorldPosition;
        varying vec3 vLocalPosition;

        float hexEdgeDistance(vec2 p, float r) {
          const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
          p = abs(p);
          p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
          p -= vec2(clamp(p.x, -k.z * r, k.z * r), r);
          return length(p) * sign(p.y);
        }
        ${shader.fragmentShader}
      `;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        #include <dithering_fragment>
        float dEdge = hexEdgeDistance(vLocalPosition.xz, 0.95);
        float edgeWidth = 0.07;
        float edgeGlow = smoothstep(-edgeWidth, 0.0, dEdge);
        float distFromOrigin = length(vWorldPosition.xz);
        float wave = sin(distFromOrigin * 0.45 - uTime * 3.5) * 0.5 + 0.5;
        vec3 finalEmissive = uGroutColor * edgeGlow * (0.6 + 0.5 * wave);
        gl_FragColor.rgb += finalEmissive;
        `
      );
    };

    this.tileMesh = new THREE.InstancedMesh(geom, mat, this.tileCount);
    this.tileMesh.castShadow = true;
    this.tileMesh.receiveShadow = true;

    let index = 0;
    for (const tile of grid.tiles.values()) {
      this.tileIndexMap.set(tile.id, index);
      this.dummy.position.set(tile.worldPosition.x, tile.worldPosition.y, tile.worldPosition.z);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.updateMatrix();
      this.tileMesh.setMatrixAt(index, this.dummy.matrix);

      this.colorDummy.setHex(0x1e293b);
      this.tileMesh.setColorAt(index, this.colorDummy);
      index++;
    }

    this.tileMesh.instanceMatrix.needsUpdate = true;
    if (this.tileMesh.instanceColor) this.tileMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.tileMesh);
  }

  public updateTiles(grid: TileGrid) {
    if (!this.tileMesh) return;

    let matrixNeedsUpdate = false;
    let colorNeedsUpdate = false;

    for (const tile of grid.tiles.values()) {
      const idx = this.tileIndexMap.get(tile.id);
      if (idx === undefined) continue;

      if (tile.state === 'gone') {
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.tileMesh.setMatrixAt(idx, this.dummy.matrix);
        matrixNeedsUpdate = true;
        continue;
      }

      if (tile.state === 'falling') {
        this.dummy.position.set(tile.worldPosition.x, tile.worldPosition.y, tile.worldPosition.z);
        this.dummy.rotation.set(
          tile.rotationOffset.x * tile.stateTime * 3,
          tile.rotationOffset.y * tile.stateTime * 3,
          tile.rotationOffset.z * tile.stateTime * 3
        );
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.tileMesh.setMatrixAt(idx, this.dummy.matrix);
        matrixNeedsUpdate = true;

        this.colorDummy.setHex(0xe11d48);
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;
        continue;
      }

      if (tile.state === 'cracked') {
        const remainingFraction = Math.max(0, 1 - tile.stateTime / tile.fallDelay);
        const pulseRate = 6 + (1 - remainingFraction) * 14;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * pulseRate);

        this.colorDummy.setRGB(1.0, 0.2 + pulse * 0.45, 0.05);
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;

        const jitter = 0.025 * (1 - remainingFraction);
        this.dummy.position.set(
          tile.worldPosition.x + (Math.random() - 0.5) * jitter,
          tile.worldPosition.y,
          tile.worldPosition.z + (Math.random() - 0.5) * jitter
        );
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.tileMesh.setMatrixAt(idx, this.dummy.matrix);
        matrixNeedsUpdate = true;
        continue;
      }

      // Intact tile
      if (tile.isCollapseWarning) {
        // Incandescent thermal magma breakdown shader pulse
        const warnPulse = 0.5 + 0.5 * Math.sin(this.time * 24);
        this.colorDummy.setRGB(1.0, 0.25 + 0.65 * warnPulse, 0.05);
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;

        // Pre-fall seismic dip jitter
        const sag = -0.05 * (1.0 - grid.collapseWarningTimer / ARENA_TUNING.collapseWaveWarning);
        const jitter = 0.02 * warnPulse;
        this.dummy.position.set(
          tile.worldPosition.x + (Math.random() - 0.5) * jitter,
          tile.worldPosition.y + sag,
          tile.worldPosition.z + (Math.random() - 0.5) * jitter
        );
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.tileMesh.setMatrixAt(idx, this.dummy.matrix);
        matrixNeedsUpdate = true;
        continue;
      } else {
        const ring = TileGrid.hexDistance(tile.coord);
        if (ring === 0) {
          this.colorDummy.setHex(0x06b6d4); // Core champion tile
        } else if (ring === 1) {
          this.colorDummy.setHex(0x3b82f6);
        } else if (ring === 2) {
          this.colorDummy.setHex(0x6366f1);
        } else if (ring % 2 === 0) {
          this.colorDummy.setHex(0x475569);
        } else {
          this.colorDummy.setHex(0x64748b);
        }
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;
      }

      this.dummy.position.set(tile.worldPosition.x, tile.worldPosition.y, tile.worldPosition.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.tileMesh.setMatrixAt(idx, this.dummy.matrix);
      matrixNeedsUpdate = true;
    }

    if (matrixNeedsUpdate) this.tileMesh.instanceMatrix.needsUpdate = true;
    if (colorNeedsUpdate && this.tileMesh.instanceColor) this.tileMesh.instanceColor.needsUpdate = true;
  }

  // 14-Part Engineered Cyber-Brawler Mech Architecture (HIGH-01 & Blueprint 6.1)
  public initMechs(mechs: Mech[]) {
    // Dispose previous mech hierarchy to prevent GPU memory leaks
    for (const group of this.mechGroups.values()) {
      this.scene.remove(group);
      this.disposeHierarchy(group);
    }
    this.mechGroups.clear();
    this.shieldMeshes.clear();
    this.mechEyeMeshes.clear();
    this.mechThrusterFlames.clear();
    this.mechWedges.clear();
    this.detonatedMechIds.clear();

    for (const mech of mechs) {
      const group = new THREE.Group();

      // HIGH-02: Place at spawn coordinate immediately rather than origin (0, 0, 0)
      group.position.set(mech.data.position.x, mech.data.position.y, mech.data.position.z);
      group.rotation.y = mech.data.facing;

      // 1. Armored Hexagonal Tub Chassis Base (gunmetal steel)
      const baseGeo = new THREE.CylinderGeometry(0.65, 0.56, 0.38, 6);
      baseGeo.rotateY(Math.PI / 6);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.35,
        metalness: 0.85,
      });
      const chassisBase = new THREE.Mesh(baseGeo, baseMat);
      chassisBase.position.y = 0.34;
      chassisBase.castShadow = true;
      chassisBase.receiveShadow = true;
      group.add(chassisBase);

      // 2. Corner Hazard Stripe Decals (yellow/black safety accents)
      const hazardGeo = new THREE.BoxGeometry(0.18, 0.08, 0.20);
      const hazardMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.4,
        metalness: 0.3,
      });
      const hLeft = new THREE.Mesh(hazardGeo, hazardMat);
      hLeft.position.set(-0.35, 0.46, 0.35);
      hLeft.rotation.y = Math.PI / 4;
      group.add(hLeft);

      const hRight = new THREE.Mesh(hazardGeo, hazardMat);
      hRight.position.set(0.35, 0.46, 0.35);
      hRight.rotation.y = -Math.PI / 4;
      group.add(hRight);

      // 3. Rear Radiator Heat Sinks
      const radiatorGeo = new THREE.BoxGeometry(0.48, 0.12, 0.06);
      const radiatorMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.8,
        metalness: 0.2,
      });
      const radiator = new THREE.Mesh(radiatorGeo, radiatorMat);
      radiator.position.set(0, 0.38, -0.42);
      group.add(radiator);

      // 4. Armored Upper Turret / Cockpit Dome (Faction primary color)
      const turretGeo = new THREE.CylinderGeometry(0.40, 0.46, 0.22, 6);
      turretGeo.rotateY(Math.PI / 6);
      const turretMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(mech.data.color),
        roughness: 0.25,
        metalness: 0.75,
      });
      const turret = new THREE.Mesh(turretGeo, turretMat);
      turret.position.y = 0.62;
      turret.castShadow = true;
      group.add(turret);

      // 5. Heavy Kinetic Ram Wedge (Angled front bulldozer plow)
      const wedgeGeo = new THREE.BoxGeometry(0.72, 0.34, 0.36);
      const wedgeMat = new THREE.MeshStandardMaterial({
        color: mech.data.isPlayer ? 0x0284c7 : 0xe11d48,
        metalness: 0.9,
        roughness: 0.2,
      });
      const ramWedge = new THREE.Mesh(wedgeGeo, wedgeMat);
      ramWedge.position.set(0, 0.36, 0.48);
      ramWedge.castShadow = true;
      group.add(ramWedge);
      this.mechWedges.set(mech.data.id, ramWedge);

      // 6. Dual Chrome Hydraulic Compression Struts
      const strutGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.26, 8);
      const strutMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.1,
        metalness: 0.95,
      });
      const strutLeft = new THREE.Mesh(strutGeo, strutMat);
      strutLeft.position.set(-0.22, 0.38, 0.32);
      strutLeft.rotation.x = Math.PI / 2;
      group.add(strutLeft);

      const strutRight = new THREE.Mesh(strutGeo, strutMat);
      strutRight.position.set(0.22, 0.38, 0.32);
      strutRight.rotation.x = Math.PI / 2;
      group.add(strutRight);

      // 7. Track Sponson Guards (Left & Right)
      const guardGeo = new THREE.BoxGeometry(0.24, 0.16, 0.98);
      const guardMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.4,
        metalness: 0.8,
      });
      const guardL = new THREE.Mesh(guardGeo, guardMat);
      guardL.position.set(-0.56, 0.40, 0);
      group.add(guardL);

      const guardR = new THREE.Mesh(guardGeo, guardMat);
      guardR.position.set(0.56, 0.40, 0);
      group.add(guardR);

      // 8. Segmented Rubber/Steel Tread Belts
      const treadGeo = new THREE.BoxGeometry(0.22, 0.30, 0.94);
      const treadMat = new THREE.MeshStandardMaterial({
        color: 0x020617,
        roughness: 0.9,
        metalness: 0.2,
      });
      const treadL = new THREE.Mesh(treadGeo, treadMat);
      treadL.position.set(-0.56, 0.22, 0);
      group.add(treadL);

      const treadR = new THREE.Mesh(treadGeo, treadMat);
      treadR.position.set(0.56, 0.22, 0);
      group.add(treadR);

      // 9. Drive Sprockets (Rotating Road Wheels)
      const wheelGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.24, 8);
      wheelGeo.rotateZ(Math.PI / 2);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9 });
      for (const side of [-0.56, 0.56]) {
        for (const zOff of [-0.34, 0.34]) {
          const wheel = new THREE.Mesh(wheelGeo, wheelMat);
          wheel.position.set(side, 0.22, zOff);
          group.add(wheel);
        }
      }

      // 10. Recessed Optical Visor Housing
      const housingGeo = new THREE.BoxGeometry(0.44, 0.12, 0.12);
      const housingMat = new THREE.MeshStandardMaterial({
        color: 0x090d16,
        roughness: 0.5,
        metalness: 0.9,
      });
      const housing = new THREE.Mesh(housingGeo, housingMat);
      housing.position.set(0, 0.65, 0.34);
      group.add(housing);

      // 11. Animated Mono-Eye Visor Pupil (Ocular lens)
      const eyeGeo = new THREE.BoxGeometry(0.12, 0.08, 0.13);
      const eyeMat = new THREE.MeshBasicMaterial({
        color: mech.data.isPlayer ? 0x00f0ff : 0xff1744,
      });
      const monoEye = new THREE.Mesh(eyeGeo, eyeMat);
      monoEye.position.set(0, 0.65, 0.35);
      group.add(monoEye);
      this.mechEyeMeshes.set(mech.data.id, monoEye);

      // 12. Twin Rear Thruster Cowlings
      const thrusterGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.24, 8);
      thrusterGeo.rotateX(Math.PI / 2);
      const thrusterMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.9,
        roughness: 0.2,
      });
      const thL = new THREE.Mesh(thrusterGeo, thrusterMat);
      thL.position.set(-0.22, 0.38, -0.48);
      group.add(thL);

      const thR = new THREE.Mesh(thrusterGeo, thrusterMat);
      thR.position.set(0.22, 0.38, -0.48);
      group.add(thR);

      // 13. Dynamic Exhaust Flame Cones
      const flameGroup = new THREE.Group();
      const flameGeo = new THREE.ConeGeometry(0.10, 0.34, 8);
      flameGeo.rotateX(-Math.PI / 2);
      const flameMat = new THREE.MeshBasicMaterial({
        color: mech.data.isPlayer ? 0x00f0ff : 0xff462b,
        transparent: true,
        opacity: 0.85,
      });
      const flameL = new THREE.Mesh(flameGeo, flameMat);
      flameL.position.set(-0.22, 0.38, -0.66);
      flameGroup.add(flameL);

      const flameR = new THREE.Mesh(flameGeo, flameMat);
      flameR.position.set(0.22, 0.38, -0.66);
      flameGroup.add(flameR);
      flameGroup.scale.set(0, 0, 0); // Initially hidden
      group.add(flameGroup);
      this.mechThrusterFlames.set(mech.data.id, flameGroup);

      // 14. Kinetic Shield Geodesic Dome
      const shieldGeo = new THREE.SphereGeometry(1.15, 16, 12);
      const shieldMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: 0.45,
        wireframe: true,
        roughness: 0.1,
      });
      const shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
      shieldMesh.position.y = 0.55;
      shieldMesh.visible = false;
      group.add(shieldMesh);

      this.shieldMeshes.set(mech.data.id, shieldMesh);
      this.mechGroups.set(mech.data.id, group);
      this.scene.add(group);
    }
  }

  public updateMechs(mechs: Mech[], dt: number) {
    // Process hit-stop timer
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
    }

    for (const mech of mechs) {
      const group = this.mechGroups.get(mech.data.id);
      const shield = this.shieldMeshes.get(mech.data.id);
      const eye = this.mechEyeMeshes.get(mech.data.id);
      const flames = this.mechThrusterFlames.get(mech.data.id);
      const wedge = this.mechWedges.get(mech.data.id);
      if (!group) continue;

      if (mech.data.eliminated) {
        group.visible = false;
        continue;
      }

      group.visible = true;

      // Base position and facing
      group.position.set(mech.data.position.x, mech.data.position.y, mech.data.position.z);
      group.rotation.y = mech.data.facing;

      // Hit-stop mesh strain micro-jitter (65Hz along impact line)
      if (this.hitStopTimer > 0) {
        const jitter = Math.sin(this.time * 65.0 * Math.PI * 2) * 0.045;
        group.position.x += this.hitStopImpactNormal.x * jitter;
        group.position.z += this.hitStopImpactNormal.z * jitter;
      }

      // Animated Mono-Eye Visor State
      if (eye) {
        const eyeMat = eye.material as THREE.MeshBasicMaterial;
        if (mech.data.state === 'charging') {
          eye.position.x = 0;
          eyeMat.color.setHex(0xff1744); // Brilliant crimson
        } else if (mech.data.state === 'shielding') {
          eye.position.x = 0;
          eyeMat.color.setHex(0xfbbf24); // Golden parry
        } else if (mech.data.state === 'staggered' || mech.data.state === 'recovering') {
          eye.position.x = 0;
          eyeMat.color.setHex(Math.sin(this.time * 32) > 0 ? 0xd97706 : 0x451a03); // Flicker
        } else {
          // Patrol scanning
          eye.position.x = Math.sin(this.time * 8.0) * 0.14;
          eyeMat.color.setHex(mech.data.isPlayer ? 0x00f0ff : 0xf43f5e);
        }
      }

      // Active Thruster Exhaust Flames
      if (flames) {
        if (mech.data.state === 'charging') {
          const flameScale = 1.1 + Math.random() * 0.4;
          flames.scale.set(1.0, 1.0, flameScale);

          // Emit trail sparks
          if (Math.random() < 0.6) {
            this.spawnSpark(
              group.position.x + (Math.random() - 0.5) * 0.35,
              group.position.y + 0.35,
              group.position.z + (Math.random() - 0.5) * 0.35,
              mech.data.isPlayer ? '#00f0ff' : '#ff5500',
              7.0
            );
          }
        } else {
          flames.scale.set(0, 0, 0);
        }
      }

      // Hydraulic wedge compression on impact
      if (wedge) {
        if (this.hitStopTimer > 0) {
          wedge.position.z = 0.42; // compressed by 0.06m
        } else {
          wedge.position.z = 0.48; // resting
        }
      }

      // Shield visual state
      if (shield) {
        const isShieldActive =
          mech.data.state === 'shielding' && mech.data.abilities.shield.windupRemaining <= 0;
        shield.visible = isShieldActive;
        if (isShieldActive) {
          shield.rotation.y += dt * 5.0;
        }
      }

      // Stagger / recovery visual wobble
      if (mech.data.state === 'staggered' || mech.data.state === 'recovering') {
        group.rotation.z = Math.sin(this.time * 28) * 0.14;
      } else {
        group.rotation.z = 0;
      }

      // Falling visual tumble
      if (mech.data.state === 'falling') {
        group.rotation.x += dt * 4;
        group.rotation.z += dt * 6;

        // Catastrophic core rupture at Y = -12.0m
        if (mech.data.position.y <= -12.0 && !this.detonatedMechIds.has(mech.data.id)) {
          this.detonatedMechIds.add(mech.data.id);
          this.triggerCatastrophicRupture(mech.data.position, mech.data.color);
        }
      }
    }
  }

  // Ring-out core overload detonation (Blueprint 6.5)
  private triggerCatastrophicRupture(pos: { x: number; y: number; z: number }, colorStr: string) {
    this.addCameraShake(0.85);
    this.spawnShockwave(pos.x, pos.z, 0xffffff, 9.0);

    // Eject burning hull fragments
    for (let i = 0; i < 24; i++) {
      this.spawnSpark(pos.x, pos.y, pos.z, colorStr, 14.0);
    }
  }

  public triggerCollisionVisuals(event: CollisionEvent) {
    // Directional camera recoil kick along normal vector
    const dx = event.position.x - this.cameraLookTarget.x;
    const dz = event.position.z - this.cameraLookTarget.z;
    const len = Math.hypot(dx, dz) || 1.0;
    const nx = dx / len;
    const nz = dz / len;

    this.hitStopImpactNormal.set(nx, 0, nz);

    // Damped harmonic camera kick
    this.cameraRecoilVelocity.x += nx * 4.2 * event.intensity;
    this.cameraRecoilVelocity.y -= 1.8 * event.intensity;
    this.cameraRecoilVelocity.z += nz * 4.2 * event.intensity;

    this.addCameraShake(event.intensity * 0.35);

    if (event.type === 'shield_reflect') {
      // 90ms hit-stop freeze on parry
      this.hitStopTimer = 0.090;
      this.spawnShockwave(event.position.x, event.position.z, 0x38bdf8, 6.0);
      this.spawnTangentialSparks(event.position, nx, nz, '#fbbf24', 18);
    } else if (event.type === 'charge_hit') {
      // 65ms hit-stop freeze on charge hit
      this.hitStopTimer = 0.065;
      this.spawnShockwave(event.position.x, event.position.z, 0xf97316, 4.5);
      this.spawnTangentialSparks(event.position, nx, nz, '#ef4444', 16);
    } else if (event.type === 'stomp_hit') {
      // 45ms hit-stop on stomp
      this.hitStopTimer = 0.045;
      this.spawnShockwave(event.position.x, event.position.z, 0x06b6d4, 8.0);
      for (let i = 0; i < 16; i++) {
        this.spawnSpark(event.position.x, 0.2, event.position.z, '#38bdf8', 7.5);
      }
    }
  }

  // Tangential spark cascade along contact line (Blueprint 6.2)
  private spawnTangentialSparks(
    pos: { x: number; y: number; z: number },
    nx: number,
    nz: number,
    colorStr: string,
    count: number
  ) {
    // Tangent: t = n x y = (nz, 0, -nx)
    const tx = nz;
    const tz = -nx;

    for (let i = 0; i < count; i++) {
      const dirSign = Math.random() > 0.5 ? 1 : -1;
      const speed = 8.0 + Math.random() * 8.0;
      const vx = dirSign * tx * speed + nx * (Math.random() * 3.0);
      const vz = dirSign * tz * speed + nz * (Math.random() * 3.0);
      const vy = 3.0 + Math.random() * 4.0;

      this.spawnCustomParticle(pos.x, pos.y, pos.z, vx, vy, vz, colorStr, true);
    }
  }

  public addCameraShake(amount: number) {
    this.cameraShakeIntensity = Math.min(1.2, this.cameraShakeIntensity + amount);
  }

  private spawnShockwave(x: number, z: number, colorHex: number, maxRadius: number) {
    const geo = new THREE.RingGeometry(0.3, 0.7, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.22, z);
    this.scene.add(mesh);
    this.shockwaveRings.push({ mesh, life: 0.32, maxRadius });
  }

  private spawnSpark(x: number, y: number, z: number, colorStr: string, speed = 6.0) {
    if (this.particles.length > 90) return;
    const angle = Math.random() * Math.PI * 2;
    const vSpeed = (0.5 + Math.random() * 0.8) * speed;
    const vx = Math.cos(angle) * vSpeed;
    const vy = Math.random() * 4.0 + 2.0;
    const vz = Math.sin(angle) * vSpeed;
    this.spawnCustomParticle(x, y, z, vx, vy, vz, colorStr, true);
  }

  private spawnCustomParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorStr: string,
    bounce = false
  ) {
    if (this.particles.length > 90) return;
    const geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorStr) });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    this.particles.push({
      mesh,
      velocity: new THREE.Vector3(vx, vy, vz),
      life: 0,
      maxLife: 0.45,
      bounce,
    });
  }

  public updateEffects(dt: number) {
    // Shockwaves
    for (let i = this.shockwaveRings.length - 1; i >= 0; i--) {
      const sw = this.shockwaveRings[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaveRings.splice(i, 1);
      } else {
        const progress = 1 - sw.life / 0.32;
        const currentScale = 1 + progress * (sw.maxRadius - 1);
        sw.mesh.scale.set(currentScale, 1, currentScale);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.9;
      }
    }

    // Sparks with ground bouncing (Blueprint 6.2)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        p.velocity.y -= 18 * dt; // gravity
        p.mesh.position.addScaledVector(p.velocity, dt);

        // Ground bounce on arena plane
        if (p.bounce && p.mesh.position.y <= 0.1 && p.velocity.y < 0) {
          p.velocity.y = -0.45 * p.velocity.y;
          p.velocity.x *= 0.8;
          p.velocity.z *= 0.8;
          p.mesh.position.y = 0.1;
        }

        const scale = 1 - p.life / p.maxLife;
        p.mesh.scale.set(scale, scale, scale);
      }
    }
  }

  public updateCamera(mechs: Mech[], dt: number, shakeFactor = 1.0) {
    // Find average position of active mechs
    const activeMechs = mechs.filter((m) => !m.data.eliminated && m.data.state !== 'falling');
    let targetX = 0;
    let targetZ = 0;

    if (activeMechs.length > 0) {
      for (const m of activeMechs) {
        targetX += m.data.position.x;
        targetZ += m.data.position.z;
      }
      targetX /= activeMechs.length;
      targetZ /= activeMechs.length;
    }

    // Dynamic zoom based on combatant spread
    let maxSpread = 8;
    for (const a of activeMechs) {
      for (const b of activeMechs) {
        const d = Math.hypot(a.data.position.x - b.data.position.x, a.data.position.z - b.data.position.z);
        if (d > maxSpread) maxSpread = d;
      }
    }

    const zoomDist = Math.max(19, Math.min(36, 17 + maxSpread * 0.65));

    this.cameraLookTarget.x += (targetX - this.cameraLookTarget.x) * Math.min(1.0, 5.0 * dt);
    this.cameraLookTarget.z += (targetZ - this.cameraLookTarget.z) * Math.min(1.0, 5.0 * dt);

    // Directional spring-damper harmonic oscillator integration (Blueprint 4.3)
    // omega_n = 26.0, zeta = 0.62
    const omega = 26.0;
    const zeta = 0.62;
    const accelX = -2 * zeta * omega * this.cameraRecoilVelocity.x - omega * omega * this.cameraRecoilOffset.x;
    const accelY = -2 * zeta * omega * this.cameraRecoilVelocity.y - omega * omega * this.cameraRecoilOffset.y;
    const accelZ = -2 * zeta * omega * this.cameraRecoilVelocity.z - omega * omega * this.cameraRecoilOffset.z;

    this.cameraRecoilVelocity.x += accelX * dt;
    this.cameraRecoilVelocity.y += accelY * dt;
    this.cameraRecoilVelocity.z += accelZ * dt;

    this.cameraRecoilOffset.x += this.cameraRecoilVelocity.x * dt;
    this.cameraRecoilOffset.y += this.cameraRecoilVelocity.y * dt;
    this.cameraRecoilOffset.z += this.cameraRecoilVelocity.z * dt;

    // Camera shake calculation
    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    if (this.cameraShakeIntensity > 0.001) {
      const currentShake = this.cameraShakeIntensity * shakeFactor;
      shakeX = (Math.random() - 0.5) * 1.6 * currentShake;
      shakeY = (Math.random() - 0.5) * 1.6 * currentShake;
      shakeZ = (Math.random() - 0.5) * 1.6 * currentShake;
      this.cameraShakeIntensity = Math.max(0, this.cameraShakeIntensity - this.shakeDecay * dt);
    }

    // Desired camera position
    const camAngle = 54 * (Math.PI / 180);
    const camY = Math.sin(camAngle) * zoomDist;
    const camZ = Math.cos(camAngle) * zoomDist;

    const desiredCamPos = new THREE.Vector3(
      this.cameraLookTarget.x + shakeX + this.cameraRecoilOffset.x,
      camY + shakeY + this.cameraRecoilOffset.y,
      this.cameraLookTarget.z + camZ + shakeZ + this.cameraRecoilOffset.z
    );

    this.camera.position.lerp(desiredCamPos, Math.min(1.0, 6.0 * dt));
    this.camera.lookAt(this.cameraLookTarget.x, 0, this.cameraLookTarget.z);
  }

  public render(dt: number) {
    this.time += dt;
    if (this.tileShaderUniforms) {
      this.tileShaderUniforms.uTime.value = this.time;
    }
    this.renderer.render(this.scene, this.camera);
  }

  public onResize() {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  // Comprehensive GPU resource disposal (HIGH-01)
  public destroy() {
    window.removeEventListener('resize', this.onResize);

    // Dispose all mech geometries and materials
    for (const group of this.mechGroups.values()) {
      this.scene.remove(group);
      this.disposeHierarchy(group);
    }
    this.mechGroups.clear();
    this.shieldMeshes.clear();
    this.mechEyeMeshes.clear();
    this.mechThrusterFlames.clear();
    this.mechWedges.clear();
    this.detonatedMechIds.clear();

    // Dispose tiles instanced mesh & material
    if (this.tileMesh) {
      this.scene.remove(this.tileMesh);
      this.tileMesh.geometry.dispose();
      if (Array.isArray(this.tileMesh.material)) {
        this.tileMesh.material.forEach((m) => m.dispose());
      } else {
        this.tileMesh.material.dispose();
      }
      this.tileMesh = null;
    }

    // Dispose abyss starfield
    if (this.starPoints) {
      this.scene.remove(this.starPoints);
      this.starPoints.geometry.dispose();
      (this.starPoints.material as THREE.Material).dispose();
      this.starPoints = null;
    }

    // Dispose shadow map render target
    if (this.keyLight && this.keyLight.shadow.map) {
      this.keyLight.shadow.map.dispose();
    }

    // Dispose active shockwaves
    for (const sw of this.shockwaveRings) {
      this.scene.remove(sw.mesh);
      sw.mesh.geometry.dispose();
      (sw.mesh.material as THREE.Material).dispose();
    }
    this.shockwaveRings = [];

    // Dispose active particles
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];

    // Dispose renderer
    this.renderer.dispose();
    if (this.container && this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
