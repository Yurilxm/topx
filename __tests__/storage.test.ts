/**
 * Testes para storage.ts - AsyncStorage persistence.
 */

import { Workout } from '../src/types/workout';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as storageModule from '../src/utils/storage';

// Enable manual mock for AsyncStorage - must be at top level (hoisted)
jest.mock('@react-native-async-storage/async-storage', () => {
  const mockStorage: Record<string, string> = {};

  return {
    __INTERNAL_MOCK_STORAGE__: mockStorage,

    setItem: jest.fn(async (key: string, value: string) => {
      mockStorage[key] = value;
      return null;
    }),

    getItem: jest.fn(async (key: string) => {
      return mockStorage[key] || null;
    }),

    removeItem: jest.fn(async (key: string) => {
      delete mockStorage[key];
      return null;
    }),

    clear: jest.fn(async () => {
      Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
      return null;
    }),

    getAllKeys: jest.fn(async () => Object.keys(mockStorage)),

    multiGet: jest.fn(async (keys: string[]) => {
      return keys.map(k => [k, mockStorage[k] || null]);
    }),

    multiSet: jest.fn(async (keyValuePairs: [string, string][]) => {
      keyValuePairs.forEach(([k, v]) => { mockStorage[k] = v; });
      return null;
    }),

    multiRemove: jest.fn(async (keys: string[]) => {
      keys.forEach(k => delete mockStorage[k]);
      return null;
    }),
  };
});

// Type assertion for accessing internal mock storage
const mockAsyncStorage = AsyncStorage as typeof AsyncStorage & {
  __INTERNAL_MOCK_STORAGE__: Record<string, string>;
};

