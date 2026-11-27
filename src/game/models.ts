import * as THREE from 'three';
import type { ProceduralTextureSet } from './textures';
import type {
  BuildingPieceKind,
  CharacterCustomization,
  EnemyArchetype,
  FarmPlotState,
  MountVehicleType,
  NpcDefinition,
  PetType,
  WeaponType,
} from './types';

export interface HeroRig {
  root: THREE.Group;
  bodyScale: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  cape: THREE.Mesh | null;
  capeLower: THREE.Mesh | null;
  backShield: THREE.Mesh;
  elytraGroup: THREE.Group;
  elytraLeft: THREE.Mesh;
  elytraRight: THREE.Mesh;
  weaponMount: THREE.Group;
  offHandMount: THREE.Group;
  auraRing: THREE.Mesh;
  shadowDisc: THREE.Mesh;
}

function makeContactShadow(shadowTex: THREE.Texture, radius = 0.85): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

export function buildWeaponMesh(
  weaponType: WeaponType,
  accentHex = '#38bdf8',
  textures?: ProceduralTextureSet,
): THREE.Group {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    map: textures?.metalMap ?? null,
    bumpMap: textures?.metalBump ?? null,
    bumpScale: 0.03,
    metalness: 0.9,
    roughness: 0.18,
  });
  const hiltMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.65 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.85,
    metalness: 0.4,
    roughness: 0.25,
  });

  if (weaponType === 'katana') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.28, 0.036), steelMat);
    blade.position.y = 0.76;
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.24, 0.04), glowMat);
    edgeGlow.position.set(0.03, 0.76, 0);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.05, 12), glowMat);
    guard.position.y = 0.14;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 10), hiltMat);
    grip.position.y = 0.0;
    group.add(blade, edgeGlow, guard, grip);
  } else if (weaponType === 'greatsword') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.58, 0.065), steelMat);
    blade.position.y = 0.94;
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.24, 0.072), glowMat);
    fuller.position.y = 0.92;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.11), hiltMat);
    guard.position.y = 0.16;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 10), hiltMat);
    group.add(blade, fuller, guard, grip);
  } else if (weaponType === 'dual_blades' || weaponType === 'dagger') {
    const len = weaponType === 'dagger' ? 0.64 : 0.98;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.065, len, 4), steelMat);
    blade.position.y = len * 0.5 + 0.1;
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.036, len * 0.68, 0.036), glowMat);
    core.position.y = len * 0.35 + 0.1;
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 8), hiltMat);
    group.add(blade, core, grip);
  } else if (weaponType === 'spear') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.05, 10), hiltMat);
    shaft.position.y = 0.7;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.48, 6), steelMat);
    tip.position.y = 1.88;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.025, 8, 14), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.6;
    group.add(shaft, tip, ring);
  } else if (weaponType === 'bow') {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.65, -0.15),
      new THREE.Vector3(0, -0.35, 0.18),
      new THREE.Vector3(0, 0, 0.28),
      new THREE.Vector3(0, 0.35, 0.18),
      new THREE.Vector3(0, 0.65, -0.15),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.04, 8, false), glowMat);
    const stringMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.3, 6), steelMat);
    stringMesh.position.z = -0.15;
    group.add(limb, stringMesh);
  } else if (weaponType === 'staff') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 1.84, 10), hiltMat);
    shaft.position.y = 0.65;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 18), glowMat);
    halo.position.y = 1.7;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), glowMat);
    orb.position.y = 1.7;
    group.add(shaft, halo, orb);
  } else {
    // aether_rifle
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.18, 0.48), hiltMat);
    stock.position.set(0, 0.1, -0.1);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.76, 10), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.14, 0.36);
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.105, 0.36), glowMat);
    coil.position.set(0, 0.15, 0.24);
    group.add(stock, barrel, coil);
  }

  group.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
    }
  });
  return group;
}

