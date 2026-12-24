/**
 * Telas de treino dos dois modos, com relógio simulado.
 */

import React from 'react';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import SeriesScreen from '../src/app/(auth)/workout-manual';
import TopScreen from '../src/app/(auth)/workout';
import { PUSHUP, renderScreen, resetStorage, SERIES, setParams } from '../test-utils/screens';

jest.setTimeout(20000);

const wait = async (ms: number) => {
  await act(async () => { await jest.advanceTimersByTimeAsync(ms); });
};
const press = async (text: string) => {
  await act(async () => { await fireEvent.press(screen.getByText(text)); });
};
const open = async (Screen: React.ComponentType, workoutId: string) => {
  setParams({ workoutId });
  await renderScreen(<Screen />);
  await wait(50);
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  resetStorage([PUSHUP, SERIES]);
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());

describe('Séries livres', () => {
  it('faz o treino completo e leva o medido ao resumo', async () => {
    await open(SeriesScreen, SERIES.id);
    expect(screen.getByText('3s')).toBeTruthy();
    await wait(5000);
    expect(screen.getByText('Começar')).toBeTruthy();

    await press('Começar');
    await wait(3200);
    expect(screen.getByText('Sua vez')).toBeTruthy();
    // Bem além de 8 reps no ritmo de qualquer Top
    await wait(120000);
    expect(screen.getByText('0 / 8')).toBeTruthy();

    await press('+');
    await press('+');
    expect(screen.getByText('2 / 8')).toBeTruthy();
    await press('Concluir série');
    expect(screen.getByText('Descanso')).toBeTruthy();
    expect(screen.getByText('1 de 2 séries concluídas')).toBeTruthy();

    await wait(5200);
    expect(screen.getByText('0 / 8')).toBeTruthy();
    expect(screen.queryByText(/Top/)).toBeNull();
    await press('Concluir série');

    expect(router.replace).toHaveBeenCalledTimes(1);
    const { pathname, params } = jest.mocked(router.replace).mock.calls[0][0] as { pathname: string; params: Record<string, string> };
    expect(pathname).toBe('/(auth)/summary');
    expect(params).toMatchObject({ workoutId: 'barra', totalReps: '10' });
    expect(Number(params.durationMs)).toBeGreaterThan(125000);
  });

  it('pausa, retoma e pula o descanso', async () => {
    await open(SeriesScreen, SERIES.id);
    await press('Começar');
    await wait(1000);
    await press('Pausar');
    await wait(60000);
    expect(screen.getByText('2s')).toBeTruthy();
    await press('Continuar');
    await wait(2200);
    await press('Concluir série');
    await press('Pular descanso');
    expect(screen.getByText('Série 2 de 2')).toBeTruthy();
  });

  it('parar pede confirmação', async () => {
    await open(SeriesScreen, SERIES.id);
    await act(async () => { await fireEvent.press(screen.getByLabelText('Parar treino')); });
    expect(router.dismissTo).not.toHaveBeenCalled();
    await press('Parar');
    expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)');
  });

  it('início automático não desfaz uma pausa', async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('true');
    await open(SeriesScreen, SERIES.id);
    await wait(500);
    await press('Pausar');
    await wait(5000);
    expect(screen.getByText('Continuar')).toBeTruthy();
  });

  it('devolve um treino de flexão à tela do Top', async () => {
    await open(SeriesScreen, PUSHUP.id);
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/(auth)/workout', params: { workoutId: 'flexao' } });
  });

  it('treino inexistente volta para a lista', async () => {
    await open(SeriesScreen, 'nada');
    expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)');
  });
});

describe('Flexão no Top (regressão)', () => {
  it('prepara e conta uma repetição a cada Top segundos', async () => {
    resetStorage([{ ...PUSHUP, sets: 2, repsPerSet: 3, top: 4, restSeconds: 5, prepSeconds: 3 }]);
    await open(TopScreen, PUSHUP.id);
    await press('Começar');
    await wait(3100);
    expect(screen.getByText('Flexões')).toBeTruthy();
    expect(screen.getByText('Rep 1 / 3')).toBeTruthy();
    await wait(4000);
    expect(screen.getByText('Rep 2 / 3')).toBeTruthy();
    await wait(8000);
    expect(screen.getByText('Descanso')).toBeTruthy();
    await wait(5000);
    expect(screen.getByText('Série 2 de 2')).toBeTruthy();
    await wait(12000);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/(auth)/summary', params: { workoutId: 'flexao' } });
  });

  it('encaminha séries livres para a tela própria', async () => {
    await open(TopScreen, SERIES.id);
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/(auth)/workout-manual', params: { workoutId: 'barra' } });
  });
});
