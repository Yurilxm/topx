/**
 * Testes para WorkoutContext.
 */

import React from 'react';
import { render, act, fireEvent } from '@testing-library/react-native';
import { WorkoutProvider, useWorkouts, useAddWorkout, useUpdateWorkout, useDeleteWorkout, useDuplicateWorkout, useGetWorkout } from '../src/context/WorkoutContext';
import { Workout } from '../src/types/workout';
import * as storage from '../src/utils/storage';

// Mock storage
jest.mock('../src/utils/storage', () => ({
  loadWorkouts: jest.fn(),
  saveWorkouts: jest.fn(),
  addWorkout: jest.fn(),
  updateWorkout: jest.fn(),
  deleteWorkout: jest.fn(),
  duplicateWorkout: jest.fn(),
  initializeDefaultWorkout: jest.fn(),
  createWorkoutFromForm: jest.fn(),
  DEFAULT_WORKOUT: {
    id: 'default',
    name: '20x10 no Top 2',
    sets: 20,
    repsPerSet: 10,
    top: 2,
    restSeconds: 30,
    prepSeconds: 10,
    createdAt: 0,
    updatedAt: 0,
  },
}));

const mockWorkouts: Workout[] = [
  { ...storage.DEFAULT_WORKOUT, id: '1', name: 'Workout 1' },
  { ...storage.DEFAULT_WORKOUT, id: '2', name: 'Workout 2' },
];

// Test component to consume context
function TestComponent() {
  const workouts = useWorkouts();
  const addWorkout = useAddWorkout();
  const updateWorkout = useUpdateWorkout();
  const deleteWorkout = useDeleteWorkout();
  const duplicateWorkout = useDuplicateWorkout();
  const getWorkout = useGetWorkout();

  return (
    <React.Fragment>
      <Text testID="workouts-count">{workouts.workouts.length}</Text>
      <Text testID="loading">{workouts.isLoading.toString()}</Text>
      <Button
        testID="add-btn"
        title="Add"
        onPress={() => addWorkout({ ...storage.DEFAULT_WORKOUT, name: 'New' })}
      />
      <Button
        testID="update-btn"
        title="Update"
        onPress={() => updateWorkout('1', { ...storage.DEFAULT_WORKOUT, name: 'Updated' })}
      />
      <Button
        testID="delete-btn"
        title="Delete"
        onPress={() => deleteWorkout('1')}
      />
      <Button
        testID="duplicate-btn"
        title="Duplicate"
        onPress={() => duplicateWorkout('1')}
      />
      <Text testID="get-workout">{getWorkout('1')?.name || 'not found'}</Text>
    </React.Fragment>
  );
}

// Import components
const { Text, Button } = require('react-native');

describe('WorkoutContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (storage.loadWorkouts as jest.Mock).mockResolvedValue(mockWorkouts);
    (storage.addWorkout as jest.Mock).mockResolvedValue('new-id');
    (storage.updateWorkout as jest.Mock).mockResolvedValue(undefined);
    (storage.deleteWorkout as jest.Mock).mockResolvedValue(undefined);
    (storage.duplicateWorkout as jest.Mock).mockResolvedValue('dup-id');
    (storage.initializeDefaultWorkout as jest.Mock).mockResolvedValue('default-id');
    (storage.createWorkoutFromForm as jest.Mock).mockImplementation((data) => ({
      workout: { ...storage.DEFAULT_WORKOUT, ...data, id: 'new-id' },
      errors: [],
    }));
  });

  it('fornece workouts carregados', async () => {
    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    // Aguardar carregamento
    await act(async () => {
      await new Promise(r => setTimeout(r, 10));
    });

    expect(getByTestId('workouts-count').props.children).toBe(2);
  });

  it('mostra loading inicial', async () => {
    (storage.loadWorkouts as jest.Mock).mockImplementation(() => new Promise(r => setTimeout(() => r(mockWorkouts), 100)));

    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    expect(getByTestId('loading').props.children).toBe('true');
  });

  it('addWorkout adiciona treino', async () => {
    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    await act(async () => {
      fireEvent.press(getByTestId('add-btn'));
      await new Promise(r => setTimeout(r, 10));
    });

    expect(storage.addWorkout).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'New' })
    );
  });

  it('updateWorkout atualiza treino', async () => {
    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    await act(async () => {
      fireEvent.press(getByTestId('update-btn'));
      await new Promise(r => setTimeout(r, 10));
    });

    expect(storage.updateWorkout).toHaveBeenCalledWith('1', expect.objectContaining({ name: 'Updated' }));
  });

  it('deleteWorkout remove treino', async () => {
    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    await act(async () => {
      fireEvent.press(getByTestId('delete-btn'));
      await new Promise(r => setTimeout(r, 10));
    });

    expect(storage.deleteWorkout).toHaveBeenCalledWith('1');
  });

  it('duplicateWorkout duplica treino', async () => {
    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    await act(async () => {
      fireEvent.press(getByTestId('duplicate-btn'));
      await new Promise(r => setTimeout(r, 10));
    });

    expect(storage.duplicateWorkout).toHaveBeenCalledWith('1');
  });

  it('getWorkout retorna treino correto', async () => {
    const { getByTestId } = await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    await act(async () => {
      await new Promise(r => setTimeout(r, 10));
    });

    expect(getByTestId('get-workout').props.children).toBe('Workout 1');
  });

  it('inicializa treino padrão se storage vazio', async () => {
    (storage.loadWorkouts as jest.Mock).mockResolvedValue([]);

    await render(
      <WorkoutProvider>
        <TestComponent />
      </WorkoutProvider>
    );

    await act(async () => {
      await new Promise(r => setTimeout(r, 10));
    });

    expect(storage.initializeDefaultWorkout).toHaveBeenCalled();
  });
});