export function buildHeroRig(
  char: CharacterCustomization,
  shadowTex: THREE.Texture,
  textures?: ProceduralTextureSet,
): HeroRig {
  const root = new THREE.Group();
  const bodyScale = new THREE.Group();
  root.add(bodyScale);

  const widthMult =
    char.bodyPreset === 'vanguard' ? 1.2 : char.bodyPreset === 'slender' ? 0.92 : 1.05;

  const skinMat = new THREE.MeshStandardMaterial({ color: char.skinTone, roughness: 0.6, metalness: 0.05 });
  const clothMat = new THREE.MeshStandardMaterial({
    color: char.outfitColor,
    map: textures?.fabricMap ?? null,
    bumpMap: textures?.fabricBump ?? null,
    bumpScale: 0.04,
    roughness: 0.68,
    metalness: 0.15,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#e8c468',
    map: textures?.metalMap ?? null,
    bumpMap: textures?.metalBump ?? null,
    bumpScale: 0.03,
    roughness: 0.24,
    metalness: 0.88,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    map: textures?.metalMap ?? null,
    bumpMap: textures?.metalBump ?? null,
    bumpScale: 0.03,
    roughness: 0.32,
    metalness: 0.82,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: char.hairColor, roughness: 0.48, metalness: 0.18 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: char.eyeColor,
    emissive: char.eyeColor,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });

  // Articulated Legs with thigh -> knee joint -> shin + armored boot (hip pivot at y = 0.84)
  const makeLeg = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.84, 0);
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132 * widthMult, 0.106 * widthMult, 0.42, 12),
      clothMat,
    );
    thigh.position.y = -0.2;

    const knee = new THREE.Group();
    knee.position.set(0, -0.4, 0);
    const kneePlate = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.13, 0.18), trimMat);
    kneePlate.position.set(0, 0, 0.03);
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1 * widthMult, 0.088 * widthMult, 0.24, 10),
      clothMat,
    );
    shin.position.y = -0.14;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.24, 0.28), darkMetalMat);
    boot.position.set(0, -0.32, 0.045);
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.05, 0.3), hairMat);
    bootSole.position.set(0, -0.42, 0.045);
    const bootTrim = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.07, 0.27), trimMat);
    bootTrim.position.set(0, -0.2, 0.035);
    knee.add(kneePlate, shin, boot, bootSole, bootTrim);

    leg.add(thigh, knee);
    return { leg, knee };
  };
  const leftLegBuilt = makeLeg(-0.185 * widthMult);
  const rightLegBuilt = makeLeg(0.185 * widthMult);
  const leftLeg = leftLegBuilt.leg;
  const rightLeg = rightLegBuilt.leg;
  const leftKnee = leftLegBuilt.knee;
  const rightKnee = rightLegBuilt.knee;
  bodyScale.add(leftLeg, rightLeg);

  // Sculpted Torso with layered chestplate, fur shoulder mantle, waist sash & back shield holster
  const torso = new THREE.Group();
  torso.position.y = 0.84;
  bodyScale.add(torso);

  const chestWidth = char.gender === 'female' ? 0.46 * widthMult : 0.54 * widthMult;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(chestWidth, 0.64, 0.31), clothMat);
  chest.position.y = 0.34;
  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(chestWidth * 0.94, 0.36, 0.34), darkMetalMat);
  breastplate.position.y = 0.42;
  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.13, 12), trimMat);
  gorget.position.y = 0.68;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(chestWidth + 0.07, 0.13, 0.35), trimMat);
  belt.position.y = 0.08;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), eyeMat);
  buckle.position.set(0, 0.08, 0.19);

  // Fur/Leather warrior mantle collar (inspired by cliffside warrior reference)
  const mantleMat = new THREE.MeshStandardMaterial({ color: 0x3f2e24, roughness: 0.92, metalness: 0.04 });
  const mantleRing = new THREE.Mesh(new THREE.TorusGeometry(chestWidth * 0.44, 0.09, 8, 16), mantleMat);
  mantleRing.rotation.x = Math.PI * 0.46;
  mantleRing.position.set(0, 0.61, -0.02);

  // Layered armored Pauldrons (left & right)
  const makePauldron = (side: -1 | 1) => {
    const pg = new THREE.Group();
    pg.position.set(side * (chestWidth * 0.6), 0.57, 0);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), trimMat);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.28), darkMetalMat);
    guard.position.set(side * 0.04, -0.05, 0);
    guard.rotation.z = side * -0.28;
    pg.add(dome, guard);
    return pg;
  };
  torso.add(chest, breastplate, gorget, belt, buckle, mantleRing, makePauldron(-1), makePauldron(1));

  // Round strapped back shield (toggled visible when carrying a shield/holstered)
  const backShieldMat = new THREE.MeshStandardMaterial({
    color: 0x6b4f3a,
    map: textures?.woodMap ?? null,
    roughness: 0.78,
    metalness: 0.2,
  });
  const backShield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.055, 16), backShieldMat);
  backShield.rotation.set(Math.PI / 2, 0, 0.16);
  backShield.position.set(0.08, 0.44, -0.35);
  const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), darkMetalMat);
  shieldBoss.position.set(0, -0.04, 0);
  const shieldRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.028, 6, 18), darkMetalMat);
  shieldRim.rotation.x = Math.PI / 2;
  backShield.add(shieldBoss, shieldRim);
  backShield.visible = false;
  torso.add(backShield);

  // Articulated 2-Segment Flowing Cape (upper + lower hem for natural cloth lag/wind sway)
  let cape: THREE.Mesh | null = null;
  let capeLower: THREE.Mesh | null = null;
  if (char.capeEnabled) {
    const capeMat = new THREE.MeshStandardMaterial({
      color: char.capeColor,
      map: textures?.fabricMap ?? null,
      bumpMap: textures?.fabricBump ?? null,
      bumpScale: 0.04,
      roughness: 0.74,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const upperGeo = new THREE.BoxGeometry(0.42, 0.48, 0.04);
    upperGeo.translate(0, -0.24, 0);
    cape = new THREE.Mesh(upperGeo, capeMat);
    cape.position.set(0, 0.61, -0.2);
    cape.rotation.x = 0.14;

    const lowerGeo = new THREE.BoxGeometry(0.48, 0.48, 0.04);
    lowerGeo.translate(0, -0.24, 0);
    capeLower = new THREE.Mesh(lowerGeo, capeMat);
    capeLower.position.set(0, -0.46, 0);
    capeLower.rotation.x = 0.08;
    cape.add(capeLower);
    torso.add(cape);
  }

  // Sculpted Realistic Head + Face Features + Blinking Eyelids
  const head = new THREE.Group();
  head.position.y = 0.73;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.105, 0.15, 10), skinMat);
  neck.position.y = 0.05;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 16), skinMat);
  skull.position.y = 0.22;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.21), skinMat);
  jaw.position.set(0, 0.135, 0.045);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.08, 4), skinMat);
  nose.rotation.x = Math.PI * 0.4;
  nose.position.set(0, 0.2, 0.215);
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.08, 0.05), skinMat);
  earL.position.set(-0.215, 0.21, 0);
  const earR = earL.clone();
  earR.position.x = 0.215;

  const browMat = hairMat;
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.025), browMat);
  browL.position.set(-0.074, 0.258, 0.198);
  browL.rotation.z = 0.08;
  const browR = browL.clone();
  browR.position.x = 0.074;
  browR.rotation.z = -0.08;

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const eyeWhiteL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.034, 0.022), scleraMat);
  eyeWhiteL.position.set(-0.074, 0.225, 0.194);
  const eyeWhiteR = eyeWhiteL.clone();
  eyeWhiteR.position.x = 0.074;

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.026), eyeMat);
  eyeL.position.set(-0.074, 0.225, 0.199);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.074;

  const eyelidL = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.04, 0.03), skinMat);
  eyelidL.position.set(-0.074, 0.228, 0.203);
  eyelidL.scale.y = 0.08;
  const eyelidR = eyelidL.clone();
  eyelidR.position.x = 0.074;

  head.add(neck, skull, jaw, nose, earL, earR, browL, browR, eyeWhiteL, eyeWhiteR, eyeL, eyeR, eyelidL, eyelidR);

  // Volumetric Hair Presets + Front Bangs
  const hairGroup = new THREE.Group();
  hairGroup.position.y = 0.25;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.236, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
  const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.11), hairMat);
  bangs.position.set(0, 0.075, 0.175);
  hairGroup.add(crown, bangs);
  if (char.hairStyle === 'spiky') {
    for (let i = 0; i < 7; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.25, 6), hairMat);
      const a = (i / 7) * Math.PI * 2;
      spike.position.set(Math.cos(a) * 0.15, 0.16, Math.sin(a) * 0.15);
      spike.rotation.z = -Math.cos(a) * 0.55;
      spike.rotation.x = Math.sin(a) * 0.55;
      hairGroup.add(spike);
    }
  } else if (char.hairStyle === 'flowing') {
    const backMane = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.15), hairMat);
    backMane.position.set(0, -0.18, -0.18);
    hairGroup.add(backMane);
  } else if (char.hairStyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 8), hairMat);
    tail.position.set(0, -0.06, -0.26);
    tail.rotation.x = -0.45;
    hairGroup.add(tail);
  } else if (char.hairStyle === 'twin_tails') {
    const tailL = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.46, 8), hairMat);
    tailL.position.set(-0.24, -0.08, -0.1);
    tailL.rotation.z = 0.35;
    const tailR = tailL.clone();
    tailR.position.x = 0.24;
    tailR.rotation.z = -0.35;
    hairGroup.add(tailL, tailR);
  }
  head.add(hairGroup);

  // Articulated Arms: shoulder -> upper sleeve -> elbow pivot -> armored bracer + palm + fingers
  const makeArm = (x: number) => {
    const arm = new THREE.Group();
    arm.position.set(x, 0.56, 0);
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.084, 0.27, 10), clothMat);
    upperSleeve.position.y = -0.13;

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.22, 10), clothMat);
    forearm.position.y = -0.11;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.082, 0.17, 10), trimMat);
    bracer.position.y = -0.13;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.095, 0.068), skinMat);
    palm.position.y = -0.25;
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.065, 0.05), skinMat);
    fingers.position.set(0, -0.315, 0.012);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.05, 0.032), skinMat);
    thumb.position.set(x < 0 ? 0.05 : -0.05, -0.26, 0.032);
    elbow.add(forearm, bracer, palm, fingers, thumb);

    arm.add(upperSleeve, elbow);
    return { arm, elbow };
  };
  const leftArmBuilt = makeArm(-(chestWidth * 0.5 + 0.11));
  const rightArmBuilt = makeArm(chestWidth * 0.5 + 0.11);
  const leftArm = leftArmBuilt.arm;
  const rightArm = rightArmBuilt.arm;
  const leftElbow = leftArmBuilt.elbow;
  const rightElbow = rightArmBuilt.elbow;
  torso.add(leftArm, rightArm);

  // Weapon Mount inside Right Hand Palm
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.28, 0.05);
  weaponMount.rotation.x = Math.PI * 0.42;
  weaponMount.add(buildWeaponMesh(char.weaponType, '#38bdf8', textures));
  rightElbow.add(weaponMount);

  // Dual-Hand Off-Hand Mount inside Left Hand Palm
  const offHandMount = new THREE.Group();
  offHandMount.position.set(0, -0.28, 0.06);
  offHandMount.rotation.x = Math.PI * 0.42;
  leftElbow.add(offHandMount);

  // Thicker Ribbed Elytra Wings on Back (layered outside cape, behind back-shield)
  const elytraGroup = new THREE.Group();
  elytraGroup.position.set(0, 0.58, -0.26);
  elytraGroup.visible = false;
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.22,
    side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.BoxGeometry(0.46, 1.02, 0.065);
  wingGeo.translate(0, -0.48, 0);
  const elytraLeft = new THREE.Mesh(wingGeo, wingMat);
  elytraLeft.position.set(-0.11, 0, 0);
  elytraLeft.rotation.z = -0.18;
  elytraLeft.rotation.x = 0.14;
  const spineL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.085), trimMat);
  spineL.position.set(0.17, -0.46, 0);
  elytraLeft.add(spineL);

  const elytraRight = new THREE.Mesh(wingGeo, wingMat);
  elytraRight.position.set(0.11, 0, 0);
  elytraRight.rotation.z = 0.18;
  elytraRight.rotation.x = 0.14;
  const spineR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.085), trimMat);
  spineR.position.set(-0.17, -0.46, 0);
  elytraRight.add(spineR);

  elytraGroup.add(elytraLeft, elytraRight);
  torso.add(elytraGroup);

  // Chakra Aura Ring at feet
  const auraMat = new THREE.MeshBasicMaterial({
    color: char.eyeColor,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.78, 32), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  root.add(auraRing);

  const shadowDisc = makeContactShadow(shadowTex, 0.85);
  root.add(shadowDisc);

  root.traverse((c) => {
    if ((c as THREE.Mesh).isMesh && c !== shadowDisc && c !== auraRing) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });

  return {
    root,
    bodyScale,
    torso,
    head,
    eyelidL,
    eyelidR,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    cape,
    capeLower,
    backShield,
    elytraGroup,
    elytraLeft,
    elytraRight,
    weaponMount,
    offHandMount,
    auraRing,
    shadowDisc,
  };
}

