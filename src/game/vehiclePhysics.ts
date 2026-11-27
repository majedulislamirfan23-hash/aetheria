import type { MountVehicleType } from './types';
import { WATER_LEVEL, getSupportHeightAt, waterDepthAt } from './worldMath';

export type VehicleDomain = 'none' | 'ground_car' | 'ground_moto' | 'watercraft' | 'aircraft' | 'mount_flight';

export interface VehiclePhysicsSpec {
  domain: VehicleDomain;
  maxForwardSpeed: number;
  maxReverseSpeed: number;
  acceleration: number;
  brakeDecel: number;
  drag: number;
  turnRate: number;
  leanScale: number;
  seatHeightOffset: number;
}

export function getVehiclePhysicsSpec(kind: MountVehicleType): VehiclePhysicsSpec {
  switch (kind) {
    case 'omega_m4_coupe':
      return {
        domain: 'ground_car',
        maxForwardSpeed: 31,
        maxReverseSpeed: 10.5,
        acceleration: 24,
        brakeDecel: 34,
        drag: 5.5,
        turnRate: 2.35,
        leanScale: 0.14,
        seatHeightOffset: -0.04,
      };
    case 'omega_suv_4x4':
      return {
        domain: 'ground_car',
        maxForwardSpeed: 26,
        maxReverseSpeed: 9.5,
        acceleration: 21,
        brakeDecel: 30,
        drag: 6.0,
        turnRate: 2.1,
        leanScale: 0.18,
        seatHeightOffset: 0.08,
      };
    case 'aether_moto':
      return {
        domain: 'ground_moto',
        maxForwardSpeed: 29,
        maxReverseSpeed: 5.0,
        acceleration: 28,
        brakeDecel: 36,
        drag: 4.8,
        turnRate: 2.85,
        leanScale: 0.44,
        seatHeightOffset: 0.36,
      };
    case 'wave_speedboat':
      return {
        domain: 'watercraft',
        maxForwardSpeed: 24,
        maxReverseSpeed: 7.5,
        acceleration: 18,
        brakeDecel: 22,
        drag: 3.4,
        turnRate: 1.95,
        leanScale: 0.24,
        seatHeightOffset: 0.26,
      };
    case 'astral_skiff':
      return {
        domain: 'watercraft',
        maxForwardSpeed: 18,
        maxReverseSpeed: 6.0,
        acceleration: 14,
        brakeDecel: 18,
        drag: 3.2,
        turnRate: 1.85,
        leanScale: 0.18,
        seatHeightOffset: 0.22,
      };
    case 'storm_jet':
      return {
        domain: 'aircraft',
        maxForwardSpeed: 42,
        maxReverseSpeed: 3.5,
        acceleration: 26,
        brakeDecel: 22,
        drag: 2.6,
        turnRate: 1.9,
        leanScale: 0.55,
        seatHeightOffset: 0.44,
      };
    case 'sky_galleon':
      return {
        domain: 'mount_flight',
        maxForwardSpeed: 24,
        maxReverseSpeed: 6.0,
        acceleration: 16,
        brakeDecel: 18,
        drag: 3.8,
        turnRate: 1.4,
        leanScale: 0.16,
        seatHeightOffset: 0.85,
      };
    case 'dragon':
      return {
        domain: 'mount_flight',
        maxForwardSpeed: 25,
        maxReverseSpeed: 0,
        acceleration: 18,
        brakeDecel: 16,
        drag: 4.0,
        turnRate: 2.0,
        leanScale: 0.35,
        seatHeightOffset: 0.68,
      };
    case 'flying_sword':
      return {
        domain: 'mount_flight',
        maxForwardSpeed: 22,
        maxReverseSpeed: 0,
        acceleration: 20,
        brakeDecel: 18,
        drag: 4.5,
        turnRate: 2.5,
        leanScale: 0.32,
        seatHeightOffset: 0.6,
      };
    case 'horse':
      return {
        domain: 'ground_moto',
        maxForwardSpeed: 17.5,
        maxReverseSpeed: 3.5,
        acceleration: 18,
        brakeDecel: 24,
        drag: 6.5,
        turnRate: 2.4,
        leanScale: 0.22,
        seatHeightOffset: 0.66,
      };
    default:
      return {
        domain: 'none',
        maxForwardSpeed: 9,
        maxReverseSpeed: 5,
        acceleration: 16,
        brakeDecel: 20,
        drag: 8,
        turnRate: 2.4,
        leanScale: 0,
        seatHeightOffset: 0,
      };
  }
}

export function normalizeAngle(a: number): number {
  let out = a;
  while (out > Math.PI) out -= Math.PI * 2;
  while (out < -Math.PI) out += Math.PI * 2;
  return out;
}

