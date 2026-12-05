/**
 * Testes para validação de treino e context.
 */

import { validateWorkout, DEFAULT_WORKOUT } from '../src/types/workout';
import { Workout } from '../src/types/workout';

describe('validateWorkout', () => {
  const validWorkout: Workout = {
    id: 'test',
    name: 'Valid Workout',
    sets: 10,
    repsPerSet: 10,
    top: 2,
    restSeconds: 30,
    prepSeconds: 10,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  it('retorna vazio para treino válido', () => {
    const errors = validateWorkout(validWorkout);
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('retorna erro para nome vazio', () => {
    const errors = validateWorkout({ ...validWorkout, name: '' });
    expect(errors.name).toBeDefined();
    expect(errors.name).toContain('Nome');
  });

  it('retorna erro para nome só espaços', () => {
    const errors = validateWorkout({ ...validWorkout, name: '   ' });
    expect(errors.name).toBeDefined();
  });

  it('retorna erro para nome muito longo', () => {
    const errors = validateWorkout({ ...validWorkout, name: 'a'.repeat(51) });
    expect(errors.name).toBeDefined();
    expect(errors.name).toContain('50');
  });

  it('retorna erro para sets < 1', () => {
    const errors = validateWorkout({ ...validWorkout, sets: 0 });
    expect(errors.sets).toBeDefined();
    expect(errors.sets).toContain('1');
  });

  it('retorna erro para sets > 100', () => {
    const errors = validateWorkout({ ...validWorkout, sets: 101 });
    expect(errors.sets).toBeDefined();
    expect(errors.sets).toContain('100');
  });

  it('retorna erro para repsPerSet < 1', () => {
    const errors = validateWorkout({ ...validWorkout, repsPerSet: 0 });
    expect(errors.repsPerSet).toBeDefined();
  });

  it('retorna erro para repsPerSet > 100', () => {
    const errors = validateWorkout({ ...validWorkout, repsPerSet: 101 });
    expect(errors.repsPerSet).toBeDefined();
  });

  it('retorna erro para top < 1', () => {
    const errors = validateWorkout({ ...validWorkout, top: 0 });
    expect(errors.top).toBeDefined();
  });

  it('retorna erro para top > 10', () => {
    const errors = validateWorkout({ ...validWorkout, top: 11 });
    expect(errors.top).toBeDefined();
    expect(errors.top).toContain('10');
  });

  it('retorna erro para restSeconds < 0', () => {
    const errors = validateWorkout({ ...validWorkout, restSeconds: -1 });
    expect(errors.restSeconds).toBeDefined();
  });

  it('retorna erro para restSeconds > 300', () => {
    const errors = validateWorkout({ ...validWorkout, restSeconds: 301 });
    expect(errors.restSeconds).toBeDefined();
    expect(errors.restSeconds).toContain('300');
  });

  it('retorna erro para prepSeconds < 0', () => {
    const errors = validateWorkout({ ...validWorkout, prepSeconds: -1 });
    expect(errors.prepSeconds).toBeDefined();
  });

  it('retorna erro para prepSeconds > 60', () => {
    const errors = validateWorkout({ ...validWorkout, prepSeconds: 61 });
    expect(errors.prepSeconds).toBeDefined();
    expect(errors.prepSeconds).toContain('60');
  });

  it('retorna múltiplos erros', () => {
    const errors = validateWorkout({
      ...validWorkout,
      name: '',
      sets: 0,
      top: 0,
    });
    expect(Object.keys(errors)).toHaveLength(3);
  });

  it('permite restSeconds = 0', () => {
    const errors = validateWorkout({ ...validWorkout, restSeconds: 0 });
    expect(errors.restSeconds).toBeUndefined();
  });

  it('permite prepSeconds = 0', () => {
    const errors = validateWorkout({ ...validWorkout, prepSeconds: 0 });
    expect(errors.prepSeconds).toBeUndefined();
  });

  it('permite top = 10', () => {
    const errors = validateWorkout({ ...validWorkout, top: 10 });
    expect(errors.top).toBeUndefined();
  });

  it('permite sets = 100', () => {
    const errors = validateWorkout({ ...validWorkout, sets: 100 });
    expect(errors.sets).toBeUndefined();
  });
});

describe('DEFAULT_WORKOUT', () => {
  it('é um treino válido', () => {
    const errors = validateWorkout(DEFAULT_WORKOUT);
    expect(Object.keys(errors)).toHaveLength(0);
  });

  it('tem valores padrão corretos', () => {
    expect(DEFAULT_WORKOUT.name).toBe('20x10 no Top 2');
    expect(DEFAULT_WORKOUT.sets).toBe(20);
    expect(DEFAULT_WORKOUT.repsPerSet).toBe(10);
    expect(DEFAULT_WORKOUT.top).toBe(2);
    expect(DEFAULT_WORKOUT.restSeconds).toBe(30);
    expect(DEFAULT_WORKOUT.prepSeconds).toBe(10);
  });
});