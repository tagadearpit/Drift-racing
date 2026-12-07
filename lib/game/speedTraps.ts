export interface SpeedTrapRecord {
  trapId: string;
  trapName: string;
  speedMph: number;
  speedKmh: number;
  previousBestMph: number | null;
  isNewRecord: boolean;
  timestamp: number;
  formattedDate: string;
}

export interface SpeedTrapData {
  records: Record<string, number>; // trapId -> top speed in mph
  allTimeBestMph: number;
  allTimeBestTrapName: string;
  recentPasses: SpeedTrapRecord[];
}

const STORAGE_KEY = 'apex_supercar_speed_traps';

export function getSpeedTrapData(): SpeedTrapData {
  if (typeof window === 'undefined') {
    return { records: {}, allTimeBestMph: 0, allTimeBestTrapName: '', recentPasses: [] };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { records: {}, allTimeBestMph: 0, allTimeBestTrapName: '', recentPasses: [] };
    }
    const parsed = JSON.parse(raw);
    return {
      records: parsed.records || {},
      allTimeBestMph: parsed.allTimeBestMph || 0,
      allTimeBestTrapName: parsed.allTimeBestTrapName || '',
      recentPasses: parsed.recentPasses || [],
    };
  } catch {
    return { records: {}, allTimeBestMph: 0, allTimeBestTrapName: '', recentPasses: [] };
  }
}

export function recordSpeedTrapPass(
  trapId: string,
  trapName: string,
  speedMph: number
): {
  isNewTrapRecord: boolean;
  isNewAllTimeRecord: boolean;
  previousBestMph: number | null;
  currentSpeedMph: number;
  currentSpeedKmh: number;
} {
  const currentSpeedMph = Math.round(speedMph);
  const currentSpeedKmh = Math.round(speedMph * 1.60934);

  if (typeof window === 'undefined') {
    return {
      isNewTrapRecord: false,
      isNewAllTimeRecord: false,
      previousBestMph: null,
      currentSpeedMph,
      currentSpeedKmh,
    };
  }

  const data = getSpeedTrapData();
  const previousTrapBest = data.records[trapId] ?? null;
  const isNewTrapRecord = previousTrapBest === null || currentSpeedMph > previousTrapBest;
  const isNewAllTimeRecord = currentSpeedMph > data.allTimeBestMph;

  if (isNewTrapRecord) {
    data.records[trapId] = currentSpeedMph;
  }

  if (isNewAllTimeRecord) {
    data.allTimeBestMph = currentSpeedMph;
    data.allTimeBestTrapName = trapName;
  }

  const now = new Date();
  const passRecord: SpeedTrapRecord = {
    trapId,
    trapName,
    speedMph: currentSpeedMph,
    speedKmh: currentSpeedKmh,
    previousBestMph: previousTrapBest,
    isNewRecord: isNewTrapRecord || isNewAllTimeRecord,
    timestamp: Date.now(),
    formattedDate: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
  };

  data.recentPasses = [passRecord, ...(data.recentPasses || [])].slice(0, 10);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save speed trap data:', e);
  }

  return {
    isNewTrapRecord,
    isNewAllTimeRecord,
    previousBestMph: previousTrapBest,
    currentSpeedMph,
    currentSpeedKmh,
  };
}
