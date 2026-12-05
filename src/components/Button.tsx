/**
 * Botão reutilizável com variantes.
 */

import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TouchableOpacityProps,
} from 'react-native';
import { Colors, Spacing, BorderRadius, FontSize, FontWeight } from '../constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'large';

export interface ButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  title: string;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  onPress?: () => void;
}

const variantStyles: Record<ButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: Colors.accent,
  },
  secondary: {
    backgroundColor: Colors.backgroundTertiary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  danger: {
    backgroundColor: Colors.error,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  large: {
    backgroundColor: Colors.accent,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.xxl,
    borderRadius: BorderRadius.xl,
  },
};

const variantTextStyles: Record<ButtonVariant, TextStyle> = {
  primary: { color: '#000000' },
  secondary: { color: Colors.textPrimary },
  danger: { color: '#ffffff' },
  ghost: { color: Colors.accent },
  large: { color: '#000000', fontSize: FontSize.xl },
};

export const Button = React.forwardRef<React.ElementRef<typeof TouchableOpacity>, ButtonProps>(
  (
    {
      title,
      variant = 'primary',
      disabled = false,
      loading = false,
      fullWidth = false,
      style,
      textStyle,
      onPress,
      ...props
    }: ButtonProps,
    ref: React.Ref<React.ElementRef<typeof TouchableOpacity>>
  ) => {
    const isDisabled = disabled || loading;
    const baseStyle = variantStyles[variant as ButtonVariant];
    const textBaseStyle = variantTextStyles[variant as ButtonVariant];

    return (
      <TouchableOpacity
        ref={ref}
        disabled={isDisabled}
        onPress={onPress}
        activeOpacity={isDisabled ? 1 : 0.8}
        style={[
          styles.container,
          baseStyle,
          fullWidth && styles.fullWidth,
          isDisabled && styles.disabled,
          style,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled }}
        {...props}
      >
        {loading ? (
          <Text style={[styles.loadingText, textBaseStyle, textStyle]}>Carregando...</Text>
        ) : (
          <Text style={[styles.text, textBaseStyle, textStyle]}>{title}</Text>
        )}
      </TouchableOpacity>
    );
  }
);

Button.displayName = 'Button';

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  loadingText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
});