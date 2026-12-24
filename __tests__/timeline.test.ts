/**
 * Testes para timeline.ts - geração de timeline e computeTimerState.
 */

import { generateTimeline, computeTimerState } from '../src/types/timeline';
import { Workout } from '../src/types/workout';

describe('generateTimeline', () => {
  const defaultWorkout: Workout = {
    id: 'test',
    name: 'Test Workout',
    exerciseType: 'pushup',
    sets: 2,
    repsPerSet: 3,
    top: 2,
    restSeconds: 5,
    prepSeconds: 3,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  it('gera timeline com estrutura correta', () => {
    const timeline = generateTimeline(defaultWorkout);

    expect(timeline.totalDuration).toBeGreaterThan(0);
    expect(timeline.events.length).toBeGreaterThan(0);
    expect(timeline.prepDuration).toBe(defaultWorkout.prepSeconds * 1000);
  });

  it('inclui evento de preparação inicial', () => {
    const timeline = generateTimeline(defaultWorkout);
    const prepEvents = timeline.events.filter(e => e.type === 'prep_start');

    expect(prepEvents).toHaveLength(1);
    expect(prepEvents[0].timestamp).toBe(0);
  });

  it('inclui bipes de preparação', () => {
    const timeline = generateTimeline(defaultWorkout);
    const prepBeeps = timeline.events.filter(e => e.type === 'prep_beep');

    // 3 segundos = bipes em 3s, 2s, 1s
    expect(prepBeeps).toHaveLength(3);
  });

  it('inclui eventos de início de série para cada série', () => {
    const timeline = generateTimeline(defaultWorkout);
    const setStarts = timeline.events.filter(e => e.type === 'set_start');

    expect(setStarts).toHaveLength(2); // 2 séries
  });

  it('inclui bipes de repetição para cada rep de cada série', () => {
    const timeline = generateTimeline(defaultWorkout);
    const repBeeps = timeline.events.filter(e => e.type === 'rep_beep');

    // 2 séries × 3 reps = 6 bipes
    expect(repBeeps).toHaveLength(6);
  });

  it('inclui bipes de descanso', () => {
    const timeline = generateTimeline(defaultWorkout);
    const restBeeps = timeline.events.filter(e => e.type === 'rest_beep');

    // 5 segundos descanso = bipes nos 3 últimos segundos (i = 2, 3, 4)
    expect(restBeeps.length).toBe(3);
  });

  it('inclui eventos de fim de série', () => {
    const timeline = generateTimeline(defaultWorkout);
    const setEnds = timeline.events.filter(e => e.type === 'set_end');

    expect(setEnds).toHaveLength(2);
  });

  it('inclui evento de treino completo', () => {
    const timeline = generateTimeline(defaultWorkout);
    const completeEvents = timeline.events.filter(e => e.type === 'workout_complete');

    expect(completeEvents).toHaveLength(1);
  });

  it('eventos estão ordenados por timestamp', () => {
    const timeline = generateTimeline(defaultWorkout);

    for (let i = 1; i < timeline.events.length; i++) {
      expect(timeline.events[i].timestamp).toBeGreaterThanOrEqual(timeline.events[i - 1].timestamp);
    }
  });

  it('calcula duração total correta', () => {
    const timeline = generateTimeline(defaultWorkout);

    // prep: 3s + work: (3 reps × 2s) × 2 sets + rest: 5s × 1 rest
    // = 3000 + 12000 + 5000 = 20000ms
    expect(timeline.totalDuration).toBe(20000);
  });
});

describe('computeTimerState', () => {
  const defaultWorkout: Workout = {
    id: 'test',
    name: 'Test Workout',
    exerciseType: 'pushup',
    sets: 2,
    repsPerSet: 3,
    top: 2,
    restSeconds: 5,
    prepSeconds: 3,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const timeline = generateTimeline(defaultWorkout);

  it('retorna estado inicial correto', () => {
    const state = computeTimerState(timeline, 0, true);

    expect(state.phase).toBe('preparing');
    expect(state.isPaused).toBe(true);
    expect(state.currentSet).toBe(1);
    expect(state.totalSets).toBe(2);
    expect(state.overallProgress).toBe(0);
  });

  it('retorna estado de preparação correto', () => {
    const state = computeTimerState(timeline, 1000, false); // 1s decorrido

    expect(state.phase).toBe('preparing');
    expect(state.isPaused).toBe(false);
    expect(state.timeRemainingInPhase).toBe(2000); // 3s - 1s
  });

  it('retorna estado de trabalho correto', () => {
    // Após preparação (3s) + 1s de trabalho
    const state = computeTimerState(timeline, 4000, false);

    expect(state.phase).toBe('working');
    expect(state.currentSet).toBe(1);
    expect(state.currentRep).toBeGreaterThanOrEqual(0);
  });

  it('retorna estado de descanso correto', () => {
    // Após preparação + trabalho da série 1
    const workDuration = 3 * 3000; // ~3s por rep × 3 reps
    const state = computeTimerState(timeline, 3000 + workDuration + 1000, false);

    expect(state.phase).toBe('resting');
    expect(state.currentSet).toBe(1);
  });

  it('retorna estado de série 2 correto', () => {
    const state = computeTimerState(timeline, timeline.totalDuration / 2, false);

    expect(state.currentSet).toBeGreaterThanOrEqual(1);
    expect(state.currentSet).toBeLessThanOrEqual(2);
  });

  it('retorna estado concluído no final', () => {
    const state = computeTimerState(timeline, timeline.totalDuration + 1000, false);

    expect(state.phase).toBe('completed');
    expect(state.overallProgress).toBe(1);
  });

  it('progresso geral aumenta monotonamente', () => {
    let lastProgress = 0;
    for (let t = 0; t <= timeline.totalDuration; t += 100) {
      const state = computeTimerState(timeline, t, false);
      expect(state.overallProgress).toBeGreaterThanOrEqual(lastProgress);
      lastProgress = state.overallProgress;
    }
  });

  it('respeita isPaused', () => {
    const statePaused = computeTimerState(timeline, 5000, true);
    const stateRunning = computeTimerState(timeline, 5000, false);

    expect(statePaused.isPaused).toBe(true);
    expect(stateRunning.isPaused).toBe(false);
  });
});

describe('Edge cases', () => {
  it('funciona com treino de 1 série', () => {
    const workout: Workout = {
      id: 'test',
      name: 'Single Set',
      exerciseType: 'pushup',
      sets: 1,
      repsPerSet: 1,
      top: 1,
      restSeconds: 0,
      prepSeconds: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const timeline = generateTimeline(workout);
    expect(timeline.events.length).toBeGreaterThan(0);

    const finalState = computeTimerState(timeline, timeline.totalDuration + 1000, false);
    expect(finalState.phase).toBe('completed');
  });

  it('funciona com descanso zero', () => {
    const workout: Workout = {
      id: 'test',
      name: 'No Rest',
      exerciseType: 'pushup',
      sets: 2,
      repsPerSet: 2,
      top: 2,
      restSeconds: 0,
      prepSeconds: 2,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const timeline = generateTimeline(workout);
    const restEvents = timeline.events.filter(e => e.type === 'rest_start');
    expect(restEvents).toHaveLength(0);
  });

  it('funciona com preparação zero', () => {
    const workout: Workout = {
      id: 'test',
      name: 'No Prep',
      exerciseType: 'pushup',
      sets: 1,
      repsPerSet: 2,
      top: 2,
      restSeconds: 3,
      prepSeconds: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const timeline = generateTimeline(workout);
    const prepEvents = timeline.events.filter(e => e.type === 'prep_start');
    expect(prepEvents[0].timestamp).toBe(0);
  });
});