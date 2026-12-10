/**
 * Persistência de treinos no AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Workout, ExerciseType, WORKOUT_STORAGE_KEY, validateWorkoutInput, createDefaultWorkout, DEFAULT_WORKOUT, generateWorkoutId } from '../types/workout';

export const STORAGE_KEY = WORKOUT_STORAGE_KEY;
export { DEFAULT_WORKOUT };

/**
 * Carrega todos os treinos salvos.
 */
export async function loadWorkouts(): Promise<Workout[]> {
  try {
    const data = await AsyncStorage.getItem(WORKOUT_STORAGE_KEY);
    if (!data) return [];

    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];

    // Validar e filtrar treinos válidos
    return parsed.filter((w): w is Workout => {
      return (
        typeof w === 'object' &&
        w !== null &&
        typeof w.id === 'string' &&
        typeof w.name === 'string' &&
        typeof w.exerciseType === 'string' &&
        (w.exerciseType === 'pushup' || w.exerciseType === 'manual-reps') &&
        typeof w.sets === 'number' &&
        typeof w.repsPerSet === 'number' &&
        typeof w.top === 'number' &&
        typeof w.restSeconds === 'number' &&
        typeof w.prepSeconds === 'number' &&
        typeof w.createdAt === 'number' &&
        typeof w.updatedAt === 'number'
      );
    });
  } catch (error) {
    console.warn('Erro ao carregar treinos:', error);
    return [];
  }
}

/**
 * Salva a lista completa de treinos.
 */
export async function saveWorkouts(workouts: Workout[]): Promise<void> {
  try {
    await AsyncStorage.setItem(WORKOUT_STORAGE_KEY, JSON.stringify(workouts));
  } catch (error) {
    console.warn('Erro ao salvar treinos:', error);
    throw error;
  }
}

/**
 * Adiciona um novo treino.
 * Retorna o ID do treino adicionado.
 */
export async function addWorkout(workout: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const workouts = await loadWorkouts();
  const now = Date.now();
  const newWorkout: Workout = {
    ...workout,
    id: generateWorkoutId(),
    createdAt: now,
    updatedAt: now,
  };
  workouts.unshift(newWorkout); // Mais recentes primeiro
  await saveWorkouts(workouts);
  return newWorkout.id;
}

/**
 * Atualiza um treino existente.
 */
export async function updateWorkout(id: string, updates: Partial<Workout>): Promise<void> {
  const workouts = await loadWorkouts();
  const index = workouts.findIndex(w => w.id === id);
  if (index >= 0) {
    workouts[index] = { ...workouts[index], ...updates, updatedAt: Date.now() };
    await saveWorkouts(workouts);
  }
}

/**
 * Remove um treino.
 */
export async function deleteWorkout(id: string): Promise<void> {
  const workouts = await loadWorkouts();
  const filtered = workouts.filter(w => w.id !== id);
  await saveWorkouts(filtered);
}

/**
 * Duplica um treino.
 * Retorna o ID do treino duplicado ou null se não encontrado.
 */
export async function duplicateWorkout(id: string): Promise<string | null> {
  const workouts = await loadWorkouts();
  const original = workouts.find(w => w.id === id);
  if (!original) return null;

  const duplicate: Workout = {
    ...original,
    id: generateWorkoutId(),
    name: `${original.name} (cópia)`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  workouts.unshift(duplicate);
  await saveWorkouts(workouts);
  return duplicate.id;
}

/**
 * Inicializa com treino padrão se vazio.
 * Retorna o ID do treino criado ou o primeiro existente.
 */
export async function initializeDefaultWorkout(exerciseType: ExerciseType = 'pushup'): Promise<string> {
  const workouts = await loadWorkouts();
  if (workouts.length === 0) {
    const defaultWorkout = createDefaultWorkout(exerciseType);
    await saveWorkouts([defaultWorkout]);
    return defaultWorkout.id;
  }
  return workouts[0].id;
}

/**
 * Remove todos os treinos e reinicializa com o padrão.
 * Retorna o ID do treino padrão criado.
 */
export async function resetAllWorkouts(): Promise<string> {
  try {
    await AsyncStorage.removeItem(WORKOUT_STORAGE_KEY);
    const defaultWorkout = createDefaultWorkout();
    await saveWorkouts([defaultWorkout]);
    return defaultWorkout.id;
  } catch (error) {
    console.warn('Erro ao resetar treinos:', error);
    throw error;
  }
}

/**
 * Valida e cria treino a partir de dados do formulário.
 */
export function createWorkoutFromForm(data: {
  name: string;
  sets: number;
  repsPerSet: number;
  top: number;
  restSeconds: number;
  prepSeconds: number;
  exerciseType?: ExerciseType;
}): { workout: Workout | null; errors: string[] } {
  const exerciseType = data.exerciseType || 'pushup';
  const errors = validateWorkoutInput({ ...data, exerciseType });
  if (errors.length > 0) {
    return { workout: null, errors };
  }

  const now = Date.now();
  const workout: Workout = {
    id: generateWorkoutId(),
    name: data.name.trim(),
    exerciseType,
    sets: data.sets,
    repsPerSet: data.repsPerSet,
    top: data.top,
    restSeconds: data.restSeconds,
    prepSeconds: data.prepSeconds,
    createdAt: now,
    updatedAt: now,
  };

  return { workout, errors: [] };
}