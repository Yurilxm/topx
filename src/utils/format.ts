/**
 * Utilitários de formatação.
 */

import type { ExerciseType } from '../types/workout';

/**
 * Formata milissegundos para MM:SS ou SS.
 */
export function formatTime(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes > 0) {
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${seconds}s`;
}

/**
 * Formata duração total para exibição (ex: "12 min 30s").
 */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes > 0) {
    return `${minutes} min ${seconds}s`;
  }
  return `${seconds}s`;
}

/**
 * Formata número com separador de milhares (pt-BR).
 */
export function formatNumber(num: number): string {
  return num.toLocaleString('pt-BR');
}

/**
 * Gera label amigável do treino para cards.
 * Ex: "20 séries × 10 rep · Top 2 · 30s descanso"; séries livres não têm Top.
 */
export function formatWorkoutSummary(workout: {
  exerciseType?: ExerciseType;
  sets: number;
  repsPerSet: number;
  top: number;
  restSeconds: number;
}): string {
  const sets = `${workout.sets} ${workout.sets === 1 ? 'série' : 'séries'} × ${workout.repsPerSet} rep`;
  const top = workout.exerciseType === 'manual-reps' ? '' : ` · Top ${workout.top}`;
  return `${sets}${top} · ${workout.restSeconds}s descanso`;
}