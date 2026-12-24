import type { Workout } from '../types/workout';

/** Rota da tela de treino de acordo com o modo. */
export function getWorkoutRoute(workout: Pick<Workout, 'id' | 'exerciseType'>) {
  return {
    pathname: workout.exerciseType === 'manual-reps'
      ? '/(auth)/workout-manual' as const
      : '/(auth)/workout' as const,
    params: { workoutId: workout.id },
  };
}