export interface GroundVehicleStepInput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  throttle: number; // +1 forward, -1 brake/reverse, 0 coast
  steer: number; // -1 right, +1 left (A = +1 left, D = -1 right)
  boost: boolean;
  dt: number;
  kind: MountVehicleType;
}

export interface GroundVehicleStepResult {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  roll: number;
  pitch: number;
  wheelSpinDelta: number;
  isReversing: boolean;
  isBraking: boolean;
}

/**
 * Pure ground vehicle step:
 * Preserves heading during braking/reverse (NO 180-degree snap/flip bug!).
 * Pressing S while moving forward brakes first, then cleanly reverses while steering inversely.
 */
export function stepGroundVehicle(input: GroundVehicleStepInput): GroundVehicleStepResult {
  const spec = getVehiclePhysicsSpec(input.kind);
  const dt = Math.min(0.05, Math.max(0.001, input.dt));
  let speed = input.speed;
  const maxFwd = spec.maxForwardSpeed * (input.boost ? 1.28 : 1);
  let isBraking = false;

  if (input.throttle > 0.05) {
    if (speed < -0.5) {
      isBraking = true;
      speed = Math.min(0, speed + spec.brakeDecel * dt);
    } else {
      speed = Math.min(maxFwd, speed + spec.acceleration * input.throttle * (input.boost ? 1.25 : 1) * dt);
    }
  } else if (input.throttle < -0.05) {
    if (speed > 0.5) {
      isBraking = true;
      speed = Math.max(0, speed - spec.brakeDecel * dt);
    } else {
      speed = Math.max(-spec.maxReverseSpeed, speed + spec.acceleration * 0.65 * input.throttle * dt);
    }
  } else {
    // Natural rolling resistance
    if (Math.abs(speed) < 0.08) {
      speed = 0;
    } else {
      const sign = Math.sign(speed);
      speed -= sign * Math.min(Math.abs(speed), spec.drag * dt);
    }
  }

  // Smooth front wheel steering angle
  const targetSteer = input.steer * 0.52;
  const steerAngle = input.steerAngle + (targetSteer - input.steerAngle) * Math.min(1, dt * 10);

  // Speed-coupled Ackermann turning (reverse turns in reverse direction like a real car)
  const speedRatio = Math.min(1, Math.abs(speed) / 5.5);
  const reverseSign = speed >= -0.05 ? 1 : -1;
  // Allow slight stationary dry-turn feedback if horse, otherwise require wheel roll
  const minTurnFactor = input.kind === 'horse' ? 0.45 : 0;
  const effectiveTurnFactor = Math.max(minTurnFactor, speedRatio);
  const yawDelta = input.steer * spec.turnRate * effectiveTurnFactor * reverseSign * dt;
  const yaw = normalizeAngle(input.yaw + yawDelta);

  const nx = input.x + Math.sin(yaw) * speed * dt;
  const nz = input.z + Math.cos(yaw) * speed * dt;

  // Compute terrain elevation & pitch/roll slope alignment
  const groundY = getSupportHeightAt(nx, input.y + 1.2, nz);
  const lookAhead = 1.4;
  const frontY = getSupportHeightAt(nx + Math.sin(yaw) * lookAhead, groundY + 1.5, nz + Math.cos(yaw) * lookAhead);
  const backY = getSupportHeightAt(nx - Math.sin(yaw) * lookAhead, groundY + 1.5, nz - Math.cos(yaw) * lookAhead);
  const pitch = Math.max(-0.45, Math.min(0.45, Math.atan2(backY - frontY, lookAhead * 2)));

  // Motorcycles lean into turns; cars/SUVs exhibit subtle body roll opposite the turn
  const leanDir = spec.domain === 'ground_moto' ? -1 : 0.35;
  const roll = Math.max(-0.48, Math.min(0.48, input.steer * speedRatio * spec.leanScale * leanDir));

  return {
    x: nx,
    y: groundY,
    z: nz,
    yaw,
    speed,
    steerAngle,
    roll,
    pitch,
    wheelSpinDelta: speed * dt * 2.2,
    isReversing: speed < -0.25,
    isBraking,
  };
}

export interface WatercraftStepInput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  throttle: number;
  steer: number;
  boost: boolean;
  time: number;
  dt: number;
  kind: MountVehicleType;
}

export interface WatercraftStepResult {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  pitch: number;
  roll: number;
  wakeIntensity: number;
  isOnWater: boolean;
}

