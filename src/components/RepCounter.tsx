/**
 * Contador de repetições: − e + para ajustes rápidos, toque no número para digitar.
 */

import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, FontSize, FontWeight, Spacing } from '../constants/theme';

interface RepCounterProps {
  value: number;
  goal: number;
  max: number;
  onAdd: (delta: number) => void;
  onChange: (value: number) => void;
}

export function RepCounter({ value, goal, max, onAdd, onChange }: RepCounterProps) {
  // Texto em edição; null quando o campo só mostra o valor
  const [draft, setDraft] = useState<string | null>(null);

  const handleChangeText = (text: string) => {
    const digits = text.replace(/\D/g, '');
    setDraft(digits);
    // Vale na hora: "Concluir série" funciona sem fechar o teclado
    onChange(Math.min(max, Number(digits)));
  };

  const handleAdd = (delta: number) => {
    setDraft(null);
    onAdd(delta);
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <StepButton label="Diminuir repetições" symbol="−" disabled={value <= 0} onPress={() => handleAdd(-1)} />
        <TextInput
          style={[styles.input, value >= goal && styles.inputComplete]}
          value={draft ?? String(value)}
          onChangeText={handleChangeText}
          onBlur={() => setDraft(null)}
          keyboardType="number-pad"
          returnKeyType="done"
          maxLength={String(max).length}
          selectTextOnFocus
          accessibilityLabel="Repetições feitas"
          accessibilityHint="Toque para digitar a quantidade"
          accessibilityValue={{ text: `${value} de ${goal}` }}
          testID="reps-input"
        />
        <StepButton label="Aumentar repetições" symbol="+" disabled={value >= max} onPress={() => handleAdd(1)} />
      </View>
      <Text style={styles.goal}>
        {value === 0
          ? `Toque no número para digitar. Sem contar, valem as ${goal} reps da meta.`
          : `Meta: ${goal} reps`}
      </Text>
    </View>
  );
}

interface StepButtonProps {
  label: string;
  symbol: string;
  disabled: boolean;
  onPress: () => void;
}

function StepButton({ label, symbol, disabled, onPress }: StepButtonProps) {
  return (
    <TouchableOpacity
      style={styles.button}
      onPress={onPress}
      activeOpacity={0.7}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
    >
      <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>{symbol}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  input: {
    flex: 1,
    height: 88,
    fontSize: FontSize.xxxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  inputComplete: {
    color: Colors.success,
  },
  goal: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  button: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.background,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  buttonTextDisabled: {
    color: Colors.textSecondary,
  },
});
