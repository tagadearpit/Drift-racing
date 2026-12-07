import { DriftSequence } from './types';

const DRIFT_STORAGE_KEY = 'apex_supercar_drift_history';
const MAX_DRIFT_SEQUENCES = 10;

// Default initial drift sequences so the chart has an appealing visual baseline on first launch
const INITIAL_DEMO_DRIFTS: DriftSequence[] = [
  { sequenceIndex: 1, name: '#1', score: 320, maxAngle: 22, maxMultiplier: 1.5, timestamp: 1718000000000 },
  { sequenceIndex: 2, name: '#2', score: 580, maxAngle: 28, maxMultiplier: 2.0, timestamp: 1718000040000 },
  { sequenceIndex: 3, name: '#3', score: 490, maxAngle: 25, maxMultiplier: 1.5, timestamp: 1718000070000 },
  { sequenceIndex: 4, name: '#4', score: 850, maxAngle: 34, maxMultiplier: 2.5, timestamp: 1718000100000 },
  { sequenceIndex: 5, name: '#5', score: 1240, maxAngle: 42, maxMultiplier: 3.0, timestamp: 1718000140000 },
];

const EMPTY_DRIFTS: DriftSequence[] = [];
let cachedDriftsArray: DriftSequence[] = EMPTY_DRIFTS;
let cachedRawDrift: string | null = null;
const driftListeners = new Set<() => void>();

function notifyDriftListeners() {
  driftListeners.forEach((listener) => listener());
}

export function subscribeDriftHistory(callback: () => void) {
  driftListeners.add(callback);
  return () => {
    driftListeners.delete(callback);
  };
}

export function getDriftHistorySnapshot(): DriftSequence[] {
  if (typeof window === 'undefined') return INITIAL_DEMO_DRIFTS;
  try {
    const raw = localStorage.getItem(DRIFT_STORAGE_KEY);
    if (raw !== cachedRawDrift) {
      cachedRawDrift = raw;
      if (!raw) {
        cachedDriftsArray = INITIAL_DEMO_DRIFTS;
      } else {
        const parsed: DriftSequence[] = JSON.parse(raw);
        cachedDriftsArray = Array.isArray(parsed) && parsed.length > 0
          ? parsed.slice(-MAX_DRIFT_SEQUENCES)
          : INITIAL_DEMO_DRIFTS;
      }
    }
    return cachedDriftsArray;
  } catch {
    return cachedDriftsArray;
  }
}

export function getDriftHistoryServerSnapshot(): DriftSequence[] {
  return INITIAL_DEMO_DRIFTS;
}

export function getDriftHistory(): DriftSequence[] {
  return getDriftHistorySnapshot();
}

export function recordDriftSequence(
  score: number,
  maxAngle: number,
  maxMultiplier: number
): DriftSequence[] {
  if (typeof window === 'undefined') return [];
  const current = getDriftHistorySnapshot();
  const nextIndex = current.length > 0 ? current[current.length - 1].sequenceIndex + 1 : 1;

  const newSequence: DriftSequence = {
    sequenceIndex: nextIndex,
    name: `#${nextIndex}`,
    score,
    maxAngle: Math.round(maxAngle),
    maxMultiplier: Number(maxMultiplier.toFixed(1)),
    timestamp: Date.now(),
  };

  const updated = [...current, newSequence].slice(-MAX_DRIFT_SEQUENCES);

  try {
    const raw = JSON.stringify(updated);
    localStorage.setItem(DRIFT_STORAGE_KEY, raw);
    cachedRawDrift = raw;
    cachedDriftsArray = updated;
    notifyDriftListeners();
  } catch (err) {
    console.warn('Failed to save drift sequence to localStorage:', err);
  }

  return updated;
}

export function clearDriftHistory(): DriftSequence[] {
  if (typeof window === 'undefined') return [];
  try {
    localStorage.removeItem(DRIFT_STORAGE_KEY);
    cachedRawDrift = null;
    cachedDriftsArray = EMPTY_DRIFTS;
    notifyDriftListeners();
  } catch (err) {
    console.warn('Failed to clear drift history:', err);
  }
  return [];
}