export function buildNpcRig(
  npc: NpcDefinition,
  shadowTex: THREE.Texture,
  textures?: ProceduralTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({
    color: npc.robeColor,
    map: textures?.fabricMap ?? null,
    bumpMap: textures?.fabricBump ?? null,
    bumpScale: 0.04,
    roughness: 0.72,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: npc.accentColor,
    emissive: npc.accentColor,
    emissiveIntensity: 0.35,
    map: textures?.metalMap ?? null,
    roughness: 0.32,
    metalness: 0.55,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#ecc5a8', roughness: 0.62 });

  const isFemale = npc.gender === 'female';
  // Thicker Lower robe skirt + mantle
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.24 : 0.27, isFemale ? 0.48 : 0.4, 0.86, 14),
    robeMat,
  );
  skirt.position.y = 0.43;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.21 : 0.26, isFemale ? 0.25 : 0.28, 0.58, 14),
    robeMat,
  );
  torso.position.y = 1.13;
  const shoulderMantle = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.28 : 0.33, isFemale ? 0.32 : 0.37, 0.14, 12),
    accentMat,
  );
  shoulderMantle.position.y = 1.35;
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.38), accentMat);
  sash.position.set(0.08, 1.06, 0.02);

  // Articulated Arms & Boots for natural NPC walk/craft animation
  const armOffset = isFemale ? 0.27 : 0.31;
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.48, 10), robeMat);
  armL.position.set(-armOffset, 1.12, 0.04);
  armL.rotation.z = 0.16;
  const armR = armL.clone();
  armR.position.x = armOffset;
  armR.rotation.z = -0.16;

  // Head + facial detail + hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.y = 1.6;
  const hairColorMat = new THREE.MeshStandardMaterial({
    color: isFemale ? (npc.id.includes('clara') ? '#f8fafc' : '#581c87') : '#1e293b',
    roughness: 0.72,
  });
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairColorMat,
  );
  hairCrown.position.y = 1.62;
  g.add(hairCrown);
  if (isFemale) {
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.12), hairColorMat);
    hairBack.position.set(0, 1.44, -0.16);
    g.add(hairBack);
  }
  const npcEyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  const nEyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 0.02), npcEyeMat);
  nEyeL.position.set(-0.07, 1.62, 0.2);
  const nEyeR = nEyeL.clone();
  nEyeR.position.x = 0.07;

  // Role props & headwear
  if (npc.role === 'Scholar' || npc.role === 'QuestGiver') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 10), robeMat);
    hat.position.y = 1.84;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), accentMat);
    orb.position.set(0.4, 1.48, 0.22);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.55, 8), accentMat);
    staff.position.set(0.4, 0.78, 0.22);
    g.add(hat, orb, staff);
  } else if (npc.role === 'Guard' || npc.role === 'Armorer') {
    const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.26, 12), accentMat);
    helm.position.y = 1.68;
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.52), accentMat);
    shield.position.set(-0.38, 1.06, 0.16);
    g.add(helm, shield);
  } else if (npc.role === 'Blacksmith' || npc.role === 'Mason') {
    const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.18), accentMat);
    hammer.position.set(0.06, -0.22, 0.22);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 8), robeMat);
    handle.position.set(0.06, -0.15, 0.12);
    armR.add(hammer, handle);
  } else if (npc.role === 'Farmer') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.46, 0.06, 16), accentMat);
    brim.position.y = 1.77;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.18, 12), accentMat);
    hatTop.position.y = 1.86;
    const hoe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.25, 8), accentMat);
    hoe.position.set(0.06, -0.1, 0.12);
    armR.add(hoe);
    g.add(brim, hatTop);
  } else {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 16), accentMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 1.75;
    g.add(crown);
  }

  // Quest/Interact Halo Floating Diamond
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), accentMat);
  marker.position.y = 2.42;
  marker.name = 'npc_marker';

  g.userData.armL = armL;
  g.userData.armR = armR;
  g.userData.head = head;
  g.userData.skirt = skirt;

  g.add(skirt, torso, shoulderMantle, sash, armL, armR, head, nEyeL, nEyeR, marker, makeContactShadow(shadowTex, 0.75));
  g.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && m.geometry.type !== 'CircleGeometry') {
      m.castShadow = true;
    }
  });
  return g;
}

