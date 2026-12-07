import * as THREE from 'three';
import { CarControls, CarTelemetry } from '@/lib/game/types';
import { WorldObstacle } from './WorldBuilder';

export class CarPhysics {
  // Position & Orientation
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  public rotationY: number; // heading angle in radians
  public pitch: number; // nose up/down
  public roll: number; // tilt left/right

  // Dynamic parameters
  public speedMph: number = 0;
  public rpm: number = 900;
  public gear: number | 'R' | 'N' = 1;
  public steeringAngle: number = 0;
  public nitroFuel: number = 100;

  // Drift states
  public isDrifting: boolean = false;
  public driftAngleDeg: number = 0;
  public driftScore: number = 0;
  public driftMultiplier: number = 1.0;
  private driftTimer: number = 0;

  // Airborne & Suspension
  public isAirborne: boolean = false;
  public verticalVelocity: number = 0;
  public suspensionPitch: number = 0;
  public suspensionRoll: number = 0;
  public inAirTime: number = 0;

  // Active drift sequence tracker
  private currentSeqScore: number = 0;
  private currentSeqMaxAngle: number = 0;
  private currentSeqMaxMultiplier: number = 1.0;
  private driftCooldown: number = 0;

  // Exhaust downshift & overrun flame tracking
  private prevGear: number | 'R' | 'N' = 1;
  private prevThrottle: boolean = false;
  public exhaustFlameTimer: number = 0;
  public exhaustFlameIntensity: number = 0;
  private lastFlameTriggerTime: number = 0;

  // Engine Temperature & Thermal Management
  public engineTemp: number = 90.0; // Nominal 90°C (194°F), overheat warning >108°C, max 130°C
  public isOverheating: boolean = false;

  // Gear transmission ratios (7-Speed Dual Clutch Hypercar Transmission)
  private readonly gearRatios = [3.9, 2.7, 2.0, 1.5, 1.2, 0.95, 0.78];
  private readonly topSpeedPerGear = [58, 98, 145, 192, 235, 275, 320];

  // Boundaries & Physical constants
  private readonly GRAVITY = 28.0;
  private readonly GROUND_Y = 0;
  private readonly CAR_LENGTH = 4.4;
  private readonly CAR_WIDTH = 2.1;

  constructor() {
    // Spawn at Start Gate facing down the 10km super-highway
    this.position = new THREE.Vector3(0, this.GROUND_Y, 0);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.rotationY = 0;
    this.pitch = 0;
    this.roll = 0;
  }

  public reset(x = 0, z = 0, rotY = 0) {
    this.position.set(x, this.GROUND_Y, z);
    this.velocity.set(0, 0, 0);
    this.rotationY = rotY;
    this.pitch = 0;
    this.roll = 0;
    this.speedMph = 0;
    this.rpm = 900;
    this.gear = 1;
    this.steeringAngle = 0;
    this.engineTemp = 90.0;
    this.isOverheating = false;
    this.isAirborne = false;
    this.verticalVelocity = 0;
    this.isDrifting = false;
    this.driftScore = 0;
    this.driftMultiplier = 1.0;
    this.currentSeqScore = 0;
    this.currentSeqMaxAngle = 0;
    this.currentSeqMaxMultiplier = 1.0;
    this.driftCooldown = 0;
  }

