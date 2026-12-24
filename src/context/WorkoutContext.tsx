/**
 * Context global para gerenciamento de treinos.
 */

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Workout } from '../types/workout';
import {
  loadWorkouts,
  addWorkout,
  updateWorkout,
  deleteWorkout,
  duplicateWorkout,
  initializeDefaultWorkout,
  createWorkoutFromForm,
  resetAllWorkouts,
} from '../utils/storage';
import { clearHistory } from '../utils/historyStorage';

interface WorkoutContextValue {
  workouts: Workout[];
  isLoading: boolean;
  refreshWorkouts: () => Promise<void>;
  /** Em caso de sucesso, `id` é o do treino criado. */
  createWorkout: (data: Parameters<typeof createWorkoutFromForm>[0]) => Promise<{ success: boolean; errors: string[]; id?: string }>;
  editWorkout: (id: string, data: Parameters<typeof createWorkoutFromForm>[0]) => Promise<{ success: boolean; errors: string[] }>;
  removeWorkout: (id: string) => Promise<void>;
  copyWorkout: (id: string) => Promise<void>;
  getWorkout: (id: string) => Workout | undefined;
  resetWorkouts: () => Promise<void>;
}

const WorkoutContext = createContext<WorkoutContextValue | null>(null);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshWorkouts = useCallback(async () => {
    const loaded = await loadWorkouts();
    setWorkouts(loaded);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    initializeDefaultWorkout()
      .catch((error) => console.warn('Erro ao preparar treinos:', error))
      .then(refreshWorkouts);
  }, [refreshWorkouts]);

  const createWorkout = useCallback(async (data: Parameters<typeof createWorkoutFromForm>[0]) => {
    const { workout, errors } = createWorkoutFromForm(data);
    if (!workout || errors.length > 0) {
      return { success: false, errors };
    }
    const id = await addWorkout(workout);
    await refreshWorkouts();
    return { success: true, errors: [], id };
  }, [refreshWorkouts]);

  const editWorkout = useCallback(async (id: string, data: Parameters<typeof createWorkoutFromForm>[0]) => {
    const { workout, errors } = createWorkoutFromForm(data);
    if (!workout || errors.length > 0) {
      return { success: false, errors };
    }
    // Pass only the partial updates (data) to updateWorkout
    await updateWorkout(id, data);
    await refreshWorkouts();
    return { success: true, errors: [] };
  }, [refreshWorkouts]);

  const removeWorkout = useCallback(async (id: string) => {
    await deleteWorkout(id);
    await refreshWorkouts();
  }, [refreshWorkouts]);

  const copyWorkout = useCallback(async (id: string) => {
    await duplicateWorkout(id);
    await refreshWorkouts();
  }, [refreshWorkouts]);

  const getWorkout = useCallback((id: string) => {
    return workouts.find(w => w.id === id);
  }, [workouts]);

  const resetWorkouts = useCallback(async () => {
    await resetAllWorkouts();
    await clearHistory();
    await refreshWorkouts();
  }, [refreshWorkouts]);

  return (
    <WorkoutContext.Provider
      value={{
        workouts,
        isLoading,
        refreshWorkouts,
        createWorkout,
        editWorkout,
        removeWorkout,
        copyWorkout,
        getWorkout,
        resetWorkouts,
      }}
    >
      {children}
    </WorkoutContext.Provider>
  );
}

export function useWorkouts() {
  const context = useContext(WorkoutContext);
  if (!context) {
    throw new Error('useWorkouts deve ser usado dentro de WorkoutProvider');
  }
  return context;
}

export function useAddWorkout() {
  const { createWorkout } = useWorkouts();
  return createWorkout;
}

export function useUpdateWorkout() {
  const { editWorkout } = useWorkouts();
  return editWorkout;
}

export function useDeleteWorkout() {
  const { removeWorkout } = useWorkouts();
  return removeWorkout;
}

export function useDuplicateWorkout() {
  const { copyWorkout } = useWorkouts();
  return copyWorkout;
}

export function useGetWorkout() {
  const { getWorkout } = useWorkouts();
  return getWorkout;
}

export function useResetWorkouts() {
  const { resetWorkouts } = useWorkouts();
  return resetWorkouts;
}