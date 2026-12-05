/**
 * Persistência de histórico de treinos concluídos no AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateWorkoutId as generateId } from '../types/workout';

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

/**
 * Carrega todo o histórico.
 */
export async function loadHistory(): Promise<HistoryItem[]> {
  try {
    const data = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (!data) return [];

    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];

    // Validar e filtrar itens válidos
    return parsed.filter((item): item is HistoryItem => {
      return (
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.workoutId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.date === 'number' &&
        typeof item.duration === 'number' &&
        typeof item.sets === 'number' &&
        typeof item.reps === 'number'
      );
    }).sort((a, b) => b.date - a.date); // Mais recentes primeiro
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
export async function addHistorySession(session: Omit<HistoryItem, 'id'>): Promise<string> {
  const history = await loadHistory();
  const newSession: HistoryItem = {
    ...session,
    id: generateId(),
  };
  history.unshift(newSession); // Mais recentes primeiro
  await saveHistory(history);
  return newSession.id;
}

/**
 * Remove uma sessão do histórico.
 */
export async function deleteHistorySession(id: string): Promise<void> {
  const history = await loadHistory();
  const filtered = history.filter(item => item.id !== id);
  await saveHistory(filtered);
}

/**
 * Limpa todo o histórico.
 */
export async function clearHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (error) {
    console.warn('Erro ao limpar histórico:', error);
    throw error;
  }
}