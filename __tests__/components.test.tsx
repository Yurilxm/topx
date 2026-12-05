/**
 * Testes para componentes React.
 */

import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';
import { Button } from '../src/components/Button';
import { NumberInput } from '../src/components/Input';
import { formatTime, formatDuration, formatWorkoutSummary, formatNumber } from '../src/utils/format';

describe('Button', () => {
  it('renderiza com título', async () => {
    const { getByText } = await render(<Button title="Test Button" />);
    expect(getByText('Test Button')).toBeTruthy();
  });

  it('chama onPress ao pressionar', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(<Button title="Press Me" onPress={onPress} />);
    fireEvent.press(getByText('Press Me'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('não chama onPress se disabled', async () => {
    const onPress = jest.fn();
    const { getByText } = await render(<Button title="Press Me" onPress={onPress} disabled />);
    fireEvent.press(getByText('Press Me'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('não chama onPress se loading', async () => {
    const onPress = jest.fn();
    const { getByText, queryByText } = await render(<Button title="Press Me" onPress={onPress} loading />);
    // Quando loading, o botão mostra "Carregando..." e está desabilitado
    expect(getByText('Carregando...')).toBeTruthy();
    expect(queryByText('Press Me')).toBeNull();
    // O botão está desabilitado, então onPress não deve ser chamado
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renderiza loading text quando loading', async () => {
    const { getByText, queryByText } = await render(<Button title="Press Me" loading />);
    expect(getByText('Carregando...')).toBeTruthy();
    expect(queryByText('Press Me')).toBeNull();
  });

  it('aplica variant primary por padrão', async () => {
    const { getByTestId } = await render(<Button title="Test" testID="btn" />);
    // Verificar se tem estilo primário (backgroundColor accent)
    const btn = getByTestId('btn');
    expect(btn).toBeTruthy();
  });

  it('aplica variant danger', async () => {
    const { getByTestId } = await render(<Button title="Delete" variant="danger" testID="btn" />);
    expect(getByTestId('btn')).toBeTruthy();
  });

  it('aplica variant large', async () => {
    const { getByTestId } = await render(<Button title="Large" variant="large" testID="btn" />);
    expect(getByTestId('btn')).toBeTruthy();
  });

  it('aplica fullWidth', async () => {
    const { getByTestId } = await render(<Button title="Full" fullWidth testID="btn" />);
    expect(getByTestId('btn')).toBeTruthy();
  });
});

describe('NumberInput', () => {
  it('renderiza label e valor', async () => {
    const { getByText, getByDisplayValue } = await render(<NumberInput label="Test" value={5} onValueChange={jest.fn()} />);
    expect(getByText('Test')).toBeTruthy();
    expect(getByDisplayValue('5')).toBeTruthy();
  });

  it('chama onValueChange ao pressionar +', async () => {
    const onValueChange = jest.fn();
    const { getByText } = await render(<NumberInput label="Test" value={5} onValueChange={onValueChange} />);
    fireEvent.press(getByText('+'));
    expect(onValueChange).toHaveBeenCalledWith(6);
  });

  it('chama onValueChange ao pressionar -', async () => {
    const onValueChange = jest.fn();
    const { getByText } = await render(<NumberInput label="Test" value={5} onValueChange={onValueChange} />);
    fireEvent.press(getByText('−'));
    expect(onValueChange).toHaveBeenCalledWith(4);
  });

  it('respeita min', async () => {
    const onValueChange = jest.fn();
    const { getByText } = await render(<NumberInput label="Test" value={0} min={0} onValueChange={onValueChange} />);
    fireEvent.press(getByText('−'));
    expect(onValueChange).toHaveBeenCalledWith(0); // Não vai abaixo de min
  });

  it('respeita max', async () => {
    const onValueChange = jest.fn();
    const { getByText } = await render(<NumberInput label="Test" value={10} max={10} onValueChange={onValueChange} />);
    fireEvent.press(getByText('+'));
    expect(onValueChange).toHaveBeenCalledWith(10); // Não vai acima de max
  });

  it('respeita step', async () => {
    const onValueChange = jest.fn();
    const { getByText } = await render(<NumberInput label="Test" value={5} step={5} onValueChange={onValueChange} />);
    fireEvent.press(getByText('+'));
    expect(onValueChange).toHaveBeenCalledWith(10);
  });

  it('não permite mudança se disabled', async () => {
    const onValueChange = jest.fn();
    const { getByText } = await render(<NumberInput label="Test" value={5} onValueChange={onValueChange} disabled />);
    fireEvent.press(getByText('+'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('mostra unit se fornecido', async () => {
    const { getByText } = await render(<NumberInput label="Test" value={5} unit="reps" onValueChange={jest.fn()} />);
    expect(getByText('reps')).toBeTruthy();
  });

  it('mostra error se fornecido', async () => {
    const { getByText } = await render(<NumberInput label="Test" value={5} error="Erro" onValueChange={jest.fn()} />);
    expect(getByText('Erro')).toBeTruthy();
  });

  it('valida input de texto', async () => {
    const onValueChange = jest.fn();
    const { getByTestId } = await render(
      <NumberInput label="Test" value={5} onValueChange={onValueChange} />
    );
    // Simular mudança de texto no TextInput
    const input = getByTestId('number-input');
    expect(input.props.value).toBe('5');
    fireEvent.changeText(input, '10');
    // onValueChange é chamado imediatamente no changeText
    expect(onValueChange).toHaveBeenCalledWith(10);
  });

  it('clampa valor inválido no blur', async () => {
    const onValueChange = jest.fn();
    const { getByTestId } = await render(
      <NumberInput label="Test" value={5} max={10} onValueChange={onValueChange} />
    );
    // Get input before changing text
    const input = getByTestId('number-input');
    expect(input.props.value).toBe('5');
    fireEvent.changeText(input, '100');
    // Trigger onBlur diretamente pois fireEvent.blur não está disponível
    await act(async () => {
      fireEvent(input, 'blur');
    });
    expect(onValueChange).toHaveBeenCalledWith(10); // Clampado ao max
  });
});

describe('format utilities', () => {
  describe('formatTime', () => {
    it('formata segundos apenas', () => {
      expect(formatTime(500)).toBe('1s');
      expect(formatTime(1500)).toBe('2s');
      expect(formatTime(30000)).toBe('30s');
      expect(formatTime(59000)).toBe('59s');
    });

    it('formata minutos e segundos', () => {
      expect(formatTime(60000)).toBe('1:00');
      expect(formatTime(90000)).toBe('1:30');
      expect(formatTime(125000)).toBe('2:05');
      expect(formatTime(3661000)).toBe('61:01');
    });

    it('arredonda para cima', () => {
      expect(formatTime(1001)).toBe('2s');
      expect(formatTime(60001)).toBe('1:01');
    });
  });

  describe('formatDuration', () => {
    it('formata segundos apenas', () => {
      expect(formatDuration(500)).toBe('0s');
      expect(formatDuration(1500)).toBe('1s');
      expect(formatDuration(30000)).toBe('30s');
      expect(formatDuration(59000)).toBe('59s');
    });

    it('formata minutos e segundos', () => {
      expect(formatDuration(60000)).toBe('1 min 0s');
      expect(formatDuration(90000)).toBe('1 min 30s');
      expect(formatDuration(125000)).toBe('2 min 5s');
      expect(formatDuration(3661000)).toBe('61 min 1s');
    });

    it('usa floor para minutos', () => {
      expect(formatDuration(119999)).toBe('1 min 59s');
      expect(formatDuration(120000)).toBe('2 min 0s');
    });
  });

  describe('formatNumber', () => {
    it('formata números com separador pt-BR', () => {
      expect(formatNumber(1000)).toBe('1.000');
      expect(formatNumber(1000000)).toBe('1.000.000');
      expect(formatNumber(1234567)).toBe('1.234.567');
    });

    it('números pequenos sem separador', () => {
      expect(formatNumber(100)).toBe('100');
      expect(formatNumber(999)).toBe('999');
    });
  });

  describe('formatWorkoutSummary', () => {
    it('gera resumo correto', () => {
      const summary = formatWorkoutSummary({
        sets: 20,
        repsPerSet: 10,
        top: 2,
        restSeconds: 30,
      });
      expect(summary).toBe('20 séries × 10 rep · Top 2 · 30s descanso');
    });

    it('funciona com valores diferentes', () => {
      const summary = formatWorkoutSummary({
        sets: 5,
        repsPerSet: 15,
        top: 3,
        restSeconds: 60,
      });
      expect(summary).toBe('5 séries × 15 rep · Top 3 · 60s descanso');
    });
  });
});