export interface LapRecord {
  id: string;
  time: number; // in seconds
  carColorName: string;
  carColorHex: string;
  topSpeedMph: number;
  timestamp: number;
  formattedDate: string;
}

const STORAGE_KEY = 'apex_supercar_leaderboard';
const MAX_ENTRIES = 5;

const EMPTY_LEADERBOARD: LapRecord[] = [];
let cachedLeaderboard: LapRecord[] = EMPTY_LEADERBOARD;
let cachedRaw: string | null = null;
const leaderboardListeners = new Set<() => void>();

function notifyListeners() {
  leaderboardListeners.forEach((listener) => listener());
}

export function subscribeLeaderboard(callback: () => void) {
  leaderboardListeners.add(callback);
  return () => {
    leaderboardListeners.delete(callback);
  };
}

export function getLeaderboardSnapshot(): LapRecord[] {
  if (typeof window === 'undefined') return EMPTY_LEADERBOARD;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      if (!raw) {
        cachedLeaderboard = EMPTY_LEADERBOARD;
      } else {
        const parsed: LapRecord[] = JSON.parse(raw);
        cachedLeaderboard = Array.isArray(parsed)
          ? parsed.sort((a, b) => a.time - b.time).slice(0, MAX_ENTRIES)
          : EMPTY_LEADERBOARD;
      }
    }
    return cachedLeaderboard;
  } catch {
    return cachedLeaderboard;
  }
}

export function getLeaderboardServerSnapshot(): LapRecord[] {
  return EMPTY_LEADERBOARD;
}

// Format seconds into MM:SS.ms (e.g. 00:42.85)
export function formatLapTime(seconds: number): string {
  if (isNaN(seconds) || seconds <= 0) return '--:--.--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

export function getLeaderboard(): LapRecord[] {
  return getLeaderboardSnapshot();
}

export function saveLapRecord(
  entry: Omit<LapRecord, 'id' | 'timestamp' | 'formattedDate'>
): { isNewTopRecord: boolean; rank: number | null; leaderboard: LapRecord[] } {
  if (typeof window === 'undefined') {
    return { isNewTopRecord: false, rank: null, leaderboard: [] };
  }

  const current = getLeaderboard();
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const newRecord: LapRecord = {
    ...entry,
    id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: Date.now(),
    formattedDate,
  };

  const updated = [...current, newRecord].sort((a, b) => a.time - b.time);
  const rankIndex = updated.findIndex((r) => r.id === newRecord.id);
  const isTop5 = rankIndex >= 0 && rankIndex < MAX_ENTRIES;

  const trimmed = updated.slice(0, MAX_ENTRIES);

  try {
    const raw = JSON.stringify(trimmed);
    localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedLeaderboard = trimmed;
    notifyListeners();
  } catch (err) {
    console.warn('Failed to save lap time:', err);
  }

  return {
    isNewTopRecord: rankIndex === 0,
    rank: isTop5 ? rankIndex + 1 : null,
    leaderboard: trimmed,
  };
}

export function clearLeaderboard(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    cachedRaw = null;
    cachedLeaderboard = EMPTY_LEADERBOARD;
    notifyListeners();
  } catch (err) {
    console.warn('Failed to clear lap times leaderboard:', err);
  }
}
