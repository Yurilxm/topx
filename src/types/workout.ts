/**
 * Modelo de treino do TopX.
 * Cada treino define séries, repetições, "top" (segundos por repetição),
 * descanso entre séries e tempo de preparação.
 */

export type ExerciseType = 'pushup' | 'manual-reps';

export interface Workout {
  id: string;
  name: string;
  exerciseType: ExerciseType; // Tipo de exercício
  sets: number;               // Número de séries
  repsPerSet: number;         // Repetições por série (para manual-reps = meta)
  top: number;                // Segundos por repetição (ex: 2 = Top 2); NO_TOP em manual-reps
  restSeconds: number;        // Descanso entre séries
  prepSeconds: number;        // Contagem de preparação (padrão 5)
  createdAt: number;          // Timestamp de criação
  updatedAt: number;          // Timestamp de atualização
}

export const DEFAULT_PREP_SECONDS = 5;

export const DEFAULT_WORKOUT: Workout = {
  id: 'default',
  name: '20x10 no Top 2',
  exerciseType: 'pushup',
  sets: 20,
  repsPerSet: 10,
  top: 2,
  restSeconds: 30,
  prepSeconds: 10,
  createdAt: 0,
  updatedAt: 0,
};

/** Valor de `top` nos treinos que não usam Top (séries livres). */
export const NO_TOP = 0;

export const DEFAULT_SERIES_WORKOUT: Workout = {
  id: 'default-series',
  name: 'Abdominal 3x10',
  exerciseType: 'manual-reps',
  sets: 3,
  repsPerSet: 10,
  top: NO_TOP,
  restSeconds: 60,
  prepSeconds: 10,
  createdAt: 0,
  updatedAt: 0,
};

/**
 * Deixa o `top` coerente com o modo, para que trocar de modo não deixe resto
 * do anterior no treino salvo.
 */
export function normalizeWorkoutMode(workout: Workout): Workout {
  if (workout.exerciseType === 'manual-reps') {
    return workout.top === NO_TOP ? workout : { ...workout, top: NO_TOP };
  }
  return workout.top >= 1 ? workout : { ...workout, top: DEFAULT_WORKOUT.top };
}

export const WORKOUT_STORAGE_KEY = '@topx:workouts';

/**
 * Validação centralizada dos campos do treino.
 * Retorna objeto com erros por campo.
 */
function validateWorkoutFields(input: Partial<Workout>): Partial<Record<keyof Workout, string>> {
  const errors: Partial<Record<keyof Workout, string>> = {};

  if (!input.name || input.name.trim().length === 0) {
    errors.name = 'Nome é obrigatório';
  } else if (input.name.trim().length > 50) {
    errors.name = 'Nome deve ter no máximo 50 caracteres';
  }

  if (typeof input.sets !== 'number' || input.sets < 1 || input.sets > 100) {
    errors.sets = 'Séries deve ser entre 1 e 100';
  }

  if (typeof input.repsPerSet !== 'number' || input.repsPerSet < 1 || input.repsPerSet > 100) {
    errors.repsPerSet = 'Repetições por série deve ser entre 1 e 100';
  }

  // Top é obrigatório apenas para pushup
  const isPushup = input.exerciseType === 'pushup' || !input.exerciseType;
  if (isPushup) {
    if (typeof input.top !== 'number' || input.top < 1 || input.top > 10) {
      errors.top = 'Top deve ser entre 1 e 10 segundos';
    }
  }

  if (typeof input.restSeconds !== 'number' || input.restSeconds < 0 || input.restSeconds > 300) {
    errors.restSeconds = 'Descanso deve ser entre 0 e 300 segundos';
  }

  if (typeof input.prepSeconds !== 'number' || input.prepSeconds < 0 || input.prepSeconds > 60) {
    errors.prepSeconds = 'Preparação deve ser entre 0 e 60 segundos';
  }

  return errors;
}

/**
 * Validação dos campos do treino - retorna array de mensagens de erro.
 */
export function validateWorkoutInput(input: Partial<Workout>): string[] {
  const fieldErrors = validateWorkoutFields(input);
  return Object.values(fieldErrors);
}

/**
 * Validação dos campos do treino - retorna objeto com erros por campo (para formulários).
 */
export function validateWorkout(input: Partial<Workout>): Partial<Record<keyof Workout, string>> {
  return validateWorkoutFields(input);
}

/**
 * Cria um treino padrão para primeira execução.
 */
export function createDefaultWorkout(exerciseType: ExerciseType = 'pushup'): Workout {
  const now = Date.now();
  return {
    ...(exerciseType === 'pushup' ? DEFAULT_WORKOUT : DEFAULT_SERIES_WORKOUT),
    id: generateWorkoutId(),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Gera um ID único (UUID v4) - polyfill para ambientes sem crypto.randomUUID.
 */
function generateUUID(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  // Fallback RFC4122 v4
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  }) as `${string}-${string}-${string}-${string}-${string}`;
}

/**
 * Gera um ID único para novo treino.
 */
export function generateWorkoutId(): string {
  return generateUUID();
}

/**
 * Rótulo amigável do Top (ex: "Top 2").
 */
export function getTopLabel(top: number): string {
  return `Top ${top}`;
}

/**
 * Calcula o tempo total do treino em segundos. Em séries livres (sem Top) o
 * tempo das repetições é desconhecido: conta só preparação e descansos.
 */
export function calculateTotalDuration(
  workout: Pick<Workout, 'sets' | 'repsPerSet' | 'top' | 'restSeconds' | 'prepSeconds'>
): number {
  const workTimePerSet = workout.repsPerSet * workout.top;
  const totalWorkTime = workout.sets * workTimePerSet;
  const totalRestTime = (workout.sets - 1) * workout.restSeconds;
  const prepTime = workout.prepSeconds;
  return totalWorkTime + totalRestTime + prepTime;
}