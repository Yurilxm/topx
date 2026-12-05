/**
 * Utilitários de formatação.
 */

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
 * Ex: "20 séries × 10 rep • Top 2 • 30s descanso"
 */
export function formatWorkoutSummary(workout: {
  sets: number;
  repsPerSet: number;
  top: number;
  restSeconds: number;
}): string {
  return `${workout.sets} séries × ${workout.repsPerSet} rep · Top ${workout.top} · ${workout.restSeconds}s descanso`;
}