export function stepWatercraft(input: WatercraftStepInput): WatercraftStepResult {
  const spec = getVehiclePhysicsSpec(input.kind);
  const dt = Math.min(0.05, Math.max(0.001, input.dt));
  const depth = waterDepthAt(input.x, input.z);
  const isOnWater = depth > 0.15;
  // Boat loses thrust quickly if beached on shallow land
  const surfaceFactor = isOnWater ? 1.0 : 0.28;

  let speed = input.speed;
  const maxFwd = spec.maxForwardSpeed * (input.boost ? 1.24 : 1) * surfaceFactor;

  if (input.throttle > 0.05) {
    speed = Math.min(maxFwd, speed + spec.acceleration * input.throttle * surfaceFactor * dt);
  } else if (input.throttle < -0.05) {
    if (speed > 0.4) {
      speed = Math.max(0, speed - spec.brakeDecel * dt);
    } else {
      speed = Math.max(-spec.maxReverseSpeed * surfaceFactor, speed + spec.acceleration * 0.55 * input.throttle * dt);
    }
  } else {
    const sign = Math.sign(speed);
    speed -= sign * Math.min(Math.abs(speed), spec.drag * dt);
  }

  const turnAuthority = Math.max(0.32, Math.min(1, Math.abs(speed) / 5));
  const reverseSign = speed >= -0.1 ? 1 : -1;
  const yaw = normalizeAngle(input.yaw + input.steer * spec.turnRate * turnAuthority * reverseSign * dt);

  let nx = input.x + Math.sin(yaw) * speed * dt;
  let nz = input.z + Math.cos(yaw) * speed * dt;
  const nextSupport = getSupportHeightAt(nx, WATER_LEVEL + 0.5, nz);
  // Softly prevent driving speedboat high up steep dry mountains
  if (nextSupport > WATER_LEVEL + 0.45) {
    nx = input.x;
    nz = input.z;
    speed *= 0.35;
  }

  const waveBob = Math.sin(input.time * 2.8 + nx * 0.35) * 0.07 + Math.cos(input.time * 2.1 + nz * 0.3) * 0.05;
  const y = Math.max(nextSupport, WATER_LEVEL + 0.06 + waveBob);
  const wakeIntensity = isOnWater ? Math.min(1, Math.abs(speed) / spec.maxForwardSpeed) : 0;
  const pitch = -Math.min(0.18, Math.max(-0.12, (speed / spec.maxForwardSpeed) * 0.14)) + waveBob * 0.25;
  const roll = -input.steer * wakeIntensity * spec.leanScale;

  return {
    x: nx,
    y,
    z: nz,
    yaw,
    speed,
    pitch,
    roll,
    wakeIntensity,
    isOnWater,
  };
}

export interface AircraftStepInput {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  speed: number;
  throttle: number; // W/S throttle
  steer: number; // A/D yaw/bank
  climb: number; // Space (+1) / Ctrl (-1)
  boost: boolean;
  dt: number;
  kind: MountVehicleType;
}

export interface AircraftStepResult {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
  speed: number;
  airborne: boolean;
  afterburner: number; // 0..1
}

export function stepAircraft(input: AircraftStepInput): AircraftStepResult {
  const spec = getVehiclePhysicsSpec(input.kind);
  const dt = Math.min(0.05, Math.max(0.001, input.dt));
  let speed = input.speed;
  const maxFwd = spec.maxForwardSpeed * (input.boost ? 1.32 : 1);

  if (input.throttle > 0.05) {
    speed = Math.min(maxFwd, speed + spec.acceleration * input.throttle * (input.boost ? 1.35 : 1) * dt);
  } else if (input.throttle < -0.05) {
    if (speed > 0.5) {
      speed = Math.max(0, speed - spec.brakeDecel * dt);
    } else {
      speed = Math.max(-spec.maxReverseSpeed, speed + spec.acceleration * 0.4 * input.throttle * dt);
    }
  } else {
    // Jets maintain minimum cruise momentum in air, decelerate gently on ground
    const groundYCheck = getSupportHeightAt(input.x, input.y, input.z);
    const inAir = input.y > groundYCheck + 0.6;
    const targetCruise = inAir && input.kind === 'storm_jet' ? 14 : 0;
    if (speed > targetCruise) {
      speed = Math.max(targetCruise, speed - spec.drag * dt);
    }
  }

  const speedNorm = Math.min(1, Math.abs(speed) / 16);
  const yaw = normalizeAngle(input.yaw + input.steer * spec.turnRate * Math.max(0.45, speedNorm) * dt);

  const groundY = getSupportHeightAt(input.x, input.y + 0.5, input.z);
  const isJet = input.kind === 'storm_jet';
  const canTakeOff = !isJet || speed >= 11 || input.climb > 0.5 && speed >= 7.5;

  let vy = 0;
  if (input.climb > 0.05 && canTakeOff) {
    vy = 11.5 * (isJet ? 1.25 : 0.9);
  } else if (input.climb < -0.05) {
    vy = -12.0;
  } else if (input.y > groundY + 0.4 && isJet && speed < 9) {
    // Gentle aerodynamic sink if speed drops too low mid-air
    vy = -4.5;
  }

  const targetPitch = Math.max(-0.55, Math.min(0.55, vy * 0.032));
  const pitch = input.pitch + (targetPitch - input.pitch) * Math.min(1, dt * 6);
  const targetRoll = -input.steer * spec.leanScale * Math.max(0.2, speedNorm);
  const roll = input.roll + (targetRoll - input.roll) * Math.min(1, dt * 6);

  const nx = input.x + Math.sin(yaw) * speed * dt;
  const nz = input.z + Math.cos(yaw) * speed * dt;
  const nextGroundY = Math.max(WATER_LEVEL + 0.2, getSupportHeightAt(nx, input.y + 0.8, nz));
  const ny = Math.min(84, Math.max(nextGroundY, input.y + vy * dt));
  const airborne = ny > nextGroundY + 0.35;

  return {
    x: nx,
    y: ny,
    z: nz,
    yaw,
    pitch: airborne ? pitch : 0,
    roll: airborne ? roll : 0,
    speed,
    airborne,
    afterburner: Math.min(1, Math.max(0, (speed / spec.maxForwardSpeed) * (input.boost ? 1.2 : 0.85))),
  };
}

