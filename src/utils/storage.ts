/**
 * Persistência de treinos no AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Workout, ExerciseType, WORKOUT_STORAGE_KEY, validateWorkoutInput, createDefaultWorkout, DEFAULT_WORKOUT, generateWorkoutId, normalizeWorkoutMode } from '../types/workout';
import { readList, runExclusive } from './jsonStore';

export const STORAGE_KEY = WORKOUT_STORAGE_KEY;
export { DEFAULT_WORKOUT };

function parseWorkout(item: unknown): Workout | null {
  if (typeof item !== 'object' || item === null) return null;
  // Treinos gravados antes de existirem modos não têm exerciseType
  const w = { exerciseType: 'pushup', ...item } as Workout;
  const valid =
    typeof w.id === 'string' &&
    typeof w.name === 'string' &&
    (w.exerciseType === 'pushup' || w.exerciseType === 'manual-reps') &&
    typeof w.sets === 'number' &&
    typeof w.repsPerSet === 'number' &&
    typeof w.top === 'number' &&
    typeof w.restSeconds === 'number' &&
    typeof w.prepSeconds === 'number' &&
    typeof w.createdAt === 'number' &&
    typeof w.updatedAt === 'number';
  return valid ? normalizeWorkoutMode(w) : null;
}

/** Lança se a leitura falhar; usada por tudo que grava em seguida. */
async function readWorkouts(): Promise<{ exists: boolean; workouts: Workout[] }> {
  const { exists, items } = await readList(WORKOUT_STORAGE_KEY);
  return { exists, workouts: items.map(parseWorkout).filter((w): w is Workout => w !== null) };
}

/**
 * Carrega todos os treinos salvos.
 */
export async function loadWorkouts(): Promise<Workout[]> {
  try {
    return (await readWorkouts()).workouts;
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
export function addWorkout(workout: Omit<Workout, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  return runExclusive(async () => {
    const { workouts } = await readWorkouts();
    const now = Date.now();
    const newWorkout = normalizeWorkoutMode({
      ...workout,
      id: generateWorkoutId(),
      createdAt: now,
      updatedAt: now,
    });
    await saveWorkouts([newWorkout, ...workouts]); // Mais recentes primeiro
    return newWorkout.id;
  });
}

/**
 * Atualiza um treino existente.
 */
export function updateWorkout(id: string, updates: Partial<Workout>): Promise<void> {
  return runExclusive(async () => {
    const { workouts } = await readWorkouts();
    const index = workouts.findIndex(w => w.id === id);
    if (index >= 0) {
      workouts[index] = normalizeWorkoutMode({ ...workouts[index], ...updates, updatedAt: Date.now() });
      await saveWorkouts(workouts);
    }
  });
}

/**
 * Remove um treino.
 */
export function deleteWorkout(id: string): Promise<void> {
  return runExclusive(async () => {
    const { workouts } = await readWorkouts();
    await saveWorkouts(workouts.filter(w => w.id !== id));
  });
}

const COPY_SUFFIX = ' (cópia)';
const MAX_NAME_LENGTH = 50;

/**
 * Duplica um treino.
 * Retorna o ID do treino duplicado ou null se não encontrado.
 */
export function duplicateWorkout(id: string): Promise<string | null> {
  return runExclusive(async () => {
    const { workouts } = await readWorkouts();
    const original = workouts.find(w => w.id === id);
    if (!original) return null;

    const now = Date.now();
    const duplicate: Workout = {
      ...original,
      id: generateWorkoutId(),
      // Cópias de cópias não podem passar do limite, ou não salvam mais no editor
      name: original.name.slice(0, MAX_NAME_LENGTH - COPY_SUFFIX.length) + COPY_SUFFIX,
      createdAt: now,
      updatedAt: now,
    };
    await saveWorkouts([duplicate, ...workouts]);
    return duplicate.id;
  });
}

/**
 * Cria o treino padrão na primeira execução. Uma lista que o usuário esvaziou
 * continua vazia, e uma falha de leitura é propagada em vez de sobrescrever.
 * Retorna o ID do treino criado ou do primeiro existente, se houver.
 */
export function initializeDefaultWorkout(exerciseType: ExerciseType = 'pushup'): Promise<string | null> {
  return runExclusive(async () => {
    const { exists, workouts } = await readWorkouts();
    if (exists) return workouts[0]?.id ?? null;
    const defaultWorkout = createDefaultWorkout(exerciseType);
    await saveWorkouts([defaultWorkout]);
    return defaultWorkout.id;
  });
}

/**
 * Remove todos os treinos e reinicializa com o padrão.
 * Retorna o ID do treino padrão criado.
 */
export function resetAllWorkouts(): Promise<string> {
  return runExclusive(async () => {
    const defaultWorkout = createDefaultWorkout();
    await saveWorkouts([defaultWorkout]);
    return defaultWorkout.id;
  });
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
  const workout = normalizeWorkoutMode({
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
  });

  return { workout, errors: [] };
}