export function buildFarmPlotMesh(
  plot: FarmPlotState,
  soilTex?: THREE.Texture,
  woodTex?: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x855e42,
    map: woodTex ?? null,
    roughness: 0.85,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: plot.water > 45 ? 0x5c3a21 : 0x8b6f56,
    map: soilTex ?? null,
    roughness: 0.92,
  });

  // Raised wooden planter box + tilled soil
  const border = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.24, 3.1), frameMat);
  border.position.y = 0.12;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.28, 2.75), soilMat);
  soil.position.y = 0.13;
  g.add(border, soil);

  if (plot.crop) {
    const cropColor =
      plot.crop === 'golden_wheat'
        ? 0xeab308
        : plot.crop === 'sunberry'
        ? 0xf97316
        : plot.crop === 'aether_herb'
        ? 0x34d399
        : 0xfde047;
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 });
    const fruitMat = new THREE.MeshStandardMaterial({
      color: cropColor,
      emissive: plot.stage === 3 ? cropColor : 0x000000,
      emissiveIntensity: plot.stage === 3 ? 0.55 : 0,
      roughness: 0.45,
    });
    const height = plot.stage === 0 ? 0.18 : plot.stage === 1 ? 0.36 : plot.stage === 2 ? 0.62 : 0.92;
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, height, 6), stemMat);
        stalk.position.set(c * 1.05, 0.25 + height * 0.5, r * 0.8);
        g.add(stalk);
        if (plot.stage >= 2) {
          const head = new THREE.Mesh(new THREE.OctahedronGeometry(plot.stage === 3 ? 0.2 : 0.12, 0), fruitMat);
          head.position.set(c * 1.05, 0.28 + height, r * 0.8);
          g.add(head);
        }
      }
    }
  }

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function buildEnemyRig(archetype: EnemyArchetype, shadowTex: THREE.Texture): {
  root: THREE.Group;
  body: THREE.Group;
  telegraphRing: THREE.Mesh;
  weakPoint: THREE.Mesh;
  isBoss: boolean;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const isBoss = archetype.startsWith('boss_');
  const scale = isBoss ? 2.45 : archetype === 'abyssal_sentinel' ? 1.35 : 1.0;

  let mainColor = '#4c1d95';
  let glowColor = '#c084fc';
  if (archetype === 'ember_acolyte' || archetype === 'boss_abyssal_dragon') {
    mainColor = '#7c2d12';
    glowColor = '#fb923c';
  } else if (archetype === 'frost_charger') {
    mainColor = '#0c4a6e';
    glowColor = '#38bdf8';
  } else if (archetype === 'boss_forest_guardian') {
    mainColor = '#14532d';
    glowColor = '#4ade80';
  } else if (archetype === 'boss_celestial_devourer') {
    mainColor = '#1e1b4b';
    glowColor = '#fde047';
  }

  const hullMat = new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.55, metalness: 0.45 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });

  // Primary silhouette
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42 * scale, 0.3 * scale, 1.05 * scale, 8),
    hullMat,
  );
  torso.position.y = 0.85 * scale;
  body.add(torso);

  // Secondary shoulder/wing/plate silhouettes
  const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 0.42 * scale, 0.36 * scale), armorMat);
  shoulderL.position.set(-0.52 * scale, 1.25 * scale, 0);
  shoulderL.rotation.z = 0.25;
  const shoulderR = shoulderL.clone();
  shoulderR.position.x = 0.52 * scale;
  shoulderR.rotation.z = -0.25;
  body.add(shoulderL, shoulderR);

  // Head / Helm
  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.28 * scale, 0), armorMat);
  head.position.y = 1.62 * scale;
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.42 * scale, 6), glowMat);
  hornL.position.set(-0.22 * scale, 1.85 * scale, 0);
  hornL.rotation.z = 0.35;
  const hornR = hornL.clone();
  hornR.position.x = 0.22 * scale;
  hornR.rotation.z = -0.35;
  body.add(head, hornL, hornR);

  // Glowing Weak Point Core
  const weakPoint = new THREE.Mesh(new THREE.OctahedronGeometry(0.18 * scale, 1), glowMat);
  weakPoint.position.set(0, 1.0 * scale, 0.38 * scale);
  body.add(weakPoint);

  // Archetype specific weaponry/silhouette
  if (isBoss || archetype === 'abyssal_sentinel') {
    const greatsword = buildWeaponMesh('greatsword', glowColor);
    greatsword.scale.setScalar(scale * 0.9);
    greatsword.position.set(0.65 * scale, 0.8 * scale, 0.35 * scale);
    greatsword.rotation.x = Math.PI * 0.42;
    body.add(greatsword);
  } else if (archetype === 'ember_acolyte') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 20), glowMat);
    halo.position.set(0, 1.5, -0.25);
    body.add(halo);
  }

  // Telegraph ring on ground (hidden until charging/boss AoE windup)
  const teleMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1 * scale, 1.45 * scale, 32),
    teleMat,
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.04;
  root.add(telegraphRing);

  const shadow = makeContactShadow(shadowTex, 0.85 * scale);
  root.add(shadow);

  body.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) c.castShadow = true;
  });

  return { root, body, telegraphRing, weakPoint, isBoss };
}

