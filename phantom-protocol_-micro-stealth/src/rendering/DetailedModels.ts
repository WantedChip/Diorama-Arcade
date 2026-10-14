import * as THREE from 'three';

/**
 * Creates an ultra-sleek high-tech Operative model
 * featuring tactical ballistic vest, stealth harness, communications earpiece,
 * night-vision goggles/visor, shoulder pauldron accents, and stealth boots.
 */
export function createDetailedOperative(): {
  group: THREE.Group;
  materials: {
    suit: THREE.MeshStandardMaterial;
    armor: THREE.MeshStandardMaterial;
    visor: THREE.MeshBasicMaterial;
    accent: THREE.MeshBasicMaterial;
    ring: THREE.MeshBasicMaterial;
  };
} {
  const group = new THREE.Group();

  // 1. Sleek tactical stealth fabric & carbon plating
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x141820,
    roughness: 0.55,
    metalness: 0.15,
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e2632,
    roughness: 0.35,
    metalness: 0.65,
  });

  const visorMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff, // Cyberpunk Cyan
  });

  const accentMat = new THREE.MeshBasicMaterial({
    color: 0x00e5ff,
  });

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.45,
  });

  // Pelvis & Lower Torso
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), armorMat);
  pelvis.position.y = 0.55;
  pelvis.castShadow = true;
  group.add(pelvis);

  // Tactical belt with pouches
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.26), armorMat);
  belt.position.y = 0.64;
  group.add(belt);

  // Chest / Ballistic Vest
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.28), armorMat);
  chest.position.y = 0.9;
  chest.castShadow = true;
  group.add(chest);

  // Chest Armor Plate with spine channel
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.08), armorMat);
  plate.position.set(0, 0.9, 0.12);
  group.add(plate);

  // Shoulders & Pauldrons
  const shoulderGeo = new THREE.SphereGeometry(0.1, 8, 8);
  const lShoulder = new THREE.Mesh(shoulderGeo, armorMat);
  lShoulder.position.set(-0.25, 1.05, 0);
  const rShoulder = new THREE.Mesh(shoulderGeo, armorMat);
  rShoulder.position.set(0.25, 1.05, 0);
  group.add(lShoulder, rShoulder);

  // Head with balaclava / helmet
  const headGeo = new THREE.SphereGeometry(0.16, 16, 16);
  const head = new THREE.Mesh(headGeo, suitMat);
  head.position.y = 1.28;
  head.castShadow = true;
  group.add(head);

  // Tactical Night-Vision Visor / HUD Bar
  const visorGeo = new THREE.BoxGeometry(0.2, 0.06, 0.14);
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.29, 0.11);
  group.add(visor);

  // Visor side antenna / comms
  const antennaGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.18);
  const antenna = new THREE.Mesh(antennaGeo, armorMat);
  antenna.position.set(0.14, 1.36, -0.05);
  antenna.rotation.x = -0.3;
  group.add(antenna);

  // Back-mounted Compact Drone / Extraction Pack
  const packGeo = new THREE.BoxGeometry(0.28, 0.35, 0.12);
  const pack = new THREE.Mesh(packGeo, armorMat);
  pack.position.set(0, 0.92, -0.16);
  pack.castShadow = true;
  group.add(pack);

  // Drone status LED
  const droneLed = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.04), accentMat);
  droneLed.position.set(0, 1.02, -0.225);
  droneLed.rotation.y = Math.PI;
  group.add(droneLed);

  // Legs with tactical holsters
  const legGeo = new THREE.CapsuleGeometry(0.08, 0.44, 4, 8);
  const lLeg = new THREE.Mesh(legGeo, suitMat);
  lLeg.position.set(-0.11, 0.28, 0);
  lLeg.castShadow = true;
  const rLeg = new THREE.Mesh(legGeo, suitMat);
  rLeg.position.set(0.11, 0.28, 0);
  rLeg.castShadow = true;
  group.add(lLeg, rLeg);

  // High-grip boots
  const bootGeo = new THREE.BoxGeometry(0.13, 0.12, 0.2);
  const lBoot = new THREE.Mesh(bootGeo, armorMat);
  lBoot.position.set(-0.11, 0.06, 0.02);
  const rBoot = new THREE.Mesh(bootGeo, armorMat);
  rBoot.position.set(0.11, 0.06, 0.02);
  group.add(lBoot, rBoot);

  // Tactical Selection / Position Floor Ring (soft holographic projection)
  const ringGeo = new THREE.RingGeometry(0.36, 0.42, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.025;
  group.add(ringMesh);

  return {
    group,
    materials: {
      suit: suitMat,
      armor: armorMat,
      visor: visorMat,
      accent: accentMat,
      ring: ringMat,
    },
  };
}

