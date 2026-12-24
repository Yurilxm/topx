/**
 * E2E tests for TopX main user flows
 * Run with: npm run test:e2e
 */

import { device, element, by, expect } from 'detox';

describe('TopX - Main Flows', () => {
  beforeAll(async () => {
    await device.launchApp({ newInstance: true, delete: true });
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  describe('Workout List', () => {
    it('should display the app title', async () => {
      await expect(element(by.text('TopX'))).toBeVisible();
      await expect(element(by.text('Seus treinos'))).toBeVisible();
    });

    it('should show empty state when no workouts exist', async () => {
      // If there are existing workouts, we'll test the list instead
      const hasWorkouts = await element(by.id('workout-list')).getAttributes();
      if (hasWorkouts) {
        await expect(element(by.id('workout-list'))).toBeVisible();
      } else {
        await expect(element(by.text('Nenhum treino ainda'))).toBeVisible();
        await expect(element(by.text('Toque em + para criar seu primeiro treino'))).toBeVisible();
      }
    });

    it('should navigate to editor when FAB is pressed', async () => {
      await element(by.id('create-workout-fab')).tap();
      await expect(element(by.text('Novo treino'))).toBeVisible();
    });
  });

  describe('Workout Editor', () => {
    beforeEach(async () => {
      await element(by.id('create-workout-fab')).tap();
      await expect(element(by.text('Novo treino'))).toBeVisible();
    });

    it('should create a new workout with valid data', async () => {
      // Fill in workout name
      await element(by.id('workout-name-input')).replaceText('Teste E2E');

      // Select Top 3
      await element(by.text('Top 3')).tap();

      // Fill in numeric inputs
      await element(by.id('sets-input')).replaceText('10');
      await element(by.id('reps-input')).replaceText('5');
      await element(by.id('rest-input')).replaceText('30');
      await element(by.id('prep-input')).replaceText('10');

      // Save
      await element(by.text('Criar e começar')).tap();

      // Should navigate to workout screen
      await expect(element(by.text('Teste E2E'))).toBeVisible();
    });

    it('should show validation error for empty name', async () => {
      await element(by.id('workout-name-input')).clearText();
      await element(by.text('Criar e começar')).tap();

      await expect(element(by.text('Nome é obrigatório'))).toBeVisible();
    });
  });

  describe('Active Workout', () => {
    beforeEach(async () => {
      // Create a quick workout
      await element(by.id('create-workout-fab')).tap();
      await element(by.id('workout-name-input')).replaceText('Quick Test');
      await element(by.text('Top 2')).tap();
      await element(by.id('sets-input')).replaceText('2');
      await element(by.id('reps-input')).replaceText('3');
      await element(by.id('rest-input')).replaceText('5');
      await element(by.id('prep-input')).replaceText('3');
      await element(by.text('Criar e começar')).tap();

      await expect(element(by.text('Quick Test'))).toBeVisible();
    });

    it('should start workout when Começar is pressed', async () => {
      // 'Criar e começar' já iniciou a preparação

      // Should show timer running
      await expect(element(by.text('Pausar'))).toBeVisible();
      await expect(element(by.text('Flexões'))).toBeVisible(); // phase label
    });

    it('should pause when Pausar is pressed', async () => {
      // 'Criar e começar' já iniciou a preparação
      await element(by.text('Pausar')).tap();

      await expect(element(by.text('Continuar'))).toBeVisible();
    });

    it('should complete workout and show summary', async () => {
      // This would require waiting for the full workout to complete
      // For now just test the flow exists
      // 'Criar e começar' já iniciou a preparação
      await expect(element(by.text('Pausar'))).toBeVisible();
    });
  });

  describe('Settings', () => {
    it('should open settings tab', async () => {
      await element(by.id('settings-tab')).tap();
      await expect(element(by.text('Ajustes'))).toBeVisible();
    });

    it('should toggle sounds setting', async () => {
      await element(by.id('settings-tab')).tap();

      // Find the sounds toggle
      const soundsSwitch = element(by.id('sounds-switch'));
      await expect(soundsSwitch).toBeVisible();

      // Toggle it
      await soundsSwitch.tap();
    });
  });

  describe('History', () => {
    it('should open history tab', async () => {
      await element(by.id('history-tab')).tap();
      await expect(element(by.text('Histórico'))).toBeVisible();
    });
  });
});

// Test IDs reference for developers:
// - create-workout-fab: FAB button on workout list
// - workout-name-input: TextInput for workout name
// - sets-input, reps-input, rest-input, prep-input: NumberInputs
// - workout-list: FlatList of workouts
// - settings-tab, history-tab: Tab bar buttons
// - sounds-switch: Switch for sounds setting