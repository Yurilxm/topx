/**
 * Constantes centralizadas de configurações do app.
 * Usadas por useSettings, SettingsScreen e storage.
 */

export const STORAGE_KEYS = {
  HAPTICS_ENABLED: 'topx_haptics_enabled',
  SOUNDS_ENABLED: 'topx_sounds_enabled',
  KEEP_AWAKE: 'topx_keep_awake',
  AUTO_START: 'topx_auto_start',
} as const;

export const SETTINGS_DEFAULTS = {
  haptics: true,
  sounds: true,
  keepAwake: true,
  autoStart: false,
} as const;

export type SettingsKey = keyof typeof STORAGE_KEYS;
export type SettingsDefaults = typeof SETTINGS_DEFAULTS;