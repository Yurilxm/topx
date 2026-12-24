/**
 * Telas de treino dos dois modos, com relógio simulado.
 */

import React from 'react';
import { BackHandler } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { activateKeepAwakeAsync } from 'expo-keep-awake';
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
const open = async (Screen: React.ComponentType, workoutId: string, params: Record<string, string> = {}) => {
  setParams({ workoutId, ...params });
  await renderScreen(<Screen />);
  await wait(50);
};

/** Ouvintes ativos do botão voltar; vazio significa que o Android sai da tela. */
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
const backEvent = {} as Parameters<BackListener>[0];
const backListeners: BackListener[] = [];
const pressBack = async () => {
  let handled = false;
  await act(async () => { handled = backListeners.at(-1)?.(backEvent) === true; });
  return handled;
};
const setSetting = (key: string, value: string) => {
  jest.mocked(SecureStore.getItemAsync).mockImplementation(async (name) => (name === key ? value : null));
};

beforeEach(() => {
  backListeners.length = 0;
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
    backListeners.push(listener);
    return { remove: () => { backListeners.splice(backListeners.indexOf(listener), 1); } };
  });
  jest.useFakeTimers();
  jest.clearAllMocks();
  resetStorage([PUSHUP, SERIES]);
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
});
afterEach(() => jest.useRealTimers());

const reps = () => screen.getByTestId('reps-input').props.value;
const typeReps = async (text: string) => {
  await act(async () => { await fireEvent.changeText(screen.getByTestId('reps-input'), text); });
};

describe('Séries livres', () => {
  it('digita quantidades grandes e combina com os ajustes rápidos', async () => {
    await open(SeriesScreen, SERIES.id, { start: '1' });
    await wait(3200);
    await typeReps('50');
    await press('+');
    expect(reps()).toBe('51');
    await typeReps('1a00');
    expect(reps()).toBe('100');
    await press('−');
    expect(reps()).toBe('99');
    await press('Concluir série');
    await wait(5200);
    await typeReps('');
    expect(reps()).toBe('');
    await act(async () => { await fireEvent(screen.getByTestId('reps-input'), 'blur'); });
    expect(reps()).toBe('0');
    await typeReps('15');
    await press('Concluir série');
    expect(router.replace).toHaveBeenCalledWith(expect.objectContaining({
      params: expect.objectContaining({ repsBySet: '99,15' }),
    }));
  });

  it('criar e começar já inicia a preparação', async () => {
    await open(SeriesScreen, SERIES.id, { start: '1' });
    expect(screen.queryByText('Começar')).toBeNull();
    await wait(3200);
    expect(screen.getByText('Sua vez')).toBeTruthy();
  });

  it('voltar do Android só pede confirmação com o treino em andamento', async () => {
    await open(SeriesScreen, SERIES.id);
    expect(await pressBack()).toBe(false);
    await press('Começar');
    expect(await pressBack()).toBe(true);
    expect(screen.getByText('O progresso deste treino será perdido.')).toBeTruthy();
    expect(router.dismissTo).not.toHaveBeenCalled();
  });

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
    expect(reps()).toBe('0');

    await press('+');
    await press('+');
    expect(reps()).toBe('2');
    await press('Concluir série');
    expect(screen.getByText('Descanso')).toBeTruthy();
    expect(screen.getByText('1 de 2 séries concluídas')).toBeTruthy();

    await wait(5200);
    expect(reps()).toBe('0');
    expect(screen.queryByText(/Top/)).toBeNull();
    await press('Concluir série');

    expect(router.replace).toHaveBeenCalledTimes(1);
    const { pathname, params } = jest.mocked(router.replace).mock.calls[0][0] as { pathname: string; params: Record<string, string> };
    expect(pathname).toBe('/(auth)/summary');
    expect(params).toMatchObject({ workoutId: 'barra', repsBySet: '2,8' });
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

  it('com a tela acordada desligada, não segura a tela', async () => {
    setSetting('topx_keep_awake', 'false');
    await open(TopScreen, PUSHUP.id);
    await press('Começar');
    await wait(3000);
    expect(activateKeepAwakeAsync).not.toHaveBeenCalled();
  });

  it('com a tela acordada ligada, segura só durante o treino', async () => {
    await open(TopScreen, PUSHUP.id);
    expect(activateKeepAwakeAsync).not.toHaveBeenCalled();
    await press('Começar');
    await wait(500);
    expect(activateKeepAwakeAsync).toHaveBeenCalled();
  });

  it('pausa a preparação mesmo com início automático, e retoma de onde parou', async () => {
    setSetting('topx_auto_start', 'true');
    await open(TopScreen, PUSHUP.id);
    await wait(2000);
    await press('Pausar');
    await wait(30000);
    expect(screen.getByText('8s')).toBeTruthy();
    await press('Começar');
    await wait(2000);
    expect(screen.getByText('6s')).toBeTruthy();
  });

  it('criar e começar já inicia a preparação', async () => {
    await open(TopScreen, PUSHUP.id, { start: '1' });
    await wait(1000);
    expect(screen.getByText('Pausar')).toBeTruthy();
  });

  it('voltar do Android pede confirmação e parar volta à lista já aberta', async () => {
    await open(TopScreen, PUSHUP.id);
    expect(await pressBack()).toBe(false);
    await press('Começar');
    await wait(1000);
    expect(await pressBack()).toBe(true);
    await press('Continuar');
    expect(router.dismissTo).not.toHaveBeenCalled();
    await wait(1000);
    expect(screen.getByText('8s')).toBeTruthy();

    await press('Pausar');
    expect(await pressBack()).toBe(true);
    await press('Parar');
    await wait(400);
    expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('terminar com a confirmação aberta fecha a pergunta e libera o voltar', async () => {
    resetStorage([{ ...PUSHUP, sets: 1, repsPerSet: 1, top: 2, prepSeconds: 1 }]);
    await open(TopScreen, PUSHUP.id);
    await press('Começar');
    await wait(1500);
    await pressBack();
    expect(screen.getByText('Parar treino')).toBeTruthy();
    await wait(3000);
    expect(screen.queryByText('Parar treino')).toBeNull();
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(await pressBack()).toBe(false);
  });

  it('encaminha séries livres para a tela própria', async () => {
    await open(TopScreen, SERIES.id);
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/(auth)/workout-manual', params: { workoutId: 'barra' } });
  });
});
