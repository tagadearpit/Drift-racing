import { GameSettings } from './types';

const STORAGE_KEY = 'apex_supercar_settings';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  carColorIndex: 0,
  caliperColorIndex: 0,
  cameraMode: 'chase',
  timeOfDay: 'sunset',
  headlightsOn: true,
  soundEnabled: true,
  soundVolume: 0.7,
  manualTransmission: false,
  showMiniMap: true,
  speedUnit: 'mph',
};

function isValidSettings(value: unknown): value is Partial<GameSettings> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function loadGameSettings(): GameSettings {
  if (typeof window === 'undefined') return DEFAULT_GAME_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GAME_SETTINGS;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidSettings(parsed)) return DEFAULT_GAME_SETTINGS;
    return {
      ...DEFAULT_GAME_SETTINGS,
      ...parsed,
      carColorIndex: typeof parsed.carColorIndex === 'number' && Number.isInteger(parsed.carColorIndex) ? parsed.carColorIndex : 0,
      caliperColorIndex: typeof parsed.caliperColorIndex === 'number' && Number.isInteger(parsed.caliperColorIndex) ? parsed.caliperColorIndex : 0,
      soundVolume: typeof parsed.soundVolume === 'number' ? Math.max(0, Math.min(1, parsed.soundVolume)) : 0.7,
    };
  } catch {
    return DEFAULT_GAME_SETTINGS;
  }
}

export function saveGameSettings(settings: GameSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable in private browsing; gameplay remains unaffected.
  }
}
