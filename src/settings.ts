import { setAudioMuted, setAudioVolume } from './audio';
import { getSettingsStorageKey, isDevToolsEnabled } from './devMode';

export type BeamSpeed = 'slow' | 'normal' | 'fast';

export interface PrismSettings {
  audioEnabled: boolean;
  volume: number; 
  beamSpeed: BeamSpeed;
  showGrid: boolean;
  unlockAll: boolean;
}

export const DEFAULT_SETTINGS: PrismSettings = {
  audioEnabled: true,
  volume: 0.8,
  beamSpeed: 'normal',
  showGrid: true,
  unlockAll: false,
};

export function beamSpeedMultiplier(speed: BeamSpeed): number {
    if (speed === 'slow') return 0.55;
    if (speed === 'fast') return 1.85;
    return 1.0;
}

export function loadSettings(): PrismSettings {
    try {
        const raw = window.localStorage.getItem(getSettingsStorageKey());
        if (!raw) return {...DEFAULT_SETTINGS};
        const parsed = JSON.parse(raw) as Partial<PrismSettings>;
        return {
            audioEnabled: typeof parsed.audioEnabled === 'boolean' ? parsed.audioEnabled : DEFAULT_SETTINGS.audioEnabled,
            volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : DEFAULT_SETTINGS.volume,
            beamSpeed:
                parsed.beamSpeed === 'slow' || parsed.beamSpeed === 'normal' || parsed.beamSpeed === 'fast'
                    ? parsed.beamSpeed
                    : DEFAULT_SETTINGS.beamSpeed,
            showGrid: typeof parsed.showGrid === 'boolean' ? parsed.showGrid : DEFAULT_SETTINGS.showGrid,
            unlockAll: isDevToolsEnabled() && typeof parsed.unlockAll === 'boolean' ? parsed.unlockAll : false,
        };
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

export function saveSettings(settings: PrismSettings): void {
  setAudioMuted(!settings.audioEnabled);
  setAudioVolume(settings.volume);
  const sanitized: PrismSettings = isDevToolsEnabled()
    ? settings
    : { ...settings, unlockAll: false };
  try {
    window.localStorage.setItem(getSettingsStorageKey(), JSON.stringify(sanitized));
  } catch {}
}

export function applySettingsToAudio(settings: PrismSettings): void {
    setAudioMuted(!settings.audioEnabled);
    setAudioVolume(settings.volume);
}