describe('Storage', () => {
  let DEFAULT_WORKOUT: Workout;
  let STORAGE_KEY: string;

  beforeEach(() => {
    DEFAULT_WORKOUT = storageModule.DEFAULT_WORKOUT;
    STORAGE_KEY = storageModule.STORAGE_KEY;

    // Clear mock storage
    Object.keys(mockAsyncStorage.__INTERNAL_MOCK_STORAGE__).forEach(k => delete mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[k]);
    jest.clearAllMocks();
  });

  describe('loadWorkouts', () => {
    it('retorna array vazio quando storage vazio', async () => {
      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toEqual([]);
    });

    it('carrega workouts do storage', async () => {
      const testWorkouts: Workout[] = [
        { ...DEFAULT_WORKOUT, id: '1', name: 'Test 1' },
        { ...DEFAULT_WORKOUT, id: '2', name: 'Test 2' },
      ];
      mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[STORAGE_KEY] = JSON.stringify(testWorkouts);

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(2);
      expect(workouts[0].name).toBe('Test 1');
    });

    it('retorna array vazio se JSON inválido', async () => {
      mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[STORAGE_KEY] = 'invalid json';

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toEqual([]);
    });
  });

  describe('saveWorkouts', () => {
    it('salva workouts no storage', async () => {
      const testWorkouts: Workout[] = [
        { ...DEFAULT_WORKOUT, id: '1', name: 'Test 1' },
      ];

      await storageModule.saveWorkouts(testWorkouts);
      expect(mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[STORAGE_KEY]).toBe(JSON.stringify(testWorkouts));
    });

    it('sobrescreve dados existentes', async () => {
      mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[STORAGE_KEY] = JSON.stringify([{ ...DEFAULT_WORKOUT, id: 'old' }]);

      await storageModule.saveWorkouts([{ ...DEFAULT_WORKOUT, id: 'new', name: 'New' }]);
      expect(mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[STORAGE_KEY]).toContain('New');
      expect(mockAsyncStorage.__INTERNAL_MOCK_STORAGE__[STORAGE_KEY]).not.toContain('old');
    });
  });

  describe('addWorkout', () => {
    it('adiciona workout e retorna ID', async () => {
      const id = await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'New Workout' });

      expect(id).toBeDefined();
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(1);
      expect(workouts[0].id).toBe(id);
      expect(workouts[0].name).toBe('New Workout');
    });

    it('gera timestamps createdAt e updatedAt', async () => {
      const before = Date.now();
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Test' });
      const after = Date.now();

      const workouts = await storageModule.loadWorkouts();
      expect(workouts[0].createdAt).toBeGreaterThanOrEqual(before);
      expect(workouts[0].createdAt).toBeLessThanOrEqual(after);
      expect(workouts[0].updatedAt).toBeGreaterThanOrEqual(before);
      expect(workouts[0].updatedAt).toBeLessThanOrEqual(after);
    });

    it('adiciona múltiplos workouts', async () => {
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Workout 1' });
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Workout 2' });
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Workout 3' });

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(3);
    });
  });

  describe('updateWorkout', () => {
    it('atualiza workout existente', async () => {
      const id = await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Original' });

      await storageModule.updateWorkout(id, { name: 'Updated', sets: 10 });

      const workouts = await storageModule.loadWorkouts();
      expect(workouts[0].name).toBe('Updated');
      expect(workouts[0].sets).toBe(10);
      expect(workouts[0].id).toBe(id);
    });

    it('atualiza updatedAt', async () => {
      const id = await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Test' });
      const original = (await storageModule.loadWorkouts())[0];

      // Pequena pausa para garantir timestamp diferente
      await new Promise(r => setTimeout(r, 10));

      await storageModule.updateWorkout(id, { name: 'Updated' });
      const updated = (await storageModule.loadWorkouts())[0];

      expect(updated.updatedAt).toBeGreaterThan(original.updatedAt);
      expect(updated.createdAt).toBe(original.createdAt); // createdAt não muda
    });

    it('não faz nada se workout não existe', async () => {
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Test' });

      await storageModule.updateWorkout('non-existent-id', { name: 'Updated' });

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(1);
      expect(workouts[0].name).toBe('Test');
    });
  });

  describe('deleteWorkout', () => {
    it('remove workout pelo ID', async () => {
      const id1 = await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Workout 1' });
      const id2 = await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Workout 2' });

      await storageModule.deleteWorkout(id1);

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(1);
      expect(workouts[0].id).toBe(id2);
    });

    it('não faz nada se ID não existe', async () => {
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Test' });

      await storageModule.deleteWorkout('non-existent-id');

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(1);
    });
  });

  describe('duplicateWorkout', () => {
    it('duplica workout com novo ID e nome', async () => {
      const id = await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Original', sets: 5 });

      const newId = await storageModule.duplicateWorkout(id);

      expect(newId).not.toBe(id);

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(2);

      const original = workouts.find(w => w.id === id);
      const copy = workouts.find(w => w.id === newId);

      expect(original?.name).toBe('Original');
      expect(copy?.name).toBe('Original (cópia)');
      expect(copy?.sets).toBe(5);
    });

    it('retorna null se workout não existe', async () => {
      const result = await storageModule.duplicateWorkout('non-existent-id');
      expect(result).toBeNull();
    });
  });

  describe('initializeDefaultWorkout', () => {
    it('cria treino padrão se storage vazio', async () => {
      const id = await storageModule.initializeDefaultWorkout();

      expect(id).toBeDefined();
      void id;

      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(1);
      expect(workouts[0].name).toBe(DEFAULT_WORKOUT.name);
      expect(workouts[0].sets).toBe(DEFAULT_WORKOUT.sets);
    });

    it('não sobrescreve se já existem workouts', async () => {
      await storageModule.addWorkout({ ...DEFAULT_WORKOUT, name: 'Existing' });

      await storageModule.initializeDefaultWorkout();

      // Deve retornar ID do workout existente
      const workouts = await storageModule.loadWorkouts();
      expect(workouts).toHaveLength(1);
      expect(workouts[0].name).toBe('Existing');
    });

    it('retorna ID do workout criado', async () => {
      const id = await storageModule.initializeDefaultWorkout();
      const workouts = await storageModule.loadWorkouts();
      expect(workouts[0].id).toBe(id);
    });
  });
});