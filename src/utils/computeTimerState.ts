/**
 * Função pura para computar estado do timer a partir da timeline.
 * Versão unificada usada tanto pelo TimerEngine quanto para testes/UI.
 */

import { Timeline, TimelineEvent, TimerState, WorkoutPhase } from '../types/timeline';

export function computeTimerState(
  timeline: Timeline,
  elapsedMs: number,
  isPaused: boolean
): TimerState {
  const { events, totalDuration, prepDuration } = timeline;

  // Encontrar o próximo evento futuro
  let nextEvent: TimelineEvent | null = null;
  let lastEvent: TimelineEvent | null = null;

  for (const event of events) {
    if (event.timestamp > elapsedMs) {
      nextEvent = event;
      break;
    }
    lastEvent = event;
  }

  // Se passou do fim
  if (!nextEvent) {
    return {
      phase: 'completed',
      currentSet: timeline.events.filter(e => e.type === 'set_start').length,
      totalSets: timeline.events.filter(e => e.type === 'set_start').length,
      currentRep: 0,
      totalReps: 0,
      timeRemainingInPhase: 0,
      overallProgress: 1,
      isPaused,
    };
  }

  const overallProgress = Math.min(elapsedMs / totalDuration, 1);

  // Encontrar o fim da fase atual
  let phaseEndTimestamp = nextEvent.timestamp;
  if (lastEvent) {
    switch (lastEvent.type) {
      case 'prep_start':
      case 'prep_beep':
        // Fase de preparação termina no prep_end
        const prepEndEvent = events.find(e => e.type === 'prep_end');
        phaseEndTimestamp = prepEndEvent ? prepEndEvent.timestamp : nextEvent.timestamp;
        break;
      case 'prep_end':
      case 'set_start':
      case 'set_start_beep':
      case 'rep_beep':
      case 'set_end_beep':
        // Fase de trabalho termina no set_end
        const setEndEvent = events.find(e => e.type === 'set_end' && e.setIndex === lastEvent.setIndex);
        phaseEndTimestamp = setEndEvent ? setEndEvent.timestamp : nextEvent.timestamp;
        break;
      case 'set_end':
      case 'rest_start':
      case 'rest_beep':
        // Fase de descanso termina no rest_end
        const restEndEvent = events.find(e => e.type === 'rest_end' && e.setIndex === lastEvent.setIndex);
        phaseEndTimestamp = restEndEvent ? restEndEvent.timestamp : nextEvent.timestamp;
        break;
      case 'rest_end':
        // Próxima fase de trabalho termina no próximo set_end
        const nextSetEndEvent = events.find(e => e.type === 'set_end' && e.setIndex === (lastEvent.setIndex ?? 0) + 1);
        phaseEndTimestamp = nextSetEndEvent ? nextSetEndEvent.timestamp : nextEvent.timestamp;
        break;
    }
  } else {
    // Antes do primeiro evento (prep_start)
    const prepEndEvent = events.find(e => e.type === 'prep_end');
    phaseEndTimestamp = prepEndEvent ? prepEndEvent.timestamp : prepDuration;
  }

  // Determinar fase atual baseada no último evento processado
  let phase: WorkoutPhase = 'preparing';
  let currentSet = 1;
  let currentRep = 1;
  let totalReps = 0;
  let timeRemainingInPhase = Math.max(0, phaseEndTimestamp - elapsedMs);

  if (lastEvent) {
    // Calcular totalReps para o set atual se necessário
    const getTotalReps = (setIndex: number) => events.filter(e => e.type === 'rep_beep' && e.setIndex === setIndex).length;

    switch (lastEvent.type) {
      case 'prep_start':
      case 'prep_beep':
        phase = 'preparing';
        currentSet = 1;
        currentRep = 0;
        totalReps = 0;
        break;

      case 'prep_end':
      case 'set_start':
      case 'set_start_beep':
        phase = 'working';
        currentSet = (lastEvent.setIndex ?? 0) + 1;
        currentRep = 1;
        totalReps = getTotalReps(lastEvent.setIndex ?? 0);
        break;

      case 'rep_beep':
      case 'set_end_beep':
        phase = 'working';
        currentSet = (lastEvent.setIndex ?? 0) + 1;
        totalReps = getTotalReps(lastEvent.setIndex ?? 0);
        currentRep = Math.min((lastEvent.repIndex ?? 0) + 1, totalReps);
        break;

      case 'set_end':
        phase = 'resting';
        currentSet = (lastEvent.setIndex ?? 0) + 1;
        currentRep = 0;
        totalReps = getTotalReps(lastEvent.setIndex ?? 0);
        break;

      case 'rest_start':
      case 'rest_beep':
        phase = 'resting';
        currentSet = (lastEvent.setIndex ?? 0) + 1;
        currentRep = 0;
        totalReps = getTotalReps(lastEvent.setIndex ?? 0);
        break;

      case 'rest_end':
        phase = 'working';
        currentSet = (lastEvent.setIndex ?? 0) + 2;
        currentRep = 1;
        totalReps = getTotalReps((lastEvent.setIndex ?? 0) + 1);
        break;
    }
  } else {
    // Antes do primeiro evento (prep_start)
    phase = 'preparing';
    currentSet = 1;
    currentRep = 0;
    totalReps = 0;
  }

  return {
    phase,
    currentSet,
    totalSets: events.filter(e => e.type === 'set_start').length,
    currentRep,
    totalReps,
    timeRemainingInPhase,
    overallProgress,
    isPaused,
  };
}