/**
 * Creates a formidable Security Guard model with tactical armor,
 * duty helmet, flashlight emitter with volumetric cone, and duty holster.
 */
export function createDetailedGuard(): {
  group: THREE.Group;
  lampMesh: THREE.Mesh;
  flashlightSpot: THREE.SpotLight;
  visorMesh: THREE.Mesh;
  visorMat: THREE.MeshBasicMaterial;
  coneMesh: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  weaponMesh: THREE.Group;
} {
  const group = new THREE.Group();

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1f2733,
    roughness: 0.4,
    metalness: 0.5,
  });

  const fatiguesMat = new THREE.MeshStandardMaterial({
    color: 0x121720,
    roughness: 0.7,
  });

  const visorMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4, // Cyan by default
  });

  // Guard Torso & Heavy Ballistic Plate
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.52, 0.32), armorMat);
  chest.position.y = 0.94;
  chest.castShadow = true;
  group.add(chest);

  // Heavy Helmet with Chin Guard
  const helmetGeo = new THREE.SphereGeometry(0.19, 14, 14);
  const helmet = new THREE.Mesh(helmetGeo, armorMat);
  helmet.position.y = 1.34;
  helmet.castShadow = true;
  group.add(helmet);

  // Guard Tactical Face Shield / Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), visorMat);
  visor.position.set(0, 1.33, 0.14);
  group.add(visor);

  // Shoulders with Security Insignia
  const lShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), armorMat);
  lShoulder.position.set(-0.31, 1.1, 0);
  const rShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), armorMat);
  rShoulder.position.set(0.31, 1.1, 0);
  group.add(lShoulder, rShoulder);

  // Heavy Duty Flashlight in right hand
  const lampGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.35, 12);
  lampGeo.rotateX(Math.PI / 2);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.9, roughness: 0.2 });
  const lampMesh = new THREE.Mesh(lampGeo, lampMat);
  lampMesh.position.set(0.32, 0.82, 0.28);
  group.add(lampMesh);

  // Real Three.js SpotLight projecting from flashlight with quadratic decay
  const flashlightSpot = new THREE.SpotLight(0x38bdf8, 5.0, 13, (55 * Math.PI) / 360, 0.45, 2.0);
  flashlightSpot.position.set(0.32, 0.85, 0.3);
  flashlightSpot.target.position.set(0.32, 0, 8);
  flashlightSpot.castShadow = true;
  flashlightSpot.shadow.mapSize.width = 512;
  flashlightSpot.shadow.mapSize.height = 512;
  flashlightSpot.shadow.bias = -0.001;
  group.add(flashlightSpot);
  group.add(flashlightSpot.target);

  // Side Holster with Stun Taser / Sidearm
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(-0.28, 0.68, 0.05);
  const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.14), armorMat);
  weaponGroup.add(holster);
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.18), new THREE.MeshStandardMaterial({ color: 0x0a0d12 }));
  gun.position.set(0, 0.04, 0.02);
  weaponGroup.add(gun);
  group.add(weaponGroup);

  // Legs with tactical kneepads
  const lLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 4, 8), fatiguesMat);
  lLeg.position.set(-0.13, 0.3, 0);
  const rLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.46, 4, 8), fatiguesMat);
  rLeg.position.set(0.13, 0.3, 0);
  group.add(lLeg, rLeg);

  // Floor Cone Geometry (smooth radial sector)
  const coneAngleRad = (55 * Math.PI) / 180;
  const coneRange = 8.0;
  const coneShape = new THREE.Shape();
  coneShape.moveTo(0, 0);
  const segments = 28;
  const startAngle = Math.PI / 2 - coneAngleRad / 2;
  const endAngle = Math.PI / 2 + coneAngleRad / 2;

  for (let s = 0; s <= segments; s++) {
    const theta = startAngle + (endAngle - startAngle) * (s / segments);
    coneShape.lineTo(Math.cos(theta) * coneRange, Math.sin(theta) * coneRange);
  }
  coneShape.closePath();

  const coneGeo = new THREE.ShapeGeometry(coneShape);
  coneGeo.rotateX(-Math.PI / 2);
  coneGeo.rotateY(Math.PI / 2);

  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x06b6d4,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.set(0, 0.03, 0);
  group.add(coneMesh);

  return {
    group,
    lampMesh,
    flashlightSpot,
    visorMesh: visor,
    visorMat,
    coneMesh,
    coneMat,
    weaponMesh: weaponGroup,
  };
}