  public update(
    controls: CarControls,
    obstacles: WorldObstacle[],
    delta: number,
    manualTransmission = false
  ): {
    collided: boolean;
    sparkPos?: THREE.Vector3;
    completedDriftSequence?: { score: number; maxAngle: number; maxMultiplier: number };
    exhaustFlame?: {
      active: boolean;
      intensity: number;
      isTrigger: boolean;
      throttle: number;
      isDownshift: boolean;
    };
  } {
    let collided = false;
    let sparkPos: THREE.Vector3 | undefined;
    let completedDriftSequence: { score: number; maxAngle: number; maxMultiplier: number } | undefined;

    // 1. Steering Dynamics (Speed-sensitive steering curve)
    const maxSteerAngle = 0.58; // ~33 degrees at low speed
    // Scale down steering lock at high speeds for rock-solid stability
    const speedFactor = Math.max(0.28, 1.0 - (Math.abs(this.speedMph) / 240) * 0.72);
    // Steering direction: Steer Left ('A') turns left (+X), Steer Right ('D') turns right (-X)
    const targetSteerAngle =
      ((controls.steerLeft ? 1 : 0) - (controls.steerRight ? 1 : 0)) * maxSteerAngle * speedFactor;

    // Smooth steering rack interpolation
    const steerResponseSpeed = controls.handbrake ? 12 : 8.5;
    this.steeringAngle = THREE.MathUtils.lerp(this.steeringAngle, targetSteerAngle, delta * steerResponseSpeed);

    // 2. Nitro Handling
    const isNitroActive = controls.nitro && this.nitroFuel > 1.5 && (controls.throttle || Math.abs(this.speedMph) > 20);
    if (isNitroActive) {
      this.nitroFuel = Math.max(0, this.nitroFuel - delta * 18);
    } else {
      // Faster passive recharge for continuous speed testing
      this.nitroFuel = Math.min(100, this.nitroFuel + delta * 6.0);
    }

    // 3. Engine Throttle & Braking Force
    const forwardVec = new THREE.Vector3(Math.sin(this.rotationY), 0, Math.cos(this.rotationY));
    const rightVec = new THREE.Vector3(-Math.cos(this.rotationY), 0, Math.sin(this.rotationY));

    // Vehicle forward/backward speed component
    const forwardSpeed = this.velocity.dot(forwardVec);
    const lateralSpeed = this.velocity.dot(rightVec);

    // Engine Thermal Derate: When temperature climbs past 108°C at prolonged max RPM,
    // ECU thermal protection progressively reduces acceleration and top speed (up to 32% penalty at 130°C)
    const thermalDerate =
      this.engineTemp > 108.0
        ? Math.max(0.68, 1.0 - ((this.engineTemp - 108.0) / 22.0) * 0.32)
        : 1.0;

    let engineAccel = 0;
    const baseTorque = (isNitroActive ? 38 : 24.0) * thermalDerate;
    const nitroTopSpeed = (isNitroActive ? 320 : 278) * thermalDerate;
    let brakeForce = 0;

    const reverseMaxMs = 22.5; // ~50 mph in reverse
    // When braking is requested, brake takes strict priority over forward throttle
    const effectiveThrottle = controls.brake ? false : controls.throttle;

    if (this.gear === 'R') {
      // In Reverse Gear
      if (controls.brake) {
        // Holding S accelerates backwards in reverse smoothly and powerfully
        if (forwardSpeed > -reverseMaxMs) {
          engineAccel = -20.0;
        }
      } else if (controls.throttle) {
        // Pressing W in reverse acts as brake to rapidly halt backward motion
        if (forwardSpeed < -0.3) {
          brakeForce = 48.0;
        } else {
          // Reached stop/forward threshold; shift into 1st gear and power forward!
          this.gear = 1;
          engineAccel = baseTorque * 0.85;
        }
      }
    } else {
      // In Forward Gears (1 to 7)
      if (effectiveThrottle) {
        // Forward power curve based on current gear and speed
        const speedRatio = Math.min(1.0, Math.abs(this.speedMph) / nitroTopSpeed);
        const torqueEfficiency = Math.max(0.35, 1.0 - speedRatio * 0.7);
        engineAccel = baseTorque * torqueEfficiency;
      }

      if (controls.brake) {
        if (forwardSpeed > 0.4) {
          // High performance Brembo carbon-ceramic braking
          brakeForce = 46.0;
        } else {
          // Vehicle has reached dead stop or was already stationary:
          // Immediately shift into Reverse and back up smoothly without delay!
          this.gear = 'R';
          engineAccel = -20.0;
          brakeForce = 0;
        }
      }
    }

    // Handbrake force
    if (controls.handbrake) {
      brakeForce = Math.max(brakeForce, 24.0);
    }

    // Natural drag & rolling resistance (Tuned for hypercar top-speed runs)
    const rollingResistance = 1.3;
    const aeroDrag = 0.00021 * Math.abs(forwardSpeed) * Math.abs(forwardSpeed);

    // Integrate Forward Velocity
    if (!this.isAirborne) {
      let netForwardAccel = engineAccel;

      if (Math.abs(forwardSpeed) > 0.05) {
        netForwardAccel -= Math.sign(forwardSpeed) * (rollingResistance + aeroDrag);
      }

      if (brakeForce > 0) {
        netForwardAccel -= Math.sign(forwardSpeed) * brakeForce;
        if (Math.abs(forwardSpeed) < 0.3 && !effectiveThrottle && !controls.brake) {
          netForwardAccel = 0;
          this.velocity.set(0, 0, 0);
        }
      }

      // Natural settle when at rest with no throttle or brake
      if (Math.abs(forwardSpeed) < 0.15 && !controls.throttle && !controls.brake) {
        this.velocity.multiplyScalar(0.6);
      }

      this.velocity.addScaledVector(forwardVec, netForwardAccel * delta);

      // Lateral Grip & Drift Slip Physics
      let lateralFriction = controls.handbrake ? 3.2 : 9.5;
      if (this.isDrifting) {
        lateralFriction = 4.0;
      }
      this.velocity.addScaledVector(rightVec, -lateralSpeed * Math.min(1.0, lateralFriction * delta));

      // Heading rotation based on steering and speed
      const turnRate = (forwardSpeed / this.CAR_LENGTH) * Math.tan(this.steeringAngle);
      this.rotationY += turnRate * delta;

      // Drift detection & Scoring
      const rawSpeed = Math.abs(forwardSpeed) * 2.237; // m/s to mph
      const slipAngle = Math.atan2(Math.abs(lateralSpeed), Math.abs(forwardSpeed)) * (180 / Math.PI);
      this.driftAngleDeg = THREE.MathUtils.lerp(this.driftAngleDeg, slipAngle, delta * 8);

      if ((controls.handbrake || slipAngle > 14) && rawSpeed > 22) {
        this.isDrifting = true;
        this.driftTimer += delta;
        this.driftMultiplier = Math.min(4.0, 1.0 + Math.floor(this.driftTimer * 1.5) * 0.5);
        const addedScore = Math.round(slipAngle * (rawSpeed / 25) * this.driftMultiplier * delta * 8);
        this.driftScore += addedScore;
        this.currentSeqScore += addedScore;
        this.currentSeqMaxAngle = Math.max(this.currentSeqMaxAngle, slipAngle);
        this.currentSeqMaxMultiplier = Math.max(this.currentSeqMaxMultiplier, this.driftMultiplier);
        this.driftCooldown = 1.4;
      } else {
        this.isDrifting = false;
        this.driftTimer = Math.max(0, this.driftTimer - delta * 2);
        if (this.driftTimer === 0) {
          this.driftMultiplier = 1.0;
        }

        if (this.driftCooldown > 0) {
          this.driftCooldown -= delta;
          if (this.driftCooldown <= 0) {
            if (this.currentSeqScore >= 60) {
              completedDriftSequence = {
                score: this.currentSeqScore,
                maxAngle: Math.round(this.currentSeqMaxAngle),
                maxMultiplier: Number(this.currentSeqMaxMultiplier.toFixed(1)),
              };
            }
            this.currentSeqScore = 0;
            this.currentSeqMaxAngle = 0;
            this.currentSeqMaxMultiplier = 1.0;
            this.driftScore = 0;
          }
        }
      }
    } else {
      // Airborne momentum & air drag
      this.inAirTime += delta;
      this.velocity.x *= 0.995;
      this.velocity.z *= 0.995;
      // Air pitch rotation
      this.pitch = THREE.MathUtils.lerp(this.pitch, -this.verticalVelocity * 0.04, delta * 3);
    }

    // 4. Vertical Dynamics & Ramp Jumps
    this.position.x += this.velocity.x * delta;
    this.position.z += this.velocity.z * delta;

    // Check ramp interactions
    let onRamp = false;
    let rampSurfaceHeight = this.GROUND_Y;

    for (const obs of obstacles) {
      if (obs.type === 'ramp') {
        const dx = Math.abs(this.position.x - obs.x);
        const dz = Math.abs(this.position.z - obs.z);
        if (dx < obs.width / 2 + 1.2 && dz < obs.depth / 2 + 1.2) {
          onRamp = true;
          const rampHeight = obs.rampHeight || 3.5;
          // Ramp slope height based on position
          const progress = 1.0 - (this.position.z - (obs.z - obs.depth / 2)) / obs.depth;
          rampSurfaceHeight = Math.max(0, Math.min(rampHeight, progress * rampHeight));

          // Launch velocity when hitting ramp fast
          if (forwardSpeed > 15 && this.position.y <= rampSurfaceHeight + 0.5) {
            this.verticalVelocity = Math.max(this.verticalVelocity, (forwardSpeed * rampHeight) / obs.depth);
          }
          break;
        }
      }
    }

    if (this.position.y > rampSurfaceHeight + 0.1 || this.verticalVelocity > 0.5) {
      // In the air!
      this.isAirborne = true;
      this.verticalVelocity -= this.GRAVITY * delta;
      this.position.y += this.verticalVelocity * delta;

      if (this.position.y <= rampSurfaceHeight) {
        // Landing impact
        this.position.y = rampSurfaceHeight;
        this.verticalVelocity = 0;
        this.isAirborne = false;
        this.inAirTime = 0;
        this.suspensionPitch = 0.08; // Landing squat
      }
    } else {
      this.position.y = rampSurfaceHeight;
      this.verticalVelocity = 0;
      this.isAirborne = false;
      this.inAirTime = 0;
    }

    // 5. Collision Detection against Buildings & Road Barriers
    for (const obs of obstacles) {
      if (obs.type === 'building' || obs.type === 'barrier' || obs.type === 'pole') {
        const halfW = obs.width / 2 + this.CAR_WIDTH / 2;
        const halfD = obs.depth / 2 + this.CAR_LENGTH / 2;
        const dx = this.position.x - obs.x;
        const dz = this.position.z - obs.z;

        if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
          collided = true;
          // Soft elastic bounce response
          const overlapX = halfW - Math.abs(dx);
          const overlapZ = halfD - Math.abs(dz);

          if (overlapX < overlapZ) {
            this.position.x += Math.sign(dx) * overlapX;
            this.velocity.x *= -0.35;
          } else {
            this.position.z += Math.sign(dz) * overlapZ;
            this.velocity.z *= -0.35;
          }

          if (obs.type === 'barrier') {
            // Smooth grazing deflection along the long highway guardrails
            this.velocity.multiplyScalar(0.96);
            this.rotationY = THREE.MathUtils.lerp(this.rotationY, Math.sign(forwardSpeed) >= 0 ? 0 : Math.PI, delta * 4);
          } else {
            this.velocity.multiplyScalar(0.65);
          }
          sparkPos = new THREE.Vector3(
            this.position.x + (dx > 0 ? -1 : 1) * this.CAR_WIDTH * 0.4,
            this.position.y + 0.4,
            this.position.z + (dz > 0 ? -1 : 1) * this.CAR_LENGTH * 0.4
          );
          break;
        }
      }
    }

