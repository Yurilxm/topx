/**
 * Timeline (linha do tempo) do treino.
 * Pré-calcula todos os eventos para evitar drift durante a execução.
 */

import { Workout } from './workout';

export type TimelineEventType =
  | 'prep_start'
  | 'prep_beep'
  | 'prep_end'
  | 'set_start'
  | 'set_start_beep'
  | 'rep_beep'
  | 'set_end_beep'
  | 'set_end'
  | 'rest_start'
  | 'rest_beep'
  | 'rest_end'
  | 'workout_complete';

export interface TimelineEvent {
  type: TimelineEventType;
  timestamp: number;        // Timestamp absoluto em ms desde início do treino
  setIndex?: number;        // Índice da série (0-based)
  repIndex?: number;        // Índice da repetição (0-based)
  isLastSet?: boolean;      // Se é a última série
}

export interface Timeline {
  events: TimelineEvent[];
  totalDuration: number;    // Duração total em ms
  prepDuration: number;     // Duração da preparação em ms
}

/**
 * Fase atual do treino para UI.
 */
export type WorkoutPhase =
  | 'preparing'
  | 'working'
  | 'resting'
  | 'completed';

/**
 * Estado computado do timer para a UI.
 */
export interface TimerState {
  phase: WorkoutPhase;
  currentSet: number;       // 1-based
  totalSets: number;
  currentRep: number;       // 1-based (durante working)
  totalReps: number;        // repsPerSet
  timeRemainingInPhase: number; // ms restantes na fase atual
  overallProgress: number;  // 0-1
  isPaused: boolean;
}

/**
 * Gera a timeline completa a partir de um treino.
 * A timeline é uma lista ordenada de eventos com timestamps absolutos.
 */
export function generateTimeline(workout: Workout): Timeline {
  const events: TimelineEvent[] = [];
  let currentTime = 0;

  // --- Preparação ---
  events.push({
    type: 'prep_start',
    timestamp: currentTime,
  });

  // Bipes nos 3 últimos segundos da preparação (1 por segundo)
  for (let i = workout.prepSeconds - 3; i < workout.prepSeconds; i++) {
    if (i >= 0) {
      events.push({
        type: 'prep_beep',
        timestamp: currentTime + i * 1000,
      });
    }
  }

  events.push({
    type: 'prep_end',
    timestamp: currentTime + workout.prepSeconds * 1000,
  });

  currentTime += workout.prepSeconds * 1000;
  const prepDuration = workout.prepSeconds * 1000;

  // --- Séries ---
  for (let setIndex = 0; setIndex < workout.sets; setIndex++) {
    const isLastSet = setIndex === workout.sets - 1;

    // Início da série
    events.push({
      type: 'set_start',
      timestamp: currentTime,
      setIndex,
      isLastSet,
    });

    // Bipe imediato no início da série (primeira flexão)
    events.push({
      type: 'set_start_beep',
      timestamp: currentTime,
      setIndex,
      isLastSet,
    });

    // Repetições - um bipe a cada N segundos (o Top)
    for (let repIndex = 0; repIndex < workout.repsPerSet; repIndex++) {
      events.push({
        type: 'rep_beep',
        timestamp: currentTime + repIndex * workout.top * 1000,
        setIndex,
        repIndex,
      });
    }

    // Bipe extra no fim da série (última repetição concluída)
    events.push({
      type: 'set_end_beep',
      timestamp: currentTime + workout.repsPerSet * workout.top * 1000,
      setIndex,
      isLastSet,
    });

    // Fim da série (marcador de fase)
    events.push({
      type: 'set_end',
      timestamp: currentTime + workout.repsPerSet * workout.top * 1000,
      setIndex,
      isLastSet,
    });

    currentTime += workout.repsPerSet * workout.top * 1000;

    // Descanso entre séries (exceto após a última ou se descanso for 0)
    if (!isLastSet && workout.restSeconds > 0) {
      events.push({
        type: 'rest_start',
        timestamp: currentTime,
        setIndex,
      });

      // Bipes constantes nos 3 últimos segundos do descanso (1 por segundo)
      for (let i = workout.restSeconds - 3; i < workout.restSeconds; i++) {
        if (i >= 0) {
          events.push({
            type: 'rest_beep',
            timestamp: currentTime + i * 1000,
            setIndex,
          });
        }
      }

      events.push({
        type: 'rest_end',
        timestamp: currentTime + workout.restSeconds * 1000,
        setIndex,
      });

      currentTime += workout.restSeconds * 1000;
    }
  }

  // Fim do treino
  events.push({
    type: 'workout_complete',
    timestamp: currentTime,
  });

  return {
    events,
    totalDuration: currentTime,
    prepDuration,
  };
}

import { computeTimerState } from '../utils/computeTimerState';

export { computeTimerState };

/**
 * Obtém o próximo evento de bipe para tocar som.
 */
export function getNextBeepEvent(
  timeline: Timeline,
  elapsedMs: number,
  lastPlayedTimestamp: number
): TimelineEvent | null {
  for (const event of timeline.events) {
    const isBeepEvent = [
      'prep_beep',
      'set_start_beep',
      'rep_beep',
      'set_end_beep',
      'set_end',
      'rest_beep',
      'workout_complete',
    ].includes(event.type);

    if (isBeepEvent && event.timestamp > elapsedMs && event.timestamp > lastPlayedTimestamp) {
      return event;
    }
  }
  return null;
}

/**
 * Verifica se deve tocar bipe agora (dentro de uma janela de tolerância).
 */
export function shouldPlayBeep(
  event: TimelineEvent,
  elapsedMs: number,
  toleranceMs: number = 50
): boolean {
  return Math.abs(event.timestamp - elapsedMs) <= toleranceMs;
}