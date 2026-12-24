/**
 * Tela de Ajustes: preferências e "Resetar todos os dados".
 */

import React from 'react';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import SettingsScreen from '../src/app/(tabs)/settings';
import { HISTORY_STORAGE_KEY } from '../src/utils/historyStorage';
import { memory, PUSHUP, renderScreen, resetStorage, savedWorkouts, SERIES } from '../test-utils/screens';

const press = async (text: string) => {
  await act(async () => { await fireEvent.press(screen.getByText(text)); });
};

beforeEach(() => {
  jest.clearAllMocks();
  resetStorage([PUSHUP, SERIES]);
});

it('tocar na linha alterna e grava o ajuste', async () => {
  await renderScreen(<SettingsScreen />);
  await waitFor(() => expect(screen.getByText('2 treinos armazenados')).toBeTruthy());
  await press('Manter tela acordada');
  expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('topx_keep_awake', 'false');
  await press('Manter tela acordada');
  expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith('topx_keep_awake', 'true');
});

it('resetar pede confirmação e apaga treinos e histórico', async () => {
  memory.set(HISTORY_STORAGE_KEY, '[]');
  await renderScreen(<SettingsScreen />);
  await waitFor(() => expect(screen.getByText('2 treinos armazenados')).toBeTruthy());
  await press('Resetar todos os dados');
  expect(savedWorkouts()).toHaveLength(2);
  await press('Resetar');
  await waitFor(() => expect(screen.getByText('Todos os dados foram resetados.')).toBeTruthy());
  expect(savedWorkouts()).toHaveLength(1);
  expect(memory.has(HISTORY_STORAGE_KEY)).toBe(false);
});
