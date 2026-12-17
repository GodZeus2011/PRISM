const DEV_SESSION_KEY = 'prism_dev_session_v1';

let cachedDevEnabled: boolean | null = null;

export function isDevToolsEnabled(): boolean {
  if (cachedDevEnabled !== null) return cachedDevEnabled;

  const envDev = Boolean(import.meta.env?.DEV) || import.meta.env?.VITE_DEV_TOOLS === 'true';

  if (typeof window === 'undefined') {
    cachedDevEnabled = envDev;
    return cachedDevEnabled;
  }

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('player') === '1' || params.get('dev') === '0') {
      window.sessionStorage.setItem(DEV_SESSION_KEY, '0');
      cachedDevEnabled = false;
      return false;
    }
    if (params.get('dev') === '1') {
      window.sessionStorage.setItem(DEV_SESSION_KEY, '1');
      cachedDevEnabled = true;
      return true;
    }
    const stored = window.sessionStorage.getItem(DEV_SESSION_KEY);
    if (stored === '1') {
      cachedDevEnabled = true;
      return true;
    }
    if (stored === '0') {
      cachedDevEnabled = false;
      return false;
    }
  } catch {
  }

  cachedDevEnabled = envDev;
  return cachedDevEnabled;
}

export function getProgressStorageKey(): string {
  return isDevToolsEnabled() ? 'prism_progress_dev_v1' : 'prism_progress_v1';
}

export function getSettingsStorageKey(): string {
  return isDevToolsEnabled() ? 'prism_settings_dev_v1' : 'prism_settings_v1';
}
