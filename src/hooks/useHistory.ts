/**
 * Hook para gerenciar histórico de treinos.
 */

import { useState, useEffect, useCallback } from 'react';
import { loadHistory, addHistorySession, deleteHistorySession, clearHistory, HistoryItem } from '../utils/historyStorage';

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshHistory = useCallback(async () => {
    try {
      const loaded = await loadHistory();
      setHistory(loaded);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshHistory().then(() => {
      if (isMounted) {
        setIsLoading(false);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [refreshHistory]);

  const addSession = useCallback(async (session: Omit<HistoryItem, 'id'>) => {
    await addHistorySession(session);
    await refreshHistory();
  }, [refreshHistory]);

  const removeSession = useCallback(async (id: string) => {
    await deleteHistorySession(id);
    await refreshHistory();
  }, [refreshHistory]);

  const resetHistory = useCallback(async () => {
    await clearHistory();
    await refreshHistory();
  }, [refreshHistory]);

  return {
    history,
    isLoading,
    refreshHistory,
    addSession,
    removeSession,
    resetHistory,
  };
}