export interface SwimStepResult {
  swimming: boolean;
  diving: boolean;
  y: number;
  vy: number;
  speedMultiplier: number;
  exitingWater: boolean;
}

/**
 * Pure swimming / diving / shore exit transition evaluator.
 */
export function evaluateWaterLocomotion(params: {
  x: number;
  y: number;
  z: number;
  vy: number;
  ascendInput: boolean;
  diveInput: boolean;
  isMountedOrGliding: boolean;
  dt: number;
}): SwimStepResult {
  if (params.isMountedOrGliding) {
    return {
      swimming: false,
      diving: false,
      y: params.y,
      vy: params.vy,
      speedMultiplier: 1,
      exitingWater: false,
    };
  }

  const groundY = getSupportHeightAt(params.x, params.y + 0.4, params.z);
  const depth = WATER_LEVEL - groundY;

  // Not deep enough to swim (ankle/knee shallow ford or dry ground/bridge)
  if (depth < 0.85 || params.y > WATER_LEVEL + 0.55) {
    return {
      swimming: false,
      diving: false,
      y: params.y,
      vy: params.vy,
      speedMultiplier: depth > 0.25 && params.y <= WATER_LEVEL + 0.2 ? 0.82 : 1,
      exitingWater: false,
    };
  }

  const surfaceY = WATER_LEVEL - 0.85;
  let nextY = params.y;
  let nextVy = params.vy * 0.85;
  let diving = false;
  let exitingWater = false;

  if (params.diveInput) {
    diving = true;
    nextVy = -4.2;
    nextY = Math.max(groundY + 0.15, params.y + nextVy * params.dt);
  } else if (params.ascendInput) {
    if (params.y >= surfaceY - 0.12) {
      // Hop onto shallow shore / dock edge if near water surface
      nextVy = 6.2;
      nextY = params.y + nextVy * params.dt;
      exitingWater = true;
    } else {
      nextVy = 4.6;
      nextY = Math.min(surfaceY, params.y + nextVy * params.dt);
    }
  } else {
    // Gentle buoyancy back toward water surface
    nextY = params.y + (surfaceY - params.y) * Math.min(1, params.dt * 3.5);
    diving = nextY < surfaceY - 0.45;
  }

  return {
    swimming: true,
    diving,
    y: nextY,
    vy: nextVy,
    speedMultiplier: diving ? 0.56 : 0.65,
    exitingWater,
  };
}

export interface InteractableCandidate {
  id: string;
  kind: 'vehicle' | 'npc' | 'door' | 'chair' | 'bed' | 'resource' | 'farm';
  label: string;
  x: number;
  z: number;
  priority: number; // higher wins ties within similar distance
}

export function resolveNearestInteractable(
  px: number,
  pz: number,
  candidates: InteractableCandidate[],
  maxRange = 4.4,
): InteractableCandidate | null {
  let best: InteractableCandidate | null = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    const d = Math.hypot(c.x - px, c.z - pz);
    if (d > maxRange) continue;
    // Slight preference boost for vehicles, NPCs, doors when very close
    const score = d - c.priority * 0.18;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
