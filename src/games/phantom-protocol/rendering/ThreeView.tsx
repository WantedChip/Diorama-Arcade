import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GameSimulation, SimulationSnapshot } from '../simulation/GameSimulation';
import { cameraTuning, playerTuning, visionTuning } from '../config/tuning';
import {
  createLuxuryMarbleTexture,
  createArchitecturalWallTexture,
  createAcousticCarpetTexture,
  createMetalDeckTexture,
  disposeCachedTextures,
} from './ProceduralTextures';
import { createAtmosphericParticles } from './AtmosphericParticles';
import { createServerRack, createLuxuryPlanter, createLaserTripwire } from './EnvironmentProps';
import { createDetailedOperative, createDetailedGuard } from './DetailedModels';
import { buildOccludedConeGeometry, createVisionConeMaterial } from './VisionConeShader';

interface ThreeViewProps {
  simulation: GameSimulation;
  snapshot: SimulationSnapshot;
  mouseWorldRef: React.MutableRefObject<THREE.Vector3>;
}

export const ThreeView: React.FC<ThreeViewProps> = ({
  simulation,
  snapshot,
  mouseWorldRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const currentLevelIndex = snapshot.currentLevelIndex;
  const activeLevel = snapshot.levelConfig;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Scene & Cinematic Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060910);
    scene.fog = new THREE.FogExp2(0x070c14, 0.024);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(cameraTuning.fov, width / height, 0.1, 100);
    camera.position.set(
      simulation.playerPos.x + cameraTuning.offsetX,
      cameraTuning.offsetY,
      simulation.playerPos.z + cameraTuning.offsetZ
    );
    camera.lookAt(simulation.playerPos.x, 0.7, simulation.playerPos.z);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // 2. Realistic Physically Based Lighting Setup
    // A. Ambient & Subtle Sky/Ground Hemisphere Fill
    const hemiLight = new THREE.HemisphereLight(0x22324d, 0x0c111a, 0.75);
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0x141b27, 0.5);
    scene.add(ambientLight);

    // B. Moonlight Key Light with soft contact shadows
    const moonLight = new THREE.DirectionalLight(0x70aaff, 1.8);
    moonLight.position.set(16, 26, 14);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 2048;
    moonLight.shadow.mapSize.height = 2048;
    moonLight.shadow.camera.near = 0.5;
    moonLight.shadow.camera.far = 52;
    moonLight.shadow.camera.left = -22;
    moonLight.shadow.camera.right = 22;
    moonLight.shadow.camera.top = 22;
    moonLight.shadow.camera.bottom = -22;
    moonLight.shadow.bias = -0.0004;
    moonLight.shadow.radius = 2.5; // soft shadow contact
    scene.add(moonLight);

    // C. Architectural Spotlights & Recessed Downlights with physically accurate inverse-square decay (decay=2)
    const corridorLight = new THREE.PointLight(0x00f0ff, 4.2, 16, 2.0);
    corridorLight.position.set(0, 3.4, -3.5);
    corridorLight.castShadow = true;
    corridorLight.shadow.mapSize.width = 512;
    corridorLight.shadow.mapSize.height = 512;
    corridorLight.shadow.bias = -0.001;
    scene.add(corridorLight);

    const vaultLight = new THREE.PointLight(0xf59e0b, 5.5, 15, 2.0);
    vaultLight.position.set(7.5, 3.4, -7.5);
    vaultLight.castShadow = true;
    vaultLight.shadow.mapSize.width = 512;
    vaultLight.shadow.mapSize.height = 512;
    vaultLight.shadow.bias = -0.001;
    scene.add(vaultLight);

    const lobbyLight = new THREE.PointLight(0xf8fafc, 4.0, 18, 2.0);
    lobbyLight.position.set(-1.5, 3.8, 5.5);
    lobbyLight.castShadow = true;
    lobbyLight.shadow.mapSize.width = 512;
    lobbyLight.shadow.mapSize.height = 512;
    lobbyLight.shadow.bias = -0.001;
    scene.add(lobbyLight);

    const balconyLight = new THREE.PointLight(0x38bdf8, 2.2, 12, 2.0);
    balconyLight.position.set(-10, 2.8, 8.5);
    scene.add(balconyLight);

    // Emergency Ceiling Alarm Siren Beacon
    const alarmBeacon = new THREE.PointLight(0xef4444, 0, 24, 2.0);
    alarmBeacon.position.set(0, 4.2, 0);
    scene.add(alarmBeacon);

    // 3. Realistic Skyline Backdrop with Glowing High-Rise Towers
    const skylineGroup = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x070c14,
      roughness: 0.9,
    });
    const towerWindowMatWarm = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const towerWindowMatCool = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const towerBeaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    for (let i = -12; i <= 12; i++) {
      const bHeight = 12 + Math.abs(Math.sin(i * 1.8)) * 18;
      const bWidth = 2.8 + Math.abs(Math.cos(i * 0.9)) * 2.2;
      const bDepth = 3.5;
      const bGeo = new THREE.BoxGeometry(bWidth, bHeight, bDepth);
      const building = new THREE.Mesh(bGeo, towerMat);
      building.position.set(i * 3.8 - 4, bHeight / 2 - 14, 19 + Math.abs(i) * 0.9);
      skylineGroup.add(building);

      // Architectural window patterns
      if (i % 2 === 0) {
        const winGeo = new THREE.PlaneGeometry(bWidth * 0.8, bHeight * 0.45);
        const winMesh = new THREE.Mesh(winGeo, i % 4 === 0 ? towerWindowMatWarm : towerWindowMatCool);
        winMesh.position.set(building.position.x, building.position.y + 1, building.position.z - (bDepth / 2 + 0.01));
        skylineGroup.add(winMesh);

        // Aircraft warning rooftop beacon
        const beaconGeo = new THREE.SphereGeometry(0.12, 8, 8);
        const beacon = new THREE.Mesh(beaconGeo, towerBeaconMat);
        beacon.position.set(building.position.x, building.position.y + bHeight / 2 + 0.2, building.position.z);
        skylineGroup.add(beacon);
      }
    }
    scene.add(skylineGroup);

    // 4. Procedural PBR Flooring with Full Roughness, Normal, and Ambient Occlusion
    const floorGroup = new THREE.Group();
    const marbleTextures = createLuxuryMarbleTexture();
    const marbleMat = new THREE.MeshStandardMaterial({
      map: marbleTextures.map,
      roughnessMap: marbleTextures.roughnessMap,
      normalMap: marbleTextures.normalMap,
      aoMap: marbleTextures.aoMap,
      aoMapIntensity: 1.25,
      roughness: 0.12,
      metalness: 0.18,
    });

    const carpetTextures = createAcousticCarpetTexture();
    const carpetMat = new THREE.MeshStandardMaterial({
      map: carpetTextures.map,
      roughnessMap: carpetTextures.roughnessMap,
      normalMap: carpetTextures.normalMap,
      aoMap: carpetTextures.aoMap,
      aoMapIntensity: 1.1,
      roughness: 0.92,
      metalness: 0.04,
    });

    const metalTextures = createMetalDeckTexture();
    const metalMat = new THREE.MeshStandardMaterial({
      map: metalTextures.map,
      roughnessMap: metalTextures.roughnessMap,
      normalMap: metalTextures.normalMap,
      aoMap: metalTextures.aoMap,
      aoMapIntensity: 1.2,
      roughness: 0.38,
      metalness: 0.8,
    });

    const helipadMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.65,
      metalness: 0.4,
    });

    activeLevel.floorZones.forEach((zone) => {
      const geo = new THREE.BoxGeometry(zone.width, 0.4, zone.depth);
      // Three.js requires uv2 for aoMap
      geo.setAttribute('uv2', geo.getAttribute('uv'));

      let mat = metalMat;
      if (zone.surface === 'marble') mat = marbleMat;
      else if (zone.surface === 'carpet') mat = carpetMat;
      else if (zone.surface === 'helipad') mat = helipadMat;

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(zone.x, -0.2, zone.z);
      mesh.receiveShadow = true;
      floorGroup.add(mesh);
    });

    // Helipad Visual Markings & Glowing Boundary
    const heliRadius = activeLevel.helipadRadius;
    const heliCenter = activeLevel.helipadCenter;
    const heliRingGeo = new THREE.RingGeometry(heliRadius * 0.75, heliRadius * 0.82, 48);
    heliRingGeo.rotateX(-Math.PI / 2);
    const heliRingMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });
    const heliRing = new THREE.Mesh(heliRingGeo, heliRingMat);
    heliRing.position.set(heliCenter.x, 0.02, heliCenter.z);
    floorGroup.add(heliRing);

    // Helipad "H"
    const hBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 1.8), heliRingMat);
    hBar1.position.set(heliCenter.x - 0.6, 0.02, heliCenter.z);
    const hBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 1.8), heliRingMat);
    hBar2.position.set(heliCenter.x + 0.6, 0.02, heliCenter.z);
    const hBar3 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.02, 0.3), heliRingMat);
    hBar3.position.set(heliCenter.x, 0.02, heliCenter.z);
    floorGroup.add(hBar1, hBar2, hBar3);

    // Helipad Perimeter LED Runways
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const lx = heliCenter.x + Math.sin(rad) * heliRadius * 0.95;
      const lz = heliCenter.z + Math.cos(rad) * heliRadius * 0.95;
      const lightGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8);
      const lightMesh = new THREE.Mesh(lightGeo, new THREE.MeshBasicMaterial({ color: 0x10b981 }));
      lightMesh.position.set(lx, 0.03, lz);
      floorGroup.add(lightMesh);
    }

    scene.add(floorGroup);

    // 5. Walls with Fluted Architectural Concrete Panels & Emissive Baseboard Accents
    const wallGroup = new THREE.Group();
    const wallMeshRecords: {
      mesh: THREE.Mesh;
      isGlass: boolean;
      material: THREE.Material;
      trimMesh?: THREE.Mesh;
      neonMesh?: THREE.Mesh;
    }[] = [];

    const wallTextures = createArchitecturalWallTexture();

    activeLevel.walls.forEach((wall) => {
      const dx = wall.x2 - wall.x1;
      const dz = wall.z2 - wall.z1;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const height = wall.height || 2.4;
      const thickness = wall.thickness || 0.3;

      const isGlass = Boolean(wall.isGlass);
      const mat = isGlass
        ? new THREE.MeshPhysicalMaterial({
            color: 0x00f0ff,
            transparent: true,
            opacity: 0.22,
            roughness: 0.08,
            metalness: 0.1,
            transmission: 0.85,
            thickness: 0.4,
          })
        : new THREE.MeshStandardMaterial({
            map: wallTextures.map,
            roughnessMap: wallTextures.roughnessMap,
            normalMap: wallTextures.normalMap,
            aoMap: wallTextures.aoMap,
            aoMapIntensity: 1.35,
            color: 0x222a36,
            roughness: 0.65,
            metalness: 0.28,
            transparent: true,
            opacity: 1.0,
          });

      const geo = new THREE.BoxGeometry(thickness, height, len);
      // Three.js requires uv2 for ambient occlusion aoMap
      geo.setAttribute('uv2', geo.getAttribute('uv'));
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((wall.x1 + wall.x2) / 2, height / 2, (wall.z1 + wall.z2) / 2);
      mesh.rotation.y = angle;
      mesh.castShadow = !isGlass;
      mesh.receiveShadow = true;
      wallGroup.add(mesh);

      let trimMesh: THREE.Mesh | undefined;
      let neonMesh: THREE.Mesh | undefined;

      if (!isGlass) {
        // Metallic Top Crown Molding
        const crownGeo = new THREE.BoxGeometry(thickness * 1.15, 0.1, len);
        const crownMat = new THREE.MeshStandardMaterial({
          color: 0x0b1118,
          roughness: 0.2,
          metalness: 0.8,
          transparent: true,
          opacity: 1.0,
        });
        trimMesh = new THREE.Mesh(crownGeo, crownMat);
        trimMesh.position.set(mesh.position.x, height, mesh.position.z);
        trimMesh.rotation.y = angle;
        wallGroup.add(trimMesh);

        // Subtle Cyan Baseboard Lighting Strip
        const baseNeonGeo = new THREE.BoxGeometry(thickness * 1.05, 0.04, len);
        const baseNeonMat = new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          transparent: true,
          opacity: 1.0,
        });
        neonMesh = new THREE.Mesh(baseNeonGeo, baseNeonMat);
        neonMesh.position.set(mesh.position.x, 0.02, mesh.position.z);
        neonMesh.rotation.y = angle;
        wallGroup.add(neonMesh);
      }

      wallMeshRecords.push({
        mesh,
        isGlass,
        material: mat,
        trimMesh,
        neonMesh,
      });
    });
    scene.add(wallGroup);

    // 6. Environmental Decor Props (BUG-PP-06: dynamic per level configuration)
    const decorGroup = new THREE.Group();
    const serverRacks: THREE.Group[] = [];
    const laserTripwires: Array<{ group: THREE.Group; update: (t: number) => void }> = [];

    const levelDecor = activeLevel.decorProps || [];
    levelDecor.forEach((prop) => {
      if (prop.type === 'serverRack') {
        const rack = createServerRack(prop.x, prop.z, prop.rotationY || 0);
        decorGroup.add(rack);
        serverRacks.push(rack);
      } else if (prop.type === 'planter') {
        decorGroup.add(createLuxuryPlanter(prop.x, prop.z));
      } else if (prop.type === 'laserTripwire') {
        const colorHex = prop.color ? parseInt(prop.color.replace('#', '0x'), 16) : 0xef4444;
        const laser = createLaserTripwire(prop.x, prop.z, prop.x2 ?? prop.x, prop.z2 ?? prop.z, colorHex);
        decorGroup.add(laser.group);
        laserTripwires.push(laser);
      }
    });
    scene.add(decorGroup);

    // 7. Atmospheric Dust Motes / Indoor Particles
    const dustMotes = createAtmosphericParticles(160);
    scene.add(dustMotes.points);

    // 8. Interactive Objects
    // A. Circuit Breakers
    const breakerMeshes: { mesh: THREE.Group; id: string; statusLight: THREE.PointLight; lever: THREE.Mesh }[] = [];
    simulation.breakers.forEach((b) => {
      const bGroup = new THREE.Group();
      bGroup.position.set(b.position.x, b.position.y, b.position.z);

      const boxGeo = new THREE.BoxGeometry(0.35, 0.6, 0.45);
      const boxMat = new THREE.MeshStandardMaterial({ color: 0x1e2632, metalness: 0.85, roughness: 0.25 });
      const boxMesh = new THREE.Mesh(boxGeo, boxMat);
      bGroup.add(boxMesh);

      // Warning hazard stripes plate (width=0.35, height=0.5)
      const plateGeo = new THREE.PlaneGeometry(0.35, 0.5);
      plateGeo.rotateY(Math.PI / 2);
      const plateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5 });
      const plateMesh = new THREE.Mesh(plateGeo, plateMat);
      plateMesh.position.set(0.18, 0, 0);
      bGroup.add(plateMesh);

      // Switch lever
      const leverGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.26);
      const leverMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.8 });
      const leverMesh = new THREE.Mesh(leverGeo, leverMat);
      leverMesh.position.set(0.2, 0, 0);
      leverMesh.rotation.z = Math.PI / 4;
      bGroup.add(leverMesh);

      const statusLight = new THREE.PointLight(0x10b981, 1.2, 3);
      statusLight.position.set(0.22, 0.2, 0);
      bGroup.add(statusLight);

      scene.add(bGroup);
      breakerMeshes.push({ mesh: bGroup, id: b.id, statusLight, lever: leverMesh });
    });

    // B. Vents
    simulation.vents.forEach((v) => {
      [v.enterPosition, v.exitPosition].forEach((pos) => {
        const ventGroup = new THREE.Group();
        ventGroup.position.set(pos.x, 0.03, pos.z);

        const frameGeo = new THREE.BoxGeometry(0.85, 0.04, 0.85);
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
        const frame = new THREE.Mesh(frameGeo, frameMat);
        ventGroup.add(frame);

        for (let s = -3; s <= 3; s++) {
          const slatGeo = new THREE.BoxGeometry(0.7, 0.05, 0.05);
          const slat = new THREE.Mesh(slatGeo, frameMat);
          slat.position.set(0, 0.01, s * 0.1);
          ventGroup.add(slat);
        }

        const glowGeo = new THREE.PlaneGeometry(0.65, 0.65);
        glowGeo.rotateX(-Math.PI / 2);
        const glowMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.35 });
        const glow = new THREE.Mesh(glowGeo, glowMat);
        glow.position.y = 0.02;
        ventGroup.add(glow);

        scene.add(ventGroup);
      });
    });

    // C. Alarm Panels
    const alarmPanelMeshes: { mesh: THREE.Group; id: string; light: THREE.PointLight }[] = [];
    simulation.alarmPanels.forEach((p) => {
      const pGroup = new THREE.Group();
      pGroup.position.set(p.position.x, p.position.y, p.position.z);

      const panelGeo = new THREE.BoxGeometry(0.25, 0.5, 0.35);
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.6, roughness: 0.3 });
      const pMesh = new THREE.Mesh(panelGeo, panelMat);
      pGroup.add(pMesh);

      const alertLight = new THREE.PointLight(0xef4444, 0.8, 3.5);
      alertLight.position.set(0.18, 0.16, 0);
      pGroup.add(alertLight);

      scene.add(pGroup);
      alarmPanelMeshes.push({ mesh: pGroup, id: p.id, light: alertLight });
    });

    // D. Classified Data Core (Objective)
    const objectiveGroup = new THREE.Group();
    objectiveGroup.position.set(
      activeLevel.objectiveSpawn.x,
      activeLevel.objectiveSpawn.y,
      activeLevel.objectiveSpawn.z
    );

    // Pedestal
    const pedGeo = new THREE.CylinderGeometry(0.65, 0.8, 0.95, 24);
    const pedMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.25, metalness: 0.9 });
    const pedMesh = new THREE.Mesh(pedGeo, pedMat);
    pedMesh.position.y = -0.45;
    pedMesh.castShadow = true;
    objectiveGroup.add(pedMesh);

    // Pedestal glowing ring
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.03, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.02;
    objectiveGroup.add(pedRing);

    // Data Core Floating Crystal
    const coreGeo = new THREE.OctahedronGeometry(0.38, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.2,
      roughness: 0.1,
      metalness: 0.3,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.55;
    objectiveGroup.add(coreMesh);

    // Holographic Gyroscope Rings
    const gyroRingGeo = new THREE.TorusGeometry(0.55, 0.015, 8, 32);
    const gyroMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const gyroRing1 = new THREE.Mesh(gyroRingGeo, gyroMat);
    gyroRing1.position.y = 0.55;
    const gyroRing2 = new THREE.Mesh(gyroRingGeo, gyroMat);
    gyroRing2.position.y = 0.55;
    objectiveGroup.add(gyroRing1, gyroRing2);

    scene.add(objectiveGroup);

    // 9. Detailed Operative Character
    const operative = createDetailedOperative();
    operative.group.position.set(simulation.playerPos.x, 0, simulation.playerPos.z);
    scene.add(operative.group);

    // 10. Detailed Guards with Raycast-Occluded Volumetric Vision Cones
    const guardMeshes: Array<{
      id: string;
      guardObj: ReturnType<typeof createDetailedGuard>;
      group: THREE.Group;
      flashlightSpot: THREE.SpotLight;
      visorMat: THREE.MeshBasicMaterial;
      coneMesh: THREE.Mesh;
      coneMat: THREE.ShaderMaterial;
    }> = [];

    simulation.guards.forEach((g) => {
      const guardObj = createDetailedGuard();
      guardObj.group.position.set(g.position.x, 0, g.position.z);
      scene.add(guardObj.group);

      const coneMat = createVisionConeMaterial();
      const coneRange = g.coneRange || visionTuning.coneRange;
      const coneAngleRad = ((g.coneAngleDeg || visionTuning.coneAngleDeg) * Math.PI) / 180;
      const coneGeo = buildOccludedConeGeometry(
        { x: g.position.x, z: g.position.z },
        g.rotationY,
        coneAngleRad,
        coneRange,
        activeLevel.walls
      );
      const coneMesh = new THREE.Mesh(coneGeo, coneMat);
      scene.add(coneMesh);

      guardMeshes.push({
        id: g.id,
        guardObj,
        group: guardObj.group,
        flashlightSpot: guardObj.flashlightSpot,
        visorMat: guardObj.visorMat,
        coneMesh,
        coneMat,
      });
    });

    // 11. Sound Ripple Pool
    const MAX_RIPPLES = 16;
    const rippleMeshes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
    const rippleGeo = new THREE.RingGeometry(0.1, 0.22, 32);
    rippleGeo.rotateX(-Math.PI / 2);

    for (let i = 0; i < MAX_RIPPLES; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rippleGeo, rMat);
      rMesh.position.set(0, 0.04, 0);
      rMesh.visible = false;
      scene.add(rMesh);
      rippleMeshes.push({ mesh: rMesh, mat: rMat });
    }

    // 12. Coin Visual Pool
    const MAX_COINS = 6;
    const coinMeshes: THREE.Mesh[] = [];
    const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0xb45309,
      emissiveIntensity: 0.6,
    });
    for (let i = 0; i < MAX_COINS; i++) {
      const cm = new THREE.Mesh(coinGeo, coinMat);
      cm.visible = false;
      scene.add(cm);
      coinMeshes.push(cm);
    }

    // 13. Mouse Aim Target Ring
    const aimTargetGeo = new THREE.RingGeometry(0.24, 0.32, 28);
    aimTargetGeo.rotateX(-Math.PI / 2);
    const aimTargetMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const aimTargetMesh = new THREE.Mesh(aimTargetGeo, aimTargetMat);
    aimTargetMesh.position.set(0, 0.04, 0);
    scene.add(aimTargetMesh);

    // 14. Floor Raycaster
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const onPointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
      const intersection = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, intersection)) {
        mouseWorldRef.current.copy(intersection);
      }
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 15. Render Loop with High-Precision Delta Timing
    let animId = 0;
    let prevTime = performance.now();
    const startTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const currentTime = performance.now();
      const dt = Math.min(0.06, (currentTime - prevTime) / 1000);
      const elapsed = (currentTime - startTime) / 1000;
      prevTime = currentTime;

      // Atmospheric dust motes animation
      dustMotes.update(elapsed);

      // Player Visuals & Procedural Kinematics
      operative.group.position.set(simulation.playerPos.x, 0, simulation.playerPos.z);
      operative.group.rotation.y = simulation.playerRotationY;

      const isPlayerMoving = simulation.playerState === 'moving' || simulation.playerState === 'running';
      const isPlayerRunning = simulation.playerState === 'running';
      const isPlayerInVent = simulation.playerState === 'inVent';
      operative.animate(isPlayerMoving, isPlayerRunning, isPlayerInVent, dt, elapsed);

      if (isPlayerInVent) {
        operative.materials.suit.opacity = 0.25;
        operative.materials.suit.transparent = true;
      } else {
        operative.materials.suit.opacity = 1.0;
        operative.materials.suit.transparent = false;
      }

      // Smooth Camera Follow with elevated unobstructed isometric offset
      const targetCamX = simulation.playerPos.x + cameraTuning.offsetX;
      const targetCamY = cameraTuning.offsetY;
      const targetCamZ = simulation.playerPos.z + cameraTuning.offsetZ;

      camera.position.x += (targetCamX - camera.position.x) * Math.min(1, cameraTuning.followDamping * dt);
      camera.position.y += (targetCamY - camera.position.y) * Math.min(1, cameraTuning.followDamping * dt);
      camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, cameraTuning.followDamping * dt);
      camera.lookAt(simulation.playerPos.x, 0.7, simulation.playerPos.z);

      // Smart Wall Occlusion Fading: If a wall is positioned between the camera and the operative, fade it transparently
      const camPos = camera.position;
      const playerPos = simulation.playerPos;
      const pMinX = Math.min(playerPos.x, camPos.x) - 1.2;
      const pMaxX = Math.max(playerPos.x, camPos.x) + 1.2;
      const pMinZ = Math.min(playerPos.z, camPos.z) - 1.2;
      const pMaxZ = Math.max(playerPos.z, camPos.z) + 1.2;

      wallMeshRecords.forEach((w) => {
        if (w.isGlass) return; // Glass is already transparent
        const wx = w.mesh.position.x;
        const wz = w.mesh.position.z;

        // Check if wall is within the foreground viewing corridor between camera and operative
        const isBetween =
          wx >= pMinX &&
          wx <= pMaxX &&
          wz >= pMinZ &&
          wz <= pMaxZ &&
          // Closer to camera than operative
          (wx > playerPos.x - 0.5 || wz > playerPos.z - 0.5);

        const targetOpacity = isBetween ? 0.28 : 1.0;
        const currentMat = w.material as THREE.MeshStandardMaterial;
        currentMat.opacity += (targetOpacity - currentMat.opacity) * Math.min(1, 10 * dt);

        if (w.trimMesh) {
          const trimMat = w.trimMesh.material as THREE.MeshStandardMaterial;
          trimMat.opacity = currentMat.opacity;
        }
        if (w.neonMesh) {
          const neonMat = w.neonMesh.material as THREE.MeshBasicMaterial;
          neonMat.opacity = currentMat.opacity;
        }
      });

      // Objective Crystal Animation
      if (simulation.hasObjective) {
        objectiveGroup.visible = false;
      } else {
        objectiveGroup.visible = true;
        coreMesh.rotation.y = elapsed * 1.6;
        coreMesh.rotation.x = Math.sin(elapsed * 2) * 0.25;
        coreMesh.position.y = 0.55 + Math.sin(elapsed * 3) * 0.08;
        gyroRing1.rotation.x = elapsed * 1.5;
        gyroRing1.rotation.y = elapsed * 0.8;
        gyroRing2.rotation.z = -elapsed * 1.2;
        gyroRing2.rotation.x = -elapsed * 0.6;
      }

      // Lighting Sabotage Reaction (BUG-PP-04: dynamic across active level)
      const isAnySabotaged = simulation.rooms.some((r) => r.breakerId && !r.lightsOn);
      corridorLight.intensity = isAnySabotaged ? 0.35 : 4.2;
      vaultLight.intensity = isAnySabotaged ? 0.65 : 5.5;

      // Emergency Rotating Alarm Siren Beacon
      const isAlarmActive = simulation.guards.some((g) => g.state === 'alert' || g.state === 'activatingAlarm') || snapshot.globalAlarmMeter >= 90;
      if (isAlarmActive) {
        alarmBeacon.intensity = 3.6 * (0.6 + 0.4 * Math.sin(elapsed * 14));
        alarmBeacon.position.x = Math.cos(elapsed * 5.0) * 7;
        alarmBeacon.position.z = Math.sin(elapsed * 5.0) * 7;
      } else {
        alarmBeacon.intensity = 0;
      }

      // Laser tripwires volumetric flicker
      laserTripwires.forEach((l) => l.update(elapsed));

      // Server rack blinking LEDs
      serverRacks.forEach((rack, rIdx) => {
        const leds = rack.userData.leds as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] | undefined;
        if (leds) {
          leds.forEach((led, lIdx) => {
            const on = Math.sin(elapsed * 9 + rIdx * 2.3 + lIdx * 1.1) > -0.2;
            led.material.opacity = on ? 1.0 : 0.25;
          });
        }
      });

      // Breakers Status & Lever orientation
      simulation.breakers.forEach((b) => {
        const found = breakerMeshes.find((bm) => bm.id === b.id);
        if (found) {
          if (b.used) {
            found.statusLight.color.setHex(0xef4444);
            found.statusLight.intensity = 0.4;
            found.lever.rotation.z = -Math.PI / 4;
          } else {
            found.statusLight.color.setHex(0x10b981);
            found.statusLight.intensity = 1.2;
            found.lever.rotation.z = Math.PI / 4;
          }
        }
      });

      // Alarm Panels Warning strobe
      simulation.alarmPanels.forEach((p) => {
        const found = alarmPanelMeshes.find((am) => am.id === p.id);
        if (found) {
          if (p.activated) {
            found.light.intensity = 2.4 * (Math.sin(elapsed * 18) > 0 ? 1 : 0.1);
          } else if (p.activationProgress > 0) {
            found.light.intensity = 1.4 * (Math.sin(elapsed * 30) > 0 ? 1 : 0.2);
          } else {
            found.light.intensity = 0.5;
          }
        }
      });

      // Update Guards with dynamic raycast-occluded cones & kinematics
      simulation.guards.forEach((g) => {
        const meshObj = guardMeshes.find((gm) => gm.id === g.id);
        if (!meshObj) return;

        meshObj.group.position.set(g.position.x, 0, g.position.z);
        meshObj.group.rotation.y = g.rotationY;

        // Kinematic stance animation (patrol, suspicious, alert combat crouch with drawn gun)
        const isMoving = g.speed > 0.1;
        meshObj.guardObj.animate(g.state, g.awareness, isMoving, dt, elapsed);

        // Effective cone angle & range
        const coneAngleRad = ((g.coneAngleDeg || visionTuning.coneAngleDeg) * Math.PI) / 180;
        const room = simulation.collision.getRoomAt(g.position.x, g.position.z);
        const darkMult = room && !room.lightsOn ? visionTuning.darkConeRangeMultiplier : 1.0;
        const effectiveRange = (g.coneRange || visionTuning.coneRange) * darkMult;
        const effectiveAngle = g.rotationY + (g.state === 'patrol' ? g.flashlightSweepAngle : 0);

        // Rebuild occluded fan & volumetric beam geometry
        meshObj.coneMesh.geometry.dispose();
        meshObj.coneMesh.geometry = buildOccludedConeGeometry(
          { x: g.position.x, z: g.position.z },
          effectiveAngle,
          coneAngleRad,
          effectiveRange,
          activeLevel.walls
        );

        // Update shader uniforms
        const uniforms = meshObj.coneMat.uniforms;
        uniforms.uGuardPosition.value.set(g.position.x, 0.03, g.position.z);
        uniforms.uConeRange.value = effectiveRange;
        uniforms.uConeAngleRad.value = coneAngleRad;
        uniforms.uAwareness.value = g.awareness / 100;
        uniforms.uTime.value = elapsed;

        // Visor & SpotLight color transitions
        let spotColor = 0x38bdf8;
        let spotIntensity = 3.5;
        let visorColor = 0x00f0ff;

        if (g.state === 'alert' || g.state === 'activatingAlarm') {
          spotColor = 0xff2a55;
          spotIntensity = 5.2;
          visorColor = 0xef4444;
        } else if (g.state === 'suspicious' || g.awareness >= visionTuning.suspiciousThreshold) {
          spotColor = 0xfbbf24;
          spotIntensity = 4.2;
          visorColor = 0xf59e0b;
        }

        meshObj.visorMat.color.setHex(visorColor);
        meshObj.flashlightSpot.color.setHex(spotColor);
        meshObj.flashlightSpot.intensity = spotIntensity;
      });

      // Sound Ripples
      const activeSounds = simulation.sounds.getActiveEvents();
      rippleMeshes.forEach((rm, idx) => {
        if (idx < activeSounds.length) {
          const snd = activeSounds[idx];
          rm.mesh.visible = true;
          rm.mesh.position.set(snd.position.x, 0.04, snd.position.z);

          const progress = snd.elapsed / snd.duration;
          const currentRadius = 0.2 + (snd.radius - 0.2) * Math.sqrt(progress);
          rm.mesh.scale.set(currentRadius * 5, 1, currentRadius * 5);
          rm.mat.opacity = (1 - progress) * 0.75 * snd.loudness;

          if (snd.sourceType === 'coin') {
            rm.mat.color.setHex(0xf59e0b);
          } else if (snd.sourceType === 'breaker') {
            rm.mat.color.setHex(0x00f0ff);
          } else {
            rm.mat.color.setHex(0xf43f5e);
          }
        } else {
          rm.mesh.visible = false;
        }
      });

      // Coins
      coinMeshes.forEach((cm, idx) => {
        if (idx < simulation.coins.length) {
          const coin = simulation.coins[idx];
          cm.visible = true;
          cm.position.set(coin.currentPos.x, coin.currentPos.y, coin.currentPos.z);
          cm.rotation.y = elapsed * 12;
          cm.rotation.x = elapsed * 9;
        } else {
          cm.visible = false;
        }
      });

      // Mouse Aim Reticle
      aimTargetMesh.position.set(
        mouseWorldRef.current.x,
        0.04,
        mouseWorldRef.current.z
      );
      const aimDist = Math.hypot(
        mouseWorldRef.current.x - simulation.playerPos.x,
        mouseWorldRef.current.z - simulation.playerPos.z
      );
      aimTargetMat.opacity = aimDist <= playerTuning.coinThrowRange ? 0.75 : 0.25;

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      container.removeEventListener('pointermove', onPointerMove);

      dustMotes.dispose();

      guardMeshes.forEach((gm) => {
        gm.coneMesh.geometry?.dispose();
        gm.coneMat?.dispose();
      });

      // BUG-PP-03: Deep recursive disposal of all meshes, geometries, and materials
      scene.traverse((object) => {
        if ((object as THREE.Mesh).isMesh) {
          const mesh = object as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else if (mesh.material) {
            mesh.material.dispose();
          }
        }
      });

      // Dispose procedural canvas textures
      disposeCachedTextures();

      renderer.dispose();
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      scene.clear();
    };
  }, [simulation, mouseWorldRef, currentLevelIndex]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full cursor-crosshair overflow-hidden"
    />
  );
};