    // 6. Suspension Pitch & Roll Simulation
    const accelG = engineAccel - (brakeForce > 0 ? brakeForce : 0);
    const targetPitch = THREE.MathUtils.clamp(-accelG * 0.004, -0.08, 0.08);
    const targetRoll = THREE.MathUtils.clamp((lateralSpeed / 20) * 0.08, -0.1, 0.1);

    this.suspensionPitch = THREE.MathUtils.lerp(this.suspensionPitch, targetPitch, delta * 10);
    this.suspensionRoll = THREE.MathUtils.lerp(this.suspensionRoll, targetRoll, delta * 10);

    // 7. Calculate Speed & Transmission Simulation
    const currentSpeedMs = this.velocity.dot(forwardVec);
    this.speedMph = Math.round(currentSpeedMs * 2.237);

    // RPM & Gear calculation
    if (this.gear === 'R') {
      this.rpm = 900 + Math.min(5500, Math.abs(this.speedMph) * 180);
      if (manualTransmission && controls.gearUp) {
        this.gear = 1;
      }
    } else {
      if (manualTransmission) {
        if (controls.gearUp && typeof this.gear === 'number') {
          this.gear = Math.min(7, this.gear + 1);
        } else if (controls.gearDown) {
          if (this.gear === 1) {
            this.gear = 'R';
          } else if (typeof this.gear === 'number') {
            this.gear = Math.max(1, this.gear - 1);
          }
        }
      } else {
        // Automatic Dual Clutch Transmission Logic
        let selectedGear = 1;
        for (let g = 0; g < this.topSpeedPerGear.length; g++) {
          if (Math.abs(this.speedMph) >= this.topSpeedPerGear[g] - 5 && g < this.topSpeedPerGear.length - 1) {
            selectedGear = g + 2;
          }
        }
        // Quick paddle downshift override even in auto mode
        if (controls.gearDown && typeof this.gear === 'number') {
          selectedGear = Math.max(1, this.gear - 1);
        }
        this.gear = selectedGear;
      }

      const gearIdx = typeof this.gear === 'number' ? Math.max(0, Math.min(6, this.gear - 1)) : 0;
      const gearTop = this.topSpeedPerGear[gearIdx];
      const gearPrev = gearIdx > 0 ? this.topSpeedPerGear[gearIdx - 1] : 0;
      const gearRatio = Math.max(0, Math.min(1.0, (Math.abs(this.speedMph) - gearPrev) / (gearTop - gearPrev)));

      if (controls.throttle) {
        this.rpm = THREE.MathUtils.lerp(this.rpm, 2200 + gearRatio * 6300, delta * 8);
      } else {
        this.rpm = THREE.MathUtils.lerp(this.rpm, 1200 + gearRatio * 3000, delta * 5);
      }
    }

