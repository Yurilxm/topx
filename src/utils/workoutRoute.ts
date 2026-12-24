import type { Workout } from '../types/workout';

/** Rota da tela de treino de acordo com o modo. `startNow` já inicia a preparação. */
export function getWorkoutRoute(
  workout: Pick<Workout, 'id' | 'exerciseType'>,
  { startNow = false }: { startNow?: boolean } = {}
) {
  return {
    pathname: workout.exerciseType === 'manual-reps'
      ? '/(auth)/workout-manual' as const
      : '/(auth)/workout' as const,
    params: { workoutId: workout.id, ...(startNow && { start: '1' }) },
  };
}
