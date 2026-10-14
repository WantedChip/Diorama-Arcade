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

  // Mech visual meshes
  private mechGroups: Map<string, THREE.Group> = new Map();
  private shieldMeshes: Map<string, THREE.Mesh> = new Map();

  // Effects
  private shockwaveRings: { mesh: THREE.Mesh; life: number; maxRadius: number }[] = [];
  private particles: VisualParticle[] = [];

  // Camera Shake
  public cameraShakeIntensity = 0;
  public shakeDecay = 7.0;
  public baseCameraOffset = new THREE.Vector3(0, 21, 16);
  private cameraLookTarget = new THREE.Vector3(0, 0, 0);

  // Time tracking
  private time = 0;

  constructor(container: HTMLElement) {
    this.container = container;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0b1120');
    // Linear fog starting far behind the arena (50-140) so the platform is 100% crystal-clear and never obscured
    this.scene.fog = new THREE.Fog('#0b1120', 50, 140);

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
    // Generous hemisphere light providing balanced top skylight and warm bottom ground reflection
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 2.0);
    this.scene.add(hemiLight);

    // Main directional sunlight with crisp shadows
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(16, 32, 18);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 80;
    const d = 22;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    // Dedicated overhead center spotlight: ensures the late-game core ring remains brilliantly lit!
    const centerSpot = new THREE.PointLight(0x38bdf8, 3.2, 50, 1.2);
    centerSpot.position.set(0, 16, 0);
    this.scene.add(centerSpot);

    // Cool fill light from opposite quadrant
    const fillLight = new THREE.DirectionalLight(0x06b6d4, 1.3);
    fillLight.position.set(-20, 18, -22);
    this.scene.add(fillLight);

    // Warm under-glow from abyss core
    const abyssLight = new THREE.PointLight(0x6366f1, 2.5, 60);
    abyssLight.position.set(0, -10, 0);
    this.scene.add(abyssLight);
  }

  private setupAbyssFloor() {
    // Subtle star field / dust grid deep in the abyss
    const starGeo = new THREE.BufferGeometry();
    const starCount = 350;
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 80;
      positions[i * 3 + 1] = -12 - Math.random() * 25;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.28,
      transparent: true,
      opacity: 0.6,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(starPoints);
  }

  public initTiles(grid: TileGrid) {
    if (this.tileMesh) {
      this.scene.remove(this.tileMesh);
      this.tileMesh.geometry.dispose();
      if (Array.isArray(this.tileMesh.material)) {
        this.tileMesh.material.forEach(m => m.dispose());
      } else {
        this.tileMesh.material.dispose();
      }
      this.tileMesh = null;
    }

    this.tileCount = grid.tiles.size;
    this.tileIndexMap.clear();

    // Pointy-top hex cylinder geometry
    // Hex size is compact (ARENA_TUNING.hexSize = 1.05) with 331 total tiles
    const hexRadius = ARENA_TUNING.hexSize * 0.95; // slight bevel gap for crisp readability
    const hexHeight = 0.45;
    const geom = new THREE.CylinderGeometry(hexRadius, hexRadius * 0.93, hexHeight, 6);
    // Rotate geometry so pointy-top lines up with Z axis
    geom.rotateY(Math.PI / 6);

    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.3,
      metalness: 0.25,
      flatShading: true,
    });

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

      // Default intact color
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

        // High-visibility glowing ember on falling tiles
        this.colorDummy.setHex(0xe11d48);
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;
        continue;
      }

      if (tile.state === 'cracked') {
        // Red-orange pulse warning! Frequency increases as fall delay nears
        const remainingFraction = Math.max(0, 1 - tile.stateTime / tile.fallDelay);
        const pulseRate = 6 + (1 - remainingFraction) * 14;
        const pulse = 0.5 + 0.5 * Math.sin(this.time * pulseRate);

        // Interpolate between crimson and bright neon orange
        this.colorDummy.setRGB(
          1.0,
          0.2 + pulse * 0.45,
          0.05
        );
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;

        // Subtle jitter
        const jitter = 0.02 * (1 - remainingFraction);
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
        // Outer ring collapse warning flash: bright vibrant gold
        const warnPulse = 0.5 + 0.5 * Math.sin(this.time * 16);
        this.colorDummy.setRGB(1.0, 0.8 * warnPulse + 0.1, 0.1);
        this.tileMesh.setColorAt(idx, this.colorDummy);
        colorNeedsUpdate = true;
      } else {
        // High-contrast, vibrant cyber arena colors (never dark or muddy!)
        const ring = TileGrid.hexDistance(tile.coord);
        if (ring === 0) {
          // Center champion tile: glowing bright cyan
          this.colorDummy.setHex(0x06b6d4);
        } else if (ring === 1) {
          // Inner ring 1: bright electric blue
          this.colorDummy.setHex(0x3b82f6);
        } else if (ring === 2) {
          // Inner ring 2: clear indigo
          this.colorDummy.setHex(0x6366f1);
        } else if (ring % 2 === 0) {
          // Clean, high-visibility slate-600
          this.colorDummy.setHex(0x475569);
        } else {
          // Clean, bright slate-500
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

  public initMechs(mechs: Mech[]) {
    // Clean up existing mech visual groups
    for (const group of this.mechGroups.values()) {
      this.scene.remove(group);
    }
    this.mechGroups.clear();
    this.shieldMeshes.clear();

    for (const mech of mechs) {
      const group = new THREE.Group();

      // Main chassis (heavy hexagonal rounded core)
      const bodyGeo = new THREE.CylinderGeometry(0.62, 0.54, 0.55, 8);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(mech.data.color),
        roughness: 0.25,
        metalness: 0.7,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.position.y = 0.45;
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      group.add(bodyMesh);

      // Top turret / crown
      const crownGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.25, 6);
      const crownMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.3,
        metalness: 0.9,
      });
      const crownMesh = new THREE.Mesh(crownGeo, crownMat);
      crownMesh.position.y = 0.78;
      group.add(crownMesh);

      // Front ramming wedge / kinetic bumper (identifies front facing)
      const wedgeGeo = new THREE.BoxGeometry(0.65, 0.32, 0.42);
      const wedgeMat = new THREE.MeshStandardMaterial({
        color: mech.data.isPlayer ? 0x38bdf8 : 0xf43f5e,
        metalness: 0.8,
        roughness: 0.2,
      });
      const wedgeMesh = new THREE.Mesh(wedgeGeo, wedgeMat);
      wedgeMesh.position.set(0, 0.42, 0.48);
      wedgeMesh.castShadow = true;
      group.add(wedgeMesh);

      // Heavy kinetic side tracks / treads
      const treadMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.8 });
      const leftTread = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.95), treadMat);
      leftTread.position.set(-0.54, 0.32, 0);
      group.add(leftTread);

      const rightTread = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.95), treadMat);
      rightTread.position.set(0.54, 0.32, 0);
      group.add(rightTread);

      // Glowing visor / core eye
      const eyeGeo = new THREE.BoxGeometry(0.42, 0.1, 0.12);
      const eyeMat = new THREE.MeshBasicMaterial({
        color: mech.data.isPlayer ? 0x00f0ff : 0xff2a55,
      });
      const eyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
      eyeMesh.position.set(0, 0.65, 0.42);
      group.add(eyeMesh);

      // Kinetic Shield Dome (normally hidden or scaled 0)
      const shieldGeo = new THREE.SphereGeometry(1.05, 16, 16);
      const shieldMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.6,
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
    for (const mech of mechs) {
      const group = this.mechGroups.get(mech.data.id);
      const shield = this.shieldMeshes.get(mech.data.id);
      if (!group) continue;

      if (mech.data.eliminated) {
        group.visible = false;
        continue;
      }

      group.visible = true;
      group.position.set(mech.data.position.x, mech.data.position.y, mech.data.position.z);
      group.rotation.y = mech.data.facing;

      // Shield visual state
      if (shield) {
        const isShieldActive =
          mech.data.state === 'shielding' && mech.data.abilities.shield.windupRemaining <= 0;
        shield.visible = isShieldActive;
        if (isShieldActive) {
          shield.rotation.y += dt * 5.0;
        }
      }

      // Charging visual feedback
      if (mech.data.state === 'charging') {
        // Spawn small trail spark
        if (Math.random() < 0.6) {
          this.spawnSpark(
            group.position.x + (Math.random() - 0.5) * 0.5,
            group.position.y + 0.3,
            group.position.z + (Math.random() - 0.5) * 0.5,
            mech.data.color
          );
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
      }
    }
  }

  public triggerCollisionVisuals(event: CollisionEvent) {
    // Camera shake trigger
    this.addCameraShake(event.intensity * 0.35);

    if (event.type === 'shield_reflect') {
      // Golden / cyan parry burst
      this.spawnShockwave(event.position.x, event.position.z, 0x38bdf8, 5.5);
      for (let i = 0; i < 16; i++) {
        this.spawnSpark(event.position.x, event.position.y, event.position.z, '#fbbf24', 9.0);
      }
    } else if (event.type === 'charge_hit') {
      // Heavy spark burst
      this.spawnShockwave(event.position.x, event.position.z, 0xf97316, 4.0);
      for (let i = 0; i < 14; i++) {
        this.spawnSpark(event.position.x, event.position.y, event.position.z, '#ef4444', 8.0);
      }
    } else if (event.type === 'stomp_hit') {
      // Expanding EMP ring
      this.spawnShockwave(event.position.x, event.position.z, 0x06b6d4, 7.5);
      for (let i = 0; i < 14; i++) {
        this.spawnSpark(event.position.x, 0.2, event.position.z, '#38bdf8', 7.0);
      }
    }
  }

  public addCameraShake(amount: number) {
    this.cameraShakeIntensity = Math.min(1.2, this.cameraShakeIntensity + amount);
  }

  private spawnShockwave(x: number, z: number, colorHex: number, maxRadius: number) {
    const geo = new THREE.RingGeometry(0.3, 0.65, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, 0.22, z);
    this.scene.add(mesh);
    this.shockwaveRings.push({ mesh, life: 0.32, maxRadius });
  }

  private spawnSpark(x: number, y: number, z: number, colorStr: string, speed = 6.0) {
    if (this.particles.length > 80) return; // Particle pool limit
    const geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorStr) });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    const angle = Math.random() * Math.PI * 2;
    const vSpeed = (0.5 + Math.random() * 0.8) * speed;
    const velocity = new THREE.Vector3(
      Math.cos(angle) * vSpeed,
      Math.random() * 4.0 + 2.0,
      Math.sin(angle) * vSpeed
    );

    this.particles.push({
      mesh,
      velocity,
      life: 0,
      maxLife: 0.45,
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
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.85;
      }
    }

    // Sparks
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
        const scale = 1 - p.life / p.maxLife;
        p.mesh.scale.set(scale, scale, scale);
      }
    }
  }

  public updateCamera(mechs: Mech[], dt: number, shakeFactor = 1.0) {
    // Find average position of active mechs
    const activeMechs = mechs.filter(m => !m.data.eliminated && m.data.state !== 'falling');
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

    // Dynamic zoom based on spread across the 331-tile arena
    let maxSpread = 8;
    for (const a of activeMechs) {
      for (const b of activeMechs) {
        const d = Math.hypot(a.data.position.x - b.data.position.x, a.data.position.z - b.data.position.z);
        if (d > maxSpread) maxSpread = d;
      }
    }

    // In late game with fewer mechs, zooms in close (19-24) to keep the action crisp, clear, and perfectly lit
    const zoomDist = Math.max(19, Math.min(36, 17 + maxSpread * 0.65));

    this.cameraLookTarget.x += (targetX - this.cameraLookTarget.x) * Math.min(1.0, 5.0 * dt);
    this.cameraLookTarget.z += (targetZ - this.cameraLookTarget.z) * Math.min(1.0, 5.0 * dt);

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
      this.cameraLookTarget.x + shakeX,
      camY + shakeY,
      this.cameraLookTarget.z + camZ + shakeZ
    );

    this.camera.position.lerp(desiredCamPos, Math.min(1.0, 6.0 * dt));
    this.camera.lookAt(
      this.cameraLookTarget.x,
      0,
      this.cameraLookTarget.z
    );
  }

  public render(dt: number) {
    this.time += dt;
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

  public destroy() {
    window.removeEventListener('resize', this.onResize);
    for (const group of this.mechGroups.values()) {
      this.scene.remove(group);
    }
    if (this.tileMesh) {
      this.scene.remove(this.tileMesh);
      this.tileMesh.geometry.dispose();
    }
    this.renderer.dispose();
    if (this.container.contains(this.renderer.domElement)) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
