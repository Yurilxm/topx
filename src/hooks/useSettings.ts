/**
 * Hook para ler e escrever preferências do usuário.
 * Usa SecureStore com fallback para AsyncStorage.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS, SETTINGS_DEFAULTS } from '../constants/settings';

export interface Settings {
  haptics: boolean;
  sounds: boolean;
  keepAwake: boolean;
  autoStart: boolean;
}

export interface SettingsActions {
  setHaptics: (value: boolean) => Promise<void>;
  setSounds: (value: boolean) => Promise<void>;
  setKeepAwake: (value: boolean) => Promise<void>;
  setAutoStart: (value: boolean) => Promise<void>;
}

async function getItem(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    // Fallback para AsyncStorage
    return await AsyncStorage.getItem(key);
  }
}

async function setItem(key: string, value: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // Fallback para AsyncStorage
    await AsyncStorage.setItem(key, value);
  }
}

export function useSettings(): Settings & SettingsActions {
  const [haptics, setHapticsState] = useState<boolean>(SETTINGS_DEFAULTS.haptics);
  const [sounds, setSoundsState] = useState<boolean>(SETTINGS_DEFAULTS.sounds);
  const [keepAwake, setKeepAwakeState] = useState<boolean>(SETTINGS_DEFAULTS.keepAwake);
  const [autoStart, setAutoStartState] = useState<boolean>(SETTINGS_DEFAULTS.autoStart);
  const [loaded, setLoaded] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const [h, s, k, a] = await Promise.all([
        getItem(STORAGE_KEYS.HAPTICS_ENABLED),
        getItem(STORAGE_KEYS.SOUNDS_ENABLED),
        getItem(STORAGE_KEYS.KEEP_AWAKE),
        getItem(STORAGE_KEYS.AUTO_START),
      ]);
      setHapticsState(h !== 'false');
      setSoundsState(s !== 'false');
      setKeepAwakeState(k !== 'false');
      setAutoStartState(a === 'true');
    } catch {
      // Usar defaults
    } finally {
      setLoaded(true);
    }
  }, []);

  // Load settings on mount
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSettings();
  }, [loadSettings]);

  const setHaptics = useCallback(async (value: boolean) => {
    setHapticsState(value);
    await setItem(STORAGE_KEYS.HAPTICS_ENABLED, value.toString());
  }, []);

  const setSounds = useCallback(async (value: boolean) => {
    setSoundsState(value);
    await setItem(STORAGE_KEYS.SOUNDS_ENABLED, value.toString());
  }, []);

  const setKeepAwake = useCallback(async (value: boolean) => {
    setKeepAwakeState(value);
    await setItem(STORAGE_KEYS.KEEP_AWAKE, value.toString());
  }, []);

  const setAutoStart = useCallback(async (value: boolean) => {
    setAutoStartState(value);
    await setItem(STORAGE_KEYS.AUTO_START, value.toString());
  }, []);

  // Return memoized object with getters and setters
  return useMemo(
    () => ({
      haptics,
      sounds,
      keepAwake,
      autoStart,
      setHaptics,
      setSounds,
      setKeepAwake,
      setAutoStart,
    }),
    [haptics, sounds, keepAwake, autoStart, setHaptics, setSounds, setKeepAwake, setAutoStart]
  );
}

/**
 * Hook para ouvir mudanças nas settings (para re-render quando necessário).
 */
export function useSettingsListener(onChange: () => void): void {
  useEffect(() => {
    // Em React Native, não há evento nativo de mudança no SecureStore
    // Podemos usar um workaround com storage event ou apenas confiar no reload da tela
    // Por simplicidade, não implementamos listener ativo aqui
  }, [onChange]);
}