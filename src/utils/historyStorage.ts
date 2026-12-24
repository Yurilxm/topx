/**
 * Persistência de histórico de treinos concluídos no AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateWorkoutId as generateId } from '../types/workout';
import { readList, runExclusive } from './jsonStore';

export const HISTORY_STORAGE_KEY = 'topx_history_v1';

export interface HistoryItem {
  id: string;
  workoutId: string;
  name: string;
  date: number;
  duration: number;
  sets: number;
  reps: number;
}

function isHistoryItem(value: unknown): value is HistoryItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as HistoryItem;
  return (
    typeof item.id === 'string' &&
    typeof item.workoutId === 'string' &&
    typeof item.name === 'string' &&
    typeof item.date === 'number' &&
    typeof item.duration === 'number' &&
    typeof item.sets === 'number' &&
    typeof item.reps === 'number'
  );
}

/** Lança se a leitura falhar; usada por tudo que grava em seguida. */
async function readHistory(): Promise<HistoryItem[]> {
  const { items } = await readList(HISTORY_STORAGE_KEY);
  return items.filter(isHistoryItem).sort((a, b) => b.date - a.date); // Mais recentes primeiro
}

/**
 * Carrega todo o histórico.
 */
export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    return await readHistory();
  } catch (error) {
    console.warn('Erro ao carregar histórico:', error);
    return [];
  }
}

/**
 * Salva o histórico completo.
 */
export async function saveHistory(history: HistoryItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch (error) {
    console.warn('Erro ao salvar histórico:', error);
    throw error;
  }
}

/**
 * Adiciona uma nova sessão ao histórico.
 * Retorna o ID da sessão adicionada.
 */
export function addHistorySession(session: Omit<HistoryItem, 'id'>): Promise<string> {
  return runExclusive(async () => {
    const history = await readHistory();
    const newSession: HistoryItem = {
      ...session,
      id: generateId(),
    };
    await saveHistory([newSession, ...history]); // Mais recentes primeiro
    return newSession.id;
  });
}

/**
 * Remove uma sessão do histórico.
 */
export function deleteHistorySession(id: string): Promise<void> {
  return runExclusive(async () => {
    const history = await readHistory();
    await saveHistory(history.filter(item => item.id !== id));
  });
}

/**
 * Limpa todo o histórico.
 */
export function clearHistory(): Promise<void> {
  return runExclusive(async () => {
    try {
      await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch (error) {
      console.warn('Erro ao limpar histórico:', error);
      throw error;
    }
  });
}