export function buildMountVehicleRig(type: MountVehicleType, shadowTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.82,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });
  const suvCoatMat = new THREE.MeshPhysicalMaterial({
    color: 0x2f3b3c,
    metalness: 0.62,
    roughness: 0.34,
    clearcoat: 0.65,
  });
  const speedRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xc81e1e,
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 1.0,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c468, metalness: 0.9, roughness: 0.22 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1628,
    metalness: 0.15,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.72,
  });
  const glowCyan = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.2,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 0.25,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.85,
  });

  const wheels: THREE.Object3D[] = [];
  const frontKnuckles: THREE.Object3D[] = [];
  const afterburners: THREE.Object3D[] = [];

  if (type === 'omega_suv_4x4') {
    // Rugged 4x4 Off-Road SUV inspired by reference image #3 (roof rack, spare wheel, red jerrycan, fenders, glowing taillights)
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 4.35), suvCoatMat);
    lowerBody.position.set(0, 0.82, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.28, 1.3), suvCoatMat);
    hood.position.set(0, 1.2, 1.46);
    const cabin = new THREE.Group();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 2.2), suvCoatMat);
    roof.position.set(0, 1.92, -0.22);
    cabin.add(roof);
    for (const [px, pz] of [
      [-0.86, 0.78],
      [0.86, 0.78],
      [-0.86, -1.24],
      [0.86, -1.24],
    ]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.12), suvCoatMat);
      pillar.position.set(px, 1.5, pz);
      cabin.add(pillar);
    }
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.26, 0.36), darkTrimMat);
    dash.position.set(0, 1.18, 0.68);
    const seatL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.52), darkTrimMat);
    seatL.position.set(-0.44, 1.18, -0.05);
    const seatR = seatL.clone();
    seatR.position.x = 0.44;
    cabin.add(dash, seatL, seatR);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.56, 2.02), glassMat);
    windshield.position.set(0, 1.54, -0.2);

    // Steel Roof Rack + Crossbars
    const rackL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.35), darkTrimMat);
    rackL.position.set(-0.84, 2.02, -0.22);
    const rackR = rackL.clone();
    rackR.position.x = 0.84;
    const rackFront = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.08), darkTrimMat);
    rackFront.position.set(0, 2.02, 0.92);
    const rackRear = rackFront.clone();
    rackRear.position.z = -1.36;

    // Front Bullbar + LED Headlights + Rear C-Shape Taillights
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.34), darkTrimMat);
    bumperF.position.set(0, 0.58, 2.22);
    const bumperR = bumperF.clone();
    bumperR.position.z = -2.22;
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.1), headlightMat);
    headL.position.set(-0.72, 0.96, 2.18);
    const headR = headL.clone();
    headR.position.x = 0.72;
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.1), taillightMat);
    tailL.position.set(-0.82, 0.96, -2.18);
    const tailR = tailL.clone();
    tailR.position.x = 0.82;

    // Rear Spare Off-Road Tire + Red Jerrycan
    const spareTire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.44, 0.44, 0.28, 16).rotateX(Math.PI / 2),
      darkTrimMat,
    );
    spareTire.position.set(-0.28, 1.12, -2.28);
    const jerryCan = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.44, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }),
    );
    jerryCan.position.set(0.45, 1.06, -2.25);

    // Animated Left Driver Door Pivot + Interior Steering Wheel
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.98, 1.02, 0.65);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 1.02), suvCoatMat);
    doorPanel.position.set(0, 0, -0.5);
    const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.18), darkTrimMat);
    doorHandle.position.set(-0.02, 0.12, -0.82);
    doorPivot.add(doorPanel, doorHandle);

    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 14), darkTrimMat);
    steerWheel.position.set(-0.46, 1.32, 0.56);
    steerWheel.rotation.x = 0.45;

    g.add(
      lowerBody,
      hood,
      cabin,
      windshield,
      rackL,
      rackR,
      rackFront,
      rackRear,
      bumperF,
      bumperR,
      headL,
      headR,
      tailL,
      tailR,
      spareTire,
      jerryCan,
      doorPivot,
      steerWheel,
    );

    // 4 Rugged Off-Road Wheels with Knuckles
    const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const suvWheelPos: [number, number, number, boolean][] = [
      [-1.06, 0.46, 1.38, true],
      [1.06, 0.46, 1.38, true],
      [-1.06, 0.46, -1.34, false],
      [1.06, 0.46, -1.34, false],
    ];
    suvWheelPos.forEach(([wx, wy, wz, isFront]) => {
      const knuckle = new THREE.Group();
      knuckle.position.set(wx, wy, wz);
      const wheelGrp = new THREE.Group();
      const tire = new THREE.Mesh(wheelGeo, darkTrimMat);
      const rim = new THREE.Mesh(rimGeo, goldMat);
      wheelGrp.add(tire, rim);
      knuckle.add(wheelGrp);
      g.add(knuckle);
      wheels.push(wheelGrp);
      if (isFront) frontKnuckles.push(knuckle);
    });

    g.userData.doorPivot = doorPivot;
    g.userData.headlightMat = headlightMat;
    g.userData.taillightMat = taillightMat;
  } else if (type === 'omega_m4_coupe') {
    // Original BMW M4-inspired Celestial Sports Coupe (zero unlicensed logos)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.52, 4.18), bodyMat);
    chassis.position.y = 0.56;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.44, 1.88), glassMat);
    cabin.position.set(0, 1.0, -0.2);
    const grilleL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), glowCyan);
    grilleL.position.set(-0.24, 0.56, 2.1);
    const grilleR = grilleL.clone();
    grilleR.position.x = 0.24;
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.08), headlightMat);
    headL.position.set(-0.68, 0.62, 2.09);
    const headR = headL.clone();
    headR.position.x = 0.68;
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.08), taillightMat);
    tailL.position.set(-0.66, 0.65, -2.1);
    const tailR = tailL.clone();
    tailR.position.x = 0.66;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.06, 0.34), goldMat);
    wing.position.set(0, 1.06, -1.94);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.96, 0.58, 0.55);
    const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 1.15), bodyMat);
    doorMesh.position.set(0, 0, -0.58);
    doorPivot.add(doorMesh);

    g.add(chassis, cabin, grilleL, grilleR, headL, headR, tailL, tailR, wing, doorPivot);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10);
    rimGeo.rotateZ(Math.PI / 2);
    const positions: [number, number, number, boolean][] = [
      [-0.96, 0.36, 1.3, true],
      [0.96, 0.36, 1.3, true],
      [-0.96, 0.36, -1.3, false],
      [0.96, 0.36, -1.3, false],
    ];
    positions.forEach(([x, y, z, isFront]) => {
      const knuckle = new THREE.Group();
      knuckle.position.set(x, y, z);
      const wheelGrp = new THREE.Group();
      const w = new THREE.Mesh(wheelGeo, darkTrimMat);
      const rim = new THREE.Mesh(rimGeo, goldMat);
      wheelGrp.add(w, rim);
      knuckle.add(wheelGrp);
      g.add(knuckle);
      wheels.push(wheelGrp);
      if (isFront) frontKnuckles.push(knuckle);
    });
    g.userData.doorPivot = doorPivot;
    g.userData.headlightMat = headlightMat;
    g.userData.taillightMat = taillightMat;
  } else if (type === 'aether_moto') {
    // Strider R-9 Sport Motorcycle
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 1.45), bodyMat);
    frame.position.set(0, 0.62, 0);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.68), speedRedMat);
    tank.position.set(0, 0.88, 0.26);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.65), darkTrimMat);
    seat.position.set(0, 0.84, -0.34);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.4), taillightMat);
    tail.position.set(0, 0.82, -0.86);

    const frontFork = new THREE.Group();
    frontFork.position.set(0, 0.62, 0.68);
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.82, 8), goldMat);
    forkL.position.set(-0.14, -0.05, 0.14);
    forkL.rotation.x = 0.36;
    const forkR = forkL.clone();
    forkR.position.x = 0.14;
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8).rotateZ(Math.PI / 2), darkTrimMat);
    handlebar.position.set(0, 0.42, -0.05);
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.32), speedRedMat);
    fairing.position.set(0, 0.28, 0.15);
    const headLight = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), headlightMat);
    headLight.position.set(0, 0.24, 0.32);

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.16, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.18, 10);
    rimGeo.rotateZ(Math.PI / 2);

    const frontWheelGrp = new THREE.Group();
    frontWheelGrp.position.set(0, -0.28, 0.28);
    frontWheelGrp.add(new THREE.Mesh(wheelGeo, darkTrimMat), new THREE.Mesh(rimGeo, goldMat));
    frontFork.add(forkL, forkR, handlebar, fairing, headLight, frontWheelGrp);

    const rearWheelGrp = new THREE.Group();
    rearWheelGrp.position.set(0, 0.34, -0.82);
    rearWheelGrp.add(new THREE.Mesh(wheelGeo, darkTrimMat), new THREE.Mesh(rimGeo, goldMat));

    g.add(frame, tank, seat, tail, frontFork, rearWheelGrp);
    wheels.push(frontWheelGrp, rearWheelGrp);
    frontKnuckles.push(frontFork);
    g.userData.headlightMat = headlightMat;
    g.userData.taillightMat = taillightMat;
  } else if (type === 'storm_jet') {
    // Supersonic F-9 Strike Jet inspired by reference image #3 (swept delta wings, twin vertical tails, glass canopy, afterburner)
    const fuselageMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.72,
      roughness: 0.28,
      clearcoat: 0.5,
    });
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 5.2, 12).rotateX(Math.PI / 2), fuselageMat);
    fuselage.position.set(0, 1.05, 0);
    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.85, 12).rotateX(Math.PI / 2), darkTrimMat);
    noseCone.position.set(0, 1.05, 3.5);

    const deltaWing = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 2.2), fuselageMat);
    deltaWing.position.set(0, 1.02, -0.45);
    const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.4), speedRedMat);
    wingTipL.position.set(-2.82, 1.02, -0.55);
    const wingTipR = wingTipL.clone();
    wingTipR.position.x = 2.82;

    const tailFinL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 1.1), darkTrimMat);
    tailFinL.position.set(-0.58, 1.72, -2.0);
    tailFinL.rotation.z = 0.22;
    const tailFinR = tailFinL.clone();
    tailFinR.position.x = 0.58;
    tailFinR.rotation.z = -0.22;
    const elevL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 0.85), fuselageMat);
    elevL.position.set(0, 1.0, -2.15);

    // Opening Glass Canopy Pivot + Pilot HUD cockpit
    const canopyPivot = new THREE.Group();
    canopyPivot.position.set(0, 1.38, 0.25);
    const canopyDome = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.25, 6, 12).rotateX(Math.PI / 2), glassMat);
    canopyDome.position.set(0, 0.14, 0.72);
    canopyPivot.add(canopyDome);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.45), darkTrimMat);
    seat.position.set(0, 1.15, 0.75);

    // Twin Afterburner Flame Cones
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.9,
    });
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.65, 12).rotateX(Math.PI / 2), darkTrimMat);
    nozzle.position.set(0, 1.05, -2.75);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.9, 10).rotateX(-Math.PI / 2), flameMat);
    flame.position.set(0, 1.05, -3.75);
    afterburners.push(flame);

    // Landing Gear Skids
    const gearF = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 10).rotateZ(Math.PI / 2), darkTrimMat);
    gearF.position.set(0, 0.24, 1.85);
    const gearL = gearF.clone();
    gearL.position.set(-0.95, 0.24, -0.55);
    const gearR = gearF.clone();
    gearR.position.set(0.95, 0.24, -0.55);

    g.add(
      fuselage,
      noseCone,
      deltaWing,
      wingTipL,
      wingTipR,
      tailFinL,
      tailFinR,
      elevL,
      canopyPivot,
      seat,
      nozzle,
      flame,
      gearF,
      gearL,
      gearR,
    );
    g.userData.doorPivot = canopyPivot;
  } else if (type === 'wave_speedboat') {
    // Riptide Red/White V-Hull Speedboat inspired by reference image #3
    const whiteTrim = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.9 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 4.1), speedRedMat);
    hull.position.set(0, 0.42, -0.2);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.65, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), speedRedMat);
    bow.scale.set(1.16, 0.56, 1);
    bow.position.set(0, 0.44, 2.38);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 3.1), whiteTrim);
    deck.position.set(0, 0.74, -0.15);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.36, 0.55), glassMat);
    windshield.position.set(0, 0.98, 0.86);
    windshield.rotation.x = -0.35;
    const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 6, 14, Math.PI), darkTrimMat);
    canopyArch.position.set(0, 0.9, -0.65);
    const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 12), darkTrimMat);
    helmWheel.position.set(-0.36, 0.98, 0.48);
    const outboard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.48), darkTrimMat);
    outboard.position.set(0, 0.56, -2.35);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), goldMat);
    prop.position.set(0, 0.12, -2.6);
    wheels.push(prop);

    g.add(hull, bow, deck, windshield, canopyArch, helmWheel, outboard, prop);
  } else if (type === 'flying_sword') {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 3.2), glowCyan);
    blade.position.y = 0.55;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.22), goldMat);
    guard.position.set(0, 0.56, -1.1);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
    pommel.position.set(0, 0.56, -1.65);
    g.add(blade, guard, pommel);
  } else if (type === 'horse' || type === 'dragon') {
    const isDragon = type === 'dragon';
    const coat = new THREE.MeshStandardMaterial({ color: isDragon ? 0x1e3a8a : 0x78350f, roughness: 0.65 });
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 1.9), coat);
    barrel.position.y = 1.05;
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.85, 0.42), coat);
    neck.position.set(0, 1.55, 0.85);
    neck.rotation.x = 0.35;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.65), isDragon ? goldMat : coat);
    head.position.set(0, 1.9, 1.18);
    g.add(barrel, neck, head);
    for (const [lx, lz] of [
      [-0.25, 0.65],
      [0.25, 0.65],
      [-0.25, -0.65],
      [0.25, -0.65],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.85, 8), coat);
      leg.position.set(lx, 0.42, lz);
      g.add(leg);
    }
    if (isDragon) {
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.95), glowCyan);
      wingL.position.set(-1.25, 1.45, 0.1);
      wingL.rotation.z = 0.22;
      const wingR = wingL.clone();
      wingR.position.x = 1.25;
      wingR.rotation.z = -0.22;
      g.add(wingL, wingR);
      g.userData.wingL = wingL;
      g.userData.wingR = wingR;
    }
  } else {
    // astral_skiff or sky_galleon
    const hull = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.0, 6).rotateX(Math.PI / 2), bodyMat);
    hull.scale.set(1, 0.45, 1);
    hull.position.y = 0.48;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 2.5), goldMat);
    deck.position.set(0, 0.75, -0.2);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), goldMat);
    mast.position.set(0, 1.8, 0.1);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.4), glowCyan);
    sail.material.side = THREE.DoubleSide;
    sail.position.set(0, 1.95, 0.14);
    g.add(hull, deck, mast, sail);
  }

  g.userData.wheels = wheels;
  g.userData.frontKnuckles = frontKnuckles;
  g.userData.afterburners = afterburners;
  g.add(makeContactShadow(shadowTex, 1.55));
  g.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && m.geometry.type !== 'CircleGeometry') m.castShadow = true;
  });
  return g;
}

