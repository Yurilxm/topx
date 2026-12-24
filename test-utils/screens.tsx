/**
 * Apoio aos testes de tela: telas e armazenamento reais sobre um AsyncStorage
 * em memória. Só navegação e módulos nativos são simulados (jest.setup.js).
 */

import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { render } from '@testing-library/react-native';
import * as expoRouter from 'expo-router';
import { WorkoutProvider } from '../src/context/WorkoutContext';
import { DEFAULT_SERIES_WORKOUT, DEFAULT_WORKOUT, Workout, WORKOUT_STORAGE_KEY } from '../src/types/workout';

export const PUSHUP: Workout = { ...DEFAULT_WORKOUT, id: 'flexao', name: 'Flexão forte', sets: 4, repsPerSet: 12, top: 4, restSeconds: 45 };
export const SERIES: Workout = { ...DEFAULT_SERIES_WORKOUT, id: 'barra', name: 'Barra', sets: 2, repsPerSet: 8, restSeconds: 5, prepSeconds: 3 };

export const memory = new Map<string, string>();

export function resetStorage(workouts?: unknown[]) {
  memory.clear();
  if (workouts) memory.set(WORKOUT_STORAGE_KEY, JSON.stringify(workouts));
  jest.mocked(AsyncStorage.getItem).mockImplementation(async (key) => memory.get(key) ?? null);
  jest.mocked(AsyncStorage.setItem).mockImplementation(async (key, value) => { memory.set(key, value); });
  jest.mocked(AsyncStorage.removeItem).mockImplementation(async (key) => { memory.delete(key); });
}

export const savedWorkouts = (): Workout[] => JSON.parse(memory.get(WORKOUT_STORAGE_KEY) ?? '[]');

export function setParams(params: Record<string, string>) {
  jest.mocked(expoRouter.useLocalSearchParams).mockReturnValue(params);
}

export const renderScreen = (screen: React.ReactElement) => render(<WorkoutProvider>{screen}</WorkoutProvider>);