    this.rpm = Math.max(900, Math.min(8600, this.rpm));

    // Engine Thermal Dynamics:
    // Driving at max/redline RPM (>7400 RPM) or using Nitro generates progressive heat buildup
    if (this.rpm > 7400 || (isNitroActive && controls.throttle)) {
      const highRpmFactor = Math.max(0, (this.rpm - 7400) / 1200); // 0.0 to 1.0
      const nitroHeat = isNitroActive ? 1.8 : 0;
      // Gradual heat buildup (+2.0 to +4.5 °C/sec at sustained max RPM)
      const heatRate = 2.2 * highRpmFactor + nitroHeat;
      this.engineTemp = Math.min(130.0, this.engineTemp + heatRate * delta);
    } else {
      // Natural radiator cooling towards nominal 90°C (ram air airflow at speed enhances cooling)
      const coolingAirflow = 1.0 + Math.min(2.0, Math.abs(this.speedMph) / 90);
      const coolRate = (this.rpm < 4000 ? 2.6 : 1.5) * coolingAirflow;
      if (this.engineTemp > 90.0) {
        this.engineTemp = Math.max(90.0, this.engineTemp - coolRate * delta);
      } else if (this.engineTemp < 90.0 && controls.throttle) {
        this.engineTemp = Math.min(90.0, this.engineTemp + 1.2 * delta);
      }
    }