export function buildSuspensionBridgeMesh(
  woodTex: THREE.Texture,
  stoneTex: THREE.Texture,
  metalTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const rustSteelMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    map: metalTex,
    roughness: 0.48,
    metalness: 0.68,
  });
  const deckWoodMat = new THREE.MeshStandardMaterial({
    color: 0xa16207,
    map: woodTex,
    roughness: 0.78,
  });
  const pierMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    map: stoneTex,
    roughness: 0.85,
  });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });

  // Segmented arched roadbed over z = 16..41
  const segments = 14;
  const zMin = 16;
  const zMax = 41;
  const dz = (zMax - zMin) / segments;
  for (let i = 0; i < segments; i++) {
    const t = (i + 0.5) / segments;
    const z = zMin + (i + 0.5) * dz;
    const y = 2.35 + Math.sin(t * Math.PI) * 1.05;
    const nextY = 2.35 + Math.sin(((i + 1) / segments) * Math.PI) * 1.05;
    const prevY = 2.35 + Math.sin((i / segments) * Math.PI) * 1.05;
    const slope = Math.atan2(nextY - prevY, dz);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.34, dz + 0.14), deckWoodMat);
    plank.position.set(0, y - 0.16, z);
    plank.rotation.x = -slope;
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, dz + 0.14), rustSteelMat);
    railL.position.set(-4.95, y + 0.45, z);
    railL.rotation.x = -slope;
    const railR = railL.clone();
    railR.position.x = 4.95;
    g.add(plank, railL, railR);
  }

  // Twin Suspension Towers & Stone Piers
  for (const tz of [21, 36]) {
    for (const tx of [-5.1, 5.1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 1.8), pierMat);
      pier.position.set(tx, 0.2, tz);
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.68, 8.8, 0.72), rustSteelMat);
      pylon.position.set(tx, 6.4, tz);
      g.add(pier, pylon);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.62, 0.68), rustSteelMat);
    crossBeam.position.set(0, 10.1, tz);
    g.add(crossBeam);
  }

  // Main Catenery Suspension Cables (Left & Right)
  for (const cx of [-5.1, 5.1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx, 3.1, 15.5),
      new THREE.Vector3(cx, 10.6, 21),
      new THREE.Vector3(cx, 5.2, 28.5),
      new THREE.Vector3(cx, 10.6, 36),
      new THREE.Vector3(cx, 3.1, 41.5),
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.11, 6, false), cableMat);
    g.add(cable);
  }

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function buildRiverDockMesh(woodTex: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x855e42, map: woodTex, roughness: 0.85 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 });
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.4 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.35, 8.2), woodMat);
  deck.position.set(16, -0.62, 30);
  g.add(deck);

  for (const [px, pz] of [
    [11.4, 26.4],
    [20.6, 26.4],
    [11.4, 33.6],
    [20.6, 33.6],
  ]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.2, 8), woodMat);
    piling.position.set(px, -1.0, pz);
    g.add(piling);
  }

  // Harbor Lantern Post
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.8, 8), woodMat);
  post.position.set(20.2, 0.9, 33.2);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.32), lanternMat);
  lantern.position.set(20.2, 2.35, 33.2);
  const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.65, 8), ropeMat);
  bollard.position.set(20.4, -0.2, 27.2);
  g.add(post, lantern, bollard);

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function buildWorldInteractablePropMesh(
  kind: 'door' | 'chair' | 'bed',
  woodTex: THREE.Texture,
  stoneTex: THREE.Texture,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, map: woodTex, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c468, metalness: 0.85, roughness: 0.25 });
  const clothMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, map: stoneTex, roughness: 0.85 });

  if (kind === 'door') {
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.7, 0.36), stoneMat);
    frameL.position.set(-0.78, 1.35, 0);
    const frameR = frameL.clone();
    frameR.position.x = 0.78;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 0.38), stoneMat);
    lintel.position.set(0, 2.75, 0);
    const innBackWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.28), stoneMat);
    innBackWall.position.set(0, 1.4, -2.6);
    const innSideL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.8, 2.6), woodMat);
    innSideL.position.set(-1.46, 1.4, -1.3);
    const innSideR = innSideL.clone();
    innSideR.position.x = 1.46;
    const innRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.35, 4).rotateY(Math.PI / 4), clothMat);
    innRoof.position.set(0, 3.45, -1.3);
    const doorPivot = new THREE.Group();
    doorPivot.name = 'door_pivot';
    doorPivot.position.set(-0.62, 0, 0);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.52, 0.12), woodMat);
    leaf.position.set(0.62, 1.26, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), goldMat);
    knob.position.set(1.08, 1.18, 0.08);
    doorPivot.add(leaf, knob);
    g.add(frameL, frameR, lintel, innBackWall, innSideL, innSideR, innRoof, doorPivot);
    g.userData.doorPivot = doorPivot;
  } else if (kind === 'chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.62), woodMat);
    seat.position.set(0, 0.52, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.12), woodMat);
    back.position.set(0, 0.82, -0.26);
    for (const lx of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.54), woodMat);
      leg.position.set(lx, 0.26, 0);
      g.add(leg);
    }
    g.add(seat, back);
  } else {
    // bed
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 2.35), woodMat);
    frame.position.set(0, 0.24, 0);
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 2.15), clothMat);
    mattress.position.set(0, 0.52, 0.02);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
    );
    pillow.position.set(0, 0.68, -0.78);
    g.add(frame, mattress, pillow);
  }

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function buildPetMesh(pet: PetType): THREE.Group {
  const g = new THREE.Group();
  const color = pet === 'ember_drake' ? '#f97316' : pet === 'celestial_owl' ? '#e8c468' : '#38bdf8';
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.25 });
  const glowMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: color, emissiveIntensity: 0.9 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bodyMat);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), bodyMat);
  head.position.set(0, 0.22, 0.18);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 5), glowMat);
  earL.position.set(-0.1, 0.38, 0.18);
  const earR = earL.clone();
  earR.position.x = 0.1;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 7), glowMat);
  tail.position.set(0, 0.08, -0.28);
  tail.rotation.x = -0.8;
  g.add(body, head, earL, earR, tail);
  return g;
}

