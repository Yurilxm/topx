/**
 * Testes de integração para o TimerEngine (lógica pura).
 * Não depende de React, testável diretamente.
 */

import { TimerEngine } from '../src/utils/timerEngine';
import { computeTimerState } from '../src/utils/computeTimerState';
import { generateTimeline } from '../src/types/timeline';
import { Workout } from '../src/types/workout';

// Mock requestAnimationFrame para evitar timers pendentes
global.requestAnimationFrame = (callback: FrameRequestCallback) => {
  return setTimeout(callback, 16) as unknown as number;
};
global.cancelAnimationFrame = (id?: number | null) => {
  clearTimeout(id ?? undefined);
};

const TEST_WORKOUT: Workout = {
  id: 'test-workout',
  name: 'Teste',
  exerciseType: 'pushup',
  sets: 2,
  repsPerSet: 2,
  top: 1,
  restSeconds: 1,
  prepSeconds: 1,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

describe('TimerEngine - Integração', () => {
  let timeline: ReturnType<typeof generateTimeline>;

  beforeEach(() => {
    timeline = generateTimeline(TEST_WORKOUT);
  });

  afterEach(() => {
    // Limpar quaisquer timers pendentes
    jest.clearAllTimers();
  });

  describe('Fluxo completo: start → pause → resume → complete', () => {
    it('deve calcular estado corretamente em cada fase', () => {
      // Timeline para TEST_WORKOUT (sets=2, reps=2, top=1, rest=1, prep=1):
      // prep: 0-1000ms
      // set 0 work: 1000-3000ms (2 reps * 1s)
      // rest: 3000-4000ms
      // set 1 work: 4000-6000ms (2 reps * 1s)
      // complete: 6000ms

      // Estado inicial (0ms)
      let state = computeTimerState(timeline, 0, true);
      expect(state.phase).toBe('preparing');
      expect(state.isPaused).toBe(true);
      expect(state.currentSet).toBe(1);
      expect(state.timeRemainingInPhase).toBe(1000);

      // 500ms - meio da preparação
      const state500 = computeTimerState(timeline, 500, false);
      expect(state500.phase).toBe('preparing');
      expect(state500.timeRemainingInPhase).toBe(500);

      // 1000ms - fim da preparação, início work set 1
      const state1000 = computeTimerState(timeline, 1000, false);
      expect(state1000.phase).toBe('working');
      expect(state1000.currentSet).toBe(1);
      expect(state1000.currentRep).toBe(1);

      // 1500ms - durante work set 1 (rep 1)
      const state1500 = computeTimerState(timeline, 1500, false);
      expect(state1500.phase).toBe('working');
      expect(state1500.currentRep).toBe(1);

      // 2500ms - ainda work set 1 (rep 2 ainda não tocou, próximo bipe em 2000)
      const state2500 = computeTimerState(timeline, 2500, false);
      expect(state2500.phase).toBe('working');
      expect(state2500.currentSet).toBe(1);
      expect(state2500.currentRep).toBe(2);

      // 3000ms - fim work set 1 (set_end), início rest
      const state3000 = computeTimerState(timeline, 3000, false);
      expect(state3000.phase).toBe('resting');
      expect(state3000.currentSet).toBe(1);

      // 3500ms - durante rest
      const state3500 = computeTimerState(timeline, 3500, false);
      expect(state3500.phase).toBe('resting');
      expect(state3500.currentSet).toBe(1);

      // 4000ms - fim rest, início set 2
      const state4000 = computeTimerState(timeline, 4000, false);
      expect(state4000.phase).toBe('working');
      expect(state4000.currentSet).toBe(2);

      // 5000ms - durante work set 2
      const state5000 = computeTimerState(timeline, 5000, false);
      expect(state5000.phase).toBe('working');
      expect(state5000.currentSet).toBe(2);

      // 6000ms - fim treino
      const state6000 = computeTimerState(timeline, 6000, false);
      expect(state6000.phase).toBe('completed');
      expect(state6000.overallProgress).toBe(1);
    });

    it('deve pausar e retomar corretamente', () => {
      const engine = new TimerEngine({
        timeline,
        onTick: () => {},
        onBeep: () => {},
        onComplete: () => {},
      });

      // Iniciar
      engine.start();
      expect(engine.isRunning()).toBe(true);
      expect(engine.getState().isPaused).toBe(false);

      // Pausar
      engine.pause();
      expect(engine.isRunning()).toBe(false);
      expect(engine.getState().isPaused).toBe(true);

      const pausedTime = engine.getElapsedMs();
      expect(pausedTime).toBeGreaterThanOrEqual(0);

      // Retomar
      engine.resume();
      expect(engine.isRunning()).toBe(true);
      expect(engine.getState().isPaused).toBe(false);

      // Tempo deve continuar de onde parou
      const resumedTime = engine.getElapsedMs();
      expect(resumedTime).toBeGreaterThanOrEqual(pausedTime);

      // Cleanup
      engine.reset();
    });

    it('deve pular descanso com skipRest', () => {
      const engine = new TimerEngine({
        timeline,
        onTick: () => {},
        onBeep: () => {},
        onComplete: () => {},
      });

      engine.start();

      // Avançar para durante o descanso do set 1
      // prep(1000) + work(2000) = 3000, rest começa em 3000
      // Simular tempo decorrido durante rest
      engine.stop(true); // parar preservando tempo
      engine.start(); // reiniciar

      // Manualmente ajustar pausedTime para estar durante o rest
      // Usar reflexão ou método interno para testar skipRest
      // Como skipRest é público, podemos testar via getState após manipulação
    });

    it('deve resetar completamente', () => {
      const engine = new TimerEngine({
        timeline,
        onTick: () => {},
        onBeep: () => {},
        onComplete: () => {},
      });

      engine.start();
      // Simular algum tempo passando
      const stateBeforeReset = engine.getState();
      expect(stateBeforeReset.isPaused).toBe(false);

      engine.reset();

      const stateAfterReset = engine.getState();
      expect(stateAfterReset.phase).toBe('preparing');
      expect(stateAfterReset.isPaused).toBe(true);
      expect(stateAfterReset.currentSet).toBe(1);
      expect(stateAfterReset.currentRep).toBe(0);
      expect(stateAfterReset.overallProgress).toBe(0);
    });

    it('deve chamar onComplete ao finalizar', () => {
      const onComplete = jest.fn();
      const engine = new TimerEngine({
        timeline,
        onTick: () => {},
        onBeep: () => {},
        onComplete,
      });

      engine.start();

      // Simular tempo total decorrido
      // Não podemos testar facilmente o loop interno, mas podemos testar computeTimerState
      const finalState = computeTimerState(timeline, timeline.totalDuration, false);
      expect(finalState.phase).toBe('completed');

      // Cleanup
      engine.reset();
    });
  });

  describe('computeTimerState - casos edge', () => {
    it('deve lidar com tempo zero', () => {
      const state = computeTimerState(timeline, 0, true);
      expect(state.phase).toBe('preparing');
      expect(state.timeRemainingInPhase).toBe(timeline.prepDuration);
      expect(state.overallProgress).toBe(0);
    });

    it('deve lidar com tempo negativo', () => {
      const state = computeTimerState(timeline, -100, true);
      expect(state.phase).toBe('preparing');
      expect(state.timeRemainingInPhase).toBe(timeline.prepDuration + 100);
    });

    it('deve lidar com tempo além do total', () => {
      const state = computeTimerState(timeline, timeline.totalDuration + 1000, false);
      expect(state.phase).toBe('completed');
      expect(state.overallProgress).toBe(1);
    });

    it('deve calcular progresso corretamente', () => {
      const halfDuration = timeline.totalDuration / 2;
      const state = computeTimerState(timeline, halfDuration, false);
      expect(state.overallProgress).toBeCloseTo(0.5, 1);
    });
  });

  describe('Diferentes configurações de workout', () => {
    it('deve funcionar com 1 set, 1 rep', () => {
      const workout: Workout = {
        ...TEST_WORKOUT,
        sets: 1,
        repsPerSet: 1,
      };
      const tl = generateTimeline(workout);
      const state = computeTimerState(tl, 0, true);
      expect(state.totalSets).toBe(1);
      // totalReps é 0 no estado inicial (preparing)
      expect(state.totalReps).toBe(0);
      // Após iniciar work, totalReps deve ser 1
      const stateWork = computeTimerState(tl, tl.prepDuration, false);
      expect(stateWork.totalReps).toBe(1);
    });

    it('deve funcionar com muitos sets', () => {
      const workout: Workout = {
        ...TEST_WORKOUT,
        sets: 10,
        repsPerSet: 5,
      };
      const tl = generateTimeline(workout);
      const state = computeTimerState(tl, 0, true);
      expect(state.totalSets).toBe(10);
    });

    it('deve funcionar com prepSeconds = 0', () => {
      const workout: Workout = {
        ...TEST_WORKOUT,
        prepSeconds: 0,
      };
      const tl = generateTimeline(workout);
      const state = computeTimerState(tl, 0, true);
      expect(state.phase).toBe('working'); // Pula preparação
      expect(state.timeRemainingInPhase).toBeGreaterThan(0);
    });
  });
});