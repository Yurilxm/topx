import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/**
 * Enquanto `active`, o botão voltar do Android chama `onBack` em vez de sair da
 * tela. `onBack` deve ser estável.
 */
export function useBackHandler(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => subscription.remove();
  }, [active, onBack]);
}