export function buildOffHandItemMesh(kind: 'shield' | 'blade' | 'lantern' | 'pistol' | 'tool'): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c468, metalness: 0.85, roughness: 0.25 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  if (kind === 'shield') {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.52), steelMat);
    const boss = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), cyanMat);
    boss.position.set(-0.07, 0, 0);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.08), goldMat);
    g.add(plate, boss, rim);
  } else if (kind === 'lantern') {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.28, 6), goldMat);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), cyanMat);
    g.add(frame, core);
  } else if (kind === 'pistol') {
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.45), steelMat);
    barrel.position.set(0, 0.08, 0.2);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.22), cyanMat);
    glow.position.set(0, 0.1, 0.22);
    g.add(barrel, glow);
  } else if (kind === 'tool') {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), goldMat);
    handle.position.y = 0.35;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.08), steelMat);
    head.position.y = 0.72;
    g.add(handle, head);
  } else {
    return buildWeaponMesh('dagger', '#f472b6');
  }
  return g;
}

export function buildBuildingPiece(
  kind: BuildingPieceKind,
  woodTex: THREE.Texture,
  stoneTex: THREE.Texture,
  tier: 1 | 2 | 3 = 1,
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    color: tier === 2 ? 0xdbeafe : tier === 3 ? 0xfef3c7 : 0xffffff,
    roughness: tier === 3 ? 0.45 : 0.78,
    metalness: tier === 3 ? 0.35 : 0.05,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: tier === 2 ? 0x94a3b8 : tier === 3 ? 0xe2e8f0 : 0xffffff,
    roughness: tier === 3 ? 0.4 : 0.85,
    metalness: tier >= 2 ? 0.3 : 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: tier === 3 ? 0xfde047 : 0xe8c468,
    emissive: tier === 3 ? 0xd97706 : 0x000000,
    emissiveIntensity: tier === 3 ? 0.4 : 0,
    metalness: 0.82,
    roughness: 0.22,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.55,
    roughness: 0.1,
    metalness: 0.1,
  });

  if (kind === 'wood_wall' || kind === 'stone_wall') {
    const mat = kind === 'stone_wall' || tier >= 2 ? stoneMat : woodMat;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.36), mat);
    panel.position.y = 1.4;
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.0, 0.48), tier === 3 ? goldMat : stoneMat);
    postL.position.set(-1.55, 1.5, 0);
    const postR = postL.clone();
    postR.position.x = 1.55;
    g.add(panel, postL, postR);
  } else if (kind === 'glass_wall') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.36), tier >= 2 ? stoneMat : woodMat);
    base.position.y = 0.4;
    const pane = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.7, 0.12), glassMat);
    pane.position.y = 1.65;
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 0.38), tier === 3 ? goldMat : woodMat);
    topBeam.position.y = 2.68;
    g.add(base, pane, topBeam);
  } else if (kind === 'doorway') {
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.8, 0.4), tier >= 2 ? stoneMat : woodMat);
    leftPillar.position.set(-1.18, 1.4, 0);
    const rightPillar = leftPillar.clone();
    rightPillar.position.x = 1.18;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 0.42), tier === 3 ? goldMat : stoneMat);
    lintel.position.y = 2.55;
    g.add(leftPillar, rightPillar, lintel);
  } else if (kind === 'wood_floor') {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 3.4), tier >= 2 ? stoneMat : woodMat);
    deck.position.y = 0.12;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 3.5), tier === 3 ? goldMat : stoneMat);
    trim.position.y = 0.05;
    g.add(deck, trim);
  } else if (kind === 'slate_roof') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.45, 4), stoneMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.75;
    const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
    cap.position.y = 1.55;
    g.add(roof, cap);
  } else if (kind === 'watchtower') {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 3.6, 8), tier >= 2 ? stoneMat : woodMat);
    col.position.y = 1.8;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), tier === 3 ? goldMat : stoneMat);
    cap.position.y = 3.6;
    g.add(col, cap);
  } else if (kind === 'stone_stairs') {
    for (let s = 0; s < 4; s++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.35, 0.8), tier === 3 ? goldMat : stoneMat);
      step.position.set(0, 0.18 + s * 0.35, -1.0 + s * 0.68);
      g.add(step);
    }
  } else if (kind === 'campfire') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), stoneMat);
      stone.position.set(Math.cos(a) * 0.65, 0.14, Math.sin(a) * 0.65);
      g.add(stone);
    }
    const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.0, 8), woodMat);
    log1.rotation.z = Math.PI / 2;
    log1.position.y = 0.16;
    const log2 = log1.clone();
    log2.rotation.y = Math.PI / 2;
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.78, 7),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.5 }),
    );
    flame.position.y = 0.48;
    g.add(log1, log2, flame);
  } else if (kind === 'aether_beacon') {
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 1.2, 6), stoneMat);
    ped.position.y = 0.6;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.6 }),
    );
    gem.position.y = 1.9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.06, 8, 20), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.9;
    g.add(ped, gem, ring);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.85), tier >= 2 ? stoneMat : woodMat);
    box.position.y = 0.425;
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 0.9), goldMat);
    band.position.y = 0.55;
    g.add(box, band);
  }

  if (tier >= 2) {
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldMat);
    badge.position.set(0, 2.95, 0);
    g.add(badge);
  }

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}

