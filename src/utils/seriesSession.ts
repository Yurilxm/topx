/**
 * Sessão do modo "Séries livres": preparação → série → descanso → … → fim.
 * Só a preparação e o descanso têm tempo; a série dura até o usuário concluí-la.
 * Lógica pura: o relógio chega em cada ação (`now`, em ms).
 */

import type { WorkoutPhase } from '../types/timeline';
import type { Workout } from '../types/workout';

export type SeriesPlan = Pick<Workout, 'sets' | 'repsPerSet' | 'restSeconds' | 'prepSeconds'>;

export interface SeriesState {
  phase: WorkoutPhase;
  currentSet: number;        // 1-based
  completedSets: number;
  reps: number;              // contadas na série atual
  repsBySet: number[];       // feitas em cada série concluída
  remainingMs: number;       // da preparação ou do descanso
  isPaused: boolean;
  elapsedMs: number;         // tempo de treino, sem as pausas
  lastNow: number;
}

export type SeriesAction =
  | { type: 'start' | 'pause' | 'tick' | 'completeSet' | 'skipRest'; now: number }
  | { type: 'addReps'; delta: number }
  | { type: 'setReps'; reps: number }
  | { type: 'restart' };

export const MAX_REPS = 999;

export function createSeriesState(plan: SeriesPlan): SeriesState {
  return {
    phase: 'preparing',
    currentSet: 1,
    completedSets: 0,
    reps: 0,
    repsBySet: [],
    remainingMs: plan.prepSeconds * 1000,
    isPaused: true,
    elapsedMs: 0,
    lastNow: 0,
  };
}

/** Avança o relógio e, se o tempo da fase acabou, abre a série. */
function advance(state: SeriesState, now: number): SeriesState {
  if (state.isPaused || state.phase === 'completed') return state;

  const delta = Math.max(0, now - state.lastNow);
  const next = { ...state, lastNow: now, elapsedMs: state.elapsedMs + delta };
  if (state.phase === 'working') return next;

  next.remainingMs = Math.max(0, state.remainingMs - delta);
  return next.remainingMs === 0 ? openSet(next) : next;
}

function openSet(state: SeriesState): SeriesState {
  return { ...state, phase: 'working', currentSet: state.completedSets + 1, reps: 0, remainingMs: 0 };
}

function clampReps(reps: number): number {
  return Number.isFinite(reps) ? Math.min(MAX_REPS, Math.max(0, Math.trunc(reps))) : 0;
}

export function seriesReducer(plan: SeriesPlan, state: SeriesState, action: SeriesAction): SeriesState {
  switch (action.type) {
    case 'start':
      if (!state.isPaused || state.phase === 'completed') return state;
      return advance({ ...state, isPaused: false, lastNow: action.now }, action.now);

    case 'pause':
      if (state.isPaused || state.phase === 'completed') return state;
      return { ...advance(state, action.now), isPaused: true };

    case 'tick':
      return advance(state, action.now);

    case 'addReps': {
      if (state.phase !== 'working') return state;
      return { ...state, reps: clampReps(state.reps + action.delta) };
    }

    case 'setReps':
      if (state.phase !== 'working') return state;
      return { ...state, reps: clampReps(action.reps) };

    case 'completeSet': {
      if (state.phase !== 'working') return state;
      const current = advance(state, action.now);
      const done: SeriesState = {
        ...current,
        completedSets: current.completedSets + 1,
        // Quem não usou o contador fez a meta da série
        repsBySet: [...current.repsBySet, current.reps || plan.repsPerSet],
        reps: 0,
      };
      if (done.completedSets >= plan.sets) {
        return { ...done, phase: 'completed', isPaused: true, remainingMs: 0 };
      }
      if (plan.restSeconds <= 0) return openSet(done);
      return { ...done, phase: 'resting', remainingMs: plan.restSeconds * 1000 };
    }

    case 'skipRest':
      if (state.phase !== 'resting' || state.isPaused) return state;
      return openSet(advance(state, action.now));

    case 'restart':
      return createSeriesState(plan);
  }
}

export type SeriesCue = 'prep' | 'rest' | 'setStart' | 'setEnd' | 'complete';

/** Aviso sonoro/tátil correspondente a uma mudança de estado, se houver. */
export function getSeriesCue(previous: SeriesState, next: SeriesState): SeriesCue | null {
  if (previous.phase !== next.phase || previous.completedSets !== next.completedSets) {
    if (next.phase === 'completed') return 'complete';
    if (next.phase === 'resting') return 'setEnd';
    if (next.phase === 'working') return 'setStart';
    return null;
  }
  if (next.isPaused || (next.phase !== 'preparing' && next.phase !== 'resting')) return null;

  // Um aviso por segundo nos três últimos, como no modo Top
  const second = Math.ceil(next.remainingMs / 1000);
  if (second > 3 || second < 1) return null;
  const justStarted = previous.isPaused;
  if (second === Math.ceil(previous.remainingMs / 1000) && !justStarted) return null;
  return next.phase === 'preparing' ? 'prep' : 'rest';
}
