/**
 * Telas com os dois modos: editor, lista e resumo.
 */

import React from 'react';
import { Alert, BackHandler } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import EditorScreen from '../src/app/(auth)/editor';
import SummaryScreen from '../src/app/(auth)/summary';
import WorkoutListScreen from '../src/app/(tabs)/index';
import HistoryScreen from '../src/app/(tabs)/history';
import { HISTORY_STORAGE_KEY } from '../src/utils/historyStorage';
import { memory, PUSHUP, renderScreen, resetStorage, savedWorkouts, SERIES, setParams } from '../test-utils/screens';

jest.setTimeout(20000);

const press = async (target: Parameters<typeof fireEvent.press>[0]) => {
  await act(async () => { await fireEvent.press(target); });
};
const preview = () => within(screen.getByTestId('workout-preview'));
const history = () => JSON.parse(memory.get(HISTORY_STORAGE_KEY) ?? '[]');

beforeEach(() => {
  jest.clearAllMocks();
  resetStorage([PUSHUP, SERIES]);
  setParams({});
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

describe('Editor', () => {
  it('começa na flexão com os Tops 2 a 5 e o preview do Top escolhido', async () => {
    await renderScreen(<EditorScreen />);
    for (const top of [2, 3, 4, 5]) {
      await press(screen.getByText(`Top ${top}`));
      expect(preview().getByText(`20 séries × 10 rep · Top ${top} · 30s descanso`)).toBeTruthy();
    }
  });

  it('séries livres não mostram nenhum Top, nem no preview', async () => {
    await renderScreen(<EditorScreen />);
    await press(screen.getByText('Top 5'));
    await press(screen.getByText('Séries livres'));

    expect(screen.queryByText(/Top/)).toBeNull();
    expect(preview().getByText('3 séries × 10 rep · 60s descanso')).toBeTruthy();
    expect(preview().getByText(/Descanso total: 2 min 0s/)).toBeTruthy();
    expect(screen.queryByText(/Contador manual/i)).toBeNull();
  });

  it('ida e volta entre os modos restaura o Top e os números da flexão', async () => {
    await renderScreen(<EditorScreen />);
    await press(screen.getByText('Top 4'));
    await press(screen.getByLabelText('Aumentar Séries'));
    await press(screen.getByText('Séries livres'));
    await press(screen.getByText('Flexão'));
    expect(preview().getByText('21 séries × 10 rep · Top 4 · 30s descanso')).toBeTruthy();
  });

  it('texto em edição não passa para o outro modo', async () => {
    await renderScreen(<EditorScreen />);
    await act(async () => {
      await fireEvent(screen.getByTestId('sets-input'), 'focus');
      await fireEvent.changeText(screen.getByTestId('sets-input'), '77');
    });
    await press(screen.getByText('Séries livres'));
    expect(screen.getByTestId('sets-input').props.value).toBe('3');
  });

  it('salva séries livres sem Top', async () => {
    await renderScreen(<EditorScreen />);
    await press(screen.getByText('Top 5'));
    await press(screen.getByText('Séries livres'));
    await press(screen.getByText('Criar e começar'));
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    const [created] = savedWorkouts();
    expect(created).toMatchObject({ exerciseType: 'manual-reps', top: 0, sets: 3 });
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/(auth)/workout-manual', params: { workoutId: created.id, start: '1' } });
  });

  it('salva a flexão com o Top escolhido', async () => {
    await renderScreen(<EditorScreen />);
    await press(screen.getByText('Top 3'));
    await press(screen.getByText('Criar e começar'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1));
    const [created] = savedWorkouts();
    expect(created).toMatchObject({ exerciseType: 'pushup', top: 3, sets: 20, repsPerSet: 10 });
    expect(router.replace).toHaveBeenCalledWith({ pathname: '/(auth)/workout', params: { workoutId: created.id, start: '1' } });
  });

  it('salvar uma edição volta para a lista sem iniciar', async () => {
    setParams({ workoutId: PUSHUP.id });
    await renderScreen(<EditorScreen />);
    await waitFor(() => expect(preview().getByText(/Top 4/)).toBeTruthy());
    await press(screen.getByText('Salvar alterações'));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('aceita 100 digitado e limita o que passar disso', async () => {
    await renderScreen(<EditorScreen />);
    await act(async () => { await fireEvent.changeText(screen.getByTestId('reps-input'), '100'); });
    expect(preview().getByText(/20 séries × 100 rep/)).toBeTruthy();
    await act(async () => { await fireEvent.changeText(screen.getByTestId('reps-input'), '500'); });
    expect(preview().getByText(/20 séries × 100 rep/)).toBeTruthy();
  });

  it('abre um treino salvo no modo dele', async () => {
    setParams({ workoutId: SERIES.id });
    await renderScreen(<EditorScreen />);
    await waitFor(() => expect(preview().getByText('2 séries × 8 rep · 5s descanso')).toBeTruthy());
    expect(screen.queryByText(/Top/)).toBeNull();
  });

  it('nome vazio mostra o erro e não salva', async () => {
    await renderScreen(<EditorScreen />);
    await act(async () => { await fireEvent.changeText(screen.getByTestId('workout-name-input'), ' '); });
    await press(screen.getByText('Criar e começar'));
    expect(screen.getByText('Nome é obrigatório')).toBeTruthy();
    expect(savedWorkouts()).toHaveLength(2);
  });

  it('falha ao gravar avisa e mantém a tela aberta', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await renderScreen(<EditorScreen />);
    jest.mocked(AsyncStorage.setItem).mockRejectedValue(new Error('cheio'));
    await press(screen.getByText('Criar e começar'));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Erro', 'Não foi possível salvar o treino'));
    expect(router.replace).not.toHaveBeenCalled();
    jest.mocked(console.warn).mockRestore();
  });
});

describe('Lista', () => {
  it('resume cada modo e abre a tela certa', async () => {
    await renderScreen(<WorkoutListScreen />);
    await waitFor(() => expect(screen.getByText('4 séries × 12 rep · Top 4 · 45s descanso')).toBeTruthy());
    await press(screen.getByText('2 séries × 8 rep · 5s descanso'));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/(auth)/workout-manual', params: { workoutId: 'barra' } });
    await press(screen.getByText('Flexão forte'));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/(auth)/workout', params: { workoutId: 'flexao' } });
  });
});

describe('Resumo', () => {
  it('séries livres mostram o que foi medido, sem Top', async () => {
    setParams({ workoutId: SERIES.id, durationMs: '95000', repsBySet: '10,15' });
    await renderScreen(<SummaryScreen />);
    await waitFor(() => expect(screen.getByText('1 min 35s')).toBeTruthy());
    expect(screen.getByText('25')).toBeTruthy();
    expect(within(screen.getByTestId('set-row-1')).getByText('10 reps')).toBeTruthy();
    expect(within(screen.getByTestId('set-row-2')).getByText('15 reps')).toBeTruthy();
    expect(within(screen.getByTestId('set-row-2')).getByText('+7 além da meta')).toBeTruthy();
    expect(screen.getByText('Planejado: 8 por série')).toBeTruthy();
    expect(screen.getByText('Séries livres')).toBeTruthy();
    expect(screen.queryByText(/Top/)).toBeNull();
    await waitFor(() => expect(history()).toHaveLength(1));
    expect(history()[0]).toMatchObject({ workoutId: 'barra', duration: 95000, sets: 2, reps: 25 });
  });

  it('flexão continua mostrando o Top e a duração do plano', async () => {
    setParams({ workoutId: PUSHUP.id });
    await renderScreen(<SummaryScreen />);
    await waitFor(() => expect(screen.getByText('Top 4')).toBeTruthy());
    // 10 + 4×(12×4) + 3×45 = 337 s
    expect(screen.getByText('5 min 37s')).toBeTruthy();
    expect(screen.getAllByText('12 reps')).toHaveLength(4);
    expect(screen.getAllByText('na meta')).toHaveLength(4);
  });

  it('mostra séries abaixo da meta e ignora parâmetro inválido', async () => {
    setParams({ workoutId: SERIES.id, repsBySet: '5,8' });
    const view = await renderScreen(<SummaryScreen />);
    await waitFor(() => expect(screen.getByText('3 abaixo da meta')).toBeTruthy());
    await view.unmount();

    setParams({ workoutId: SERIES.id, repsBySet: '5,abc' });
    await renderScreen(<SummaryScreen />);
    await waitFor(() => expect(screen.getAllByText('8 reps')).toHaveLength(2));
  });

  it('voltar do Android vai para a lista, não para o treino concluído', async () => {
    const back = jest.spyOn(BackHandler, 'addEventListener');
    setParams({ workoutId: PUSHUP.id });
    await renderScreen(<SummaryScreen />);
    await waitFor(() => expect(screen.getByText('Top 4')).toBeTruthy());
    expect(back.mock.calls.at(-1)![1]({} as never)).toBe(true);
    expect(router.dismissTo).toHaveBeenCalledWith('/(tabs)');
    back.mockRestore();
  });

  it('avisa quando o histórico não pôde ser salvo', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.mocked(AsyncStorage.setItem).mockRejectedValue(new Error('cheio'));
    setParams({ workoutId: PUSHUP.id });
    await renderScreen(<SummaryScreen />);
    await waitFor(() => expect(screen.getByText('Não foi possível salvar no histórico')).toBeTruthy());
    jest.mocked(console.warn).mockRestore();
  });
});

describe('Histórico', () => {
  it('repete pelo modo do treino e avisa se ele foi excluído', async () => {
    const item = { date: Date.now(), duration: 1000, sets: 1, reps: 1 };
    memory.set(HISTORY_STORAGE_KEY, JSON.stringify([
      { ...item, id: '1', workoutId: SERIES.id, name: 'Feito' },
      { ...item, id: '2', workoutId: 'sumiu', name: 'Antigo' },
    ]));
    await renderScreen(<HistoryScreen />);
    await waitFor(() => expect(screen.getByText('Feito')).toBeTruthy());
    await press(screen.getByText('Feito'));
    expect(router.push).toHaveBeenLastCalledWith({ pathname: '/(auth)/workout-manual', params: { workoutId: 'barra' } });
    await press(screen.getByText('Antigo'));
    expect(Alert.alert).toHaveBeenCalledWith('Treino excluído', expect.any(String));
    expect(router.push).toHaveBeenCalledTimes(1);
  });
});