export function buildVillageHouseMesh(
  roofColor: number,
  woodTex: THREE.Texture,
  stoneTex: THREE.Texture,
  twoStory = false,
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xffffff, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2d5c3, roughness: 0.88 });
  const timberMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xd9c2a3, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.72, metalness: 0.08 });
  const glowWindowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const w = twoStory ? 7.4 : 5.8;
  const d = twoStory ? 6.2 : 5.0;
  const wallH = twoStory ? 5.2 : 3.2;

  // Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), stoneMat);
  plinth.position.y = 0.275;
  g.add(plinth);

  // Main plaster body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
  body.position.y = 0.55 + wallH * 0.5;
  g.add(body);

  // Corner timber beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH + 0.1, 0.32), timberMat);
      post.position.set(sx * (w * 0.5 - 0.1), 0.55 + wallH * 0.5, sz * (d * 0.5 - 0.1));
      g.add(post);
    }
  }

  // Front oak door + porch beam
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.14), timberMat);
  door.position.set(0, 1.6, d * 0.5 + 0.04);
  const stoop = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 1.05), stoneMat);
  stoop.position.set(0, 0.12, d * 0.5 + 0.52);
  g.add(door, stoop);

  // Warm glowing casement windows
  for (const wx of [-w * 0.28, w * 0.28]) {
    const winF = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 0.12), glowWindowMat);
    winF.position.set(wx, 2.25, d * 0.5 + 0.04);
    const winB = winF.clone();
    winB.position.z = -d * 0.5 - 0.04;
    g.add(winF, winB);
    if (twoStory) {
      const win2 = winF.clone();
      win2.position.y = 4.35;
      g.add(win2);
    }
  }

  // Pitched 4-sided overhanging roof + stone chimney
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.6, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.55 + wallH + 1.25;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.75, 2.4, 0.75), stoneMat);
  chimney.position.set(w * 0.28, 0.55 + wallH + 1.3, -d * 0.22);
  g.add(roof, chimney);

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return g;
}
