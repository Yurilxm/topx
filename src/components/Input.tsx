/**
 * Input numérico com botões +/-.
 */

import React from 'react';
import { TextInputProps } from 'react-native';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';

interface NumberInputProps extends Omit<TextInputProps, 'value' | 'onChangeText' | 'onChange' | 'disabled' | 'style'> {
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  error?: string;
  style?: ViewStyle;
}

export function NumberInput({
  label,
  value,
  onValueChange,
  min = 0,
  max = 999,
  step = 1,
  unit,
  disabled = false,
  error,
  style,
  ...props
}: NumberInputProps) {
  const handleIncrement = () => {
    if (disabled) return;
    onValueChange(Math.min(value + step, max));
  };

  const handleDecrement = () => {
    if (disabled) return;
    onValueChange(Math.max(value - step, min));
  };

  const handleTextChange = (text: string) => {
    if (disabled) return;
    // Só permite dígitos
    const digitsOnly = text.replace(/\D/g, '');
    if (digitsOnly === '') {
      onValueChange(min);
      return;
    }
    const num = parseInt(digitsOnly, 10);
    if (!isNaN(num)) {
      onValueChange(Math.min(Math.max(num, min), max));
    }
  };

  const handleBlur = () => {
    // Garantir valor válido ao sair do campo
    onValueChange(Math.min(Math.max(value, min), max));
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TouchableOpacity
          style={[styles.button, styles.decrementButton, disabled && styles.buttonDisabled]}
          onPress={handleDecrement}
          activeOpacity={0.7}
          accessibilityLabel="Decrementar"
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>−</Text>
        </TouchableOpacity>

        <TextInput
          style={[
            styles.input,
            error && styles.inputError,
            disabled && styles.inputDisabled,
          ]}
          value={value.toString()}
          onChangeText={handleTextChange}
          onBlur={handleBlur}
          keyboardType="numeric"
          textAlign="center"
          editable={!disabled}
          maxLength={3}
          selectTextOnFocus={true}
          testID="number-input"
          {...props}
        />

        <TouchableOpacity
          style={[styles.button, styles.incrementButton, disabled && styles.buttonDisabled]}
          onPress={handleIncrement}
          activeOpacity={0.7}
          accessibilityLabel="Incrementar"
          accessibilityRole="button"
        >
          <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>+</Text>
        </TouchableOpacity>
      </View>
      {unit && <Text style={styles.unit}>{unit}</Text>}
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    height: 56,
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  inputError: {
    borderColor: Colors.error,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  button: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.backgroundTertiary,
  },
  decrementButton: {
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  incrementButton: {
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    color: Colors.accent,
  },
  buttonTextDisabled: {
    color: Colors.textMuted,
  },
  unit: {
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
  },
  errorText: {
    fontSize: FontSize.xs,
    color: Colors.error,
    marginTop: Spacing.xs,
  },
});