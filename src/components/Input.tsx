/**
 * Input numérico com botões +/-.
 * Permite campo vazio durante edição; valida no blur/submit.
 */

import React, { useState, useEffect } from 'react';
import { TextInputProps } from 'react-native';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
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
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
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
  accessibilityLabel,
  accessibilityHint,
  testID,
  ...props
}: NumberInputProps) {
  // Estado local para permitir campo vazio durante edição
  const [displayValue, setDisplayValue] = useState(value.toString());
  const [isFocused, setIsFocused] = useState(false);

  // Sincronizar displayValue com value prop quando não está focado
  useEffect(() => {
    if (!isFocused) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplayValue(value.toString());
    }
  }, [value, isFocused]);

  const handleIncrement = () => {
    if (disabled) return;
    const newVal = Math.min(value + step, max);
    onValueChange(newVal);
    setDisplayValue(newVal.toString());
  };

  const handleDecrement = () => {
    if (disabled) return;
    const newVal = Math.max(value - step, min);
    onValueChange(newVal);
    setDisplayValue(newVal.toString());
  };

  const handleTextChange = (text: string) => {
    if (disabled) return;
    // Só permite dígitos
    const digitsOnly = text.replace(/\D/g, '');
    setDisplayValue(digitsOnly);

    // Só chama onValueChange se tiver dígitos (permite apagar tudo)
    if (digitsOnly !== '') {
      const num = parseInt(digitsOnly, 10);
      if (!isNaN(num)) {
        onValueChange(Math.min(Math.max(num, min), max));
      }
    }
    // Se vazio, não chama onValueChange - mantém o value anterior no pai
    // A validação final acontece no blur
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Validar e corrigir ao sair do campo
    const digitsOnly = displayValue.replace(/\D/g, '');
    if (digitsOnly === '') {
      onValueChange(min);
    } else {
      const num = parseInt(digitsOnly, 10);
      if (!isNaN(num)) {
        onValueChange(Math.min(Math.max(num, min), max));
      }
    }
  };

  const inputAccessibilityLabel = accessibilityLabel || label;
  const inputAccessibilityHint = accessibilityHint || `${label}: ${value}. Toque para editar`;

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TouchableOpacity
          style={[styles.button, styles.decrementButton, disabled && styles.buttonDisabled]}
          onPress={handleDecrement}
          activeOpacity={0.7}
          accessibilityLabel={`Diminuir ${label}`}
          accessibilityHint="Toque duas vezes para decrementar"
          accessibilityRole="button"
          accessibilityState={{ disabled }}
        >
          <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>−</Text>
        </TouchableOpacity>

        <TextInput
          style={[
            styles.input,
            error && styles.inputError,
            disabled && styles.inputDisabled,
          ]}
          value={displayValue}
          onChangeText={handleTextChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          keyboardType="numeric"
          textAlign="center"
          editable={!disabled}
          maxLength={3}
          selectTextOnFocus={true}
          testID={testID || 'number-input'}
          accessibilityLabel={inputAccessibilityLabel}
          accessibilityHint={inputAccessibilityHint}
          accessibilityValue={{ min, max, now: value }}
          {...props}
        />

        <TouchableOpacity
          style={[styles.button, styles.incrementButton, disabled && styles.buttonDisabled]}
          onPress={handleIncrement}
          activeOpacity={0.7}
          accessibilityLabel={`Aumentar ${label}`}
          accessibilityHint="Toque duas vezes para incrementar"
          accessibilityRole="button"
          accessibilityState={{ disabled }}
        >
          <Text style={[styles.buttonText, disabled && styles.buttonTextDisabled]}>+</Text>
        </TouchableOpacity>
      </View>
      {unit && <Text style={styles.unit}>{unit}</Text>}
      {error && <Text style={styles.errorText} accessibilityLiveRegion="polite">{error}</Text>}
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