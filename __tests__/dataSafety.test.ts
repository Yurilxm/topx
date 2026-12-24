/**
 * Situações que antes apagavam treinos ou histórico.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as storage from '../src/utils/storage';
import { addHistorySession, HISTORY_STORAGE_KEY, loadHistory } from '../src/utils/historyStorage';
import { CORRUPTED_SUFFIX } from '../src/utils/jsonStore';
import { NO_TOP } from '../src/types/workout';
import { memory, PUSHUP, resetStorage, savedWorkouts, SERIES } from '../test-utils/screens';

const SESSION = { workoutId: 'a', name: 'A', date: 1, duration: 1, sets: 1, reps: 1 };

describe('segurança dos dados', () => {
  beforeEach(() => {
    resetStorage();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => jest.mocked(console.warn).mockRestore());

  it('lê como flexão os treinos gravados antes de existirem modos', async () => {
    const { exerciseType, ...old } = PUSHUP;
    resetStorage([old]);
    await storage.initializeDefaultWorkout();
    expect(await storage.loadWorkouts()).toEqual([{ ...old, exerciseType }]);
  });

  it('limpa o Top herdado de um treino de séries já gravado', async () => {
    resetStorage([{ ...SERIES, top: 4 }]);
    expect((await storage.loadWorkouts())[0].top).toBe(NO_TOP);
  });

  it('trocar o modo de um treino salvo não deixa Top nem perde a validade', async () => {
    resetStorage([PUSHUP]);
    await storage.updateWorkout(PUSHUP.id, { exerciseType: 'manual-reps' });
    expect(savedWorkouts()[0].top).toBe(NO_TOP);
    await storage.updateWorkout(PUSHUP.id, { exerciseType: 'pushup' });
    expect(savedWorkouts()[0].top).toBe(2);
  });

  it('falha de leitura não sobrescreve os treinos', async () => {
    resetStorage([PUSHUP]);
    jest.mocked(AsyncStorage.getItem).mockRejectedValue(new Error('disco'));
    await expect(storage.initializeDefaultWorkout()).rejects.toThrow('disco');
    await expect(storage.addWorkout(SERIES)).rejects.toThrow('disco');
    expect(savedWorkouts()).toEqual([PUSHUP]);
  });

  it('falha de leitura não sobrescreve o histórico', async () => {
    memory.set(HISTORY_STORAGE_KEY, '[]');
    jest.mocked(AsyncStorage.getItem).mockRejectedValue(new Error('disco'));
    await expect(addHistorySession(SESSION)).rejects.toThrow('disco');
    expect(memory.get(HISTORY_STORAGE_KEY)).toBe('[]');
  });

  it('guarda uma cópia do conteúdo ilegível antes de recomeçar', async () => {
    memory.set(storage.STORAGE_KEY, '{quebrado');
    await storage.initializeDefaultWorkout();
    expect(memory.get(storage.STORAGE_KEY + CORRUPTED_SUFFIX)).toBe('{quebrado');
    expect(savedWorkouts()).toHaveLength(1);
  });

  it('lista esvaziada pelo usuário continua vazia', async () => {
    resetStorage([]);
    expect(await storage.initializeDefaultWorkout()).toBeNull();
    expect(savedWorkouts()).toEqual([]);
  });

  it('gravações simultâneas não se perdem', async () => {
    resetStorage([]);
    await Promise.all([storage.addWorkout(PUSHUP), storage.addWorkout(SERIES), addHistorySession(SESSION), addHistorySession(SESSION)]);
    expect(savedWorkouts()).toHaveLength(2);
    expect(await loadHistory()).toHaveLength(2);
  });

  it('uma gravação que falha não trava as seguintes', async () => {
    resetStorage([]);
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('cheio'));
    await expect(storage.addWorkout(PUSHUP)).rejects.toThrow('cheio');
    await storage.addWorkout(SERIES);
    expect(savedWorkouts()).toHaveLength(1);
  });

  it('cópia de cópia respeita o limite do nome', async () => {
    resetStorage([{ ...PUSHUP, name: 'a'.repeat(50) }]);
    await storage.duplicateWorkout(PUSHUP.id);
    expect(savedWorkouts()[0].name).toHaveLength(50);
    expect(savedWorkouts()[0].name).toMatch(/ \(cópia\)$/);
  });
});
