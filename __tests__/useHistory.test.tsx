/**
 * Testes para hook useHistory.
 */

import React from 'react';
import { render, act, waitFor, fireEvent } from '@testing-library/react-native';
import { useHistory } from '../src/hooks/useHistory';
import * as historyStorage from '../src/utils/historyStorage';

jest.mock('../src/utils/historyStorage', () => ({
  loadHistory: jest.fn(),
  addHistorySession: jest.fn(),
  deleteHistorySession: jest.fn(),
  clearHistory: jest.fn(),
}));

const mockHistoryStorage = historyStorage as jest.Mocked<typeof historyStorage>;

const mockSession = {
  id: 'session-1',
  workoutId: 'workout-1',
  name: 'Test Workout',
  date: Date.now(),
  duration: 1200000,
  sets: 10,
  reps: 100,
};

// Componente de teste para consumir o hook
function HistoryTestComponent() {
  const { history, isLoading, addSession, removeSession, resetHistory, refreshHistory } = useHistory();
  return (
    <React.Fragment>
      <Text testID="loading">{isLoading.toString()}</Text>
      <Text testID="history-count">{history.length.toString()}</Text>
      <Text testID="first-session-name">{history[0]?.name || 'none'}</Text>
      <Button
        testID="add-btn"
        title="Add"
        onPress={() => addSession({
          workoutId: 'workout-1',
          name: 'Test Workout',
          date: Date.now(),
          duration: 1200000,
          sets: 10,
          reps: 100,
        })}
      />
      <Button
        testID="remove-btn"
        title="Remove"
        onPress={() => removeSession('session-1')}
      />
      <Button
        testID="reset-btn"
        title="Reset"
        onPress={() => resetHistory()}
      />
      <Button
        testID="refresh-btn"
        title="Refresh"
        onPress={() => refreshHistory()}
      />
    </React.Fragment>
  );
}

const { Text, Button } = require('react-native');

describe('useHistory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve carregar histórico na inicialização', async () => {
    mockHistoryStorage.loadHistory.mockResolvedValue([mockSession]);

    const { getByTestId } = await render(<HistoryTestComponent />);

    // Wait for final state
    await waitFor(() => expect(getByTestId('history-count').props.children).toBe('1'));
    await waitFor(() => expect(getByTestId('first-session-name').props.children).toBe('Test Workout'));
    expect(mockHistoryStorage.loadHistory).toHaveBeenCalledTimes(1);
  });

  it('deve retornar array vazio se loadHistory falha', async () => {
    mockHistoryStorage.loadHistory.mockImplementation(() => Promise.reject(new Error('Storage error')));

    const { getByTestId } = await render(<HistoryTestComponent />);

    await waitFor(() => expect(getByTestId('history-count').props.children).toBe('0'));
  });

  it('deve adicionar sessão e recarregar', async () => {
    let loadCallCount = 0;
    mockHistoryStorage.loadHistory.mockImplementation(() => {
      loadCallCount++;
      return Promise.resolve(loadCallCount === 1 ? [] : [mockSession]);
    });
    mockHistoryStorage.addHistorySession.mockResolvedValue('new-id');

    const { getByTestId } = await render(<HistoryTestComponent />);

    await waitFor(() => expect(getByTestId('history-count').props.children).toBe('0'));

    await act(async () => {
      fireEvent.press(getByTestId('add-btn'));
    });

    await waitFor(() => expect(mockHistoryStorage.addHistorySession).toHaveBeenCalled());
    await waitFor(() => expect(mockHistoryStorage.loadHistory).toHaveBeenCalledTimes(2));
  });

  it('deve remover sessão e recarregar', async () => {
    let loadCallCount = 0;
    mockHistoryStorage.loadHistory.mockImplementation(() => {
      loadCallCount++;
      return Promise.resolve(loadCallCount === 1 ? [mockSession] : []);
    });
    mockHistoryStorage.deleteHistorySession.mockResolvedValue(undefined);

    const { getByTestId } = await render(<HistoryTestComponent />);

    await waitFor(() => expect(getByTestId('history-count').props.children).toBe('1'));

    await act(async () => {
      fireEvent.press(getByTestId('remove-btn'));
    });

    await waitFor(() => expect(mockHistoryStorage.deleteHistorySession).toHaveBeenCalledWith('session-1'));
    await waitFor(() => expect(mockHistoryStorage.loadHistory).toHaveBeenCalledTimes(2));
  });

  it('deve resetar histórico e recarregar', async () => {
    let loadCallCount = 0;
    mockHistoryStorage.loadHistory.mockImplementation(() => {
      loadCallCount++;
      return Promise.resolve(loadCallCount === 1 ? [mockSession] : []);
    });
    mockHistoryStorage.clearHistory.mockResolvedValue(undefined);

    const { getByTestId } = await render(<HistoryTestComponent />);

    await waitFor(() => expect(getByTestId('history-count').props.children).toBe('1'));

    await act(async () => {
      fireEvent.press(getByTestId('reset-btn'));
    });

    await waitFor(() => expect(mockHistoryStorage.clearHistory).toHaveBeenCalled());
    await waitFor(() => expect(mockHistoryStorage.loadHistory).toHaveBeenCalledTimes(2));
  });

  it('deve expor refreshHistory que recarrega', async () => {
    let loadCallCount = 0;
    mockHistoryStorage.loadHistory.mockImplementation(() => {
      loadCallCount++;
      return Promise.resolve(loadCallCount === 1 ? [mockSession] : []);
    });

    const { getByTestId } = await render(<HistoryTestComponent />);

    await waitFor(() => expect(getByTestId('history-count').props.children).toBe('1'));

    await act(async () => {
      fireEvent.press(getByTestId('refresh-btn'));
    });

    await waitFor(() => expect(mockHistoryStorage.loadHistory).toHaveBeenCalledTimes(2));
  });
});