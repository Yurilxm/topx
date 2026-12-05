/**
 * Testes para historyStorage.
 */

import {
  loadHistory,
  saveHistory,
  addHistorySession,
  deleteHistorySession,
  clearHistory,
  HISTORY_STORAGE_KEY,
} from '../src/utils/historyStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage');
const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('historyStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const validSession = {
    id: 'test-id-1',
    workoutId: 'workout-1',
    name: 'Test Workout',
    date: Date.now(),
    duration: 1200000,
    sets: 10,
    reps: 100,
  };

  describe('loadHistory', () => {
    it('deve retornar array vazio quando storage vazio', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const result = await loadHistory();

      expect(result).toEqual([]);
    });

    it('deve retornar array vazio quando storage contém JSON inválido', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('not-json');

      const result = await loadHistory();

      expect(result).toEqual([]);
    });

    it('deve retornar array vazio quando storage não é array', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('{"foo": "bar"}');

      const result = await loadHistory();

      expect(result).toEqual([]);
    });

    it('deve filtrar itens inválidos e ordenar por data decrescente', async () => {
      const oldDate = Date.now() - 86400000;
      const newDate = Date.now();

      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([
        { ...validSession, id: '1', date: oldDate },
        'invalid-item',
        { ...validSession, id: '2', date: newDate },
        null,
        { ...validSession, id: '3', date: oldDate - 86400000 },
      ]));

      const result = await loadHistory();

      expect(result).toHaveLength(3);
      expect(result[0].id).toBe('2'); // Mais recente primeiro
      expect(result[1].id).toBe('1');
      expect(result[2].id).toBe('3');
    });

    it('deve validar campos obrigatórios', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([
        { ...validSession }, // válido
        { ...validSession, id: 123 }, // id inválido
        { ...validSession, date: 'not-a-number' }, // date inválido
        { ...validSession, duration: 'invalid' }, // duration inválido
        { ...validSession, sets: 'ten' }, // sets inválido
        { ...validSession, reps: 'hundred' }, // reps inválido
        { ...validSession, workoutId: 456 }, // workoutId inválido
        { ...validSession, name: 789 }, // name inválido
      ]));

      const result = await loadHistory();

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(validSession.id);
    });
  });

  describe('saveHistory', () => {
    it('deve chamar setItem com JSON stringificado', async () => {
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await saveHistory([validSession]);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        HISTORY_STORAGE_KEY,
        JSON.stringify([validSession])
      );
    });

    it('deve propagar erro do AsyncStorage', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      await expect(saveHistory([validSession])).rejects.toThrow('Storage full');
    });
  });

  describe('addHistorySession', () => {
    it('deve adicionar sessão no início do array e retornar ID', async () => {
      const existing = [{ ...validSession, id: 'existing-1', date: Date.now() - 1000 }];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(existing));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const newId = await addHistorySession({
        workoutId: 'workout-2',
        name: 'New Workout',
        date: Date.now(),
        duration: 600000,
        sets: 5,
        reps: 50,
      });

      expect(newId).toBeDefined();
      expect(typeof newId).toBe('string');
      expect(newId.length).toBeGreaterThan(0);

      // Verificar que salvou com novo item no início
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData[0].id).toBe(newId);
      expect(savedData[1].id).toBe('existing-1');
    });

    it('deve criar array novo se storage vazio', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      const newId = await addHistorySession({
        workoutId: 'workout-1',
        name: 'First Workout',
        date: Date.now(),
        duration: 600000,
        sets: 5,
        reps: 50,
      });

      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData).toHaveLength(1);
      expect(savedData[0].id).toBe(newId);
    });
  });

  describe('deleteHistorySession', () => {
    it('deve remover sessão por ID', async () => {
      const baseDate = Date.now();
      const sessions = [
        { ...validSession, id: '1', date: baseDate - 2000 },  // oldest
        { ...validSession, id: '2', date: baseDate - 1000 },  // middle
        { ...validSession, id: '3', date: baseDate },         // newest
      ];
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(sessions));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await deleteHistorySession('2');

      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData).toHaveLength(2);
      expect(savedData.map((s: { id: string }) => s.id)).toEqual(['3', '1']); // Mantém ordem decrescente (mais recente primeiro)
    });

    it('não deve falhar se ID não existe', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify([validSession]));
      mockAsyncStorage.setItem.mockResolvedValue(undefined);

      await deleteHistorySession('non-existent');

      const savedData = JSON.parse(mockAsyncStorage.setItem.mock.calls[0][1]);
      expect(savedData).toHaveLength(1);
    });
  });

  describe('clearHistory', () => {
    it('deve remover chave do storage', async () => {
      mockAsyncStorage.removeItem.mockResolvedValue(undefined);

      await clearHistory();

      expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith(HISTORY_STORAGE_KEY);
    });
  });
});