    this.isOverheating = this.engineTemp >= 108.0;

    // High-RPM Downshift, Throttle Overrun & Rev-Limiter Flame Burst Detection
    let flameTriggered = false;
    const isDownshift =
      (typeof this.gear === 'number' &&
        typeof this.prevGear === 'number' &&
        this.gear < this.prevGear) ||
      (Boolean(controls.gearDown) && typeof this.gear === 'number' && this.gear > 1);

    const isThrottleLiftOff = this.prevThrottle && !controls.throttle && this.rpm >= 4600;
    const isRevLimiter = controls.throttle && this.rpm >= 8350;

    if ((isDownshift && this.rpm >= 3800) || isThrottleLiftOff || isRevLimiter) {
      flameTriggered = true;
      const throttleBonus = controls.throttle ? 0.7 : 0.0;
      this.exhaustFlameIntensity = Math.min(2.5, 0.9 + (this.rpm / 8600) * 1.0 + throttleBonus);
      this.exhaustFlameTimer = (controls.throttle ? 0.36 : 0.24) + Math.min(0.2, (this.rpm / 8600) * 0.2);
      if (isDownshift) {
        // Supercar dual-clutch rev-match blip kicks up RPM
        this.rpm = Math.min(8450, this.rpm + 1200);
      }
    }

    if (this.exhaustFlameTimer > 0) {
      this.exhaustFlameTimer -= delta;
    }

    this.prevGear = this.gear;
    this.prevThrottle = controls.throttle;

    const exhaustFlame =
      this.exhaustFlameTimer > 0
        ? {
            active: true,
            intensity: this.exhaustFlameIntensity,
            isTrigger: flameTriggered,
            throttle: controls.throttle ? 1.0 : 0.0,
            isDownshift: Boolean(isDownshift),
          }
        : undefined;

    return { collided, sparkPos, completedDriftSequence, exhaustFlame };
  }

  public getTelemetry(
    currentLapTime: number,
    bestLapTime: number | null,
    lapCount: number,
    collectedCoins: number,
    totalCoins: number,
    lastSpeedTrapMph: number | null,
    speedTrapFlash: boolean,
    lastSpeedTrapName?: string,
    speedTrapNewRecord?: boolean
  ): CarTelemetry {
    return {
      speedMph: Math.abs(this.speedMph),
      speedKmh: Math.round(Math.abs(this.speedMph) * 1.60934),
      rpm: Math.round(this.rpm),
      gear: this.gear,
      steeringAngle: this.steeringAngle,
      nitroFuel: Math.round(this.nitroFuel),
      engineTemp: Math.round(this.engineTemp * 10) / 10,
      isOverheating: this.isOverheating,
      isDrifting: this.isDrifting,
      driftAngle: Math.round(this.driftAngleDeg),
      driftScore: this.driftScore,
      driftMultiplier: this.driftMultiplier,
      isAirborne: this.isAirborne,
      inAirTime: this.inAirTime,
      currentLapTime,
      bestLapTime,
      lapCount,
      collectedCoins,
      totalCoins,
      lastSpeedTrapMph,
      lastSpeedTrapName,
      speedTrapNewRecord,
      speedTrapFlash,
      carX: this.position.x,
      carZ: this.position.z,
      carRotY: this.rotationY,
    };
  }
}
