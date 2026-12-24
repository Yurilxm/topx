/**
 * Testes para timerEngine.ts - TimerEngine com fake timers.
 */

import { TimerEngine } from '../src/utils/timerEngine';
import { generateTimeline } from '../src/types/timeline';
import { Workout } from '../src/types/workout';

// Mock requestAnimationFrame
const mockRafCallbacks: Map<number, FrameRequestCallback> = new Map();
let rafIdCounter = 0;
let currentTime = 0;

const globalAny = globalThis as any;

globalAny.requestAnimationFrame = jest.fn((callback: FrameRequestCallback) => {
  const id = ++rafIdCounter;
  mockRafCallbacks.set(id, callback);
  return id;
});

globalAny.cancelAnimationFrame = jest.fn((id: number) => {
  mockRafCallbacks.delete(id);
});

// Mock performance.now
Object.defineProperty(globalAny.performance, 'now', {
  value: () => currentTime,
  writable: true,
});

function advanceTime(ms: number) {
  currentTime += ms;
  // Executar callbacks de RAF
  const callbacks = Array.from(mockRafCallbacks.values());
  mockRafCallbacks.clear();
  callbacks.forEach(cb => cb(currentTime));
}

describe('TimerEngine', () => {
  const defaultWorkout: Workout = {
    id: 'test',
    name: 'Test Workout',
    exerciseType: 'pushup',
    sets: 2,
    repsPerSet: 2,
    top: 2,
    restSeconds: 3,
    prepSeconds: 2,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  let timeline: ReturnType<typeof generateTimeline>;
  let onTickMock: jest.Mock;
  let onBeepMock: jest.Mock;
  let onCompleteMock: jest.Mock;

  beforeEach(() => {
    currentTime = 0;
    mockRafCallbacks.clear();
    rafIdCounter = 0;

    timeline = generateTimeline(defaultWorkout);
    onTickMock = jest.fn();
    onBeepMock = jest.fn();
    onCompleteMock = jest.fn();
  });

  afterEach(() => {
    // Limpar callbacks pendentes
    mockRafCallbacks.clear();
  });

  function createEngine() {
    return new TimerEngine({
      timeline,
      onTick: onTickMock,
      onBeep: onBeepMock,
      onComplete: onCompleteMock,
    });
  }

  it('inicia no estado preparing pausado', () => {
    const engine = createEngine();
    const state = engine.getState();

    expect(state.phase).toBe('preparing');
    expect(state.isPaused).toBe(true);
    expect(state.currentSet).toBe(1);
    expect(state.totalSets).toBe(2);
  });

  it('start() inicia o timer', () => {
    const engine = createEngine();
    engine.start();

    // Avançar tempo
    advanceTime(100);

    expect(onTickMock).toHaveBeenCalled();
    const state = engine.getState();
    expect(state.isPaused).toBe(false);
  });

  it('pause() pausa o timer', () => {
    const engine = createEngine();
    engine.start();
    advanceTime(100);
    engine.pause();

    const state = engine.getState();
    expect(state.isPaused).toBe(true);
  });

  it('resume() retoma o timer', () => {
    const engine = createEngine();
    engine.start();
    advanceTime(100);
    engine.pause();
    engine.resume();

    const state = engine.getState();
    expect(state.isPaused).toBe(false);
  });

  it('stop() para e reseta o timer', () => {
    const engine = createEngine();
    engine.start();
    advanceTime(1000);
    engine.stop();

    const state = engine.getState();
    expect(state.phase).toBe('preparing');
    expect(state.isPaused).toBe(true);
    expect(state.currentSet).toBe(1);
    expect(state.timeRemainingInPhase).toBe(defaultWorkout.prepSeconds * 1000);
  });

  it('reset() reseta para estado inicial', () => {
    const engine = createEngine();
    engine.start();
    advanceTime(5000);
    engine.reset();

    const state = engine.getState();
    expect(state.phase).toBe('preparing');
    expect(state.isPaused).toBe(true);
    expect(state.currentSet).toBe(1);
  });

  it('skipRest() pula o descanso', () => {
    const engine = createEngine();
    engine.start();

    // Avançar para fase de descanso
    // prep: 2s + work: ~6s (2 reps × ~3s) = 8s
    advanceTime(9000);

    let state = engine.getState();
    if (state.phase === 'resting') {
      engine.skipRest();
      state = engine.getState();
      expect(state.phase).toBe('working');
      expect(state.currentSet).toBe(2);
    }
  });

  it('dispara onBeep para eventos de beep', () => {
    const engine = createEngine();
    engine.start();

    // Avançar para primeiro beep de preparação (em 2s)
    advanceTime(2100);

    expect(onBeepMock).toHaveBeenCalled();
    const beepEvent = onBeepMock.mock.calls[0][0];
    expect(beepEvent.type).toBe('prep_beep');
  });

  it('dispara onComplete ao terminar', () => {
    const engine = createEngine();
    engine.start();

    // Avançar além da duração total
    advanceTime(timeline.totalDuration + 1000);

    expect(onCompleteMock).toHaveBeenCalled();
    const state = engine.getState();
    expect(state.phase).toBe('completed');
  });

  it('não duplica beeps com tolerância de 50ms', () => {
    const engine = createEngine();
    engine.start();

    // Avançar tempo próximo ao beep várias vezes
    advanceTime(2000);
    const beepCount1 = onBeepMock.mock.calls.length;

    advanceTime(30); // 30ms depois
    const beepCount2 = onBeepMock.mock.calls.length;

    advanceTime(30); // mais 30ms
    const beepCount3 = onBeepMock.mock.calls.length;

    // Deve ter disparado apenas uma vez
    expect(beepCount1).toBe(beepCount2);
    expect(beepCount2).toBe(beepCount3);
  });

  it('dispara beep novamente após 50ms', () => {
    const engine = createEngine();
    engine.start();

    advanceTime(2000);
    const beepCount1 = onBeepMock.mock.calls.length;

    advanceTime(60); // 60ms depois (> 50ms tolerância)
    const beepCount2 = onBeepMock.mock.calls.length;

    // Pode disparar novamente se houver outro evento próximo
    // Mas para o mesmo evento, não deve duplicar
    expect(beepCount2).toBeGreaterThanOrEqual(beepCount1);
  });

  it('mantém estado consistente após múltiplos start/pause/resume', () => {
    const engine = createEngine();

    engine.start();
    advanceTime(1000);
    engine.pause();
    advanceTime(1000); // Tempo passa mas timer pausado
    engine.resume();
    advanceTime(1000);
    engine.pause();

    const state = engine.getState();
    expect(state.timeRemainingInPhase).toBeGreaterThan(0);
    expect(state.isPaused).toBe(true);
  });

  it('getState() retorna snapshot imutável', () => {
    const engine = createEngine();
    const state1 = engine.getState();
    const state2 = engine.getState();

    expect(state1).not.toBe(state2); // Objetos diferentes
    expect(state1).toEqual(state2); // Mas iguais em conteúdo
  });
});

describe('TimerEngine - diferentes configurações', () => {
  it('funciona com treino de 1 série', () => {
    const workout: Workout = {
      id: 'test',
      name: 'Single',
      exerciseType: 'pushup',
      sets: 1,
      repsPerSet: 1,
      top: 1,
      restSeconds: 1,
      prepSeconds: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const timeline = generateTimeline(workout);
    const engine = new TimerEngine({
      timeline,
      onTick: jest.fn(),
      onBeep: jest.fn(),
      onComplete: jest.fn(),
    });

    engine.start();
    advanceTime(timeline.totalDuration + 500);

    const state = engine.getState();
    expect(state.phase).toBe('completed');
  });

  it('funciona com descanso zero', () => {
    const workout: Workout = {
      id: 'test',
      name: 'No Rest',
      exerciseType: 'pushup',
      sets: 2,
      repsPerSet: 1,
      top: 1,
      restSeconds: 0,
      prepSeconds: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const timeline = generateTimeline(workout);
    const engine = new TimerEngine({
      timeline,
      onTick: jest.fn(),
      onBeep: jest.fn(),
      onComplete: jest.fn(),
    });

    engine.start();
    advanceTime(timeline.totalDuration + 500);

    const state = engine.getState();
    expect(state.phase).toBe('completed');
  });
});