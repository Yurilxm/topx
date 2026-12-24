/**
 * Regras da sessão de séries livres (lógica pura, relógio injetado).
 */

import { createSeriesState, getSeriesCue, MAX_REPS, SeriesAction, SeriesPlan, seriesReducer } from '../src/utils/seriesSession';

const PLAN: SeriesPlan = { sets: 2, repsPerSet: 10, restSeconds: 30, prepSeconds: 5 };

function run(plan: SeriesPlan, ...actions: SeriesAction[]) {
  return actions.reduce((state, action) => seriesReducer(plan, state, action), createSeriesState(plan));
}
const start: SeriesAction = { type: 'start', now: 0 };
const tick = (now: number): SeriesAction => ({ type: 'tick', now });
const complete = (now: number): SeriesAction => ({ type: 'completeSet', now });
const reps = (delta: number): SeriesAction => ({ type: 'addReps', delta });

describe('sessão de séries livres', () => {
  it('fica parada até começar', () => {
    expect(run(PLAN, tick(60000))).toMatchObject({ phase: 'preparing', isPaused: true, remainingMs: 5000 });
  });

  it('abre a série ao fim da preparação', () => {
    expect(run(PLAN, start, tick(4000))).toMatchObject({ phase: 'preparing', remainingMs: 1000 });
    expect(run(PLAN, start, tick(5000))).toMatchObject({ phase: 'working', currentSet: 1 });
  });

  it('a série nunca termina pelo tempo', () => {
    expect(run(PLAN, start, tick(5000), tick(3600000))).toMatchObject({ phase: 'working', completedSets: 0 });
  });

  it('descansa entre as séries e abre a próxima com o contador zerado', () => {
    const resting = run(PLAN, start, tick(5000), reps(1), complete(20000));
    expect(resting).toMatchObject({ phase: 'resting', currentSet: 1, completedSets: 1, remainingMs: 30000 });
    expect(seriesReducer(PLAN, resting, tick(50000))).toMatchObject({ phase: 'working', currentSet: 2, reps: 0 });
  });

  it('soma as reps contadas ou, sem contagem, a meta', () => {
    const end = run(PLAN, start, tick(5000), reps(1), reps(1), complete(6000), tick(36000), complete(40000));
    expect(end).toMatchObject({ phase: 'completed', completedSets: 2, repsBySet: [2, 10], elapsedMs: 40000 });
  });

  it('limita o contador e só conta durante a série', () => {
    expect(run(PLAN, start, reps(1)).reps).toBe(0);
    expect(run(PLAN, start, tick(5000), reps(-1)).reps).toBe(0);
    expect(run(PLAN, start, tick(5000), reps(5000)).reps).toBe(MAX_REPS);
  });

  it('aceita a quantidade digitada, dentro dos limites', () => {
    const typed = (value: number) => run(PLAN, start, tick(5000), { type: 'setReps', reps: value }).reps;
    expect(typed(50)).toBe(50);
    expect(typed(5000)).toBe(MAX_REPS);
    expect(typed(-3)).toBe(0);
    expect(typed(NaN)).toBe(0);
    expect(run(PLAN, start, { type: 'setReps', reps: 50 }).reps).toBe(0);
  });

  it('guarda as repetições de cada série, acima e abaixo da meta', () => {
    const plan = { ...PLAN, sets: 3, restSeconds: 0, prepSeconds: 0 };
    const set = (value: number): SeriesAction => ({ type: 'setReps', reps: value });
    expect(run(plan, start, complete(1), set(15), complete(2), set(8), complete(3)).repsBySet).toEqual([10, 15, 8]);
  });

  it('reiniciar descarta as séries feitas', () => {
    expect(run(PLAN, start, tick(5000), complete(6000), { type: 'restart' }).repsBySet).toEqual([]);
  });

  it('pausa congela o tempo e não entra na duração', () => {
    const state = run(PLAN, start, { type: 'pause', now: 2000 }, tick(90000), { type: 'start', now: 100000 }, tick(101000));
    expect(state).toMatchObject({ phase: 'preparing', remainingMs: 2000, elapsedMs: 3000 });
  });

  it('pula o descanso, mas não outras fases', () => {
    const skip = (now: number): SeriesAction => ({ type: 'skipRest', now });
    expect(run(PLAN, start, skip(1000)).phase).toBe('preparing');
    expect(run(PLAN, start, tick(5000), complete(6000), skip(7000))).toMatchObject({ phase: 'working', currentSet: 2 });
  });

  it('sem preparação nem descanso vai direto de série em série', () => {
    const plan = { ...PLAN, prepSeconds: 0, restSeconds: 0 };
    expect(run(plan, start)).toMatchObject({ phase: 'working', currentSet: 1 });
    expect(run(plan, start, complete(1000))).toMatchObject({ phase: 'working', currentSet: 2 });
    expect(run(plan, start, complete(1000), complete(2000)).phase).toBe('completed');
  });

  it('ignora toque repetido em concluir depois da última série', () => {
    const plan = { ...PLAN, sets: 1 };
    expect(run(plan, start, tick(5000), complete(6000), complete(6100))).toMatchObject({ completedSets: 1, repsBySet: [10] });
  });

  it('relógio que volta não aumenta o tempo restante', () => {
    expect(run(PLAN, { type: 'start', now: 10000 }, tick(5000)).remainingMs).toBe(5000);
  });

  it('avisa uma vez por segundo nos três últimos', () => {
    let state = run(PLAN, start);
    const cues: string[] = [];
    for (let now = 200; now <= 5400; now += 200) {
      const next = seriesReducer(PLAN, state, tick(now));
      const cue = getSeriesCue(state, next);
      if (cue) cues.push(cue);
      state = next;
    }
    expect(cues).toEqual(['prep', 'prep', 'prep', 'setStart']);
  });
});
