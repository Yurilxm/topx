/**
 * Testes para hook useSettings.
 */

import React from 'react';
import { render, act, waitFor } from '@testing-library/react-native';
import { useSettings } from '../src/hooks/useSettings';

// Mock do SecureStore (virtual: true para módulos nativos inexistentes)
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}), { virtual: true });

import * as SecureStore from 'expo-secure-store';
const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

// Componente de teste para consumir o hook
function SettingsTestComponent() {
  const settings = useSettings();
  return (
    <React.Fragment>
      <Text testID="haptics">{settings.haptics.toString()}</Text>
      <Text testID="sounds">{settings.sounds.toString()}</Text>
      <Text testID="keepAwake">{settings.keepAwake.toString()}</Text>
      <Text testID="autoStart">{settings.autoStart.toString()}</Text>
    </React.Fragment>
  );
}

const { Text } = require('react-native');

describe('useSettings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('deve retornar defaults quando SecureStore falha', async () => {
    mockSecureStore.getItemAsync.mockRejectedValue(new Error('Storage unavailable'));

    const { getByTestId } = await render(<SettingsTestComponent />);

    // Initial render should have defaults
    expect(getByTestId('haptics').props.children).toBe('true');
    expect(getByTestId('sounds').props.children).toBe('true');
    expect(getByTestId('keepAwake').props.children).toBe('true');
    expect(getByTestId('autoStart').props.children).toBe('false');

    // Wait for the async load to complete (it will keep defaults on error)
    await waitFor(() => expect(mockSecureStore.getItemAsync).toHaveBeenCalledTimes(4));
  });

  it('deve carregar valores do SecureStore', async () => {
    mockSecureStore.getItemAsync
      .mockResolvedValueOnce('false')  // haptics
      .mockResolvedValueOnce('true')   // sounds
      .mockResolvedValueOnce('true')   // keepAwake
      .mockResolvedValueOnce('true');  // autoStart

    const { getByTestId } = await render(<SettingsTestComponent />);

    // Wait for async load to complete and update state
    await waitFor(() => expect(getByTestId('haptics').props.children).toBe('false'));
    await waitFor(() => expect(getByTestId('sounds').props.children).toBe('true'));
    await waitFor(() => expect(getByTestId('keepAwake').props.children).toBe('true'));
    await waitFor(() => expect(getByTestId('autoStart').props.children).toBe('true'));
  });

  it('deve tratar string "false" como false e qualquer outro como true para haptics/sounds/keepAwake', async () => {
    mockSecureStore.getItemAsync
      .mockResolvedValueOnce('false')
      .mockResolvedValueOnce('false')
      .mockResolvedValueOnce('false')
      .mockResolvedValueOnce('false');

    const { getByTestId } = await render(<SettingsTestComponent />);

    await waitFor(() => expect(getByTestId('haptics').props.children).toBe('false'));
    await waitFor(() => expect(getByTestId('sounds').props.children).toBe('false'));
    await waitFor(() => expect(getByTestId('keepAwake').props.children).toBe('false'));
    await waitFor(() => expect(getByTestId('autoStart').props.children).toBe('false'));
  });

  it('deve tratar autoStart apenas "true" como true', async () => {
    mockSecureStore.getItemAsync
      .mockResolvedValueOnce('true')
      .mockResolvedValueOnce('true')
      .mockResolvedValueOnce('true')
      .mockResolvedValueOnce('true');

    const { getByTestId } = await render(<SettingsTestComponent />);

    await waitFor(() => expect(getByTestId('autoStart').props.children).toBe('true'));
  });

  it('deve retornar defaults quando getItemAsync retorna null', async () => {
    mockSecureStore.getItemAsync.mockResolvedValue(null);

    const { getByTestId } = await render(<SettingsTestComponent />);

    await waitFor(() => expect(getByTestId('haptics').props.children).toBe('true'));
    await waitFor(() => expect(getByTestId('sounds').props.children).toBe('true'));
    await waitFor(() => expect(getByTestId('keepAwake').props.children).toBe('true'));
    await waitFor(() => expect(getByTestId('autoStart').props.children).toBe('false'));
  });
});