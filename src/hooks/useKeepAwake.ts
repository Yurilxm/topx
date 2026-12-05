/**
 * Hook para manter a tela acordada durante o treino.
 */

import { useEffect } from 'react';
import { Platform } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

export function useKeepAwake(enabled: boolean) {
  useEffect(() => {
    let mounted = true;
    if (enabled && Platform.OS !== 'web') {
      activateKeepAwakeAsync().catch(console.warn);
    } else if (!enabled && Platform.OS !== 'web') {
      deactivateKeepAwake();
    }
    return () => {
      mounted = false;
      if (Platform.OS !== 'web') {
        deactivateKeepAwake();
      }
    };
  }, [enabled]);
}