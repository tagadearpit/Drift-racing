export type CameraMode = 'chase' | 'hood' | 'cockpit' | 'isometric' | 'orbit';

export type TimeOfDay = 'sunset' | 'night' | 'noon';

export type GameMode = 'free-drive' | 'drift-challenge' | 'time-trial' | 'speed-trap';

export interface CarColorConfig {
  name: string;
  hex: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  label: string;
}

export interface CaliperColorConfig {
  name: string;
  hex: string;
  label: string;
}

export interface CarControls {
  throttle: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
  handbrake: boolean;
  nitro: boolean;
  gearUp?: boolean;
  gearDown?: boolean;
}

export interface CarTelemetry {
  speedMph: number;
  speedKmh: number;
  rpm: number;
  gear: number | 'R' | 'N';
  steeringAngle: number;
  nitroFuel: number; // 0 - 100
  engineTemp: number; // in °C (nominal 90°C, warning >108°C, max 130°C)
  isOverheating: boolean;
  isDrifting: boolean;
  driftAngle: number; // in degrees
  driftScore: number;
  driftMultiplier: number;
  isAirborne: boolean;
  inAirTime: number;
  currentLapTime: number;
  bestLapTime: number | null;
  lapCount: number;
  collectedCoins: number;
  totalCoins: number;
  lastSpeedTrapMph: number | null;
  lastSpeedTrapName?: string;
  speedTrapNewRecord?: boolean;
  speedTrapFlash: boolean;
  carX: number;
  carZ: number;
  carRotY: number;
}

export interface CollectibleItem {
  id: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  label?: string;
}

export interface DriftSequence {
  sequenceIndex: number;
  name: string;
  score: number;
  maxAngle: number;
  maxMultiplier: number;
  timestamp: number;
}

export interface GameSettings {
  carColorIndex: number;
  caliperColorIndex: number;
  cameraMode: CameraMode;
  timeOfDay: TimeOfDay;
  headlightsOn: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  manualTransmission: boolean;
  showMiniMap: boolean;
  speedUnit: 'mph' | 'kmh';
}
